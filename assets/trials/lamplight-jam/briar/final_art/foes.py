"""The hedge's own creatures, painted with the same brush as the hero. Red is theirs, gold is yours."""
from nina import *
import nina, sys, json
RED=hx('2a0a0a 5a1510 8f2215 d23a1b f0592f ff8a5a ffc8a0'); AU=hx('7a3a08 b5650f e2951e ffc53c ffdc78 ffe9a8 fffbea')
BARK=hx('081a1a 11302d 1c4a42 2f6a5a 4d8c74 7fb394 c0dcae'); BONE=hx('5a4a3c 8c7860 bfae8c e0d4b4 f6efd8')
def spike(F,x,y,deg,L,w,ramp,line=2):
    a=math.radians(deg); t=(math.sin(a),-math.cos(a)); n=(-t[1],t[0]); F.put(F.mask([(x+n[0]*w,y+n[1]*w),(x+t[0]*L*.5+n[0]*w*.62,y+t[1]*L*.5+n[1]*w*.62),(x+t[0]*L,y+t[1]*L),(x+t[0]*L*.5-n[0]*w*.62,y+t[1]*L*.5-n[1]*w*.62),(x-n[0]*w,y-n[1]*w)]),ramp,max(4,w*.9),line=line,shadow=.35)
def ell(x,y,rx,ry,a=0,n=40): return [add((x,y),rot((rx*math.cos(k*tau/n),ry*math.sin(k*tau/n)),math.radians(a))) for k in range(n)]
tau=2*math.pi
def hog(ph=0,duck=0,stretch=0,flip=False,wig=0):
    F=Fig(); by=-78+duck*.4
    def lg(x,p,far):
        s=math.sin(p*tau); c=math.cos(p*tau); fx=x+30*s*(1+stretch*.6); fy=-8-max(0,c)*20
        q,r,_,_=tube([(x,by+18),(lerp(x,fx,.5)+6,by*.5+4),(fx,fy)],[24,18,13]); F.put(F.tmask(q,r),BARK,14,bias=-.18 if far else -.04); F.put(F.mask(spl([(fx-14,fy-6),(fx-14,fy+8),(fx+20,fy+8),(fx+16,fy-6)])),BONE,8,bias=-.2 if far else 0)
    if flip:
        for x,p in((-82,.1),(66,.6)): lg_(F,x,p+wig,1)
        F.put(F.mask(spl([(-140,-60),(-128,-20),(-60,-4),(50,-4),(122,-22),(142,-62),(100,-104),(0,-112),(-100,-100)])),BARK,40,14*noise(X/16,Y/11),1)
        for i,x in enumerate((-96,-46,8,60,104)): spike(F,x,-12,180+(i-2)*9,26,11,RED)
        F.put(F.mask(ell(-6,-92,104,34)),AU,30,5*np.abs(np.sin(X/15)),1,.12)
        for x in(-66,-30,6,42): F.stroke([(x,-118),(x+7,-92),(x,-66)],2,(150,84,12))
        for x,p in((-54,.35),(94,.85)): lg_(F,x,p+wig,0)
        face(F,124,-52,150,True); return F
    for x,p in((-70,ph+.25),(72,ph+.75)): lg(x,p,1)
    # rump puff: the soft end
    F.put(F.mask(spl([(-150,by+4),(-176,by-22),(-160,by-50),(-128,by-52),(-108,by-20),(-122,by+10)])),AU,20,4*noise(X/7,Y/7),1.3,.05)
    for i,(x,y,a) in enumerate([(-112,by-62,-52),(-70,by-88,-34),(-22,by-104,-16),(30,by-108,2),(76,by-94,18)]): spike(F,x,y+16,a-stretch*18,58-abs(i-2)*3,17,RED)
    F.put(F.mask(spl([(-142,by+4),(-140,by-40),(-96,by-82),(-20,by-104),(60,by-98),(112,by-62),(122,by-8),(92,by+30),(0,by+40),(-96,by+34)])),BARK,46,16*noise(X/20,Y/12)+6*noise(X/8,Y/30),1.0)
    for k in((-100,by-62),(-52,by-78),(-2,by-84),(46,by-80)):
        F.stroke([(k[0]-10,k[1]+2),(k[0]+14,k[1]+30),(k[0]+10,k[1]+74)],3,tuple(BARK[5]))
    for x,p in((-88,ph),(56,ph+.5)): lg(x,p,0)
    face(F,112+stretch*8,by-22+duck,-duck*.5,False); return F
def lg_(F,x,p,far):
    a=14*math.sin(p*tau); q,r,_,_=tube([(x,-96),(x+a*.5,-134),(x+a,-160)],[20,17,12]); F.put(F.tmask(q,r),BARK,14,bias=-.18 if far else -.02); F.put(F.mask(spl([(x+a-13,-156),(x+a-11,-172),(x+a+15,-172),(x+a+13,-156)])),BONE,8,bias=-.2 if far else 0)
