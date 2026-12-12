#!/usr/bin/env python3
"""Render the 4 entry screenshots from the real game via Playwright Chromium.
Local file:// page, no proxy needed. Viewport 1280x720 (gate: long side
<= 1280, short side >= 480, each file <= 256 KiB)."""
import json
import os

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__))
shots = json.load(open(os.path.join(ROOT, "shots.json")))

# ES modules need http:// (file:// module CORS is blocked); serve game/ locally.
import functools
import http.server
import threading

handler = functools.partial(http.server.SimpleHTTPRequestHandler,
                            directory=os.path.join(ROOT, "game"))
server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
PORT = server.server_address[1]

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    for shot in shots:
        url = f"http://127.0.0.1:{PORT}/index.html" + shot["query"]
        page.goto(url, wait_until="load")
        page.wait_for_timeout(900)
        out = os.path.join(ROOT, "screenshots", shot["name"])
        page.screenshot(path=out, type="jpeg", quality=82)
        print(shot["name"], os.path.getsize(out))
    browser.close()
print("SHOTS_OK")
