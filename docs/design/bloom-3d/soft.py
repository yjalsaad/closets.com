# Catalogue pictures of the soft and table furniture: python soft.py id size samples out.webp   (python soft.py list prints the ids)
# Everything is built here from code, in centimetres: x right, y away from the viewer (fronts look to -y), z up. No model, texture or picture is loaded.
# Cushions, pillows and bed linen are inflated or dropped with Blender's cloth solver, then kept in $SOFT_CACHE.
import warnings;warnings.simplefilter('ignore')
import time;T0=time.time()
import bpy,sys,os,math,random,zlib,hashlib,numpy as np
from mathutils import Vector,Euler,Matrix
pi=math.pi;CACHE=os.environ.get('SOFT_CACHE','/tmp/soft/cache');os.makedirs(CACHE,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene

# ── materials ──
def lin(h):
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)];return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in c)+(1,)
MATS={}
def memo(f):
    def g(*a,**k):
        key=(f.__name__,a,tuple(sorted(k.items())))
        if key not in MATS:MATS[key]=f(*a,**k)
        return MATS[key]
    return g
TEX=[]
def sized(f):
    """threads and grain that would be thinner than a pixel on a large piece are drawn a little larger (see shoot)"""
    def g(*a,**k):
        m=f(*a,**k)
        for n in m.node_tree.nodes:
            q=n.inputs.get('Scale')
            if q and q.name=='Scale' and n.type!='VECT_MATH':v=q.default_value;(max(v)>20 if n.type=='MAPPING' else v>20) and TEX.append((q,tuple(v) if n.type=='MAPPING' else v))
        return m
    g.__name__=f.__name__;return g
class G:                                                                       # a short way to write shader nodes
    def __init__(s,name):
        s.m=bpy.data.materials.new(name);s.m.use_nodes=True;T=s.m.node_tree;s.N,s.L,s.b=T.nodes,T.links,T.nodes['Principled BSDF'];s.co=s.N.new('ShaderNodeTexCoord').outputs['Object']
    def put(s,i,v):
        if hasattr(v,'links') and hasattr(v,'node'):s.L.new(v,i)
        else:i.default_value=v
    def set(s,**k):
        for n,v in k.items():s.put(s.b.inputs[n.replace('_',' ')],v)
        return s
    def shift(s):
        o=s.N.new('ShaderNodeObjectInfo').outputs['Random'];m=s.N.new('ShaderNodeVectorMath');m.operation='SCALE';m.inputs[0].default_value=(7.3,3.1,9.7);s.L.new(o,m.inputs['Scale']);a=s.N.new('ShaderNodeVectorMath');s.L.new(s.co,a.inputs[0]);s.L.new(m.outputs[0],a.inputs[1]);s.rnd=o;return a.outputs[0]
    def flat(s,v):
        """the two directions that lie in the surface, so a weave never shows contour lines"""
        q=s.N.new('ShaderNodeSeparateXYZ');s.L.new(v,q.inputs[0]);x,y,z=q.outputs;a=s.N.new('ShaderNodeVectorMath');a.operation='ABSOLUTE';s.L.new([o for o in s.N if o.type=='TEX_COORD'][0].outputs['Normal'],a.inputs[0]);q=s.N.new('ShaderNodeSeparateXYZ');s.L.new(a.outputs[0],q.inputs[0]);l,m,n=q.outputs
        cz=s.math('GREATER_THAN',n,s.math('MAXIMUM',l,m));cy=s.math('MAXIMUM',cz,s.math('GREATER_THAN',m,l));c=s.N.new('ShaderNodeCombineXYZ');s.L.new(s.math('ADD',y,s.math('MULTIPLY',cy,s.math('SUBTRACT',x,y))),c.inputs[0]);s.L.new(s.math('ADD',z,s.math('MULTIPLY',cz,s.math('SUBTRACT',y,z))),c.inputs[1]);return c.outputs[0]
    def noise(s,scale,v=None,st=(1,1,1),detail=3,dist=0,rough=.5):
        mp=s.N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=st;s.L.new(v or s.co,mp.inputs['Vector']);n=s.N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=detail;n.inputs['Distortion'].default_value=dist;n.inputs['Roughness'].default_value=rough;s.L.new(mp.outputs[0],n.inputs['Vector']);return n.outputs[0]
    def voro(s,scale,feature='F1'):
        n=s.N.new('ShaderNodeTexVoronoi');n.feature=feature;n.inputs['Scale'].default_value=scale;s.L.new(s.co,n.inputs['Vector']);return n.outputs[0]
    def wave(s,scale,ax,dist=0):
        n=s.N.new('ShaderNodeTexWave');n.bands_direction=ax;n.inputs['Scale'].default_value=scale;n.inputs['Distortion'].default_value=dist;s.L.new(s.flat(s.co),n.inputs['Vector']);return n.outputs[1]
    def math(s,op,a,b=0.,c=0.):
        n=s.N.new('ShaderNodeMath');n.operation=op
        for i,v in enumerate((a,b,c)):s.put(n.inputs[i],v)
        return n.outputs[0]
    def rng(s,v,a,b,c,d):
        n=s.N.new('ShaderNodeMapRange')
        for i,q in enumerate((v,a,b,c,d)):s.put(n.inputs[i],q)
        return n.outputs[0]
    def ramp(s,v,stops):
        n=s.N.new('ShaderNodeValToRGB');e=n.color_ramp.elements
        while len(e)<len(stops):e.new(.5)
        for q,(p,c) in zip(e,stops):q.position=p;q.color=c
        s.L.new(v,n.inputs[0]);return n.outputs[0]
    def bump(s,*hs):
        prev=None
        for h,st,dist in hs:
            n=s.N.new('ShaderNodeBump');n.inputs['Strength'].default_value=st;n.inputs['Distance'].default_value=dist;s.L.new(h,n.inputs['Height'])
            if prev:s.L.new(prev,n.inputs['Normal'])
            prev=n.outputs[0]
        s.L.new(prev,s.b.inputs['Normal']);return s
def tone(c,k):return tuple(min(1,max(0,v*k)) for v in c[:3])+(1,)
@memo
@sized
def fabric(h,kind='plain',ts=1.):
    """plain · boucle · velvet · linen · knit; ts makes the threads bigger for close pictures"""
    g=G('fab');c=lin(h);v=g.shift();f=g.noise(230/ts,v,detail=2);big=g.noise(5,v,detail=2)
    if kind=='velvet':
        k=g.math('ADD',g.math('MULTIPLY',f,.6),g.math('MULTIPLY',big,.4));g.set(Base_Color=g.ramp(k,[(.33,tone(c,.9)),(.67,tone(c,1.1))]),Roughness=.72,Sheen_Weight=.9,Sheen_Roughness=.35,Sheen_Tint=tone(c,2.2));return g.bump((f,.16,.002),(big,.08,.01)).m
    if kind=='boucle':
        w=g.voro(170/ts,'SMOOTH_F1');k=g.math('ADD',g.math('MULTIPLY',w,.9),g.math('MULTIPLY',f,.4));g.set(Base_Color=g.ramp(k,[(.2,tone(c,1.1)),(.85,tone(c,.78))]),Roughness=.95,Sheen_Weight=.35,Sheen_Roughness=.6);return g.bump((g.math('SUBTRACT',1.,w),.6,.0036*ts),(f,.4,.002*ts)).m
    if kind=='linen':
        v=g.flat(v);a=g.noise(1,v,(420/ts,28/ts,1),2);b=g.noise(1,v,(28/ts,420/ts,1),2);k=g.math('ADD',g.math('MULTIPLY',a,.5),g.math('MULTIPLY',b,.5));g.set(Base_Color=g.ramp(k,[(.36,tone(c,.76)),(.64,tone(c,1.18))]),Roughness=.92,Sheen_Weight=.25);return g.bump((k,.6,.0025*ts)).m
    if kind=='cotton':
        cr=g.noise(9,v,(1,1,1),5,.8);g.set(Base_Color=g.ramp(big,[(.3,tone(c,.95)),(.7,tone(c,1.03))]),Roughness=.9,Sheen_Weight=.2);return g.bump((cr,.55,.022),(f,.12,.001)).m
    if kind=='knit':
        w=g.math('MAXIMUM',g.wave(24/ts,'X',.4),g.wave(24/ts,'Y',.4));g.set(Base_Color=g.ramp(w,[(.3,tone(c,.8)),(1,tone(c,1.08))]),Roughness=.95,Sheen_Weight=.4);return g.bump((w,.8,.005*ts),(f,.4,.002*ts)).m
    k=g.math('ADD',g.math('MULTIPLY',f,.75),g.math('MULTIPLY',big,.25));g.set(Base_Color=g.ramp(k,[(.33,tone(c,.78)),(.67,tone(c,1.18))]),Roughness=.92,Sheen_Weight=.3,Sheen_Roughness=.5);return g.bump((f,.65,.0035*ts)).m
@memo
@sized
def hide(h,ts=1.):
    """leather: fine pebbles, soft shine, a little uneven colour"""
    g=G('leather');c=lin(h);v=g.shift();w=g.voro(230/ts,'DISTANCE_TO_EDGE');big=g.noise(4,v,detail=5);f=g.noise(120/ts,v)
    g.set(Base_Color=g.ramp(big,[(.3,tone(c,.82)),(.7,tone(c,1.14))]),Roughness=g.rng(big,.3,.7,.5,.36),Specular_IOR_Level=.45);return g.bump((g.math('MINIMUM',w,.25),.35,.0022*ts),(f,.22,.002*ts)).m
WOODS=dict(oak='#c39a68',light='#d8b88c',walnut='#6d4a33',dark='#3e2b21',teak='#a87444',ash='#dcc7a4')
@memo
def wood(kind='oak',axis=0):
    """grain along `axis`, another cut on every board"""
    g=G('wood');hx=WOODS[kind];c=lin(hx);v=g.shift();s=[10,10,10];s[axis]=.6;a=g.noise(1.5,v,s,4,1.1);s=[180,180,180];s[axis]=2.4;f=g.noise(1,v,s,3);p=g.math('PINGPONG',g.math('MULTIPLY',a,5.),1.);k=g.math('ADD',g.math('MULTIPLY',p,.55),g.math('MULTIPLY',f,.5));sp=.24
    col=g.ramp(k,[(.12,tone(c,1-sp)),(.78,tone(c,1+sp*.62))]);h=g.N.new('ShaderNodeHueSaturation');g.L.new(g.rng(g.rnd,0.,1.,.92,1.07),h.inputs['Value']);g.L.new(col,h.inputs['Color']);g.set(Base_Color=h.outputs[0],Roughness=g.rng(k,0.,1.,.52,.36),Coat_Weight=.12,Coat_Roughness=.35);return g.bump((f,.22,.0016)).m
@memo
def paint(h,rough=.42,coat=.1,metal=0.):
    g=G('paint');f=g.noise(5,detail=6);g.set(Base_Color=lin(h),Metallic=metal,Roughness=g.rng(f,.3,.7,rough-.05,rough+.06),Coat_Weight=coat,Coat_Roughness=.2);return g.bump((g.noise(420),.06,.002)).m
BLACK='#23211f'
def metal(k='black'):return dict(black=lambda:paint(BLACK,.38,0,.5),brass=lambda:paint('#c4a26c',.3,0,1.),steel=lambda:paint('#c6c7c6',.26,0,1.),white=lambda:paint('#e9e5db',.4),sand=lambda:paint('#c9bca4',.42),bronze=lambda:paint('#6f5a41',.34,0,.9),green=lambda:paint('#4f5f50',.42))[k]()
@memo
def stone(h='#ece7dd',vein='#9b9184',scale=2.2,amt=.6):
    g=G('stone');v=g.shift();n=g.noise(scale,v,(1,1.7,1),8,1.6,.55);k=g.math('ABSOLUTE',g.math('SUBTRACT',n,.5));m=g.noise(1.3,v,detail=3);k=g.math('ADD',k,g.rng(m,.4,.6,0.,.08));c,d=lin(h),lin(vein);mix=tuple(a+(b-a)*amt for a,b in zip(c,d));g.set(Base_Color=g.ramp(k,[(0,mix),(.022,tuple(a+(b-a)*.3*amt for a,b in zip(c,d))),(.08,c)]),Roughness=.2,Coat_Weight=.2,Coat_Roughness=.08);return g.m
@memo
def terrazzo(h='#e4dccd'):
    g=G('concrete');c=lin(h);f=g.noise(26,detail=8,rough=.7);g.set(Base_Color=g.ramp(f,[(.3,tone(c,.86)),(.7,tone(c,1.06))]),Roughness=.75);return g.bump((f,.25,.003)).m
@memo
def glass(h='#ffffff',rough=.0):
    g=G('glass');g.set(Base_Color=lin(h),Transmission_Weight=1.,Roughness=rough,IOR=1.45);return g.m
@memo
def mirror():
    g=G('mirror');g.set(Base_Color=(.86,.88,.87,1),Metallic=1.,Roughness=.02);return g.m
@memo
def foamm(h):
    g=G('foam');c=lin(h);w=g.voro(330);f=g.noise(160);g.set(Base_Color=g.ramp(w,[(.0,tone(c,.72)),(.5,tone(c,1.05))]),Roughness=.95,Subsurface_Weight=.25,Subsurface_Scale=.01);return g.bump((w,.8,.003),(f,.3,.002)).m
@memo
def wicker(h):
    g=G('wicker');c=lin(h);a=g.wave(26,'X');b=g.wave(26,'Y');k=g.math('MULTIPLY',a,b);g.set(Base_Color=g.ramp(k,[(.0,tone(c,.5)),(.5,tone(c,1.1))]),Roughness=.6);return g.bump((k,.9,.006)).m

# ── shapes ──
def link(o,m=None,smooth=True):
    if o.name not in S.collection.objects:S.collection.objects.link(o)
    if m:o.data.materials.append(m)
    if smooth and hasattr(o.data,'polygons'):o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
    return o
def mesh(V,F,m,loc=(0,0,0),rot=None):
    """vertices and place in centimetres, rotation in degrees"""
    me=bpy.data.meshes.new('m');me.from_pydata((np.asarray(V,float)*.01).tolist(),[],F if isinstance(F,list) else F.tolist());me.update();o=link(bpy.data.objects.new('m',me),m);place(o,loc,rot);return o
def place(o,loc,rot):
    o.location=Vector(loc)*.01
    if rot:o.rotation_euler=[math.radians(a) for a in rot]
def bev(o,w,seg=4,ang=30):
    if w:
        b=o.modifiers.new('b','BEVEL');b.width=w*.01;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=math.radians(ang)
    else:o.data.set_sharp_from_angle(angle=math.radians(50))
    n=o.modifiers.new('n','WEIGHTED_NORMAL');n.keep_sharp=True;return o
def grain(m,dims):
    """'oak' alone: the grain follows the longest side"""
    return wood(m,int(np.argmax(dims))) if isinstance(m,str) else m
def box(x,y,z,w,d,h,m,b=.35,rot=None):
    """x, y centre; z underside"""
    a=np.array([(i,j,k) for i in(-.5,.5) for j in(-.5,.5) for k in(-.5,.5)])*(w,d,h);F=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)];return bev(mesh(a,F,grain(m,(w,d,h)),(x,y,z+h/2),rot),min(b,min(w,d,h)*.45))
def lathe(P,m,x=0,y=0,z=0,v=72,rot=None):
    """P: (radius, height) from the foot to the top"""
    P=np.array(P,float);t=np.arange(v)*2*pi/v;V=np.concatenate([np.stack([r*np.cos(t),r*np.sin(t),np.full(v,h)],1) for r,h in P]);F=[]
    for j in range(len(P)-1):
        for i in range(v):k=(i+1)%v;F.append((j*v+i,j*v+k,(j+1)*v+k,(j+1)*v+i))
    F+=[tuple(range(v-1,-1,-1)),tuple((len(P)-1)*v+i for i in range(v))];return bev(mesh(V,F,m if not isinstance(m,str) else wood(m,2),(x,y,z),rot),.0)
def disc(x,y,z,r,h,m,b=.4,v=96):b=min(b,h*.49);a=np.linspace(0,pi/2,6);return lathe([(r-b+b*math.sin(t),b-b*math.cos(t)) for t in a]+[(r-b+b*math.cos(t),h-b+b*math.sin(t)) for t in a],m if not isinstance(m,str) else wood(m,0),x,y,z,v)
def rod(a,b,r,m,r2=None,flat=1.):
    """round bar from a to b; r at a, r2 at b"""
    a,b=Vector(a),Vector(b);q=b-a;L=q.length;r2=r if r2 is None else r2;e=min(r,r2)*.25;o=lathe([(r-e,0),(r-e*.3,e*.3),(r,e),(r2,L-e),(r2-e*.3,L-e*.3),(r2-e,L)],m if not isinstance(m,str) else wood(m,2),v=32);o.location=a*.01;o.rotation_euler=q.to_track_quat('Z','Y').to_euler();o.scale=(1,flat,1);return o
def beam(a,b,w,t,m,bv=.4,up='Y'):
    """flat board from a to b"""
    a,b=Vector(a),Vector(b);q=b-a;o=box(0,0,0,w,t,q.length,m,bv);o.location=(a+b)/2*.01;o.rotation_euler=q.to_track_quat('Z',up).to_euler();return o
def spline(P,closed=False,n=12):
    """a smooth line through the points"""
    P=[np.array(p,float) for p in P];k=len(P);R=[]
    for i in range(k if closed else k-1):
        g=(lambda j:P[j%k]) if closed else (lambda j:P[min(max(j,0),k-1)]);a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for s in range(n):t=s/n;R.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return R if closed else R+[P[-1]]
def corner(P,r,closed=False,n=7):
    """a bent tube: straight parts with round corners"""
    P=[np.array(p,float) for p in P];k=len(P);R=[]
    for i in range(k):
        if not closed and i in(0,k-1):R.append(P[i]);continue
        a,b,c=P[i-1],P[i],P[(i+1)%k];u,v=(a-b),(c-b);lu,lv=np.linalg.norm(u),np.linalg.norm(v);q=min(r,lu*.49,lv*.49);p0,p1=b+u/lu*q,b+v/lv*q
        for s in range(n+1):t=s/n;R.append((1-t)**2*p0+2*t*(1-t)*b+t*t*p1)
    return R
