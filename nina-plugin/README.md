# Mosaic Planner Bridge (N.I.N.A. plugin)

Lets the [ASIAIR Mosaic Planner](https://dgsgc.github.io/asiair-mosaic-planner/) add what you plan to the
**Target Scheduler** plugin in N.I.N.A., straight from its Send window: each planned target becomes a
Target Scheduler project (a mosaic project for a mosaic, one target per panel), with its exposure plans by filter.

- **Only adds.** Nothing already in Target Scheduler is changed or deleted. A send can also add targets to a
  project you pick.
- **Backed up first.** Before every send the Target Scheduler database is copied to
  `%LOCALAPPDATA%\NINA\SchedulerPlugin\mosaic-planner-backups\` (the newest 10 are kept).
- **All or nothing.** Each send is one database transaction.
- **Knows its limits.** It refuses to write to a Target Scheduler database version it hasn't been checked against
  (currently 23, Target Scheduler 5.9).
- **Your network only.** It listens on port **1891** and answers only computers on the local network,
  Tailscale or the PC itself. There's no password, so don't forward the port to the internet.

Target Scheduler sees new projects the next time it plans (its docs say changes made while N.I.N.A. runs are
picked up then). An exposure line whose filter has no exposure template on the profile gets a new template named
after the filter, with Target Scheduler's defaults.

## Needs

- N.I.N.A. 3.2 or later on Windows, with the Target Scheduler plugin (5.9 tested).
- The planner's **Mac app**, or the planner opened from your own computer over http (for example with
  `Open Planner.command`). A web page served over https (such as the online planner) can't reach a PC on your
  network; it can still save a Target Scheduler file for bulk import.

## Install (by hand, for now)

1. Close N.I.N.A.
2. Make the folder `%LOCALAPPDATA%\NINA\Plugins\3.0.0\Mosaic Planner Bridge` and put `MosaicPlannerBridge.dll`
   in it.
3. Start N.I.N.A. If Windows asks whether N.I.N.A. may use the network, allow private networks.
4. In the planner, set the rig's controller to **N.I.N.A. Target Scheduler** and its **N.I.N.A. PC** to the PC's
   address (for example `192.168.1.20`, or its Tailscale address).

To remove it, close N.I.N.A. and delete that folder.

## For developers

- `src/` is the plugin (net8.0-windows, built against the `NINA.Plugin` 3.2.0.9001 package; it uses the
  System.Data.SQLite and Newtonsoft.Json that N.I.N.A. ships). It builds on macOS or Linux too:
  `dotnet build -c Release src` gives `src/bin/Release/net8.0-windows/MosaicPlannerBridge.dll`.
- `coretest/` runs the database code against a **copy** of a Target Scheduler database, on any OS:
  `dotnet run --project coretest -- <copy of schedulerdb.sqlite> <profile id>`.
- API (JSON): `GET|POST /mpb/v1/status` (profiles, the active profile's filters, Target Scheduler projects and
  exposure templates; POST `{"profileId": "…"}` for another profile) and `POST /mpb/v1/add`
  (`{profileId?, projectId? | projectName, mosaic, minimumAltitude?, description, targets: [{name, ra, dec,
  rotation}], exposures: [{filter, exposure, count}]}`, RA and Dec J2000 in degrees, rotation the position angle).
