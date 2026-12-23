import http.server,threading,functools,json,sys,io
from playwright.sync_api import sync_playwright
from PIL import Image
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8203),functools.partial(Q,directory='/home/claude/jam/final')); threading.Thread(target=sv.serve_forever,daemon=True).start()
secs=[float(x) for x in sys.argv[1].split(',')]; setup=sys.argv[2] if len(sys.argv)>2 else ''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':1200,'height':700}); g.on('pageerror',lambda e:print('ERR',e)); g.on('console',lambda m:print('LOG',m.text) if m.type=='error' else 0); g.goto('http://127.0.0.1:8203/index.html'+(sys.argv[3] if len(sys.argv)>3 else '')); g.wait_for_timeout(9000)
    print(g.evaluate("Object.keys(window).filter(k=>!/^(on|webkit)/.test(k)).slice(-25).join()")); I=[]
    for t in secs:
        if setup: g.evaluate(setup.replace('$',str(t)))
        else: g.wait_for_timeout(int(t*1000))
        I.append(Image.open(io.BytesIO(g.screenshot())).convert('RGB').resize((800,467)))
    b.close()
C=Image.new('RGB',(1600,467*((len(I)+1)//2))); [C.paste(x,(800*(i%2),467*(i//2))) for i,x in enumerate(I)]; C.save('/home/claude/jam/briar/final_art/page.png')
