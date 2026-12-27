"""Exercise the actual published lesson files in Chrome, without a Google login."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


def check(browser, origin, width, height):
    lesson = json.loads(Path("narration/classroom/core0.json").read_text())
    page = browser.new_page(viewport={"width": width, "height": height})
    page.set_default_timeout(12000)
    page.route("https://**/*", lambda route: route.abort())
    page.on("pageerror", lambda error: print("JS:", error))
    page.goto(origin + "/#ders=zaman-0")
    dialog = page.locator("#timeClass")
    bar = dialog.locator("input")
    play = dialog.locator(".tcPlay")
    play.click()
    page.wait_for_function("document.querySelector('#timeClass input').valueAsNumber > 0.45")
    play.click()
    assert page.evaluate("document.querySelector('#timeClass audio').paused")
    assert abs(page.evaluate("document.querySelector('#timeClass audio').duration") - lesson["duration"]) < .2
    assert dialog.evaluate("el => el.scrollWidth <= el.clientWidth + 1")
    start = float(bar.input_value())
    dialog.locator('[aria-label="10 saniye ileri"]').click()
    assert abs(float(bar.input_value()) - start - 10) < .3
    dialog.locator('[aria-label="10 saniye geri"]').click()
    assert abs(float(bar.input_value()) - start) < .3
    dialog.locator("select").first.select_option("0.75")
    assert page.evaluate("document.querySelector('#timeClass audio').playbackRate") == .75
    dialog.locator("select").last.select_option("en")
    assert not dialog.locator(".tcCaption [lang=tr]").is_visible()
    dialog.locator(".tcChapters button").nth(3).click()
    expected = next(c for c in lesson["cues"] if c["chapter"] == 3)
    assert abs(float(bar.input_value()) - expected["at"]) < .2
    assert dialog.locator(".tcCaption [lang=en]").inner_text() == expected["en"]
    dialog.locator(".tcTop button").click()
    page.wait_for_selector("#timeClass", state="detached")
    page.goto(origin + "/#ders=zaman-0")
    play.wait_for()
    page.wait_for_function("document.querySelector('#timeClass audio').readyState >= 2")
    print("Restoring", expected["at"], bar.input_value(), page.evaluate("document.querySelector('#timeClass audio').currentTime"), flush=True)
    page.wait_for_function("t => Math.abs(document.querySelector('#timeClass audio').currentTime - t) < .25", arg=expected["at"])
    assert dialog.locator("select").first.input_value() == "0.75"
    assert dialog.locator("select").last.input_value() == "en"
    dialog.locator(".tcFoot button").click()
    for i, q in enumerate(lesson["questions"]):
        dialog.locator(".tcTest div button").nth(q["answer"]).click()
        if i + 1 < len(lesson["questions"]):
            dialog.locator(".tcTest > button").click()
    saved = page.evaluate("JSON.parse(localStorage.getItem('luma.v1')).classes.core0")
    assert saved["score"] == len(lesson["questions"])
    print(width, height, "play/pause, seeking, subtitles, speed, resume, test OK", saved)
    page.close()


with ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory="_site")) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(channel="chrome", headless=True)
        for size in ((360, 800), (1366, 880)):
            check(chrome, f"http://127.0.0.1:{server.server_port}", *size)
        chrome.close()
    server.shutdown()
