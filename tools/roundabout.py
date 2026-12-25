# Turns the mapped lanes of the Olive Mill roundabout (OpenStreetMap) into clean outlines for the game.
#   python tools/roundabout.py   -> writes src/data/roundabout.json
# Everything is in game metres: x east, z south. Needs numpy.
import json, os
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'src', 'data', 'roundabout.json')
C, RING = (102.4, -5.0), 18.9
# (points, half width at each end)
LANES = [
    ([[34, -0.7], [40, -1.0], [47.5, -1.4]], 8.8, 8.8),
    ([[47.5, -1.4], [54, -1.9], [61, -2.4]], 8.8, 6.6),  # Coast Village Road narrows as it gets here
    ([[50.9, -4.8], [69.3, -6.6], [76.2, -7.9], [80.5, -11.0], [85.3, -14.5]], 3.0, 2.9),
    ([[50, 1.2], [56.2, 1.4], [65.2, 0.6], [69.4, 0.6], [75, 1.3], [81, 3.4], [86.5, 7]], 3.0, 2.9),
    ([[84.8, -120], [84.8, -58.6], [85.4, -50.6], [87.4, -45.5]], 4.9, 4.9),  # Olive Mill, north
    ([[87.4, -47], [86.6, -37.8], [87.6, -30.1], [88.2, -24], [88.6, -18.2]], 2.9, 2.9),
    ([[87.4, -47], [92.6, -38.9], [96.2, -32.8], [99.2, -28.6], [104, -23.8]], 2.9, 2.9),
    ([[330, -92], [310.6, -86.3], [183, -44.9], [146.9, -36]], 5.1, 5.1),  # North Jameson
    ([[148, -36.2], [135.8, -36.2], [128.2, -32.2], [120.7, -27.9], [114.1, -24.4], [108, -21.5]], 2.8, 2.8),
    ([[148, -36.2], [140.9, -32.0], [134, -27.8], [127.1, -21.3], [123.3, -17], [119, -11.5]], 2.8, 2.8),
    ([[88.4, 31.4], [94.2, 22.9], [97.6, 15.9], [100, 13]], 2.9, 2.9),  # Olive Mill, south, over the freeway
    ([[88.4, 31.4], [87.2, 21.4], [88.4, 9]], 2.9, 2.9),
    ([[88.4, 31.4], [87.8, 43.7], [87, 58.9], [84.9, 101.4], [82, 150], [78, 230]], 5.0, 5.0),
    ([[104, 13.4], [110, 13.4], [116, 15.6], [134.5, 27.1]], 3.0, 3.4),  # 101 south on-ramp
    ([[119.5, -10], [127, -8.2], [136.8, -3.0], [145.9, -3.8], [152.3, -7.6], [160.4, -13.6], [184.3, -24.6], [216.4, -35.1], [262, -52]], 3.2, 3.4),  # 101 off-ramp
]
ISLANDS = {
    'jameson': [[131.8, -29.5], [139.1, -33.8], [139.0, -34.5], [130.8, -31.0], [123.3, -26.2], [118.9, -23.4], [116.3, -21.9], [120.2, -18.5], [123.9, -22.2], [125.5, -24.0]],
    'north': [[91.5, -23.1], [95.7, -25.7], [93.5, -30.0], [92.3, -32.3], [90.0, -37.3], [89.0, -40.1], [88.3, -40.0], [88.6, -36.9], [89.8, -31.6], [90.7, -28.9]],
    'village': [[79.7, -0.2], [80.3, -0.6], [79.5, -5.7], [78.6, -6.4], [73.9, -5.2], [69.4, -4.5], [47.5, -1.5], [46.9, -0.9], [47.2, -0.4], [56.6, -0.7], [67.6, -2.0], [71.0, -2.2], [74.9, -1.7]],
    'south': [[89.8, 21.6], [93.5, 15.5], [91.1, 15.2]],
}
FREEWAY = [[-215, 196], [-170, 192], [-120, 181], [-65, 164], [-10, 138], [45, 108.5], [98.6, 73.8], [147.2, 43], [216, -1], [267, -30], [330, -61]]
CUT = 18.4  # how far either side of the freeway's middle the ground is dug away
CLIP = ([46.23, -1.31], [1.0, -0.06])  # the game's own Coast Village Road takes over west of here

H = 0.4; X0, X1, Z0, Z1 = 30, 335, -124, 236
xs, zs = np.arange(X0, X1 + H, H), np.arange(Z0, Z1 + H, H); GX, GZ = np.meshgrid(xs, zs)

def seg(P, w0, w1):
    P = np.array(P, float); L = np.hypot(*np.diff(P, axis=0).T); T = np.concatenate([[0], np.cumsum(L)]) / L.sum(); best = np.full(GX.shape, 1e9)
    for i in range(len(P) - 1):
        a, b = P[i], P[i + 1]; v = b - a; t = np.clip(((GX - a[0]) * v[0] + (GZ - a[1]) * v[1]) / (v @ v), 0, 1)
        best = np.minimum(best, np.hypot(GX - a[0] - v[0] * t, GZ - a[1] - v[1] * t) - (w0 + (w1 - w0) * (T[i] + (T[i + 1] - T[i]) * t)))
    return best

