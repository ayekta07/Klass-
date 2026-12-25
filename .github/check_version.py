"""Check the version in the app against the version before this release."""
import re
import subprocess
import sys
from pathlib import Path


def version(html):
    tags = re.findall(r'<meta name="app-version" content="([^"]*)">', html)
    if len(tags) != 1 or not re.fullmatch(r'(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*)){2}', tags[0]):
        sys.exit("index.html içinde tek bir geçerli app-version gerekli (ör. 1.0.1).")
    return tuple(map(int, tags[0].split(".")))


current = version(Path("index.html").read_text(encoding="utf-8"))
base = sys.argv[1]
if not re.fullmatch("[0-9a-f]{40}", base):
    sys.exit("Geçersiz temel Git sürümü.")
previous = subprocess.check_output(["git", "show", base + ":index.html"], encoding="utf-8")
# The first release adds the version tag to the previously unversioned site.
old = version(previous) if 'name="app-version"' in previous else (0, 0, 0)
changed = subprocess.check_output(["git", "diff", "--name-only", base, "HEAD"], encoding="utf-8")
site_changed = any(not (path.endswith(".md") or path.startswith(".github/"))
                   or path == ".github/check-version.html" for path in changed.splitlines())
if current < old or (site_changed and current == old):
    sys.exit("Yayına girecek değişiklik için index.html içindeki app-version değerini artırın.")
print("TikLiona", ".".join(map(str, current)))
