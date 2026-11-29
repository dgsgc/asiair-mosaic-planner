// The bridge's small web server, inside N.I.N.A.
//
//   GET|POST /mpb/v1/status   profiles, the active profile's filters, and its
//                             Target Scheduler projects and exposure templates
//                             (POST body {"profileId": "..."} for another profile)
//   POST     /mpb/v1/add      add targets (see AddRequest in TsDatabase.cs)
//
// Answers only computers on the local network, Tailscale, or this PC. A plain
// TcpListener (not HttpListener), so it needs no admin rights or URL reservation.

using Newtonsoft.Json;
using Newtonsoft.Json.Serialization;
using NINA.Core.Utility;
using NINA.Core.Utility.Notification;
using NINA.Profile.Interfaces;
using System;
using System.Collections.Generic;
using System.Data.SQLite;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

namespace MosaicPlannerBridge {

    public class BridgeServer {
        public const int DefaultPort = 1891;
        const int MaxBody = 1 << 20;
        const int KeepBackups = 10;

        readonly IProfileService profiles;
        readonly int port;
        readonly CancellationTokenSource stop = new();
        readonly SemaphoreSlim writeLock = new(1, 1);
        TcpListener? listener;

        static readonly JsonSerializerSettings Json = new() {
            ContractResolver = new CamelCasePropertyNamesContractResolver(),
            NullValueHandling = NullValueHandling.Ignore,
        };

        public BridgeServer(IProfileService profiles, int port) {
            this.profiles = profiles;
            this.port = port;
        }

        static string Version => Assembly.GetExecutingAssembly().GetName().Version?.ToString() ?? "?";

        static string DatabasePath => Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "NINA", "SchedulerPlugin", "schedulerdb.sqlite");

        public void Start() {
            try {
                listener = new TcpListener(IPAddress.Any, port);
                listener.Start();
                Logger.Info($"Mosaic Planner Bridge {Version} listening on port {port}");
                _ = Task.Run(AcceptLoop);
            } catch (Exception e) {
                Logger.Error($"Mosaic Planner Bridge couldn't listen on port {port}: {e.Message}");
                Notification.ShowError($"Mosaic Planner Bridge couldn't start on port {port}: {e.Message}");
            }
        }

        public void Stop() {
            stop.Cancel();
            try { listener?.Stop(); } catch { }
        }

        async Task AcceptLoop() {
            while (!stop.IsCancellationRequested) {
                TcpClient client;
                try { client = await listener!.AcceptTcpClientAsync(stop.Token); } catch { break; }
                _ = Task.Run(() => Handle(client));
            }
        }

        /// <summary>Local network (RFC 1918), Tailscale (100.64.0.0/10), link-local and this PC only.</summary>
        static bool Allowed(IPAddress ip) {
            if (ip.IsIPv4MappedToIPv6) ip = ip.MapToIPv4();
            if (IPAddress.IsLoopback(ip)) return true;
            if (ip.AddressFamily == AddressFamily.InterNetworkV6) return ip.IsIPv6LinkLocal || ip.IsIPv6UniqueLocal;
            var b = ip.GetAddressBytes();
            return b[0] == 10 || (b[0] == 172 && b[1] >= 16 && b[1] <= 31) || (b[0] == 192 && b[1] == 168)
                || (b[0] == 100 && b[1] >= 64 && b[1] <= 127) || (b[0] == 169 && b[1] == 254);
        }

        async Task Handle(TcpClient client) {
            using (client) {
                client.ReceiveTimeout = 10000;
                client.SendTimeout = 10000;
                var stream = client.GetStream();
                try {
                    var remote = (client.Client.RemoteEndPoint as IPEndPoint)?.Address;
                    var (method, path, body) = await ReadRequest(stream);
                    if (remote == null || !Allowed(remote)) {
                        await Reply(stream, 403, new { ok = false, error = "Only computers on the local network can use the bridge." });
                        return;
                    }
                    if (method == "OPTIONS") { await Reply(stream, 204, null); return; }
                    path = path.Split('?')[0].TrimEnd('/');
                    if (path == "/mpb/v1/status") await Reply(stream, 200, Status(body));
                    else if (path == "/mpb/v1/add" && method == "POST") await Reply(stream, 200, await Add(body));
                    else await Reply(stream, 404, new { ok = false, error = "Not found." });
                } catch (TsException e) {
                    await TryReply(stream, 200, new { ok = false, error = e.Message });
                } catch (Exception e) {
                    Logger.Error($"Mosaic Planner Bridge: {e}");
                    await TryReply(stream, 500, new { ok = false, error = e.Message });
                }
            }
        }

        static async Task<(string Method, string Path, string Body)> ReadRequest(NetworkStream stream) {
            var buf = new List<byte>();
            var one = new byte[1];
            // Request line and headers, up to the blank line.
            while (true) {
                int n = await stream.ReadAsync(one, 0, 1);
                if (n == 0) throw new IOException("closed");
                buf.Add(one[0]);
                int c = buf.Count;
                if (c >= 4 && buf[c - 4] == '\r' && buf[c - 3] == '\n' && buf[c - 2] == '\r' && buf[c - 1] == '\n') break;
                if (c > 16384) throw new IOException("headers too long");
            }
            var head = Encoding.ASCII.GetString(buf.ToArray()).Split("\r\n");
            var first = head[0].Split(' ');
            int length = 0;
            foreach (var line in head.Skip(1)) {
                int i = line.IndexOf(':');
                if (i > 0 && line[..i].Trim().Equals("Content-Length", StringComparison.OrdinalIgnoreCase)) int.TryParse(line[(i + 1)..].Trim(), out length);
            }
            if (length > MaxBody) throw new TsException("Request too large.");
            var body = new byte[length];
            int read = 0;
            while (read < length) {
                int n = await stream.ReadAsync(body, read, length - read);
                if (n == 0) break;
                read += n;
            }
            return (first[0].ToUpperInvariant(), first.Length > 1 ? first[1] : "/", Encoding.UTF8.GetString(body, 0, read));
        }