def tube(P,r,m,closed=False):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';sp=c.splines.new('POLY');sp.points.add(len(P)-1);sp.points.foreach_set('co',np.concatenate([np.array(P,float)*.01,np.ones((len(P),1))],1).ravel());sp.use_cyclic_u=closed;sp.use_smooth=True;c.bevel_depth=r*.01;c.bevel_resolution=5;c.use_fill_caps=True
    return link(bpy.data.objects.new('t',c),m if not isinstance(m,str) else wood(m,0),False)
def superellipse(w,d,n=2.,k=96):
    t=np.arange(k)*2*pi/k;c,s=np.cos(t),np.sin(t);return np.stack([w/2*np.sign(c)*abs(c)**(2/n),d/2*np.sign(s)*abs(s)**(2/n)],1)
def rrect(w,d,r,k=9):
    P=[]
    for cx,cy,a in((1,1,0),(-1,1,90),(-1,-1,180),(1,-1,270)):
        for i in range(k):t=math.radians(a+90*i/(k-1));P.append((cx*(w/2-r)+r*math.cos(t),cy*(d/2-r)+r*math.sin(t)))
    return np.array(P)
def slab(P,x,y,z,h,m,b=.5,rot=None,taper=1.):
    """a flat outline with thickness; taper < 1 undercuts the lower edge"""
    P=np.asarray(P);n=len(P);V=np.concatenate([np.c_[P*taper,np.zeros(n)],np.c_[P,np.full(n,h)]]);F=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)];o=mesh(V,F,wood(m,0) if isinstance(m,str) else m,(x,y,z),rot);return bev(o,min(b,h*.45),4,40)

# ── cloth ──
def step(o,frames,setup,colliders=(),drop=0):
    c=o.modifiers.new('c','CLOTH');s=c.settings;setup(c,s);c.point_cache.frame_end=frames;S.frame_end=frames
    if not drop:s.effector_weights.gravity=0
    for f in range(1,frames+1):S.frame_set(f)
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data;a=np.empty(len(e.vertices)*3,'f');e.vertices.foreach_get('co',a);o.modifiers.remove(c);S.frame_set(1);return a.reshape(-1,3)*100
def kept(key,make):
    p=f"{CACHE}/{hashlib.md5(repr(key).encode()).hexdigest()[:14]}.npy"
    if os.path.exists(p):return np.load(p)
    a=make();np.save(p,a);return a
def axis1(a,r,cell):
    n=max(2,int(math.ceil(2*(a-r)/cell)));e=np.linspace(0,r,max(3,int(r/cell*1.6)+2));i=np.linspace(-(a-r),a-r,n+1);return np.concatenate([-a+e[:-1],i,(a-e[:-1])[::-1]])
def shell(a,b,c,r,cell):
    """the skin of a box as one welded grid, before rounding"""
    X,Y,Z=(axis1(q,r,cell) for q in(a,b,c));Q=[];F=[];n=0
    for ax,U,V in((0,Y,Z),(1,X,Z),(2,X,Y)):
        for sg in(-1,1):
            u,v=np.meshgrid(U,V,indexing='ij');w=np.full_like(u,sg*(a,b,c)[ax]);q=np.stack([w,u,v] if ax==0 else [u,w,v] if ax==1 else [u,v,w],-1).reshape(-1,3);nu,nv=len(U),len(V);i=np.arange(nu*nv).reshape(nu,nv);f=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4)
            if (sg>0)==(ax==1):f=f[:,::-1]
            Q.append(q);F.append(f+n);n+=len(q)
    Q=np.concatenate(Q);F=np.concatenate(F);_,ix,inv=np.unique(np.round(Q*1000).astype(int),axis=0,return_index=True,return_inverse=True);return Q[ix],inv.reshape(-1)[F]
def ripple(P,amp,seed,size):
    """soft unevenness of a filled cover"""
    R=np.random.RandomState(seed);d=np.zeros(len(P))
    for i in range(7):k=R.normal(size=3);k*=2*pi/(size*R.uniform(.5,1.6))/np.linalg.norm(k);d+=np.sin(P@k+R.uniform(0,6.3)+.8*np.sin(P@k[::-1]*.7))/7
    return d*amp*1.6
SEED=[0]
def cush(x,y,z,w,d,h,m,r=None,crown=None,belly=None,pipe=None,rot=None,sim=0,cell=None,warp=None,relief=None,rip=.25,both=True,pucker=0,pr=.42,flat=.15):
    """padded block. crown: how much the top rises, belly: how much the sides swell, sim: 0 drawn, 1 full, 2 loose and creased. pipe: material of the cord on the seams, warp: bends the finished block, relief: f(x,y,z) in/out"""
    SEED[0]+=1;sd=SEED[0];r=min(r if r is not None else min(w,d,h)*.28,min(w,d,h)*.49);a,b,c=w/2,d/2,h/2;big=max(w,d,h);cell=cell or max(1.3,min(3.2,big/46));Q,F=shell(a,b,c,r,cell);A=np.array([a,b,c]);crown=(min(w,d)*.045+1.1*(sim==1)) if crown is None else crown;belly=crown*.5 if belly is None else belly
    core=np.clip(Q,-(A-r),A-r);n=Q-core;n/=np.linalg.norm(n,axis=1)[:,None];P=core+n*r;f=lambda t:1-abs(t)**2.6;U=P/A
    if sim==2:
        def go():
            o=mesh(P,F,None)
            def st(c_,s):
                s.quality=5;s.mass=.25;s.use_pressure=True;s.uniform_pressure_force=9 if sim==1 else 5;s.tension_stiffness=s.compression_stiffness=18;s.shear_stiffness=6;s.bending_stiffness=1.2 if sim==1 else .4;s.shrink_min=-.012 if sim==1 else -.04;s.air_damping=3;c_.collision_settings.use_collision=False
            V=step(o,34,st);bpy.data.objects.remove(o);lo,hi=V.min(0),V.max(0);return (V-(lo+hi)/2)*(2*a/(hi-lo)[0],2*b/(hi-lo)[1],1)
        P=kept(('c2',sim,round(w,1),round(d,1),round(h,1),round(r,2),round(cell,2),sd%3 if sim else 0),go);U=P/A;P[:,2]=np.maximum(P[:,2],-c)
    else:
        g=np.stack([np.sign(U[:,0])*f(U[:,1])*f(U[:,2])*abs(U[:,0])**4*belly,np.sign(U[:,1])*f(U[:,0])*f(U[:,2])*abs(U[:,1])**4*belly,np.where(U[:,2]>0,1,-flat)*f(U[:,0])*f(U[:,1])*abs(U[:,2])**4*crown],1);P=P+g
        if sim==1 or pucker:
            pk=pucker or .16;R=np.random.RandomState(sd);ph=R.uniform(0,6,4);top=abs(U[:,2])>.5
            for i in(0,1):e=A[i]-abs(P[:,i]);s=P[:,1-i];P[:,2]+=np.where(top,np.sign(U[:,2])*pk*np.sin(s*1.05+ph[i]+1.7*np.sin(s*.31+ph[i+2]))*np.exp(-np.maximum(e-1,0)/3.2)*np.clip(e/2,0,1),0)
        if rip:P=P+n*(ripple(P,rip,sd,max(14,big*.28)))[:,None]
    if relief:P=P+n*np.array([relief(*p,*q) for p,q in zip(P,n)])[:,None]
    ring=[]
    if pipe:
        for s in((1,-1) if both else (1,)):
            i=np.where((abs(Q[:,2]-s*c)<1e-4)&((abs(abs(Q[:,0])-a)<1e-4)|(abs(abs(Q[:,1])-b)<1e-4)))[0];i=i[np.argsort(np.arctan2(Q[i,1]/b,Q[i,0]/a))];ring.append(P[i]+(P[i]-np.array([0,0,0]))*0+n[i]*pr*.35)
    if warp:P=warp(P);ring=[warp(q) for q in ring]
    o=mesh(P,F,m,(x,y,z+c),rot);s=o.modifiers.new('s','SUBSURF');s.levels=0;s.render_levels=1
    for q in ring:t=tube(q,pr,pipe,True);place(t,(x,y,z+c),rot)
    return o
def pillow(x,y,z,w,h,t,m,rot=(75,0,0),pipe=None,plump=1.):
    """a loose cushion with a knife edge; lies in its own x, y before it is turned; x, y, z is its middle"""
    SEED[0]+=1;k=SEED[0]%4;n=int(max(18,min(34,w/1.7)));X=np.linspace(-1,1,n+1);u,v=np.meshgrid(X,X,indexing='ij');e=(1-u**2)*(1-v**2);N=(n+1)**2;top=np.stack([u*w/2,v*h/2,.6*e],-1).reshape(-1,3);bot=top*(1,1,-1);i=np.arange(N).reshape(n+1,n+1);edge=(abs(top[:,0])>w/2-1e-6)|(abs(top[:,1])>h/2-1e-6);mp=np.where(edge,np.arange(N),0);inn=np.where(~edge)[0];mp[inn]=N+np.arange(len(inn));V=np.concatenate([top,bot[inn]]);f=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4);F=np.concatenate([f,mp[f][:,::-1]])
    def go():
        W=V+np.random.RandomState(k+3).normal(size=V.shape)*(0,0,.12);o=mesh(W,F,None)
        def st(c_,s):s.quality=6;s.mass=.2;s.use_pressure=True;s.uniform_pressure_force=7*plump;s.tension_stiffness=s.compression_stiffness=14;s.shear_stiffness=4;s.bending_stiffness=.12;s.shrink_min=-.04;s.air_damping=3;c_.collision_settings.use_collision=False
        P=step(o,40,st);bpy.data.objects.remove(o);P-=(P.max(0)+P.min(0))/2;return P*np.array([w,h,t])/np.ptp(P,axis=0)
    P=kept(('p2',round(w,1),round(h,1),round(t,1),k,n,plump),go);o=mesh(P,F,m,(x,y,z),rot);s=o.modifiers.new('s','SUBSURF');s.levels=0;s.render_levels=2
    if pipe:
        j=np.where(edge)[0];j=j[np.argsort(np.arctan2(top[j,1]/h,top[j,0]/w))];place(tube(P[j],.38,pipe,True),(x,y,z),rot)
    return o
def drape(w,l,at,solids,m,thick=1.6,cell=2.6,key='',frames=70,rot=0,stiff=.6,wob=.5,seed=1):
    """a cloth of w × l centimetres dropped at `at` over boxes (x0,y0,z0,x1,y1,z1)"""
    nx,ny=int(w/cell),int(l/cell);u,v=np.meshgrid(np.linspace(-w/2,w/2,nx+1),np.linspace(-l/2,l/2,ny+1),indexing='ij');V=np.stack([u,v,0*u],-1).reshape(-1,3);V[:,2]+=ripple(V,wob,seed,60);i=np.arange(len(V)).reshape(nx+1,ny+1);F=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4);c,s=math.cos(math.radians(rot)),math.sin(math.radians(rot));V=V@np.array([[c,s,0],[-s,c,0],[0,0,1]])+np.array(at)
    def go():
        cs=[]
        for x0,y0,z0,x1,y1,z1 in list(solids)+[(-600,-600,-20,600,600,0)]:
            o=box((x0+x1)/2,(y0+y1)/2,z0,x1-x0,y1-y0,z1-z0,None,3);o.modifiers.new('col','COLLISION');o.collision.thickness_outer=.008;o.collision.cloth_friction=12;cs.append(o)
        o=mesh(V,F,None)
        def st(c_,q):q.quality=7;q.mass=.35;q.tension_stiffness=q.compression_stiffness=20;q.shear_stiffness=8;q.bending_stiffness=stiff;q.air_damping=2;c_.collision_settings.distance_min=.006;c_.collision_settings.collision_quality=3;c_.collision_settings.use_self_collision=False
        P=step(o,frames,st,drop=1)
        for q in cs+[o]:bpy.data.objects.remove(q)
        return P
    P=kept(('d',w,l,tuple(at),tuple(map(tuple,solids)),cell,frames,rot,stiff,wob,seed,key),go);o=mesh(P,F,m);a=o.modifiers.new('a','SMOOTH');a.iterations=2;a.factor=.4;q=o.modifiers.new('t','SOLIDIFY');q.thickness=thick*.01;q.offset=1;b=o.modifiers.new('b','BEVEL');b.width=thick*.004;b.segments=3;b.limit_method='ANGLE';b.angle_limit=1.;s=o.modifiers.new('s','SUBSURF');s.levels=0;s.render_levels=1;return o
def bend(R,axis='y'):
    """bends a wide block round a post R cm in front of it (negative: behind it)"""
    def f(P):a=P[:,0]/R;q=R+P[:,1];return np.stack([q*np.sin(a),q*np.cos(a)-R,P[:,2]],1)
    return f
class grp:
    """with grp(x,y,rot): everything made inside is moved as one piece"""
    def __init__(s,x=0,y=0,rot=0,z=0,k=1.):s.a=(x,y,z,rot,k)
    def __enter__(s):s.old=set(S.objects);return s
    def __exit__(s,*e):
        x,y,z,r,k=s.a;p=bpy.data.objects.new('g',None);S.collection.objects.link(p)
        for o in set(S.objects)-s.old-{p}:
            if not o.parent:o.parent=p
        s.p=p;p.location=Vector((x,y,z))*.01;p.rotation_euler=(0,0,math.radians(r));p.scale=(k,k,k)

# ── small things that show scale ──
def vase(x,y,z,h,m,k=0):
    P=[[(.3,0),(.46,.05),(.58,.32),(.5,.6),(.22,.8),(.19,.9),(.25,1)],[(.34,0),(.38,.03),(.36,.5),(.3,.93),(.31,1)],[(.2,0),(.5,.14),(.6,.42),(.5,.7),(.3,.88),(.32,1)]][k];Q=spline([(a*h*.62,b*h) for a,b in P],n=8);i=[(max(.2,a-.35),b) for a,b in Q[::-1] if b>h*.5];lathe(Q+[(Q[-1][0]-.18,h+.1)]+i,m,x,y,z)
def book(x,y,z,w,d,t,h,rot=0):
    with grp(x,y,rot,z):box(0,0,.25,w-.6,d-.5,t-.5,fabric('#efe8d8'),.05);box(0,0,0,w,d,.25,paint(h,.6),.05);box(0,0,t-.25,w,d,.25,paint(h,.6),.05);box(-w/2+.1,0,0,.25,d,t,paint(h,.6),.1)
def twig(x,y,z,h,n=5,seed=1,spread=.4,lf=3.4):
    R=random.Random(seed);gm=paint('#5f7052',.5);bm=paint('#6b5541',.7);V=[];F=[]
    for i in range(n):
        a=i*2.4+R.uniform(-.3,.3);p=Vector((x,y,z-h*.15));d=Vector((math.cos(a)*spread*R.uniform(.4,1),math.sin(a)*spread*R.uniform(.4,1),1)).normalized();P=[p[:]];st=9;L=h*R.uniform(.8,1.1)
        for s in range(st):
            q=p+d*L/st
            if s>2:
                for sd in(-1,1):
                    u=lf*R.uniform(.7,1.2);M=Euler((R.uniform(-.6,.7),R.uniform(-.6,.6),a+sd*R.uniform(.7,1.6))).to_matrix();b=len(V);V+=[tuple(p.lerp(q,R.random())+M@Vector(c)*u) for c in((0,0,0),(.24,.35,.05),(.17,.75,.05),(0,1,0),(-.17,.75,.05),(-.24,.35,.05),(0,.5,-.03))];F+=[(b,b+1,b+6),(b+1,b+2,b+6),(b+2,b+3,b+6),(b+3,b+4,b+6),(b+4,b+5,b+6),(b+5,b,b+6)]
            P.append(q[:]);p=q;d=(d+Vector((R.uniform(-.1,.1),R.uniform(-.1,.1),-.05))).normalized()
        tube(P,.16,bm)
    o=mesh(V,F,gm);s=o.modifiers.new('s','SUBSURF');s.levels=0;s.render_levels=1
def bowl(x,y,z,r,m):lathe([(r*.4,0),(r*.7,.8),(r*.92,3),(r,5.4),(r-.5,5.4),(r*.86,3.2),(r*.6,1.4),(r*.2,1.1)],m,x,y,z)
def cup(x,y,z,m):lathe([(2.4,0),(3.2,.6),(3.8,4),(4,7),(3.7,7),(3.4,3.5),(2.6,1.2),(.5,1)],m,x,y,z)

#<<P
# ── parts of furniture ──
PRODUCTS={}
def product(i):
    def f(g):PRODUCTS[i]=g;return g
    return f
def upright(x,y,z,w,h,t,m,lean=10,**k):
    """a back cushion standing on z, leaning back"""
    c=math.cos(math.radians(lean));return cush(x,y,z+h/2*c-t/2,w,h,t,m,rot=(90-lean,0,k.pop('turn',0)),**k)
def round_(a,b,k=1.):
    """warps a square block to a round one"""
    def f(P):u,v=np.clip(P[:,0]/a,-1.2,1.2),np.clip(P[:,1]/b,-1.2,1.2);return np.stack([P[:,0]*np.sqrt(1-k*v*v/2),P[:,1]*np.sqrt(1-k*u*u/2),P[:,2]],1)
    return f
def legs(w,d,h,m,r=2.2,r2=1.3,sx=0,sy=0,y=0,x=0,top=0):
    for i in(-1,1):
        for j in(-1,1):rod((x+i*(w/2+sx),y+j*(d/2+sy),0),(x+i*w/2,y+j*d/2,h+top),r2,m,r)
def bedding(w,l,z,y0,cover,m2,fold=True,throw=None,seed=1,over=30,solid=None,foot=8):
    """duvet over a mattress whose top is z and whose head end is at y0 (the bed runs to -y)"""
    s=[(-w/2,y0-l,z-24,w/2,y0,z)]+(solid or []);ln=l*.70+foot;drape(w+2*over,ln,(0,y0-l-foot+ln/2,z+4),s,cover,3.2,3.,seed=seed,stiff=.35,wob=1.6)
    if fold:cush(0,y0-l*.30+0,z+2.6,w+3,30,3.4,m2,r=1.6,crown=.7,rip=.5)
    if throw:drape(w+2*over+6,58,(0,y0-l+36,z+12),s+[(-w/2-2.8,y0-l-2.5,z-24,w/2+2.8,y0-l*.3,z+3.4)],throw,1.9,2.4,seed=seed+5,stiff=.25,wob=1.5)
SAND,CREAM,SAGE,GREEN,CLAY,GREIGE,CHAR,OLIVE,BLUE,CAMEL,STONE='#c9b697','#e4dbc9','#9b9f8d','#3f5446','#a8694c','#b5a994','#4a4845','#6f7257','#64747d','#a67a4e','#cfc6b6'

