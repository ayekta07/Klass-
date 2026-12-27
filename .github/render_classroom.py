"""Compile the public bilingual script to a continuous MP3 and a sample-indexed timeline."""
import json
import sys
from pathlib import Path

ROOT = Path("narration/classroom")
RATE = 44100


def compile_lesson(path, tts, voice):
    import lameenc
    import numpy as np

    data = json.loads(path.read_text(encoding="utf-8"))
    cues, pieces = [], []
    length = 0
    for chapter, section in enumerate(data["chapters"]):
        for title, tip, lines in section["cards"]:
            for lang, tr, en, *repeat in lines:
                assert lang in ("en", "tr") and tr and en
                text = tr if lang == "tr" else en
                wav, _ = tts.synthesize(text=text, lang=lang, voice_style=voice,
                                        speed=0.92 if lang == "tr" else 0.88, total_steps=10)
                wave = np.asarray(wav, dtype=np.float32).reshape(-1)
                peak = np.max(np.abs(wave))
                if not np.isfinite(peak) or peak < .005 or not .15 < len(wave) / RATE < 20:
                    raise ValueError((path, text))
                wave *= min(.93 / peak, .135 / np.sqrt(np.mean(wave**2)))
                ramp = np.linspace(0, 1, 220)
                wave[:220] *= ramp
                wave[-220:] *= ramp[::-1]
                pieces.append((wave, repeat[0] if repeat else 0))
                cues.append(dict(chapter=chapter, title=title, tip=tip, tr=tr, en=en, lang=lang))
                length += len(wave) / RATE + sum(repeat)
    # Preserve the speech tempo and the full speaking turns. Distribute reading
    # time across cards when a fast voice finishes early.
    gap = max(.55, (192 - length) / len(cues))
    offset = 0
    encoder = lameenc.Encoder()
    encoder.set_channels(1)
    encoder.set_in_sample_rate(RATE)
    encoder.set_bit_rate(96)
    encoder.set_quality(2)
    audio = bytearray()
    for cue, (wave, repeat) in zip(cues, pieces):
        cue["at"] = round(offset / RATE, 3)
        if repeat:
            cue["turn"] = round((offset + len(wave)) / RATE, 3)
        pause = round((gap + repeat) * RATE)
        pcm = (wave * 32767).astype("<i2").tobytes() + bytes(2 * pause)
        audio.extend(encoder.encode(pcm))
        offset += len(wave) + pause
    audio.extend(encoder.flush())
    duration = round(offset / RATE, 3)
    assert 180 <= duration <= 300, (path, duration)
    print(path, duration, "seconds,", len(cues), "cues,", round(gap, 2), "s spacing", flush=True)
    ROOT.mkdir(parents=True, exist_ok=True)
    (ROOT / (path.stem + ".mp3")).write_bytes(audio)
    meta = {**data, "duration": duration, "cues": cues, "chapters": [c["name"] for c in data["chapters"]]}
    (ROOT / path.name).write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")


def validate(path):
    data = json.loads((ROOT / path.name).read_text(encoding="utf-8"))
    assert data["id"] == path.stem and 180 <= data["duration"] <= 300
    assert len(data["chapters"]) == 5 and data["questions"]
    assert all(0 <= q["answer"] < len(q["choices"]) for q in data["questions"])
    cues = data["cues"]
    assert cues[0]["at"] == 0 and cues[-1]["at"] < data["duration"]
    assert all(a["at"] < b["at"] for a, b in zip(cues, cues[1:]))
    assert set(c["chapter"] for c in cues) == set(range(5))
    assert (ROOT / (path.stem + ".mp3")).stat().st_size > 1000000


def ear_lines():
    source = Path("catalog/material.js").read_text()
    guided, briefs = source.split("const briefsMaterial")
    for i, row in enumerate(guided.split("\n@ear\n")[1].split("\n@")[0].splitlines(), 12):
        parts = row.split("|")[1].split("/")
        yield f"ear{i}", " ".join(parts)
        for j, part in enumerate(parts):
            yield f"ear{i}-{j}", part.rstrip(".")
    for i, row in enumerate(briefs.split("\n@ear\n")[1].split("`")[0].splitlines()):
        yield f"read{i}", row.split(" ", 1)[1].replace("*", "")


def record(text, path, tts, voice):
    import lameenc
    import numpy as np

    samples, _ = tts.synthesize(text=text, lang="en", voice_style=voice, speed=.88, total_steps=7)
    wave = np.asarray(samples, dtype=np.float32).flatten()
    peak = np.max(np.abs(wave))
    assert np.isfinite(peak) and peak > .001
    wave *= min(.92 / peak, .135 / np.sqrt(np.mean(wave**2)))
    enc = lameenc.Encoder()
    enc.set_channels(1)
    enc.set_in_sample_rate(RATE)
    enc.set_bit_rate(96)
    path.write_bytes(enc.encode((wave * 32767).astype("<i2").tobytes()) + enc.flush())


if __name__ == "__main__":
    render = "--validate" not in sys.argv
    if render:
        from supertonic import TTS
        tts = TTS(auto_download=True)
        voice = tts.get_voice_style(voice_name="M1")
    for path in sorted(Path("classroom").glob("*.json")):
        if render:
            compile_lesson(path, tts, voice)
        validate(path)

    lines = dict(ear_lines())
    assert len(lines) == 132
    for name, text in lines.items():
        target = ROOT / f"addon-{name}.mp3"
        if render:
            record(text, target, tts, voice)
        assert target.stat().st_size > 1000
