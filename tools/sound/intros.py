# The four opening scores. One music bar-line per cut: home 8 beats, passport scan 4, jet bridge 4, plane window 4, globe 3.5, passport stamp (lands on beat 24), then it rings out.
# Kenya: benga, the Luo guitar music that runs through Nairobi, over a nyatiti lyre with its ankle-ring taps and a kayamba shaker.
# Korea: gayageum zither, daegeum flute and janggu drum playing jajinmori (12/8), with a modern Seoul beat underneath and a jing gong at the end.
# India: a sitar in Ahir Bhairav, a raga for the hour around dawn, bansuri flute, tanpura drone and tabla in keherwa; the last bar is a tihai, a phrase said three times to land on the one.
# Los Angeles: lowrider synth funk, an electric piano, a round sliding bass, claps on two and four and a thin whistling lead, with the freeway already awake behind it.
import sys, json, pathlib, subprocess, soundfile as sf
from synth import *
OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True); LEAD = .05; CUTS = [0, 8, 12, 16, 20, 23.5, 26]
def scenes(m, b, s, floor, rough, air):
    """Real-world sound under the pictures. b: beat -> seconds."""
    for k in range(8): m.add(b(k), step(floor), .3, .12 * (-1) ** k, .05)
    m.add(b(0), wheels(b(8) - b(0), rough), .13, .2); m.add(0, air, .22, -.1, .2)
    # scan: airport hall, terminal chime, sweep, then the green light on beat 10
    hall = b(12) - b(8); m.add(b(8), murmur(hall) * env(hall, .05, .1), .09, 0, .8); m.add(b(8) + .02, chime((784, 659, 523), .17), .1, -.4, 1.2); m.add(b(9), whoosh(b(10) - b(9), 700, 4200, .8), .12); m.add(b(10), beep(), .3, .1, .2)
    # jet bridge: hollow floor, one step a beat
    for k in range(4): m.add(b(12 + k), step('hollow'), .52, .15 * (-1) ** k, .35)
    j = b(16) - b(12); m.add(b(12), wheels(j, 'ribs'), .16, .25, .15); m.add(b(12), rumble(j, 40, 320) * env(j, .05, .1), .1)
    # window: cabin air, seat-belt ding; globe: the plane going over, a ping at each end of the line
    c = b(20) - b(16); m.add(b(16), (rumble(c, 50, 500) + .25 * norm(bp(noise(c), 700, 3000))) * env(c, .06, .12), .17); m.add(b(17), bell(1047, 1.3, 3), .17, .3, .4)
    g = b(23.5) - b(20); m.add(b(20), whoosh(g, 160, 1500, .6), .2, 0, .2); m.add(b(20) + .05, bell(1568, .6, 9), .12, .4, .3); m.add(b(23), bell(2093, .6, 9), .14, -.4, .3); m.add(b(21.5), riser(b(24) - b(21.5), 160, 760), .15, 0, .3)
    m.add(b(23.5), paper(.2), .28, .1); m.add(b(24), stamp(), .75, 0, .12)
def line(m, b, at, notes, fn, step_=.5, v=.5, pan=0, wet=.2):  # notes: 'G4 . A4' one slot each, '.' rests
    for i, n in enumerate(notes.split()):
        if n != '.': m.add(b(at + i * step_), fn(n), v * (1.0 if i % 4 == 0 else .82), pan, wet)

