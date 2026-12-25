# Step 1: invent each character's voice from its description in cast.json (no real person is copied). Makes a few takes and keeps the best.
# usage: python design.py <work folder> [names...]
import json, sys, time, pathlib, numpy as np, soundfile as sf, mlx.core as mx
from mlx_audio.tts.utils import load_model
from check import Checker
W = pathlib.Path(sys.argv[1]); R = W / 'refs'; R.mkdir(parents=True, exist_ok=True)
cast = json.load(open(pathlib.Path(__file__).parent / 'cast.json')); only = sys.argv[2:]
m = load_model('mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-8bit'); ck = Checker()
for who, (desc, text, lo, hi) in cast.items():
    if only and who not in only: continue
    best = None; t0 = time.time()
    for take in range(4):
        mx.random.seed(100 + take * 17 + (int(time.time()) if only else 0))
        a = np.array(list(m.generate_voice_design(text=text, language='English', instruct=desc))[0].audio, dtype=np.float32)
        s = ck.score(a, m.sample_rate, text, lo, hi)
        if best is None or s['score'] > best[0]['score']: best = (s, a)
    sf.write(R / f'{who}.wav', best[1], m.sample_rate); print(f"{who:16s} {best[0]} {time.time()-t0:.0f}s", flush=True)
