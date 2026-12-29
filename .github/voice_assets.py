"""Package the pinned Vosk runtime and Turkish language data on the Pages origin."""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
import shutil
import subprocess
import tarfile
import zipfile

output = Path("_site/voice-tr")
output.mkdir(exist_ok=True, parents=True)


def verified(url, digest):
    data = subprocess.check_output(["curl", "-fsSL", "--proto", "=https", "--retry", "4",
                                    "--connect-timeout", "20", "--max-time", "180", url])
    if sha256(data).hexdigest() != digest:
        raise ValueError(f"Unexpected file digest for {url}")
    return BytesIO(data)


bundle = verified("https://registry.npmjs.org/vosk-browser/-/vosk-browser-0.0.8.tgz",
                  "fd16fc7e64c935d7a79cf07c8f67d84232b6485376a59144af8a234979a9a4b4")
with tarfile.open(fileobj=bundle, mode="r:gz") as package:
    runtime = package.extractfile("package/dist/vosk.js").read()
    (output / "vosk.js").write_bytes(runtime)

model = verified("https://alphacephei.com/vosk/models/vosk-model-small-tr-0.3.zip",
                 "8c8d07cec1bce31add14967c16891c84152cdf76d391e33c08278119b9ea96e5")
# vosk-browser strips the first folder when loading the archive into IndexedDB.
with zipfile.ZipFile(model) as src, tarfile.open(output / "model.tar.gz", "w:gz",
        format=tarfile.GNU_FORMAT, compresslevel=4) as dest:
    for item in sorted(src.infolist(), key=lambda x: x.filename):
        name = Path(item.filename).relative_to("vosk-model-small-tr-0.3")
        if ".." in name.parts:
            raise ValueError("Invalid entry")
        info = tarfile.TarInfo(str(Path("model") / name))
        if item.is_dir():
            info.type, info.mode = tarfile.DIRTYPE, 0o755
            dest.addfile(info)
        else:
            info.size = item.file_size
            with src.open(item) as data:
                dest.addfile(info, data)

shutil.copyfile("/usr/share/common-licenses/Apache-2.0", output / "LICENSE.txt")
(output / "NOTICE.txt").write_text("""Turkish voice controls in TikLiona Dream mode

Vosk speech recognition and vosk-model-small-tr-0.3 by Alpha Cephei
https://alphacephei.com/vosk/models
https://github.com/alphacep/vosk-api
vosk-browser 0.0.8 by Ciaran O'Reilly
https://github.com/ccoreilly/vosk-browser
Apache License, Version 2.0 (see LICENSE.txt).
The model is repackaged as a tar.gz archive without changing the model files.

uuid 9.0.0
The MIT License (MIT)

Copyright (c) 2010-2020 Robert Kieffer and other contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
""", encoding="utf-8")
