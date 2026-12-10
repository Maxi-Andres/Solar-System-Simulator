"""Assemble Syfy's Canterbury print kit (thing:1235667, the 13.7 in OBJs) into one ship.

Usage: python -I assemble_canterbury.py <kit files dir> <out.obj> [json overrides]
Output frame: x across, y up, z toward the bow; millimetres of the 13.7 in print.
Each part: (file, sx, sy, sz, dx, dy, dz): coordinates multiplied by the signs, then offset.
"""
import json
import sys

import numpy as np

kit, out = sys.argv[1], sys.argv[2]
over = json.loads(sys.argv[3]) if len(sys.argv) > 3 else {}

MID_END = 98.57

PARTS = {
    'Mid': ['Canterbury_Mid_13.7in.OBJ', -1, -1, 1, 0, 0, 0],
    'Front': ['Canterbury_Front_13.7in.OBJ', -1, -1, 1, 0, 0, MID_END],
    'Back': ['Canterbury_Back_13.7in.obj', 1, -1, -1, 0, 0, 0],
    # Under the Back's raised stern block, the dome in the boosters: as the kit's own photos show it,
    # brought closer after Maxi's look (2026-12-07). 355 mm long; the kit says 13.7 in (348 mm).
    'Core': ['Canterbury_Core_13.7in.OBJ', 1, -1, -1, 0, -14, -58],
    'Boosters': ['Canterbury_Boosters_13.7in.OBJ', 1, -1, -1, 0, -14, -108],
    # Where the Top goes is the least sure: on the stern block, standing.
    'Top': ['Canterbury_Top_13.7in.OBJ', 1, 1, -1, 0, 32, -70, [0, 2, 1]],
}
for k, v in over.items():
    PARTS[k] = v

vs, fs, base = [], [], 0
for name, spec in PARTS.items():
    fn, sx, sy, sz, dx, dy, dz = spec[:7]
    perm = spec[7] if len(spec) > 7 else [0, 1, 2]
    if fn is None:
        continue
    v, f = [], []
    for line in open(f'{kit}/{fn}'):
        if line.startswith('v '):
            v.append([float(t) for t in line.split()[1:4]])
        elif line.startswith('f '):
            idx = [int(t.split('/')[0]) for t in line.split()[1:]]
            for j in range(1, len(idx) - 1):
                f.append([idx[0], idx[j], idx[j + 1]])
    v = np.array(v)[:, perm] * [sx, sy, sz] + [dx, dy, dz]
    f = np.array(f) - 1
    if sx * sy * sz * (1 if perm in ([0, 1, 2], [1, 2, 0], [2, 0, 1]) else -1) < 0:  # a mirror: keep the faces' winding outward
        f = f[:, ::-1]
    vs.append(v)
    fs.append(f + base)
    base += len(v)
    print(name, len(f), 'tris; z', v[:, 2].min().round(2), v[:, 2].max().round(2), 'y', v[:, 1].min().round(2), v[:, 1].max().round(2))
V, F = np.concatenate(vs), np.concatenate(fs)
with open(out, 'w') as fh:
    fh.write('# The Canterbury, SYFY (Syfy Labs with Voodoo Manufacturing), thing:1235667, assembled\n')
    fh.write(''.join(f'v {a:.4f} {b:.4f} {c:.4f}\n' for a, b, c in V))
    fh.write(''.join(f'f {a + 1} {b + 1} {c + 1}\n' for a, b, c in F))
print('total', len(F), 'length', (V[:, 2].max() - V[:, 2].min()).round(1))
