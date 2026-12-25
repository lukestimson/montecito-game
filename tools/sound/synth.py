# Instruments and noises, all worked out from scratch. Every function returns a mono float array at SR.
import numpy as np
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
SR = 44100; rng = np.random.default_rng(5)
T = lambda d: np.arange(int(d * SR)) / SR
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, min(hi, SR * .49)], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))
def env(d, a=.003, r=.03): t = T(d); return np.minimum(1, t / a) * np.minimum(1, np.maximum(0, d - t) / r)
def norm(x, p=1): m = np.max(np.abs(x)) or 1; return x / m * p
def hz(n):  # 'A4', 'Eb3', 'F#5'
    k = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}[n[0]] + n.count('#') - n[1:].count('b'); return 440 * 2 ** ((k + 12 * (int(n[-1]) + 1) - 69) / 12)

# ---- strings ----
def ks(f, d, bright=.5, sus=.996, pos=.13, soft=6000):
    """Plucked string (Karplus-Strong): clean electric guitar, lyre, bass."""
    N = SR / f - (1 - bright) * .5; n = int(N); fr = N - n; x = np.zeros(int(d * SR)); b = rng.uniform(-1, 1, n + 2); b -= b.mean(); b = lp(np.r_[b, b], soft)[n + 2:]
    p = max(1, int(len(b) * pos)); b = b - np.roll(b, p); x[:len(b)] = b; s = .5 + bright * .5; a = np.zeros(n + 4); a[0] = 1; g = sus
    for k, w in ((0, s * (1 - fr)), (1, s * fr + (1 - s) * (1 - fr)), (2, (1 - s) * fr)): a[n + k] -= g * w
    return norm(lfilter([1], a, x)) * env(d, .001, .04)
def string(f, d, n=30, dec=2.2, tilt=1.1, jaw=0, sweep=(26, 5, 3), pos=.12, hdec=.09):
    """Additive string that can bend. f: number or array over time. jaw: how much the flat bridge buzzes (sitar, tanpura)."""
    t = T(d); f = np.broadcast_to(f, t.shape); ph = 2 * np.pi * np.cumsum(f) / SR; y = np.zeros_like(t); nc = sweep[1] + (sweep[0] - sweep[1]) * np.exp(-t * sweep[2])
    for k in range(1, n + 1):
        if k * f.max() > SR * .42: break
        a = abs(np.sin(np.pi * k * pos)) / k ** tilt * np.exp(-t * dec * (1 + hdec * k))
        if jaw: a = a + jaw * np.exp(-((k - nc) / 3.6) ** 2) * np.exp(-t * dec * .8) / k ** .35 * .5
        y += a * np.sin(ph * k * (1 + 2e-5 * k * k) + k * 1.7)
    return norm(y + .25 * hp(noise(d), 2500) * np.exp(-t * 260)) * env(d, .0015, .05)
def glide(points, d):  # [(time, freq)...] bent smoothly
    t = T(d); return np.exp(np.interp(t, [p[0] for p in points], np.log([p[1] for p in points])))
def shake_pitch(f, d, depth=.03, rate=5.5, start=.12): t = T(d); return f * 2 ** (np.clip((t - start) / .15, 0, 1) * depth * np.sin(2 * np.pi * rate * (t - start)))

# ---- winds ----
def flute(f, d, breath=.12, vib=.012, rate=5, buzz=0, a=.07, r=.12):
    t = T(d); f = np.broadcast_to(f, t.shape) * (1 + vib * np.clip((t - .18) / .25, 0, 1) * np.sin(2 * np.pi * rate * t)); ph = 2 * np.pi * np.cumsum(f) / SR; m = float(np.mean(f))
    y = np.sin(ph) + .38 * np.sin(2 * ph + .4) + .16 * np.sin(3 * ph) + .07 * np.sin(4 * ph + 1)
    if buzz: q = np.tanh(3.2 * np.sin(ph)); y += buzz * bp(q, 2200, 7500)
    return norm(y + breath * 4 * bp(noise(d), m * .8, m * 3.4)) * env(d, a, r) * (.85 + .15 * np.sin(2 * np.pi * rate * t))

