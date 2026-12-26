# Listens to a take: are the words right, is the pitch where the character should be, is it lively, is it clean at the ends?
import re, numpy as np
from faster_whisper import WhisperModel
ONE = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); TEN = 'x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def num(n):  # the listener writes 12 for twelve and $340 for three hundred and forty dollars
    n = int(n); f = lambda k: ONE[k] if k < 20 else TEN[k // 10] + (' ' + ONE[k % 10] if k % 10 else '')
    return f(n) if n < 100 else f(n // 100) + ' hundred' + (' ' + f(n % 100) if n % 100 else '') if n < 1000 or (n < 2000 and n % 100 != 41) else f(n // 100) + ' ' + f(n % 100) if n < 10000 and n % 1000 else f(n // 1000) + ' thousand'
def words(t):
    t = t.lower().replace(',', '').replace('%', ' percent').replace('8:40', '8 40').replace('405', 'four oh five'); t = re.sub(r'\$(\d+)', r'\1 dollars', t); t = re.sub(r'\d{1,5}', lambda m: ' ' + num(m[0]) + ' ', t); t = re.sub(r"[^a-z ]", '', t.replace('-', ' ').replace('.', ' ')); t = re.sub(r'\bt(a|o|au|aw|ah)n ?t ?(o|oh|oe|ow)\b', 'tanto', t); same = {'la': 'l', 'uvs': 'you vees', 'uv': 'you vees', 'youvees': 'you vees', 'waitlist': 'wait list', 'tonto': 'tanto', 'maam': 'mam', 'mpesa': 'em pesa', 'thats': 'that s', 'okay': 'ok', 'oldtimer': 'old timer', 'grey': 'gray', 'mum': 'mom'}
    return [q for w in t.split() if w not in ('and', 'a') for q in same.get(w, w).split()]
def wer(a, b):
    a, b = words(a), words(b); d = np.arange(len(b) + 1)
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1] / max(1, len(a))
def resample(a, sr, to=16000): n = int(len(a) * to / sr); return np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a).astype(np.float32)
def pitch(a, sr=16000):
    f, H, N = [], 320, 1024; top = np.sqrt(np.mean(a ** 2)) * 0.5
    for i in range(0, len(a) - N, H):
        w = a[i:i + N]
        if np.sqrt(np.mean(w ** 2)) < top: continue
        w = w - w.mean(); c = np.correlate(w, w, 'full')[N - 1:]; lo, hi = sr // 600, sr // 55; k = lo + int(np.argmax(c[lo:hi]))
        if c[k] > 0.5 * c[0]: f.append(sr / k)
    return np.array(f) if f else np.array([0.0])
class Checker:
    def __init__(s): s.w = WhisperModel('small.en', compute_type='int8', cpu_threads=6)
    def hear(s, a, sr): return ' '.join(x.text for x in s.w.transcribe(resample(a, sr), beam_size=2, condition_on_previous_text=False)[0]).strip()
    def score(s, a, sr, text, lo=0, hi=999):
        q = resample(a, sr); f = pitch(q); med = float(np.median(f)); live = float(np.std(np.log2(np.maximum(f, 40)))) ; said = s.hear(a, sr); e = wer(text, said); d = len(a) / sr; rate = len(words(text)) / d
        off = 0 if lo <= med <= hi else min(abs(med - lo), abs(med - hi)) / 60
        return dict(score=round(1 - 2 * e - off + min(live, 0.35) - max(0, 1.2 - rate) - max(0, rate - 4.8), 3), wer=round(e, 2), f0=round(med), live=round(live, 2), sec=round(d, 1), wps=round(rate, 1), said=said if e > 0.12 else '')
