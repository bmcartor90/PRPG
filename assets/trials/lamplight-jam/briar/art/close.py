# close-ups of single situations: set the state, hold buttons, step, crop round her
import http.server,threading,functools,sys,base64,io,json
from playwright.sync_api import sync_playwright
from PIL import Image
from shot import Q
SC=json.load(open(sys.argv[1]))
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8203),functools.partial(Q,directory='/home/claude/jam/briar')); threading.Thread(target=sv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':1200,'height':900},device_scale_factor=2); g.on('pageerror',lambda e:print('ERR',e))
    g.add_init_script('window.HOLD=1'); g.goto('http://127.0.0.1:8203/index.html'); g.wait_for_function('window.BR'); L=[]
    for name,setup,steps in SC:
        g.evaluate("BR.restart(false);for(const k in BR.held)BR.held[k]=false;Object.assign(BR.s,"+json.dumps(setup)+");")
        for keys,n in steps: g.evaluate("for(const k in BR.held)BR.held[k]=false;"+"".join((f"BR.held.{k}=true;" if k in 'l r u dn sw sh'.split() else f"BR.K.{k}=true;") for k in keys)+f"BR.run({n})")
        x,y,P=g.evaluate("BR.scr"); im=Image.open(io.BytesIO(base64.b64decode(g.evaluate("document.getElementById('c').toDataURL()").split(',')[1]))).convert('RGB'); r=int(P*1.9)
        c=Image.new('RGB',(2*r,2*r)); c.paste(im,(int(r-x),int(r-y))); L.append(c.resize((380,380),Image.LANCZOS)); print(name,g.evaluate("[BR.s.st,BR.pose.k,BR.pose.i,BR.s.x.toFixed(2),BR.s.y.toFixed(2)].join(' ')"),end=' | ')
    b.close()
n=5; C=Image.new('RGB',(380*n,380*((len(L)+n-1)//n))); [C.paste(c,(380*(i%n),380*(i//n))) for i,c in enumerate(L)]; C.save(sys.argv[2])
