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


def check_mobile_navigation(page):
    # Let the document pager measure the new view before testing hit targets.
    def visible(selector, count):
        page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))")
        assert page.evaluate("""([selector, count]) => {
            const buttons = [...document.querySelectorAll(selector)];
            return buttons.length === count && buttons.every(b => {
                const r = b.getBoundingClientRect();
                return r.left >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight &&
                    b.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2))
            })
        }""", [selector, count]), selector

    page.evaluate("() => {launchHome(); toggleProgress()}")
    visible(".progressLevels button", 6)
    page.evaluate("() => Academy.pick('core')")
    page.locator('#academy .studyBar button[onclick="Academy.shelf()"]').click()
    visible("#academy .studyBar button", 4)
    visible("#academy .studyCards button", 7)
    page.evaluate("() => {settingsTab = 1; settingsHome()}")
    for i in range(4):
        page.locator(".shopTabs button").nth(i).click()
        visible(".wares button,.stockNav button", 4)
        initial = page.locator(".wares canvas").first.get_attribute("data-product")
        page.locator(".stockNav button").last.click()
        assert page.locator(".wares canvas").first.get_attribute("data-product") != initial
        visible(".wares button,.stockNav button", 4)

    page.evaluate("() => {launchHome(); document.querySelector('#guideBtn').click()}")
    page.wait_for_selector("#guide .dialogPages")
    page.mouse.move(160, 240)
    page.mouse.wheel(0, 100)
    page.wait_for_function("document.getElementById('guide').scrollTop > 0")
    page.locator('#guide .dialogPages [aria-label="Previous"]').click()
    page.wait_for_function("document.getElementById('guide').scrollTop === 0")
    page.locator('#guide .dialogPages [aria-label="Next"]').click()
    page.wait_for_function("document.getElementById('guide').scrollTop > 0")
    assert page.evaluate("window.scrollY === 0")
    page.evaluate("document.getElementById('guide').close()")


def check_lessons(browser, origin):
    page = browser.new_page(viewport={"width": 320, "height": 568})
    page.route("https://**/*", lambda route: route.abort())
    page.goto(origin + "/?winter=2027#ders=preview")
    page.wait_for_selector(".courseWindow")
    page.evaluate("""() => {
        state.learning = {completed: {'core0-0': true}, days: {'A1-0': true}, read: [], pending: []};
        save();
        Academy.list('kids',0,0)
    }""")
    first = page.locator(".rcTile").first.inner_text()
    page.locator(".courseNav [aria-label=Next]").click()
    assert page.locator(".rcTile").first.inner_text() != first
    page.locator(".courseNav [aria-label=Previous]").click()
    assert page.locator(".rcTile").first.inner_text() == first
    assert page.evaluate("""() => [...document.querySelectorAll('.rcTile')].every(b=>{
        const box=b.getBoundingClientRect(), img=b.querySelector('img');
        return box.right<=innerWidth+1 && box.bottom<=innerHeight && img.loading==='lazy'
    })""")
    page.evaluate("""() => {
        const r=Academy.texts('trip',0)[2];
        Academy.reading('trip',0,2);
        for(const label of ['Kendini dene →',r.key,'Bitir'])
            [...document.querySelectorAll('#academy button')].find(b=>b.textContent===label).click()
    }""")
    page.reload()
    page.wait_for_selector(".courseWindow")
    assert page.evaluate("""() => state.learning.completed['core0-0'] &&
        state.learning.completed['reading-trip-0-2'] && state.learning.days['A1-0']""")
    check_mobile_navigation(page)
    report = page.evaluate(Path(".github/check_lessons.js").read_text())
    assert report == dict(core=60, social=60, medical=12, software=36, kids=12, business=12,
                          ear=24, school=60, exam=20, words=120, short=276, stories=240), report
    print("New exercises completed", report, flush=True)
    page.close()


with ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory="_site")) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(channel="chrome", headless=True)
        for size in ((360, 800), (1366, 880)):
            check(chrome, f"http://127.0.0.1:{server.server_port}", *size)
        check_lessons(chrome, f"http://127.0.0.1:{server.server_port}")
        chrome.close()
    server.shutdown()
