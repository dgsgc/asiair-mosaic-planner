// The bridge's small web server, inside N.I.N.A.
//
//   GET|POST /mpb/v1/status   profiles, the active profile's filters, and its
//                             Target Scheduler projects and exposure templates
//                             (POST body {"profileId": "..."} for another profile)
//   POST     /mpb/v1/add      add targets (see AddRequest in TsDatabase.cs)
//   GET      /add             the Add page: the online planner opens it in a new
//                             tab with the plan in the link (after #), and you
//                             press Add there. A web page served over https can't
//                             call this http server itself, but it can open a tab.
//
// Answers only computers on the local network, Tailscale, or this PC. The API
// takes calls from its own Add page, the planner's Mac app or a script, never
// from another web page (Origin and Sec-Fetch-Site are checked, and there are no
// CORS headers), and only under a local address or name (against DNS rebinding).
// A plain TcpListener (not HttpListener), so it needs no admin rights or URL
// reservation.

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
        // Sends already done, by the Add page's send id: a repeat gets the same answer.
        readonly Dictionary<string, object> sent = new();
        readonly Queue<string> sentOrder = new();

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

        /// <summary>The Host header must be a local address or name, so a web site can't rebind its own name to this PC.</summary>
        static bool LocalHost(string host) {
            if (string.IsNullOrEmpty(host)) return true;              // HTTP/1.0, or a script
            string h = host;
            if (h.StartsWith("[")) {                                  // [IPv6]:port
                int end = h.IndexOf(']');
                return end > 0 && IPAddress.TryParse(h[1..end], out _);
            }
            int colon = h.LastIndexOf(':');
            if (colon >= 0) h = h[..colon];
            h = h.TrimEnd('.').ToLowerInvariant();
            if (IPAddress.TryParse(h, out _)) return true;
            if (h == "localhost" || !h.Contains('.')) return true;    // this PC, or a bare PC name
            string[] local = { ".local", ".lan", ".home", ".home.arpa", ".internal", ".localdomain", ".localhost", ".ts.net" };
            return local.Any(sfx => h.EndsWith(sfx));
        }

        /// <summary>Another web page may not call the API: only the Add page (same origin), the app or a script.</summary>
        static bool FromOwnPageOrApp(Dictionary<string, string> headers, string host) {
            if (headers.TryGetValue("sec-fetch-site", out var site) && site != "same-origin" && site != "none") return false;
            if (headers.TryGetValue("origin", out var origin)) {
                return origin.Equals($"http://{host}", StringComparison.OrdinalIgnoreCase);
            }
            return true;
        }

        async Task Handle(TcpClient client) {
            using (client) {
                client.ReceiveTimeout = 10000;
                client.SendTimeout = 10000;
                var stream = client.GetStream();
                try {
                    var remote = (client.Client.RemoteEndPoint as IPEndPoint)?.Address;
                    var (method, path, headers, body) = await ReadRequest(stream);
                    if (remote == null || !Allowed(remote)) {
                        await Reply(stream, 403, new { ok = false, error = "Only computers on the local network can use the bridge." });
                        return;
                    }
                    headers.TryGetValue("host", out var host);
                    host ??= "";
                    if (!LocalHost(host)) {
                        await Reply(stream, 403, new { ok = false, error = "Use the PC's address or name, not a web site's." });
                        return;
                    }
                    path = path.Split('?')[0].TrimEnd('/');
                    if (path == "/add" || path == "/add.js" || path == "") {
                        if (method != "GET" && method != "HEAD") { await Reply(stream, 404, new { ok = false, error = "Not found." }); return; }
                        if (path == "") path = "/add";
                        await Page(stream, path == "/add" ? "add.html" : "add.js", method == "HEAD");
                        return;
                    }
                    if (!path.StartsWith("/mpb/v1/")) { await Reply(stream, 404, new { ok = false, error = "Not found." }); return; }
                    if (!FromOwnPageOrApp(headers, host)) {
                        await Reply(stream, 403, new { ok = false, error = "Other web pages can't use the bridge. Open its Add page instead." });
                        return;
                    }
                    if (path == "/mpb/v1/status" && (method == "GET" || method == "POST")) await Reply(stream, 200, Status(body));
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

        static async Task<(string Method, string Path, Dictionary<string, string> Headers, string Body)> ReadRequest(NetworkStream stream) {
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
            var headers = new Dictionary<string, string>();
            foreach (var line in head.Skip(1)) {
                int i = line.IndexOf(':');
                if (i <= 0) continue;
                headers[line[..i].Trim().ToLowerInvariant()] = line[(i + 1)..].Trim();
            }
            if (headers.TryGetValue("content-length", out var cl)) int.TryParse(cl, out length);
            if (length < 0) length = 0;
            if (length > MaxBody) throw new TsException("Request too large.");
            var body = new byte[length];
            int read = 0;
            while (read < length) {
                int n = await stream.ReadAsync(body, read, length - read);
                if (n == 0) break;
                read += n;
            }
            return (first[0].ToUpperInvariant(), first.Length > 1 ? first[1] : "/", headers, Encoding.UTF8.GetString(body, 0, read));
        }

        static async Task TryReply(Stream s, int code, object? data) {
            try { await Reply(s, code, data); } catch { }
        }

        static async Task Reply(Stream s, int code, object? data) {
            var json = data == null ? "" : JsonConvert.SerializeObject(data, Json);
            var bytes = Encoding.UTF8.GetBytes(json);
            await Send(s, code, "application/json; charset=utf-8", bytes, false);
        }

        static async Task Send(Stream s, int code, string type, byte[] bytes, bool headOnly, string extra = "") {
            var reason = code switch { 200 => "OK", 403 => "Forbidden", 404 => "Not Found", _ => "Error" };
            // No CORS headers: other web pages can't read the answers.
            var head = $"HTTP/1.1 {code} {reason}\r\n" +
                $"Content-Type: {type}\r\n" +
                $"Content-Length: {bytes.Length}\r\n" +
                "Cache-Control: no-store\r\n" +
                "X-Content-Type-Options: nosniff\r\n" +
                "Referrer-Policy: no-referrer\r\n" +
                extra +
                "Connection: close\r\n\r\n";
            await s.WriteAsync(Encoding.ASCII.GetBytes(head));
            if (bytes.Length > 0 && !headOnly) await s.WriteAsync(bytes);
        }

        /// <summary>The Add page's files, built into the plugin. It can't be shown inside another site's frame.</summary>
        static async Task Page(Stream s, string name, bool headOnly) {
            using var res = Assembly.GetExecutingAssembly().GetManifestResourceStream(name);
            if (res == null) { await Reply(s, 404, new { ok = false, error = "Not found." }); return; }
            using var ms = new MemoryStream();
            await res.CopyToAsync(ms);
            var bytes = ms.ToArray();
            if (name.EndsWith(".html")) bytes = Encoding.UTF8.GetBytes(Encoding.UTF8.GetString(bytes).Replace("{{version}}", Version));
            var type = name.EndsWith(".js") ? "text/javascript; charset=utf-8" : "text/html; charset=utf-8";
            await Send(s, 200, type, bytes, headOnly,
                "Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; form-action 'none'; base-uri 'none'\r\n" +
                "X-Frame-Options: DENY\r\n");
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
                if (!string.IsNullOrEmpty(req.SendId) && sent.TryGetValue(req.SendId, out var earlier)) return earlier;
                using var db = Open();
                TsDatabase.CheckSchema(db);
                string backup = MakeBackup(db);
                var result = TsDatabase.Add(db, req, (int)NINA.Astrometry.Epoch.J2000, DateTime.Now);
                Logger.Info($"Mosaic Planner Bridge: added {result.TargetNames.Count} target(s) to '{result.ProjectName}' (backup {backup})");
                Notification.ShowSuccess($"Target Planner: added {result.TargetNames.Count} target{(result.TargetNames.Count == 1 ? "" : "s")} to Target Scheduler project \"{result.ProjectName}\".");
                object reply = new { ok = true, result, backup };
                if (!string.IsNullOrEmpty(req.SendId)) {
                    sent[req.SendId] = new { ok = true, result, backup, repeat = true };
                    sentOrder.Enqueue(req.SendId);
                    while (sentOrder.Count > 500) sent.Remove(sentOrder.Dequeue());
                }
                return reply;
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
