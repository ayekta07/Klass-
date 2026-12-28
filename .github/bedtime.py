from render_voices import *
import sys
if sys.argv[1] != "dreams":
    main()
else:
    course = Path("lessons.js").read_text()
    clips = {}
    CAST["dream"] = ("bm_george", "en-gb", 0.84)
    for i, (_, _, story) in enumerate(json.loads(Path('dreams.json').read_text())):
        clips[f"dream-{i}"] = story
    for group in "core medical software school kids ear social business exam".split():
        rows = course.split(group + ": `", 1)[1].split("`", 1)[0].splitlines()
        for i, row in enumerate(rows[:2]):
            clips[f"pocket-{group}-{i}"] = row.split("|")[4].replace("/", " ")
    out = Path("narration/dreams")
    if "--validate" not in sys.argv:
        from kokoro_onnx import Kokoro
        out.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory() as folder:
            model = Kokoro(*(model_asset(folder, n) for n in FILES))
            for key, text in clips.items():
                render(model, text, "dream" if key.startswith("dream-") else "atlas", out / (key + ".mp3"))
                print(key, flush=True)
    for key in clips:
        if (out / (key+".mp3")).stat().st_size < 500:
            raise ValueError(key)
