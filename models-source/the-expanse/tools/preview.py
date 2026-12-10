"""Preview meshes (binary STL or OBJ) as a contact sheet: flat shading, painter's algorithm.

Usage: python -I preview.py <out.jpg> <mesh> [<mesh> ...]
Each mesh gets one row of four views.
"""
import struct
import sys

import numpy as np
from PIL import Image, ImageDraw

S = 420


def load(path):
    if path.lower().endswith('.obj'):
        v, f = [], []
        for line in open(path):
            if line.startswith('v '):
                v.append([float(x) for x in line.split()[1:4]])
            elif line.startswith('f '):
                idx = [int(t.split('/')[0]) for t in line.split()[1:]]
                for k in range(1, len(idx) - 1):
                    f.append([idx[0], idx[k], idx[k + 1]])
        v = np.array(v)
        f = np.array(f) - 1
        return v[f]
    data = open(path, 'rb').read()
    if data[:5] == b'solid' and b'facet' in data[:400]:
        nums = [float(x) for line in data.decode('ascii', 'ignore').splitlines() if 'vertex' in line for x in line.split()[1:4]]
        return np.array(nums).reshape(-1, 3, 3)
    n = struct.unpack_from('<I', data, 80)[0]
    rec = np.frombuffer(data, dtype=np.dtype([('n', '<3f4'), ('v', '<9f4'), ('a', '<u2')]), count=n, offset=84)
    return rec['v'].reshape(-1, 3, 3).astype(np.float64)


def rot(yaw, pitch):
    cy, sy, cp, sp = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch)
    ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    rx = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
    return rx @ ry


def render(tris, yaw, pitch):
    c = (tris.reshape(-1, 3).max(0) + tris.reshape(-1, 3).min(0)) / 2
    t = (tris - c) @ rot(yaw, pitch).T
    ext = np.abs(t[..., :2]).max() * 1.05
    n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    light = np.array([0.4, 0.5, 0.75]); light /= np.linalg.norm(light)
    shade = np.abs(n @ light) * 0.8 + 0.15
    order = np.argsort(t[..., 2].mean(1))  # far (negative z) first: camera on +z
    img = Image.new('RGB', (S, S), (12, 12, 16))
    d = ImageDraw.Draw(img)
    xy = (t[..., :2] / ext * 0.5 + 0.5) * S
    xy[..., 1] = S - xy[..., 1]
    for i in order:
        g = int(255 * shade[i])
        p = xy[i]
        d.polygon([(p[0, 0], p[0, 1]), (p[1, 0], p[1, 1]), (p[2, 0], p[2, 1])], fill=(g, g, g))
    return img


out, paths = sys.argv[1], sys.argv[2:]
sheet = Image.new('RGB', (S * 4, S * len(paths)))
for r, path in enumerate(paths):
    tris = load(path)
    lo, hi = tris.reshape(-1, 3).min(0), tris.reshape(-1, 3).max(0)
    print(path.split('/')[-1].split('\\')[-1], len(tris), 'tris; extent', np.round(hi - lo, 2))
    for k, (yaw, pitch) in enumerate([(0, 0), (np.pi / 2, 0), (0, np.pi / 2), (0.7, 0.5)]):
        sheet.paste(render(tris, yaw, pitch), (k * S, r * S))
    ImageDraw.Draw(sheet).text((6, r * S + 6), path.replace('\\', '/').split('/')[-1], fill=(255, 200, 80))
sheet.save(out, quality=85)
