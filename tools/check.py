from pathlib import Path
from playwright.sync_api import sync_playwright
import time,sys,json
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding']);p=b.new_page(viewport={'width':1536,'height':864});p.on('console',lambda s:print(s.type,s.text[:1500],flush=True));p.on('pageerror',lambda s:print('ERROR',s,flush=True));p.goto(Path('build/NightRun.html').resolve().as_uri()+'?test');p.wait_for_function('window.tick>25');p.wait_for_timeout(700)
 snap=lambda name:p.screenshot(path='test/'+name+'.png');key=p.keyboard.press;wait=p.wait_for_timeout
 def status():print(p.evaluate('''()=>{let {sim}=testGame,{x,z,v,yaw,lateral,angle,drift,crash,gear}=sim.d;return {x,z,v,yaw,lateral,angle,drift,crash,gear,mode:sim.mode,time:sim.time,gate:sim.gate,fps:raceStats.fps,traffic:sim.traffic.filter(t=>Math.hypot(t.x-x,t.z-z)<7)}}'''),flush=True)
 key('g');wait(300);snap('garage');p.locator('[data-action=model]').click();wait(250);snap('nami');p.locator('[data-action=model]').click();key('Escape');key('Tab');wait(300);snap('map');key('Escape');key('Enter');wait(1200);status();snap('count');p.keyboard.down('w');wait(5550);status();snap('race');wait(2200);status();snap('fast');p.keyboard.down('d');p.keyboard.down('Space');wait(820);status();snap('drift');p.keyboard.up('d');p.keyboard.up('Space');p.keyboard.up('w');key('Escape');wait(250);snap('pause');b.close()
