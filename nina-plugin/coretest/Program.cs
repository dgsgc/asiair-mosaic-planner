// dotnet run -- <copy of schedulerdb.sqlite> <profileId>
// Adds a 2-panel mosaic as a new project, then a single target to that project,
// then checks the rows. Use a copy: it writes to the file.
using Microsoft.Data.Sqlite;
using MosaicPlannerBridge;

string path = args[0], profile = args[1];
int fails = 0;
void Check(bool ok, string what) { Console.WriteLine((ok ? "ok   " : "FAIL ") + what); if (!ok) fails++; }

using var db = new SqliteConnection($"Data Source={path}");
db.Open();
Console.WriteLine($"schema {TsDatabase.SchemaVersion(db)}, templates: {string.Join(", ", TsDatabase.Templates(db, profile).Select(t => t.Filter))}");

var backup = Path.Combine(Path.GetTempPath(), $"ts-backup-{Guid.NewGuid():N}.sqlite");
TsDatabase.Backup(db, backup);
Check(File.Exists(backup) && new FileInfo(backup).Length > 0, "backup made with VACUUM INTO");

var r1 = TsDatabase.Add(db, new AddRequest {
    ProfileId = profile, ProjectName = "NGC 7000", Mosaic = true, MinimumAltitude = 25, Description = "From the planner",
    Targets = { new AddTarget { Name = "NGC 7000 Panel 1", Ra = 314.0, Dec = 44.0, Rotation = 30 },
                new AddTarget { Name = "NGC 7000 Panel 2", Ra = 316.0, Dec = 44.5, Rotation = 390 } },
    Exposures = { new AddExposure { Filter = "Ha", Exposure = 300, Count = 20 }, new AddExposure { Filter = "OIII", Exposure = 300, Count = 20 } },
}, epochCode: 2, now: DateTime.Now);
Check(r1.NewProject && r1.ProjectName == "NGC 7000", $"new project {r1.ProjectName} #{r1.ProjectId}");
Check(r1.TargetNames.SequenceEqual(new[] { "NGC 7000 Panel 1", "NGC 7000 Panel 2" }), "two targets");
Check(r1.ExposurePlans == 4 && r1.NewTemplates.Count == 0, "4 exposure plans on existing templates");

// Same names again into the same project: unique names, and a new template for a filter that had none.
var r2 = TsDatabase.Add(db, new AddRequest {
    ProfileId = profile, ProjectId = r1.ProjectId,
    Targets = { new AddTarget { Name = "NGC 7000 Panel 1", Ra = 0, Dec = 10, Rotation = 0 } },
    Exposures = { new AddExposure { Filter = "Hb", Exposure = 600, Count = 5 } },
}, 2, DateTime.Now);
Check(!r2.NewProject && r2.TargetNames[0] == "NGC 7000 Panel 1 (2)", "existing project, name made unique");
Check(r2.NewTemplates.SequenceEqual(new[] { "Hb" }), "template made for a new filter");

// A second new project with the same name gets "(2)".
var r3 = TsDatabase.Add(db, new AddRequest { ProfileId = profile, ProjectName = "NGC 7000",
    Targets = { new AddTarget { Name = "X", Ra = 10, Dec = 10 } }, Exposures = { new AddExposure { Filter = "L", Exposure = 120, Count = 1 } } }, 2, DateTime.Now);
Check(r3.ProjectName == "NGC 7000 (2)", "project name made unique");

// Bad requests change nothing.
long before = (long)new SqliteCommand("SELECT COUNT(*) FROM target", db).ExecuteScalar()!;
try { TsDatabase.Add(db, new AddRequest { ProfileId = profile, ProjectName = "Bad", Targets = { new AddTarget { Name = "Y", Ra = 1, Dec = 1 } }, Exposures = { new AddExposure { Filter = "", Exposure = 60, Count = 1 } } }, 2, DateTime.Now); Check(false, "no-filter line refused"); }
catch (TsException e) { Check(e.Message.Contains("no filter"), "no-filter line refused: " + e.Message[..40]); }
long after = (long)new SqliteCommand("SELECT COUNT(*) FROM target", db).ExecuteScalar()!;
Check(before == after && TsDatabase.Projects(db, profile).All(p => p.Name != "Bad"), "refused send left nothing behind");

// The rows as Target Scheduler will read them.
using (var c = new SqliteCommand("SELECT name, ra, dec, rotation, epochcode, active, roi FROM target WHERE projectid = @p ORDER BY Id", db)) {
    c.Parameters.AddWithValue("@p", r1.ProjectId);
    using var r = c.ExecuteReader(); r.Read();
    Check(Math.Abs(r.GetDouble(1) - 314.0 / 15) < 1e-9 && r.GetDouble(2) == 44.0 && r.GetDouble(3) == 30, "RA stored in hours, dec and rotation in degrees");
    r.Read(); Check(r.GetDouble(3) == 30, "rotation 390 stored as 30");
}
var proj = TsDatabase.Projects(db, profile).First(p => p.Id == r1.ProjectId);
Check(proj.IsMosaic && proj.State == 1 && proj.Targets == 3, "project is an active mosaic with 3 targets");
Check((long)new SqliteCommand($"SELECT COUNT(*) FROM ruleweight WHERE projectid = {r1.ProjectId}", db).ExecuteScalar()! == 8, "8 rule weights");

// A database from a newer Target Scheduler is refused.
new SqliteCommand("PRAGMA user_version = 99", db).ExecuteNonQuery();
try { TsDatabase.Add(db, r3Req(), 2, DateTime.Now); Check(false, "newer schema refused"); } catch (TsException) { Check(true, "newer schema refused"); }
new SqliteCommand("PRAGMA user_version = 23", db).ExecuteNonQuery();

Console.WriteLine(fails == 0 ? "ALL PASSED" : $"{fails} FAILED");
return fails;

AddRequest r3Req() => new() { ProfileId = profile, ProjectName = "Z", Targets = { new AddTarget { Name = "Z", Ra = 1, Dec = 1 } }, Exposures = { new AddExposure { Filter = "L", Exposure = 60, Count = 1 } } };
