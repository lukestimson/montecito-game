# Every in-game sound: one file of short effects (public/snd/fx.mp3 with a list of where each one starts) and a few quiet loops.
# usage: python game.py <work folder> <public/snd folder> [fx|loops]
import sys, json, pathlib, subprocess, soundfile as sf
from synth import *
W, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); W.mkdir(parents=True, exist_ok=True); OUT.mkdir(parents=True, exist_ok=True); only = sys.argv[3] if len(sys.argv) > 3 else ''
def mp3(y, name, kb): sf.write(W / (name + '.wav'), y, SR); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(W / (name + '.wav')), '-c:a', 'libmp3lame', '-b:a', f'{kb}k', str(OUT / (name + '.mp3'))], check=True)
def lay(d, *parts):  # parts: (time, sound, volume)
    y = np.zeros(int(d * SR)); [y.__setitem__(slice(int(t * SR), int(t * SR) + len(x[:len(y) - int(t * SR)])), y[int(t * SR):int(t * SR) + len(x[:len(y) - int(t * SR)])] + x[:len(y) - int(t * SR)] * v) for t, x, v in parts]; return norm(y)
def sweep(f0, f1, d, w=((1, 1),), a=.005, r=.04): t = T(d); f = f0 * (f1 / f0) ** (t / d); return norm(sum(v * np.sin(2 * np.pi * np.cumsum(f * m) / SR) for m, v in w)) * env(d, a, r)
def tick(f, d=.05, r=90): return norm(bp(noise(d), f * .7, f * 1.5) * np.exp(-T(d) * r) + .8 * np.sin(2 * np.pi * f * T(d)) * np.exp(-T(d) * r))
def ice(d, rate=7.96):  # ice hitting both ends of a steel shaker, twice a shake
    y = [(k / rate + rng.uniform(0, .012) + j * .013, tick(rng.uniform(2400, 6200), .06, 80) * .6 + tick(rng.uniform(900, 1500), .06, 120) * .4, (1 if k % 2 == 0 else .75) * rng.uniform(.3, 1)) for k in range(int(d * rate)) for j in range(4)]
    return norm(lay(d, *y) + .22 * bp(noise(d), 2500, 8000) * np.abs(np.sin(np.pi * rate * T(d))) ** 2)
def liquid(d):  # bubbles, rising as the glass fills
    y = []; u = 0
    while u < d - .08: k = u / d; f = rng.uniform(420, 700) * (1 + k * 1.1); y.append((u, sweep(f, f * 1.5, rng.uniform(.03, .06)), rng.uniform(.4, 1))); u += rng.uniform(.018, .045)
    return norm(lay(d, *y) + .25 * bp(noise(d), 900, 4200) * env(d, .05, .15))
def bark(f=430, d=.13): t = T(d); q = f * (1 + .55 * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .8); s = np.tanh(3 * np.sin(2 * np.pi * np.cumsum(q) / SR)); y = bp(s, 700, 1500) + .7 * bp(s, 1700, 3100) + .4 * bp(noise(d), 900, 3600); return norm(y) * env(d, .008, .05)
def engine(d, f=58): t = T(d); ph = np.cumsum(f * (1 + .01 * np.sin(2 * np.pi * 3 / d * t))) / SR; return norm(lp(sum(np.sin(2 * np.pi * ph * k + k) / k ** .8 for k in (1, 2, 3, 4, 6, 8)), 420))
gaya = lambda n, d=.9: string(shake_pitch(hz(n), d, .035, 5.4, .16), d, 22, 3, 1, 0, pos=.2, hdec=.16); sit = lambda n, d=.9: string(hz(n), d, 34, 2.4, 1, .9, (24, 4, 3.4), .1, .07); gtr = lambda n, d=.7: ks(hz(n), d, .75, .994, .1, 7500)
def run(fn, notes, gap, last=1.3): n = notes.split(); return lay(gap * len(n) + last, *[(i * gap, fn(q, last if i == len(n) - 1 else .6), 1 if i in (0, len(n) - 1) else .8) for i, q in enumerate(n)])

