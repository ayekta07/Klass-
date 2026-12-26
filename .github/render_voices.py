"""Render the public English listening exercises, never student data."""
import argparse
import hashlib
import json
from pathlib import Path
import tempfile
from urllib.request import urlopen


BASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/"
FILES = {
    "kokoro-v1.0.int8.onnx": "ae315a79b623f244700e4afb9246c46a26066782e049ba174bf3ba433970ee9c",
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}
CAST = {
    "tikliona": ("af_heart", "en-us", 0.95),
    "atlas": ("bm_george", "en-gb", 0.92),
    "nova": ("bf_emma", "en-gb", 1.0),
}


def model_asset(folder, name):
    path = Path(folder) / name
    with urlopen(BASE + name, timeout=90) as response:
        data = response.read()
    if hashlib.sha256(data).hexdigest() != FILES[name]:
        raise ValueError(name)
    path.write_bytes(data)
    return str(path)


def render(model, text, actor, dest):
    import lameenc
    import numpy as np

    voice, language, speed = CAST[actor]
    samples, rate = model.create(text, voice=voice, speed=speed, lang=language)
    peak = np.max(np.abs(samples))
    if not np.isfinite(peak) or peak < 0.001 or len(samples) < rate * 0.1:
        raise ValueError(dest)
    # Limit isolated peaks and keep short answers close to the narration level.
    rms = np.sqrt(np.mean(samples ** 2))
    pcm = (samples * min(0.63 / peak, 0.09 / rms) * 32767).astype("<i2")
    encoder = lameenc.Encoder()
    encoder.set_in_sample_rate(int(rate))
    encoder.set_bit_rate(64)
    encoder.set_channels(1)
    encoder.set_quality(2)
    dest.write_bytes(encoder.encode(pcm.tobytes()) + encoder.flush())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("actor", choices=CAST)
    parser.add_argument("--validate", action="store_true")
    args = parser.parse_args()
    src = Path("listening-data.js").read_text(encoding="utf-8")
    lessons, _ = json.JSONDecoder().raw_decode(src.split("const ears=", 1)[1])
    clips = {"preview": "Good morning! What would you like to learn today?"}
    for n, lesson in enumerate(lessons):
        clips[f"{n}-1"] = " ".join(lesson[1:3])
        for j in (3, 4, 5, 6, 10):
            clips[f"{n}-{j}"] = lesson[j]
    out = Path("narration") / args.actor
    if not args.validate:
        from kokoro_onnx import Kokoro

        out.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory() as folder:
            model = Kokoro(*(model_asset(folder, n) for n in FILES))
            for key, text in clips.items():
                render(model, text, args.actor, out / (key + ".mp3"))
    for key in clips:
        path = out / (key + ".mp3")
        if not path.exists() or path.stat().st_size < 500:
            raise ValueError(path)
    print(args.actor, len(clips), "clips", flush=True)


if __name__ == "__main__":
    main()
