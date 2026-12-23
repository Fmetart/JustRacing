from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,time
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding']);p=b.new_page(viewport={'width':1536,'height':864});p.on('console',lambda s:print(s.type,s.text[:1300],flush=True));p.on('pageerror',lambda s:print('ERROR',s,flush=True));p.goto(Path('build/NightRun.html').resolve().as_uri()+('?' + sys.argv[1] if len(sys.argv)>1 else ''));p.wait_for_timeout(3900);print('ticks',p.evaluate('window.tick'));p.screenshot(path='test/view.png');p.wait_for_timeout(1250);print('ticks',p.evaluate('window.tick'));b.close()
