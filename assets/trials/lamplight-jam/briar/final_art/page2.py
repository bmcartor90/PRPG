import sys; sys.argv=['x','0']+sys.argv[1:]
import http.server,threading,functools,io
from playwright.sync_api import sync_playwright
from PIL import Image
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
sv=http.server.ThreadingHTTPServer(('127.0.0.1',8203),functools.partial(Q,directory='/home/claude/jam/final')); threading.Thread(target=sv.serve_forever,daemon=True).start()
CASES=[(x0,t) for x0,t in ((148,.2),(148,.55),(148,1.25),(148,1.9),(340,.5),(478,.4),(478,1.9),(478,3.6))]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':1200,'height':700}); g.on('pageerror',lambda e:print('ERR',e)); g.goto('http://127.0.0.1:8203/index.html?hold'); g.wait_for_function('window.READY',timeout=90000); g.add_script_tag(path='/home/claude/jam/briar/final_art/fight_bot.js'); I=[]
    for x0,t in CASES:
        print(g.evaluate("""([x0,t])=>{LL.start(false);const s=LL.s,L=G.LEVEL,I=G.input();let n=0,m=-1;while(n<6000){G.bots.fighter(s,I,L,{v:1,h:1,b:1,hd:2.2,gx:2});LL.P.right=I.x>0;LL.P.left=I.x<0;LL.P.down=I.y>0;LL.P.up=I.y<0;LL.P.jump=I.jump;LL.P.sword=I.sword;LL.P.shield=I.shield;LL.tick();n++;if(m<0&&s.x>x0)m=n;if(m>0&&n%2==0)VIEW.draw(s,1/30);if(m>0&&n-m>=t*60)break}VIEW.draw(s,1/60);return [n,s.x.toFixed(1),s.st,s.fk.slice(0,7).join('')].join(' ')}""",[x0,t]),end=' | ')
        I.append(Image.open(io.BytesIO(g.screenshot())).convert('RGB').resize((900,525)))
    b.close()
C=Image.new('RGB',(1800,525*((len(I)+1)//2))); [C.paste(x,(900*(i%2),525*(i//2))) for i,x in enumerate(I)]; C.save('page.png')