@product('sofas')
def _():
    m=fabric(SAGE,'linen');p=fabric('#8f9381')
    cush(0,0,13,214,88,15,m,r=3,crown=.5)
    for s in(-1,1):cush(s*99,-1,13,19,91,48,m,r=7.5,crown=1.2,belly=.8,pipe=p,both=False)
    cush(0,37,13,182,17,62,m,r=6,crown=.8)
    for s in(-1,1):
        cush(s*45,-9.5,27.5,89,71,17,m,r=4.5,sim=1,pipe=p)
        upright(s*45,18,43,87,44,19,m,14,r=5,sim=2,pipe=p)
    pillow(-68,3,64,46,46,15,fabric(CREAM,'boucle'),(68,4,14));pillow(61,-1,63,50,38,14,fabric(CLAY,'linen'),(70,0,-8))
    legs(186,68,13,'walnut',2.6,1.7,3,3)
    return dict(yaw=-28,tilt=12)

@product('armchairs')
def _():
    m=fabric(CREAM,'boucle');R=36
    cush(0,2,16,2*pi*R*.56,12,48,m,r=5.8,crown=1,belly=.6,warp=lambda P:bend(R)(P+np.stack([0*P[:,0],0*P[:,0],(P[:,2]>-10)*-10*np.clip(abs(P[:,0])/60-.35,0,1)**1.3*(P[:,2]+24)/48],1)),rip=.4)
    cush(0,-35,15,74,72,13,m,r=5,crown=.6,warp=round_(37,36,.8));cush(0,-37,28,66,66,16,m,r=6,sim=1,warp=round_(33,33,.75))
    pillow(0,-17,58,44,34,13,fabric(GREEN,'velvet'),(66,0,4))
    for a in(45,135,225,315):
        c,s=math.cos(math.radians(a)),math.sin(math.radians(a));rod((c*33,-33+s*31,0),(c*27,-33+s*26,16),1.2,'oak',2.3)
    return dict(yaw=-30,tilt=14,fill=.7)

@product('dining-chairs')
def _():
    w='oak';m=fabric(OLIVE,'linen')
    for s in(-1,1):
        rod((s*21.5,-22,0),(s*20.5,-20,45),1.2,w,1.75);P=spline([(s*20,25,0),(s*19,20,24),(s*19,19.5,45),(s*19.5,24,64),(s*20,30,80)]);tube(P,1.5,wood(w,2));beam((s*20.5,-20,41.5),(s*19,19.5,41.5),4.2,2,w,up='X')
        beam((s*21,-20.8,18),(s*19.2,20.2,18),1.9,1.5,w,up='X')
    beam((-20,-20,41.5),(20,-20,41.5),2,4.2,w);beam((-19,19.5,41.5),(19,19.5,41.5),2,4.2,w);beam((-20,0,18),(20,0,18),1.5,1.9,w)
    cush(0,-1.5,43.7,46,45,5.5,m,r=2.2,crown=1.6,warp=lambda P:np.stack([P[:,0]*(1-P[:,1]/45*.09),P[:,1],P[:,2]],1),pipe=m,both=False,pr=.25)
    cush(0,26.6,63,45,3.6,19,m,r=1.7,crown=0,belly=.8,rot=(-20,0,0),warp=bend(60))
    return dict(yaw=-34,tilt=12,fill=.76)

@product('beds')
def _():
    m=fabric(GREIGE,'plain');wt=fabric('#ece6da','cotton')
    for i in range(10):cush(-81+18*i,104,6,17.7,11,108,m,r=4.5,crown=.5,belly=.9,rip=.2)
    cush(0,111,2,186,7,113,m,r=2.5,crown=0)
    cush(0,-1,8,186,206,25,m,r=4,crown=.4,belly=.6)
    cush(0,0,27,178,198,26,wt,r=5,crown=.8,pipe=wt)
    bedding(178,198,53,98,wt,fabric('#dccfba','cotton'),throw=fabric(CAMEL,'knit'),solid=[(-93,-104,8,93,102,33)])
    for s in(-1,1):
        pillow(s*44,82,70,78,48,17,fabric('#dccfba','cotton'),(58,0,s*2));pillow(s*42,66,68,70,46,16,wt,(50,0,-s*3))
    pillow(0,46,66,62,34,14,fabric(GREEN,'velvet'),(52,0,3))
    for x in(-82,82):
        for y in(-92,92):box(x,y,0,6,6,8,'walnut')
    return dict(yaw=-33,tilt=19,fill=.82)

@product('coffee-tables')
def _():
    P=np.array([(p[0],p[1]) for p in spline([(-58,4),(-44,30),(-8,32),(30,27),(57,10),(52,-22),(18,-31),(-24,-30),(-50,-20)],True,14)])
    slab(P,0,0,33,4.4,'walnut',1.9)
    for x,y in((-34,6),(30,14),(22,-14)):lathe([(5.2,0),(5.8,.6),(6.8,20),(7.6,33.2)],wood('walnut',2),x,y,0)
    book(-20,3,37.4,30,22,2.6,'#8f9a88',14);book(-19,3,40,25,18,2.2,'#d8cdb8',4);bowl(-19,3,42.2,7,terrazzo('#efe7d9'));vase(24,6,37.4,20,terrazzo('#b98267'),2);twig(24,6,57,26,4,3,.45)
    return dict(yaw=-24,tilt=19)

@product('office-chairs')
def _():
    m=fabric(SAGE,'plain');k=metal('black');al=metal('steel')
    for i in range(5):
        a=math.radians(72*i+20);c,s=math.cos(a),math.sin(a);beam((c*3,s*3,10.5),(c*31,s*31,7.6),4.6,2.6,al,1.2);rod((c*30,s*30,5),(c*30,s*30,8),.9,k)
        t=a+1.1+i
        for q in(-1.5,1.5):rod((c*30+math.cos(t)*q-math.cos(t)*1.05+math.sin(t)*1.6,s*30+math.sin(t)*q-math.sin(t)*1.05-math.cos(t)*1.6,2.9),(c*30+math.cos(t)*q+math.cos(t)*1.05+math.sin(t)*1.6,s*30+math.sin(t)*q+math.sin(t)*1.05-math.cos(t)*1.6,2.9),2.9,k)
    lathe([(5,7),(5,12),(3,14),(2.9,26),(2,26.2),(2,40)],k);box(0,2,38,24,28,4,k,1.5)
    cush(0,-1,42,51,49,8.5,m,r=3.8,crown=1.8,warp=lambda P:np.stack([P[:,0]*(1-abs(P[:,1]/60)**2*.25),P[:,1],P[:,2]-np.clip(-P[:,1]-15,0,9)**2*.03+np.clip(P[:,1]-14,0,20)**2*.02],1),pipe=m,both=False)
    tube(spline([(0,10,39),(0,24,40),(0,32,50),(0,32.5,66),(0,33,80)]),1.9,al)
    b=bend(52);cush(0,27,56,46,6.5,50,m,r=3,crown=.6,belly=1.2,rot=(-9,0,0),warp=lambda P:b(np.stack([P[:,0]*(1-np.clip(abs(P[:,2]/25)-.4,0,1)**2*.3),P[:,1]-2.2*np.cos((P[:,2]+10)/26*pi),P[:,2]],1)))
    for s in(-1,1):tube(corner([(s*14,4,40.5),(s*29,4,42),(s*29,2,65)],6),1.4,al);cush(s*29,-2,64.5,7.5,27,3,paint('#33312e',.6,0),r=1.4,crown=.4)
    return dict(yaw=-38,tilt=11,fill=.79)

def plate(x,y,z,r,m):lathe([(r*.55,0),(r*.6,.5),(r*.95,1.6),(r,1.9),(r*.93,1.9),(r*.58,.9),(.5,.8)],m,x,y,z)
def reeds(r,n,dep=.9,rx=1.,ry=1.):
    t=np.arange(n*9)*2*pi/(n*9);q=r-dep+dep*abs(np.sin(n*t/2));return np.stack([q*np.cos(t)*rx,q*np.sin(t)*ry],1)
def folded(x,y,z,w,d,ms,h=4.4,rot=0):
    with grp(x,y,rot,z):
        for i,m in enumerate(ms):cush((i%2)*.6-.3,(i%3)*.5-.5,i*h*.97,w-i*.4,d-(i%2)*.8,h,m,r=h*.48,crown=.3,belly=.3,rip=.35)
def curtain(x,y,z,w,h,m,n=7,amp=4,rot=0):
    u,v=np.meshgrid(np.linspace(0,1,n*14),np.linspace(0,1,16),indexing='ij');V=np.stack([(u-.5)*w,amp*np.sin(u*n*2*pi)*(.55+.45*(1-v))+1.2*np.sin(u*n*pi+v*3),v*h],-1).reshape(-1,3);i=np.arange(len(V)).reshape(u.shape);F=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4);o=mesh(V,F,m,(x,y,z),(0,0,rot));q=o.modifiers.new('t','SOLIDIFY');q.thickness=.004;return o
def arch(w,h,n=40):t=np.linspace(0,pi,n);return np.concatenate([[(-w/2,0),(w/2,0)],np.stack([w/2*np.cos(t),h-w/2+w/2*np.sin(t)],1)])
def shell_chair(m,leg='black',arms=False):
    """visitor chair: padded seat and back on a bent steel frame, for meeting rooms"""
    k=metal(leg)
    for s in(-1,1):
        tube(corner([(s*21,18,47),(s*23,22,1.2),(s*23,-23,1.2),(s*21,-19,44)],6),1.15,k)
        if arms:tube(corner([(s*21,18,44),(s*26,14,66),(s*26,-14,66),(s*21,-19,43)],5),1.1,k);cush(s*26,-1,66.4,4.2,24,2.4,wood('walnut',1),r=1.1,crown=.2,rip=0)
    tube([(-21,-19,43),(21,-19,43)],1.05,k);tube([(-21,18,45),(21,18,45)],1.05,k);b=bend(58)
    cush(0,-1,44.5,47,46,6.5,m,r=3,crown=1.4,pipe=m,both=False,pr=.25,warp=lambda P:np.stack([P[:,0]*(1-np.clip(abs(P[:,1])/23-.5,0,1)**2*.2),P[:,1],P[:,2]-np.clip(-P[:,1]-14,0,9)**2*.03],1))
    for s in(-1,1):tube(spline([(s*14,17,45),(s*14,24,52),(s*14,27,70)]),1.,k)
    cush(0,25.5,56,46,5,33,m,r=2.4,crown=.3,belly=1.,rot=(-11,0,0),warp=lambda P:b(np.stack([P[:,0]*(1-np.clip(P[:,2]/16.5-.2,0,1)**2*.14),P[:,1],P[:,2]],1)))

@product('sectional-sofas')
def _():
    m=fabric(SAND,'boucle');k=paint('#3a332c',.6,0);p=fabric('#bda988')
    box(0,2,0,262,78,7,k);box(92,-48,0,72,134,7,k)
    cush(-1,0,6,278,96,19,m,r=5,crown=.4);cush(92,-86,6,92,84,19,m,r=5,crown=.4)
    cush(-129,-1,6,24,94,52,m,r=9,crown=1.2,belly=1);cush(0,40,6,278,17,60,m,r=7,crown=.8)
    cush(-73,-9,24.5,89,78,17,m,r=6,sim=1,pipe=p);cush(12,-9,24.5,81,78,17,m,r=6,sim=1,pipe=p);cush(95,-47,24.5,84,154,17,m,r=6,sim=1,pipe=p)
    for x,w in((-73,86),(12,82),(94,82)):upright(x,20,41,w,42,19,m,15,r=6,sim=2)
    pillow(-92,4,61,48,48,15,fabric(CLAY,'linen'),(68,2,14));pillow(70,3,59,54,36,14,fabric('#e8dfcf','linen'),(66,0,-6));pillow(104,1,60,44,44,14,fabric(OLIVE,'velvet'),(66,3,-12))
    return dict(yaw=-24,tilt=20,fill=.84)

@product('sofa-beds')
def _():
    m=fabric('#7f8c91','linen');wt=fabric('#ece6da','cotton')
    for s in(-1,1):cush(s*87,0,7,13,94,53,m,r=5,crown=.7,pipe=m,both=False)
    cush(0,38,7,162,17,72,m,r=6,crown=.8);cush(0,2,7,160,82,14,m,r=3,crown=.2)
    for s in(-1,1):upright(s*40,24,44,78,38,15,m,12,r=5,sim=2,pipe=m)
    box(0,-65,19,156,196,4,metal('black'),1)
    for x in(-68,68):rod((x,-155,0),(x,-155,20),1.5,metal('black'))
    for i,y in enumerate((-21,-117)):cush(0,y,23,157,95,15,wt,r=4,crown=.7,pipe=wt,pucker=.12)
    drape(182,112,(0,-122,44),[(-78.5,-164,14,78.5,26,38)],fabric('#d3c3a8','cotton'),2.8,3.,seed=4,stiff=.4,wob=1.6)
    for s in(-1,1):pillow(s*38,-2,46,66,44,15,wt,(14,0,s*3))
    for x in(-86,86):
        for y in(-40,40):rod((x,y,0),(x,y,8),1.6,'walnut',2.2)
    return dict(yaw=-32,tilt=21,fill=.82)

@product('loveseats')
def _():
    m=fabric('#48604f','velvet');b=metal('brass');n=11;R=150
    cush(0,0,17,138,76,13,m,r=5,crown=.4);cush(0,-5,29,128,68,15,m,r=6,sim=1,pipe=m,crown=3.4)
    for i in range(n):
        u=(i-(n-1)/2)/((n-1)/2);cush(u*66,32-abs(u)**4*6,17,14.4,15,62-10*abs(u)**2.5,m,r=6.6,crown=1.2,belly=.4,rot=(-5,0,-u*10),rip=.1)
    for s in(-1,1):
        for j in range(4):cush(s*(71-j*.4),19-j*14.5,17,14,14.3,43-j*2.2-(j==3)*1,m,r=6.4,crown=1.1,belly=.3,rip=.1)
    for x in(-60,60):
        for y in(-29,28):rod((x,y,0),(x,y,18),.9,b,1.5)
    pillow(-34,8,62,42,42,14,fabric('#d9c7a4','velvet'),(66,3,10))
    return dict(yaw=-27,tilt=13)

@product('recliners')
def _():
    m=hide('#9a6a45');k=metal('black')
    cush(0,0,6,58,74,24,m,r=4,crown=.4)
    for s in(-1,1):cush(s*36,-2,5,15,82,46,m,r=5,crown=.4);cush(s*36,-3,49,17,80,9,m,r=4,crown=1.6,pipe=m,both=False,pucker=.18)
    cush(0,-6,30,56,64,17,m,r=6,crown=3.2,pipe=m,sim=1,rot=(4,0,0))
    with grp(0,26,0,44):
        o=cush(0,8,-6,60,15,70,m,r=6,crown=1,rot=(-30,0,0));upright(0,-5,4,55,30,15,m,30,r=6,crown=3,sim=1,pipe=m);upright(0,11,31,56,27,17,m,30,r=7,crown=3.4,sim=1,pipe=m)
    cush(0,-64,31,56,42,10,m,r=4.5,crown=2,pipe=m,sim=1,rot=(-9,0,0))
    for s in(-1,1):beam((s*20,-30,24),(s*20,-66,31),3.2,.8,k,.2,up='X');beam((s*21,-36,31),(s*21,-60,22),3.2,.8,k,.2,up='X');beam((s*21,-60,22),(s*21,-70,32),3.2,.8,k,.2,up='X')
    box(0,0,0,58,66,6.5,k,1);rod((45,-6,30),(45,-20,35),1.1,k);rod((40,-6,30),(45.5,-6,30),1,k)
    return dict(yaw=-40,tilt=14)

@product('side-tables')
def _():
    slab(reeds(17,30,.8),-9,4,0,50,wood('walnut',2),0);disc(-9,4,50,21.5,2.4,'walnut',1.);disc(-9,4,0,18.5,2,'walnut',.6)
    s=stone('#ddcfba','#b49d80',4,.45);disc(27,-16,36,18,3,s,1.2);lathe([(12,0),(12,1),(9,2.6),(4,6),(3.2,12),(3.2,27),(5,33),(9,36)],terrazzo('#ddcfba'),27,-16,0)
    vase(-13,6,52.4,17,terrazzo('#e9e0d0'),0);twig(-13,6,69,22,4,8,.5,3);cup(27,-18,39,terrazzo('#7d8a78'));book(26,-9,39,15,11,1.8,'#a8694c',12)
    return dict(yaw=-20,tilt=13)

@product('console-tables')
def _():
    slab(rrect(150,38,14),0,0,74,4,'oak',1.4)
    for s in(-1,1):slab(reeds(12.5,22,.9,1.2,1.),s*48,0,0,74.2,wood('oak',2),0);slab(superellipse(33,28,2),s*48,0,0,2.4,'oak',.6)
    slab(rrect(76,20,3),0,0,16,2.4,'oak',.6)
    book(-8,0,18.4,28,18,2.6,'#8f9a88',6);book(-7,0,21,24,16,2.2,'#d8cdb8',-5);bowl(50,2,78,12,terrazzo('#e9e0d0'));vase(-44,3,78,30,terrazzo('#5c6b5e'),0);twig(-44,3,107,40,6,5,.5,4.2);disc(20,1,18.4,7,13,terrazzo('#b98267'),2)
    return dict(yaw=-26,tilt=10)

@product('ottomans')
def _():
    m=fabric('#b29c80','velvet');B=[(x,y) for i,y in enumerate((-21,-7,7,21)) for x in((-42,-21,0,21,42) if i%2==0 else(-31.5,-10.5,10.5,31.5))]
    def f(x,y,z,nx,ny,nz):
        if nz<.6:return 0
        d=min((x-a)**2+(y-b)**2 for a,b in B);u=(x/21+(y+21)/28)%1;v=(x/21-(y+21)/28)%1;q=min(u,1-u,v,1-v);return -3.2*math.exp(-d/9)-1.1*math.exp(-(q*16.8/1.7)**2)*(1 if abs(y)<24 and abs(x)<46 else .5)
    cush(0,0,16,110,62,24,m,r=6,crown=3.4,belly=.8,pipe=None,cell=1.05,relief=f,rip=.15);cush(0,0,14,106,58,5,m,r=1.4,crown=0)
    for x,y in B:
        lathe([(1.2,0),(1.5,.4),(.9,.9),(.1,1)],m,x,y,40.3+3.4*(1-abs(x/55)**2.6)*(1-abs(y/31)**2.6)-2.6,24)
    legs(92,46,14,'walnut',2.8,1.7,2,2)
    o=box(16,0,43.6,46,32,1.2,'oak',.4,(0,0,8))
    with grp(16,0,8,44.6):
        for s in(-1,1):box(s*22.4,0,0,1.4,32,4,'oak',.5);box(0,s*15.4,0,46,1.4,4,'oak',.5)
        cup(10,-4,.2,terrazzo('#efe7d9'));book(-9,1,.2,19,14,2,'#5c6b5e',4)
    return dict(yaw=-30,tilt=21)

