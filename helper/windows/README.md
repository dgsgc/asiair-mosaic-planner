# ASIAIR Plan Sender for Windows

The Windows version of the [ASIAIR Plan Sender](../README.md). It sends planner
plans **straight to your ASIAIR** over its own connection (port 4700), with
exposures, per-line gain and filters — the same "Direct send" the Mac app does.
Each plan becomes its own ASIAIR plan, **created switched off**; nothing is ever
started.

Unofficial. Not made or supported by ZWO.

There's no Accessibility route on Windows (that drives the Mac ASIAIR app), so
direct send is the whole app here, and it needs the one-time key setup in
[docs/direct-send.md](../docs/direct-send.md).

## What you need

- Windows 10 or 11 (x64), with Microsoft Edge (every Windows 10/11 PC has it).
- The [planner](https://astroimagingtools.com/astro-target-planner/app/) open in
  a browser on the same PC.
- Your own ASIAIR RSA key — see [docs/direct-send.md](../docs/direct-send.md).

## Using it

1. Install `ASIAIR-Plan-Sender-Setup.exe` (per-user; no admin needed).
2. In the planner, open **Send**, tick the targets and press **Send to ASIAIR**.
   The sender opens with the plans loaded (the first time, your browser asks
   whether to open it). Or use **Save as a file** and open the `.asiairplan`.
3. Enter your **ASIAIR's address**, **Choose** your key file (remembered after),
   tick the plans, and press **Send direct to ASIAIR**.
4. The plans arrive switched off. Open them in the ASIAIR app, check them, then
   enable and start.

The window runs on Microsoft Edge in app mode; the app itself is a small local
program that talks only to your ASIAIR and never to the internet. The key and
the plans stay on your PC (the window is served from 127.0.0.1 only).

## Building

Runs on Windows; needs [Inno Setup 6](https://jrsoftware.org/isinfo.php) (the
build installs it with Chocolatey if it's missing). It downloads a pinned
standalone Python and bundles it with `cryptography` and the `sendwin` package.

```powershell
powershell -ExecutionPolicy Bypass -File windows\build.ps1
```

Result: `windows\build\ASIAIR-Plan-Sender-Setup.exe`.

## How it works

- `sendwin\core.py` — the ASIAIR 4700 client (RSA handshake, `import_plan`), the
  planner-file parser, and the filter→slot matching. The same logic as the Mac
  app's `AirRPC.swift` / `DirectSend.swift`.
- `sendwin\server.py` — a tiny localhost web server (127.0.0.1 only, one-time
  token) that serves the send page and its JSON API.
- `sendwin\page.html` — the window's page.
- `sendwin\__main__.py` — decodes the `asiairplan://` link or file, starts the
  server, opens the Edge window, and exits when the window closes.

The installer registers the `asiairplan://` link and the `.asiairplan` file type
for the current user, and adds a Start-menu shortcut (which opens an empty
window). Settings live in `%LOCALAPPDATA%\ASIAIR Plan Sender` and are kept on
uninstall.
