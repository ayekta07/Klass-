"""Render the public English listening exercises, never student data."""
import argparse
import hashlib
import json
import re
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
    # Give each sentence a fresh contour. Keep final punctuation for the model.
    lesson = dest.stem.split("-")[0]
    pace = speed * (0.93, 0.96, 0.98, 1, 1, 1)[int(lesson)//2] if lesson.isdigit() else speed
    parts = []
    for phrase in re.split(r"(?<=[.!?])\s+", text.strip()):
        wave, rate = model.create(phrase, voice=voice, speed=pace, lang=language)
        if not len(wave):
            raise ValueError(dest)
        wave = wave.copy()
        fade = min(len(wave)//2, int(rate * 0.008))
        if fade:
            ramp = np.linspace(0, 1, fade)
            wave[:fade] *= ramp
            wave[-fade:] *= ramp[::-1]
        if parts:
            parts.append(np.zeros(round(rate * (0.29 if pace < 0.92 else 0.21)), dtype=wave.dtype))
        parts.append(wave)
    samples = np.concatenate(parts)
    peak = np.max(np.abs(samples))
    if not np.isfinite(peak) or peak < 0.001 or len(samples) < rate * 0.1:
        raise ValueError(dest)
    # Limit isolated peaks and keep short answers close to the narration level.
    rms = np.sqrt(np.mean(samples ** 2))
    pcm = (samples * min(0.52 / peak, 0.072 / rms) * 32767).astype("<i2")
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
    # Keep the guided examples identical to the text displayed in the academy.
    course = Path("lessons.js").read_text(encoding="utf-8")
    for group, count in (("ear", 12), ("core", 1)):
        rows = course.split(group + ": `", 1)[1].split("`", 1)[0].splitlines()
        for n in range(count):
            _, _, terms, _, chunks, _ = rows[n].split("|")
            key = str(n) if group == "ear" else "core0"
            clips[key + "-guided"] = chunks.replace("/", " ")
            for k, term in enumerate(terms.split(",")):
                clips[f"{group}{n}-word{k}"] = term.split(":")[0]
    if args.actor == "atlas":
        cues = {
            "intro": "Listen to two sentences, then a question and three choices.",
            "1": "One.",
            "2": "Two.",
            "3": "Three.",
            "choose": "Choose one, two or three. Press zero to repeat.",
            "answered": "Already answered.",
            "yes": "Correct. The answer is",
            "no": "Try again. The answer is",
            "word": "Phrase of the day.",
            "next": "Press six for the next lesson.",
            "end": "Press six to return to the start.",
            "hint": "Press nine to repeat the question.",
            "help": "Answer with one, two or three. Zero restarts. Four slows down. Five pauses or resumes. Six moves on. Eight replays the passage. Nine repeats the question. Escape stops playback.",
            "practice": "Practise this phrase in a sentence."
        }
        clips.update({"cue-" + key: text for key, text in cues.items()})
        for n, lesson in enumerate(lessons):
            clips[f"cue-{n}-0"] = f"Listening {n+1}."
            clips[f"cue-{n}-9"] = f"Listen for {lesson[4+int(lesson[7])]}."
    if args.actor == "atlas":
        CAST["dream"] = ("bm_george", "en-gb", 0.84)
        for i, (_, _, story) in enumerate(json.loads(Path('dreams.json').read_text())):
            clips[f"dream-{i}"] = story
        for group in "core medical software school kids ear social business exam".split():
            rows = course.split(group + ": `", 1)[1].split("`", 1)[0].splitlines()
            for i, row in enumerate(rows[:2]):
                clips[f"pocket-{group}-{i}"] = row.split("|")[4].replace("/", " ")
    out = Path("narration") / args.actor
    if not args.validate:
        from kokoro_onnx import Kokoro

        out.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory() as folder:
            model = Kokoro(*(model_asset(folder, n) for n in FILES))
            for key, text in clips.items():
                render(model, text, "dream" if key.startswith("dream-") else args.actor, out / (key + ".mp3"))
    for key in clips:
        path = out / (key + ".mp3")
        if not path.exists() or path.stat().st_size < 500:
            raise ValueError(path)
    print(args.actor, len(clips), "clips", flush=True)


if __name__ == "__main__":
    main()