def kenya():
    s = 60 / 124; b = lambda x: LEAD + x * s; m = Mix(b(26) + 2.3); gtr = lambda n: ks(hz(n), .5, .75, .994, .1, 7500); rhy = lambda n: ks(hz(n), .34, .5, .99, .2, 5000); lyre = lambda n: norm(np.tanh(2.2 * ks(hz(n), .8, .4, .996, .28, 3800))); bass = lambda n, d=.42: norm(lp(ks(hz(n), d, .22, .996, .3, 1400), 900))
    dawn = norm(birds(b(8), 9, 2100, 4800, 4) + .22 * bp(noise(b(8)), 4300, 5100) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 21 * T(b(8)))))) * env(b(8), .02, .5); scenes(m, b, s, 'dirt', 'dirt', dawn)
    # nyatiti and its ring taps open alone, the guitar answers, everyone in at the first cut
    line(m, b, 0, 'G3 D4 G3 B3 D4 B3 G3 A3 G3 D4 G3 B3 D4 E4 D4 B3', lyre, .5, .42, -.3, .25)
    for k in range(16): m.add(b(k * .5 + .25), rim(), .1, -.3, .1)
    line(m, b, 4, 'B4 D5 G5 D5 B4 D5 E5 D5 B4 D5 G5 D5 E5 D5 B4 A4', gtr, .25, .4, .25)
    G, C, D = 'B4 D5 G5 D5 B4 D5 E5 D5 B4 D5 G5 D5 E5 D5 B4 A4', 'C5 E5 G5 E5 C5 E5 A5 G5 E5 C5 E5 G5 A5 G5 E5 D5', 'D5 F#5 A5 F#5 D5 F#5 A5 B5 A5 F#5 D5 F#5 E5 D5 C5 A4'
    low = {'G': 'G3 . B3 D4 . B3 D4 . G3 . B3 D4 . D4 B3 .', 'C': 'G3 . C4 E4 . C4 E4 . G3 . C4 E4 . E4 C4 .', 'D': 'A3 . D4 F#4 . D4 F#4 . A3 . D4 F#4 . F#4 D4 .'}; bs = {'G': 'G2 . . G2 . D2 . . G2 . B2 . D3 . B2 A2', 'C': 'C3 . . C3 . G2 . . C3 . E3 . G3 . E3 D3', 'D': 'D3 . . D3 . A2 . . D3 . F#3 . A3 . F#3 A2'}
    for at, ch, top in ((8, 'G', G), (12, 'C', C), (16, 'G', G), (20, 'D', D)):
        line(m, b, at, top, gtr, .25, .46, .3); line(m, b, at, low[ch], rhy, .25, .3, -.45); line(m, b, at, bs[ch], bass, .25, .62, 0, 0)
        for k in range(4):
            m.add(b(at + k), kick(), .62); m.add(b(at + k + .5), hat(.09), .2, .2)
            for q in (.25, .75): m.add(b(at + k + q), hat(.03), .09, .2)
        for q in (.75, 1.5, 2.75, 3.5): m.add(b(at + q), rim(), .24, -.2, .15)
    for k in range(64): m.add(b(4 + k * .25) + .004 * (k % 2), shaker(.085, 1 if k % 4 == 2 else .62), .17, -.35)
    line(m, b, 7, 'x x x x', lambda n: snare(), .25, .24); line(m, b, 23, 'x x x x', lambda n: snare(), .25, .28)
    for n, v in (('G2', .8), ): m.add(b(24), bass(n, 1.6), v)
    for i, n in enumerate(('G3', 'D4', 'G4', 'B4', 'D5', 'G5')): m.add(b(24) + i * .012, ks(hz(n), 2.6, .7, .9975, .12, 7000), .34, -.3 + i * .12, .5)
    m.add(b(24), kick(), .8); m.add(b(24), hat(.5), .2, .2, .3); line(m, b, 24.5, 'D5 E5 G5', gtr, .25, .3, .3, .5); return m, s

