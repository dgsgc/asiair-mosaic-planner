"""Offline self-test: no rig, no key. Proves the engine parses a plan, maps
filters to wheel slots, and builds the import_plan calls correctly. Run by the
build (and CI) to check the bundled Python works.

    pythonw -s -B -m sendwin._selftest    (exit 0 = OK)
"""

import json
import sys

from . import core

SAMPLE = {
    "format": "asiair-plan-sender", "version": 1,
    "plans": [{
        "name": "Sender test RPC",
        "importText": "Name,RA,DEC,Angle\nNGC 7000,20h58m18s,+44d31m12s,0",
        "targets": [{"name": "NGC 7000", "ra": 314.578, "dec": 44.52}],
        "exposures": [
            {"type": "Light", "exposure": 300, "gain": 100, "count": 20, "bin": 1, "filter": "Ha"},
            {"type": "Light", "exposure": 300, "gain": 100, "count": 20, "bin": 1, "filter": "OIII"},
        ],
    }],
}
WHEEL = ["L", "R", "G", "B", "S", "H", "O", "8"]


def check(cond, msg):
    if not cond:
        raise AssertionError(msg)


def main() -> int:
    plans = core.parse_plan_file(json.dumps(SAMPLE).encode(), "self-test")
    check(len(plans) == 1 and plans[0].name == "Sender test RPC", "plan parse")
    check(plans[0].filters == ["Ha", "OIII"], "filters")

    check(core.pick_filter("Ha", WHEEL) == "H", "Ha -> H")
    check(core.pick_filter("OIII", WHEEL) == "O", "OIII -> O")
    check(core.pick_filter("Lum", ["Lum", "Red"]) == "Lum", "Lum -> Lum")
    check(core.pick_filter("Z", WHEEL) is None, "unknown -> None")

    calls = core.build_calls(plans[0], 7, WHEEL)
    # envelope, targets, then one seqs call per target
    check(calls[0][0] == "import_plan" and calls[0][1][0]["enable"] is True, "envelope enabled (not started)")
    tgt = calls[1][1][0]["targets"][0]
    check(abs(tgt["target_coord"][0] - 314.578 / 15.0) < 1e-6, "RA -> hours")
    check(tgt["target_coord"][1] == 44.52, "Dec kept")
    seqs = calls[2][1][0]["targets"][0]["seqs"]
    check(seqs[0]["filter"] == 5 and seqs[1]["filter"] == 6, "filter slots 5/6")
    check(seqs[0]["gain"] == 100, "per-line gain kept")

    # a filter with no slot must be refused clearly
    bad = core.Plan("x", plans[0].targets, [core.Exposure("Light", 60, 1, 1, filter="SII")])
    try:
        core.build_calls(bad, 1, ["L", "R", "G", "B"])
        raise AssertionError("unmatched filter should raise")
    except core.RPCError:
        pass

    # link round-trip
    import base64
    data = json.dumps(SAMPLE).encode()
    url = "asiairplan://send#p=" + base64.urlsafe_b64encode(data).decode().rstrip("=")
    check(core.decode_link(url) == data, "link decode")

    print("sendwin self-test OK, version", __import__("sendwin").__version__)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as e:  # noqa: BLE001
        print("SELF-TEST FAILED:", e)
        sys.exit(1)
