import numpy as np, math, sys
from PIL import Image
from scipy.ndimage import gaussian_filter, minimum_filter, maximum_filter, binary_erosion
rng=np.random.default_rng(7)
def hx(s): return np.array([[int(c[i:i+2],16) for i in (0,2,4)] for c in s.split()],float)
BARK=hx('07071a 10112a 1a1b40 272959 383a78 4f4c97 6d66b4 9489cd c4b2e2 f1dcf2')
CRY=hx('04145a 0728a0 0b47e0 1479ff 2fa8ff 6ad3ff b4f1ff ffffff')
FLE=hx('12021a 27052f 430a4c 6a116c 971c8c c43aa6 ea78c4')
PER=128
_n=rng.random((64,48))
def noise(u,v,fu,fv):           # periodic in u over PER
    a=(u/PER*fu)%fu; b=v*fv; a0=np.floor(a).astype(int); b0=np.floor(b).astype(int); fa=a-a0; fb=b-b0
    fa=fa*fa*(3-2*fa); fb=fb*fb*(3-2*fb)
    g=lambda i,j:_n[(i%fu)%64,j%48]
    return (g(a0,b0)*(1-fa)+g(a0+1,b0)*fa)*(1-fb)+(g(a0,b0+1)*(1-fa)+g(a0+1,b0+1)*fa)*fb
