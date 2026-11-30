# ASIAIR Plan Sender

A small Mac app that puts complete plans from the [Astro Mosaic Planner](../README.md) into the ASIAIR app for Mac: every mosaic panel as a target, with its exposure lines. Each planner target becomes its own ASIAIR plan. You can do it in daylight with the ASIAIR on a desk; nothing is ever started.

It works the ASIAIR app the way you would, through macOS accessibility: it creates the plan, pastes the panels with the app's own Import, and adds the exposure lines to every panel (see [What it does](#what-it-does-and-doesnt-do)). ZWO's app does the actual saving to the ASIAIR.

Unofficial. Not made or supported by ZWO.

You don't need to handle any files: in the planner (in your browser on the Mac), **Send to ASIAIR** opens Plan Sender with the plans already loaded.

## What you need

- A Mac with Apple silicon (M1 or later), macOS 13 or later. The ASIAIR app only runs on these.
- The ASIAIR app for Mac, from the App Store, connected to your ASIAIR. Tested with ASIAIR app 3.0.0 and ASIAIR firmware 14.39 (2-panel plans with exposure lines at gain 100 and gain 0, sent to an ASIAIR Mini on 26 Nov 2026, from Plan Sender and from the planner app).
- The [planner](https://dgsgc.github.io/astro-mosaic-planner/app/) open in a browser on the same Mac.

## Install

1. Download `ASIAIR-Plan-Sender.zip` from [its release](https://github.com/dgsgc/astro-mosaic-planner/releases/tag/sender-v0.1.3), unzip it, and move **ASIAIR Plan Sender** to Applications.
2. **First opening:** the app isn't signed with a paid Apple developer certificate, so macOS warns about it. Right-click (or Control-click) the app and choose **Open**, then **Open** again. On recent macOS versions you may instead need System Settings → Privacy & Security → **Open Anyway**. You only do this once.
3. **Allow it to operate other apps:** the first time, Plan Sender shows a button to open the right settings page. In System Settings → Privacy & Security → **Accessibility**, turn on **ASIAIR Plan Sender**. Updates keep this permission. If Plan Sender ever asks while it is switched on there, the setting belongs to an older copy: remove it with **−**, add the app again with **+** and switch it on.

Prefer to build it yourself? See [Building](#building) below.

## Using it

1. Open the ASIAIR app and connect it to the ASIAIR the plans are for.
2. In the planner, open **Send**, tick the targets and press **Send to ASIAIR**. Plan Sender opens with the plans (the first time, your browser asks whether to open it). Untick any you don't want.
3. Press **Send to ASIAIR** in Plan Sender. Plan Sender brings the ASIAIR app to the front and works through each plan, about a minute per plan.
   - **Don't use the mouse or keyboard until it says it's done.** A few of the app's buttons only respond to a real click, so Plan Sender moves the pointer.
   - Keep the Mac unlocked. Plan Sender keeps the screen awake while it works.
4. Check the plans in the ASIAIR app, then start one when you're ready, as usual.

Nothing opens? Check Plan Sender is in Applications and has been opened once, then press **Send to ASIAIR** in the planner again. You can also use the planner's **Save as a file** and open the `.asiairplan` file in Plan Sender (double-click it, drop it on the window, or use **Open…**).

If the ASIAIR app is on its main screen in another mode (Preview, Live…), Plan Sender switches it to Plan mode and opens the plan page first.

## What it does and doesn't do

For each plan in the file it:

1. refuses to start if the ASIAIR already has a plan with that name
2. creates a new plan with that name (plan options are left at the app's defaults)
3. imports the panels with the app's **Import**
4. adds each exposure line (type, exposure, gain, count, binning) to the first panel, and checks each line on screen
5. gives every panel the same lines. When every line uses the camera's default gain, it answers the app's "Apply current sequence and settings to all importing targets" with **Apply**. When a line has its own gain, it answers **Cancel** and adds the lines to each panel itself, because the app's Apply copies everything except the gain (the other panels get "Default Gain"). That takes longer, about 10–15 seconds per line per panel, and the app then leaves those panels unticked, so Plan Sender ticks them again, checking the plan's target count after each tick

It never starts a plan, never presses the shutter or any mount, guiding, focus or camera control, and never changes or deletes your existing plans. It stops at the first thing it doesn't expect and says what happened. When it stops, it saves a description of the screen to your Desktop (`plan-sender-debug-….txt`), which helps if you report a problem.

## Known limits

- **Filters:** exposure lines arrive without a filter for now (Plan Sender says so); set each line's filter in the ASIAIR app. Matching the planner's filters to your wheel's names is ready, waiting on a test with a filter wheel.
- **Plan options** (auto guiding, meridian flip, cooling, start and end times, end-of-plan actions) are left at the app's defaults. Set them in the app afterwards.
- **Pop-ups:** if the ASIAIR app shows a message while Plan Sender works (for example "Device Changed"), Plan Sender stops. Close the message, delete the half-made plan in the app, and send again.
- **Updates to the ASIAIR app** can move or rename its controls. If Plan Sender stops working after an update, please report it.
- The ASIAIR app's window should stay its normal size.

## Building

You need Apple's command line tools (`xcode-select --install`).

**Signing:** by default the apps get an ad-hoc signature, so macOS treats every new build as a new app and asks for Accessibility again. Run `tools/make-signing-cert.sh` once to make a free code-signing certificate of your own (kept in its own keychain in `~/.asiair-signing`, not your login keychain); `build.sh` then signs with it, and permissions survive new builds. `SIGN_IDENTITY="…" ./build.sh` uses another certificate, such as an Apple Developer ID.

**Icons:** `swift tools/make_icon.swift` draws both app icons (a night-sky tile with a 2×2 mosaic over a galaxy; Plan Sender adds a send badge) into `Resources/PlannerIcon.icns` and `Resources/AppIcon.icns`.

```bash
./build.sh
```

This builds `build/ASIAIR Plan Sender.app` and its zip for releases, the retired planner app `build/Astro Mosaic Planner.app` (`Sources/Planner/`, the planner page bundled with the Send panel; no longer released), and a command-line version, `build/asiair-send`:

```bash
build/asiair-send check my-plans.asiairplan   # show what would be sent
build/asiair-send send my-plans.asiairplan    # send it (add --verbose for detail)
build/asiair-send plans                       # list the plans on the ASIAIR
build/asiair-send dump                        # list the ASIAIR app's controls (read-only)
```

The command-line version needs the same Accessibility permission, given to the Terminal app you run it from.

**Links:** Plan Sender opens `asiairplan://send#p=<base64url send file>` links; that's how the planner hands it plans (`Sources/App/App.swift`). The plan stays after the `#`, so nothing goes over the network.

**The retired planner app:** `"Astro Mosaic Planner.app/Contents/MacOS/Astro Mosaic Planner" --check [picture.png]` loads the planner, prints what works (sky view, storage, data files, name lookups) as JSON, saves a picture of the page and quits. For the guide's screenshots it also takes `--seed plan.json` (a plan file loaded into throwaway storage, so the app's own rigs and targets aren't touched), `--size 1440x900`, `--wait 45` (seconds, for the sky images to load), `--js "…"` (run on the page first, for example to scroll) and `--send-picture panel.png` (opens the Send panel for the selected target and pictures it; nothing is sent). Inside the app the page talks to the app through `window.webkit.messageHandlers.host` (save a file, copy, send to the ASIAIR); the same page in a browser works as before.

## How it finds things

- **Named controls:** most of the ASIAIR app's controls have accessibility names ("Import", "Confirm", "Bin2", "plan copy"…), and Plan Sender only presses those.
- **Unnamed buttons:** the two that have no name (the plan-page button and the plan-list button) are found by their exact place next to named ones. After each press, Plan Sender checks that the expected screen appeared.
- **Pop-ups:** the app's pop-ups are invisible to accessibility, so their buttons are tapped at their measured spot, only while the page underneath shows that the pop-up should be there.
