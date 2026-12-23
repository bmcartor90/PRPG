"""Draws every frame of Oda and packs hero.png + hero.js. Run: python3 pack.py"""
import json,math
from moves import *
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
import sys; REDO=sys.argv[1:]          # with a cached frame set, only these moves are drawn again
ZM=.6                              # atlas scale: 1 tile = 189*ZM px
def one(a): k,i,p=a; im,o=draw(p); return k,i,im,o
if __name__=='__main__':
    import os,pickle
    R=pickle.load(open('/tmp/v_frames.pkl','rb')) if os.path.exists('/tmp/v_frames.pkl') else list(ProcessPoolExecutor(1).map(one,[(k,i,p) for k in MOVES for i,p in enumerate(MOVES[k])],chunksize=4))
    R=[(k,i)+draw(MOVES[k][i]) if k in REDO else (k,i,im,o) for k,i,im,o in R]
    pickle.dump(R,open('/tmp/v_frames.pkl','wb')); x=y=rh=0; AW=2048; pos=[]; A={}
    for k,i,im,o in R:
        pm=im.convert('RGBa').resize((int(im.width*ZM),int(im.height*ZM)),Image.LANCZOS).convert('RGBA'); b=pm.getbbox(); w,h=b[2]-b[0]+2,b[3]-b[1]+2
        if x+w>AW: x=0; y+=rh; rh=0
        pos.append((pm.crop(b),x,y)); q=lambda p:[round((p[0]+OX)*ZM-OX*ZM,1),round((p[1]+OY)*ZM-OY*ZM,1)]
        A.setdefault(k,[]).append([x,y,w-2,h-2,round(OX*ZM-b[0],1),round(OY*ZM-b[1],1)]+q(o['belt'])+q(o['nape'])); x+=w; rh=max(rh,h)
    S=Image.new('RGBA',(AW,y+rh)); [S.paste(i,(a,c)) for i,a,c in pos]; S.save('../hero.png')
    open('../hero.js','w').write('const HERO='+json.dumps(dict(ppt=321/1.7*ZM,frames=A),separators=(',',':'))+';\n')
    print(S.size,len(R))