if only != 'loops':
    fx = {}
    for kind, n in (('stone', 5), ('wood', 4), ('grass', 3), ('dirt', 3), ('hollow', 3)): fx['step_' + kind] = [step(kind) for _ in range(n)]
    fx['cardoor'] = [lay(.5, (0, tick(2600, .04), .3), (.07, drum(150, 62, .32, 30, 15, .8, ((1, 1), (2.3, .3)), .9), 1), (.1, tick(1300, .05), .25))]
    fx['door'] = [lay(1.1, (0, tick(1900, .05, 70), .5), (.07, tick(1200, .05, 80), .4), (.12, norm(bp(np.sign(np.sin(2 * np.pi * np.cumsum(46 + 26 * np.sin(np.pi * T(.7) / .7)) / SR)), 500, 1500)) * env(.7, .15, .25), .12), (.2, whoosh(.6, 120, 700), .3), (.82, drum(130, 70, .25, 30, 18, .4, ((1, 1),), .6), .8))]
    fx['shopbell'] = [lay(1.3, (0, bell(2093, 1.2, 4), .8), (.09, bell(2637, 1.2, 4), .7), (.23, bell(2093, 1, 5), .35))]
    fx['horn'] = [lay(.75, (0, horn((415, 523), .13), .8), (.2, horn((415, 523), .42), 1))]
    fx['bark'] = [lay(.42, (0, bark(430), 1), (.2, bark(400, .12), .85)), bark(460, .14), lay(.62, (0, bark(420), .9), (.17, bark(440), 1), (.42, bark(400, .13), .8))]
    fx['ice'] = [ice(1.72)]; fx['pour'] = [liquid(1.15)]; fx['clink'] = [lay(.7, (0, bell(2480, .65, 7, ((1, 1), (2.32, .5), (4.2, .25))), 1), (.012, tick(3300, .03), .3))]; fx['setdown'] = [lay(.35, (0, drum(260, 170, .15, 40, 30, .5, ((1, 1),), .4), .7), (.004, bell(2900, .3, 16), .35))]
    fx['sip'] = [norm(bp(noise(.5), 1500, 5200) * np.linspace(.4, 1, int(.5 * SR)) * (.7 + .3 * np.sin(2 * np.pi * 21 * T(.5)))) * env(.5, .06, .05) * .9]; fx['bite'] = [lay(.42, *[(rng.uniform(0, .16), norm(bp(noise(.03), 900, 5200)) * np.exp(-T(.03) * 120), rng.uniform(.4, 1)) for _ in range(16)], (.26, tick(900, .06, 60), .4))]
    fx['paper'] = [lay(.4, (0, paper(.2), 1), (.12, paper(.26), .7)), paper(.32)]; fx['bagpop'] = [lay(.45, (0, drum(210, 95, .16, 40, 26, .7, ((1, 1),), 1), .8), (.01, paper(.36), .9))]; fx['pen'] = [norm(sum(np.roll(np.pad(bp(noise(.09), 2200, 6200) * np.sin(np.pi * T(.09) / .09) ** .6, (0, int(.62 * SR))), int(k * .115 * SR)) * (1 - .1 * (k % 2)) for k in range(5)))]
    fx['splat'] = [lay(1.1, (0, sweep(1500, 260, .2, ((1, 1), (2, .2))), .4), (.17, drum(150, 44, .5, 26, 9, .4, ((1, 1),), 1.3), 1), (.17, norm(bp(noise(.35), 250, 2600) * np.exp(-T(.35) * 13) * (.5 + .5 * np.sin(2 * np.pi * 38 * T(.35)))), .7), (.5, sweep(190, 120, .3, ((1, 1), (3, .2))) * (.6 + .4 * np.sin(2 * np.pi * 15 * T(.3))), .22))]
    fx['peel'] = [norm(whoosh(.7, 500, 3800, .8) * .7 + .8 * norm(bp(noise(.7), 1800, 7000) * (rng.random(int(.7 * SR)) ** 5))) * env(.7, .05, .06)]; fx['pop'] = [lay(.22, (0, sweep(230, 980, .075, ((1, 1), (2, .15))), 1), (.07, tick(1100, .04), .25))]
    fx['jump'] = [sweep(230, 610, .2, ((1, 1), (2, .3), (3, .1)), .008, .12)]; fx['land'] = [lay(.25, (0, step('stone'), .8), (0, drum(110, 62, .2, 26, 22, .1, ((1, 1),), .3), .8))]; fx['whoosh'] = [whoosh(.38, 260, 2400, .75), whoosh(.42, 320, 2100, .8)]; fx['snap'] = [lay(.12, (0, tick(2100, .06, 70), 1), (.008, tick(3400, .05, 90), .5))]
    fx['squeak'] = [lay(.5, (0, sweep(900, 1750, .13, ((1, 1), (2, .4), (3, .25))), .8), (.16, sweep(1600, 620, .24, ((1, 1), (2, .4), (3, .25))), .8))]; fx['register'] = [lay(1.0, (0, tick(1500, .05), .5), (.06, drum(300, 190, .12, 30, 30, .6, ((1, 1),), .5), .5), (.12, bell(2349, .85, 5), .8))]
    fx['thud'] = [norm(drum(120, 44, .5, 22, 10, .4, ((1, 1), (1.7, .4)), 1))]; fx['reverse'] = [norm(np.sin(2 * np.pi * 1050 * T(.36)) + .25 * np.sin(2 * np.pi * 3150 * T(.36))) * env(.36, .006, .02)]; fx['drill'] = [lay(.95, *[(k / 24, drum(170, 80, .05, 60, 60, .9, ((1, 1), (3.1, .4)), 1.3), rng.uniform(.75, 1)) for k in range(21)])]
    fx['crunch'] = [lay(.9, (0, norm(drum(140, 40, .5, 24, 9, .5, ((1, 1),), 1.4)), 1), *[(rng.uniform(.02, .5), tick(rng.uniform(700, 3800), .07, 60), rng.uniform(.2, .6)) for _ in range(18)])]; fx['nope'] = [lay(.6, (0, lp(horn((311, 311.8), .16), 1500), .9), (.18, lp(horn((233, 233.6), .36), 1300), 1))]
    fx['alarm'] = [lay(.5, (0, bell(392, .45, 9), 1), (.13, bell(330, .35, 9), .8))]; fx['purr'] = [norm(bp(noise(.5), 300, 1500) * (.5 + .5 * np.sin(2 * np.pi * 11 * T(.5)))) * env(.5, .1, .15)]
    fx['bird'] = [birds(.9, 1, 2600, 4300, s) for s in (11, 12, 13, 14)]; fx['gull'] = [lay(1.3, *[(k * .3, norm(bp(np.tanh(2 * sweep(1150, 760, .24)), 700, 3200)) * env(.24, .03, .1), 1 - k * .2) for k in range(4)])]
    fx['brake'] = [norm(sweep(2350, 2050, .4, ((1, 1), (1.02, .5)), .1, .2) * .25 + bp(noise(.4), 200, 1200) * env(.4, .05, .3) * .9)]
    # The turbo: a whistle that climbs as it spools, with the engine digging in under it. Then the air let out: one sigh and a flutter, one with two pops from the exhaust
    def spool(top, d=1.15): t = T(d); return lay(d, (0, sweep(620, top, d, ((1, 1), (2.01, .25)), .25, .3) * (.35 + .65 * t / d), .42), (0, norm(bp(noise(d), 900, 5200) * (t / d) ** 1.5) * env(d, .1, .3), .3), (0, norm(lp(np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(62 + 88 * (t / d)) / SR)), 700)) * env(d, .05, .35), .8))
    def flut(d, n, f): t = T(d); return norm(bp(noise(d), f, f * 3.6) * np.exp(-t * 4.2) * (.25 + .75 * np.clip(np.sin(2 * np.pi * (n * t + 9 * t * t)), 0, 1))) * env(d, .008, .12)
    fx['spool'] = [spool(2500), spool(2900)]; fx['blowoff'] = [lay(.8, (0, norm(bp(noise(.3), 1500, 7000) * np.exp(-T(.3) * 11)), .8), (.06, flut(.7, 17, 1100), 1)), lay(.85, (0, flut(.55, 21, 1300), .8), (.22, drum(150, 60, .16, 30, 26, .8, ((1, 1),), 1.4), .9), (.36, drum(130, 55, .16, 30, 26, .8, ((1, 1),), 1.4), .7))]
    # The two jobs: a gas nozzle going in and clicking off, then the UPS Store: a rubber stamp, the scanner, the label printer and the tape gun
    fx['nozzle'] = [lay(.4, (0, tick(1700, .05, 70), .6), (.05, drum(330, 210, .16, 34, 26, .5, ((1, 1), (2.7, .4)), .7), .9), (.16, tick(2500, .05, 90), .5))]; fx['click'] = [lay(.2, (0, drum(260, 150, .09, 50, 40, .5, ((1, 1), (3.1, .4)), .8), 1), (.008, tick(2300, .05, 90), .8))]
    fx['stamp'] = [lay(.34, (0, tick(900, .04, 90), .35), (.05, drum(180, 70, .24, 34, 18, .7, ((1, 1),), 1.2), 1), (.055, tick(1500, .05, 80), .4)), lay(.32, (.03, drum(165, 66, .24, 34, 18, .8, ((1, 1),), 1.2), 1), (.034, tick(1300, .05, 80), .45))]; fx['scan'] = [norm(np.sin(2 * np.pi * 1760 * T(.13)) + .2 * np.sin(2 * np.pi * 5280 * T(.13))) * env(.13, .004, .02)]
    fx['label'] = [lay(.75, *[(k / 30, norm(bp(noise(.026), 900, 3800)) * env(.026, .003, .01), rng.uniform(.6, 1)) for k in range(17)], (.6, norm(bp(noise(.1), 1800, 7000)) * np.exp(-T(.1) * 40), .9))]; fx['tape'] = [norm(bp(noise(.52), 1100, 6800) * (.55 + .45 * np.sign(np.sin(2 * np.pi * np.cumsum(90 + 70 * T(.52)) / SR)))) * env(.52, .02, .04), norm(bp(noise(.4), 1300, 7200) * (.55 + .45 * np.sign(np.sin(2 * np.pi * np.cumsum(110 + 80 * T(.4)) / SR)))) * env(.4, .02, .04)]
    fx['task_kenya'] = [run(gtr, 'G4 B4 D5', .085)]; fx['done_kenya'] = [run(gtr, 'D5 G5 E5 D5 B4 G5', .1)]; fx['task_korea'] = [run(gaya, 'C4 E4 G4', .09)]; fx['done_korea'] = [run(gaya, 'C4 D4 E4 G4 A4 C5', .1)]; fx['task_india'] = [run(sit, 'D4 F#4 A4', .09)]; fx['done_india'] = [run(sit, 'A4 G4 F#4 Eb4 D4', .11)]
    keys = lambda n, d=.7: norm(np.sin(2 * np.pi * hz(n) * T(d) + 1.6 * np.exp(-T(d) * 8) * np.sin(2 * np.pi * hz(n) * T(d) * 2)) + .16 * np.sin(2 * np.pi * hz(n) * T(d) * 3)) * np.exp(-T(d) * 4) * env(d, .005, .08); fx['task_la'] = [run(keys, 'E4 G4 B4', .09)]; fx['done_la'] = [run(keys, 'B4 D5 E5 G5 F#5 B5', .09)]
    # a tick at the very start marks time zero, because mp3 files pick up a little silence on the way
    y = [np.r_[np.full(40, .9), np.zeros(int(.1 * SR) - 40)]]; at = .1; where = {}
    for n, takes in fx.items():
        where[n] = []
        for x in takes: x = norm(x, .8); where[n].append([round(at, 4), round(len(x) / SR, 3)]); pad = np.zeros(int(.04 * SR)); y += [x, pad]; at += (len(x) + len(pad)) / SR
    mp3(np.concatenate(y), 'fx', 80); json.dump(where, open(OUT / 'fx.json', 'w'), separators=(',', ':')); print('fx', round(at, 1), 's', len(where), 'kinds')

