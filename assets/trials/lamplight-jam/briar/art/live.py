import http.server,threading,functools
from playwright.sync_api import sync_playwright
from shot import Q
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8203),functools.partial(Q,directory='/home/claude/jam/briar')); threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':1200,'height':760}); g.on('pageerror',lambda e:print('ERR',e)); g.goto('http://127.0.0.1:8203/index.html'); g.wait_for_function('window.BR')
    print('fps',g.evaluate("new Promise(r=>{let n=0,t=performance.now();(function f(){n++;const d=performance.now()-t;d>3000?r(n/d*1000):requestAnimationFrame(f)})()})"))
    print('draw ms',g.evaluate("(()=>{const t=performance.now();for(let i=0;i<60;i++)BR.draw(BR.s,1/60,'play');document.getElementById('c').getContext('2d').getImageData(0,0,1,1);return (performance.now()-t)/60})()"))
    P=lambda:g.evaluate("[BR.s.x.toFixed(2),BR.s.y.toFixed(2),BR.s.st,BR.s.sword,BR.s.shield,BR.s.swap,BR.s.time.toFixed(2)]")
    g.keyboard.press('Enter'); print('start',P()); g.keyboard.down('ArrowRight'); g.wait_for_timeout(500); print('right',P()); g.keyboard.down('Space'); g.wait_for_timeout(150); print('jump',P()); g.keyboard.up('Space'); g.keyboard.up('ArrowRight'); g.keyboard.press('u'); g.keyboard.press('i'); g.keyboard.press('o'); g.wait_for_timeout(700); print('hands',P(),g.inner_text('.hands').replace('\n',' '))
    g.click('#hf'); g.wait_for_timeout(300); print('tap front hand',P()); x=g.locator('[data-k=r]').bounding_box(); g.mouse.move(x['x']+9,x['y']+9); g.mouse.down(); g.wait_for_timeout(300); g.mouse.up(); g.wait_for_timeout(400); a=P(); g.wait_for_timeout(200); print('touch right',a,P()); g.keyboard.press('r'); print('restart',P()); b.close()
