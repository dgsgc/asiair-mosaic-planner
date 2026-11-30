# Astro Mosaic Planner

Plan single targets and mosaics on real sky images, during the day, then send them to your rig with the exposures: into the ZWO ASIAIR app, into N.I.N.A.'s Target Scheduler, or to a Star Adventurer controller. Or paste the panels into the ASIAIR app's plan.

It comes two ways, from the same code:
- **Online:** a single web page with no server of its own, at <https://dgsgc.github.io/astro-mosaic-planner/app/> (any modern browser, iPad included).
- **Mac app:** the same planner with the sending built in. **[Download it](https://github.com/dgsgc/astro-mosaic-planner/releases/latest)**.

**Project page:** [dgsgc.github.io/astro-mosaic-planner](https://dgsgc.github.io/astro-mosaic-planner/), with screenshots and a quick start.

Your rigs and targets stay in your browser (or in the app). The planner never connects to an ASIAIR itself; plans reach it through ZWO's own app.

![A 2×2 mosaic of the North America and Pelican nebulae planned on DSS colour images, with NGC, IC and Sharpless labels](docs/screenshots/plan-a-mosaic.jpg)

## What it does

- **Rigs:** pick the telescope by make, then model: over 300 telescopes and lenses from 26 makes, including the full imaging ranges of Askar, Sky-Watcher, William Optics, ZWO, StellaLyra and StellaMira, the most-used models of Celestron, Takahashi, GSO, TS-Optics, Sharpstar, Stellarvue, Planewave and others, and camera lenses. Then the reducer or flattener, and the camera, also by make then model: about 130 cameras from ZWO, QHY, Player One, ToupTek (SkyEye, ATR, G3M and GPM), SVBony, Atik, Starlight Xpress, FLI, SBIG and QSI, a list by sensor for other makes, and common Canon, Nikon, Sony, Fujifilm, OM System and Pentax bodies. Everything in AstroBin's 100 most-used telescopes and cameras is included (apart from guide scopes, which are in the guiding list, and smart telescopes). The lists fill in the focal length and sensor size, and anything can still be typed by hand. Add the guide scope (or off-axis guider) and guide camera to see the guiding scale next to the imaging scale. A plate solve's field of view is more exact than any of these sums, so you can type that in too. Each rig gets a colour, so several rigs can be planned side by side. Click a rig to plan with it: new targets use it, and so does the selected target. The rig in use is highlighted in its colour; its cog opens its settings.
- **Targets:** find an object by name or coordinates; the sky goes to it with your rig's frame drawn on it and a card just under the frame, where you add it as a single target or a mosaic of the size you pick. Clicking a labelled object on the sky (Messier, NGC, Sharpless and the other catalogues) does the same as finding it. Or browse and add one where you are. The search knows about 110 common names imagers use (Soul Nebula, Pacman, Elephant's Trunk, Horsehead…) and suggests them as you type; catalogue numbers work however they're written (Sh2-155, sh2 155, B33, ngc7000); anything else goes to SIMBAD, NED and VizieR. Coordinates can be "05 35 17, -05 23 28", "83.82 -5.39" or "20h51m +30 40". The rig's frame is drawn on sky survey images (DSS, SDSS, Pan-STARRS and others).
- **Sky overlays:** the **Show** buttons switch on a coordinate grid and constellation lines, borders and names. The **Objects** buttons switch on each catalogue by itself: Messier, NGC, IC, Sharpless (Sh2), LBN, LDN, Barnard, Cederblad, RCW, van den Bergh (vdB) and supernova remnants (SNR). All but Messier appear once you zoom in to about 20°. Your choices are remembered.
- **Browsing:** with no target panel open, drag around the sky freely (closing a target's panel with **Save** or ✕ leaves the target where it is): your rig's frame is drawn at the middle of the view, and **Add this target** at the bottom of the sky view starts a target there (named Field 1, Field 2…; rename it).
- **Framing by dragging:** while a target's panel is open, its frame or mosaic stays in the middle of the sky view; drag the sky underneath it to frame the shot. Tick "Lock position" once you're happy, so later panning doesn't move it. **Drag** (top left) sets how far the sky moves for each mouse drag: 1.5× by default, 1× to follow the mouse exactly. On a touch screen the sky follows your finger.
- **Panel order:** row by row (the default for ASIAIR rigs), or back and forth in DEC: panels are grouped by RA, and each group is swept through DEC, reversing direction each time. Which way the grid is swept follows the camera angle. The order is the order of the pasted or sent panels, so it's the order they're shot in; the panel table numbers them.
- **Mosaics:** set columns, rows, overlap (15% by default, as the ASIAIR app recommends) and angle. The panel centres and each panel's own angle are worked out on the sky, not on a flat grid.
- **Exposures:** give each target its exposure lines (type, exposure, gain, count, binning) and see the time per panel and for the whole mosaic. On a mono rig, each line also has a filter (L, R, G, B, Hα, SII, OIII), and the summary gives light time per filter. Whether a rig is mono comes from its camera: every camera in the list is a mono or a colour entry (models sold both ways are listed twice); a camera typed in by hand gets a **Sensor** setting instead.
- **Sending:** **Send these targets to your rig** (under the target list), or **Send…** at the bottom of a target's panel, opens the Send window: pick the rig, tick its targets (one, several or All), and send them the way that rig's controller takes. From a target's panel only that target is ticked. **To the ASIAIR:** in the Mac app, **Send to ASIAIR** enters the plans into the ASIAIR app for Mac, exposures included (see [Sending plans to the ASIAIR](#sending-plans-to-the-asiair)).
- **Into the ASIAIR app by hand:** "Copy this target" or "Copy all for <rig>" puts the panels on the clipboard in the ASIAIR app's own plan text format (the one its Share button writes). Paste it with Import on the app's Plan screen. Panels are named the way the app names its own mosaics, for example `NGC 7000_1-2`.
- **N.I.N.A. Target Scheduler:** set a rig's controller to "N.I.N.A. Target Scheduler" and the Send window saves a file for Target Scheduler's bulk import instead (see [Sending to N.I.N.A.'s Target Scheduler](#sending-to-ninas-target-scheduler)). Everything that differs follows the rig: panel names, the labels on the sky, and angles, which are shown as N.I.N.A.'s position angle.
- **When to shoot:** give a rig its site (latitude, longitude and the lowest altitude your horizon allows) and each target's panel charts its altitude through the night, with twilight, the moon and the meridian. It says in words when the target is usable, the moon's phase and distance, and how many such nights the light frames need. ‹ › step a night at a time.
- **Fit to object:** one button picks the columns, rows and camera angle that cover the object's catalogue size with the fewest panels (OpenNGC ellipses for galaxies; Sharpless and LBN sizes for big nebulae), and centres the target on it. **Undo** puts it back. Nebula sizes in catalogues are rough, so check the frame on the sky.
- **Progress from the Astro Rig Monitor:** if you run the [Astro Rig Monitor](https://github.com/dgsgc/astro-rig-monitor) with the ASIAIR's app port, its web page has **Show in Mosaic Planner**. That opens the planner with the light frames each panel has had, by name: panels are ticked off on the sky and in the panel list, with time to go. You can also open its `progress.json` with **Open saved file**.
- **Night mode** (top right, beside the title) turns the whole page red for use at the scope. The **Sky** picker also has a narrowband survey (OIII, Hα, SII; north of −17°) and a whole-sky hydrogen-alpha map for framing faint nebulae.
- **Saving your work:** **Save rigs & targets** (under the title) puts all your rigs and targets, with their mosaics, angles and exposures, in one JSON file, and **Open saved file** brings them back, to move them to another computer or between the web page and the app.
- **Tidy sidebar:** the Sky view and Rigs cards fold away to one line (showing the survey and the rig in use); the target card is split into Position, Camera angle, Mosaic and Exposures, with sending in its own card.

## Using it

### A quick tour

**1. Plan a mosaic.** Pick a rig on the left and **Find** an object: the sky goes to it and your rig's frame is drawn there. Choose the panels (1 × 1 for a single target, 2 × 2 and so on for a mosaic) and press **Add as target** or **Add as … mosaic** (or browse and press **Add this target**). The target's settings open in a panel over the sidebar, so the whole sky stays in view and you can still drag it to frame the target; **Save** or ✕ closes the panel and clicking the target in the list opens it again. The panels are drawn on the sky, numbered in the order they'll be shot; drag the sky underneath to frame it. Here a 600 mm refractor covers the North America and Pelican nebulae in four panels, with the NGC, IC and Sharpless labels switched on (the picture at the top).

**2. Plan every rig side by side.** Each rig has its own colour, and each target remembers its rig. The Sky view and Rigs cards fold away to one line when you don't need them. Here a 1370 mm RC needs six panels for the Soul Nebula.

![A 3×2 mosaic of the Soul Nebula for a second rig](docs/screenshots/another-rig.jpg)

**3. Set up the target.** The target card has its position, camera angle (as the ASIAIR shows it after a plate solve), mosaic size and overlap, panel order, and the exposure lines for every panel, with the time per panel and for the whole mosaic.

![A target's settings: exposure lines with filters, and when it's up tonight](docs/screenshots/target-settings.jpg)

**4. Send it to the ASIAIR.** In the Mac app, **Send to ASIAIR** opens this panel over the planner. With the ASIAIR app for Mac open and connected, press **Send to ASIAIR**: each target becomes its own ASIAIR plan, every panel with its exposure lines. (Here the ASIAIR app isn't open yet, so the panel says so.) Online, save a send file for the Plan Sender, or copy the panels and paste them into the ASIAIR app.

<img src="docs/screenshots/send-panel.png" alt="The Send to ASIAIR panel with one plan of four targets" width="460">

The screenshots use example rigs and targets.

### Getting it

**Mac app (Apple silicon):** **[download Astro Mosaic Planner](https://github.com/dgsgc/astro-mosaic-planner/releases/latest)**, unzip it and move it to Applications. It's the same planner, with the Plan Sender built in: **Send to ASIAIR** opens a panel that enters the plans into the ASIAIR app for Mac. Saving, opening and copying use normal Mac dialogs and the clipboard, and your rigs and targets are kept by the app.
- **First opening:** the app isn't signed with a paid Apple developer certificate, so right-click it, choose **Open**, then **Open** again (or System Settings → Privacy & Security → **Open Anyway**).
- **Accessibility:** to send to the ASIAIR it needs System Settings → Privacy & Security → **Accessibility** (the Send panel has a button that opens it). Updates keep this permission. If it ever asks again although the app is switched on there, remove it with **−** and add it again with **+**.
- **Bringing your plans:** press **Save rigs & targets** in the browser planner, then **Open saved file** with that file in the app.

**Online:** <https://dgsgc.github.io/astro-mosaic-planner/app/> works in any modern browser, iPad included. For the ASIAIR it saves a send file for the Plan Sender, or copies the panels.

**On a Mac, in your browser (without the app):** double-click **Open Planner.command**. It serves the planner on this Mac at <http://localhost:8077> and opens it in your browser. The first time, macOS may ask whether to open it: right-click it, choose **Open**, then **Open** again.
- **Same address every time:** your rigs and targets are kept by your browser for that address, so always open the planner the same way.
- **Running in the background:** the planner keeps running after the Terminal window closes, and double-clicking again reuses it.
- **Python:** it needs Python 3. If it's missing, macOS offers to install Apple's command line tools, which include it.

**Anywhere else:** serve the folder with any web server (browsers don't load the planner's modules from `file://`), for example:

```bash
python3 -m http.server 8077 --bind 127.0.0.1
```

then go to <http://localhost:8077>. It can also be hosted as-is on any static web host. The online copy is published by `.github/workflows/pages.yml`, which puts the project page (`site/`) at the top and the planner under `app/`.

## Sending plans to the ASIAIR

The planner can't write to an ASIAIR itself (the ASIAIR only takes plans from ZWO's app). Three ways to get a plan in:

- **Mac app (easiest):** press **Send to ASIAIR: this target** or **…all for <rig>**. A Send panel slides down with the plans; with the ASIAIR app for Mac open and connected, press **Send to ASIAIR** there and leave the mouse alone while it works. Each target becomes its own ASIAIR plan, every panel with its exposure lines; nothing is started. Details and limits: [helper/README.md](helper/README.md).
- **ASIAIR Plan Sender** (from the online planner; Mac, Apple silicon): tick the targets in the Send window and press **Save send file**, then open it in the [Plan Sender](helper/README.md) with the ASIAIR app open. Each target becomes its own ASIAIR plan, exposures included. [Download the Plan Sender](https://github.com/dgsgc/astro-mosaic-planner/releases/tag/sender-v0.1.2).
- **By hand:** copy the panels, paste them with Import in the ASIAIR app's plan, and add the exposure lines in the app.

## Sending to N.I.N.A.'s Target Scheduler

**Straight in:** with the free [Mosaic Planner Bridge](nina-plugin/) plugin in N.I.N.A., **Send to Target Scheduler** in the Send window adds the ticked targets to Target Scheduler on the N.I.N.A. PC: each becomes a project (a mosaic project for a mosaic, one target per panel) with its exposure plans by filter, or they go into a project you pick. It only adds, and backs Target Scheduler's database up first. Set the rig's **N.I.N.A. PC** address in its settings. N.I.N.A. needs to be running, so plan during the day and send when you power the rig up. The Mac app sends directly. In a browser, **Send to N.I.N.A.** opens the plugin's own Add page on the N.I.N.A. PC in a new tab, with the plan in the link; check it there and press **Add** (a web page can't call a PC on your network itself, but it can open a page there). The device needs to be on the same network or Tailscale.

**Plan now, send at dusk:** **Send later** in the Send window keeps the ticked targets under **Waiting to send** (below the target list), and the planner shows them in a popup when you next open it. When the rig is powered up and online, press **Send now**: it sends the targets as they are then. A N.I.N.A. rig sends straight from the Mac app, or opens the Add page from a browser; an ASIAIR rig (Mac app only) opens the Send panel, where you press Send to ASIAIR. Targets leave the list once the send is confirmed (Target Scheduler added them, or the Send panel finished), or with **Remove**.

**With a file:** Target Scheduler itself can't take targets over the network, so the planner can also save a CSV file for its bulk import: **Save file**. Each panel is one row (`name, ra, dec, rotation, roi, type`): named like `NGC 7000 Panel 1` in shooting order, J2000 coordinates, rotation as the sky position angle (east of north, as N.I.N.A. shows after a plate solve), and the target's name as `type`, so the import can pick one mosaic out of a file holding several.

In N.I.N.A., open Target Scheduler, select the profile, use bulk import, pick the file, choose a project and a template target for the exposure plans, and import. Turn on the project's Mosaic setting for a mosaic. The file can't carry exposures: Target Scheduler takes them from its own exposure templates, by filter.

## What the ASIAIR app does with the pasted text

Checked with ASIAIR app 3.0.0:

- **Paste adds targets to the open plan.** Make or open the plan first.
- **Exposures can't be pasted.** The app ignores any extra columns, so add the exposure lines to one panel in the app, then use that panel's copy button, "Copy Schedule to All".
- **Coordinates are J2000.** The app shows them precessed to today's date, so they look a little different. That's expected.
- **No camera angle is stored** for pasted targets. Plate-solve one frame before the first night and set the camera angle to match the angle here.
- **Angles are the ASIAIR's.** Every angle in the planner is the number the ASIAIR shows after a plate solve (or as "Rotation" in its sky atlas). The ASIAIR measures the other way round from a position angle: the frame's top points to 180° − angle, east of north.
- **Panel names:** `_<row>-<col>`, with row 1 along the frame's top and column 1 on its left (at ASIAIR angle 180°, top is north and left is east).
- The app is fussy about the format: Dec must use °, ′ and ″, not ' and ".

## Development

```bash
npm test
```

runs the geometry and search tests (Node 20 or later, no packages needed). One test checks the output against a real Telescopius export.

- `src/mosaic.js` — the geometry and CSV format, with no browser code.
- `src/equipment.js` — the equipment lists for the rig form (add a line to add a camera or telescope).
- `src/app.js` — the page: rigs, targets, the sky view, copying and sending (in the Mac app it asks the app through `window.webkit.messageHandlers.host`).
- `src/search.js` — finding targets: common names, catalogue numbers, then Sesame.
- `src/layers.js` — the sky overlays (grid, constellations and the object catalogues).
- `helper/` — the Mac apps (the planner app and the Plan Sender) and the command-line `asiair-send`; see [helper/README.md](helper/README.md).
- Sky view: [Aladin Lite](https://aladin.cds.unistra.fr/AladinLite/) 3.8.2 from jsDelivr. Survey images come from CDS HiPS servers and their mirrors at ESA and IRSA; the page uses the first copy that answers. Pan-STARRS, Mellinger and DESI Legacy only come from CDS, so they're unavailable when CDS is down; DSS colour, DSS red and SDSS colour have copies elsewhere. Common names are in `data/names.json`, made by `tools/build_names.py` (each name is mapped to a catalogue designation, whose position comes from Sesame); other names are looked up with the CDS Sesame service (CDS and Harvard copies). Constellation lines, borders and names and the Messier, NGC and IC lists come from [d3-celestial](https://github.com/ofrohn/d3-celestial) (BSD-3-Clause), loaded from jsDelivr. The complete Sharpless, LBN, LDN and Barnard catalogues are in `data/nebulae.json`, made from VizieR (CDS) by `tools/build_catalogues.py`: Sharpless 1959 (VII/20), Lynds 1965 (VII/9), Lynds 1962 (VII/7A), Barnard 1927 (VII/220A). Object sizes for Fit to object are in `data/sizes.json`, made from [OpenNGC](https://github.com/mattiaverga/OpenNGC) by Mattia Verga by `tools/build_sizes.py`; that file is under OpenNGC's licence, CC BY-SA 4.0. The Narrowband sky is the Northern Sky Narrowband Survey by Stefan Ziegenbalg (CC BY-NC-SA 4.0), and Hydrogen-alpha is Finkbeiner's (2003) whole-sky composite, both as CDS HiPS. Sun and moon positions for the altitude chart are worked out in the page (`src/sky.js`).

## Not affiliated

This is an unofficial tool. It isn't made or supported by ZWO. ASIAIR is a ZWO trademark.

## Licence

MIT: see [LICENSE](LICENSE). The planner and the N.I.N.A. plugin are both under it. Data and services from others keep their own licences (listed under Development above).
