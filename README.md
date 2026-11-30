# Astro Mosaic Planner

**Plan your targets and mosaics on real sky images during the day, then send them to your rig, exposures
included.** It works with the ZWO ASIAIR, N.I.N.A.'s Target Scheduler and a Star Adventurer controller, and you
can plan every rig side by side.

- **[Open the planner](https://dgsgc.github.io/astro-mosaic-planner/app/)** in any modern browser (Mac, Windows,
  Linux, iPad). Nothing to install.
- **[Download the Mac app](https://github.com/dgsgc/astro-mosaic-planner/releases/latest)** (Apple silicon): the
  same planner, and it can type plans straight into the ASIAIR app for Mac.
- **[Project page](https://dgsgc.github.io/astro-mosaic-planner/)**, with a quick start.

Free and open source (MIT). No account or cloud needed: your rigs and targets stay on your own device.

![A 2×2 mosaic of the North America and Pelican nebulae planned on DSS colour images, with NGC, IC and Sharpless labels](docs/screenshots/plan-a-mosaic.jpg)

## Quick tour

**1. Add your rig.** Press **Add rig** and pick your telescope (or lens), reducer and camera from the lists; the
focal length and sensor size fill in by themselves. Set **Controller** to how the rig is run: ASIAIR, N.I.N.A.
Target Scheduler or Star Adventurer controller. Each rig gets its own colour.

**2. Find a target.** Type a name or catalogue number (Soul Nebula, M31, Sh2-155, NGC 7000) and press **Find**,
or click a labelled object on the sky. Your rig's frame is drawn on it. Pick the size and press **Add as target**
or **Add as 2×2 mosaic** (or whatever size you chose).

**3. Frame it.** The target's settings open beside the sky. Drag the sky underneath to frame the shot, set the
camera angle, the number of panels and the overlap, or press **Fit to object** to cover the whole object with the
fewest panels. Plan as many rigs as you like side by side: here a 1370 mm RC needs six panels for the Soul Nebula.

![A 3×2 mosaic of the Soul Nebula for a second rig](docs/screenshots/another-rig.jpg)

**4. Add the exposures.** Each exposure line has a type, exposure time, gain, count and binning, plus a filter on a
mono camera. The planner adds up the time per panel and for the whole mosaic. Give the rig a site and the **When**
chart shows when the target is up tonight, with darkness, the moon and the meridian, and how many nights the
exposures need.

![A target's settings: exposure lines with filters, and when it's up tonight](docs/screenshots/target-settings.jpg)

**5. Send it.** Press **Send these targets to your rig** (under the target list) or **Send…** in a target's panel.
Tick the targets and send them the way your rig takes them: see [Sending to your rig](#sending-to-your-rig).
In the Mac app, **Send to ASIAIR** opens this panel and enters the plans into the ASIAIR app for you.

<img src="docs/screenshots/send-panel.png" alt="The Send to ASIAIR panel with one plan of four targets" width="460">

The screenshots use example rigs and targets.

## Sending to your rig

| Your rig | In the Mac app | In a browser |
|---|---|---|
| **ASIAIR** | **Send to ASIAIR**: plans go into the ASIAIR app for Mac, exposures included | **Save send file** for the [Plan Sender](helper/README.md) (Mac), or **Copy** the panels and paste them into the ASIAIR app |
| **N.I.N.A. Target Scheduler** | **Send to Target Scheduler**: straight in | **Send to N.I.N.A.**: goes straight in; a new tab opens in your browser to confirm, press **Add** there |
| **Star Adventurer controller** | **Send**: straight to the controller over Wi-Fi | **Save send file** and load it on the controller's page |

### ASIAIR

The ASIAIR only takes plans from ZWO's own app, so the planner works through it; it never connects to an ASIAIR
itself.

- **Mac app (easiest):** with the ASIAIR app for Mac open and connected to your ASIAIR, press **Send to ASIAIR** in
  the Send window, then **Send to ASIAIR** in the panel, and leave the mouse alone while it works. Each target
  becomes its own ASIAIR plan, every panel with its exposure lines. Nothing is started. Filters aren't set yet: set
  each line's filter in the ASIAIR app (the panel reminds you). Details and limits: [helper/README.md](helper/README.md).
- **Plan Sender** (from the online planner, on a Mac): press **Save send file**, then open the file in the
  [ASIAIR Plan Sender](https://github.com/dgsgc/astro-mosaic-planner/releases/tag/sender-v0.1.2) with the ASIAIR app
  open. Same result as the Mac app.
- **By hand (any device):** press **Copy**, open a plan in the ASIAIR app, paste the panels with **Import**, then add
  the exposure lines in the app (see [Pasting into the ASIAIR app](#pasting-into-the-asiair-app)).

### N.I.N.A. Target Scheduler

Install the free **[Mosaic Planner Bridge](nina-plugin/)** plugin in N.I.N.A. (a couple of minutes; the link has
step-by-step instructions), then set the rig's **N.I.N.A. PC** to that PC's address. Each target becomes a Target
Scheduler project (a mosaic project for a mosaic, one target per panel) with its exposure plans by filter, or goes
into a project you pick. It only adds, and backs up Target Scheduler's database first. N.I.N.A. must be running, and
your device must be on the same network (or Tailscale). Your N.I.N.A. filter names don't have to match the planner's: Ha finds H or
H-Alpha, OIII finds O3 and so on, and you choose any it can't match (remembered after that).

**No plugin?** **Save file** writes a CSV for Target Scheduler's own bulk import, one row per panel. In N.I.N.A.,
open Target Scheduler, pick the profile, choose bulk import and the file, then a project and a template target
for the exposure plans (the file can't carry exposures). Turn on the project's Mosaic setting for a mosaic.

### Star Adventurer controller

For the [Star Tracker Controller](https://github.com/dgsgc/star-tracker-controller): **Send** stores the panels and
the first Light line on the controller (nothing moves). From the online planner, save a send file and load it on
the controller's page instead (a web page on the internet can't reach a device on your home network).

### Plan now, send at dusk

N.I.N.A. and the ASIAIR have to be switched on to take a plan. During the day, press **Send later** in the Send
window: the targets wait under **Waiting to send** (below the target list), and the planner reminds you when you
next open it. When the rig is on, press **Send now**. Targets leave the list once the send is confirmed, or with
**Remove**. (ASIAIR rigs: Mac app only.)

## More features

- **Equipment lists:** over 300 telescopes and lenses and about 130 cameras, by make then model, covering all of
  AstroBin's 100 most-used telescopes and cameras. Anything can still be typed by hand, and a plate solve's field
  of view can be entered for the most exact frame. Add a guide scope and camera to see the guiding scale.
- **Sky view:** DSS, Pan-STARRS, SDSS and other surveys, plus a narrowband (OIII, Hα, SII) survey and a whole-sky
  hydrogen-alpha map for faint nebulae. **Show** adds a coordinate grid and constellations; **Objects** labels
  Messier, NGC, IC, Sharpless, LBN, LDN, Barnard and other catalogues.
- **Search:** about 110 common names (Pacman, Elephant's Trunk, Horsehead…), catalogue numbers written any way
  (Sh2-155, sh2 155, ngc7000), anything else through SIMBAD, NED and VizieR, or coordinates such as
  "05 35 17, -05 23 28".
- **Browse:** with no target open, drag around the sky with your rig's frame in the middle and press **Add this
  target** to start one there.
- **Mosaics worked out on the sky:** panel centres and each panel's angle are computed on the sphere, not a flat
  grid. Panels are numbered in shooting order: row by row, or back and forth in DEC.
- **Camera angle** is the number the ASIAIR shows after a plate solve (N.I.N.A. rigs show N.I.N.A.'s position
  angle instead).
- **Progress from the [Astro Rig Monitor](https://github.com/dgsgc/astro-rig-monitor):** its **Show in Mosaic
  Planner** link ticks off the panels each ASIAIR plan has shot, with the time still to go.
- **Night mode** (beside the title) turns the page red for use at the scope.
- **Save rigs & targets / Open saved file:** everything in one file, to keep a copy or move between computers, or
  between the browser and the Mac app.

## Questions

**Where are my rigs and targets kept?** In your browser (for that web address) or in the Mac app, on your own
device. Nothing is uploaded. Use **Save rigs & targets** to keep a copy or move them.

**The Mac app won't open the first time.** It isn't signed with a paid Apple certificate: right-click it, choose
**Open**, then **Open** again (or System Settings → Privacy & Security → **Open Anyway**).

**The Mac app asks for Accessibility.** It needs it to type plans into the ASIAIR app for you: System Settings →
Privacy & Security → **Accessibility** (the Send panel has a button that opens it). Updates keep the permission.
If it asks again although it's switched on, remove it with **−** and add it again with **+**.

**Can I use it on an iPad?** Yes, in the browser. For an ASIAIR, copy the panels into the ASIAIR app; for N.I.N.A.,
**Send to N.I.N.A.** opens the plugin's Add page in a new tab, as on a computer.

**Is it made by ZWO?** No. It's an unofficial, free tool. ASIAIR is a ZWO trademark.

## Pasting into the ASIAIR app

**Copy** puts the panels on the clipboard in the ASIAIR app's own plan format (the one its Share button writes),
named the way the app names its own mosaics, for example `NGC 7000_1-2`. Checked with ASIAIR app 3.0.0:

- **Paste adds targets to the open plan,** so make or open the plan first.
- **Exposures can't be pasted.** Add the exposure lines to one panel in the app, then use that panel's "Copy
  Schedule to All".
- **Coordinates are J2000.** The app shows them precessed to today's date, so they look a little different.
- **No camera angle is stored** for pasted targets: plate-solve one frame before the first night and set the camera
  angle to match the planner.
- **Angles:** every angle in the planner is the number the ASIAIR shows after a plate solve (or as "Rotation" in its
  sky atlas). The frame's top points to 180° − angle, east of north.
- **Panel names** are `_<row>-<col>`, with row 1 along the frame's top and column 1 on its left.

## Running it yourself

**On a Mac without the app:** double-click **Open Planner.command**. It serves the planner at
<http://localhost:8077> and opens it in your browser (the first time, right-click it and choose **Open**). It needs
Python 3, which macOS offers to install if it's missing. Always open the planner the same way: the browser keeps your
rigs for that address.

**Anywhere else:** serve the folder with any web server (browsers don't load the planner's modules from `file://`):

```bash
python3 -m http.server 8077 --bind 127.0.0.1
```

then go to <http://localhost:8077>. It can also be hosted as-is on any static web host.

## Development

```bash
npm test
```

runs the geometry and search tests (Node 20 or later, no packages needed). One test checks the output against a real
Telescopius export.

- `src/mosaic.js`: the geometry and file formats, with no browser code.
- `src/equipment.js`: the equipment lists (add a line to add a camera or telescope).
- `src/app.js`: the page: rigs, targets, the sky view, copying and sending (in the Mac app it asks the app through
  `window.webkit.messageHandlers.host`).
- `src/search.js`: finding targets: common names, catalogue numbers, then Sesame.
- `src/layers.js`: the sky overlays. `src/sky.js`: sun and moon positions for the altitude chart.
- `helper/`: the Mac apps (the planner app and the Plan Sender) and the command-line `asiair-send`; see
  [helper/README.md](helper/README.md).
- `nina-plugin/`: the Mosaic Planner Bridge plugin for N.I.N.A.
- The online copy is published by `.github/workflows/pages.yml`: the project page (`site/`) at the top and the
  planner under `app/`.

## Credits

- Sky view: [Aladin Lite](https://aladin.cds.unistra.fr/AladinLite/) 3.8.2 from jsDelivr. Survey images come from CDS
  HiPS servers and their mirrors at ESA and IRSA; the page uses the first copy that answers. Pan-STARRS, Mellinger
  and DESI Legacy only come from CDS.
- Names: common names in `data/names.json` (made by `tools/build_names.py`, positions from Sesame); other names are
  looked up with the CDS Sesame service.
- Constellations and the Messier, NGC and IC lists: [d3-celestial](https://github.com/ofrohn/d3-celestial)
  (BSD-3-Clause), from jsDelivr.
- Sharpless, LBN, LDN and Barnard catalogues in `data/nebulae.json`, made from VizieR (CDS) by
  `tools/build_catalogues.py`: Sharpless 1959 (VII/20), Lynds 1965 (VII/9), Lynds 1962 (VII/7A), Barnard 1927
  (VII/220A).
- Object sizes for Fit to object in `data/sizes.json`, from [OpenNGC](https://github.com/mattiaverga/OpenNGC) by
  Mattia Verga (`tools/build_sizes.py`), under OpenNGC's licence, CC BY-SA 4.0.
- Narrowband sky: the Northern Sky Narrowband Survey by Stefan Ziegenbalg (CC BY-NC-SA 4.0). Hydrogen-alpha:
  Finkbeiner's (2003) whole-sky composite. Both as CDS HiPS.

## Licence

MIT: see [LICENSE](LICENSE). The planner, the Mac apps and the N.I.N.A. plugin are all under it. Data and services
from others keep their own licences (see Credits).