def pouf(x,y,r,h,m,n,seam=.07,cap=None):
    t=np.linspace(0,1,34);T=np.arange(n*14)*2*pi/(n*14);V=[]
    for s in t:
        a=(s-.5)*pi;q=np.sign(math.cos(a))*abs(math.cos(a))**.42;zz=h/2+h/2*np.sign(math.sin(a))*abs(math.sin(a))**.75;g=1-seam*(1-abs(np.sin(n*T/2))**.45)*(1 if q>.05 else 0);V.append(np.stack([r*q*g*np.cos(T),r*q*g*np.sin(T),np.full(len(T),zz)-(.9*(1-abs(np.sin(n*T/2))**.45) if s>.6 else 0)],1))
    V=np.concatenate(V);k=len(T);F=[(j*k+i,j*k+(i+1)%k,(j+1)*k+(i+1)%k,(j+1)*k+i) for j in range(33) for i in range(k)];o=mesh(V,F,m,(x,y,0));q=o.modifiers.new('s','SUBSURF');q.levels=0;q.render_levels=1
    if cap:disc(x,y,h-.9,r*.16,1.5,cap,.7)
@product('poufs')
def _():
    c=hide('#a8764e');pouf(-17,6,29,37,c,12,.05,c);m=fabric('#e0d6c4','knit',.8);pouf(33,-14,24,28,m,14,.03,m)
    folded(-15,4,36.6,30,24,[fabric('#6f7c69','knit')],4,14)
    return dict(yaw=-18,tilt=19)

@product('bed-frames')
def _():
    w='oak'
    for s in(-1,1):box(s*83,-3,20,3.4,200,17,w,.8)
    box(0,-103,20,169,3.4,17,w,.8);box(0,-3,24,5,198,8,w,.4)
    for i in range(14):box(0,-96+i*14.2,32.2,162,7.5,2,wood('light',0),.6)
    for s in(-1,1):rod((s*82,-101,0),(s*82,-101,31),2,w,3.3);tube(spline([(s*82,99,0),(s*82,98,40),(s*82,101,75),(s*82,106,98)]),2.6,wood(w,2))
    rod((0,0,0),(0,0,25),2.2,w);tube(spline([(-86,106,98),(0,109,99.5),(86,106,98)]),2.9,w);tube(spline([(-82,99,52),(0,101,52),(82,99,52)]),1.9,w);box(0,98,20,162,3,17,w,.8)
    for i in range(17):x=-72+9*i;rod((x,99+1.8*(1-(x/82)**2),52),(x,106+2.8*(1-(x/82)**2),98),1.05,w)
    return dict(yaw=-32,tilt=22,fill=.82)

def arch_pad(x,y,z,w,h,d,m,r=3.4,crown=2.2,n=56):
    """an upholstered arch: rings that shrink from the back edge over a soft shoulder to the middle"""
    R=[(0,0),(0,d*.5)]+[(r-r*math.cos(a),d-r+r*math.sin(a)) for a in np.linspace(.12,pi/2,8)]+[(r+(w/2*.78-r)*t,d) for t in np.linspace(.08,1,14)];V=[];k=n+2+24
    for q,t in R:
        P=arch(w-2*q,h-2*q,n);b=P[0]+(P[1]-P[0])*np.linspace(0,1,14)[:,None];s=P[1]+(P[2]-P[1])*np.linspace(0,1,7)[1:-1,None];e=P[-1]+(P[0]-P[-1])*np.linspace(0,1,7)[1:-1,None];O=np.concatenate([b,s,P[2:],e]);u=q/(w/2);c=crown*(1-(1-u/.8)**2.2) if q>r*.5 else 0;V.append(np.c_[O[:,0],np.full(len(O),-t-c),O[:,1]+q])
    k=len(V[0]);V=np.concatenate(V);F=[(j*k+i,j*k+(i+1)%k,(j+1)*k+(i+1)%k,(j+1)*k+i) for j in range(len(R)-1) for i in range(k)]+[tuple((len(R)-1)*k+i for i in range(k))];V[:,1]+=ripple(V,.12,int(x)%97,30);o=mesh(V,F,m,(x,y,z));q=o.modifiers.new('s','SUBSURF');q.levels=0;q.render_levels=1
    tube([(p[0]*1.002,-.2,p[1]) for p in V[:k][:,[0,2]]],.45,m,True).location=Vector((x,y,z))*.01
@product('headboards')
def _():
    m=fabric('#b3a084','velvet')
    for x,w,h in((-71.4,45.4,102),(-24.3,48,124),(24.3,48,124),(71.4,45.4,102)):arch_pad(x,3,11,w,h,8,m);slab(arch(w-2,h-1),x,6,11,3,'walnut',.5,(90,0,0))
    box(0,3,0,188,9,11,'walnut',1)
    return dict(yaw=-24,tilt=9,fill=.8)

@product('dressing-tables')
def _():
    w='oak';box(0,0,70,112,46,2.6,w,.9);box(0,1,60,106,42,10.2,w,.6)
    for s in(-1,1):box(s*26.2,-20.4,60.7,51.6,1.8,8.8,w,.4);rod((s*26.2,-23,65),(s*26.2,-21,65),1,metal('brass'))
    legs(98,34,60,w,2,1.2,2,2)
    R=27;o=lathe([(R,0),(R+1.4,.3),(R+1.4,1.9),(R,2.2)],'oak',0,17,104,96,(82,0,0));lathe([(R-.4,2.0),(R-.5,2.4)],mirror(),0,17,104,96,(82,0,0));rod((0,18.6,72),(0,20.6,92),1.3,metal('brass'));disc(0,18.6,72.4,8,1.3,metal('brass'))
    m=fabric('#d9b9a5','velvet')
    cush(8,-46,37,40,40,9,m,r=4,sim=1,pipe=m,warp=round_(20,20));disc(8,-46,34,17,3.2,w,.8)
    for a in range(4):t=pi/4+a*pi/2;rod((8+18*math.cos(t),-46+18*math.sin(t),0),(8+13*math.cos(t),-46+13*math.sin(t),34.5),1.,w,1.6)
    vase(-41,4,72.6,15,terrazzo('#e9e0d0'),2);twig(-41,4,87,20,4,2,.5,3);disc(38,2,72.6,8,1.2,stone(),.5);rod((35,3,73.8),(35,3,83),1.9,glass('#f3dcc6',.05));rod((35,3,83),(35,3,86),1.1,metal('brass'));rod((40,1,73.8),(40,1,79),2.3,terrazzo('#b98267'))
    return dict(yaw=-24,tilt=12,card=True)

@product('dressing-mirrors')
def _():
    lean=(82,0,0);w,h=68,172
    P=arch(w,h);slab(P,0,0,0,3.4,'walnut',1.1,lean);Q=arch(w-7,h-7);o=slab(Q,0,0,0,.5,mirror(),.2,lean);o.location=Vector((0,-3.2*.995+3.5*math.cos(math.radians(82)),3.5+.5))*.01
    for s in(-1,1):beam((s*22,46,0),(s*22,17.5,104),4,2.2,'walnut',.7,up='X')
    beam((-22,41,18),(22,41,18),3.4,1.8,'walnut',.5)
    m=fabric('#d3c3a8','knit')
    vase(52,4,0,34,terrazzo('#ddd0bb'),2);twig(52,4,34,62,6,3,.35,6)
    return dict(yaw=-30,tilt=6,fill=.82,card=True)

@product('bedroom-benches')
def _():
    m=fabric('#e2d8c6','boucle');w='walnut'
    cush(0,0,37,134,43,11,m,r=5,crown=2,belly=.8,pipe=m,pucker=.14);box(0,0,33.5,122,34,4,w,.8)
    for s in(-1,1):
        for q in(-1,1):beam((s*48,q*19,0),(s*48,-q*13,34),4.6,2.4,w,.9,up='X')
        rod((s*48-2,0,18),(s*48+2,0,18),.9,metal('brass'))
    beam((-48,0,19),(48,0,19),3.4,2,w,.6)
    drape(46,96,(34,-2,54),[(-67,-21.5,34,67,21.5,50)],fabric('#8a7a5f','knit'),1.3,2.2,seed=3,stiff=.25)
    return dict(yaw=-30,tilt=14)

@product('blanket-boxes')
def _():
    w='oak';W,D,H=112,50,42
    box(0,-D/2+1.1,6,W,2.2,H,w,.5);box(0,D/2-1.1,6,W,2.2,H,w,.5)
    for s in(-1,1):box(s*(W/2-1.1),0,6,2.2,D-4.4,H,w,.5)
    box(0,0,8,W-4,D-4,1.6,w,.2);box(0,0,0,W-8,D-8,7,'dark',.4)
    for s in(-1,1):box(s*W/4,-D/2-.3,11,W/2-10,.8,H-10,w,.3)
    with grp(0,D/2-.5,0,H+5.7) as g:
        box(0,-D/2-.5,0,W+2,D+2,2.4,w,.8);cush(0,-D/2-.5,2.4,W-2,D-2,5.5,fabric('#8f9a83','linen'),r=2.4,crown=1.2,pipe=fabric('#7f8a74'),both=False)
    g.p.rotation_euler=(math.radians(-68),0,0)
    folded(-26,0,24,48,38,[fabric('#e2d8c6','knit'),fabric('#a8694c','knit'),fabric('#d3c3a8','linen'),fabric('#6f7c69','knit'),fabric('#ece6da','knit')],5);folded(27,0,24,46,38,[fabric('#8a7a5f','linen'),fabric('#ece6da','linen'),fabric('#8f9a83','knit'),fabric('#d9b9a5','knit')],5)
    return dict(yaw=-30,tilt=22)

@product('bed-footboards')
def _():
    w='walnut';wt=fabric('#ece6da','cotton');box(0,-3,14,168,3,20,w,.8)
    for s in(-1,1):tube(spline([(s*84,-4,0),(s*84,-4,30),(s*84,-5,56),(s*84,-7,72)]),2.8,wood(w,2));box(s*82,46,16,3.2,98,18,w,.8)
    tube(spline([(-87,-7,72),(0,-8.5,74),(87,-7,72)]),2.9,w)
    for i in range(6):cush(-68.5+27.4*i,-5.5,33,26.8,6,36,fabric('#c3ab8a','linen'),r=2.8,crown=.4,belly=1,rot=(3,0,0))
    cush(0,48,30,160,92,26,wt,r=5,crown=.6,pipe=wt);drape(214,86,(0,50,64),[(-80,2,20,80,94,57)],fabric('#dccfba','cotton'),3,3.,seed=7,stiff=.35,wob=1.6);drape(218,40,(0,36,74),[(-83,0,20,83,96,61)],fabric('#6f7c69','knit'),1.3,2.4,seed=9,stiff=.3)
    for s in(-1,1):rod((s*80,92,0),(s*80,92,18),2,w)
    return dict(yaw=-30,tilt=17,fill=.8)

@product('dining-tables')
def _():
    slab(rrect(210,98,26),0,0,71.5,3.6,'oak',1.6)
    for s in(-1,1):
        P=np.array([(-31,0),(31,0),(21,71.6),(-21,71.6)]);
        for q in(-1,1):beam((s*62+q*17,-q*0-26,0),(s*62-q*3,-20,71.6),9,6,'oak',1.5,up='Y');beam((s*62+q*17,26,0),(s*62-q*3,20,71.6),9,6,'oak',1.5,up='Y')
        box(s*62,0,66,12,58,5.6,'oak',1)
    beam((-60,0,67),(60,0,67),7,3,'oak',.8)
    bowl(-6,2,75.1,16,terrazzo('#e9e0d0'));vase(32,-2,75.1,26,terrazzo('#5c6b5e'),0);twig(32,-2,100,36,6,4,.5,4.4)
    for x,y in((-9,3),(-2,-2),(-3,6)):lathe([(1.2,0),(3,.8),(3.7,3.2),(3,5.6),(1,6.6),(.2,6.2)],paint('#b06a3c',.5),x,y,78.5,32)
    return dict(yaw=-28,tilt=15,fill=.8)

@product('bar-stools')
def _():
    for x,y,rt,mt in((-25,9,14,hide('#8d5f3e')),(26,-9,-16,hide('#5b6452'))):
        with grp(x,y,rt):
            k='walnut';b=metal('brass');A=[]
            for i in(-1,1):
                for j in(-1,1):rod((i*20,j*19,0),(i*13.5,j*12.5,68),1.25,k,1.9);A.append((i*17.6,j*16.6,25))
            tube(corner([A[0],A[1],A[3],A[2]],3,True),.8,b,True)
            cush(0,0,66.5,40,38,3,wood(k,0),r=1.2,crown=0,rip=0,warp=round_(20,19,.7));cush(0,0,69.3,41,39,7,mt,r=3.3,sim=1,crown=1.8,pipe=mt,both=False,warp=round_(20.5,19.5,.7))
            f=bend(20.5);cush(0,19.5,82,58,4.2,17,mt,r=2,crown=.2,belly=.7,warp=f)
            for s in(-1,1):tube(spline([(s*12,13,67),(s*13.6,17.5,76),(s*14,16.4+.6,90)]),.85,b)
    return dict(yaw=-24,tilt=10,fill=.8)

@product('dining-benches')
def _():
    w='oak';slab(rrect(160,37,7),0,0,40.4,3.2,w,1.1);m=hide('#a67a52')
    cush(0,0,43.4,152,33,4,m,r=1.9,crown=.7,pipe=m,both=False,pr=.28)
    for s in(-1,1):
        for q in(-1,1):rod((s*67,q*15,0),(s*62,q*11,41),1.5,w,2.5)
        beam((s*64.5,-13,20),(s*64.5,13,20),2.8,1.7,w,.5)
    beam((-64.5,0,20),(64.5,0,20),2.8,1.7,w,.5)
    folded(52,0,47.8,34,27,[fabric('#e2d8c6','knit')],3.4,5)
    return dict(yaw=-30,tilt=13)

@product('conference-tables')
def _():
    n=40;u=np.linspace(-1,1,n);hw=lambda t:64-13*t*t;P=np.concatenate([np.stack([u*168,-hw(u)],1),np.stack([u[::-1]*168,hw(u[::-1])],1)]);slab(P,0,0,70.5,4,'walnut',1.4)
    for s in(-1,1):
        slab(rrect(16,74,5),s*92,0,0,70.6,wood('walnut',2),.8);slab(rrect(30,88,8),s*92,0,0,2,metal('black'),.6)
    box(0,0,58,172,2.6,9,'walnut',.4);box(0,0,74.45,46,13,.5,metal('black'),.2);box(0,0,74.8,44,11.4,.35,metal('steel'),.1)
    m=fabric('#a9ab99','plain')
    for x in(-110,-37,37,110):
        with grp(x,74,2):shell_chair(m)
        with grp(x,-76,180+2):shell_chair(m)
    for x,y in((-110,44),(37,44)):disc(x,y,74.5,3.3,10,glass('#eef4f2'),.4)
    return dict(yaw=-30,tilt=22,fill=.86)

@product('meeting-tables')
def _():
    disc(0,0,70.6,62,3,stone('#ece6da','#c2b59f',1.6,.35),1.1);lathe([(29,0),(29,1),(27.5,1.8),(15,7),(9,16),(7,30),(7,48),(9.5,60),(15,68),(16,70.7)],paint('#4f5f50',.45))
    m=fabric(SAND,'plain')
    for a in(25,145,265):
        t=math.radians(a)
        with grp(math.cos(t)*71,math.sin(t)*71,a-90):shell_chair(m,'black')
    vase(4,6,73.6,18,terrazzo('#b98267'),2);twig(4,6,90,22,4,3,.5,3.2)
    return dict(yaw=-30,tilt=19,fill=.8)

@product('visitor-chairs')
def _():
    shell_chair(fabric('#64766a','plain'),'black',True);return dict(yaw=-36,tilt=12)

@product('meeting-booths')
def _():
    m=fabric('#8d9680','plain');n=fabric('#c9b697','plain');k=paint('#3a332c',.6,0)
    for s in(-1,1):
        with grp(s*66,0,-90*s):
            box(0,2,0,136,54,8,k);cush(0,-2,8,140,60,24,m,r=3,crown=.2);cush(0,33,8,142,12,132,m,r=4.5,crown=.3)
            for q in(-1,1):cush(q*70.5,8,8,9,62,132,m,r=4,crown=.2,warp=lambda P:np.stack([P[:,0],np.where(P[:,1]<0,P[:,1]*(1-np.clip((P[:,2]+10)/76,0,1)**2*.45),P[:,1]),P[:,2]],1))
            for q in(-1,1):cush(q*33,-4,32,65,55,13,n,r=4,sim=1,pipe=n);cush(q*33,24,44,64,8,50,n,r=3.4,crown=.2,belly=1.6,rot=(-6,0,0),pipe=None)
    slab(rrect(58,118,8),0,0,71,3,'oak',1);lathe([(24,0),(24,.8),(4,2.2),(3.4,4),(3.4,71)],metal('black'));cup(-8,-22,74,terrazzo('#efe7d9'));box(6,8,74,30,21,1.4,metal('steel'),.5,(0,0,80))
    return dict(yaw=-24,tilt=20,fill=.8)

