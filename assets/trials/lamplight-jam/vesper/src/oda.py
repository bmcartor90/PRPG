"""Oda, the lamplighter: the kit's jointed figure in a short coral coat and ivory hood. Every frame of every move is drawn from the same parts, lit the same way.
Units are sheet pixels (standing height about 322). She faces right; the near arm and leg are her right ones."""
import numpy as np, math
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf, binary_dilation
W,H,OX,OY=720,740,350,690
_r=np.random.default_rng(3); NZ=_r.random((97,89))
def hx(s): return np.array([[int(c[i:i+2],16) for i in(0,2,4)] for c in s.split()],float)
ROBE=hx('4a1018 781a1e a92b26 d1432f ea6440 f88a5c ffb484 ffdcb4'); HOODR=hx('5d5648 857a63 aa9d80 c9bd9e ded5ba eee7d2 f8f4e6 fffdf6'); LIN=hx('1c0a12 34101a 4e1a22 6c2a2c')
TRO=hx('0c1c1e 14302f 1e4642 2c5f57 43806f 6aa48a'); BOOT=hx('160d0c 2a1814 45281e 643c2a 86543a ab744f d09c70')
BELT=hx('190f0c 2e1d18 473026 64463a 836050 a98470'); SKIN=hx('4a2218 743a26 9c5636 bd7548 d8965f f0b885')
HAIR=hx('140c12 20141a 322026 483036 64444a 8a6464'); DARK=hx('0e0c14 17141f 211d2b 2c2738'); TRIM=hx('7a5a1c a8812c d8b04a f4d987')
def rot(p,a): c,s=math.cos(a),math.sin(a); return (p[0]*c-p[1]*s,p[0]*s+p[1]*c)
def add(a,b): return (a[0]+b[0],a[1]+b[1])
def lerp(a,b,t): return tuple(x+(y-x)*t for x,y in zip(a,b)) if isinstance(a,(tuple,list)) else a+(b-a)*t
def D(deg,l): a=math.radians(deg); return (math.sin(a)*l,math.cos(a)*l)      # 0 = straight down, + = forward
def spl(P,closed=True,n=10):
    P=np.array(P,float); k=len(P); o=[]
    for i in range(k if closed else k-1):
        a,b,c,d=(P[(i+j)%k] for j in(-1,0,1,2)) if closed else (P[max(i-1,0)],P[i],P[i+1],P[min(i+2,k-1)])
        t=np.linspace(0,1,n,endpoint=False)[:,None]; o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    o=np.vstack(o); return o if closed else np.vstack([o,P[-1:]])
