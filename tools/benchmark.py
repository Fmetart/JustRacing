"""Collect animation-frame intervals over a real-time, keyboard-controlled race in Chrome."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,sys
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
 p=b.new_page(viewport={'width':1920,'height':1080});logs=[];p.on('pageerror',lambda e:logs.append(str(e)));p.on('console',lambda s:print(s.type,s.text[:400],flush=True) if s.type!='error' else logs.append(s.text[:600]));p.goto(Path('build/NightRun.html').resolve().as_uri()+'?test');p.wait_for_function('window.tick>120');p.wait_for_timeout(650)
 p.screenshot(path='build/NightRun.jpg',quality=96);p.add_script_tag(content=Path('test/pilot.js').read_text(encoding='utf8'));p.evaluate('window.beginTest()');p.keyboard.press('Enter');p.wait_for_function('window.report!==undefined',timeout=115000)
 result=p.evaluate('window.report');result.update(browser=b.version,resolution='1920 x 1080',errors=logs);print(result,flush=True);Path('build/benchmark.json').write_text(json.dumps(result,indent=2));p.wait_for_timeout(250);p.screenshot(path='test/finish.png');assert not logs
 p.keyboard.press('Escape');p.wait_for_timeout(260);assert p.evaluate("testGame.sim.mode==='roam'")
 p.keyboard.press('g');p.wait_for_timeout(420);p.screenshot(path='test/showroom.jpg',quality=95);p.locator('[data-action=model]').click();p.wait_for_timeout(405);p.screenshot(path='build/Nami-S.jpg',quality=95);p.keyboard.press('Enter');p.keyboard.press('t');p.wait_for_timeout(200);p.keyboard.press('t');p.wait_for_timeout(300);p.keyboard.press('c');p.keyboard.press('c');p.wait_for_timeout(400);p.screenshot(path='test/hood.jpg');p.keyboard.press('c');p.keyboard.press('c');p.keyboard.press('Tab');p.locator('[data-action=course1]').click();p.keyboard.press('Enter');p.wait_for_timeout(550);p.screenshot(path='test/start.jpg',quality=95);assert p.evaluate("testGame.sim.index===1&&testGame.sim.d.model===1");assert not logs;b.close()
