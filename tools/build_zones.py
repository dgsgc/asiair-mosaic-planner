#!/usr/bin/env python3
"""Make data/zones.json from the IANA time zone database's zone.tab (public
domain): each zone's name and the position of its main city, so the planner
can suggest a rig's time zone from its latitude and longitude (the nearest
zone city). Run: python3 tools/build_zones.py [path/to/zone.tab]"""
import json, re, sys
from pathlib import Path

src = Path(sys.argv[1] if len(sys.argv) > 1 else '/usr/share/zoneinfo/zone.tab')
def deg(text, width):
    sign = -1 if text[0] == '-' else 1
    d = int(text[1:1 + width]); m = int(text[1 + width:3 + width]); s = int(text[3 + width:5 + width] or 0)
    return sign * round(d + m / 60 + s / 3600, 3)
zones = []
for line in src.read_text().splitlines():
    if line.startswith('#') or not line.strip():
        continue
    cc, coords, tz = line.split('\t')[:3]
    lat, lon = re.match(r'([+-]\d+)([+-]\d+)$', coords).groups()
    zones.append([tz, deg(lat, 2), deg(lon, 3)])
zones.sort()
out = Path(__file__).resolve().parent.parent / 'data' / 'zones.json'
out.write_text(json.dumps({'source': 'IANA tz database zone.tab (public domain)', 'zones': zones}, separators=(',', ':')))
print(f'{len(zones)} zones → {out}')