class C:
    def __init__(s,w,h):
        s.w,s.h=w,h; s.z=np.full((h,w),-1e3); s.m=np.zeros((h,w),int); s.val=np.zeros((h,w)); s.edge=np.zeros((h,w))
        s.n=np.zeros((h,w,3)); s.u=np.zeros((h,w)); s.v=np.zeros((h,w)); s.seed=np.zeros((h,w))
        s.Y,s.X=np.mgrid[0:h,0:w].astype(float)
    def tube(s,pts,rad,mat=1,seed=0,u0=0):
        """pts: control points (x,y,z); rad: list of radii. Catmull-Rom, drawn as overlapping spheres"""
        P=np.array(pts,float); P=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); out=[]
        for i in range(1,len(P)-2):
            t=np.linspace(0,1,40,endpoint=False)[:,None]; a,b,c,d=P[i-1:i+3]
            out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t**2+(3*b-a-3*c+d)*t**3))
        q=np.vstack(out+[P[-2][None]]); L=np.r_[0,np.cumsum(np.hypot(*np.diff(q[:,:2],axis=0).T))]
        k=np.arange(0,L[-1],.6); q=np.c_[[np.interp(k,L,q[:,j]) for j in range(3)]].T; r=np.interp(k/L[-1],np.linspace(0,1,len(rad)),rad)
        T=np.gradient(q[:,:2],axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-9
        for (x,y,z),R,(tx,ty),kk in zip(q,r,T,k): s.ball(x,y,z,R,tx,ty,kk+u0,mat,seed)
        return q,r,T
    def ball(s,x,y,z,R,tx,ty,u,mat,seed):
        x0,x1=max(0,int(x-R-1)),min(s.w,int(x+R+2)); y0,y1=max(0,int(y-R-1)),min(s.h,int(y+R+2))
        if x0>=x1 or y0>=y1: return
        S=np.s_[y0:y1,x0:x1]; dx=s.X[S]-x; dy=s.Y[S]-y; d2=dx*dx+dy*dy; ins=d2<R*R
        zz=z+np.sqrt(np.maximum(R*R-d2,0)); o=ins&(zz>s.z[S])
        if not o.any(): return
        across=(-dx*ty+dy*tx)/R
        s.z[S][o]=zz[o]; s.m[S][o]=mat; s.u[S][o]=u; s.v[S][o]=across[o]; s.seed[S][o]=seed
        nz=np.sqrt(np.maximum(1-across**2,0)); N=np.stack([-across*ty,across*tx,nz],-1); s.n[S][o]=N[o]
    def shard(s,x,y,x2,y2,w,z,off=.18,base=.22,glow=0):
        L=math.hypot(x2-x,y2-y); tx,ty=(x2-x)/L,(y2-y)/L; dx=s.X-x; dy=s.Y-y
        t=(dx*tx+dy*ty)/L; a=-dx*ty+dy*tx
        half=w*np.where(t<base,.55+.45*t/base,(1-t)/(1-base)); ins=(t>=0)&(t<=1)&(np.abs(a)<=half+.35)
        sn=a/np.maximum(half,.5); zz=z+w*.8*(1-np.abs(sn)); o=ins&(zz>s.z)
        lit=(-ty*-.5+tx*-.62)   # side normal dot light
        left=sn<off
        f=np.where(left,.60-.22*lit,.60+.22*lit)
        f=f-.10+np.where(t<base,-.16,0)+.26*t+glow; f=np.where((t>base)&(t<base+.34)&(sn>off+.25)&(sn<.8),f-.14,f)
        f=f-.13*((np.abs(sn-off)>.55)&(t>base))                # inner facet
        f=np.where(np.abs(a-off*half)<.62,.93,f)               # ridge
        f=np.where((np.abs(sn)>1-1.15/np.maximum(half,1.2))&left&(half>2.2),.86,f)
        f=np.where(t>.9,1,f)
        s.z[o]=zz[o]; s.m[o]=2; s.val[o]=np.broadcast_to(f,s.z.shape)[o]
    def render(s,outline=True,wrap=False):
        for k in('m',):
            M=getattr(s,k); M[:, 0]=0; M[:,-1]=0; M[-1]=0
        A=s.m>0; z=np.where(A,s.z,-60)
        lx,ly,lz=-.46,-.62,.64
        lam=s.n[...,0]*lx+s.n[...,1]*ly+s.n[...,2]*lz
        rim=np.clip(s.n[...,0]*.8+s.n[...,1]*.55-.45,0,1)
        g=noise(s.u,s.v*1.0+s.seed*3.7+5,16,3.2)*.6+noise(s.u+31,s.v+s.seed*2.1+9,32,6)*.4
        st=noise(s.u+17,s.v+s.seed*5.3+20,12,8)
        ao=np.clip((gaussian_filter(np.maximum(z,z[A].min() if A.any() else 0),5)-z)/16,0,1)
        b=.07+.60*np.clip(lam,0,1)**1.25+(g-.5)*.36-.5*ao
        b=np.where((lam>.66)&(st>.62),b+.27,b); b=np.where(st<.22,b-.10,b)
        val=np.where(s.m==1,b,0)
        fl=.16+.55*np.clip(lam,0,1)+(noise(s.u,s.v+s.seed+3,22,4)-.5)*.3-.5*ao
        fl=np.where((lam>.8)&(g>.55),fl+.25,fl)
        D=((s.X.astype(int)+s.Y.astype(int))%2-.5)*.035
        out=np.zeros((s.h,s.w,4))
        for m,R,v in((1,BARK,val),(3,FLE,fl),(2,CRY,s.val),(4,FLE,s.val)):
            i=np.clip(np.round((v+(D if m!=2 else 0))*(len(R)-1)),0,len(R)-1).astype(int); o=s.m==m; out[o,:3]=R[i][o]
        o=(s.m==1)&(rim>.12)&(lam<.35); out[o,:3]=out[o,:3]*.45+np.array([70,128,108])*.55     # crystal light from below
        gl=gaussian_filter((s.m==2)*1.,5); o=(s.m==1); k=np.clip(gl*1.1,0,.5)[...,None]*o[...,None]
        out[...,:3]=out[...,:3]*(1-k)+(out[...,:3]*.5+np.array([120,52,30]))*k
        # contour where something sits clearly in front
        zz=z.copy(); front=np.zeros_like(A)
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
            front|=(np.roll(zz,(dy,dx),(0,1))-zz>3.0)
        out[A&front,:3]=np.array([4,4,16])
        out[A,3]=255
        if outline:
            n=np.zeros_like(A)
            for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): n|=np.roll(A,(dy,dx),(0,1))
            n&=~A; n[0]=0; n[-1]=0; n[:,0]&=A[:,1]; n[:,-1]&=A[:,-2]; out[n]=[4,4,18,255]
        return Image.fromarray(np.clip(out,0,255).astype(np.uint8),'RGBA')

def body():
    c=C(48,PER*3)
    for ph,r,A,sd in((0,9.6,8.6,1),(math.pi,9.6,8.6,2),(math.pi*.5,4.4,14.5,3)):
        ys=np.arange(-16,PER*3+17,8.); c.tube([(24+A*math.sin(2*math.pi*y/PER+ph),y,11*math.cos(2*math.pi*y/PER+ph)*(1.15 if r<5 else 1)) for y in ys],[r],seed=sd,u0=-16*1.0)
    # texture runs along arc length; rescale so it repeats exactly once per period
    c.u=c.Y.copy()
    return c.render().crop((0,PER,48,PER*2))
