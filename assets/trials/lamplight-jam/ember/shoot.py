# usage: shoot.py out.png WxH t1,t2,... [play]   steps the page itself, no waiting
import http.server,threading,functools,io,sys,base64
from playwright.sync_api import sync_playwright
from PIL import Image
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
class S(http.server.ThreadingHTTPServer): allow_reuse_address=True
sv=S(('127.0.0.1',8201),functools.partial(Q,directory='/home/claude/jam/ember')); threading.Thread(target=sv.serve_forever,daemon=True).start()
out,wh,ts=sys.argv[1:4]; w,h=map(int,wh.split('x')); ts=[float(x) for x in ts.split(',')]; full=0; cols=1 if len(ts)==1 and 'cases' not in sys.argv else (2 if w>700 else 5)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--disable-background-networking','--disable-sync','--no-first-run']); g=b.new_page(viewport={'width':w,'height':h}); g.on('pageerror',lambda e:print('ERR',e)); g.on('console',lambda m:print(m.text) if m.type=='error' else 0)
    g.add_init_script('window.HOLD=1;'+('window.ZOOM=2.4;window.BARE=1;' if 'zoom' in sys.argv else '')); g.goto('http://127.0.0.1:8201/index.html'); g.wait_for_function('window.E_')
    if 'zoom' in sys.argv: g.add_style_tag(content='#title,#row,#pad,#tip,#end{display:none!important}')
    n=0; I=[]
    if 'cases' in sys.argv:
        for c in open('/home/claude/jam/ember/cases.txt').read().strip().split('\n'):
            e=g.evaluate("c=>{E_.start(true);E_.me.info.err=0;const s=E_.s,K=E_.K;for(const k in K)K[k]=0;new Function('s','K',c.split('|')[0])(s,K);for(let i=0;i<+c.split('|')[1];i++){E_.tick();E_.draw(1/60)};return [E_.s.st,+E_.me.info.err.toFixed(3)]}",c); print(c[:50],e); I.append(Image.open(io.BytesIO(g.screenshot(type='jpeg',quality=92))))
        ts=[]
    for t in ts:
        k=round(t*60); g.evaluate("k=>{for(let i=0;i<k;i++){E_.tick();E_.draw(1/60)}}",k-n); n=k; I.append(Image.open(io.BytesIO(g.screenshot(type='jpeg',quality=92))))
    print('scrollW',g.evaluate('document.documentElement.scrollWidth'),'grip err tiles',g.evaluate('[E_.me.info.err,E_.me.info.at]')); b.close()
W,H=I[0].size; k=1 if len(I)==1 else min(1,1000/W if w>700 else 1); W2,H2=int(W*k),int(H*k); C=Image.new('RGB',(W2*cols,H2*((len(I)+cols-1)//cols))); [C.paste(x.resize((W2,H2)),(W2*(i%cols),H2*(i//cols))) for i,x in enumerate(I)]; C.save(out)