@product('hotel-beds')
def _():
    m=fabric('#5b6a5d','velvet');wt=fabric('#f0ebe1','cotton');w='walnut'
    box(0,111,0,322,6,118,w,.6)
    for i in range(4):cush(-69+46*i,104.5,38,45,9,76,m,r=3.6,crown=.3,belly=1.2,rip=.15)
    for s in(-1,1):
        box(s*126,86,28,62,42,20,w,.6);box(s*126,64.6,29.5,59,.9,17,w,.3);box(s*126,64,37.5,16,1,1.2,metal('brass'),.3)
        rod((s*126,104,88),(s*126,96,88),1.1,metal('brass'));lathe([(6.5,0),(5.5,17)],paint('#f3e6cf',.7),s*126,94,82)
    cush(0,-1,6,186,204,24,fabric('#a99a84','plain'),r=3,crown=.2);box(0,-1,0,170,188,7,paint('#3a332c',.6,0));cush(0,0,29,182,200,30,wt,r=6,crown=.9,pipe=wt)
    bedding(182,200,59.6,100,wt,wt,throw=fabric('#5b6a5d','velvet'),seed=2,over=32,solid=[(-93,-103,6,93,101,30)])
    for s in(-1,1):
        pillow(s*45,84,78,78,50,18,wt,(60,0,s*2));pillow(s*44,69,75,74,48,18,wt,(52,0,-s*2))
    pillow(0,52,71,78,28,14,fabric('#c3ab8a','velvet'),(48,0,0))
    return dict(yaw=-28,tilt=18,fill=.86)

@product('hotel-headboards')
def _():
    w='walnut';box(0,6,0,300,3,128,wood('dark',0),.3)
    for i in range(38):
        x=-148+8*i
        if abs(x)>92:box(x,3.4,1,5.4,2.6,126.5,w,.7)
    m=fabric('#cdbb9e','linen')
    for i in range(3):
        for j in range(2):cush(-60+60*i,-.5,38+j*42.6,59.4,8,42,m,r=3,crown=.2,belly=1.3,rip=.15)
    box(0,2.4,1,181,3.6,36.5,w,.5);box(0,2,124.5,182,7,3,'walnut',.7)
    for s in(-1,1):
        box(s*121,-10,44,50,28,3,w,.8);box(s*121,-10,31,50,28,2.4,w,.8);box(s*121,1,31,50,3,15,w,.5);b=metal('brass')
        rod((s*110,2,100),(s*110,-8,100),.9,b)
        lathe([(5.6,0),(5.6,15)],paint('#f3e6cf',.7),s*110,-9,92);disc(s*110,-9,91,5.9,1,b,.3)
    book(-124,-12,47,20,14,2.4,'#8f9a88',8);vase(126,-10,47,16,terrazzo('#e9e0d0'),0)
    return dict(yaw=-22,tilt=8,fill=.86)

@product('hotel-luggage-racks')
def _():
    w='walnut';l=hide('#a4714a')
    for s in(-1,1):
        for q in(-1,1):o=s*24+(1.3 if q>0 else -1.3);beam((o,-q*21,.6),(o,q*21,50),2.2,3.4,w,.8,up='Y')
        rod((s*24-3.6,0,25),(s*24+3.6,0,25),.9,metal('brass'))
    for q in(-1,1):rod((-31,q*21,50),(31,q*21,50),1.8,w);rod((-25,q*14,8.6+.0),(25,q*14,8.6),1.1,w)
    for x in(-16,0,16):
        y=np.linspace(-21,21,24);Z=51.9-1.6*(1-(y/21)**2);t=np.linspace(0,1.25*pi,12);prof=[(21+2.1*math.sin(a),50+2.1*math.cos(a)) for a in t][::-1]
        pr=[(-a,b) for a,b in prof]+list(zip(y,Z+.2))+prof[::-1];V=[(x+s*3.2,a,b) for a,b in pr for s in(-1,1)];o=mesh(V,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(pr)-1)],l);k=o.modifiers.new('t','SOLIDIFY');k.thickness=.0035;k.offset=0
    c=hide('#c9b08a')
    with grp(0,0,0,52.4):
        cush(0,0,0,50,32,17,c,r=3,crown=.6,belly=.4,pipe=hide('#7a5236'),pr=.35)
        for x in(-14,14):box(x,-16.6,2,3,.8,13.5,hide('#7a5236'),.2);box(x,-17.2,9,2.2,.6,3,metal('brass'),.2);box(x,0,16.9,3,26,.9,hide('#7a5236'),.3)
        tube(corner([(-8,-3,17.4),(-8,-3,22),(8,-3,22),(8,-3,17.4)],2.4),.9,hide('#7a5236'))
    return dict(yaw=-34,tilt=14)

@product('hotel-sofas')
def _():
    m=fabric('#a58d74','velvet');b=metal('brass');f=bend(118)
    cush(0,0,15,200,74,13,m,r=5,crown=.3,warp=bend(230));cush(0,-4,27.5,182,64,15,m,r=6,sim=1,crown=3,pipe=m,warp=bend(230))
    L=258
    def wr(P):
        a=P[:,0];hs=72;t=np.sign(a);e=np.maximum(abs(a)-hs,0);R=34;th=np.minimum(e/R,1.45);st=np.maximum(e-R*1.45,0);q=P[:,1];x=t*(hs+(R+q)*np.sin(th)+st*math.cos(1.45));y=(R+q)*np.cos(th)-R-st*math.sin(1.45);z=P[:,2]-(P[:,2]>-24)*(P[:,2]+24)/50*np.clip(e/70,0,1)**1.5*15;return np.stack([x,y,z],1)
    cush(0,32,15,L,13,60,m,r=6,crown=1,belly=.8,warp=wr,pipe=None,rip=.35)
    for x in(-80,-28,28,80):
        for y in(-24,26):rod((x*.98,y-abs(x)*.12+(6 if y>0 else 0),0),(x*.98,y-abs(x)*.12+(6 if y>0 else 0),16),1.1,b,1.4)
    pillow(-58,3,62,48,48,15,fabric('#5c6b5e','velvet'),(68,2,20));pillow(60,1,60,54,34,14,fabric('#e2d8c6','linen'),(66,0,-18))
    return dict(yaw=-24,tilt=14,fill=.8)

@product('hotel-lobby-furniture')
def _():
    m=fabric('#7d8a72','plain');k=paint('#3a332c',.6,0);n=6
    disc(0,0,0,74,8,k)
    for i in range(n):
        a=2*pi/n;g=.985
        def wd(P,r0,r1,w,d):
            t=P[:,0]/w*a*g;r=(r0+r1)/2+P[:,1]/d*(r1-r0);return np.stack([r*np.sin(t),r*np.cos(t),P[:,2]],1)
        cush(0,0,8,86,54,18,m,r=3,crown=.2,warp=lambda P:wd(P,30,83,86,54),rot=(0,0,60*i));cush(0,0,25.5,86,56,15,fabric('#a9b09b','plain'),r=5,sim=1,pipe=m,warp=lambda P:wd(P,31,84,86,56),rot=(0,0,60*i))
        cush(0,0,36,44,13,46,m,r=5,crown=.6,belly=1,rot=(0,0,60*i),warp=lambda P:wd(np.stack([P[:,0],P[:,1]-(P[:,2]+23)*.12,P[:,2]],1),26,38,44,13))
    lathe([(24,0),(24,84),(22,86),(20,86),(20,83),(.5,83)],wood('walnut',2));disc(0,0,82,20,1.4,paint('#5a4a3a',.9,0));twig(0,0,88,74,11,4,.62,11)
    return dict(yaw=-24,tilt=17,fill=.82)

@product('restaurant-tables')
def _():
    slab(rrect(78,78,5),0,0,72,2.6,stone('#4f5b50','#cfd3c4',2.2,.5),.7);slab(rrect(70,70,4),0,0,69.6,2.5,'walnut',.3);k=metal('black')
    slab(rrect(46,46,8),0,0,0,2,k,.9);lathe([(9,2),(5,3.4),(3.6,6),(3.6,64),(5,66),(14,68),(14,69.7)],k)
    for s in(-1,1):
        plate(0,s*24,74.6,13,paint('#efe8da',.25,.5));plate(0,s*24,75.8,9,paint('#efe8da',.25,.5));st=metal('brass')
        for q,l in((-17,19),(17,20)):box(q,s*24,74.6,1.1,l,.35,st,.15);box(q,s*(24+l*.36*1),74.6,2.1,l*.26,.4,st,.18)
        lathe([(3.2,0),(3.2,.3),(.45,.7),(.4,8.5),(2.4,10.5),(3.7,14),(3.2,19),(3.05,19),(3.5,14),(2.2,11),(.2,9.6)],glass(),13*s,s*7,74.6)
    vase(0,0,74.6,13,terrazzo('#e9e0d0'),0);twig(0,0,87,14,3,7,.45,2.6)
    return dict(yaw=-32,tilt=20,fill=.78)

@product('restaurant-chairs')
def _():
    w='walnut';m=hide('#51604f')
    for s in(-1,1):rod((s*21,-21,0),(s*19.5,-19,44),1.15,w,1.9);tube(spline([(s*20.5,23,0),(s*19.4,20,24),(s*19.6,19,44),(s*20.9,17.6,60),(s*21.7,15,72)]),1.45,wood(w,2));beam((s*19.4,-19,41),(s*19.4,19,41),5,2.2,w,.7,up='X')
    beam((-19,-19,41),(19,-19,41),2.2,5,w,.7);beam((-19,19,41),(19,19,41),2.2,5,w,.7)
    cush(0,-1,43.2,46,44,6,m,r=2.8,crown=2.2,pipe=m,both=False,sim=1,warp=round_(23,22,.35))
    b=bend(26);cush(0,26.5,66,74,2.8,10.5,wood(w,0),r=1.3,crown=0,belly=0,rip=0,warp=lambda P:b(np.stack([P[:,0],P[:,1],P[:,2]*(1-np.clip(abs(P[:,0])/37-.45,0,1)**2*1.4)],1)))
    cush(0,24.2,66.7,42,3.4,9,m,r=1.6,crown=0,belly=1,rip=.1,warp=bend(23.8))
    return dict(yaw=-36,tilt=13)

@product('banquette-seating')
def _():
    m=hide('#4f6152');w='walnut';n=16;W=224
    box(0,6,0,W-6,46,12,wood('dark',0),.3);box(0,2,12,W,56,17,w,.6);box(0,30.5,12,W,5,98,w,.7)
    for i in(-1,0,1):cush(i*W/3,-3,29,W/3-.4,56,14,m,r=5,sim=1,crown=2.6,pipe=m)
    for i in range(n):cush((i-(n-1)/2)*W/n,20.5,44,W/n-.1,12,62,m,r=5.6,crown=.6,belly=1.2,rot=(-5,0,0),rip=.12)
    for x in(-52,52):
        disc(x,-52,70.5,30,2.6,stone('#e8e0d1','#b9ab95',2.,.45),.8);lathe([(21,0),(21,1),(4,2.6),(2.6,5),(2.6,66),(9,70.6)],metal('brass'),x,-52,0)
    cup(-46,-50,73.1,terrazzo('#efe7d9'));vase(54,-48,73.1,15,terrazzo('#b98267'),2);twig(54,-48,87,18,4,5,.5,3)
    return dict(yaw=-24,tilt=15,fill=.82)

def saddle(r):
    """lays a flat cloth over a rail"""
    def f(P):s=P[:,1];q=pi*r/2;c=np.clip(s,-q,q)/r;e=np.sign(s)*np.maximum(abs(s)-q,0);k=r+P[:,2];return np.stack([P[:,0],k*np.sin(c),k*np.cos(c)-abs(e)],1)
    return f
def slats(x,y,z,w,d,n,m,h=2.,gap=.6,along='x',b=.45):
    """parallel boards filling w × d"""
    for i in range(n):
        if along=='x':p=(d+gap)/n;box(x,y-d/2+p*(i+.5)-gap/2,z,w,p-gap,h,m,b)
        else:p=(w+gap)/n;box(x-w/2+p*(i+.5)-gap/2,y,z,p-gap,d,h,m,b)
def quilt(w,l,z,y0,m,over=6,seed=1,ms=None):
    """a small tucked quilt for children's beds"""
    cush(0,y0-l/2,z-4,w+2,l,9,m,r=4,crown=1.4,belly=.8,rip=.7,pipe=ms)

@product('baby-cots')
def _():
    w='light';W,D=134,72;pw=paint('#efe9dc',.45)
    for s in(-1,1):
        for q in(-1,1):rod((s*(W/2-2),q*(D/2-2),0),(s*(W/2-2),q*(D/2-2),94),2.,w,2.6)
        y=s*(D/2-2)
        for z in(28,86):box(0,y,z,W-6,2.6,5,pw,1)
        for i in range(17):rod((-W/2+9+i*(W-18)/16,y,32),(-W/2+9+i*(W-18)/16,y,87),.95,w)
        x=s*(W/2-2);box(x,0,28,2.6,D-6,5,pw,1);box(x,0,86,2.6,D-6,5,pw,1)
        for i in range(8):rod((x,-D/2+10+i*(D-20)/7,32),(x,-D/2+10+i*(D-20)/7,87),.95,w)
    box(0,0,30,W-8,D-8,3,w,.4);cush(0,0,33,W-9,D-9,12,fabric('#f0eadf','cotton'),r=3.5,crown=.6);
    cush(-28,-D/2+2,86.6,44,62,1.7,fabric('#b9c0ab','knit'),r=.8,crown=0,flat=0,rip=.12,cell=1.6,warp=saddle(4))
    return dict(yaw=-30,tilt=17)

@product('childrens-beds')
def _():
    w='light';L,W=196,94;g=paint('#9aa68e',.45)
    for s,h in((1,84),(-1,56)):slab(np.array([(-W/2,0),(W/2,0)]+[tuple(p) for p in np.stack([W/2*np.cos(np.linspace(0,pi,40)),h-26+26*np.sin(np.linspace(0,pi,40))],1)]),s*(L/2+1),0,0,3,g,.9,(90,0,90))
    for y in(-1,1):box(0,y*(W/2-1.4),16,L-1,2.8,20,w,.8)
    cush(0,0,22,L-4,W-6,21,fabric('#f0eadf','cotton'),r=5,crown=.6)
    P=[(6,-W/2+1.4,36),(6,-W/2+1.4,60),(76,-W/2+1.4,60),(76,-W/2+1.4,36)];tube(corner(P,10),1.5,w);tube([(41,-W/2+1.4,36),(41,-W/2+1.4,60)],1.2,w)
    cush(-30,0,41,126,W+1,10,fabric('#d9bda3','cotton'),r=4.6,crown=1.6,belly=.8,rip=.45);cush(26,0,49.8,24,W+1.6,4.4,fabric('#efe6d6','cotton'),r=2,crown=.4,rip=.5)
    pillow(70,0,53,46,62,14,fabric('#f0eadf','cotton'),(0,-24,0));pillow(52,8,61,34,34,13,fabric('#7f8f7a','velvet'),(0,-56,0))
    for a,c in((-70,'#7f8f7a'),):cush(a,0,51,30,W+5,3.4,fabric(c,'knit'),r=1.6,crown=.4,rip=.5)
    return dict(yaw=-30,tilt=17,fill=.82)

@product('bunk-beds')
def _():
    w='light';L,D=204,98;g=paint('#8f9c86',.45)
    for s in(-1,1):
        for q in(-1,1):box(s*(L/2-3.5),q*(D/2-3.5),0,7,7,164,wood(w,2),1.4)
    for z in(24,108):
        for q in(-1,1):box(0,q*(D/2-3.5),z,L-14,3.2,15,w,.8)
        for s in(-1,1):box(s*(L/2-3.5),0,z,3.2,D-14,15,w,.8)
        box(0,0,z+6,L-8,D-8,2,w,.3);cush(0,0,z+8,L-9,D-9,15,fabric('#f0eadf','cotton'),r=4,crown=.5)
        c=fabric('#c3a07f' if z<50 else '#8fa0a5','cotton');cush(-26,0,z+20,136,D-7,8,c,r=3.8,crown=1.2,rip=.9);cush(34,0,z+26.6,20,D-6.6,3.8,fabric('#efe6d6','cotton'),r=1.8,crown=.4,rip=.4);pillow(72,0,z+31,42,62,13,fabric('#f0eadf','cotton'),(0,-20,0))
    for s in(-1,1):
        for z in((52,68)):box(s*(L/2-3.5),0,z,2.6,D-14,8,g,.8)
        for z in(134,150):box(s*(L/2-3.5),0,z,2.6,D-14,8,g,.8)
    for z in(134,150):box(0,D/2-3.5,z,L-14,2.6,8,g,.8);box(-24,-D/2+3.5,z,L-62,2.6,8,g,.8)
    box(L/2-55,-D/2+3.5,123,5,3.2,36,wood(w,2),.8)
    for x in(L/2-46,L/2-9):beam((x,-D/2-26,0),(x,-D/2-2.5,140),3,6.4,w,.8)
    for i in range(5):t=.17+.165*i;box(L/2-27.5,-D/2-26+23.5*t,140*t-1.2,35,8,2.4,g,.6)
    return dict(yaw=-32,tilt=13,fill=.84)

@product('study-desks')
def _():
    w='light';g=paint('#9aa68e',.45)
    slab(rrect(104,56,7),0,0,60,2.6,w,.9);box(0,2,51,94,44,8.8,paint('#efe9dc',.45),.6);box(-23,-20.6,51.8,44,1.4,7.4,g,.5);box(23,-20.6,51.8,44,1.4,7.4,g,.5)
    for x in(-23,23):rod((x,-23.4,55.5),(x,-21,55.5),1.3,w)
    legs(86,38,51,w,2.3,1.5,3,3,y=1)
    box(0,23,62.6,98,1.8,34,paint('#efe9dc',.45),.6);box(0,14,78,98,18,1.8,w,.5);box(0,14,94.8,98,20,1.8,w,.5)
    for x in(-48,48):box(x,14,62.6,1.8,18.6,32.2,w,.4)
    c='#a8694c #6f7c69 #d8cdb8 #64747d #c69a5b'.split();x=-44
    for i,t in enumerate((3,2.2,3.6,2.6,3,2.4)):box(x+t/2,14,79.8,t,12,11+(i%3)*1.4,paint(c[i%5],.6),.2);x+=t+.15
    cup(20,13,79.8,terrazzo('#d9a98d'));vase(36,13,79.8,11,terrazzo('#8f9a83'),2)
    for i,(a,b_) in enumerate(((14,'#c69a5b'),(-10,'#a8694c'),(4,'#64747d'))):rod((-32+i,10,63),(-32+i*2+a*.12-1,11-i,76),.38,paint(b_,.5))
    lathe([(3.4,0),(3.6,.4),(3.6,9),(3.2,9),(3.2,.8),(.2,.8)],terrazzo('#e9e0d0'),-31,10,62.6)
    book(6,-8,62.6,26,19,1.2,'#efe6d6',7);book(6,-8,63.8,20,15,1.4,'#8fa0a5',-6)
    with grp(10,-52,14):
        cush(0,0,33,34,32,3.6,g,r=1.6,crown=0,rip=0,warp=round_(17,16,.8));legs(20,18,33.6,w,1.9,1.3,4,4)
    return dict(yaw=-26,tilt=16,fill=.78)