def thorns():
    im=[]
    for L,w in((30,7.5),(24,6),(19,5)):
        c=C(24,36); c.shard(12,34,12+(-2 if L<25 else 1),34-L,w,0); im.append(c.render())
    s=Image.new('RGBA',(72,36)); [s.paste(i,(24*k,0)) for k,i in enumerate(im)]; return s
def root():
    c=C(280,170); X=140
    T=c.tube
    # back mass
    for i,(a,b,d) in enumerate([(70,95,-30),(205,190,-32),(110,150,-26),(170,120,-28),(140,165,-34)]):
        T([(a,-8,d),(a+(b-a)*.3,34,d),(b,70,d),(X+(a-X)*.12,120,d+4)],[10,12,11,8],seed=i)
    # rootlets gripping the ceiling
    for i,(x,l,r) in enumerate([(-1,112,8),(1,116,8),(-1,84,6),(1,88,6.5),(-1,60,5),(1,56,5)]):
        T([(X+x*24,46-i*2,4),(X+x*l*.55,24+(i%3)*5,6),(X+x*l*.86,8,5),(X+x*l,-6,2)],[r*1.35,r,r*.7,r*.42],seed=10+i)
    # the knot: loops that cross in front
    T([(84,-8,6),(70,30,14),(88,66,20),(134,74,22),(182,58,16),(196,26,8),(176,-8,2)],[9,12,13.5,13.5,12,11,9],seed=21)
    T([(200,-8,12),(206,36,14),(176,84,18),(132,98,24),(98,86,16),(92,54,2),(118,24,-6)],[9,12,13,14,12,10,8],seed=22)
    T([(128,-8,16),(112,24,24),(124,52,28),(160,68,24),(178,100,14),(160,134,8),(142,142,-6)],[10,12.5,13,13,12,10,7],seed=23)
    T([(150,-8,14),(166,22,24),(150,46,30),(112,64,24),(92,102,14),(112,136,10),(138,146,2)],[9,11.5,12.5,12,11.5,10,7],seed=24)
    T([(66,20,10),(58,52,8),(74,84,6),(104,112,12),(140,122,20),(170,110,14)],[4,5,5.5,6,6,4],seed=25)
    T([(214,14,10),(222,50,8),(204,86,8),(176,108,14)],[4,5,5.5,5],seed=26)
    for a in [(66,70,40,92,10,4),(208,66,238,86,10,4),(88,112,68,140,9,2),(186,112,210,138,9.5,3),(112,12,106,58,10,40),(176,8,184,60,12,42),(34,12,24,40,7,20),(248,12,258,42,7.5,20),(140,-6,142,36,9,42)]:
        c.shard(*a[:4],a[4],a[5])
    return c.render()
