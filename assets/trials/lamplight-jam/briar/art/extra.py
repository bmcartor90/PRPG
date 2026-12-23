import sys
"""BRIAR's new moves: cuts, stabs, bash, guard, shield ride, hurt, and draws laid over a sprint."""
from moves import *
from nina import *
B=dict(hip=(6,-142),lean=16,hl=.6,fn=(-52,-14,-30),ff=(50,-14,0),pb=-52,pf=20,flow=10,wind=-10)
A=dict(hip=(4,-190),lean=14,hl=.6,fn=(-46,-76,-60),ff=(34,-108,-16),pb=-60,pf=10,flow=12,wind=-10)
def slash(near,air,fresh):
    b=A if air else B; y=b['hip'][1]+142; o=[]
    # the sword fist: from the hip (a draw) or from behind the shoulder, over and down across the front
    path=[(16,-158),(-6,-160)] if fresh else [(-52,-236),(-58,-262)]
    path+=[(38,-262),(104,-212),(92,-150),(66,-126)]
    for i,(px,py) in enumerate(path):
        k=[-6,-10,6,14,16,12][i]; off=(-34-8*i,-150-4*i+y) if i<4 else (-46,-150+y)
        d=dict(b); d['lean']=b['lean']+k*.7
        main=(px,py+y); o.append(P(**d,cn=.5,cf=.5,**(dict(hn=main,hf=(30-9*i,-160+y),nearunder=0) if near else dict(hf=main,hn=off,farfront=1 if fresh and i<2 else 0))))
    return o
def stab(near):
    o=[]
    for i in range(2):
        d=dict(hip=(0,-190),lean=16,hl=.4,look=-22,fn=(-34,-112-4*i,-60),ff=(-6,-124+3*i,-50),pb=-96-8*i,pf=-10,curl=-20-6*i,wind=-20,cn=.45,cf=.45)
        m=(34,-150+2*i); q=(24,-168)
        o.append(P(**d,**(dict(hn=m,hf=(-6,-268)) if near else dict(hf=m,hn=(-58,-246)))))
    return o
def bash(near):
    o=[]
    for x,l in((30,18),(72,28),(66,24)):
        d=dict(B); d['lean']=l; o.append(P(**d,cn=.5,cf=.5,**(dict(hn=(x+2,-190),hf=(20,-150)) if near else dict(hf=(x+14,-192),hn=(-50,-150),farfront=1))))
    return o
def guard(near):
    d=dict(hip=(-6,-140),lean=10,hl=.8,fn=(-40,-14,0),ff=(36,-14,0),pb=-34,pf=20)
    return [P(**d,**(dict(hn=(48,-186),hf=(14,-146)) if near else dict(hf=(62,-188),hn=(-36,-142),farfront=1)))]
def ride():
    o=[]
    for i,w in enumerate((-6,0,6)): o.append(P(hip=(-14+w*.4,-104-abs(w)*.4),lean=22+w*.7,hl=.7,look=2,fn=(-46,-15,0),ff=(40,-15,0),hn=(-84,-150+w*2),hf=(78,-172-w*2),bn=-1 if 0 else 1,knh='open',kfh='open',pb=-74+w*.6,pf=20,flow=6,wind=-20,sk=.9))
    return o
def rideair(): return [P(hip=(-6,-108),lean=20,hl=.7,fn=(-40,-18,-6),ff=(36,-26,8),hn=(-84,-210),hf=(80,-214),knh='open',kfh='open',pb=-82,pf=20,wind=-14)]
hurtp=[P(hip=(-10,-172),lean=-30,look=6,fn=(20,-60,10),ff=(58,-88,26),hn=(26,-258),hf=(66,-232),knh='open',kfh='open',pb=-30,pf=40,wind=16)]
def over(p,near,shield,stage,air=False):
    """the same legs, with one arm reaching for the hip or the back, then out"""
    q=dict(p); hx_,hy=p['hip']; ln=math.radians(p.get('lean',0)); u=lambda x,y:add((hx_,hy),rot((x,y),ln)); k='hn' if near else 'hf'
    if shield: m=[u(-26,-88),u(56,-52)][stage]; 
    else: m=[u(16,2) if near else u(-8,4),u(58,-58)][stage]
    q[k]=m; q['cn' if near else 'cf']=.42
    if shield and stage==0: q['bn' if near else 'bf']=-1
    if not near and not (shield and stage==0): q['farfront']=1
    return q
def hangcut(near):               # hangs by one hand (near = hangs by the near one) and cuts with the other
    o=[]
    for i,(x,y) in enumerate([(-34,-250),(40,-286),(92,-206),(62,-150)]):
        legs=dict(fn=(-20,-34,-46),ff=(12-4*i,-50,-34),cl=1,pb=-16,pf=6,look=2,hl=.62)
        if near: o.append(P(hip=(10,-186),lean=5+3*i,hn=(0,HANDY),hf=(x,y),cn=.22,bn=-1,hd=(8,3),**legs))
        else: o.append(P(hip=(-6,-186),lean=-3+3*i,hf=(0,HANDY),hn=(x-8,y),cf=.22,bf=-1,hd=(-2,2),**legs))
    return o
KEEP='idle run sprint jump rise fall land wallslide wallleap flip crouch crawl slide hang pullup grab_near grab_far vineswing crossing'.split()
M={k:MOVES[k] for k in KEEP}
for n,t in((1,'n'),(0,'f')):
    M['slash_'+t]=slash(n,0,0); M['cut_'+t]=slash(n,0,1); M['aslash_'+t]=slash(n,1,0); M['acut_'+t]=slash(n,1,1); M['stab_'+t]=stab(n); M['bash_'+t]=bash(n); M['guard_'+t]=guard(n); M['hangcut_'+t]=hangcut(n)
    for sh,w in((0,'sw'),(1,'sh')):
        for st in(0,1):
            M[f'sp_{w}_{t}{st}']=[over(p,n,sh,st) for p in MOVES['sprint']]; M[f'st_{w}_{t}{st}']=[over(MOVES['idle'][0],n,sh,st)]; M[f'ai_{w}_{t}{st}']=[over(MOVES['jump'][2],n,sh,st)]
# a cut thrown at a full run: the legs keep their stride, the sword arm swings over the top
def runcut(p,near,j):
    q=dict(p); ln=math.radians(p.get('lean',0)); u=lambda x,y:add(p['hip'],rot((x,y),ln)); k='hn' if near else 'hf'
    q[k]=u(*[(-62,-120),(16,-150),(80,-84),(58,-22)][j]); q['cn' if near else 'cf']=.5; q['lean']=p['lean']+[-5,0,4,5][j]; return q
for n,t in((1,'n'),(0,'f')):
    del M['cut_'+t]
    for j in range(4): M[f'rc_{t}{j}']=[runcut(p,n,j) for p in MOVES['sprint']]
M.update(ride=ride(),rideair=rideair(),hurt=hurtp)
if __name__=='__main__':
    ks=sys.argv[1:]; import nina
    C=Image.new('RGB',(1800,1500),(58,120,116)); x=y=0
    for k in ks:
        for p in M[k]:
            im,o=draw(p); im=im.resize((240,247)); C.paste(im,(x,y),im); x+=180
            if x>1620: x=0;y+=245
    C.save('prev.png')