# ---- drums ----
def drum(f0, f1, d, drop=30, dec=9, click=.2, modes=((1, 1),), body=0):
    t = T(d); f = f1 + (f0 - f1) * np.exp(-t * drop); ph = 2 * np.pi * np.cumsum(f) / SR; y = sum(a * np.sin(ph * m) * np.exp(-t * dec * (.7 + .3 * m)) for m, a in modes)
    return (y + click * hp(noise(d), 1200) * np.exp(-t * 190) + body * bp(noise(d), f1, f1 * 5) * np.exp(-t * dec * 2.4)) * env(d, .0008, .02)
kick = lambda: norm(drum(150, 47, .34, 34, 9, .25))
clap = lambda: norm(sum(np.r_[np.zeros(int(o * SR)), bp(noise(.2), 900, 3800) * np.exp(-T(.2) * (26 if o > .02 else 120))][:int(.2 * SR)] for o in (0, .011, .022)))
hat = lambda d=.05: norm(hp(noise(d + .02), 7500) * np.exp(-T(d + .02) * 3 / d))
rim = lambda: norm(drum(1750, 1700, .07, 9, 60, .5, ((1, 1), (1.51, .6)))); snare = lambda: norm(drum(240, 185, .2, 30, 22, .2) + .8 * bp(noise(.2), 1500, 7000) * np.exp(-T(.2) * 24))
def shaker(d=.09, v=1): t = T(d); return norm(bp(noise(d), 4200, 11000) * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.6) * v
# tabla: the right drum rings in tune (its modes are nearly harmonic), the left one swoops
H = ((1, .5), (2, 1), (3, .55), (4, .3), (5, .18)); na = lambda f: norm(drum(f, f, .3, 1, 15, .7, H, .15)); tin = lambda f: norm(drum(f, f, .5, 1, 8, .25, ((1, 1), (2, .5), (3, .2)))); tete = lambda f: norm(drum(f * 1.1, f, .07, 40, 60, 1, ((1.4, 1), (2.6, .5)), .8))
ge = lambda up=1.0: norm(drum(80, 80, .42, 1, 7, .15) * 0 + (lambda t: np.sin(2 * np.pi * np.cumsum(74 + 42 * up * np.clip(t / .16, 0, 1) - 20 * np.clip((t - .2) / .2, 0, 1)) / SR) * np.exp(-t * 7) * env(.42, .002, .03))(T(.42)) + .1 * bp(noise(.42), 90, 500) * np.exp(-T(.42) * 40)); ke = lambda: norm(drum(170, 120, .08, 40, 55, .8, ((1, 1),), 1))
# janggu: low skin with a mallet (kung), high skin with a bamboo stick (deok)
kung = lambda: norm(drum(120, 82, .42, 26, 9, .12, ((1, 1), (1.6, .3), (2.2, .16)), .25)); deok = lambda: norm(drum(520, 430, .16, 40, 26, .9, ((1, 1), (1.59, .6), (2.3, .4)), .7))
def gong(f=128, d=4): t = T(d); return norm(sum(a * np.sin(2 * np.pi * f * m * (1 + .012 * np.exp(-t * 3)) * t + m) * np.exp(-t * r) for m, a, r in ((1, 1, .9), (1.48, .5, 1.3), (2.03, .55, 1.4), (2.74, .35, 1.9), (3.4, .22, 2.6), (4.6, .15, 3.6), (5.9, .1, 5))) * (1 - .4 * np.exp(-t * 18))) * env(d, .004, .3)
def bell(f, d=1.4, r=3.2, m=((1, 1), (2.0, .35), (2.76, .3), (5.4, .12))): t = T(d); return norm(sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * r * k ** .7) for k, a in m)) * env(d, .002, .05)

