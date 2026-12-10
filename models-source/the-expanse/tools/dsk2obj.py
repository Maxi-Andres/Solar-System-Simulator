"""Read a SPICE DSK type 2 file (a DAS file, little-endian IEEE) and write its plates as an OBJ.

Usage: python -I dsk2obj.py <in.bds> <out.obj>
"""
import struct
import sys

REC = 1024
inp, out = sys.argv[1], sys.argv[2]
data = open(inp, 'rb').read()
assert data[:8] == b'DAS/DSK ', data[:8]
nresvr, nresvc, ncomr, ncomc = struct.unpack_from('<4i', data, 68)
assert data[84:92] == b'LTL-IEEE', data[84:92]
nrec = len(data) // REC

def rec(n):  # 1-based record
    return data[(n - 1) * REC: n * REC]

dirrec = 2 + nresvr + ncomr
chars, dps, ints = [], [], []
CYCLE = ['c', 'd', 'i']
while dirrec:
    d = struct.unpack('<256i', rec(dirrec))
    fwd = d[1]
    typ = {1: 'c', 2: 'd', 3: 'i'}[d[8]]
    r = dirrec + 1
    k = 9
    first = True
    while k < 256 and d[k] != 0:
        cnt = d[k]
        if not first:
            idx = CYCLE.index(typ)
            typ = CYCLE[(idx + (1 if cnt > 0 else -1)) % 3]
        first = False
        for _ in range(abs(cnt)):
            b = rec(r)
            if typ == 'c':
                chars.append(b)
            elif typ == 'd':
                dps.extend(struct.unpack('<128d', b))
            else:
                ints.extend(struct.unpack('<256i', b))
            r += 1
        k += 1
    dirrec = fwd

ranges = struct.unpack('<256i', rec(2 + nresvr + ncomr))[2:8]
print('ranges c,d,i:', ranges, 'read', len(dps), len(ints))
dps = dps[:ranges[3]]
ints = ints[:ranges[5]]

# DLA: the first ints are the list's pointers; a segment's DLA descriptor is 8 ints:
# back, fwd, ibase, isize, dbase, dsize, cbase, csize.
print('first ints', ints[:20])
# Find NV, NP in the int data.
NV, NP = 25350, 49152
for s in range(len(ints) - 1):
    if ints[s] == NV and ints[s + 1] == NP:
        break
else:
    raise SystemExit('nv/np not found')
print('nv at int', s, ints[s:s + 12])
# Plates: the first run of 3*NP ints all in 1..NV after s.
p = s + 2
while not all(1 <= v <= NV for v in ints[p:p + 3 * NP]):
    p += 1
plates = ints[p:p + 3 * NP]
print('plates at int', p, 'offset from nv', p - s, plates[:6], 'max', max(plates))
# Vertices: a run of 3*NV dps whose bounds match the summary's.
xb = (-17.5650, 15.0934)
for q in range(len(dps) - 3 * NV):
    if abs(dps[q] - xb[0]) < 1e-3 and abs(dps[q + 1] - xb[1]) < 1e-3:
        break
print('bounds at dp', q, dps[q:q + 10])
vstart = q + 6 + 3 + 1
verts = dps[vstart:vstart + 3 * NV]
xs, ys, zs = verts[0::3], verts[1::3], verts[2::3]
print('vertex bounds', min(xs), max(xs), min(ys), max(ys), min(zs), max(zs))
with open(out, 'w') as f:
    f.write('# 433 Eros, Gaskell shape model (NEAR MSI), Q=64; via NAIF DSK; km, EROS_FIXED\n')
    for i in range(NV):
        f.write(f'v {xs[i]:.5f} {ys[i]:.5f} {zs[i]:.5f}\n')
    for j in range(NP):
        a, b, c = plates[3 * j: 3 * j + 3]
        f.write(f'f {a} {b} {c}\n')
print('wrote', out)
