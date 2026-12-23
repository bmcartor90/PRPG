import json,sys
from moves import *; import nina
from nina import *
from concurrent.futures import ProcessPoolExecutor
def one(a): k,i,p=a; im,o=draw(p); return k,i,im,o
STEEL=hx('1c2233 38435c 66738f 98a6bd c8d3e2 f2f8ff'); GOLD=hx('3c2409 744a14 b3801f e0b548 fbe596'); WOOD=hx('20120c 3c2216 5e3820 82522e a87244')
def sword():                    # grip at the origin, blade runs down (+y)
    F=Fig(); U=lambda P:[(x,y-200) for x,y in P]; m=lambda P:F.mask(U(P))
    F.put(m([(-5.5,9),(5.5,9),(5,92),(0,108),(-5,92)]),STEEL,4,line=2); F.stroke(U([(0,14),(0,88)]),1,(70,84,112)); F.stroke(U([(-3,14),(-3,90)]),1,(244,250,255))
    F.put(m(spl([(-17,3),(0,6),(17,3),(18,9),(0,12),(-18,9)])),GOLD,4); F.put(m([(-3.5,-13),(3.5,-13),(3.5,5),(-3.5,5)]),WOOD,3); F.put(F.tmask([(0,-216)],[5]),GOLD,4)
    return F
def shield(rx=30):
    F=Fig(); t=np.linspace(0,2*math.pi,60,endpoint=False); e=lambda a:[(rx/36*a*math.cos(k),a*math.sin(k)) for k in t]
    F.put(F.mask(e(38)),STEEL,6); F.put(F.mask(e(31)),WOOD,14,4*np.abs(np.sin(X/8.5)),.9,.05); F.put(F.mask(e(12)),GOLD,10); 
    for k in range(8): F.put(F.tmask([(rx/36*34.5*math.cos(k*math.pi/4),34.5*math.sin(k*math.pi/4))],[2.2]),GOLD,2,line=0)
    return F
def ring():
    F=Fig(); t=np.linspace(0,2*math.pi,40,endpoint=False); q=[(19*math.cos(k),19*math.sin(k)) for k in t]; M=F.tmask(q,[5.5]*40); F.put(M,GOLD,5); F.put(F.mask([(-6,-40),(6,-40),(7,-22),(0,-16),(-7,-22)]),STEEL,4); return F
def img(F): return Image.fromarray(np.dstack([np.clip(F.rgb,0,255),F.a*255.]).astype(np.uint8),'RGBA')
if __name__=='__main__':
    R=list(ProcessPoolExecutor(2).map(one,[(k,i,p) for k in MOVES for i,p in enumerate(MOVES[k])],chunksize=4))
    x=y=rh=0; AW=3000; pos=[]; A={}
    for k,i,im,o in R:
        b=im.getbbox(); w,h=b[2]-b[0]+2,b[3]-b[1]+2
        if x+w>AW: x=0; y+=rh; rh=0
        pos.append((im.crop(b),x,y)); r1=lambda q:[round(q[0]+OX-b[0],1),round(q[1]+OY-b[1],1)]
        A.setdefault(k,[]).append(dict(x=x,y=y,w=w-2,h=h-2,anchorX=OX-b[0],anchorY=OY-b[1],backFist=r1(o['back']),frontFist=r1(o['front']))); x+=w; rh=max(rh,h)
    S=Image.new('RGBA',(AW,y+rh)); [S.paste(i,(a,c)) for i,a,c in pos]; S.save('nina_atlas.png')
    st=A['idle'][0]['anchorY']; json.dump(dict(image='nina_atlas.png',standingHeightPx=st,heightInTiles=1.7,animations=A),open('nina_atlas.json','w'))
    I=Image.new('RGBA',(260,160)); a=img(sword()); I.paste(a.crop((OX-24,OY-226,OX+24,OY-86)),(0,0)); a=img(shield()); I.paste(a.crop((OX-45,OY-45,OX+45,OY+45)),(60,0)); a=img(ring()); I.paste(a.crop((OX-30,OY-44,OX+30,OY+30)),(160,0)); I.save('nina_items.png')
    T=st/1.7; print(S.size,len(R),'stand',st); [print(k,len(v),'tall %.2f tiles'%(max(f['h'] for f in v)/T)) for k,v in A.items()]