def tube(pts,rad,n=12):
    q=spl(pts,False,n); r=np.interp(np.linspace(0,1,len(q)),np.linspace(0,1,len(rad)),rad); T=np.gradient(q,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-9
    N=np.c_[-T[:,1],T[:,0]]; return q,r,T,N
def noise(x,y): 
    a=np.floor(x).astype(int); b=np.floor(y).astype(int); f=x-a; g=y-b; f=f*f*(3-2*f); g=g*g*(3-2*g); G=lambda i,j:NZ[i%97,j%89]
    return (G(a,b)*(1-f)+G(a+1,b)*f)*(1-g)+(G(a,b+1)*(1-f)+G(a+1,b+1)*f)*g
def ik(a,t,l1,l2,bend):
    dx,dy=t[0]-a[0],t[1]-a[1]; d=max(1e-6,math.hypot(dx,dy)); m=(l1+l2)*.998
    if d>m: t=(a[0]+dx/d*m,a[1]+dy/d*m); d=m
    d=max(d,abs(l1-l2)+1); b=math.atan2(t[1]-a[1],t[0]-a[0]); c=math.acos(max(-1,min(1,(l1*l1+d*d-l2*l2)/(2*l1*d))))
    return (a[0]+l1*math.cos(b+bend*c),a[1]+l1*math.sin(b+bend*c)),t
class Fig:
    def __init__(s): s.rgb=np.zeros((H,W,3)); s.a=np.zeros((H,W),bool)
    def mask(s,P):
        im=Image.new('L',(W,H)); ImageDraw.Draw(im).polygon([(float(x)+OX,float(y)+OY) for x,y in P],fill=255); return np.array(im)>0
    def tmask(s,q,r):
        im=Image.new('L',(W,H)); d=ImageDraw.Draw(im)
        for (x,y),k in zip(q,r): d.ellipse((x-k+OX,y-k+OY,x+k+OX,y+k+OY),fill=255)
        return np.array(im)>0
    def put(s,M,ramp,rad=12,tex=None,amt=.0,bias=0,line=2,shadow=.45,flat=False,clip=None):
        """paint one part over what is there: contact shadow, black contour, then lit surface"""
        if clip is not None: M=M&clip
        if not M.any(): return
        ys,xs=np.where(M); y0,y1,x0,x1=max(0,ys.min()-12),min(H,ys.max()+14),max(0,xs.min()-12),min(W,xs.max()+14); S=np.s_[y0:y1,x0:x1]; m=M[S]; rgb=s.rgb[S]; al=s.a[S]
        if shadow:
            k=gf(np.roll(m,(5,2),(0,1)).astype(float),3)*shadow; rgb*=(1-k*(al&~m))[...,None]
        if line:
            o=binary_dilation(m,iterations=line)&~m; rgb[o]=(12,10,16); al|=o
        d=edt(np.pad(m,1))[1:-1,1:-1]; t=np.clip(d/rad,0,1); h=gf(rad*np.sqrt(np.maximum(1-(1-t)**2,0)),1.4); gy,gx=np.gradient(h)
        if tex is not None: ty,tx=np.gradient(gf(tex[S],.8)); gx=gx+tx*amt; gy=gy+ty*amt
        nz=1/np.sqrt(gx*gx+gy*gy+1); lam=(gx*.42+gy*.62+.72)*nz
        v=.10+.78*np.clip(lam,0,1.05)+bias if not flat else np.full(m.shape,.5+bias)
        v=np.clip(v,0,1)*(len(ramp)-1); i=np.floor(v).astype(int); f=v-i; f=np.clip((f-.5)*3+.5,0,1)      # soft steps: painted, but clearly banded
        j=np.minimum(i+1,len(ramp)-1); c=ramp[i]*(1-f[...,None])+ramp[j]*f[...,None]; rgb[m]=c[m]; al|=m
    def stroke(s,P,w,col,clip=None,closed=False):
        im=Image.new('L',(W,H)); d=ImageDraw.Draw(im); q=[(float(x)+OX,float(y)+OY) for x,y in spl(P,closed)]; d.line(q,fill=255,width=w); M=np.array(im)>0
        M&=s.a if clip is None else clip; s.rgb[M]=col; 
    def grid(s): y,x=np.mgrid[0:H,0:W].astype(float); return x-OX,y-OY
X,Y=np.mgrid[0:H,0:W][1].astype(float)-OX,np.mgrid[0:H,0:W][0].astype(float)-OY
def along(a,b):          # coordinates along and across the line a-b
    dx,dy=b[0]-a[0],b[1]-a[1]; L=math.hypot(dx,dy)+1e-6; return ((X-a[0])*dx+(Y-a[1])*dy)/L,(-(X-a[0])*dy+(Y-a[1])*dx)/L
def cloth(a,b,seed=0,fan=0):
    u,v=along(a,b); v=v/(1+fan*np.clip(u,0,200)/60); return 5*noise(v/7+seed*3.1,u/46+seed)+2.5*noise(v/3.2+seed*7,u/30+9)
UA,FA,TH,SH=50,47,80,72
HAND='fist'
def leg(F,hip,ank,pitch,far,bend=-1):
    knee,ank=ik(hip,ank,TH,SH,bend); b=-.16 if far else 0
    sm=lerp(knee,ank,.55); k1=lerp(hip,knee,.45)
    q,r,_,_=tube([hip,k1,lerp(knee,k1,.12),lerp(knee,ank,.22),sm],[18,20,18,18.5,13])
    F.put(F.tmask(q,r),TRO,15,cloth(hip,knee,2+far),1.1,b)
    bt=lerp(knee,ank,.50); q,r,_,_=tube([bt,lerp(bt,ank,.5),ank],[13.5,12,11]); u,v=along(bt,ank)
    F.put(F.tmask(q,r),BOOT,10,3*noise(v/5,u/9+3)+2.2*np.abs(np.sin(u/9.5*math.pi+v*.05)),1,b+.02)
    L=math.hypot(ank[0]-bt[0],ank[1]-bt[1])
    for k in(.12,.42,.70):                         # straps
        c=lerp(bt,ank,k); t=((ank[0]-bt[0])/L,(ank[1]-bt[1])/L); n=(-t[1],t[0]); F.stroke([add(c,(n[0]*13,n[1]*13)),add(c,(t[0]*3,t[1]*3)),add(c,(-n[0]*13,-n[1]*13))],2,(30,18,15),F.tmask(q,r))
    a=math.radians(-pitch); foot=[(-13,-8),(-14,6),(-13,13),(4,13.5),(28,13.5),(33,9),(30,2),(18,-4),(10,-11)]
    F.put(F.mask([add(ank,rot(p,a)) for p in spl(foot)]),BOOT,10,cloth(ank,add(ank,(10,0)),4),.8,b)
    F.stroke([add(ank,rot(p,a)) for p in((-13,9.5),(4,10),(31,9.5))],2,(24,15,13)); return knee
def hand(F,w,ang,kind,b):
    a=math.radians(ang)
    P=lambda pts:[add(w,rot(p,-a)) for p in pts]     # local: +y runs out along the forearm
    if kind=='open':
        P=lambda pts:[add(w,rot((-p[0],p[1]),-a)) for p in pts]
        F.put(F.mask(P(spl([(-7,-3),(-8,8),(-6,17),(0,27),(6,25),(8,12),(8,-3)]))),SKIN,8,bias=b); F.stroke(P([(1,14),(1,25)]),1,(104,52,32)); F.stroke(P([(-3,14),(-4,20)]),1,(104,52,32))
        F.put(F.mask(P(spl([(6,2),(13,9),(12,14),(5,11)]))),SKIN,6,bias=b,line=1); return
    F.put(F.mask(P(spl([(-8,-2),(-10,6),(-9,14),(-3,19),(6,18),(10,12),(9,2),(6,-3)]))),SKIN,9,bias=b)
    for x in(-4,.5,5): F.stroke(P([(x,11),(x+.6,18)]),1,(104,52,32))
    F.stroke(P([(-7,9.5),(0,8.5),(7,10)]),1,(104,52,32))
def arm(F,sh,fist,far,bend=1,kind='fist',cover=.62):
    d=math.hypot(fist[0]-sh[0],fist[1]-sh[1]); el,wr=ik(sh,fist,UA,FA,bend); b=-.13 if far else 0
    ang=math.degrees(math.atan2(wr[0]-el[0],wr[1]-el[1])); t=D(ang,1)
    hand(F,add(wr,(-t[0]*4,-t[1]*4)),ang,kind,b)
    q,r,_,_=tube([lerp(el,wr,.25),lerp(el,wr,.92)],[9.5,8.5]); u,v=along(el,wr); F.put(F.tmask(q,r),BELT,8,2*np.abs(np.sin(u/7*math.pi)),1,b-.03)
    ce=lerp(el,wr,cover); n=(-t[1],t[0]); up=lerp(sh,el,.5)
    # bell sleeve: hangs below the arm at the cuff
    g=max(0,abs(math.sin(math.radians(ang)))); drop=(0,12*g); w=17
    c1=add(ce,(n[0]*w,n[1]*w)); c2=add(ce,(-n[0]*w,-n[1]*w))
    if c1[1]>c2[1]: c1=add(c1,drop)
    else: c2=add(c2,drop)
    F.put(F.mask(spl([c1,add(lerp(c1,c2,.5),(t[0]*7,t[1]*7)),c2,add(lerp(c1,c2,.5),(-t[0]*6,-t[1]*6))])),LIN,14,bias=b-.1)   # dark mouth of the sleeve
    hand_clip=None
    q,r,_,_=tube([sh,up,el,lerp(el,ce,.6)],[15.5,16,16,15]); M=F.tmask(q,r)
    e1=add(el,(n[0]*15,n[1]*15)); e2=add(el,(-n[0]*15,-n[1]*15)); M|=F.mask([e1,lerp(e1,c1,.5),c1,add(lerp(c1,c2,.5),(-t[0]*1,-t[1]*1)),c2,lerp(e2,c2,.5),e2])
    # bring the forearm back in front of the lining
    F.put(M,ROBE,14,cloth(sh,el,5+far)*.55+cloth(el,ce,8+far)*.7,1.0,b)
    q,r,_,_=tube([lerp(ce,wr,.0),lerp(el,wr,.95)],[8,8.5]); fm=F.tmask(q,r)&~M; F.put(fm,BELT,8,2*np.abs(np.sin(u/7*math.pi)),1,b-.03,line=1,shadow=0)
    hand(F,add(wr,(-t[0]*4,-t[1]*4)),ang,kind,b)
    ux,uy=(sh[0]-el[0])/UA,(sh[1]-el[1])/UA
    if ux*t[0]+uy*t[1]<.15: F.stroke([c1,add(lerp(c1,c2,.5),(-t[0]*1,-t[1]*1)),c2],2,tuple(ROBE[-1]*(.8 if far else 1)),M)
    return add(wr,(t[0]*5,t[1]*5))
def panel(F,a,b,ang,L,w0,curl,seed,lin=False,ripple=0):
    """a hanging sheet of robe: from belt points a..b, falling at angle ang, hem w0 wide"""
    m=lerp(a,b,.5); d1=D(ang*.75,L*.5); d2=D(ang+curl,L*.5); c=add(m,d1); e=add(c,d2); t=D(ang+curl,1); n=(t[1],-t[0])
    h=lambda k,o=0:add(e,(n[0]*w0*k+t[0]*o,n[1]*w0*k+t[1]*o)); mid=lambda k:add(c,(n[0]*w0*.72*k,n[1]*w0*.72*k))
    P=[a]+[mid(-.5)]+[h(-.5,-2),h(-.25,5+ripple),h(0,2),h(.25,6-ripple),h(.5,-1)]+[mid(.5)]+[b]
    q=np.vstack([spl([P[0],P[1],P[2]],False),spl(P[2:7],False),spl([P[6],P[7],P[8]],False)]); M=F.mask(q)
    u,v=along(m,e); v=v/(8+np.clip(u,0,200)*(w0/2-8)/L); tx=4.6*np.sin(v*7.5+seed+u/70)+7*noise(v*3+seed*5,u/60)+2*noise(v*9+seed,u/34)
    if lin: F.put(M,LIN,16,tx,.6,-.05)
    else:
        F.put(M,ROBE,14,tx,1.15,.0); F.stroke(q[len(q)//3-1:2*len(q)//3+2],2,tuple(ROBE[-1]),M)
def head(F,nk,tilt,wind=0):
    a=math.radians(-tilt); T=lambda P,cl=True:[add(nk,rot(p,a)) for p in (spl(P) if cl else spl(P,False))]; m=F.mask
    F.put(m(T([(2,-75),(24,-72),(35,-56),(35,-38),(27,-24),(8,-14),(-14,-6),(-16,-40)])),LIN,12,bias=-.12)                 # inside of the hood
    q,rr,_,_=tube(T([(5,-24),(4,-10),(6,3)],False)[::3],[9,8.5,10]); F.put(F.tmask(q,rr),SKIN,9,bias=-.2,line=1,shadow=0)
    # far lock of hair
    F.put(m(T([(26,-52),(31,-44),(32,-30),(30,-18),(27,-10),(25,-20),(24,-34)])),HAIR,7,cloth(add(nk,rot((17,-18),a)),add(nk,rot((17,21),a)),9),1.5,-.04,line=1)
    # face, in profile turned slightly to us
    face=T([(4,-60),(18,-62),(25,-54),(25.5,-45),(26,-41),(30.5,-33.5),(27,-30),(27.5,-27),(26.5,-24),(26,-20),(21,-14),(12,-15),(2,-23),(-2,-36),(-1,-50)]); M=m(face)
    F.put(M,SKIN,13,bias=.12,line=1,shadow=.2)
    c=lambda P,w,col:F.stroke(T(P,False),w,col,M)
    ck=np.exp(-(((X-T([(14,-26)]*3)[0][0])**2+(Y-T([(14,-26)]*3)[0][1])**2)/28)); F.rgb+= (np.array([22,-8,-8])*ck[...,None])*M[...,None]
    e=m(T([(13,-40.5),(17,-42),(22.5,-41),(22,-37.5),(18,-36.4),(14.5,-37.6)]))&M; F.rgb[e]=(246,242,246)
    e=m(T([(16.5,-42),(21,-42),(21.4,-39),(19.6,-36.4),(17.3,-36.6),(16.2,-39)]))&M; F.rgb[e]=(150,96,30); e=m(T([(18,-41.6),(20.4,-41.6),(20.4,-38.4),(18,-38.4)]))&M; F.rgb[e]=(30,16,12)
    c([(11.5,-40),(14,-41.8),(18,-42.6),(23,-41.4)],2,(44,28,34)); c([(14.5,-36.6),(18,-35.6),(21.5,-36.6)],1,(120,62,40))
    p=T([(17.6,-40.4)]*3)[0]; F.rgb[int(p[1]+OY),int(p[0]+OX)]=(255,255,255)
    c([(11,-46.5),(16,-48.2),(23,-45.6)],2,(28,16,20)); c([(22,-23.5),(26.4,-24)],1,(120,40,38)); c([(23,-21.2),(25.5,-21.4)],1,(196,104,78)); c([(26,-31),(28.5,-31)],1,(112,58,38))
    # hair: fringe swept across, and the near lock falling out of the hood
    ht=cloth(add(nk,rot((10,-70),a)),add(nk,rot((2,-10),a)),3)
    F.put(m(T([(-6,-62),(8,-69),(22,-66),(28,-56),(26.5,-47),(22,-54),(15,-57),(12,-51),(7,-46),(6,-52),(2,-40),(-4,-34),(-8,-44)])),HAIR,7,ht,1.7,.08,line=1,shadow=.35)
    F.put(m(T([(-3,-46),(4,-41),(4,-28),(2,-16),(7,-4),(4+wind*.4,10),(6+wind*.7,24),(-3+wind*.5,14),(-9,0),(-10,-20)])),HAIR,7,ht,1.7,.08,line=1,shadow=.4)
    # hood
    hood=[(26,-67),(16,-74),(0,-78),(-16,-74),(-32,-59),(-46,-40),(-56,-27),(-50,-20),(-49,-11),(-38,-3),(-20,0),(-9,-3),(-12,-14),(-9,-27),(2,-42),(12,-56),(23,-64)]
    M=m(T(hood)); tx=cloth(add(nk,rot((14,-74),a)),add(nk,rot((-46,-18),a)),6)*.8; F.put(M,HOODR,20,tx,1.2,.02,shadow=.5)
    F.stroke(T([(-14,-12),(-10,-26),(1,-42),(11,-56),(24,-65)],False),3,tuple(HOODR[-1]),M); F.stroke(T([(-47,-22),(-34,-24),(-22,-34)],False),2,tuple(HOODR[2]),M); F.stroke(T([(-44,-15),(-30,-13),(-18,-18)],False),1,tuple(HOODR[2]),M)
    F.put(m(T([(24,-67),(29,-69),(36,-60),(39,-44),(36,-28),(28,-12),(26,-15),(32,-30),(34,-46),(31,-58)])),HOODR,5,bias=-.28,line=2,shadow=0)      # far rim
def draw(p):
    """p: hip, lean, look, near/far foot (x,y,pitch), near/far fist (x,y), plus options. Positions are from the ground point."""
    F=Fig(); g=lambda k,d=None:p.get(k,d); hip=p['hip']; ln=g('lean',0); a=math.radians(ln)
    up=lambda x,y:add(hip,rot((x,y),a)); sN=up(-9,-62); sF=up(11,-62); nk=up(3,-77); bN,bF=g('bn',1),g('bf',1); kN,kF=g('kn',-1),g('kf',-1)
    fN,fF=p['fn'],p['ff']; hN=add(hip,(-4,-2)); hF=add(hip,(5,-2)); flow=g('flow',0); out={}
    ga=lambda f,h:math.degrees(math.atan2(f[0]-h[0],f[1]-h[1]))
    lo=min(ga(fN,hN),ga(fF,hF)); hi=max(ga(fN,hN),ga(fF,hF))
    pb=g('pb',max(-88,min(0,lo)*.62-15-flow)); pf=g('pf',max(-70,max(0,hi)*.42+5-flow*.8)); sl=g('sk',1)
    tail_under=False
    if 1:                   # cloth can't pass through legs: the tail stays behind the rearmost leg, the front flap in front of the foremost thigh
        kn_,kf_=ik(hN,fN[:2],TH,SH,kN)[0],ik(hF,fF[:2],TH,SH,kF)[0]
        back=min(ga(kn_,hN),ga(kf_,hF),ga(fN,hN),ga(fF,hF)); pb=min(pb,back-5); pf=max(pf,ga(kn_,hN)+2,ga(kf_,hF)+2); p=dict(p,pl=pb+6)
        tail_under=min(ga(kn_,hN),ga(fN,hN))-pb>14
    bk,fr=up(-15,-8),up(17,-8); order=g('front')
    if not g('farfront'): out['front']=arm(F,sF,p['hf'],1,bF,g('kfh','fist'),g('cf',.62))
    panel(F,bk,fr,g('pl',(pb+pf)/2),64*sl,52,0,1,True)
    if tail_under: panel(F,bk,up(6,-8),pb,82*sl,54,g('curl',4),3,ripple=-g('rip',0))
    leg(F,hF,fF[:2],fF[2],1,kF); panel(F,up(2,-8),fr,pf,74*sl,40,g('curlf',-4),2,ripple=g('rip',0))
    leg(F,hN,fN[:2],fN[2],0,kN)
    if not tail_under: panel(F,bk,up(6,-8),pb,82*sl,54,g('curl',-8 if flow else 4),3,ripple=-g('rip',0))
    # torso
    ch=[up(*q) for q in spl([(-14,-3),(-17,-24),(-19,-48),(-15,-68),(0,-76),(12,-72),(20,-56),(21,-38),(17,-20),(16,-3)])]; M=F.mask(ch); F.put(M,ROBE,17,cloth(up(-6,-70),up(6,-6),1),1.1)
    v=[up(*q) for q in((4,-78),(17,-74),(20,-56),(15,-40))]; F.put(F.mask(v)&M,DARK,6,line=0,shadow=0,bias=-.1)
    for w,c0,c1 in((6,(14,11,17),(14,11,17)),(4,tuple(TRIM[1]),tuple(TRIM[1])),(2,tuple(TRIM[3]),tuple(TRIM[3]))):
        F.stroke([up(19,-60),up(18,-50),up(13,-38),up(4,-20)],w,c1,M); 
    for w,c0 in((6,(14,11,17)),(4,tuple(TRIM[1])),(2,tuple(TRIM[3]))): F.stroke([up(-1,-78),up(7,-60),up(14,-41),up(19,-33)],w,c0,M)
    b=[up(-17,-19),up(-4,-16),up(18,-19),up(18,-2),up(-3,1),up(-17,-3)]; F.put(F.mask(b),BELT,8,cloth(up(-17,-9),up(18,-9),4),.8); F.stroke([up(-17,-11),up(-3,-8),up(18,-11)],2,(24,14,12))
    if g('farfront'): out['front']=arm(F,sF,p['hf'],1,bF,g('kfh','fist'),g('cf',.62))
    nearfirst=g('nearunder')
    if nearfirst: out['back']=arm(F,sN,p['hn'],0,bN,g('knh','fist'),g('cn',.62))
    head(F,add(nk,g('hd',(0,0))),g('look',0)-ln*g('hl',.35),g('wind',0))
    if not nearfirst: out['back']=arm(F,sN,p['hn'],0,bN,g('knh','fist'),g('cn',.62))
    im=np.dstack([np.clip(F.rgb,0,255),F.a*255.]).astype(np.uint8); out['belt']=up(-19,-8); out['nape']=add(add(nk,g('hd',(0,0))),rot((-17,-2),a*.5)); return Image.fromarray(im,'RGBA'),out
STAND=dict(hip=(0,-164),fn=(-20,-14,0),ff=(21,-14,0),hn=(-19,-131),hf=(24,-134),lean=0)
