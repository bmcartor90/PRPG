"""Every move, as positions of hips, feet and fists. Ground is y = 0, forward is +x."""
from oda import *
import math
S=STAND; tau=2*math.pi; sn,cs=math.sin,math.cos
def P(**k): d=dict(S); d.update(k); return d
def mix(a,b,t):
    o={}
    for k in set(a)|set(b):
        x,y=a.get(k),b.get(k)
        if x is None or y is None: o[k]=x if t<.5 else y; 
        elif isinstance(x,(int,float)) and not isinstance(x,bool) or isinstance(x,tuple): o[k]=lerp(x,y,t)
        else: o[k]=x if t<.5 else y
        if o[k] is None: del o[k]
    return o
def keys(ks,n):            # n frames eased through key poses
    out=[]
    for i in range(n):
        u=i/(n-1)*(len(ks)-1) if n>1 else 0; j=min(int(u),len(ks)-2) if len(ks)>1 else 0; out.append(mix(ks[j],ks[j+1],u-j) if len(ks)>1 else ks[0])
    return out
def gait(ph,A,lift,stance,h=14):
    ph%=1
    if ph<stance: t=ph/stance; x=A*(1-2*t); return (x,-h-max(0,t-.72)*lift*.55,(16*(1-t/.2) if t<.2 else -46*max(0,(t-.62)/.38)))
    t=(ph-stance)/(1-stance); x=-A*cs(math.pi*t); return (x,-h-lift*sn(math.pi*t)**1.0-lift*.15*(1-t),-46+62*min(1,t*1.25))
def walk(n=8):
    o=[]
    for i in range(n):
        p=i/n; a=gait(p,44,24,.58); b=gait(p+.5,44,24,.58); w=cs(tau*p)
        o.append(P(hip=(0,-160-4*cs(2*tau*p+math.pi)),lean=3,fn=a,ff=b,hn=(-6-33*w,-136-5*abs(w)+3*w),hf=(8+35*w,-137-6*abs(w)-3*w),flow=6+3*sn(2*tau*p),rip=3*sn(tau*p),wind=-3,pb=-24-8*sn(tau*(p+.1)),pf=5+12*cs(tau*p+math.pi) if 0 else 7+9*abs(w)))
    return o
def run(n=8):
    o=[]
    for i in range(n):
        p=i/n; w=cs(tau*p)
        def f(q):
            q%=1
            if q<.36: t=q/.36; return (56-124*t,-14-(max(0,t-.6)*46),(12*(1-t/.25) if t<.25 else -58*max(0,(t-.5)/.5)))
            t=(q-.36)/.64; return (-68+124*(t*t*(3-2*t)),-32-66*sn(math.pi*min(1,t*1.08))**.9*(1-.25*t)+18*t,-70+84*t)
        a,b=f(p),f(p+.5); 
        o.append(P(hip=(0,-156+7*cs(2*tau*p-.9)),lean=24,hl=.7,look=0,fn=a,ff=b,hn=(4-46*w,-168-14*w*w-(16*max(0,-w))),hf=(24+44*w,-172-12*w*w-(16*max(0,w))),cn=.5,cf=.5,flow=30,pb=-58+6*sn(2*tau*p),pf=-26+8*sn(2*tau*p+1),curl=-14-7*sn(2*tau*p+1),rip=5*sn(2*tau*p),wind=-14+3*sn(2*tau*p)))
    return o
crouch=P(hip=(-8,-84),lean=34,hl=.45,fn=(-26,-20,-28),ff=(30,-14,0),hn=(8,-70),hf=(52,-70),pb=-46,pf=18,sk=.62,curl=-26)
def jump():
    a=P(hip=(-4,-118),lean=26,hl=.7,fn=(-20,-14,0),ff=(22,-14,0),hn=(-58,-128),hf=(-30,-122),pb=-34,sk=.85)
    b=P(hip=(6,-176),lean=12,fn=(-26,-22,-58),ff=(30,-92,-20),hn=(-20,-226),hf=(52,-256),pb=-32,pf=-8,flow=16,wind=-8,cf=.45)
    c=P(hip=(8,-206),lean=8,fn=(-18,-84,-48),ff=(40,-128,-10),hn=(-44,-216),hf=(60,-252),pb=-40,pf=4,flow=10,wind=-5,cf=.45)
    d=P(hip=(8,-200),lean=2,fn=(-14,-70,-24),ff=(34,-96,-4),hn=(-58,-248),hf=(62,-240),pb=-66,pf=30,curl=22,curlf=14,wind=4,rip=5)
    e=P(hip=(2,-176),lean=4,fn=(-14,-26,-14),ff=(24,-34,4),hn=(-60,-262),hf=(56,-254),pb=-70,pf=34,curl=26,curlf=16,wind=6,rip=-5)
    f=P(hip=(-6,-104),lean=30,hl=.8,fn=(-28,-14,0),ff=(30,-14,0),hn=(-46,-120),hf=(48,-108),pb=-50,pf=26,sk=.75,rip=6)
    return [a,b,c,d,e,f]
