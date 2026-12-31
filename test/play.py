"""Plays four whole games through the page. python3 test/play.py [width]
Needs playwright and Chrome. Prints how each game ended, then a list of what went wrong, which should be empty."""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
THREE = os.path.join(ROOT, "node_modules/three/build/three.module.min.js")
width = int(sys.argv[1]) if len(sys.argv) > 1 else 390


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    page = browser.new_context(viewport={"width": width, "height": 780}, device_scale_factor=2).new_page()
    page.set_default_timeout(600000)
    page.on("pageerror", lambda e: print("ERROR", e))
    if os.path.exists(THREE):  # npm i three@0.170.0, to run it offline
        page.route("**/three.module.min.js", lambda r: r.fulfill(path=THREE, content_type="text/javascript"))
    page.goto(f"http://127.0.0.1:{server.server_port}/index.html")
    page.wait_for_function("window.MAP", timeout=90000)
    page.evaluate("MAP.run(0); document.querySelector('[data-menu=new]')?.click()")
    if len(sys.argv) > 2:
        page.screenshot(path=sys.argv[2])
    page.add_script_tag(path=os.path.join(ROOT, "test/play.js"))
    print(page.evaluate("GAMES()"))
    browser.close()
