#!/usr/bin/env python3
"""Builds data/sizes.json: object sizes for "Fit to object", from OpenNGC.

OpenNGC (github.com/mattiaverga/OpenNGC, CC BY-SA 4.0) lists every NGC and IC
object, with Messier numbers and common names, and a major and minor axis in
arcminutes and a position angle for most. Only objects at least 3' across are
kept: anything smaller fits in one frame of any rig. The file is under the same
licence as OpenNGC. Run it again only to refresh the file; the planner itself
never asks GitHub.

    python3 tools/build_sizes.py
"""
import csv
import io
import json
import pathlib
import re
import urllib.request

BASE = "https://raw.githubusercontent.com/mattiaverga/OpenNGC/master/database_files/"
MIN_SIZE = 3.0  # arcminutes
OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "sizes.json"


def rows(name):
    with urllib.request.urlopen(BASE + name, timeout=60) as r:
        return list(csv.DictReader(io.StringIO(r.read().decode("utf-8")), delimiter=";"))


def degrees(text, hours):
    sign = -1 if text.strip().startswith("-") else 1
    h, m, s = (abs(float(x)) for x in text.strip().lstrip("+-").split(":"))
    return round(sign * (h + m / 60 + s / 3600) * (15 if hours else 1), 4)


def tidy(name):
    """NGC0224 -> NGC 224, IC0434 -> IC 434, keeping any letter (NGC 2237A)."""
    m = re.match(r"^(NGC|IC)0*(\d+)\s*([A-Z]?)$", name)
    return f"{m.group(1)} {m.group(2)}{m.group(3)}" if m else name


def main():
    objects = []
    for row in rows("NGC.csv") + rows("addendum.csv"):
        try:
            major = float(row["MajAx"])
        except ValueError:
            continue
        if major < MIN_SIZE or row["Type"] in ("Dup", "NonEx") or not row["RA"]:
            continue
        minor = float(row["MinAx"]) if row["MinAx"] else major
        pa = float(row["PosAng"]) if row["PosAng"] else None
        names = [tidy(row["Name"])]
        if row["M"]:
            names.append(f"M{int(row['M'])}")
        names += [n.strip() for n in row["Common names"].split(",") if n.strip()]
        names += [i.strip() for i in row["Identifiers"].split(",") if re.match(r"^(LBN|C) \d+$", i.strip())]
        objects.append([names, degrees(row["RA"], True), degrees(row["Dec"], False),
                        round(major, 1), round(minor, 1), pa, row["Type"]])
    OUT.write_text(json.dumps({
        "source": "OpenNGC by Mattia Verga (github.com/mattiaverga/OpenNGC), CC BY-SA 4.0",
        "format": "[names, RA J2000 deg, Dec J2000 deg, major axis arcmin, minor axis arcmin, position angle deg or null, OpenNGC type]",
        "objects": objects,
    }, ensure_ascii=False, separators=(",", ":")))
    print(f"{len(objects)} objects -> {OUT}")


if __name__ == "__main__":
    main()