def ledge(hang=(30,-330)):        # hands on a ledge at (30,-330); the body swings, then climbs over it
    hx_,hy=hang; G=dict(hd=(7,2),hn=(hx_-38,hy),hf=(hx_+8,hy),cn=.2,cf=.2,bn=-1,bf=-1,nearunder=False)
    A=P(hip=(2,-184),lean=0,look=12,fn=(-8,-20,-50),ff=(6,-24,-46),pb=-12,pf=4,**G)
    B=mix(A,P(hip=(-6,-183),lean=5,look=10,fn=(-30,-26,-56),ff=(-14,-30,-50),pb=-24,pf=-6,**G),1)
    c1=P(hip=(2,-228),lean=4,look=12,fn=(-12,-70,-50),ff=(22,-112,-20),pb=-20,**G)
    c2=P(hip=(4,-292),lean=22,look=6,hl=.6,fn=(-20,-142,-54),ff=(26,-190,-20),pb=-26,hn=(hx_-14,hy),hf=(hx_+24,hy),cn=.5,cf=.5,bn=1,bf=1,knh='open',kfh='open')
    c3=P(hip=(20,-374),lean=52,look=0,hl=.8,fn=(-14,-232,-60),ff=(48,-344,0),pb=-40,pf=4,sk=.8,hn=(hx_+22,hy-6),hf=(hx_+60,hy-6),bn=1,bf=1,cn=.55,cf=.55,knh='open',kfh='open')
    c4=P(hip=(44,-420),lean=34,hl=.8,fn=(22,hy-20,-28),ff=(76,hy-14,0),hn=(58,hy-60),hf=(100,hy-62),pb=-46,pf=18,sk=.62,curl=-26)
    c5=P(hip=(56,hy-164),fn=(36,hy-14,0),ff=(77,hy-14,0),hn=(37,hy-131),hf=(80,hy-134))
    return [A,B],[A,c1,c2,c3,c4,c5]
def crawl(n=6):                   # body flat, elbows and knees: about 0.85 tile
    o=[]
    for i in range(n):
        w=sn(tau*i/n); v=cs(tau*i/n)
        o.append(P(hip=(-46,-42+2*v),lean=83,hl=.10,look=0,fn=(-186+11*w,-15,-80),ff=(-186-11*w,-15,-80),hn=(66+26*w,-10-9*max(0,v)),hf=(74-26*w,-10-9*max(0,-v)),bn=1,bf=1,cn=.4,cf=.4,pb=-82,pf=-84,sk=.78,curl=2,curlf=0,knh='open',kfh='open'))
    return o
ready=P(hip=(-4,-150),lean=5,fn=(-40,-14,0),ff=(38,-14,0),hn=(-30,-150),hf=(40,-172),pb=-24,pf=20)
def swordN():                     # near hand crosses to the far hip, draws, points
    B=dict(hip=(-4,-150),fn=(-40,-14,0),ff=(38,-14,0),pb=-24,pf=20)
    return keys([P(**B,lean=2,hn=(-24,-134),hf=(30,-140)),P(**B,lean=8,hn=(18,-160),hf=(34,-150)),P(**B,lean=2,hn=(14,-206),hf=(30,-142),cn=.5),P(**B,lean=-2,hn=(80,-214),hf=(16,-150),bn=1,cn=.5)],7)
def swordF():
    B=dict(hip=(-4,-150),fn=(-40,-14,0),ff=(38,-14,0),pb=-24,pf=20)
    return keys([P(**B,lean=2,hn=(-24,-134),hf=(30,-140)),P(**B,lean=8,hf=(-2,-156),hn=(-30,-142),farfront=1,nearunder=0),P(**B,lean=2,hf=(34,-206),hn=(-34,-146),farfront=1,cf=.5),P(**B,lean=-2,hf=(100,-214),hn=(-40,-150),cf=.5,farfront=1)],7)