def korea():
    s = 60 / 104; b = lambda x: LEAD + x * s; m = Mix(b(26) + 2.8)
    def gaya(n, d=1.0, bend=0): f = hz(n); return string(shake_pitch(f, d, .035, 5.4, .16) if not bend else glide([(0, f * 2 ** (bend / 12)), (.05, f * 2 ** (bend / 12)), (.15, f), (d, f)], d), d, 22, 3.0, 1.0, 0, pos=.2, hdec=.16)
    dae = lambda n, d: flute(hz(n), d, .2, .016, 5.2, .22, .09, .16); W = b(8)
    city = norm(rumble(W, 60, 700) + .12 * murmur(W, 5)) * env(W, .05, .5)
    for k in range(4): q = np.r_[bell(988, .22, 14), bell(784, .3, 12)]; i = int((.5 + k * 2) * s * SR); city[i:i + len(q)] += .16 * q  # the cuckoo a Seoul crossing plays for people who can't see it
    scenes(m, b, s, 'stone', 'pavement', city)
    for at, n, d, bd in ((0, 'C4', 1.6, 0), (1, 'G4', 1.2, -2), (5 / 3, 'E4', .7, 0), (2, 'D4', 1.1, 2), (8 / 3, 'C4', .6, 0), (3, 'D4', 1.2, 0), (4, 'E4', 1.0, -2), (5, 'G4', .9, 0), (17 / 3, 'A4', .6, 0), (6, 'G4', .8, 2), (20 / 3, 'E4', .5, 0), (7, 'D4', .6, 0), (22 / 3, 'E4', .4, 0), (23 / 3, 'G4', .5, 0)): m.add(b(at), gaya(n, d, bd), .55, -.2, .35)
    m.add(b(2), dae('E5', 2 * s * .95), .15, .35, 1.1); m.add(b(4), dae('G5', 2.6 * s), .17, .35, 1.1); m.add(b(20 / 3), dae('A5', 1.25 * s), .16, .35, 1.1)
    riff = ('C5 . G4 A4 . G4 E4 . G4 D4 E4 G4', 'A4 . G4 E4 . D4 C4 . D4 E4 G4 A4', 'C5 . A4 G4 . E4 G4 . A4 C5 D5 E5', 'D5 . C5 A4 . G4 A4 C5 D5 E5 D5 C5')
    for i, r in enumerate(riff): line(m, b, 8 + i * 4, r, lambda n: gaya(n, .75), 1 / 3, .46, -.25, .28)
    for at, n, d in ((12, 'E5', 1.3), (13.333, 'G5', .6), (14, 'A5', 1.9), (16, 'G5', 1.6), (17.667, 'E5', .3), (18, 'D5', .9), (19, 'E5', .9), (20, 'G5', 1.3), (21.333, 'A5', .6), (22, 'C6', 1.8)): m.add(b(at), dae(n, d * s), .17, .35, .9)
    sub = lambda f, d: norm(np.tanh(1.6 * np.sin(2 * np.pi * f * T(d)))) * env(d, .006, .08)
    for i, n in enumerate(('C2', 'A1', 'F1', 'G1')):
        a = 8 + i * 4
        for q, d in ((0, 1.3), (5 / 3, .3), (2, 1.2), (11 / 3, .3)): m.add(b(a + q), sub(hz(n), d * s), .34)
        for q in (0, 5 / 3, 2, 11 / 3): m.add(b(a + q), kick(), .6)
        for q in (1, 3): m.add(b(a + q), clap(), .34, .05, .25)
        for k in range(4): m.add(b(a + k), hat(.03), .11, .25); m.add(b(a + k + 2 / 3), hat(.05), .15, .25)
    # jajinmori: deong . . kung . . kung . deok kung deok .
    for bar in range(6):
        v = .5 if bar < 1 else .62
        for sl, k, d in ((0, 1, 1), (3, 1, 0), (6, 1, 0), (8, 0, 1), (9, 1, 0), (10, 0, 1)):
            if bar == 5 and sl > 5: continue
            if k: m.add(b(bar * 4 + sl / 3), kung(), .42 * v, -.3, .2)
            if d: m.add(b(bar * 4 + sl / 3), deok(), .36 * v, .3, .2)
    for i in range(6): m.add(b(22 + i / 3), deok(), .16 + i * .035, .3, .2); m.add(b(22 + i / 3), kung(), .16 + i * .04, -.3, .2)
    m.add(b(24), gong(118, 4), .5, 0, .5); m.add(b(24), kick(), .7); m.add(b(24), sub(hz('C2'), 1.6), .32); [m.add(b(24) + i * .035, gaya(n, 2.4), .4, -.4 + i * .16, .5) for i, n in enumerate(('C3', 'G3', 'C4', 'E4', 'G4', 'C5'))]; m.add(b(24), dae('C6', 2.6 * s), .13, .35, 1.2); return m, s