        static async Task TryReply(Stream s, int code, object? data) {
            try { await Reply(s, code, data); } catch { }
        }

        static async Task Reply(Stream s, int code, object? data) {
            var json = data == null ? "" : JsonConvert.SerializeObject(data, Json);
            var bytes = Encoding.UTF8.GetBytes(json);
            var reason = code switch { 200 => "OK", 204 => "No Content", 403 => "Forbidden", 404 => "Not Found", _ => "Error" };
            var head = $"HTTP/1.1 {code} {reason}\r\n" +
                "Content-Type: application/json; charset=utf-8\r\n" +
                $"Content-Length: {bytes.Length}\r\n" +
                "Access-Control-Allow-Origin: *\r\n" +
                "Access-Control-Allow-Methods: GET, POST, OPTIONS\r\n" +
                "Access-Control-Allow-Headers: Content-Type\r\n" +
                "Access-Control-Allow-Private-Network: true\r\n" +
                "Cache-Control: no-store\r\n" +
                "Connection: close\r\n\r\n";
            await s.WriteAsync(Encoding.ASCII.GetBytes(head));
            if (bytes.Length > 0) await s.WriteAsync(bytes);
        }

        SQLiteConnection Open() {
            if (!File.Exists(DatabasePath)) throw new TsException("Target Scheduler's database wasn't found. Is the Target Scheduler plugin installed, and has N.I.N.A. run with it once?");
            var db = new SQLiteConnection($"Data Source={DatabasePath};Version=3;");
            db.Open();
            using (var cmd = new SQLiteCommand("PRAGMA busy_timeout = 5000", db)) cmd.ExecuteNonQuery();
            return db;
        }

        string ProfileIdFrom(string? requested) {
            var active = profiles.ActiveProfile.Id.ToString();
            if (string.IsNullOrWhiteSpace(requested)) return active;
            if (profiles.Profiles.Any(p => p.Id.ToString().Equals(requested, StringComparison.OrdinalIgnoreCase))) return requested;
            throw new TsException("That N.I.N.A. profile isn't on this PC.");
        }

        object Status(string body) {
            string? requested = null;
            if (!string.IsNullOrWhiteSpace(body)) requested = JsonConvert.DeserializeAnonymousType(body, new { profileId = (string?)null })?.profileId;
            var profileId = ProfileIdFrom(requested);
            var active = profiles.ActiveProfile;
            using var db = Open();
            int schema = TsDatabase.SchemaVersion(db);
            return new {
                ok = true,
                app = "mosaic-planner-bridge",
                version = Version,
                schema,
                schemaOk = TsDatabase.KnownSchemaVersions.Contains(schema),
                activeProfileId = active.Id.ToString(),
                profileId,
                profiles = profiles.Profiles.Select(p => new { id = p.Id.ToString(), name = p.Name, active = p.Id == active.Id }).ToList(),
                // Filter names are only known for the profile that's loaded.
                filters = profileId == active.Id.ToString()
                    ? active.FilterWheelSettings.FilterWheelFilters.Select(f => f.Name).ToList()
                    : null,
                projects = TsDatabase.Projects(db, profileId),
                templates = TsDatabase.Templates(db, profileId),
            };
        }

        async Task<object> Add(string body) {
            var req = JsonConvert.DeserializeObject<AddRequest>(body) ?? throw new TsException("Empty request.");
            req.ProfileId = ProfileIdFrom(req.ProfileId);
            await writeLock.WaitAsync();
            try {
                using var db = Open();
                TsDatabase.CheckSchema(db);
                string backup = MakeBackup(db);
                var result = TsDatabase.Add(db, req, (int)NINA.Astrometry.Epoch.J2000, DateTime.Now);
                Logger.Info($"Mosaic Planner Bridge: added {result.TargetNames.Count} target(s) to '{result.ProjectName}' (backup {backup})");
                Notification.ShowSuccess($"Mosaic Planner: added {result.TargetNames.Count} target{(result.TargetNames.Count == 1 ? "" : "s")} to Target Scheduler project \"{result.ProjectName}\".");
                return new { ok = true, result, backup };
            } finally {
                writeLock.Release();
            }
        }

        /// <summary>Copies the database before a write; keeps the newest few copies.</summary>
        static string MakeBackup(SQLiteConnection db) {
            var dir = Path.Combine(Path.GetDirectoryName(DatabasePath)!, "mosaic-planner-backups");
            Directory.CreateDirectory(dir);
            var path = Path.Combine(dir, $"schedulerdb-{DateTime.Now:yyyy-MM-dd-HH-mm-ss}.sqlite");
            if (File.Exists(path)) File.Delete(path);
            TsDatabase.Backup(db, path);
            foreach (var old in new DirectoryInfo(dir).GetFiles("schedulerdb-*.sqlite").OrderByDescending(f => f.Name).Skip(KeepBackups)) {
                try { old.Delete(); } catch { }
            }
            return path;
        }
    }
}