def shieldN():
    B=dict(hip=(-4,-150),fn=(-40,-14,0),ff=(38,-14,0),pb=-24,pf=20)
    return keys([P(**B,lean=2,hn=(-24,-134),hf=(30,-140)),P(**B,lean=6,hn=(-34,-254),hf=(32,-146),bn=-1,cn=.35),P(**B,lean=2,hn=(18,-248),hf=(30,-148),bn=1,cn=.4),P(**B,lean=4,hn=(44,-196),hf=(22,-150),bn=1,cn=.5)],7)
def shieldF():
    B=dict(hip=(-4,-150),fn=(-40,-14,0),ff=(38,-14,0),pb=-24,pf=20)
    return keys([P(**B,lean=2,hn=(-24,-134),hf=(30,-140)),P(**B,lean=6,hf=(-14,-268),hn=(-30,-142),bf=-1,cf=.35),P(**B,lean=2,hf=(48,-250),hn=(-32,-146),bf=1,cf=.4),P(**B,lean=4,hf=(66,-196),hn=(-34,-148),bf=1,cf=.5,farfront=1)],7)
slide=P(hip=(-20,-32),lean=-30,look=4,hl=.4,fn=(46,-16,10),ff=(126,-18,34),hn=(-92,-12),hf=(30,-104),knh='open',cn=.5,bn=1,pb=-84,pl=-84,pf=80,curlf=4,sk=.72,curl=0,wind=-8)
lunge=P(hip=(-24,-96),lean=70,hl=.35,look=0,fn=(-166,-66,-84),ff=(-142,-112,-70),hn=(112,-116),hf=(116,-134),knh='open',kfh='open',cn=.5,cf=.5,pb=-84,pf=-80,sk=.86,curl=-10,wind=-22)
def idle(n=6): return [P(hip=(0,-164+1.6*sn(tau*i/n)),hn=(-19,-131+2.2*sn(tau*i/n-.5)),hf=(24,-134+2.2*sn(tau*i/n-.5)),rip=2*sn(tau*i/n),wind=1.5*sn(tau*i/n)) for i in range(n)]
def rope(n=6):
    o=[]
    for i in range(n):
        w=sn(tau*i/n); o.append(P(hip=(-16,-172+6*cs(2*tau*i/n)),lean=2,look=14,fn=(8,-62-22*w,-20),ff=(16,-62+22*w,-20),hn=(20,-262-30*w),hf=(20,-262+30*w),cn=.32,cf=.32,bn=1,bf=1,pb=-26,pf=-4,rip=3*w))
    return o
def spin(p,c,deg):               # turn a whole pose about a point; + swings the feet forward
    a=-math.radians(deg); f=lambda q:tuple(add(c,rot((q[0]-c[0],q[1]-c[1]),a)))
    q=dict(p); q['hip'],q['hn'],q['hf']=f(p['hip']),f(p['hn']),f(p['hf'])
    for k in('fn','ff'): q[k]=f(p[k][:2])+(p[k][2]+deg,)
    q['lean']=p['lean']-deg; return q
SW_=list(range(-70,71,10)); HANDY=-338
def swing(kind):                  # hanging by one hand or two, at every angle from -70 to 70. The grip is at (0,-338)
    o=[]
    for th in SW_:
        k=th/70; tuck=max(0,k); tr=max(0,-k)
        legs=dict(fn=(-12-20*tr+18*tuck,-24-20*tr-26*tuck,-46-14*tr+30*tuck),ff=(10-34*tr+42*tuck,-38-10*tr-46*tuck,-40-20*tr+34*tuck))
        c=dict(cl=1,pb=-6+th*.12,pf=6+th*.1,curl=5*tuck,curlf=-14*tuck,rip=4*k,wind=-10*k,look=8,hl=.62)
        if kind=='near': p=P(hip=(10,-186),lean=5,hn=(0,HANDY),hf=(36-26*tuck,-158-14*tuck),cn=.22,bn=-1,hd=(8,3),**legs,**c)
        elif kind=='far': p=P(hip=(-6,-186),lean=-3,hf=(0,HANDY),hn=(-34+20*tuck,-156-10*tuck),cf=.22,bf=-1,hd=(-2,2),**legs,**c)
        else: p=P(hip=(-14,-188),lean=0,hn=(-30,HANDY),hf=(14,HANDY),cn=.2,cf=.2,bn=-1,bf=-1,hd=(7,2),**legs,**c)
        o.append(spin(p,(0,HANDY),th))
    return o
