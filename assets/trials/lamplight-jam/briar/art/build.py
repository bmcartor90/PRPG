"""Draws everything and packs hero.png + foes.png + art.js (frame table). About two minutes."""
import sys, os, math, json, numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
import extra, foes
from nina import *
import nina
K=.6
STEEL=nina.hx('1c2f3a 3d5c68 7295a0 aac9cc dcefe6 ffffff'); GOLD=foes.AU; WOOD=nina.hx('0c222b 153c46 20565d 2f7476 4f9a90')
def one(a):                       # draw on a canvas cut to the pose (4x faster), keep each frame on disk so a stopped build resumes
    k,i,p=a; f=f'cache/{k}_{i}'
    if os.path.exists(f+'.json'): j=json.load(open(f+'.json')); return k,i,Image.open(f+'.png').convert('RGBA'),j['o'],j['x'],j['y']
    h=p['hip']; ln=math.radians(p.get('lean',0)); pts=[h,add(h,rot((3,-140),ln)),p['fn'][:2],p['ff'][:2],p['hn'],p['hf']]
    x0,x1=min(q[0] for q in pts)-75,max(q[0] for q in pts)+75; y0,y1=min(q[1] for q in pts)-75,max(q[1] for q in pts)+60; x0=min(x0,h[0]-150); x1=max(x1,h[0]+90); y1=max(y1,h[1]+140); y0=min(y0,h[1]-150)
    nina.OX,nina.OY=int(-x0),int(-y0); nina.W,nina.H=int(x1-x0),int(y1-y0); g=np.mgrid[0:nina.H,0:nina.W].astype(float); nina.X=g[1]-nina.OX; nina.Y=g[0]-nina.OY
    im,o=draw(p); im.save(f+'.png'); json.dump(dict(o=o,x=nina.OX,y=nina.OY),open(f+'.json','w')); return k,i,im,o,nina.OX,nina.OY
def crop(im,ox,oy,scale=K):
    b=im.getbbox(); b=(b[0]-2,b[1]-2,b[2]+3,b[3]+3); im=im.crop(b); w,h=max(1,round(im.width*scale)),max(1,round(im.height*scale)); return im.resize((w,h),Image.LANCZOS),(ox-b[0])*scale,(oy-b[1])*scale,b
def pack(L,AW,name):
    x=y=rh=0; pos=[]; out={}
    for k,im,meta in L:
        if x+im.width+2>AW: x=0; y+=rh; rh=0
        pos.append((im,x,y)); out.setdefault(k,[]).append([x,y,im.width,im.height]+[round(float(v),1) for v in meta]); x+=im.width+2; rh=max(rh,im.height+2)
    S=Image.new('RGBA',(AW,y+rh)); [S.paste(i,(a,b)) for i,a,b in pos]
    S.quantize(255,method=Image.Quantize.FASTOCTREE,dither=0).save(name) if 'hero' in name else S.save(name); print(name,S.size); return out
def sword():
    F=Fig(); U=lambda P:[(x,y-200) for x,y in P]; m=lambda P:F.mask(U(P))
    F.put(m([(-6,9),(7,9),(9,70),(4,118),(-1,132),(-6,100)]),STEEL,5,line=3); F.stroke(U([(2,14),(3,96)]),2,(90,130,140)); F.stroke(U([(-4,14),(-4,98)]),2,(255,255,250))
    F.put(m(spl([(-17,3),(0,6),(17,3),(18,10),(0,13),(-18,10)])),GOLD,5); F.put(m([(-4,-14),(4,-14),(4,5),(-4,5)]),WOOD,3); F.put(F.tmask([(0,-217)],[6]),GOLD,5); return F
def shield(rx):
    F=Fig(); t=np.linspace(0,2*math.pi,60,endpoint=False); e=lambda a:[(rx/42*a*math.cos(k),a*math.sin(k)) for k in t]
    F.put(F.mask(e(46)),GOLD,7,line=3); F.put(F.mask(e(37)),WOOD,16,4*np.abs(np.sin(X/8.5)),.9,.1); F.put(F.mask(e(15)),GOLD,12,bias=.05)
    for k in range(6): F.stroke([(rx/42*17*math.cos(k*math.pi/3),17*math.sin(k*math.pi/3)),(rx/42*35*math.cos(k*math.pi/3),35*math.sin(k*math.pi/3))],3,tuple(GOLD[2]))
    return F
if __name__=='__main__':
    os.makedirs('cache',exist_ok=True); J=[(k,i,p) for k in extra.M for i,p in enumerate(extra.M[k])]
    if len(sys.argv)>1: [one(j) for j in J[int(sys.argv[1])::2]]; sys.exit()
    R=[one(j) for j in J]; nina.W,nina.H,nina.OX,nina.OY=720,740,350,690; g=np.mgrid[0:740,0:720].astype(float); nina.X=g[1]-350; nina.Y=g[0]-690
    L=[]
    for k,i,im,o,ox,oy in R:
        c,ax,ay,b=crop(im,ox,oy); f=lambda q:[q[0]*K,q[1]*K]; L.append((k,c,[ax,ay]+f(o['back'])+f(o['front'])+[extra.M[k][i]['hip'][0]*K,extra.M[k][i]['hip'][1]*K,extra.M[k][i].get('lean',0)]))
    hero=pack(L,2860,'../hero.png')
    L=[]
    for k,fs in foes.frames().items():
        for F in fs:
            oy={'pod':OY-200,'heart':OY-330}.get(k,OY); c,ax,ay,b=crop(foes.img(F),OX,oy); L.append((k,c,[ax,ay]))
    for n,F in(('sword',sword()),('shield',shield(34))): c,ax,ay,b=crop(foes.img(F),OX,OY-200 if n=='sword' else OY,K if n=='sword' else .92); L.append((n,c,[ax,ay]))
    import vine
    vine.BARK=vine.hx('051a20 08272d 0e383c 164d4d 22655e 357e70 559a82 85b896 bfd8b0 f0f0cc'); vine.FLE=vine.hx('2a0408 4a080a 7a0f0e a81d12 d23a1a f26a3a ffb080')
    red=vine.hx('5a0a08 8c120c c02412 e84420 fa6e3c ff9c68 ffd4b0 fff4e6'); au=vine.hx('7a3d06 b06408 dc9014 f8b832 ffd458 ffe88c fff6c8 ffffff'); green=vine.BARK
    for n,cr in(('r',red),('g',au)):
        vine.CRY=cr
        for i in([0,2,3,5,6] if n=='r' else [1,3]): L.append(('head_'+n,vine.head(i/6),[34,100]))
        if n=='r':
            L.append(('vroot',vine.root(),[140,20])); L.append(('vthorn',vine.thorns(),[36,18]))
    L.append(('vbody',vine.body(),[24,0])); vine.BARK=vine.hx('3a2204 5c3806 86540a b07812 d69c20 f0bc3a fcd566 ffe694 fff4c4 ffffff'); L.append(('vbody',vine.body(),[24,0]))
    fo=pack(L,2048,'../foes.png'); open('../art.js','w').write('const ART='+json.dumps(dict(T=round(321/1.7*K,3),hero=hero,foe=fo),separators=(',',':'))+';\n')
