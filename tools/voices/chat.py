# The murmur inside a busy room (public/snd/chat.mp3): many recorded lines laid over each other, softened until no words come through. Loops without a seam.
# usage: python chat.py <clips folder> <public/snd folder>
import sys, json, pathlib, subprocess, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly
C, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]); SR, D, X = 24000, 12, .4; rng = np.random.default_rng(5); n = SR * D; mix = np.zeros((n, 2))
skip = {'Tanto', 'Homer', 'Hudson'}; log = json.load(open(C.parent / 'takes.json')); names = sorted({v['who'] for v in log.values()} - skip)
for i in range(16):  # sixteen people around the room, each talking in turns
    who = names[i % len(names)]; ks = sorted(k for k, v in log.items() if v['who'] == who and (C / f'{k}.wav').exists()); u = rng.uniform(0, 3); pan = rng.uniform(.2, .8)
    while u < D and ks:
        y, sr = sf.read(C / f'{ks[rng.integers(len(ks))]}.wav'); y = resample_poly(y, int(SR), int(sr)) if sr != SR else y; y = y / (np.sqrt(np.mean(y ** 2)) + 1e-6) * .05 * rng.uniform(.5, 1); at = (int(u * SR) + np.arange(len(y))) % n; mix[at, 0] += y * np.sqrt(1 - pan); mix[at, 1] += y * np.sqrt(pan); u += len(y) / SR + rng.uniform(.3, 2.5)
echo = mix.copy()  # a small warm room
for d, v in ((.031, .5), (.047, .42), (.071, .34), (.103, .26), (.149, .18)): echo += np.roll(mix, int(d * SR), 0)[:, ::(-1 if int(d * 1000) % 2 else 1)] * v
f = lambda y: np.stack([sosfilt(butter(2, [180, 1500], 'band', fs=SR, output='sos'), np.concatenate([c, c]))[n:] for c in y.T], 1); y = f(echo); y *= .11 / np.sqrt(np.mean(y ** 2)); y = np.tanh(y * 1.4) / 1.4
y = np.concatenate([y, y[:int(X * SR)]]); wav = C.parent / 'chat.wav'; sf.write(wav, y, SR); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav), '-c:a', 'libmp3lame', '-b:a', '56k', str(OUT / 'chat.mp3')], check=True); print('chat', round(len(y) / SR, 2), 's peak', round(float(abs(y).max()), 2), len(names), 'voices')