@product('childrens-chairs')
def _():
    w='light'
    for x,y,r,c,ear in((-19,6,16,'#d3a68b',1),(21,-6,-14,'#9aa68e',0)):
        with grp(x,y,r):
            m=fabric(c,'boucle');legs(19,18,25,w,1.7,1.15,2.6,2.6);cush(0,0,24,31,30,6.5,m,r=3,crown=1.4,warp=round_(15.5,15,.6))
            for s in(-1,1):rod((s*8.5,11.5,26),(s*8.5,14.4,39),1.2,w)
            if ear:
                cush(0,15,33,31,6,23,m,r=2.8,crown=0,belly=1.4,rot=(-10,0,0),warp=lambda P:np.stack([P[:,0]*np.sqrt(1-(P[:,2]/11.5)**2*.5),P[:,1],P[:,2]*np.sqrt(1-(P[:,0]/15.5)**2*.5)],1))
                for s in(-1,1):cush(s*10.5,16.6,50,10,5,10,m,r=2.4,crown=0,belly=1,rot=(-10,0,0),warp=lambda P:np.stack([P[:,0]*np.sqrt(np.maximum(1-(P[:,2]/5)**2*.5,.2)),P[:,1],P[:,2]*np.sqrt(np.maximum(1-(P[:,0]/5)**2*.5,.2))],1))
            else:cush(0,15,33,31,6,25,m,r=2.8,crown=0,belly=1.4,rot=(-10,0,0),warp=lambda P:np.stack([P[:,0]*np.where(P[:,2]>0,np.sqrt(np.maximum(1-(P[:,2]/12.6)**2*.75,.1)),1),P[:,1],P[:,2]],1))
    return dict(yaw=-14,tilt=14,fill=.78)

@product('changing-tables')
def _():
    w='light';p=paint('#e9e3d6',.45);g=paint('#9aa68e',.45);W,D=96,52
    for s in(-1,1):box(s*(W/2-1.2),0,12,2.4,D-.6,74,p,.5)
    box(0,0,12,W-4.8,D,2.4,p,.4);box(0,0,40,W-4.8,D-1,2.2,p,.4);box(0,0,86,W,D,2.4,w,.5);box(0,D/2-.8,12,W-5,1.4,74,p,.2);box(0,-.5,63,W-4.8,D-1,2,p,.4)
    for s in(-1,1):box(s*(W/4-.7),-D/2+.4,65.2,W/2-3.6,2,20.4,g,.6);rod((s*W/4,-D/2-3,75.5),(s*W/4,-D/2-.4,75.5),1.5,w)
    for s in(-1,1):box(s*(W/2+.3),0,88.4,2,D+2.4,9,w,.8)
    box(0,D/2+.3,88.4,W,2,12,w,.8);box(0,-D/2-.2,88.4,W,2,5,w,.8)
    m=fabric('#ece4d4','cotton');cush(0,0,88.6,80,46,9,m,r=4,crown=0,rip=.2,relief=lambda x,y,z,a,b,c:(-3.4+3.4*min(1,(abs(y)/19)**3)) if c>.6 else 0)
    legs(82,40,12,w,2.2,1.6,1.5,1.5)
    for x,c in((-23,'#c9a878'),(23,'#c9a878')):
        cush(x,-2,42.2,38,40,17,wicker(c),r=3,crown=0,flat=0);folded(x,-2,57,31,32,[fabric('#ece6da','knit')],3)
    folded(-26,0,14.4,34,34,[fabric('#d9b9a5','knit'),fabric('#ece6da','knit'),fabric('#a9b39d','knit'),fabric('#e2d2b6','knit')],4.6);folded(20,0,14.4,38,34,[fabric('#ece6da','knit'),fabric('#8fa0a5','knit'),fabric('#ece6da','knit')],4.8)
    return dict(yaw=-28,tilt=17,fill=.8)

# ── garden ──
def lounge(w,d,m,cm,cu=1,wood_='teak'):
    """open teak frame with loose cushions; the arms are boards"""
    for s in(-1,1):
        x=s*(w/2-3)
        for y in(-d/2+5,d/2-5):box(x,y,0,5,6,60 if y<0 else 72,wood(wood_,2),1)
        box(x,-1,59.6,9,d,3.4,wood_,1.2);box(x,0,22,4,d-14,8,wood_,.8)
    box(0,-d/2+5,22,w-10,4,8,wood_,.8);box(0,d/2-5,22,w-10,4,8,wood_,.8);slats(0,0,27.5,w-10,d-14,7,wood(wood_,0),2,2)
    for z in(38,50,62):box(0,d/2-4,z,w-10,2.4,7,wood_,.8)
    k=(w-13)/cu
    for i in range(cu):
        x=(i-(cu-1)/2)*k;cush(x,-3,29.6,k-.5,d-16,13,m,r=4,sim=1,pipe=m);upright(x,d/2-19,41,k-1,40,15,cm,12,r=4.5,sim=2,pipe=cm)
@product('outdoor-sofas')
def _():
    m=fabric('#e0d6c3','plain');lounge(208,84,m,m,3)
    pillow(-72,4,64,46,46,14,fabric('#7f8f7a','linen'),(66,2,12));pillow(70,3,60,52,34,13,fabric('#c08a63','linen'),(66,0,-10))
    return dict(yaw=-30,tilt=14)

@product('garden-chairs')
def _():
    k=paint('#6b6f5f',.45,0,.2);rp=paint('#cdbd9f',.8,0);R=36
    top=[(-31,-29,62),(-34,-4,63),(-31,22,68),(-15,35,74),(0,38,75),(15,35,74),(31,22,68),(34,-4,63),(31,-29,62)];bot=[(-28,-28,34),(-29.5,-4,34),(-26,18,34),(-13,28,34),(0,31,34),(13,28,34),(26,18,34),(29.5,-4,34),(28,-28,34)]
    T,B=spline(top,n=14),spline(bot,n=14);tube(T,1.4,k);tube(B+[B[0]],1.3,k)
    n=len(T)
    for i in range(3,n-2,2):
        for o in(-.55,.55):
            j=min(n-1,max(0,i));t=np.array(T[j]);b=np.array(B[j]);d=(np.array(T[min(j+1,n-1)])-np.array(T[j-1]));d/=np.linalg.norm(d);tube([t+d*o+(0,0,1.2),b+d*o-(0,0,1.1)],.42,rp)
        t=np.array(T[i]);a=np.array(T[i-1]);c=np.array(T[min(i+1,n-1)]);u=(c-a)/np.linalg.norm(c-a);tube([t-u*1.15,t+u*1.15],1.75,rp);b=np.array(B[i]);a=np.array(B[i-1]);c=np.array(B[min(i+1,n-1)]);u=(c-a)/np.linalg.norm(c-a);tube([b-u*1.1,b+u*1.1],1.65,rp)
    for s in(-1,1):tube(corner([(s*31,-29,62),(s*28,-28,34),(s*30,-32,0)],3),1.35,k);rod((s*22,23,34),(s*26,34,0),1.35,k,1.1);tube([(s*31,-29,62.0),(s*31,-28.4,61)],1.4,k)
    slats(0,-6,33.4,52,42,8,k,1.2,2);m=fabric('#e6dcc9','plain');cush(0,-3,35,56,56,11,m,r=4,sim=1,pipe=m,warp=lambda P:np.stack([P[:,0]*(1-np.clip(P[:,1]/28,0,1)**2*.3),P[:,1],P[:,2]],1));pillow(0,15,60,46,38,13,fabric('#7f8f7a','linen'),(68,0,0))
    return dict(yaw=-34,tilt=15)

@product('outdoor-tables')
def _():
    w='teak';L,D=196,94;slats(0,0,71,L-20,D,10,wood(w,0),3,.7);
    for s in(-1,1):box(s*(L/2-5),0,71,9.4,D,3,wood(w,1),.6);box(s*(L/2-24),0,64,5,D-16,7,w,.6)
    for q in(-1,1):box(0,q*(D/2-10),64,L-44,3.2,7,w,.6)
    for s in(-1,1):
        for q in(-1,1):beam((s*(L/2-10),q*(D/2-9),0),(s*(L/2-20),q*(D/2-11),71),7,7,w,1.3)
    bowl(-14,0,74,17,terrazzo('#e9e0d0'))
    for x,y in((-18,3),(-9,-3),(-12,6),(-20,-4)):lathe([(1.2,0),(3,.8),(3.8,3.3),(3,5.8),(1,6.8),(.2,6.5)],paint('#c9a13f',.5),x,y,77,32)
    vase(30,2,74,24,terrazzo('#7d8a78'),0);twig(30,2,97,34,6,5,.5,4)
    return dict(yaw=-32,tilt=17,fill=.8)

def lounger(cm,towel,up=42):
    w='teak';W=66
    for s in(-1,1):box(s*(W/2-2),-6,24,4,196,8,w,1)
    for y in(-103,91):box(0,y,24,W-8,4,8,w,1) if y<0 else box(0,y,24,W-8,4,8,w,1)
    for y in(-86,66):
        for s in(-1,1):box(s*(W/2-2),y,0,4.6,7,25,wood(w,2),1)
    slats(0,-40,30.4,W-8.6,122,13,wood(w,0),1.8,2)
    a=math.radians(up);L=78;y0=21
    for i in range(8):
        t=5+i*9.6;box(0,y0+t*math.cos(a),31+t*math.sin(a),W-9,7.4,1.8,w,.4,(up,0,0))
    for s in(-1,1):beam((s*24,y0,30.6),(s*24,y0+L*math.cos(a),30.6+L*math.sin(a)),3,3,w,.5,up='X');beam((s*20,y0+50*math.cos(a),29+50*math.sin(a)),(s*20,y0+62,29),2.4,2.4,w,.4,up='X')
    cush(0,-40,32.6,W-6,124,8,cm,r=3.4,crown=1.2,pipe=cm,pucker=.16);n=np.array([-math.sin(a),math.cos(a)]);c=np.array([y0+3,34])+np.array([math.cos(a),math.sin(a)])*(L/2+1)+n*4.4;cush(0,c[0],c[1]-4,W-6,L+3,8,cm,r=3.4,crown=1.2,pipe=cm,rot=(up,0,0),pucker=.16)
    p=np.array([y0+3,34])+np.array([math.cos(a),math.sin(a)])*(L-9)+n*11;cush(0,p[0],p[1]-4.5,46,17,9,fabric('#d9c9ab','linen'),r=4.4,crown=1,rot=(up,0,0))
    if towel:folded(0,-82,41.6,40,26,[towel,towel],4)
@product('sun-loungers')
def _():
    lounger(fabric('#e6dcc9','plain'),fabric('#8fa396','knit'));return dict(yaw=-50,tilt=17,fill=.82)

@product('patio-furniture')
def _():
    w='teak';m=fabric('#dccfb8','plain');cv=fabric('#e4d9c4','plain')
    disc(0,0,70,46,3,w,.9)
    for a in(45,135,225,315):t=math.radians(a);rod((34*math.cos(t),34*math.sin(t),0),(22*math.cos(t),22*math.sin(t),71),1.7,w,2.4)
    disc(0,0,18,20,1.8,w,.5)
    rod((0,0,2),(0,0,236),2,'teak');lathe([(24,0),(24,6),(22,7.4),(4,8),(3.4,24),(2.2,24)],terrazzo('#cfc6b6'))
    n=8;R=122;V=[];F=[];k=12;Tn=n*8
    for i in range(k+1):
        for j in range(Tn):
            t=2*pi*j/Tn;q=(j%8)/8;sg=math.sin(q*pi);r=i/k*R*(1-.055*sg);V.append((r*math.cos(t),r*math.sin(t),234-(i/k)**1.15*44-sg*(i/k)*4.2))
    for i in range(k):
        for j in range(Tn):F.append((i*Tn+j,i*Tn+(j+1)%Tn,(i+1)*Tn+(j+1)%Tn,(i+1)*Tn+j))
    b=len(V);V+=[(x*.0+v[0]*1.003,v[1]*1.003,v[2]-13) for v in V[k*Tn:(k+1)*Tn] for x in(0,)];F+=[(k*Tn+j,k*Tn+(j+1)%Tn,b+(j+1)%Tn,b+j) for j in range(Tn)];o=mesh(V,F,cv);o.data.set_sharp_from_angle(angle=math.radians(14));q=o.modifiers.new('t','SOLIDIFY');q.thickness=.005
    for j in range(8):t=2*pi*j/8;rod((0,0,231),(R*.99*math.cos(t),R*.99*math.sin(t),187.6),.8,'teak');rod((2*math.cos(t),2*math.sin(t),176),(R*.55*math.cos(t),R*.55*math.sin(t),208),.6,'teak')
    disc(0,0,234,4,4,'teak',1.5)
    for a in(18,162,270):
        t=math.radians(a)
        with grp(72*math.cos(t),72*math.sin(t),a-90):
            for s in(-1,1):
                box(s*24,-20,0,4,4,63,wood(w,2),.8);beam((s*24,21,0),(s*24,25,88),4,4,w,.8);box(s*24,0,62.6,6,48,2.6,w,.9);box(s*24,0,36,3,40,6,w,.6)
            box(0,-20,36,46,3,6,w,.6);slats(0,1,41,46,42,6,wood(w,0),2,1.4);cush(0,0,43,45,42,6,m,r=2.6,crown=1.4,pipe=m)
            for z in(54,66,78):box(0,23.2+(z-60)*.045,z,45,2,7,w,.7)
    return dict(yaw=-22,tilt=14,fill=.86)

@product('outdoor-benches')
def _():
    w='teak';k=metal('black')
    for i in range(5):box(0,-19+i*9.6,43,158,8.4,3,w,.8)
    for i in range(3):box(0,25.5+i*2.6,56+i*12,158,2.6,9.6,w,.8,(-12,0,0))
    for s in(-1,1):
        x=s*62;tube(corner([(x,-24,0),(x,-22,41.4),(x,22,41.4),(x,33,90)],7),2.1,k);tube(corner([(x,30,0),(x,20,41)],3),2.1,k);tube(corner([(x,-22,40),(x,-23,64),(x,25,64)],7),1.8,k);box(x,-2,65,6,48,2.6,w,.9)
        for y in(-24,30):disc(x,y,0,4,1.2,k)
    pillow(-34,12,64,46,46,14,fabric('#8f9a83','linen'),(66,2,10))
    return dict(yaw=-32,tilt=13)

@product('pergola-seating')
def _():
    w='teak';W,D,H=290,190,232
    for s in(-1,1):
        for q in(-1,1):box(s*W/2,q*D/2,0,11,11,H-8,wood(w,2),1)
        box(s*W/2,0,H-14,7,D+44,16,wood(w,1),1)
    for q in(-1,1):box(0,q*D/2,H+.5,W+50,5.5,15,w,1)
    for i in range(15):box(-W/2-10+i*(W+20)/14,0,H+15,4,D+50,8,wood(w,1),.7)
    m=fabric('#e2d8c5','plain');cu=(W-40)/3
    box(0,D/2-46,20,W-14,80,11,w,1);box(0,D/2-46,0,W-40,60,20,wood('dark',0),.4);box(-W/2+50,-34,20,84,D-90,11,w,1);box(-W/2+50,-28,0,64,D-120,20,wood('dark',0),.4)
    for i in range(3):cush((i-1)*(W-18)/3,D/2-47,31,(W-18)/3-.6,78,14,m,r=4.4,sim=1,pipe=m);upright((i-1)*(W-22)/3,D/2-17,44,(W-24)/3,42,16,m,12,r=5,sim=2)
    cush(-W/2+50,-37,31,82,D-92,14,m,r=4.4,sim=1,pipe=m)
    for i in range(1):upright(-W/2+18,-36,44,D-96,42,16,m,12,r=5,sim=2,turn=90)
    box(0,D/2-4,31,W-14,3,46,w,.8);box(-W/2+6,0,31,3,D-14,46,w,.8)
    pillow(98,44,68,50,50,15,fabric('#7f8f7a','linen'),(66,0,-10));pillow(-12,46,68,50,50,15,fabric('#c08a63','linen'),(66,0,8));pillow(-94,-10,66,46,46,14,fabric('#7f8f7a','linen'),(66,0,70))
    slab(rrect(84,54,8),40,-26,30,4,w,1.2);legs(62,34,30,w,2.4,2,3,3,-26,40);bowl(34,-26,34,13,terrazzo('#e9e0d0'))
    c=fabric('#eee6d8','linen')
    curtain(W/2,D/2-28,6,36,H-20,c,5,5,90);curtain(-W/2,-D/2+22,6,30,H-20,c,5,4,90)
    return dict(yaw=24,tilt=11,fill=.86)

@product('poolside-furniture')
def _():
    m=wicker('#a88d68');c=fabric('#e6dcc9','plain');R=92
    lathe([(R-6,3),(R-2,5),(R,12),(R,34),(R-2,37),(R-5,38),(1,38)],m,v=120);disc(0,0,0,R-10,4,paint('#3a332c',.6,0))
    cush(0,0,37,2*R-10,2*R-10,15,c,r=6,crown=2.4,pipe=c,warp=round_(R-5,R-5),pucker=.2)
    n=44;k=16;V=[];F=[]
    for i in range(k+1):
        a=math.radians(4+i/k*96)
        for j in range(n+1):b=pi*j/n;V.append(((R-1)*math.cos(b),(R-1)*math.sin(b)*math.cos(a),36+(R*1.32)*math.sin(b)*math.sin(a)))
    F=[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(k) for j in range(n)];o=mesh(V,F,fabric('#d8c9ad','plain'));q=o.modifiers.new('t','SOLIDIFY');q.thickness=.012
    al=paint('#8f7a58',.5,0)
    for i in(0,4,8,12,16):tube(V[i*(n+1):(i+1)*(n+1)],1.5,al)
    for x,y,w,h,cl,t in((-38,46,58,58,'#7f8f7a',14),(22,54,58,58,'#e0d3bb',-4),(56,28,46,46,'#c08a63',-34),(-4,34,60,34,'#cdb78f',4)):pillow(x,y,51+h*.42,w,h,16,fabric(cl,'linen'),(60,0,t))
    folded(-30,-46,54,40,28,[fabric('#8fa396','knit'),fabric('#ece6da','knit')],4.4,18)
    s='teak';disc(118,-62,40,24,3,s,1);legs(20,20,40,s,2,1.5,5,5,-62,118);disc(112,-64,43,3.4,13,glass('#f1e2c0'),.4);bowl(124,-58,43,8,terrazzo('#e9e0d0'))
    return dict(yaw=-20,tilt=17,fill=.84)

