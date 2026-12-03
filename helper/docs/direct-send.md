# Direct send to an ASIAIR (advanced)

The normal way the Plan Sender puts a plan on an ASIAIR is to drive the **ASIAIR
app for Mac** through macOS Accessibility: it types your plan into the app the
same way you would. That works without anything unofficial, but it can only set
what the app's plan screen exposes, and it needs the app open and in front.

**Direct send** is an optional, advanced alternative. It writes the plan straight
to the ASIAIR over the same connection the ASIAIR app uses (its port 4700),
so:

- no ASIAIR app needed — the plan lands on the ASIAIR itself;
- **per-line gain and per-line filter go in directly**, with no clicking through
  the app's screens (the Accessibility route sets them too, but only when the
  wheel is connected in the ASIAIR app, and more slowly);
- a mosaic arrives as one plan with a target per panel, exactly as the planner
  laid it out.

It is **off by default** and most people don't need it. Turn it on only if you
want N.I.N.A.-style, one-click sending and you're willing to do the one-time
setup below.

## Why there's a setup step

ZWO doesn't publish the 4700 interface, and the ASIAIR gates it behind a
challenge-and-signature handshake. Signing the challenge needs an RSA key that
ZWO ships **inside their own app**. The Plan Sender does **not** contain that key
and never will: it would be ZWO's file, not ours to distribute.

Instead, direct send uses **your own** copy of the key, which you take out of
**your own** copy of the ASIAIR app, for talking to **your own** ASIAIR. In the
United States that kind of personal interoperability is what the DMCA's
§1201(f) reverse-engineering exemption is about; other countries have their own
rules. This is unofficial and unsupported by ZWO, it can stop working after a
firmware or app update, and you use it **at your own risk**. If that's not for
you, the normal Accessibility route needs none of this.

Other community projects (for example `seestar_alp`) take the same approach:
each user supplies a key from the app they already own.

## Getting your key (once)

The key is a short PEM text block (`-----BEGIN PRIVATE KEY----- … -----END
PRIVATE KEY-----`) embedded in the ASIAIR Android app's native library
`libopenssllib.so`. You pull it out of an app package **you downloaded for your
own device**:

1. Get the ASIAIR Android app package (`.apk` or `.xapk`) — from a device you
   own, or from a mirror that serves the APK you're licensed to use.
2. An `.xapk`/`.apk` is just a zip. Unzip it and find `lib/<arch>/libopenssllib.so`
   (any architecture's copy holds the same key).
3. Pull the PEM block out of that file. A one-liner with no extra tools:

   On **macOS or Linux**, a one-liner with no extra tools:

   ```bash
   strings libopenssllib.so | \
     awk '/-----BEGIN .*PRIVATE KEY-----/{f=1} f{print} /-----END .*PRIVATE KEY-----/{f=0}' \
     > asiair-key.pem
   ```

   On **Windows** (PowerShell), read the library and pull the block out:

   ```powershell
   $t = [IO.File]::ReadAllText("libopenssllib.so", [Text.Encoding]::ASCII)
   if ($t -match '(?s)-----BEGIN [A-Z ]*PRIVATE KEY-----.*?-----END [A-Z ]*PRIVATE KEY-----') {
     $Matches[0] | Set-Content asiair-key.pem -NoNewline
   }
   ```

   (Community extractors such as `air-control`'s `extract_key.py` or
   `seestar_alp` do the same thing and also scan the nested zip for you.)
4. Check it looks like a key: the file should start with `-----BEGIN PRIVATE KEY-----`.

Keep `asiair-key.pem` somewhere private on your computer — it's the same key in
every copy of the app, but there's no reason to pass it around, and it isn't
yours to publish. A sensible home is e.g. `~/.asiair-key.pem` (macOS) or your
user folder (Windows).

The leading dot in `~/.asiair-key.pem` makes it a hidden file. That's fine — the
Plan Sender's **Choose…** dialog shows hidden files (on macOS press **⌘⇧.** if
you don't see it) — but if you'd rather it just appear, save it somewhere plain
like `~/Documents/asiair-key.pem` (macOS) or `Documents\asiair-key.pem`
(Windows) instead. The Sender remembers the file once you've picked it.

## Using direct send

On **macOS**, direct send is a tick-box inside the Plan Sender:

1. In the Plan Sender, tick **Direct send (advanced)**.
2. Enter your **ASIAIR's address** (its IP, e.g. `192.168.1.10`, or its
   `.local` name).
3. Choose your **RSA key file** (the `asiair-key.pem` from above). The app
   remembers both for next time.
4. Load the plan(s) as usual (from the planner's *Send to ASIAIR*, or a saved
   send file), tick the ones you want, and press **Send direct to ASIAIR**.

On **Windows**, direct send *is* the whole app (there's no Mac-style ASIAIR app
to drive): install the [ASIAIR Plan Sender for Windows](../windows/README.md),
then in the planner press **Send to ASIAIR** (or open a saved `.asiairplan`
file). Its window asks for the same ASIAIR address and key file, and sends the
ticked plans the same way.

What it does, and the limits it keeps:

- Each plan becomes **one ASIAIR plan**. Nothing is ever
  started: the Plan Sender never begins a plan, never moves the mount and never
  touches the camera. You review the plan on the ASIAIR, then start it
  yourself when ready.
- It refuses to write while a plan is already **running** on that ASIAIR.
- Each exposure line's **filter** is matched to a slot on your wheel by name
  (`Ha` matches `H`, `OIII` matches `O`, and so on). If a filter doesn't match
  any slot, the send stops and tells you which one — rename it in the planner,
  or set that line on the rig.

## Troubleshooting

- **First direct send fails, then works** — the first time, macOS asks to let the
  Plan Sender use your local network. The first attempt can fail (it looks like
  "couldn't reach the ASIAIR") while that prompt appears; allow it, then press
  Send again. On Windows, allow the app through the firewall if asked.
- **"Couldn't reach … on port 4700"** — the ASIAIR is off, on a different
  address, or not on your network. Check the address. (First time: see above.)
- **"The ASIAIR rejected the key"** — the key didn't verify. Make sure you
  extracted a complete PEM block, and that it's the ASIAIR app's key (not some
  other key the scan happened to find). A very different firmware could, in
  principle, use a different key.
- **"A plan is running on the rig"** — stop the current plan on the ASIAIR
  first; direct send won't write over a live run.
- **A filter won't match** — the message names it. Rename the planner's filter
  to match your wheel's slot label, or set that one line on the rig by hand.
