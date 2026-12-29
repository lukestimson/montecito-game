# Turns OpenStreetMap streets, buildings, water and trees plus USGS heights into the low-fidelity coast west and south of town.
#   python tools/coast.py <folder with q.json, b.json (Overpass "out body geom") and dem/ (terrarium tiles, zoom 15)>   -> src/data/coast.json
# Everything is in game metres: x east, z south, y up. The town stays flat at zero; the sea is at -18. Needs numpy and Pillow.
import sys, os, json, math, base64, random
import numpy as np
from PIL import Image, ImageDraw
W = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'src', 'data', 'coast.json')
KX, X0_, KZ, Z0_ = 91829.32826039023, 10986545.316025322, -110952.47907947314, 3819155.198413485 # fitted to the town's own building corners
XY = lambda lon, lat: (lon * KX + X0_, lat * KZ + Z0_)
C, SEA = 18.0, -18.0
GX0, GZ0, GX1, GZ1, STEP = -4760, -1000, 1960, 1400, 10
NX, NZ = (GX1 - GX0) // STEP + 1, (GZ1 - GZ0) // STEP + 1
random.seed(4); rng = np.random.default_rng(4)
q = json.load(open(f'{W}/q.json'))['elements']; b = json.load(open(f'{W}/b.json'))['elements']
P = lambda e: [XY(p['lon'], p['lat']) for p in e['geometry'] if p]