# ---- the world ----
def step(kind='stone'):  # heel, then toe
    lo, hi, th, g = {'stone': (300, 2600, 95, .7), 'wood': (140, 1100, 130, .9), 'hollow': (110, 900, 105, 1.2), 'grass': (900, 5200, 0, .8), 'dirt': (350, 2300, 80, .8), 'gravel': (900, 6500, 60, 1)}[kind]
    x = np.zeros(int(.26 * SR))
    for o, a in ((0, 1), (.055 + rng.uniform(0, .02), .55)):
        d = .16; t = T(d); q = bp(noise(d), lo * rng.uniform(.9, 1.15), hi * rng.uniform(.9, 1.15)) * np.exp(-t * (38 if kind in ('grass', 'gravel') else 62)) * g
        if kind in ('gravel', 'grass'): q *= (rng.random(len(q)) ** 6 * 5) if kind == 'gravel' else np.clip(t / .02, 0, 1)
        if th: q = q + .9 * np.sin(2 * np.pi * th * t * (1 + .5 * np.exp(-t * 60))) * np.exp(-t * (30 if kind in ('hollow', 'wood') else 48))
        i = int(o * SR); x[i:i + len(q)] += q * a
    return norm(x)
def wheels(d, rough='pavement'):  # suitcase wheels: rumble plus a clack at every joint
    t = T(d); base = bp(noise(d), 180, 1500) * (.7 + .3 * lp(noise(d), 9) * 30); y = norm(base) * .5; k = {'pavement': .19, 'dirt': .11, 'ribs': .083}[rough]; u = 0.02
    while u < d - .06: i = int(u * SR); q = drum(700, 420, .045, 50, 90, .8, ((1, 1), (1.7, .6)), .5) * rng.uniform(.5, 1) * (1.0 if rough != 'dirt' else .35); y[i:i + len(q)] += q[:len(y) - i]; u += k * rng.uniform(.93, 1.07)
    return norm(y) * env(d, .08, .1)
