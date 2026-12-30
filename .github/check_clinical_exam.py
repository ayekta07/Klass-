"""Regression checks for the case-specific adapted YÖKDİL keys."""
import json
import re
from pathlib import Path

html = Path("index.html").read_text(encoding="utf-8")
first = re.search(r",clinicalExam=(\[\s*\[.*?\]\s*\]);", html, re.S)
extra = re.search(r"clinicalExam\.push\(\.\.\.(\[\s*\[.*?\]\s*\])\);", html, re.S)
assert first and extra, "Clinical question arrays missing"
questions = json.loads(first[1]) + json.loads(extra[1])
expected = [
    "exposure", "progressively", "signify", "mitigated", "sufficiently",
    "reputation", "prevalence", "predisposition", "thoroughly",
    "come up with", "exposure", "adhere to", "induced", "alleviated",
    "thoroughly", "come up with", "progressively", "exposure",
    "sufficiently", "prevalence", "adhere to", "exposure", "predisposition",
    "indicate", "alleviated", "predisposition", "thoroughly", "indicate",
    "prevalence", "adhere to", "progressively", "come up with", "indicate",
    "sufficiently", "exposure", "exposure",
]
assert len(questions) == len(expected) == 36
for i, (source, stem, choices, why, key) in enumerate(questions):
    assert isinstance(source, int) and source >= 0, i
    assert stem.count("----") == 1 and why, i
    assert len(choices) == len(set(choices)) == 5, i
    assert type(key) is int and 0 <= key < len(choices), i
    for option, choice in enumerate(choices):
        assert (option == key) == (choice == expected[i]), (i, option, choice)
    assert "----" not in stem.replace("----", choices[key]), i

# Both the case renderer and English explanation must use the adaptation key.
assert "[s,stem,options,why,right]=clinicalExam[i]" in html
assert "q[1].replace('----',q[2][q[4]])" in html
assert "right=exams[s][2][0][1]" not in html
print("36 clinical questions, 180 option checks passed")