def wallslide(n=4):               # the wall is at x = 44; hands and boots drag on it, the robe streams up
    o=[]
    for i in range(n):
        w=sn(tau*i/n); v=cs(tau*i/n)
        o.append(P(hip=(-10,-160+w),lean=-7,look=-16,hl=.3,fn=(27,-104+2*w,68),ff=(27,-26-2*w,74),hn=(41,-226+w),hf=(41,-296-w),knh='open',kfh='open',cn=.5,cf=.45,pb=-122+5*w,pf=-106+6*v,pl=-112,curl=-12+6*v,curlf=-10,rip=6*w,sk=.92,wind=-16+3*v,hd=(-3,0)))
    return o
def wallleap():                   # already turned away: the wall is behind, at x = -44
    a=P(hip=(-8,-138),lean=30,hl=.6,look=6,fn=(-30,-112,-86),ff=(-30,-64,-86),hn=(-40,-214),knh='open',hf=(44,-176),bn=1,pb=-70,pf=-30,sk=.8)
    b=P(hip=(20,-190),lean=44,hl=.6,look=6,fn=(-62,-84,-84),ff=(6,-116,-50),hn=(-34,-196),hf=(96,-232),pb=-72,pf=-48,flow=20,cf=.5,wind=-18)
    c=P(hip=(22,-206),lean=54,hl=.6,look=8,fn=(-104,-124,-88),ff=(44,-136,-30),hn=(-12,-178),hf=(146,-306),kfh='open',pb=-80,pf=-62,curl=-6,cf=.45,wind=-22,rip=5)
    d=P(hip=(20,-206),lean=46,hl=.6,look=8,fn=(-88,-140,-84),ff=(56,-150,-22),hn=(-22,-176),hf=(136,-296),kfh='open',pb=-84,pf=-54,curl=-14,cf=.45,wind=-18,rip=-5)
    return [a,b,c,d]
def flip(n=8):
    b=P(hip=(0,-186),lean=46,hl=.95,look=0,fn=(30,-128,-30),ff=(44,-138,-24),hn=(52,-158),hf=(60,-168),pb=-62,pf=-20,pl=-50,sk=.72,curl=-26,cn=.6,cf=.6,wind=-10); o=[]
    for i in range(n):
        g=-360*i/n; p=spin(b,(16,-206),g); 
        for k in('pb','pf','pl'): p[k]=b[k]+g
        o.append(p)
    return o
def rise():
    a=P(hip=(6,-178),lean=14,look=10,fn=(-34,-24,-66),ff=(40,-104,-24),hn=(-34,-186),hf=(58,-318),cf=.4,flow=20,pb=-30,pf=-14,wind=-6,curl=4)
    return [a,mix(a,P(hip=(6,-184),lean=11,look=8,fn=(-36,-40,-66),ff=(42,-112,-20),hn=(-42,-196),hf=(62,-306),cf=.4,pb=-36,pf=-8,wind=-4,curl=8),1)]
def fall(n=4): 
    return [P(hip=(0,-180),lean=6,look=-10,fn=(-34,-52+3*sn(tau*i/n),-40),ff=(26,-30-3*sn(tau*i/n),-14),hn=(-74,-272+4*sn(tau*i/n)),hf=(72,-262-4*sn(tau*i/n)),bn=1,bf=1,knh='open',kfh='open',pb=-104+6*sn(tau*i/n),pf=58+6*cs(tau*i/n),pl=-20,curl=-18+8*cs(tau*i/n),curlf=30+8*sn(tau*i/n),rip=7*sn(tau*i/n),wind=-12+4*sn(tau*i/n)) for i in range(n)]
def land(): 
    a=P(hip=(-8,-92),lean=40,hl=.6,fn=(-34,-14,0),ff=(38,-14,0),hn=(-64,-96),hf=(60,-70),pb=-70,pf=44,pl=-20,curl=20,curlf=18,sk=.8,rip=6)
    return [a,mix(a,S,.4),mix(a,S,.78)]
def sprint(n=10):
    o=[]
    for i in range(n):
        p=i/n; w=cs(tau*p+.3)
        def f(q):
            q%=1
            if q<.27: t=q/.27; return (68-148*t,-14-max(0,t-.6)*60,(10*(1-t/.25) if t<.25 else -64*max(0,(t-.45)/.55)))
            t=(q-.27)/.73; e=t*t*(3-2*t); return (-80+148*e,-38+24*t-84*sn(math.pi*min(1,t*1.12))**.8*(1-.3*t),-84+98*t)
        o.append(P(hip=(0,-148+9*cs(2*tau*p-.4)),lean=36,hl=.72,fn=f(p),ff=f(p+.5),hn=(14-60*w,-160-10*w*w-26*max(0,-w)),hf=(38+58*w,-168-8*w*w-26*max(0,w)),cn=.45,cf=.45,flow=40,pb=-74+5*sn(2*tau*p),pf=-48+7*sn(2*tau*p+1),pl=-64,curl=-8-9*sn(2*tau*p+1),curlf=-10,rip=6*sn(2*tau*p),wind=-22+4*sn(2*tau*p)))
    return o
