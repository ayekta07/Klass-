"""Render only the bedtime tracks. Reuse the app's English narration engine."""
from render_voices import FILES, model_asset, Path, json, tempfile, re
import sys
import math

def narrate(model, text, dest):
    import numpy as np
    import lameenc
    parts = []
    for paragraph in text.split("\n\n"):
        for i, line in enumerate(re.split(r"(?<=[.!?])\s+", paragraph)):
            speed = (0.91, 0.89, 0.93, 0.90)[i % 4]
            wave, rate = model.create(line, voice="bm_george", speed=speed, lang="en-gb")
            if not len(wave) or not np.isfinite(wave).all():
                raise ValueError(dest)
            wave = wave.copy()
            fade = min(len(wave)//2, int(rate * .015))
            if fade:
                ramp = np.linspace(0, 1, fade)
                wave[:fade] *= ramp
                wave[-fade:] *= ramp[::-1]
            if parts:
                pause = .95 if i == 0 else .58 if len(line)>72 else .40
                parts.append(np.zeros(round(rate*pause), dtype=np.float32))
            parts.append(wave)
    x = np.concatenate(parts)
    # Split off upper frequencies and reduce them most in sibilant windows.
    t = np.arange(-32,33)
    f = 4600 / rate
    h = 2*f*np.sinc(2*f*t)*np.hanning(len(t))
    high = x - np.convolve(x,h/h.sum(),mode='same')
    width = round(rate*.018)
    def power(y):
        z = np.cumsum(np.pad(y*y,(width//2+1,width-width//2-1)),dtype=np.float64)
        return (z[width:]-z[:-width])/width
    ratio = power(high)/(power(x)+1e-7)
    x = x - high*(.18 + .36*np.clip((ratio-.06)/.38,0,1))
    x *= min(.64/np.max(abs(x)), .065/np.sqrt(np.mean(x*x)))
    enc = lameenc.Encoder()
    enc.set_in_sample_rate(int(rate))
    enc.set_bit_rate(96)
    enc.set_channels(1)
    enc.set_quality(2)
    dest.write_bytes(enc.encode((x*32767).astype('<i2').tobytes())+enc.flush())

stories = json.loads(Path('dreams.json').read_text()) + json.loads(Path('long-dreams.json').read_text())
out = Path('narration/night')
out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as folder:
    from kokoro_onnx import Kokoro
    model = Kokoro(*(model_asset(folder, n) for n in FILES))
    for i in map(int,sys.argv[1:]):
        path = out / f'dream-{i}.mp3'
        narrate(model,stories[i][2],path)
        if path.stat().st_size < (900000 if i>=6 else 250000):
            raise ValueError(path)
        print(path,path.stat().st_size,flush=True)