def india():
    s = 60 / 112; b = lambda x: LEAD + x * s; m = Mix(b(26) + 2.8); S0 = hz('D4')
    def sit(n, d=1.0, frm=None): f = hz(n); return string(glide([(0, hz(frm)), (.09, hz(frm)), (.24, f), (d, f)], d) if frm else f, d, 34, 2.4, 1.0, .9, (24, 4, 3.4), .1, .07)
    tan = lambda f: string(f, 3.2, 36, .8, 1.15, 1.3, (30, 4, 1.5), .3, .03); ban = lambda n, d, frm=None: flute(glide([(0, hz(frm or n)), (.06, hz(frm or n)), (.2, hz(n)), (d, hz(n))], d), d, .16, .011, 4.8, 0, .06, .13); W = b(8)
    street = np.zeros(int(W * SR)); q = rickshaw(W * .8) * .75; street[int(.15 * W * SR):int(.15 * W * SR) + len(q)] += q[:len(street) - int(.15 * W * SR)]
    for at, x, v in ((.2, koel(), .5), (3.1, koel(), .6), (5.5, horn(), .3), (5.78, horn(), .3), (2.2, bell(2350, .5, 8), .25), (2.36, bell(2350, .5, 8), .25), (6.6, koel(), .35)): i = int(at * s * SR); street[i:i + len(x)] += x[:len(street) - i] * v
    scenes(m, b, s, 'stone', 'pavement', norm(street) * env(W, .01, .4) * 1.5)
    k = 0
    while k < 25: [m.add(b(k + i * 1), tan(f), .15, (-.4, .4, .2, -.2)[i], .3) for i, f in enumerate((S0 * .75, S0, S0, S0 / 2)) if k + i < 25]; k += 4
    # dawn: a few slow notes bent up out of the drone, then a run into the groove
    for at, n, d, fr in ((0, 'D4', 1.5, None), (1.5, 'C4', .7, 'B3'), (2, 'D4', 1.1, 'C4'), (3, 'Eb4', .6, None), (3.5, 'F#4', 1.7, 'Eb4'), (5, 'G4', .5, None), (5.5, 'F#4', .5, None), (6, 'Eb4', .8, 'F#4'), (6.75, 'D4', .7, None), (7.25, 'Eb4', .3, None), (7.5, 'F#4', .3, None), (7.75, 'G4', .3, None)): m.add(b(at), sit(n, d + .35, fr), .5, -.12, .35)
    for at, r in ((8, 'F#4 G4 A4 A4 B4 C5 B4 A4'), (12, 'G4 A4 G4 F#4 Eb4 F#4 Eb4 D4')):
        line(m, b, at, r, lambda n: sit(n, .8), .5, .5, -.12, .22); line(m, b, at + .25, 'D4 . D5 . D4 . D5 .', lambda n: sit(n, .3), .5, .14, -.3)
    line(m, b, 16, 'D4 . . D5 . . D4 . D5 . . D4 . . D5 .', lambda n: sit(n, .5), .25, .3, -.3, .2)
    for at, n, d, fr in ((15.75, 'G4', .25, None), (16, 'A4', 1.4, 'G4'), (17.5, 'B4', .5, None), (18, 'C5', .95, 'B4'), (19, 'B4', .45, None), (19.5, 'A4', .95, None)): m.add(b(at), ban(n, d * s * 1.02, fr), .34, .3, .6)
    # keherwa: dha ge na ti / na ka dhi na, busier as it goes
    N = 294 * 1.0
    def bol(at, w, v=1):
        for x in {'dha': (na(N), ge()), 'dhi': (tin(N), ge(.6)), 'ge': (ge(.5),), 'na': (na(N),), 'ti': (tin(N) * .8,), 'ka': (ke(),), 'te': (tete(N),)}[w]: m.add(b(at), x, .4 * v, .12, .14)
    for bar in (8, 12, 16):
        for i, w in enumerate('dha ge na ti na ka dhi na'.split()): bol(bar + i * .5, w, 1 if i in (0, 6) else .8)
        for q in (.25, 1.75, 2.75, 3.25, 3.75): bol(bar + q, 'te', .42)
    for i, w in enumerate('te te ka te'.split()): bol(7 + i * .25, w, .7)
    for bar in (8, 12, 16):
        for q in (0, 1.5, 2, 3.5): m.add(b(bar + q), kick(), .42)
        for q in (1, 3): m.add(b(bar + q), clap(), .2, 0, .2)
        for q in range(8): m.add(b(bar + q * .5), hat(.03), .06, -.3)
    bol(20, 'dha'); bol(20.25, 'te', .6)
    for land in (21.5, 22.75, 24):
        for i, (n, w) in enumerate((('F#4', 'te'), ('G4', 'te'), ('F#4', 'ka'), ('Eb4', 'te'))): m.add(b(land - 1 + i * .25), sit(n, .4), .52, -.12, .2); bol(land - 1 + i * .25, w, .95)
        m.add(b(land), sit('D4', .9 if land < 24 else 3.4), .62, -.12, .35); bol(land, 'dha', 1.25); m.add(b(land), kick(), .5 if land < 24 else .75)
    for i, n in enumerate(('D3', 'A3', 'D4', 'A4', 'D5')): m.add(b(24) + .02 + i * .03, sit(n, 3.4), .3, -.4 + i * .2, .5)
    m.add(b(24), ban('D5', 3.2 * s, 'C5'), .22, .3, 1); return m, s