def chirp(f0, f1, d, wob=0, rate=28): t = T(d); f = np.linspace(f0, f1, len(t)) * (1 + wob * np.sin(2 * np.pi * rate * t)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** .7
def birds(d, n=6, lo=2300, hi=5200, seed=1):
    g = np.random.default_rng(seed); y = np.zeros(int(d * SR))
    for _ in range(n):
        u = g.uniform(0, max(.05, d - .6)); f = g.uniform(lo, hi); v = g.uniform(.3, 1)
        for k in range(g.integers(2, 6)): q = chirp(f * g.uniform(.9, 1.15), f * g.uniform(.85, 1.25), g.uniform(.05, .11), .03) * v; i = int(u * SR); q = q[:max(0, len(y) - i)]; y[i:i + len(q)] += q; u += g.uniform(.08, .15)
    return norm(y)
def koel(): return norm(np.r_[chirp(820, 1040, .16), np.zeros(int(.02 * SR)), chirp(980, 1420, .3)])  # India's dawn bird
def rickshaw(d):  # two-stroke putter going by
    t = T(d); f = 31 + 4 * np.sin(t * 1.3); ph = np.cumsum(f) / SR % 1; p = np.exp(-ph * 9) * (1 + .4 * np.sign(np.sin(np.cumsum(f) / SR * np.pi))); y = bp(p - p.mean(), 70, 1900) + .25 * bp(noise(d), 300, 2500) * p; return norm(y) * np.exp(-((t - d * .45) / (d * .3)) ** 2)
def horn(f=(420, 530), d=.12): t = T(d); return norm(lp(sum(np.sign(np.sin(2 * np.pi * q * t)) for q in f), 2600)) * env(d, .006, .02)
def rumble(d, lo=30, hi=240): return norm(bp(np.cumsum(noise(d)) * .02 + noise(d) * .3, lo, hi))
def whoosh(d, f0=300, f1=2600, up=.7):
    t = T(d); x = noise(d); out = np.zeros_like(t); n = 24
    for i in range(n): f = f0 * (f1 / f0) ** (i / n); w = np.exp(-((t / d - up * i / n - .12) / .14) ** 2); out += bp(x, f * .75, f * 1.35) * w
    return norm(out) * env(d, .02, .08)
def riser(d, f0=180, f1=900): t = T(d); f = f0 * (f1 / f0) ** (t / d); return norm(lp(sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) / k for k in (1, 1.005, 2, 3)), 3000) + .5 * whoosh(d, 500, 6000, .85)) * (t / d) ** 1.7 * env(d, .02, .02)
def chime(f=(659, 523), gap=.22): y = np.zeros(int((gap * len(f) + 1.3) * SR)); [y.__setitem__(slice(int(i * gap * SR), int(i * gap * SR) + int(1.2 * SR)), y[int(i * gap * SR):int(i * gap * SR) + int(1.2 * SR)] + bell(q, 1.2, 3.5, ((1, 1), (2, .25), (3, .1)))) for i, q in enumerate(f)]; return norm(y)
def beep(): t = T(.2); return norm(np.sin(2 * np.pi * np.where(t < .08, 1318, 1760) * t) + .2 * np.sin(2 * np.pi * np.where(t < .08, 1318, 1760) * 2 * t)) * env(.2, .003, .03)
def stamp(): t = T(.5); y = drum(190, 58, .5, 45, 13, .9, ((1, 1), (1.9, .35)), .9); y[:int(.03 * SR)] += bp(noise(.03), 1500, 6000) * .8; return norm(y)
def paper(d=.22): t = T(d); return norm(bp(noise(d), 1800, 9000) * (rng.random(len(t)) ** 3) * np.sin(np.pi * t / d) ** .8)
def murmur(d, seed=3):  # far-off crowd: many vowels at once, no words
    g = np.random.default_rng(seed); y = np.zeros(int(d * SR))
    for _ in range(14):
        f = g.uniform(95, 240); t = T(d); p = np.cumsum(f * (1 + .06 * lp(g.standard_normal(len(t)), 3) * 60)) / SR; src = (p % 1) * 2 - 1; a = np.clip(lp(g.standard_normal(len(t)), 4) * 55, 0, 1); y += (bp(src, g.uniform(350, 700), g.uniform(800, 1100)) + .5 * bp(src, 1100, g.uniform(1500, 2300))) * a
    return norm(y)

# ---- mixing ----
class Mix:
    def __init__(s, d): s.L = np.zeros(int(d * SR)); s.R = s.L.copy(); s.wl = s.L.copy(); s.wr = s.L.copy()
    def add(s, t, x, v=1, pan=0, wet=0):
        i = int(round(t * SR)); 
        if i < 0: x = x[-i:]; i = 0
        x = x[:max(0, len(s.L) - i)]; a = (pan + 1) * np.pi / 4; l, r = np.cos(a) * 1.414 * v, np.sin(a) * 1.414 * v; e = i + len(x); s.L[i:e] += x * l; s.R[i:e] += x * r
        if wet: s.wl[i:e] += x * l * wet; s.wr[i:e] += x * r * wet
    def duck(s, times, depth=.45, d=.16):  # the kick makes room for itself
        g = np.ones(len(s.L)); 
        for t in times: i = int(t * SR); n = min(int(d * SR), len(g) - i); g[i:i + n] = np.minimum(g[i:i + n], 1 - depth * (1 - np.linspace(0, 1, n) ** .6))
        for x in (s.L, s.R): x *= g
    def out(s, room=1.6, wet=1, peak=.84, drive=1.0):
        n = int(room * SR); t = np.arange(n) / SR; ir = [hp(lp(np.random.default_rng(k).standard_normal(n) * np.exp(-t * 5.2 / room), 5200), 220) for k in (8, 9)]; y = []
        for d, w, h in ((s.L, s.wl, ir[0]), (s.R, s.wr, ir[1])): y.append(d + wet * .03 * fftconvolve(w, h)[:len(d)])
        y = np.stack(y, 1); y = y / (np.percentile(np.abs(y), 99.9) or 1) * drive; y = np.tanh(y * .95); return y / np.max(np.abs(y)) * peak