# ---------- Heights ----------
TX, TY = 5487, 13042; D = np.zeros((7 * 256, 10 * 256))
for i in range(10):
    for j in range(7): a = np.asarray(Image.open(f'{W}/dem/{TX+i}-{TY+j}.png').convert('RGB')).astype(float); D[j*256:j*256+256, i*256:i*256+256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
for _ in range(70): # the survey has holes along the waterline: fill them from the nearest ground
    bad = D < -60
    if not bad.any(): break
    N4 = [np.roll(D, 1, 0), np.roll(D, -1, 0), np.roll(D, 1, 1), np.roll(D, -1, 1)]; ok = [a >= -60 for a in N4]; cnt = sum(o.astype(int) for o in ok); tot = sum(np.where(o, a, 0) for o, a in zip(ok, N4)); D = np.where(bad & (cnt > 0), tot / np.maximum(cnt, 1), D)
def elev(x, z):
    x, z = np.asarray(x, float), np.asarray(z, float); N = 2 ** 15; lon, la = (x - X0_) / KX, np.radians((z - Z0_) / KZ); u = ((lon + 180) / 360 * N - TX) * 256 - .5; v = ((1 - np.arcsinh(np.tan(la)) / np.pi) / 2 * N - TY) * 256 - .5
    u = np.clip(u, 0, 2558.9); v = np.clip(v, 0, 1790.9); i, j = u.astype(int), v.astype(int); a, c = u - i, v - j
    return (D[j, i] * (1-a) + D[j, i+1] * a) * (1-c) + (D[j+1, i] * (1-a) + D[j+1, i+1] * a) * c

# ---------- The town, which is flat and already built ----------
FWY = json.load(open(os.path.join(HERE, '..', 'src', 'data', 'roundabout.json')))['freeway']
def fway(x): return float(np.interp(x, [p[0] for p in FWY], [p[1] for p in FWY]))
_f = [P(e) for e in q if e['type'] == 'way' and e.get('tags', {}).get('highway') == 'motorway']; _nb = sorted(p for w_ in _f for p in w_ if -1100 < p[0] < -150 and any(a[0] > b_[0] for a, b_ in zip(w_, w_[1:]))) # northbound runs west here
NB = [(x, float(np.interp(x, [p[0] for p in _nb], [p[1] for p in _nb])) - (6.4 if x < -860 else 8 if x < -820 else 10)) for x in (-985, -970, -955, -940, -925, -910, -895, -880, -865, -850, -830, -800, -750, -700, -650, -600, -550, -500, -450, -400, -350, -300, -260, -222)]
TOWN = [(-985, -168), (-880, -168), (-870, -100), (-60, -100), (-50, -135), (330, -135), (330, 190), (20, 190), (0, 160)] + [(x, fway(x) + 20) for x in (-40, -80, -120, -170, -217)] + NB[::-1]
def inside(poly, x, z):
    x, z = np.asarray(x, float), np.asarray(z, float); r = np.zeros(np.broadcast(x, z).shape, bool); n = len(poly)
    for i in range(n):
        (ax, az), (cx, cz) = poly[i-1], poly[i]
        if az == cz: continue
        r ^= ((az > z) != (cz > z)) & (x < (cx - ax) * (z - az) / (cz - az) + ax)
    return r
def dist(poly, x, z, close=True):
    x, z = np.asarray(x, float), np.asarray(z, float); d = np.full(np.broadcast(x, z).shape, 1e9)
    for i in range(0 if close else 1, len(poly)):
        (ax, az), (bx, bz) = poly[i-1], poly[i]; vx, vz = bx - ax, bz - az; L = vx*vx + vz*vz or 1e-9; t = np.clip(((x-ax)*vx + (z-az)*vz) / L, 0, 1); d = np.minimum(d, np.hypot(x - ax - vx*t, z - az - vz*t))
    return d
sm = lambda t: (lambda k: k * k * (3 - 2 * k))(np.clip(t, 0, 1))
def ground(x, z): return (elev(x, z) - C) * np.where(inside(TOWN, x, z), 0, sm(dist(TOWN, x, z) / 210))

# ---------- Streets ----------
KIND = {'motorway': 'f', 'motorway_link': 'r', 'primary': 'a', 'secondary': 'a', 'primary_link': 'a', 'secondary_link': 'a', 'tertiary': 'c', 'tertiary_link': 'c', 'residential': 's', 'unclassified': 's', 'living_street': 's', 'cycleway': 'b'}
OWN = {'Coast Village Circle'} # drawn by the town
def want(t, p):
    k = KIND.get(t.get('highway')); n = t.get('name', '')
    if not k: return None
    x, z = np.mean([a[0] for a in p]), np.mean([a[1] for a in p]); xs = [a[0] for a in p]; zs = [a[1] for a in p]
    if max(xs) < -4700 or min(xs) > 1900 or max(zs) < -560 or min(zs) > 1350: return None
    if k == 'b': return 'b' if ('Mission Trail' in n or 'Channel Drive' in n or 'Cabrillo' in n) else None
    if n in OWN: return None
    if k in 'fr': return k
    if x < -2480 and z < -30 and not (k == 'a' and z > -230): return None
    if x < -3420 and z < 330 and k == 's': return None
    if z < -470 and k != 'a': return None
    if x < -4470 or x > 1700: return None
    return k
raw = []
for e in q:
    if e['type'] != 'way' or 'highway' not in e.get('tags', {}): continue
    t = e['tags']; p = P(e); k = want(t, p)
    if not k: continue
    lanes = int(t.get('lanes', '0').split(';')[0] or 0); one = t.get('oneway') == 'yes' or t.get('junction') == 'roundabout'
    half = {'f': max(5.4, (lanes or 3) * 1.8 + .9), 'r': 3.1, 'a': 4.1 if one else 5.6, 'c': 3.6 if one else 4.4, 's': 3.8, 'b': 1.5}[k]
    if t.get('junction') == 'roundabout': half = 4.3
    wharf = t.get('name') == 'Stearns Wharf'
    if wharf: half = 6 if min(a[1] for a in p) < 1200 else 5
    raw.append(dict(k='w' if wharf else k, n=t.get('name', ''), half=half, ids=list(e['nodes']), p=p, br=bool(t.get('bridge')) or wharf, one=one, loop=e['nodes'][0] == e['nodes'][-1], id=e['id']))
for e in q:
    if e['type'] == 'way' and e.get('tags', {}).get('railway') == 'rail' and not e['tags'].get('service'):
        p = P(e)
        if max(a[0] for a in p) > -4750 and min(a[0] for a in p) < 1950: raw.append(dict(k='t', n='rail', half=1.9, ids=list(e['nodes']), p=p, br=bool(e['tags'].get('bridge')), one=False, loop=False, id=e['id']))
# Two tracks run side by side west of Milpas. One is plenty
def south(r): return r['k'] == 't' and r['p'][0][0] < -2950 and r['p'][-1][0] < -2920 and np.interp(np.mean([a[0] for a in r['p']]), [-4934, -4137, -2924], [957.5, 685.5, 271]) + 1.8 < np.mean([a[1] for a in r['p']])
raw = [r for r in raw if not (r['k'] == 't' and r['id'] in {x['id'] for x in raw if south(x)})]

# Cut away what the town already has: its own road, roundabout, bridges and its piece of the 101
TR = json.load(open(os.path.join(HERE, '..', 'src', 'data', 'street.json')))
def own(r, x, z):
    if r['k'] in 'sr' and -970 < x < 40 and (dist(TR['road'], x, z, False) < 9 or dist(TR['circle'], x, z, False) < 5.2): return True
    if r['k'] == 'f' or r['k'] == 'r': return -215 < x < 330 and abs(z - fway(x)) < 60
    if r['k'] == 'b': return bool(inside(TOWN, x, z))
    if r['n'] == 'Coast Village Road' or (r['k'] == 'a' and not r['n']): return x > -968 and z > -90
    if 60 < x < 150 and -60 < z < 60: return True
    if r['n'] == 'Olive Mill Road': return -121 < z < 190
    if r['n'].endswith('Jameson Lane') and x < 330 and z < 0: return True
    return False
cut = []
for r in raw:
    run = []; pts = []
    for i, (nid, p) in enumerate(zip(r['ids'], r['p'])):
        if i:
            a = r['p'][i-1]; L = math.dist(a, p); m = max(1, math.ceil(L / 8))
            for j in range(1, m): pts.append((None, a[0] + (p[0]-a[0]) * j / m, a[1] + (p[1]-a[1]) * j / m))
        pts.append((nid, *p))
    for s in pts:
        if own(r, s[1], s[2]) or not (-4745 < s[1] < 1945):
            if len(run) > 1: cut.append({**r, 'pts': run})
            run = []
        else: run.append(s)
    if len(run) > 1: cut.append({**r, 'pts': run})
# Join pieces of the same street end to end
def join(L):
    ends = {}; L = [dict(r, brs=[r['br']] * len(r['pts'])) for r in L]; done = False
    use = {}
    for r in L:
        for s in r['pts']:
            if s[0]: use[s[0]] = use.get(s[0], 0) + 1
    while not done:
        done = True; at = {}
        for i, r in enumerate(L):
            if r is None or r['loop']: continue
            for e in (0, -1):
                n = r['pts'][e][0]
                if n: at.setdefault((n, r['k'], r['n'], round(r['half'], 1)), []).append((i, e))
        for key, v in at.items():
            if len(v) != 2 or v[0][0] == v[1][0]: continue
            (i, e), (j, f) = v
            if L[i] is None or L[j] is None: continue
            A, B = L[i], L[j]; pa = A['pts'] if e == -1 else A['pts'][::-1]; ba = A['brs'] if e == -1 else A['brs'][::-1]; pb = B['pts'] if f == 0 else B['pts'][::-1]; bb = B['brs'] if f == 0 else B['brs'][::-1]
            if A['one'] and (e != -1 or f != 0):
                if e == 0 and f == -1: pa, ba, pb, bb = B['pts'], B['brs'], A['pts'], A['brs']
                else: continue
            u = np.subtract(pa[-1][1:], pa[-2][1:]) if pa is not None else 0; w = np.subtract(pb[1][1:], pb[0][1:])
            if np.dot(u, w) / (np.linalg.norm(u) * np.linalg.norm(w) + 1e-9) < .5: continue
            L[i] = {**A, 'pts': pa + pb[1:], 'brs': ba[:-1] + [ba[-1] or bb[0]] + bb[1:]}; L[j] = None; done = False; break
    return [r for r in L if r]
R = join(cut)
R = [r for r in R if sum(math.dist(r['pts'][i][1:], r['pts'][i+1][1:]) for i in range(len(r['pts'])-1)) > 14]

# ---------- How high each street runs: true to the land, but smooth, level where they meet, and clear of whatever passes under ----------
idx = {}; X = []; Zs = []; free = []
for r in R:
    r['v'] = []
    for (nid, x, z), br in zip(r['pts'], r['brs']):
        key = (nid, r['k'] == 'f') if nid else None
        if nid and nid in idx: k = idx[nid]
        else:
            k = len(X); X.append(x); Zs.append(z); free.append(False)
            if nid: idx[nid] = k
        free[k] = free[k] or br; r['v'].append(k)
X, Zs, free = np.array(X), np.array(Zs), np.array(free); n = len(X)
# The 101's two sides draw together to meet the stretch through town that roundabout.py made
for r in R:
    if r['k'] != 'f': continue
    for e in (0, -1):
        k = r['v'][e]; to = min([(329.8, -52.4), (322.8, -66), (-210.3, 203.1), (-211.7, 188.2)], key=lambda t: math.dist(t, (X[k], Zs[k]))); dx, dz = to[0] - X[k], to[1] - Zs[k]
        if math.hypot(dx, dz) > 22: continue
        x0, z0 = X[k], Zs[k]
        for j in r['v']:
            u = max(0, 1 - math.dist((x0, z0), (X[j], Zs[j])) / 170); u = u * u * (3 - 2 * u); X[j] += dx * u; Zs[j] += dz * u
H0 = ground(X, Zs)
fixed = {}
for r in R:
    if r['k'] == 'f':
        for k in r['v']:
            if -262 < X[k] < -200 or 320 < X[k] < 372: fixed[k] = -5.6
for r in R:
    for e in (0, -1):
        k = r['v'][e]; x, z = X[k], Zs[k]
        if False: pass
        elif r['k'] == 'r' and abs(x - 330) < 14: fixed[k] = 0. if z < -60 else -2.
for k in range(n):
    if inside(TOWN, X[k], Zs[k]) and k not in fixed: H0[k] = 0
# crossings
segs = [(ri, i) for ri, r in enumerate(R) for i in range(len(r['v']) - 1)]; grid = {}
for s, (ri, i) in enumerate(segs):
    v = R[ri]['v']; a, c = v[i], v[i+1]
    for gx in range(int(min(X[a], X[c]) // 20), int(max(X[a], X[c]) // 20) + 1):
        for gz in range(int(min(Zs[a], Zs[c]) // 20), int(max(Zs[a], Zs[c]) // 20) + 1): grid.setdefault((gx, gz), []).append(s)
cross = {}; 
for L in grid.values():
    for i, s in enumerate(L):
        for t in L[i+1:]:
            (ra, ia), (rb, ib) = segs[s], segs[t]
            if ra == rb: continue
            a, c = R[ra]['v'][ia], R[ra]['v'][ia+1]; d, e = R[rb]['v'][ib], R[rb]['v'][ib+1]
            if len({a, c, d, e}) < 4: continue
            ux, uz, vx, vz = X[c]-X[a], Zs[c]-Zs[a], X[e]-X[d], Zs[e]-Zs[d]; den = ux*vz - uz*vx
            if abs(den) < 1e-6: continue
            f = ((X[d]-X[a])*vz - (Zs[d]-Zs[a])*vx) / den; g = ((X[d]-X[a])*uz - (Zs[d]-Zs[a])*ux) / den
            if 0 <= f <= 1 and 0 <= g <= 1:
                A, B = R[ra]['brs'][ia] or R[ra]['brs'][ia+1], R[rb]['brs'][ib] or R[rb]['brs'][ib+1]; ka, kb = R[ra]['k'], R[rb]['k']
                over = 1 if A and not B else -1 if B and not A else 1 if ka in 'ft' and kb not in 'ft' else -1 if kb in 'ft' and ka not in 'ft' else 0
                cross[(s, t)] = (a, c, f, d, e, g, over, ka, kb, X[a] + ux * f, Zs[a] + uz * f)
TIP = SEA + 5.4 # the wharf's deck
for r in R:
    if r['k'] == 'w':
        for k in r['v']:
            if Zs[k] > 1085: H0[k] = fixed[k] = TIP
rows = []
def add(ks, cs, y, w): rows.append((ks, cs, y, w))
for k in range(n):
    if k in fixed: add([k], [1], fixed[k], 60)
    elif inside(TOWN, X[k], Zs[k]): add([k], [1], 0, 8)
    elif not free[k]: add([k], [1], H0[k], .03 if math.dist((X[k], Zs[k]), (862, -97)) < 190 else .12)
for r in R:
    v = r['v']; w = {'f': 26, 't': 40, 'r': 7, 'b': 2, 's': 4}.get(r['k'], 9)
    for i in range(1, len(v) - 1):
        a, c = math.dist((X[v[i-1]], Zs[v[i-1]]), (X[v[i]], Zs[v[i]])) or .1, math.dist((X[v[i+1]], Zs[v[i+1]]), (X[v[i]], Zs[v[i]])) or .1
        if min(a, c) < .4: add([v[i-1], v[i], v[i+1]], [1, -2, 1], 0, w); continue
        add([v[i-1], v[i], v[i+1]], [8/a, -8/a - 8/c, 8/c], 0, w)
    for i in range(len(v) - 1): add([v[i], v[i+1]], [1, -1], 0, .25)
over = {}
def solve(extra):
    A = rows + extra; I = np.repeat(np.arange(len(A)), [len(a[0]) for a in A]); J = np.concatenate([a[0] for a in A]).astype(int); V = np.concatenate([np.array(a[1], float) * math.sqrt(a[3]) for a in A]); Y = np.array([a[2] * math.sqrt(a[3]) for a in A])
    mul = lambda h: np.bincount(I, V * h[J], len(A)); mulT = lambda u: np.bincount(J, V * u[I], n); d = np.bincount(J, V * V, n); h = H0.copy(); r = mulT(Y - mul(h)); zv = r / d; p = zv.copy(); rz = r @ zv
    for _ in range(6000):
        Ap = mulT(mul(p)); al = rz / (p @ Ap); h += al * p; r -= al * Ap
        if np.abs(r).max() < 1e-4: break
        zv = r / d; rn = r @ zv; p = zv + rn / rz * p; rz = rn
    return h
for (a, c, f, d, e, g, o, ka, kb, x, z), (s, t) in zip(list(cross.values()), list(cross)): # a bridge is long enough to clear the whole street under it, verges too
    if not o: continue
    (hi_, ih), (lo_, il) = (segs[s], segs[t]) if o > 0 else (segs[t], segs[s]); up, dn = R[hi_], R[lo_]; u, w = up['v'], dn['v']
    ang = abs(np.cross(np.array([X[u[ih+1]]-X[u[ih]], Zs[u[ih+1]]-Zs[u[ih]]]) / (math.dist((X[u[ih]], Zs[u[ih]]), (X[u[ih+1]], Zs[u[ih+1]])) or 1), np.array([X[w[il+1]]-X[w[il]], Zs[w[il+1]]-Zs[w[il]]]) / (math.dist((X[w[il]], Zs[w[il]]), (X[w[il+1]], Zs[w[il+1]])) or 1)))
    span = min(45, (dn['half'] + 2.6 + up['half'] * .9) / max(ang, .3))
    for j in range(len(u) - 1):
        if min(math.dist((X[u[j]], Zs[u[j]]), (x, z)), math.dist((X[u[j+1]], Zs[u[j+1]]), (x, z)), math.dist(((X[u[j]] + X[u[j+1]]) / 2, (Zs[u[j]] + Zs[u[j+1]]) / 2), (x, z))) < span: up.setdefault('xb', set()).add(j)
for r in R: # the map also marks little culverts as bridges; only what something passes under is one here
    if r['k'] != 'w': r['brs'] = [j in r.get('xb', ()) or j - 1 in r.get('xb', ()) for j in range(len(r['v']))]
CL = 5.5; extra = []; H = solve([]); act = {}
for it in range(7):
    bad = 0
    for key, (a, c, f, d, e, g, o, ka, kb, x, z) in cross.items():
        if not o: continue
        gap = ((H[a]*(1-f) + H[c]*f) - (H[d]*(1-g) + H[e]*g)) * o
        if gap < CL - .05 or key in act: bad += gap < CL - .1; act[key] = ([a, c, d, e], [(1-f)*o, f*o, -(1-g)*o, -g*o], CL + .1, 30)
    H = solve(list(act.values()))
    if not bad: break
# Where one street runs into another their surfaces overlap for a while: keep the two level there
def abreast():
    out = []; own_ = {}
    for ri, r in enumerate(R):
        for j, k in enumerate(r['v']): own_.setdefault(k, set()).add(ri)
    for ri, r in enumerate(R):
        for j, k in enumerate(r['v']):
            if free[k]: continue
            seen = set()
            for gx in range(int((X[k] - 14) // 20), int((X[k] + 14) // 20) + 1):
                for gz in range(int((Zs[k] - 14) // 20), int((Zs[k] + 14) // 20) + 1):
                    for s in grid.get((gx, gz), ()):
                        rj, i = segs[s]
                        if rj in own_[k] or s in seen: continue
                        seen.add(s); a, c = R[rj]['v'][i], R[rj]['v'][i+1]
                        if free[a] and free[c]: continue
                        ux, uz = X[c]-X[a], Zs[c]-Zs[a]; t = ((X[k]-X[a])*ux + (Zs[k]-Zs[a])*uz) / (ux*ux + uz*uz + 1e-9)
                        if not 0 <= t <= 1 or math.hypot(X[k]-X[a]-ux*t, Zs[k]-Zs[a]-uz*t) > r['half'] + R[rj]['half'] + .6: continue
                        if abs(H[k] - H[a]*(1-t) - H[c]*t) < 3.2: out.append(([k, a, c], [1, -(1-t), -t], 0, 25))
    return out
for _ in range(3): T_ = abreast(); H = solve(list(act.values()) + T_)
print('abreast', len(T_), 'worst', round(max(abs(sum(c * H[k] for k, c in zip(t[0], t[1]))) for t in T_), 2), 'crossings low', sum(((H[a]*(1-f) + H[c]*f) - (H[d]*(1-g) + H[e]*g)) * o < 5 for (a, c, f, d, e, g, o, *_z) in cross.values() if o))
print('streets', len(R), 'points', n, 'crossings', len(cross), 'held apart', len(act), 'still low', bad)
print('grade limits', {k: round(max((abs(H[r['v'][i]] - H[r['v'][i+1]]) / max(1, math.dist((X[r['v'][i]], Zs[r['v'][i]]), (X[r['v'][i+1]], Zs[r['v'][i+1]]))) for r in R if r['k'] == k for i in range(len(r['v'])-1)), default=0), 3) for k in 'fratcsb'})
flat = [(round(c[9]), round(c[10]), c[7], c[8]) for c in cross.values() if not c[6]]; print('unsorted crossings', flat[:30])

# ---------- The land ----------
gx, gz = np.meshgrid(np.arange(NX) * STEP + GX0, np.arange(NZ) * STEP + GZ0); G = ground(gx, gz)
coast = []
for e in q:
    if e['type'] == 'way' and e.get('tags', {}).get('natural') == 'coastline': coast.append(P(e))
line = coast.pop(min(range(len(coast)), key=lambda i: coast[i][0][0])) # end to end, the way the map has them, harbor and all
while coast:
    i = next((i for i, p in enumerate(coast) if math.dist(p[0], line[-1]) < 1), None)
    if i is None: break
    line = line + coast.pop(i)[1:]
i1 = next((i for i, p in enumerate(line) if p[0] > 2600), len(line) - 1); line = line[:i1 + 1]
shore = [(line[0][0] - 10, 4000)] + [tuple(p) for p in line] + [(line[-1][0] + 10, 4000)]
sea = inside(shore, gx, gz); ds = dist(shore, gx, gz, False)
def paintmask(polys, holes=()):
    im = Image.new('L', (NX * 4, NZ * 4)); d = ImageDraw.Draw(im); f = lambda p: [((x - GX0) / STEP * 4 + 2, (z - GZ0) / STEP * 4 + 2) for x, z in p]
    for p in polys:
        if len(p) > 2: d.polygon(f(p), fill=255)
    for p in holes: d.polygon(f(p), fill=0)
    return np.asarray(im.resize((NX, NZ), Image.BOX)) > 110
tagged = lambda **kw: [P(e) for e in q if e['type'] == 'way' and any(e.get('tags', {}).get(k) in v for k, v in kw.items())]
sand = paintmask([p for p in tagged(natural=('sand', 'beach')) if np.mean([a[1] for a in p]) > 60]) & ~sea; sand |= (~sea) & (ds < 16) & (gz > 150)
G = np.where(sea, SEA - .4 - np.minimum(ds * .07, 9), G); near = (~sea) & (ds < 70) & (gz > 150); G = np.where(sand, np.clip(G, SEA + .15 + ds * .02, SEA + .5 + ds * .06), G); G = np.where(~sea, np.maximum(G, SEA + np.minimum(.2 + ds * .02, 1.2)), G)
# The lagoon
lake = [m for e in q if e['type'] == 'relation' and e['tags'].get('natural') == 'water' for m in e['members']]; ring = lambda role, lo: [[XY(g['lon'], g['lat']) for g in m['geometry']] for m in lake if m['role'] == role and len(m['geometry']) >= lo]
LK = max(ring('outer', 60), key=len); ISL = [p for p in ring('inner', 9) if inside(LK, np.mean([a[0] for a in p]), np.mean([a[1] for a in p]))]; LY = float(np.percentile(ground(*np.array(LK).T), 20)) - .6; LY = max(LY, SEA + .7)
wet = inside(LK, gx, gz); isle = np.zeros_like(wet)
for p in ISL: isle |= inside(p, gx, gz)
print('lagoon level', round(LY, 2), 'islands', len(ISL)); G = np.where(wet & ~isle, LY - 1.6, np.where(isle, LY + 1.1, G)); rim = (~wet) & (dist(LK, gx, gz) < 24); G = np.where(rim, np.maximum(G, LY + .5), G)
# Benches for the streets: the land comes up under them and is cut back beside them
lo = np.full(G.shape, -1e9); hi = np.full(G.shape, 1e9); nearest = np.full(G.shape, 1e9)
def stamp(x, z, h, half, deck):
    i0, i1 = max(0, int((x - 74 - GX0) // STEP)), min(NX, int((x + 74 - GX0) // STEP) + 2); j0, j1 = max(0, int((z - 74 - GZ0) // STEP)), min(NZ, int((z + 74 - GZ0) // STEP) + 2); s = np.s_[j0:j1, i0:i1]; d = np.hypot(gx[s] - x, gz[s] - z) - half; nearest[s] = np.minimum(nearest[s], d)
    if deck: return
    under = np.where(d < -1.5, 1.1, .32); lo[s] = np.maximum(lo[s], h - under - .55 * np.maximum(0, d - 5)); hi[s] = np.minimum(hi[s], h - under + .55 * np.maximum(0, d - 14.5))
for r in R:
    v = r['v']
    for i in range(len(v) - 1):
        a, c = v[i], v[i+1]; m = max(1, math.ceil(math.dist((X[a], Zs[a]), (X[c], Zs[c])) / 4))
        for j in range(m + 1): t = j / m; stamp(X[a]*(1-t) + X[c]*t, Zs[a]*(1-t) + Zs[c]*t, H[a]*(1-t) + H[c]*t, r['half'], r['brs'][i] and r['brs'][i+1])
town = inside(TOWN, gx, gz); inn = town & (dist(TOWN, gx, gz) > 1); G2 = np.where(sea & (lo < SEA), G, np.minimum(np.maximum(G, lo), hi)); G2 = np.where(wet & ~isle & (lo < LY), np.minimum(G2, LY - 1.2), G2); G2 = np.where(town, 0, G2)
# ---------- What covers it ----------  0 dry grass, 1 sand, 2 scrub, 3 lawn, 4 paving, 5 woods, 6 town yards, 7 sea floor
cls = np.zeros(G.shape, int); sl = np.hypot(*np.gradient(G, STEP)); cls[(gx > -1090) & (gz < 470) & (gz < 520)] = 6; cls[(sl > .17) & (gz < 330)] = 2; 
cls[paintmask(tagged(landuse=('grass', 'cemetery', 'recreation_ground', 'village_green'), leisure=('park', 'golf_course', 'pitch', 'garden')))] = 3; cls[paintmask(tagged(natural=('scrub',)))] = 2; cls[paintmask(tagged(natural=('wood',), landuse=('forest',)))] = 5; cls[paintmask(tagged(amenity=('parking',)))] = 4
cls[paintmask([[(-1410, 60), (-1085, 20), (-1080, 310), (-1030, 440), (-1100, 505), (-1500, 505), (-1700, 485), (-1760, 440), (-1500, 200)]])] = 3; cls[sand] = 1; cls[sea | (wet & ~isle)] = 7; cls[isle] = 5

# ---------- Buildings: a box each, or their own outline when they're big ----------
rg = {}
for r in R:
    v = r['v']
    for i in range(len(v) - 1):
        m = max(1, math.ceil(math.dist((X[v[i]], Zs[v[i]]), (X[v[i+1]], Zs[v[i+1]])) / 5))
        for j in range(m + 1): t = j / m; x, z = X[v[i]]*(1-t) + X[v[i+1]]*t, Zs[v[i]]*(1-t) + Zs[v[i+1]]*t; rg.setdefault((int(x // 20), int(z // 20)), []).append((x, z, r['half']))
def clear(x, z): return min((math.hypot(x - a, z - c) - h for i in (-1, 0, 1) for j in (-1, 0, 1) for a, c, h in rg.get((int(x // 20) + i, int(z // 20) + j), ())), default=19)
def simplify(p, tol):
    if len(p) < 3: return p
    (ax, az), (bx, bz) = p[0], p[-1]; L = math.hypot(bx-ax, bz-az) or 1e-9; d = [abs((bx-ax)*(az-z) - (ax-x)*(bz-az)) / L if L > 1e-6 else math.hypot(x-ax, z-az) for x, z in p]; k = int(np.argmax(d))
    return [p[0], p[-1]] if d[k] < tol else simplify(p[:k+1], tol)[:-1] + simplify(p[k:], tol)
def at(A, x, z): u, v = np.clip((x - GX0) / STEP, 0, NX - 1.001), np.clip((z - GZ0) / STEP, 0, NZ - 1.001); i, j = int(u), int(v); a, c = u - i, v - j; return float((A[j, i]*(1-a) + A[j, i+1]*a)*(1-c) + (A[j+1, i]*(1-a) + A[j+1, i+1]*a)*c)
box, big, cen = [], [], []
for e in b:
    if e['type'] != 'way': continue
    p = P(e)[:-1]; t = e['tags']
    if len(p) < 3: continue
    c = np.mean(p, 0); A = abs(sum(p[i-1][0]*p[i][1] - p[i][0]*p[i-1][1] for i in range(len(p)))) / 2
    if A < 28 or not (-4600 < c[0] < 1750 and -600 < c[1] < 1300) or (c[0] < -2480 and c[1] < -60) or (c[0] < -3420 and c[1] < 160) or inside(TOWN, *c) or dist(TOWN, *c) < 6: continue
    if c[0] < -4120 and c[1] > 1150: continue # the wharf gets its own
    best = None
    for i in range(len(p)):
        a = math.atan2(p[i][1]-p[i-1][1], p[i][0]-p[i-1][0]); s, k = math.sin(a), math.cos(a); u = [x*k + z*s for x, z in p]; v = [-x*s + z*k for x, z in p]; w, d = max(u)-min(u), max(v)-min(v)
        if best is None or w*d < best[0]: mu, mv = (max(u)+min(u))/2, (max(v)+min(v))/2; best = (w*d, mu*k - mv*s, mu*s + mv*k, w, d, a)
    F, cx, cz, w, d, a = best; lv = t.get('building:levels'); h = float(t['height'].split()[0]) if t.get('height', 'x').replace('.', '').isdigit() else 3 * int(float(lv)) + 1 if lv and lv.replace('.', '').isdigit() else 4 if A < 160 else 6.4 if A < 700 else 7.5
    if A > 420 and A / F < .8 or A > 1400:
        s = simplify(p + [p[0]], 1.2)[:-1]
        if len(s) < 3 or min(clear(x, z) for x, z in s) < .4: continue
        big.append([round(h * 10)] + [round(v * 10) for q_ in s for v in q_]); cen += [(x, z, 3) for x, z in s] + [(*c, math.sqrt(A) / 2)]; continue
    k, s = math.cos(a), math.sin(a); cor = [(cx + u*w/2*k - v*d/2*s, cz + u*w/2*s + v*d/2*k) for u in (-1, 0, 1) for v in (-1, 0, 1)]
    if min(clear(x, z) for x, z in cor) < .6:
        w *= .8; d *= .8; cor = [(cx + u*w/2*k - v*d/2*s, cz + u*w/2*s + v*d/2*k) for u in (-1, 0, 1) for v in (-1, 0, 1)]
        if min(clear(x, z) for x, z in cor) < .3: continue
    box.append([round(cx*10), round(cz*10), round(w*10), round(d*10), round(a*1000), round(h*10)]); cen.append((cx, cz, math.hypot(w, d) / 2))
print('buildings', len(box), 'outlines', len(big))

# ---------- Trees: every one that's on the map, and as many again where the gardens and hills are green ----------
bg = {}
for x, z, r in cen: bg.setdefault((int(x // 30), int(z // 30)), []).append((x, z, r))
def built(x, z, m=1.5): return any(math.hypot(x-a, z-c) < r * .86 + m for i in (-1, 0, 1) for j in (-1, 0, 1) for a, c, r in bg.get((int(x // 30) + i, int(z // 30) + j), ()))
cab = [(X[k], Zs[k]) for r in R if 'Cabrillo' in r['n'] for k in r['v'] if X[k] < -1980]; cabd = lambda x, z: min((abs(x-a) + abs(z-c) for a, c in cab[::3]), default=1e9)
trees = {}; cell = lambda x, z: (int(x // 5), int(z // 5))
def plant(x, z, k, s, gap=1.2):
    if cell(x, z) in trees or clear(x, z) < gap or built(x, z) or inside(TOWN, x, z): return False
    j, i = round((z - GZ0) / STEP), round((x - GX0) / STEP)
    if not (0 <= i < NX and 0 <= j < NZ) or cls[j, i] == 7 and k != 1: return False
    trees[cell(x, z)] = (round(x*10), round(z*10), k, round(s*10)); return True
for e in q:
    if e['type'] == 'node' and e.get('tags', {}).get('natural') == 'tree':
        x, z = XY(e['lon'], e['lat'])
        if not (-4600 < x < 1750 and -600 < z < 1300): continue
        d = cabd(x, z); palm = e['tags'].get('genus') in ('Roystonea', 'Washingtonia') or d < 62 or (z > 380 and -4500 < x < -2000 and rng.random() < .7); plant(x, z, 1 if palm else 0, rng.uniform(9, 15) if palm else rng.uniform(1.1, 2), .8)
# Palms down both sides of Cabrillo, where the boulevard has them
for r in R:
    if 'Cabrillo' in r['n'] and r['k'] == 'a':
        v = r['v']; s = 0
        for i in range(len(v) - 1):
            a, c = v[i], v[i+1]; L = math.dist((X[a], Zs[a]), (X[c], Zs[c])); s += L
            if X[a] > -2010 or s < 17: continue
            s = 0; tx, tz = (X[c]-X[a]) / L, (Zs[c]-Zs[a]) / L
            for sd in (1, -1): plant(X[a] + tz * sd * (r['half'] + 3.4), Zs[a] - tx * sd * (r['half'] + 3.4), 1, rng.uniform(12, 18), 1.5)
want_n = 0
for _ in range(60000):
    x, z = rng.uniform(-4500, 1750), rng.uniform(-800, 720); j, i = round((z - GZ0) / STEP), round((x - GX0) / STEP); c = cls[j, i]
    if c in (1, 4, 7) or (x < -2480 and z < -60): continue
    p = {0: .2, 2: .3 if z > -520 else .42, 3: .07, 5: .9, 6: .42}[c]
    if rng.random() > p: continue
    k = 4 if c == 2 and rng.random() < .55 else 3 if (x > -1080 or c == 5) and rng.random() < .3 else 2 if rng.random() < .13 else 1 if rng.random() < .08 else 0
    want_n += plant(x, z, k, {0: rng.uniform(1.2, 2.5), 1: rng.uniform(9, 15), 2: rng.uniform(.9, 1.6), 3: rng.uniform(1.1, 2), 4: rng.uniform(.8, 1.8)}[k], 2)
print('trees', len(trees), 'of which added', want_n)

# ---------- Out ----------
def runs(a):
    o = []; a = a.ravel().tolist(); i = 0
    while i < len(a):
        j = i
        while j < len(a) and a[j] == a[i] and j - i < 4000: j += 1
        o += [a[i], j - i]; i = j
    return o
b64 = lambda a, t: base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
g = np.round(G2 * 20).astype(int); dl = np.diff(np.concatenate([np.zeros((NZ, 1), int), g], 1), axis=1) # each row as steps from the one before
roads = []; many = {}
for r in R:
    for k in set(r['v']): many[k] = many.get(k, 0) + 1
for r in R:
    v = r['v']; pt = [(X[k], Zs[k], H[k]) for k in v]; keep = [0]
    for i in range(1, len(v) - 1):
        a, m, c = pt[keep[-1]], pt[i], pt[i+1]; L = math.hypot(c[0]-a[0], c[1]-a[1]) or 1e-9; off = abs((c[0]-a[0])*(a[1]-m[1]) - (a[0]-m[0])*(c[1]-a[1])) / L; t = math.hypot(m[0]-a[0], m[1]-a[1]) / L; dh = abs(a[2] + (c[2]-a[2])*t - m[2])
        if off > .12 or dh > .06 or r['brs'][i] != r['brs'][i-1] or L > 34 or r['loop'] or many[v[i]] > 1: keep.append(i)
    keep.append(len(v) - 1); roads.append(dict(k=r['k'], w=round(r['half'], 1), n=r['n'], o=int(r['one']), l=int(r['loop']), p=[round(u * (10 if i < 2 else 100)) for j in keep for i, u in enumerate(pt[j])], b=[int(r['brs'][keep[i]] and r['brs'][keep[i+1]]) for i in range(len(keep) - 1)] if any(r['brs']) else 0))
rail = [r for r in roads if r['k'] == 't']; print('rail pieces', len(rail), [(r['p'][0] // 10, r['p'][-3] // 10) for r in rail])
gates = [[round(v) for v in XY(e['lon'], e['lat'])] for e in q if e['type'] == 'node' and e.get('tags', {}).get('railway') in ('level_crossing', 'crossing') and -4300 < XY(e['lon'], e['lat'])[0] < 1500]
o = dict(x0=GX0, z0=GZ0, step=STEP, nx=NX, nz=NZ, sea=SEA, lake=round(LY, 2), h=b64(dl, '<i2'), c=runs(cls), town=[[round(x, 1), round(z, 1)] for x, z in TOWN], roads=roads, box=b64(box, '<i2'), big=big, trees=b64(sorted(trees.values()), '<i4' if 0 else '<i2') if max(abs(t[0]) for t in trees.values()) < 32767 else None, gates=gates, shore=[[round(x), round(z)] for x, z in simplify(shore, 2)], ring=[[round(x), round(z)] for x, z in simplify(LK, .8)])
if o['trees'] is None: o['trees'] = b64([(t[0] // 2, t[1] // 2, t[2], t[3]) for t in sorted(trees.values())], '<i2'); o['half'] = 1
box2 = [(a[0] // 2, a[1] // 2, *a[2:]) for a in box]; o['box'] = b64(box2, '<i2')
json.dump(o, open(OUT, 'w'), separators=(',', ':')); print('size', os.path.getsize(OUT) // 1024, 'KB')
np.savez(f'{W}/out.npz', G=G2, cls=cls, raw=G); json.dump([dict(k=r['k'], n=r['n'], half=r['half'], v=[(float(X[k]), float(Zs[k]), float(H[k])) for k in r['v']], brs=r['brs']) for r in R], open(f'{W}/roads.json', 'w'))
