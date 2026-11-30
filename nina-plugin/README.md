# Mosaic Planner Bridge (N.I.N.A. plugin)

**Download:** [Mosaic Planner Bridge 0.2.1](https://github.com/dgsgc/asiair-mosaic-planner/releases/tag/nina-v0.2.1)
(see [Install](#install)).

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
- **Only you add.** Targets go in when you press **Add** on the plugin's own Add page, or Send in the planner's
  Mac app. Other web pages can't use it: it refuses calls from them (and has no CORS headers), refuses names
  that aren't local (so a web site can't pose as the PC), and its page can't be shown inside another site.

## How a send works

- **From a browser** (the online planner on a Mac, iPad or phone): **Send to N.I.N.A.** opens
  `http://<N.I.N.A. PC>:1891/add` in a new tab with the plan after `#` in the link, which the browser never sends
  over the network. The page shows each target, its panels and exposures, lets you pick a project, warns about
  filters the profile doesn't have, and adds them when you press **Add**. A page served over https can't call an
  http address on your network, but it can open one in a tab. Reloading the page or pressing Add twice doesn't add
  the targets twice; it says so and offers **Add again**. After adding, the page tells the planner tab that opened it (by the
  link's id only), so the planner can clear the targets from its Waiting to send list.
- **From the Mac app:** it sends straight from the Send window.

Opening `http://<N.I.N.A. PC>:1891/` on its own shows whether the bridge is running.

Target Scheduler sees new projects the next time it plans (its docs say changes made while N.I.N.A. runs are
picked up then). An exposure line whose filter has no exposure template on the profile gets a new template named
after the filter, with Target Scheduler's defaults.

## Needs

- N.I.N.A. 3.2 or later on Windows, with the Target Scheduler plugin (5.9 tested).
- The planner, online or the Mac app, on a device on the same network as the N.I.N.A. PC (or on Tailscale).

## Install

It isn't in N.I.N.A.'s plugin list yet, so it's installed by hand:

1. Download `MosaicPlannerBridge-0.2.1.zip` from
   [its release page](https://github.com/dgsgc/asiair-mosaic-planner/releases/tag/nina-v0.2.1) (under Assets).
2. Right-click the zip → **Properties**, tick **Unblock** if it's there, and press OK. (Windows marks downloads,
   and a marked plugin may not load.)
3. Close N.I.N.A.
4. Open `%LOCALAPPDATA%\NINA\Plugins\3.0.0\` (paste it into File Explorer's address bar) and extract the zip there.
   You should end up with `…\Plugins\3.0.0\Mosaic Planner Bridge\MosaicPlannerBridge.dll`.
5. Start N.I.N.A. If Windows asks whether N.I.N.A. may use the network, allow private networks. It shows under
   Plugins → Installed as Mosaic Planner Bridge, and `http://localhost:1891/` on that PC says it's running.
6. In the planner, set the rig's controller to **N.I.N.A. Target Scheduler** and its **N.I.N.A. PC** to the PC's
   address (for example `192.168.1.20`, or its Tailscale address).

To update, close N.I.N.A. and extract the new zip over the old one. To remove it, close N.I.N.A. and delete the
`Mosaic Planner Bridge` folder.

## For developers

- `src/` is the plugin (net8.0-windows, built against the `NINA.Plugin` 3.2.0.9001 package; it uses the
  System.Data.SQLite and Newtonsoft.Json that N.I.N.A. ships). It builds on macOS or Linux too:
  `dotnet build -c Release src` gives `src/bin/Release/net8.0-windows/MosaicPlannerBridge.dll`.
- `coretest/` runs the database code against a **copy** of a Target Scheduler database, on any OS:
  `dotnet run --project coretest -- <copy of schedulerdb.sqlite> <profile id>`.
- `src/web/` is the Add page (built into the DLL).
- API (JSON), for the Add page (same origin), the Mac app or a script; requests with another site's `Origin` or a
  cross-site `Sec-Fetch-Site` are refused: `GET|POST /mpb/v1/status` (profiles, the active profile's filters, Target Scheduler projects and
  exposure templates; POST `{"profileId": "…"}` for another profile) and `POST /mpb/v1/add`
  (`{profileId?, projectId? | projectName, mosaic, minimumAltitude?, description, targets: [{name, ra, dec,
  rotation}], exposures: [{filter, exposure, count}], sendId?}`, RA and Dec J2000 in degrees, rotation the position angle;
  a repeated `sendId` gets the first answer back instead of adding again).
- Add page link: `/add#p=<base64url JSON {v: 1, id, rig, items: [{label, request}]}>`, each `request` an add body
  without `profileId`.
