#!/usr/bin/env python3
"""Remove consecutive duplicate waypoints from a .drawio file (dot's ortho
replay can emit redundant identical points)."""
import re
import sys

def dedup_points(m):
    full = m.group(0)
    points = re.findall(r'<mxPoint x="([-\d.]+)" y="([-\d.]+)"/>', full)
    if not points:
        return full
    deduped = []
    for p in points:
        if not deduped or deduped[-1] != p:
            deduped.append(p)
    if len(deduped) == len(points):
        return full  # no change
    inner = "".join(f'<mxPoint x="{x}" y="{y}"/>' for x, y in deduped)
    return f'<Array as="points">{inner}</Array>'

def main():
    path = sys.argv[1]
    with open(path, encoding="utf-8") as f:
        src = f.read()
    out = re.sub(r'<Array as="points">.*?</Array>', dedup_points, src, flags=re.S)
    with open(path, "w", encoding="utf-8") as f:
        f.write(out)
    changed = out != src
    print(f"dedup: {'changed' if changed else 'no change'}")

if __name__ == "__main__":
    main()