def head(o):
    """o = 0 closed .. 1 wide open. Faces right; neck pivot at (34,100). The upper jaw is the hook, the lower one is shorter."""
    W,H=214,200; c=C(W,H); hx_,hy=64,102
    def tr(sg,deg):
        th=math.radians(deg); co,si=math.cos(th),math.sin(th)
        def f(x,y,z=0): return (hx_+x*co-y*si,hy-sg*(x*si+y*co),z)     # x along the bite line, y away from it
        return f
    U=tr(1,-9+45*o); D=tr(-1,-7+37*o)
    # throat: a dark membrane stretched between the jaws, with a few folds
    tu,td=math.radians(4+33*o),math.radians(4+27*o); reach=60+6*o
    ang=np.arctan2(hy-c.Y,c.X-hx_+14); rad=np.hypot(c.X-hx_+14,c.Y-hy)
    lim=(reach-20*np.cos((ang-(tu-td)/2)*1.6)*o); ins=(ang<tu*.95+.12)&(ang>-td*.95-.12)&(rad<lim)
    k=rad/reach; fold=np.sin(ang*13+np.sin(rad/7)*.7)
    c.z[ins]=-40; c.m[ins]=4; c.val[ins]=(.02+.34*k**1.6+.13*k*fold+.12*((rad>lim-3)))[ins]
    if o>.1:
        L=22+58*o; b=math.sin(o*3)*7
        c.tube([(hx_-6,hy+2,-12),(hx_+L*.35,hy+b,-7),(hx_+L*.7,hy-b*.4,-6),(hx_+L,hy,-5)],[8,7.5,6.5,5],mat=3,seed=30)
        c.tube([(hx_-4,hy-7,-13),(hx_+L*.4,hy+b-6,-9),(hx_+L*.75,hy+b*.2+5,-5),(hx_+L+2,hy+1,-6)],[4,3.6,3,2],mat=3,seed=31)
        c.shard(hx_+L-9,hy,hx_+L+20+34*o,hy,5.5+4.5*o,-1)
        if o>.4:
            c.shard(hx_+L-5,hy-3,hx_+L+9,hy-13,3.4,-3); c.shard(hx_+L-5,hy+3,hx_+L+7,hy+13,3.4,-3)
    def jaw(f,k,zf,sd,teeth):
        F=lambda x,y,z=0: f(x*k,y*k,z)
        c.tube([F(2,5,zf-8),F(26,15,zf-5),F(58,19,zf-5),F(86,9,zf-6)],[7,7,6.5,4.5],mat=3,seed=sd+7)
        for x,y,l,w,lean in teeth:
            l*=(.6+.4*o); p=F(x,y); q=F(x+lean,y-l); c.shard(p[0],p[1],q[0],q[1],w,2+zf)
        # hooked fang: two shards end to end give the curve
        p=F(78,24); m=F(103,15); q=F(118,-9-9*o)
        c.shard(p[0],p[1],*F(112,8)[:2],10,4+zf,base=.35); p2=F(96,20); c.shard(p2[0],p2[1],q[0],q[1],8.5,7+zf,base=.3)
        c.tube([F(-26,4,zf),F(0,19,zf+4),F(28,35,zf+8),F(60,37,zf+5),F(84,26,zf+5),F(97,15,zf+3)],[12,14,14,12,9,3.5],seed=sd)
        c.tube([F(-26,-2,zf+8),F(-4,8,zf+12),F(18,22,zf+13),F(44,30,zf+13),F(66,38,zf+6),F(86,30,zf-2)],[9,10,9.5,8.5,6.5,3],seed=sd+1)
        c.tube([F(-14,16,zf+12),F(8,32,zf+13),F(26,44,zf+4),F(52,47,zf-2),F(74,36,zf+4),F(88,20,zf+8)],[4,5.5,5,4.5,4,2],seed=sd+2)
        for x,y,x2,y2,w in((2,32,-18,56,7),(26,46,16,76,9),(52,46,52,70,7),(74,36,84,54,5.5)):
            p=F(x,y-4); q=F(x2,y2); c.shard(p[0],p[1],q[0],q[1],w,-6+zf)
    jaw(D,.86,-4,50,((12,10,11,3.6,3),(27,15,19,5,5),(43,18,14,4.2,2),(57,19,21,5.4,4),(72,15,13,4,3)))
    jaw(U,1.0,0,60,((11,10,12,3.8,4),(25,15,21,5.4,6),(40,18,15,4.4,3),(54,19,24,6,6),(70,16,15,4.4,3)))
    # brow and collar tie the jaws to the body
    c.tube([(30,70,2),(48,64,14),(66,78,20),(62,98,20),(48,114,16),(34,126,4)],[5,8,9,9,8,5],seed=71)
    c.tube([(22,126,2),(30,112,18),(30,92,18),(18,78,2)],[5,7.5,7.5,5],seed=72)
    c.tube([(6,92,2),(24,93,6),(46,96,8)],[9,10,10],seed=73); c.tube([(6,109,2),(24,109,6),(46,108,8)],[9,10,10],seed=74)
    c.shard(34,74,18,52,6.5,-4)
    return c.render()
if __name__=='__main__':
    O='/home/claude/vine/'
    b=body(); b.save(O+'body.png'); thorns().save(O+'thorn.png'); r=root(); r.save(O+'root.png')
    hs=[head(i/6) for i in range(7)]; S=Image.new('RGBA',(214*7,200)); [S.paste(h,(214*i,0)) for i,h in enumerate(hs)]; S.save(O+'head.png')
    P=Image.new('RGBA',(1100,860),(40,48,92,255))
    P.alpha_composite(r.resize((560,340),0),(0,0)); bb=Image.new('RGBA',(48,384)); [bb.paste(b,(0,128*i)) for i in range(3)]
    P.alpha_composite(bb.resize((96,768),0).crop((0,0,96,768)),(580,0)); P.alpha_composite(Image.open(O+'thorn.png').resize((144,72),0),(0,360))
    for i,k in enumerate((0,3,6)): P.alpha_composite(hs[k].resize((428,400),0) if k==6 else hs[k],(700,[0,200,420][i]) if k!=6 else (660,430))
    P.save(O+'prev.png')