def loop(render, L, name, kb=56):  # play the same thing three times and keep the middle, so the end runs into the start
    m = render(L); y = m.out(1.2, 1, .8, .9).mean(1); a = int(L * SR); y = y[a:2 * a + int(.4 * SR)]; mp3(y, name, kb); print(name, round(L, 3), 's rms', round(float(20 * np.log10(np.sqrt(np.mean(y ** 2)))), 1)); return round(L, 4)
if only != 'fx':
    s = 60 / 112; info = {}
    def jazz(L):  # brushes, upright bass, a lazy electric piano
        m = Mix(L * 3); b = lambda x: x * s + (s * .16 if abs(x % 1 - .5) < .01 else 0); walk = 'G2 Bb2 D3 Db3 C3 E3 G3 Gb3 F2 A2 C3 Eb3 D3 C3 A2 Ab2 G2 D3 Bb2 Db3 C3 Bb2 G2 Gb2 F2 C3 A2 C3 D2 F#2 A2 Ab2'.split(); ch = ('F3 Bb3 D4 A4', 'E3 Bb3 D4 A4', 'E3 A3 C4 G4', 'F#3 C4 E4 A4', 'F3 Bb3 D4 F4', 'E3 Bb3 D4 G4', 'A3 C4 E4 G4', 'F#3 C4 Eb4 A4')
        ep = lambda n, d: norm(np.sin(2 * np.pi * hz(n) * T(d) + 1.3 * np.exp(-T(d) * 7) * np.sin(2 * np.pi * hz(n) * T(d) * 2))) * np.exp(-T(d) * 2.4) * env(d, .008, .1)
        for c in range(3):
            o = c * 32
            for i, n in enumerate(walk): m.add(b(o + i), lp(ks(hz(n), .5, .2, .996, .3, 1300), 800), .75, -.1, .05)
            for i in range(32): m.add(b(o + i), norm(bp(noise(.3), 2500, 9000)) * env(.3, .05, .2), .035 if i % 2 else .02, .3); (i % 2) and m.add(b(o + i), hat(.04), .06, .3); (i % 2) and m.add(b(o + i + .5), hat(.05), .035, .3)
            for k, c4 in enumerate(ch): [m.add(b(o + k * 4 + q), ep(n, d), .1 * v, .15, .5) for n in c4.split() for q, d, v in ((0, 1.0, 1), (2.5, .5, .7))]
            for q, n in ((1, 'D5'), (1.5, 'F5'), (2, 'A5'), (9, 'C5'), (9.5, 'E5'), (10.5, 'D5'), (17, 'F5'), (18.5, 'D5'), (19, 'Bb4'), (25, 'A4'), (25.5, 'C5'), (26.5, 'G4')): m.add(b(o + q), ep(n, .9), .14, .25, .7)
        return m
    if only in ('', 'loops', 'jazz'): info['jazz'] = loop(jazz, 32 * s, 'jazz', 64)
    q = 60 / 84
    def shop(L):  # nylon guitar with the door open
        m = Mix(L * 3); arp = ('G2 D3 G3 B3 D4 B3 G3 F#4', 'E2 B2 G3 B3 E4 B3 G3 D4', 'C3 G3 B3 E4 G4 E4 B3 G3', 'D3 A3 B3 F#4 A4 F#4 D4 A3')
        for c in range(3):
            for k in range(4):
                for h in range(2):
                    for i, n in enumerate(arp[k].split()): m.add(c * L + (k * 8 + h * 4 + i * .5) * q + rng.uniform(0, .008), lp(ks(hz(n), 1.7, .35, .9965, .3, 3000), 3500), .5 if i in (0, 4) else .36, -.2 + .05 * i, .6)
            for i in range(64): m.add(c * L + i * .5 * q, shaker(.1, 1 if i % 4 == 2 else .5), .035, .3)
        return m
    info['shop'] = loop(shop, 32 * q, 'shop', 64)
    def per(x, L): n = int(L * SR); f = int(.35 * SR); w = np.linspace(0, 1, f); y = x[:n + f].copy(); y[:f] = y[:f] * np.sqrt(w) + y[n:n + f] * np.sqrt(1 - w); return np.r_[y[:n], y[:int(.4 * SR)]]
    L = 3; t = T(L + .5); car = norm(.5 * norm(bp(noise(L + .5), 120, 1300)) + .16 * norm(bp(noise(L + .5), 1300, 4200)) + .8 * engine(L + .5)); mp3(per(car, L) * .8, 'car', 56); info['car'] = L
    f = norm(bp(noise(4.5), 500, 5200) * .5 + .9 * norm(sum(np.pad(sweep(a, a * 1.35, .05), (int(u * SR), int(4.5 * SR) - int(u * SR) - int(.05 * SR))) * v for a, u, v in zip(rng.uniform(500, 1700, 190), rng.uniform(0, 4.4, 190), rng.uniform(.2, 1, 190))))); mp3(per(f, 4) * .7, 'water', 48); info['water'] = 4
    json.dump(info, open(OUT / 'loops.json', 'w'))