H,PU=ledge()
MOVES=dict(idle=idle(),walk=walk(),run=run(),jump=jump(),crouch=keys([S,crouch],3)[1:],crawl=crawl(),slide=[slide],lunge=[lunge],hang=H,pullup=keys(PU,11),rope=rope(),sword_near=swordN(),sword_far=swordF(),shield_near=shieldN(),shield_far=shieldF())
MOVES.update(sprint=sprint(),rise=rise(),fall=fall(),land=land(),wallslide=wallslide(),wallleap=wallleap(),flip=flip(),grab_near=swing('near'),grab_far=swing('far'),grab_two=swing('two'))
BAR=108                           # pixels between bars; one full cycle carries her two bars
def crossing(n=24):               # hand over hand under bars or a rope. The ground point is under her body; hands stay put while it moves
    o=[]
    for i in range(n):
        b=2*BAR*i/n
        def hand_(c):             # c: the bar this hand holds when b is within half a bar of it
            d=(b-c+BAR)%(2*BAR)-BAR            # -BAR..BAR about the hold
            if abs(d)<=BAR/2: return -d,0,0
            t=((d-BAR/2)%(2*BAR))/BAR; e=t*t*(3-2*t); return (-BAR/2-BAR*t)+2*BAR*e,sn(math.pi*t)**.85,t
        xn,un,tn=hand_(0); xf,uf,tf=hand_(BAR); t=(b/BAR+.5)%1; h=80-10*cs(tau*t); th=17*sn(tau*(t-.25)); k=sn(math.pi*(b/BAR)); c=cs(math.pi*(b/BAR))
        hip=(-1,HANDY+h+62)
        p=P(hip=hip,lean=5,hd=(4,2),look=9,hl=.5,fn=(-22-24*c,hip[1]+140-22*max(0,-c)-8*k,-44+14*c),ff=(-12+24*c,hip[1]+138-22*max(0,c)+8*k,-42-14*c),cl=1,pb=-16+th*.3,pf=4+th*.3,curl=4-4*sn(tau*t),curlf=-8,rip=4*sn(tau*t),wind=-7+3*sn(tau*t),bn=-1 if un<.55 else 1,bf=-1 if uf<.55 else 1,cn=.24+.2*un,cf=.24+.2*uf)
        p=spin(p,(1,hip[1]-62),th); p['hn']=(xn+(-3),HANDY+74*un); p['hf']=(xf+3,HANDY+74*uf); o.append(p)
    return o
def vineswing():                  # both fists stacked on a hanging vine, knees and boots wrapped on it
    o=[]
    for th in SW_:
        k=th/70; tu=max(0,k); tr=max(0,-k)
        p=P(hip=(-36,-188),lean=6,hn=(-3,HANDY),hf=(3,HANDY+36),cn=.22,cf=.3,bn=-1,bf=-1,hd=(-5,3),look=8,hl=.55,fn=(6-26*tr+26*tu,-66-20*tr-10*tu,-26-20*tr+26*tu),ff=(20-26*tr+30*tu,-74-14*tr-22*tu,-20-24*tr+30*tu),cl=1,pb=-8+th*.12,pf=4+th*.1,curl=5*tu,curlf=-14*tu,rip=4*k,wind=-10*k)
        o.append(spin(p,(0,HANDY),th))
    return o
MOVES.update(crossing=crossing(),vineswing=vineswing())

def flare():                      # thrown by her own light: one fist out in front, boots trailing. Level flight; the game turns it
    o=[]
    for i in range(3):
        w=[-1,.3,1][i]; o.append(P(hip=(-24,-150),lean=74,hl=.42,look=2,fn=(-160,-128-6*w,-86),ff=(-128,-166+7*w,-70),hn=(-54,-196+4*w),hf=(136,-170),bn=1,cn=.5,cf=.5,pb=-92+4*w,pf=-84,curl=-6*w,rip=6*w,sk=1,wind=-24))
    return o
MOVES.update(flare=flare())
for k in('crawl','lunge','rope','sword_near','sword_far','shield_near','shield_far','walk'): MOVES.pop(k,None)
MOVES['crouch']=MOVES['crouch'][1:]