# ── schools and halls ──
def ply_chair(c,frame='black',h=44,k=1.):
    """school chair: a bent plywood seat and back on four steel legs"""
    f=metal(frame);w=wood('light',0) if c is None else paint(c,.4)
    for s in(-1,1):
        tube(corner([(s*21,-21,0),(s*18.5,-17,h-2),(s*18.5,17,h-2),(s*21,25,0)],4),1.15,f);tube(corner([(s*17,8,h-2.6),(s*17,20,h),(s*17,28,h+36)],5),1.05,f)
        for y in(-21,25):rod((s*21,y,0),(s*20.9,y*.99,2.4),1.5,paint('#2b2927',.6,0))
    tube([(-18.5,-12,h-3),(18.5,-12,h-3)],1,f);tube([(-18.5,14,h-3),(18.5,14,h-3)],1,f)
    b=bend(54);cush(0,0,h-1.2,42,41,1.5,w,r=.7,crown=0,belly=0,rip=0,flat=0,cell=1.6,warp=lambda P:np.stack([P[:,0]*(1-np.clip(abs(P[:,1])/20.5-.6,0,1)**2*.5),P[:,1],P[:,2]-np.clip(-P[:,1]-12,0,9)**2*.045-1.5*np.cos(P[:,0]/21*pi/2)*np.cos((P[:,1]-4)/24*pi/2)+.4],1))
    cush(0,26.2,h+17,42,1.5,20,w,r=.7,crown=0,belly=0,rip=0,cell=1.6,rot=(-11,0,0),warp=lambda P:b(np.stack([P[:,0]*(1-np.clip(abs(P[:,2])/10-.45,0,1)**2*.45),P[:,1],P[:,2]],1)))
@product('school-chairs')
def _():
    with grp(-27,8,10):ply_chair('#8f9d85')
    with grp(28,-10,-16):ply_chair(None,'steel')
    return dict(yaw=-16,tilt=13,fill=.78)

@product('school-desks')
def _():
    k=metal('black');slab(rrect(72,52,4),0,0,72,2.2,wood('light',0),.7);box(0,2,58,60,42,1.4,k,.4);
    for s in(-1,1):box(s*29.4,2,58,1.2,42,13.6,k,.3);tube(corner([(s*32,-20,1.6),(s*32,22,1.6)],2),1.7,k);tube(corner([(s*32,4,1.6),(s*32,4,71)],2),1.9,k);tube(corner([(s*32,-19,71),(s*32,21,71)],2),1.4,k)
    box(0,22.6,58,60,1.2,13.6,k,.3);tube([(-32,4,16),(32,4,16)],1.4,k)
    book(-8,6,59.4,26,20,2.4,'#8f9a88');book(-8,6,61.8,24,18,2,'#c9a878',4)
    book(-10,2,74.2,30,21,1.2,'#e6dcc9',6);rod((14,-6,74.7),(20,9,74.7),.4,paint('#c69a5b',.5))
    tube(corner([(35.8,-6,64),(38.6,-6,64),(38.6,-6,60),(37,-6,58.6)],1.2),.45,metal('steel'))
    with grp(4,-56,176):ply_chair('#8f9d85')
    return dict(yaw=148,tilt=17,fill=.78)

@product('classroom-tables')
def _():
    cs=('#9aa68e','#c9a878','#8fa0a5');k=metal('steel')
    def one(c):
        P=np.array([(-70,-30),(70,-30),(37,30),(-37,30)],float);Q=np.array(corner(np.vstack([P,P[:1]]).tolist(),6,False)[:-1]);R=[]
        pts=[P[i] for i in range(4)];R=np.array(corner(pts,7,True));slab(R,0,0,68,2.4,wood('light',0),.5);slab(R*1.004,0,0,68.4,1.5,paint(c,.45),.3)
        for x,y in((-58,-23),(58,-23),(-34,22),(34,22)):rod((x*1.02,y*1.04,0),(x,y,68),1.9,k,2.);rod((x*1.02,y*1.04,0),(x*1.02,y*1.04,3),2.4,paint('#2b2927',.6,0))
        for a,b in(((-58,-23),(58,-23)),((-34,22),(34,22)),((-58,-23),(-34,22)),((58,-23),(34,22))):beam((a[0],a[1],65),(b[0],b[1],65),1.6,4,k,.4)
    with grp(0,-31,180):one(cs[0])
    with grp(0,31,0):one(cs[0])
    for x,y,r,c in((-32,-88,182,'#c9a878'),(34,-86,176,'#8fa0a5'),(-36,84,2,'#8fa0a5'),(32,86,-4,'#c9a878')):
        with grp(x,y,r):ply_chair(c,'steel',40)
    lathe([(4,0),(4.2,.4),(4.2,10),(3.8,10),(3.8,.8),(.2,.8)],terrazzo('#e9e0d0'),2,2,70.4)
    for i,h in enumerate(('#a8694c','#c69a5b','#5c6b5e','#64747d')):rod((2+math.cos(i*1.6),2+math.sin(i*1.6),71.5),(2+math.cos(i*1.6)*3.6,2+math.sin(i*1.6)*3.6,86),.4,paint(h,.5))
    book(-38,-34,70.4,26,19,1.4,'#e6dcc9',8);book(36,28,70.4,26,19,1.4,'#8f9a88',186)
    return dict(yaw=-32,tilt=24,fill=.84)

@product('training-tables')
def _():
    k=metal('steel');b=metal('black')
    def one():
        slab(rrect(150,60,3),0,0,71.4,2.6,'oak',.6)
        for s in(-1,1):
            x=s*58;box(x,0,6,5,56,3.4,k,1.2);box(x,2,9,5.4,3.6,60,k,1);box(x,0,68.8,6,40,2.4,b,.6)
            for y in(-25,25):rod((x-1.4,y,3),(x+1.4,y,3),3,b);rod((x,y,4),(x,y,7),1,k)
        beam((-58,2,62),(58,2,62),3.4,3.4,k,.8)
    one();box(0,20,38,108,1.6,27,paint('#8f9d85',.5),.6)
    for s in(-1,1):box(s*50,14,60,2,12,2,b,.3)
    box(-34,2,74,33,23,1.2,metal('steel'),.5);o=box(-34,17,74.8,33,.8,22,metal('steel'),.3,(-14,0,0));box(-34,16.45,75.8,31,.2,20,paint('#22292b',.2,.5),.1,(-14,0,0));book(20,-4,74,28,20,1.4,'#c9a878',8);cup(48,8,74,terrazzo('#5c6b5e'))
    with grp(-30,-58,176):shell_chair(fabric('#8f9a83','plain'),'black')
    with grp(34,-60,184):shell_chair(fabric('#8f9a83','plain'),'black')
    return dict(yaw=-146,tilt=16,fill=.8)

@product('auditorium-seating')
def _():
    m=fabric('#5d6f63','velvet');w='walnut';k=metal('black');P=60
    for i in range(4):
        x=(i-1.5)*P;box(x,0,0,9,46,3,k,1);box(x,4,3,6,22,52,k,1.5);box(x,-2,30,7.4,40,30,wood(w,1),2.2);box(x,-3,59.6,8.6,46,3.2,w,1.2)
    for i in range(3):
        x=(i-1)*P;up=i==1
        b=bend(80);cush(x,21,38,51,9,62,m,r=4,crown=.3,belly=2.2,rot=(-12,0,0),pipe=None,warp=lambda P_:b(np.stack([P_[:,0]*(1-np.clip(P_[:,2]/31-.5,0,1)**2*.35),P_[:,1]-1.6*np.cos((P_[:,2]+12)/22*pi)*(P_[:,1]<0),P_[:,2]],1)))
        f=bend(86);cush(x,26.6,35,51.6,2.2,66,wood(w,2),r=1,crown=0,belly=0,rip=0,rot=(-12,0,0),warp=lambda P_:f(np.stack([P_[:,0]*(1-np.clip(P_[:,2]/33-.5,0,1)**2*.35),P_[:,1],P_[:,2]],1)))
        if up:cush(x,3,49.4,50,46,11,m,r=4.6,sim=1,pipe=m,rot=(76,0,0));cush(x,9.6,50.5,49,44,2,wood(w,0),r=.9,crown=0,rip=0,rot=(76,0,0))
        else:cush(x,-5,36,50,48,11,m,r=4.6,sim=1,pipe=m,rot=(3,0,0));cush(x,-4,33.6,49,45,2.2,wood(w,0),r=.9,crown=0,rip=0,rot=(3,0,0))
    return dict(yaw=-30,tilt=13,fill=.82)

# ── made to order ──
@product('custom-designed-furniture')
def _():
    w='walnut';m=fabric('#d9cdb6','boucle')
    slab(superellipse(236,62,3.2),0,0,20,5,w,1.8)
    for x in(-86,84):slab(reeds(12,20,.8,1.7,1.5),x,0,0,20.4,wood(w,2),0)
    cush(-28,-1,24.4,150,56,15,m,r=6,sim=1,pipe=m,warp=round_(75,28,.35));f=bend(-260)
    cush(-38,20,37,128,12,38,m,r=5.8,crown=.8,belly=1.4,warp=lambda P:np.stack([P[:,0],P[:,1],P[:,2]-(P[:,2]>0)*np.clip((P[:,0]-10)/54,0,1)**2*12],1))
    lathe([(16,0),(19,3),(21,12),(21,24),(20,25),(18.6,25),(18.6,20),(.4,20)],terrazzo('#b98267'),90,0,25);twig(90,0,48,62,9,6,.55,8)
    book(62,-6,25,22,17,2.4,'#5c6b5e',12);book(62,-6,27.4,20,15,2,'#d8cdb8',4)
    pillow(-78,4,56,44,44,14,fabric('#5c6b5e','velvet'),(66,2,14));pillow(-46,3,54,46,32,13,fabric('#a8694c','linen'),(64,0,-6))
    return dict(yaw=-24,tilt=15,fill=.82)

@product('bespoke-furniture-sets')
def _():
    m=fabric('#a7b09b','plain');w='walnut';b=metal('brass')
    def chair(x,y,r):
        with grp(x,y,r):
            wr=lambda P:bend(31)(np.stack([P[:,0],P[:,1],P[:,2]-(P[:,2]>-10)*(P[:,2]+10)/34*np.clip(abs(P[:,0])/54-.4,0,1)**1.4*22],1))
            cush(0,6,20,106,9,48,m,r=4.2,crown=.6,belly=.5,warp=wr,rip=.2);cush(0,-26,20,60,60,10,m,r=4,crown=.4,warp=round_(30,30,.7));cush(0,-28,29.6,56,58,14,m,r=5.4,sim=1,pipe=m,warp=round_(28,29,.7))
            box(0,-24,17.6,50,48,2.8,w,.8)
            for i in(-1,1):
                for j in(-1,1):rod((i*27,-24+j*25,0),(i*21,-24+j*19,18.4),1.1,w,2)
    chair(-62,24,26);chair(62,24,-26)
    disc(0,-22,34,31,2.8,w,1);slab(reeds(15,26,.7),0,-22,0,34.2,wood(w,2),0);disc(0,-22,0,17,1.6,b,.4)
    cush(2,-92,17,64,44,20,m,r=6,crown=2.6,pipe=m,sim=1,warp=round_(32,22,.5),rot=(0,0,8));box(2,-92,14.6,48,30,2.8,w,.8,(0,0,8))
    for i in(-1,1):
        for j in(-1,1):rod((2+i*25,-92+j*17+i*3,0),(2+i*20,-92+j*12+i*2.6,15),1.1,w,1.9)
    vase(5,-19,36.8,16,terrazzo('#e9e0d0'),2);twig(5,-19,52,22,4,9,.5,3);bowl(-12,-28,36.8,7,terrazzo('#b98267'))
    return dict(yaw=-16,tilt=20,fill=.82)

@product('decorative-furniture')
def _():
    a,b,c=stone('#e6dccb','#b7a68c',3,.45),wood('walnut',2),terrazzo('#7f8c78')
    def ball(z,r,h,m,x,y):t=np.linspace(-pi/2,pi/2,26);lathe([(max(.4,r*math.cos(q)**.7),h/2+h/2*math.sin(q)) for q in t],m,x,y,z)
    x,y=-16,8;lathe([(15,0),(15.4,.4),(12,11),(11.6,12)],b,x,y,0);ball(11.4,15.5,15,c,x,y);lathe([(9,0),(11,2),(15.5,14),(15,15)],b,x,y,25.6);disc(x,y,40.4,17,8,a,3.8);lathe([(10,0),(8,6),(10,12)],b,x,y,48);disc(x,y,59.6,19,3.4,b,1.5)
    x,y=26,-14;disc(x,y,0,13,5,b,2);ball(4.6,12,12,a,x,y);lathe([(8,0),(12.6,8),(8,16)],terrazzo('#b98267'),x,y,16);disc(x,y,31.6,16.5,3.4,b,1.5)
    with grp(-16,8,20,63):
        t=np.linspace(0,2*pi,60,endpoint=False);tube(np.stack([9*np.cos(t),1.5*np.sin(2*t),11+9*np.sin(t)],1),2.3,terrazzo('#efe7d9'),True)
    bowl(26,-14,35,8,metal('brass'))
    return dict(yaw=-22,tilt=11,fill=.78)

@product('luxury-furniture')
def _():
    m=fabric('#2f5144','velvet');b=metal('brass')
    cush(0,0,17,188,72,14,m,r=5.5,crown=.4,warp=round_(94,36,.3));B=[(x,y) for i,y in enumerate((-20,0,20)) for x in(range(-70,71,20) if i%2 else range(-80,81,20))]
    def rl(x,y,z,nx,ny,nz):
        if nz<.6:return 0
        d=min((x-a)**2+(y-c)**2 for a,c in B);u=(x/20+(y+20)/40)%1;v=(x/20-(y+20)/40)%1;q=min(u,1-u,v,1-v);return (-2.6*math.exp(-d/8)-.9*math.exp(-(q*17.9/1.7)**2))*(1 if abs(x)<88 and abs(y)<30 else .3)
    cush(0,0,30,186,70,13,m,r=5.5,crown=2.6,cell=1.15,relief=rl,rip=.1,warp=round_(93,35,.3))
    tube([(q[0]*1.004,q[1]*1.01,17.6) for q in round_(94,36,.3)(np.c_[rrect(188,72,6),np.zeros(36)])],.8,b,True)
    def wr(P):
        a=P[:,0];R=33;hs=22;L=np.maximum(-a-hs,0);th=np.minimum(L/R,1.5);st=np.maximum(L-R*1.5,0);q=P[:,1];x=np.where(a>-hs,a,-hs-(R+q)*np.sin(th)-st*math.cos(1.5));y=np.where(a>-hs,q,(R+q)*np.cos(th)-R-st*math.sin(1.5));t=np.clip((a+90)/170,0,1);return np.stack([x,y,P[:,2]-(P[:,2]>-20)*(P[:,2]+20)/46*np.where(t>.45,((t-.45)/.55)**1.3*24,0)],1)
    n=17
    for i in range(n):
        a0=-88+(i+.5)*9.8
        cush(-37,30,29,9.7,10,52,m,r=4.6,crown=.5,belly=.6,rip=.08,warp=lambda P,a0=a0:wr(P+np.array([a0,0,0])))
    for x in(-68,0,68):
        for y in(-24,24):rod((x,y,0),(x,y,17.4),1.,b,1.9)
    pillow(-58,2,64,42,42,14,fabric('#d9c7a4','velvet'),(66,2,40))
    disc(118,-20,46,19,2.2,stone('#ece6da','#8f8674',3,.6),.7);disc(118,-20,45,19.6,1.2,b,.4);rod((118,-20,2),(118,-20,45),1.2,b);disc(118,-20,0,13,2,b,.6);vase(116,-18,48.2,16,terrazzo('#e9e0d0'),2)
    return dict(yaw=-24,tilt=17,fill=.82)

@product('curved-furniture')
def _():
    m=fabric('#dccfb9','boucle');R=175;f=bend(R)
    cush(0,0,4,300,92,20,m,r=6,crown=.4,warp=f);cush(0,0,0,286,78,5,paint('#3a332c',.6,0),r=1,crown=0,rip=0,warp=f)
    for i in range(3):
        a=(i-1)*96;cush(0,-8,23.4,95.4,76,17,m,r=6,sim=1,pipe=m,warp=lambda P,a=a:f(P+np.array([a,0,0])))
    cush(0,38,22,302,18,50,m,r=8.6,crown=1.2,belly=1.4,rip=.4,warp=lambda P:bend(R+38)(np.stack([P[:,0]*(R+38)/R,P[:,1],P[:,2]-(P[:,2]>-10)*(P[:,2]+10)/35*np.clip(abs(P[:,0])/150-.55,0,1)**1.5*36],1)))
    pillow(-64,2,62,48,48,15,fabric('#5c6b5e','velvet'),(68,0,24));pillow(-22,14,60,52,34,14,fabric('#a8694c','linen'),(66,0,4));pillow(74,0,62,46,46,15,fabric('#8f9a83','linen'),(68,0,-26))
    slab(superellipse(86,64,2.4),0,-104,31,4,'walnut',1.8);slab(superellipse(46,32,2.2),0,-104,0,31.2,wood('walnut',2),.5);bowl(-10,-104,35,11,terrazzo('#e9e0d0'));vase(18,-100,35,18,terrazzo('#7f8c78'),0)
    return dict(yaw=-22,tilt=21,fill=.84)