def poly(P):
    P = np.array(P, float); d = np.full(GX.shape, 1e9); ins = np.zeros(GX.shape, bool)
    for i in range(len(P)):
        a, b = P[i - 1], P[i]; v = b - a; t = np.clip(((GX - a[0]) * v[0] + (GZ - a[1]) * v[1]) / (v @ v), 0, 1)
        d = np.minimum(d, np.hypot(GX - a[0] - v[0] * t, GZ - a[1] - v[1] * t)); c = (a[1] > GZ) != (b[1] > GZ)
        with np.errstate(divide='ignore', invalid='ignore'): ins ^= c & (GX < (b[0] - a[0]) * (GZ - a[1]) / (b[1] - a[1]) + a[0])
    return np.where(ins, -d, d)

def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k / 4
def spline(P, n=6):  # centripetal enough for gentle curves
    P = np.array(P, float); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); out = []
    for i in range(1, len(Q) - 2):
        for t in np.arange(n) / n: a, b, c, d = Q[i - 1:i + 3]; out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.vstack([out, P[-1]])

road = np.hypot(GX - C[0], GZ - C[1]) - (RING + 3.5)
for P, a, b in LANES: road = smin(road, seg(spline(P), a, b), 2.4)
for P in ISLANDS.values(): road = np.minimum(road, poly(P) - 0.35)
clip = -((GX - CLIP[0][0]) * CLIP[1][0] + (GZ - CLIP[0][1]) * CLIP[1][1])
cut = CUT + 0.6 - (seg(FREEWAY, 0, 0))

def contours(F, eps=0.05, small=8):
    # marching squares, stitched into loops, then thinned
    E = {}; s = F < 0; ny, nx = F.shape
    def pt(j0, i0, j1, i1): a, b = F[j0, i0], F[j1, i1]; t = a / (a - b); return (xs[i0] + (xs[i1] - xs[i0]) * t, zs[j0] + (zs[j1] - zs[j0]) * t)
    cells = np.argwhere((s[:-1, :-1].astype(int) + s[1:, :-1] + s[:-1, 1:] + s[1:, 1:]) % 4 != 0); P = {}
    for j, i in cells:
        c = [(j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)]; cr = []
        for k in range(4):
            a, b = c[k], c[(k + 1) % 4]
            if s[a] != s[b]: key = (min(a, b), max(a, b)); P.setdefault(key, pt(*key[0], *key[1])); cr.append((key, s[a]))
        # walk with the inside on one side
        outs = [k for k, w in cr if w]; ins = [k for k, w in cr if not w]
        if len(outs) == 1: E[outs[0]] = ins[0]
        else:
            ks = [k for k, _ in cr]
            for k, w in cr:
                if w: E[k] = ks[(ks.index(k) + 1) % len(ks)]
    loops = []
    while E:
        k0, k = next(iter(E.items())); del E[k0]; L = [k0]
        while k != k0 and k in E: L.append(k); k = E.pop(k)
        loops.append(np.array([P[q] for q in L]))
    def thin(Q):
        def dp(a, b):
            if b <= a + 1: return []
            v = Q[b] - Q[a]; n = np.hypot(*v) or 1e-9; d = np.abs((Q[a + 1:b, 0] - Q[a, 0]) * v[1] - (Q[a + 1:b, 1] - Q[a, 1]) * v[0]) / n if n > 1e-6 else np.hypot(*(Q[a + 1:b] - Q[a]).T); m = int(np.argmax(d))
            return [] if d[m] < eps else dp(a, a + 1 + m) + [a + 1 + m] + dp(a + 1 + m, b)
        h = len(Q) // 2; Q = np.vstack([Q, Q[0]]); return Q[[0] + dp(0, h) + [h] + dp(h, len(Q) - 1)]
    area = lambda Q: 0.5 * np.sum(Q[:, 0] * np.roll(Q[:, 1], -1) - np.roll(Q[:, 0], -1) * Q[:, 1])
    out = [(area(Q), thin(Q)) for Q in loops if len(Q) > 8 and abs(area(Q)) > small]; big = max(out, key=lambda q: abs(q[0]))[0]
    return {'out': [np.round(Q, 2).tolist() for a, Q in out if a * big > 0], 'holes': [np.round(Q, 2).tolist() for a, Q in out if a * big < 0]}

import sys; sys.setrecursionlimit(20000)
edge = np.maximum(road, clip)
data = {
    'c': C, 'ring': RING, 'freeway': FREEWAY, 'cut': CUT, 'islands': ISLANDS, 'clip': CLIP,
    'road': contours(edge), 'curb': contours(np.maximum(np.maximum(road - 0.3, clip), cut)), 'walk': contours(np.maximum(np.maximum(np.maximum(road - 4.3, clip), cut), GX - 172)),
    'lanes': {'off': LANES[-1][0], 'on': LANES[-2][0]},
}
json.dump(data, open(OUT, 'w'), separators=(',', ':'))
print({k: (len(v['out']), sum(map(len, v['out'])), len(v['holes']), sum(map(len, v['holes']))) for k, v in data.items() if isinstance(v, dict) and 'out' in v}, os.path.getsize(OUT))