def la():
    s = 60 / 100; b = lambda x: LEAD + x * s + (s * .045 if abs(x * 4 % 2 - 1) < .01 else 0); m = Mix(b(26) + 2.8); W = b(8)
    ep = lambda n, d: norm(np.sin(2 * np.pi * hz(n) * T(d) + 1.5 * np.exp(-T(d) * 6) * np.sin(2 * np.pi * hz(n) * T(d) * 2) + .25 * np.exp(-T(d) * 14) * np.sin(2 * np.pi * hz(n) * T(d) * 7))) * np.exp(-T(d) * 1.7) * env(d, .006, .12)
    bass = lambda n, d, frm=None: norm(np.tanh(1.8 * lp((lambda p: np.sin(p) + .5 * np.sin(2 * p) + .22 * np.sin(3 * p))(2 * np.pi * np.cumsum(glide([(0, hz(frm or n)), (.07, hz(n)), (d, hz(n))], d)) / SR), 900))) * env(d, .006, .05)
    def lead(notes):  # one long whistle that slides from note to note: (beat, note, length)
        a0 = notes[0][0]; end = notes[-1][0] + notes[-1][2]; d = (end - a0) * s; pts = []
        for i, (at, n, l) in enumerate(notes): u = (at - a0) * s; pts += [(u + (.075 if i else 0), hz(n)), (u + max(.09, l * s - .02), hz(n))]
        t = T(d); f = glide(pts, d) * (1 + .007 * np.sin(2 * np.pi * 5.6 * t) * np.clip(t * 3, 0, 1)); p = 2 * np.pi * np.cumsum(f) / SR; return a0, norm(np.sin(p) + .3 * np.sin(2 * p) + .16 * np.sin(3 * p) + .05 * np.sin(5 * p)) * env(d, .02, .09)
    dawn = norm(rumble(W, 60, 900) + .3 * norm(birds(W, 7, 2300, 4600, 6)) + .25 * norm(bp(noise(W), 1200, 5200) * (.4 + .6 * np.sin(2 * np.pi * .21 * T(W)) ** 2))) * env(W, .05, .5)
    for at, f in ((2.3, (392, 494)), (2.62, (392, 494))): i = int(at * s * SR); q = horn(f, .13); dawn[i:i + len(q)] += .13 * q  # somebody, somewhere, is already honking
    scenes(m, b, s, 'stone', 'pavement', dawn)
    ch = ('E3 B3 D4 F#4 G4', 'A2 G3 C#4 F#4', 'C3 G3 B3 D4 E4', 'B2 A3 D#4 F#4'); full = ('E3 B3 D4 F#4 B4', 'A2 G3 C#4 F#4 B4', 'C3 G3 B3 E4 G4', 'B2 A3 D#4 F#4 C5')
    for k, c in enumerate(ch[:2]): [m.add(b(k * 4 + q) + i * .014, ep(n, d * s), .17 * v, -.25 + .12 * i, .5) for i, n in enumerate(c.split()) for q, d, v in ((0, 3.2, 1), (2.75, 1.2, .55))]
    for k, c in enumerate(full): [m.add(b(8 + k * 4 + q) + i * .006, ep(n, d * s), .13 * v, -.25 + .12 * i, .4) for i, n in enumerate(c.split()) for q, d, v in ((0, 1.6, 1), (1.75, .7, .7), (2.5, 1.3, .8))]
    for ns, v in ((((0.5, 'B4', .5), (1, 'E5', 1.5), (2.5, 'D5', .5), (3, 'B4', 1)), .13), (((4.5, 'A4', .5), (5, 'C#5', 1), (6, 'E5', .75), (6.75, 'F#5', 1.25)), .14)): a, y = lead(ns); m.add(b(a), y, v, .22, .7)
    for ns in (((8, 'B5', 1.5), (9.5, 'A5', .25), (9.75, 'G5', .25), (10, 'E5', 1.5)), ((12, 'F#5', .75), (12.75, 'G5', .25), (13, 'F#5', .5), (13.5, 'E5', .5), (14, 'C#5', 1.6)), ((16, 'E5', .5), (16.5, 'G5', .5), (17, 'B5', 1.25), (18.25, 'A5', .25), (18.5, 'G5', 1.25)), ((20, 'F#5', .75), (20.75, 'A5', .25), (21, 'C6', .75), (21.75, 'B5', .25), (22, 'A5', .5), (22.5, 'F#5', .5), (23, 'D#5', .9))): a, y = lead(ns); m.add(b(a), y, .2, .22, .55)
    for k, (r, f, o) in enumerate((('E1', 'B1', 'E2'), ('A1', 'E2', 'A2'), ('C2', 'G1', 'C3'), ('B1', 'F#1', 'B2'))):
        for q, n, d, fr in ((0, r, .7, None), (.75, r, .22, None), (1.5, o, .3, None), (1.75, f, .22, None), (2.25, r, .5, None), (3, o, .3, f), (3.5, f, .4, None)): m.add(b(8 + k * 4 + q), bass(n, d * s, fr), .5)
        for q in (0, .75, 2.25, 2.5): m.add(b(8 + k * 4 + q), kick(), .62)
        for q in (1, 3): m.add(b(8 + k * 4 + q), clap(), .42, .04, .3); m.add(b(8 + k * 4 + q), snare(), .2, 0, .1)
        for q in range(16): m.add(b(8 + k * 4 + q / 4), hat(.03 if q % 4 != 2 else .09), (.13 if q % 2 == 0 else .07), .25)
        for q in (1.5, 3.25, 3.75): m.add(b(8 + k * 4 + q), rim(), .1, -.35, .2)
    for q in (7, 7.5, 7.75): m.add(b(q), clap(), .26, 0, .25)
    m.duck([b(8 + k * 4 + q) for k in range(4) for q in (0, .75, 2.25, 2.5)], .3, .12)
    for i in range(4): m.add(b(23 + i / 4), snare(), .14 + i * .05, 0, .15)
    m.add(b(24), kick(), .85); m.add(b(24), hat(.6), .2, .2, .4); m.add(b(24), bass('E1', 3.4 * s), .5); [m.add(b(24) + i * .028, ep(n, 3), .2, -.35 + i * .14, .6) for i, n in enumerate(('E3', 'B3', 'D4', 'F#4', 'G4', 'B4'))]; a, y = lead(((24, 'E5', .5), (24.5, 'G5', .5), (25, 'B5', 2.2))); m.add(b(a), y, .17, .22, 1); return m, s

info = {}
for name, fn in (('kenya', kenya), ('korea', korea), ('india', india), ('la', la)):
    if len(sys.argv) > 2 and name not in sys.argv[2:]: continue
    m, s = fn(); y = m.out(1.5, 1); mark = np.zeros((int(.1 * SR), 2)); mark[:40] = .9; y = np.r_[mark, y];  # a click marks time zero, the score starts 0.1 s later
    wav = OUT / f'intro-{name}.wav'; sf.write(wav, y, SR); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav), '-c:a', 'libmp3lame', '-b:a', '128k', str(pathlib.Path(__file__).parents[2] / 'public' / 'snd' / f'intro-{name}.mp3')], check=True); info[name] = dict(beat=round(s, 5), lead=LEAD, cuts=CUTS, sec=round(len(y) / SR, 2)); print(name, info[name], 'rms', round(20 * np.log10(np.sqrt(np.mean(y ** 2))), 1), flush=True)
for k, v in info.items(): json.dump(v, open(OUT / f'intro-{k}.json', 'w'))