@product('upholstered-furniture')
def _():
    m=fabric('#b98d6c','linen');p=fabric('#a67c5d')
    cush(0,-2,17,70,68,14,m,r=4,crown=.3);cush(0,-6,30,55,62,15,m,r=5,sim=1,crown=3,pipe=p)
    cush(0,30,17,62,13,96,m,r=6,crown=.6,belly=1.4,rot=(-9,0,0),warp=lambda P:np.stack([P[:,0]*(1-np.clip(P[:,2]/48-.6,0,1)**2*.6),P[:,1],P[:,2]+(P[:,2]>30)*3*np.cos(P[:,0]/31*pi/2)],1))
    for s in(-1,1):
        cush(s*34,-6,17,13,62,46,m,r=6,crown=1.2,belly=.8,pipe=None);cush(s*32,18,58,8.5,31,54,m,r=4,crown=.4,belly=.6,rot=(-7,0,s*7),warp=lambda P:np.stack([P[:,0],np.where(P[:,1]<0,P[:,1]*(1-np.clip(abs(P[:,2]-4)/27-.25,0,1)**2*.8),P[:,1]),P[:,2]],1))
    upright(0,14,44,44,30,13,fabric('#e8dccb','boucle'),16,r=5,sim=2)
    legs(54,50,17,'walnut',2.5,1.5,3,3)
    with grp(6,-86,10):cush(0,0,20,56,42,17,m,r=5.4,sim=1,crown=3,pipe=p);cush(0,0,17,52,38,5,m,r=1.6,crown=0);legs(38,24,17,'walnut',2.3,1.4,3,3)
    return dict(yaw=-32,tilt=15,fill=.8)

# ── components ──
@product('sofa-frames')
def _():
    w='light';W,D=188,82
    for y in(-D/2+2,D/2-12):box(0,y,16,W,3.4,15,w,.4)
    for x in(-W/2+2,-W/6,W/6,W/2-2):box(x,-5,16.4,3.2,D-20,14,w,.4)
    for s in(-1,1):
        x=s*(W/2+1.6)
        for y in(-D/2+3,D/2-13):box(x,y,14,3.2,7,46,wood(w,2),.4)
        box(x,-5,60.1,3.6,D-8,3.2,w,.5);box(x,-5,16,2.7,D-21,9,w,.4);box(x,-5,37,2.7,D-21,5,w,.4)
    for x in(-W/2+2,-W/6,W/6,W/2-2):beam((x,D/2-9,16),(x,D/2+7,82),7,3.2,w,.4)
    for z,y in((79,D/2+5.6),(52,D/2-.8),(35,D/2-5)):box(0,y-1.5,z-3,W,3,8,w,.4,(-13,0,0))
    j=fabric('#8d7a5c','linen',1.6);q=fabric('#5a5148','linen',1.6)
    for i in range(18):box(-W/2+11+i*(W-22)/17,-5,31.2,6,D-14,.35,j,.1)
    for i in range(6):box(0,-D/2+8+i*11.2,31.5,W-3,6,.35,q,.1)
    for i in range(12):x=-W/2+12+i*(W-24)/11;beam((x,D/2-7.6,37),(x,D/2+2.4,80),5.6,.35,j,.1)
    for x in(-W/2+5,W/2-5):
        for y in(-D/2+6,D/2-15):rod((x,y,0),(x,y,16.4),1.7,'walnut',2.6)
    return dict(yaw=-30,tilt=20)

@product('foam')
def _():
    c=[foamm(h) for h in('#e8ddb6','#aebbc0','#dfc3b5','#c4ccb0','#e9e4d8')]
    box(0,0,0,74,58,14,c[0],1);box(-3,1,14.2,66,52,9,c[1],.9,(0,0,3));box(2,0,23.4,60,48,7,c[2],.8,(0,0,-4))
    cush(-1,0,30.4,54,44,6,c[4],r=.8,crown=0,belly=0,rip=0,cell=1.,rot=(0,0,6),relief=lambda x,y,z,a,b,n:1.7*math.sin(x*1.05)*math.sin(y*1.05) if n>.8 and abs(x)<26 and abs(y)<21 else 0)
    lathe([(9,0),(9.6,.6),(9.6,45),(9,45.6)],c[3],-16,-41,9.6,72,(0,90,8));box(48,-30,0,22,22,22,c[1],.8,(0,0,18));box(48,-30,22.2,18,18,9,c[0],.8,(0,0,-10))
    return dict(yaw=-28,tilt=20,fill=.78)

def roll(x,y,z,L,r0,r1,m,turns=6,rot=0,tail=0,core=True):
    """a roll of cloth lying along y, its front end showing the turns"""
    k=turns*44;t=np.linspace(0,turns*2*pi,k);p=(r1-r0)/turns;r=r0+p*t/(2*pi);th=p*.80;ph=-turns*2*pi-pi/2;A=np.stack([(r+th/2)*np.cos(t+ph),(r+th/2)*np.sin(t+ph)],1);B=np.stack([(r-th/2)*np.cos(t+ph),(r-th/2)*np.sin(t+ph)],1)
    V=[];F=[]
    for q,yy in((A,-L/2),(B,-L/2),(A,L/2),(B,L/2)):V+=[(a,yy,b) for a,b in q]
    for i in range(k-1):F+=[(i,i+1,2*k+i+1,2*k+i),(k+i,3*k+i,3*k+i+1,k+i+1),(i,k+i,k+i+1,i+1),(2*k+i,2*k+i+1,3*k+i+1,3*k+i)]
    F+=[(0,2*k,3*k,k),(k-1,2*k-1,4*k-1,3*k-1)]
    with grp(x,y,rot,z+r1+p*.4):
        mesh(V,F,m)
        if core:lathe([(r0-1,0),(r0-.3,0),(r0-.3,L+4),(r0-1,L+4),(r0-1,.5)],paint('#c2a37d',.8,0),0,L/2+2,0,48,(90,0,0))
@product('upholstery-fabrics')
def _():
    f=[('#7f8c78','linen'),('#c9b697','boucle'),('#a8694c','velvet'),('#e4dbc9','linen'),('#48604f','velvet'),('#8a7a63','plain')]
    m=[fabric(h,k,.55) for h,k in f];r=9.3
    for i in range(3):roll((i-1)*19.6,0,0,74,2.4,r,m[i],6)
    for i in range(2):roll((i-.5)*19.6,(-2,1.5)[i],16.9,74,2.4,r,m[3+i],6)
    roll(0,-1,33.8,74,2.4,r,m[5],6)
    for i,(h,k) in enumerate((('#e4dbc9','linen'),('#c9b697','boucle'),('#7f8c78','linen'),('#a8694c','velvet'),('#48604f','velvet'),('#64747d','plain'))):
        with grp(57,-26,-24+i*12,i*.75):box(0,9,0,17,25,.7,fabric(h,k,.5),.25)
    rod((57,-26,0),(57,-26,5.2),1,metal('brass'))
    return dict(yaw=-30,tilt=19,fill=.8)

def hung(x,w,l,m,z,seed,off=0):
    """a hide thrown over a round rail: uneven edge, soft folds that grow downwards"""
    R=np.random.RandomState(seed);nu,nv=46,110;u,v=np.meshgrid(np.linspace(-1,1,nu),np.linspace(-1,1,nv),indexing='ij');s=v*l/2+off;p=R.uniform(0,6,6);X=u*w/2*(1+.07*np.sin(v*5+p[0])+.05*np.sin(v*11+p[1])+.12*np.cos(v*pi*2)*abs(v))+2.*np.sin(v*3+p[2]);S=s*(1-.09*(u**2)*abs(v)+.035*np.sin(u*5+p[3]));r=2.6;q=pi*r/2;c=np.clip(S,-q,q)/r;e=np.maximum(abs(S)-q,0);g=1-np.exp(-e/26);W=(2.3*np.sin(u*4.4+p[4]+v)+1.1*np.sin(u*9+p[5]))*g
    Y=r*np.sin(c)+np.sign(S)*(np.abs(W)*.6+W*.4+g*1.2);Z=r*np.cos(c)-e;V=np.stack([X,Y,Z],-1).reshape(-1,3);i=np.arange(nu*nv).reshape(nu,nv);o=mesh(V,np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4),m,(x,0,z));q=o.modifiers.new('t','SOLIDIFY');q.thickness=.003;q.offset=1;a=o.modifiers.new('s','SUBSURF');a.levels=0;a.render_levels=1
@product('leather')
def _():
    a,b,c,d=(hide(h,.9) for h in('#a4714a','#5b4030','#5d6a56','#cdb490'));w='oak'
    rod((-74,0,96),(74,0,96),2.2,w)
    for s in(-1,1):
        for q in(-1,1):rod((s*70,q*25,0),(s*66,0,97),1.5,w,2)
        rod((s*68.4,-15,38),(s*68.4,15,38),1.1,w)
    hung(-41,40,138,a,96,3,4);hung(1,42,150,d,96,8,-6);hung(43,40,132,c,96,14,5)
    folded(-34,-50,0,48,34,[b,a,d],4.6,8);roll(18,-52,0,62,1.6,6.4,b,4,76,core=False)
    return dict(yaw=-24,tilt=12,fill=.8)

@product('furniture-legs')
def _():
    k,b=metal('black'),metal('brass');X=[-39,-24,-9,7,23,39]
    def cap(x,h,r=3.3):disc(x,0,h,r,.5,k,.15);rod((x,0,h),(x,0,h+2.2),.5,metal('steel'))
    rod((X[0],0,0),(X[0],0,40),1.4,'oak',2.7);rod((X[0],0,0),(X[0],0,3.6),1.46,b,1.6);cap(X[0],40)
    P=[(1.5,0),(1.9,.6),(1.9,3),(1.3,4),(1.7,5.4),(2.7,12),(3,18),(2.3,24),(1.6,26),(2.4,27),(2.5,28.4),(1.7,29.6),(2.8,31.4),(2.8,38)];lathe(spline(P,n=7),wood('walnut',2),X[1],0,0);cap(X[1],38)
    V=[];n=4
    a=np.array([(-1,-1),(1,-1),(1,1),(-1,1)]);o=mesh(np.concatenate([np.c_[a*1.6,np.zeros(4)],np.c_[a*3.1,np.full(4,34)]]),[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],wood('oak',2),(X[2],0,0),(0,0,20));bev(o,.35);cap(X[2],34,3.4)
    for s in(-1,1):tube([(X[3]+s*5.2,0,41)]+[tuple(p) for p in corner([(X[3]+s*5.2,0,41),(X[3]+s*.9,0,.8),(X[3],0,.62)],1.4)],.62,k)
    slab(rrect(15,9,1.2),X[3],0,41,.6,k,.2)
    lathe([(2.6,0),(2.6,.5),(1.7,1.4),(1.5,3),(1.9,26),(2.9,28)],b,X[4],0,0);cap(X[4],28)
    lathe([(4.2,0),(5.2,1),(5.6,5),(5,9),(4.6,11)],wood('walnut',2),X[5],0,0);cap(X[5],11,4)
    return dict(yaw=-16,tilt=11,fill=.84)

@product('table-tops')
def _():
    a=80;co,si=math.cos(math.radians(a)),math.sin(math.radians(a));w='light';off=[0]
    def top(P,x,t,m,b):
        H=np.ptp(P[:,1]);n=off[0];slab(P,x,9+H/2*co-n*si,3.2+H/2*si+n*co,t,m,b,(a,0,0));off[0]+=t+.15
    box(0,0,0,150,40,3.2,w,.6);box(0,-18.6,3,150,2.4,3,w,.5)
    for s in(-1,1):beam((s*52,18,2),(s*52,18.6+6,64),6,3,w,.5);box(s*52,18,0,6,34,3,w,.5)
    top(rrect(156,84,9),0,4,'oak',1.1);top(superellipse(74,74,2),-34,3.2,'walnut',1.2);off[0]-=3.35;top(superellipse(60,60,2),38,2.8,stone('#e9e1d2','#a3937b',2.4,.55),.9);top(rrect(38,38,4),12,2.4,stone('#4f5b50','#cfd3c4',3,.45),.6)
    return dict(yaw=-24,tilt=10,fill=.8)
#P>>
# ── the studio ──
def points():
    dg=bpy.context.evaluated_depsgraph_get();A=[]
    for o in S.objects:
        if o.type in('MESH','CURVE'):
            e=o.evaluated_get(dg);me=e.to_mesh();a=np.empty(len(me.vertices)*3,'f');me.vertices.foreach_get('co',a);M=np.array(o.matrix_world);A.append(a.reshape(-1,3)@M[:3,:3].T+M[:3,3]);e.to_mesh_clear()
    return np.concatenate(A)
def shoot(out,size,spp,yaw=-32,tilt=13,lens=75,fill=.77,lift=0.,card=False):
    P=points();lo,hi=P.min(0),P.max(0);mid=(lo+hi)/2;k=max(hi-lo)/2;P=P[::max(1,len(P)//60000)];print('size cm',np.round((hi-lo)*100,1),'low',round(lo[2]*100,2))
    ya,ti=math.radians(yaw),math.radians(tilt);f=np.array([-math.sin(ya)*math.cos(ti),math.cos(ya)*math.cos(ti),-math.sin(ti)]);r=np.array([math.cos(ya),math.sin(ya),0]);u=np.cross(r,f);t=2*18/lens;D=k*4;z=min(1.9,max(.85,(k/.5)**.7))
    for i,v in TEX:i.default_value=[q/z if q>20 else q for q in v] if isinstance(v,tuple) else v/z
    c=mid.copy()
    for _ in range(14):
        q=P-(c-f*D);zz=q@f;a,b=q@r/zz,q@u/zz;D*=max(np.ptp(a),np.ptp(b))/(t*fill);c=c+r*(a.max()+a.min())/2*D+u*((b.max()+b.min())/2+lift*t)*D
    cam=bpy.data.cameras.new('c');cam.lens=lens;cam.sensor_width=36;cam.clip_end=500;co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;co.location=c-f*D;co.rotation_euler=Vector(f).to_track_quat('-Z','Y').to_euler()
    # floor that curves into the wall, square to the camera
    g=G('paper');g.set(Base_Color=lin('#f4f1ea'),Roughness=.95);g.bump((g.noise(30/k,detail=6),.04,.004));R=1.6*k;yb=(P@np.array([-math.sin(ya),math.cos(ya),0])).max()-(mid@np.array([-math.sin(ya),math.cos(ya),0]))+1.5*k;prof=[(-14*k,0),(yb,0)]+[(yb+R*math.sin(a),R-R*math.cos(a)) for a in np.linspace(0,pi/2,24)[1:]]+[(yb+R,16*k)];V=[(x*16*k,p,h) for p,h in prof for x in(-1,1)];o=mesh(np.array(V)*100,[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(prof)-1)],g.m,(mid[0]*100,mid[1]*100,min(0,lo[2])*100-.02),(0,0,yaw));
    rz=Matrix.Rotation(ya,3,'Z');ctr=Vector((mid[0],mid[1],lo[2]+(hi[2]-lo[2])*.4))
    def area(at,sx,sy,e,col,aim=(0,0,0)):
        l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx*k;l.size_y=sy*k;l.energy=e*k*k;l.color=lin(col)[:3];o=bpy.data.objects.new('a',l);p=ctr+rz@Vector(at)*k;o.location=p;o.rotation_euler=(ctr+rz@Vector(aim)*k-p).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(o);return o
    area((-4.6,-2.2,3.5),3.4,3.2,250,'#fff6ea');area((4.2,-4.4,2.4),4,3.2,34,'#fffaf3');area((-.2,.4,5.2),5,3.5,26,'#fffaf2');area((0,-.6,5.4),9,2,150,'#fffaf2',(0,4.4,1.6))
    if card:                                                                       # what a mirror sees: a calm, light room, for reflections only
        for o in S.objects:
            if o.type=='LIGHT':o.visible_glossy=False
        q=G('room');h=q.rng(q.N.new('ShaderNodeSeparateXYZ').outputs[1],-.4,.4,0.,1.);q.L.new(q.co,[n for n in q.N if n.type=='SEPXYZ'][0].inputs[0]);q.set(Base_Color=(0,0,0,1),Specular_IOR_Level=0.,Emission_Strength=.95,Emission_Color=q.ramp(h,[(.0,lin('#b5ab99')),(.46,lin('#cfc6b6')),(.52,lin('#e6dece')),(1.,lin('#fbf4e6'))]))
        bpy.ops.mesh.primitive_plane_add(size=2,location=co.location-Vector(f)*2*k);o=bpy.context.object;o.scale=(18*k,14*k,1);o.rotation_euler=co.rotation_euler;o.data.materials.append(q.m);o.visible_camera=o.visible_diffuse=o.visible_shadow=o.visible_transmission=False
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=lin('#f5efe4');b.inputs[1].default_value=.32
    S.render.engine='CYCLES';C=S.cycles;C.device='CPU';C.samples=spp;C.use_adaptive_sampling=True;C.adaptive_threshold=.04;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.max_bounces=6;C.diffuse_bounces=3;C.glossy_bounces=3;C.transmission_bounces=6;C.transparent_max_bounces=6;C.caustics_reflective=C.caustics_refractive=False;C.sample_clamp_indirect=6
    S.render.resolution_x=S.render.resolution_y=size;S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_mode='RGB';S.view_settings.view_transform='Standard';e=out+'.exr';S.render.filepath=e;print('built',round(time.time()-T0));bpy.ops.render.render(write_still=True);print('rendered',round(time.time()-T0))
    # grade: the paper always comes out at the same tone, then a soft shoulder and a very small bloom
    from PIL import Image
    im=bpy.data.images.load(e);a=np.empty(size*size*4,'f');im.pixels.foreach_get(a);a=a.reshape(size,size,4)[::-1,:,:3].copy();n=size//14;T=np.array(lin('#efe9dd')[:3]);q=[np.median(b.reshape(-1,3),0) for b in(a[:n,:n],a[:n,-n:],a[-n:,:n],a[-n:,-n:])];q=[np.log(T*t/np.maximum(b,.02)) for b,t in zip(q,(1,.985,.985,.95))];v,u=np.meshgrid(np.linspace(0,1,size),np.linspace(0,1,size),indexing='ij');v,u=v[...,None],u[...,None];a*=np.exp(q[0]*(1-u)*(1-v)+q[1]*u*(1-v)+q[2]*(1-u)*v+q[3]*u*v);print('gain',np.round(np.exp(np.mean(q,0)),2))
    a=np.where(a>.84,.84+.16*(1-np.exp(-(a-.84)/.16)),a);s=np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-6,1)**(1/2.4)-.055);s=s+(s-.5)*.05*(1-abs(2*s-1));o=Image.fromarray((np.clip(s,0,1)*255+.5).astype('uint8'));o.save(out,quality=88,method=6) if out.endswith('.webp') else o.save(out);os.remove(e);print(out,os.path.getsize(out)//1024,'KB')
if __name__=='__main__':
    if sys.argv[1]=='list':print(*PRODUCTS)
    else:
        i=sys.argv[1];s=zlib.crc32(i.encode());random.seed(s);np.random.seed(s%2**31);v=PRODUCTS[i]() or {};shoot(sys.argv[4],int(sys.argv[2]),int(sys.argv[3]),**v)