def face(F,x,y,ang,up):
    a=math.radians(ang); R=lambda P:[add((x,y),rot(p,a)) for p in P]
    F.put(F.mask(R(spl([(-34,-46),(10,-54),(40,-30),(48,10),(30,46),(-14,50),(-40,10)]))),RED,24,5*noise(X/9,Y/9),1)
    for p0,d,L in(((26,-30),52,74),((40,8),84,66),((18,-46),18,52)): q=add((x,y),rot(p0,a)); spike(F,q[0],q[1],d+ang,L,15,BONE)
    e=R([(-12,-14)])[0]; F.put(F.mask(ell(e[0],e[1],10,8)),AU if not up else BONE,6,bias=.2); F.put(F.mask(ell(e[0]+3,e[1],4,5)),BARK,3,line=0,shadow=0)
    F.stroke(R([(-26,-28),(-8,-24),(6,-14)]),4,(20,6,8))
def pod(o,warn=0):
    F=Fig(); C=(0,-200)
    for k in range(11):
        a=k*360/11+8
        t=(math.sin(math.radians(a)),-math.cos(math.radians(a))); L=16+58*o+10*warn; spike(F,t[0]*46,C[1]+t[1]*46,a,L,13,RED if o>.3 or warn else AU)
    F.put(F.mask(ell(0,C[1],56,54)),RED if o>.3 else AU,46,7*np.abs(np.sin(np.arctan2(Y-C[1],X)*5.5)),1.3,.04)
    F.put(F.mask(ell(0,C[1],30,29)),BARK if o>.3 else AU,20,bias=.25 if o<.3 else .1)
    if o<.3: 
        F.put(F.mask(ell(-3,C[1]-4,13,12)),AU,10,bias=.5,line=0,shadow=0)
    else: F.put(F.mask(ell(0,C[1],13,12)),RED,10,bias=.2)
    q,r,_,_=tube([(0,C[1]+50),(8,C[1]+78),(-6,C[1]+104),(4,C[1]+124)],[7,6,4,2]); F.put(F.tmask(q,r),BARK,6); return F
def heart(o,dead=False):          # o: 0 shut .. 1 every petal beaten back. The gold underneath is the lamp showing through.
    F=Fig(); C=(0,-330); ramp=BARK if dead else RED
    if o>0 or dead:
        for k in range(8): petal(F,C,k*45+22,46+44*o,112,60,ramp,-.16)
    F.put(F.mask(ell(0,C[1],92+16*o,92+16*o)),BARK,60,8*noise(X/12,Y/12),1)
    if o>0 and not dead:
        r=46+34*o; F.put(F.mask(ell(0,C[1],r,r)),AU,40,6*np.abs(np.sin(np.arctan2(Y-C[1],X)*7)),1.2,.14); F.put(F.mask(ell(-4,C[1]-5,r*.55,r*.52)),AU,24,bias=.35,line=1); F.put(F.mask(ell(-8,C[1]-10,r*.22,r*.2)),AU,10,bias=.6,line=0,shadow=0)
    n=8 if o>.3 or dead else 8
    for k in range(n): petal(F,C,k*45,(8 if o==0 else 44+50*o),124,(84-26*o),ramp,.0+.04*(k%2))
    if o==0:
        for k in(-46,46,0): petal(F,(C[0]+k*.6,C[1]+44),k*.7,26,142,74,ramp,.05)
    if o<.7 and not dead:
        for a in range(0,360,45): t=(math.sin(math.radians(a+20)),-math.cos(math.radians(a+20))); spike(F,t[0]*(84+30*o),C[1]+t[1]*(84+30*o),a+20,50,13,BONE)
    return F
def petal(F,C,deg,d,L,w,ramp,b):
    a=math.radians(deg); R=lambda p:add(C,rot(p,a)); F.put(F.mask([R(p) for p in spl([(-w*.35,-d+30),(-w*.6,-d-L*.35),(-w*.2,-d-L*.75),(0,-d-L),(w*.2,-d-L*.75),(w*.6,-d-L*.35),(w*.35,-d+30)])]),ramp,22,3*noise(X/8,Y/8),1,b); F.stroke([R((0,-d+20)),R((2,-d-L*.4)),R((0,-d-L*.8))],2,tuple(ramp[1]))
def frames():
    o={'hog_walk':[hog(i/6) for i in range(6)],'hog_tell':[hog(.1,14),hog(.3,20)],'hog_run':[hog(i/6,10,1) for i in range(6)],'hog_skid':[hog(.12,-4,.3)],'hog_flip':[hog(flip=True,wig=i/4) for i in range(4)]}
    o['heart']=[heart(q/4) for q in range(5)]+[heart(.8,True)]; o['lash']=[lash()]; return o
def lash():                       # one long barbed thorn, root at the origin, pointing up
    F=Fig(); F.put(F.mask(spl([(-17,-10),(-13,-120),(-6,-250),(4,-352),(9,-250),(15,-120),(19,-10)])),RED,13,4*noise(X/6,Y/16),1)
    for y,sd in((-70,1),(-130,-1),(-190,1),(-245,-1)): spike(F,sd*9,y,sd*48,40,9,BONE)
    return F
def img(F): return Image.fromarray(np.dstack([np.clip(F.rgb,0,255),F.a*255.]).astype(np.uint8),'RGBA')
