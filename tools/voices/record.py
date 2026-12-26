# Step 2: every line in lines.json, read by its character's own voice from step 1. Checks each take by ear (speech to text) and keeps the best one.
# usage: python record.py <work folder> [names...]     Clips that already exist are kept; delete one to record it again.
import json, sys, time, pathlib, subprocess, numpy as np, soundfile as sf, mlx.core as mx
from mlx_audio.tts.utils import load_model
from check import Checker, words
H = pathlib.Path(__file__).parent; W = pathlib.Path(sys.argv[1]); OUT = H.parents[1] / 'public' / 'voices'; OUT.mkdir(parents=True, exist_ok=True); (W / 'clips').mkdir(parents=True, exist_ok=True); (W / 'refs').mkdir(exist_ok=True)
for f in (H / 'refs').glob('*.flac'):  # the cast's saved voices, so a new line sounds like the same person
    if not (W / 'refs' / f'{f.stem}.wav').exists(): sf.write(W / 'refs' / f'{f.stem}.wav', *sf.read(f))
cast = json.load(open(H / 'cast.json')); lines = json.load(open(H / 'lines.json')); only = sys.argv[2:]; m = None
def trim(a, sr):  # cut the silence at both ends, soften the edges, even out the loudness
    n = int(sr * .01); e = np.array([np.sqrt(np.mean(a[i:i + n] ** 2)) for i in range(0, len(a) - n, n)]); top = np.percentile(e, 95); on = np.where(e > top * .045)[0]; a = a[max(0, on[0] * n - int(.03 * sr)):min(len(a), (on[-1] + 1) * n + int(.12 * sr))].copy()
    f = int(.008 * sr); g = int(.06 * sr); a[:f] *= np.linspace(0, 1, f); a[-g:] *= np.linspace(1, 0, g); loud = np.sqrt(np.mean(a[np.abs(a) > .1 * np.abs(a).max()] ** 2)); a *= .16 / loud; return np.tanh(a / .92) * .92
todo = [(k, w, t) for k, w, t in lines if (not only or w in only) and (W / 'refs' / f'{w}.wav').exists() and not (OUT / f'{k}.mp3').exists()]; print(len(todo), 'to record', flush=True)
log = json.load(open(W / 'takes.json')) if (W / 'takes.json').exists() else {}
if todo: m = load_model('mlx-community/Qwen3-TTS-12Hz-1.7B-Base-8bit'); ck = Checker()
sr = m.sample_rate if todo else 0
def judge(a, who, text):
    _, _, lo, hi = cast[who]; a = trim(a, sr); s = ck.score(a, sr, text, lo * .8, hi * 1.25); long = len(a) / sr > 1.6 + len(words(text)) * .75; s['score'] = float(s['score']) - (1 if long else 0); return s, a, s['wer'] <= .1 and s['score'] > .95 and not long
def keep(k, who, text, s, a, takes):
    wav = W / 'clips' / f'{k}.wav'; sf.write(wav, a, sr); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav), '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k', str(OUT / f'{k}.mp3')], check=True)
    log[k] = dict(who=who, text=text, takes=takes, dur=round(len(a) / sr, 2), **{q: (float(v) if not isinstance(v, str) else v) for q, v in s.items()}); json.dump(log, open(W / 'takes.json', 'w'), ensure_ascii=False, indent=0); print(f"{who:14s} {s['score']:.2f} wer {s['wer']} {s['f0']}Hz {len(a)/sr:.1f}s take {takes} {text[:44]!r} {s['said'][:60]!r}", flush=True)
# A character's lines go through together, six at a time; whatever isn't good enough goes round again with a new seed
by_who = {}; [by_who.setdefault(w, []).append((k, w, t)) for k, w, t in todo]
for who, ls in by_who.items():
    best = {}; t0 = time.time()
    for take in range(4):
        left = [q for q in ls if not best.get(q[0], (0, 0, False))[2]]
        for b in range(0, len(left), 6):
            part = left[b:b + 6]; mx.random.seed(7 + take * 31 + b); got = {}
            for r in m.batch_generate(texts=[t for _, _, t in part], ref_audio=str(W / 'refs' / f'{who}.wav'), ref_text=cast[who][1], lang_code='English'): got.setdefault(r.sequence_idx, []).append(np.array(r.audio, dtype=np.float32).reshape(-1))
            for n, (k, _, t) in enumerate(part):
                if n not in got: continue
                q = judge(np.concatenate(got[n]), who, t)
                if k not in best or q[2] or q[0]['score'] > best[k][0]['score']: best[k] = q + (take + 1,)
    [keep(k, w, t, *best[k][:2], best[k][3]) for k, w, t in ls if k in best]; print(f'== {who}: {len(ls)} lines, {time.time() - t0:.0f}s', flush=True)
want = {k for k, _, _ in lines}; [f.unlink() for f in OUT.glob('*.mp3') if f.stem not in want]
old = json.load(open(OUT / 'lines.json')) if (OUT / 'lines.json').exists() else {}; new = {k for k, _, _ in todo}; dur = {k: v['dur'] for k, v in log.items()} | {k: d for v in old.values() for k, d in v.items()} | {k: v['dur'] for k, v in log.items() if k in new}  # only this run's takes replace a length that's already there
by = {}; [by.setdefault(w, {}).__setitem__(k, dur[k]) for k, w, _ in lines if k in dur and (OUT / f'{k}.mp3').exists()]; json.dump(by, open(OUT / 'lines.json', 'w'), separators=(',', ':')); print('done', len(list(OUT.glob('*.mp3'))), 'clips')
