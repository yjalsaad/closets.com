# The catalogue pictures of everything that is a cabinet, desk, door, panel, counter or a component: python case.py OUTDIR SIZE SAMPLES [id ...]
# No ids = every product that has no picture in OUTDIR yet. Sizes here are centimetres: x right, y away from the viewer (0 = front of the piece), z up.
# Materials, books, vases, clothes and plants are the ones of scene.py, taken from its text, so a change of the house look there arrives here too.
import bpy,sys,math,random,os,bmesh,time
import numpy as np
from mathutils import Vector,Matrix
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__));SRC=open(HERE+'/scene.py').read()
cutout=lambda a,b:SRC[SRC.index(a):SRC.index(b,SRC.index(a))]
PARTS=compile(cutout('def lin(',"F=J['finish']")+cutout('def calm(','hx=calm')+cutout('black=mat(','# ── the piece')+cutout('LINEN=','T=.018'),'scene.py','exec')
WOODS={'oak':'#c9a777','walnut':'#77523a','ash':'#dcc7a2','teak':'#a87446','birch':'#e2cfa9','smoked':'#54392a','oakd':'#b68f5b','walnutd':'#62412d','ashd':'#c9ad85','teakd':'#935f36'}
PAINT={'sand':'#dcc7a4','sage':'#9caa94','forest':'#3c4b41','white':'#eae7e0','cream':'#e9e0cd','mist':'#9fafb3','navy':'#33465c','graphite':'#3b3a3b','clay':'#b7694c','rose':'#c98f86','apricot':'#e0ab72','grey':'#b9b8b2','plaster':'#d6ccb9','blush':'#dfc3b3'}
CACHE={}
def fresh(name):
    global S
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;CACHE.clear();random.seed(sum(map(ord,name))*7);globals().update(S=S);exec(PARTS,globals());globals().update(cube=cube_,rod=rod_)
def paint(h):return mat('p'+h,calm(h,.93,.16),rough=(.34,.46),bump=.10,bscale=420,coat=.10)
def make(k):
    a,_,ax=k.partition('|')
    if a in WOODS:return wood(k,calm(WOODS[a],.95,.08),'xyz'.index(ax or 'z'))
    if a in PAINT:return paint(PAINT[a])
    if a[0]=='#':return paint(a)
    if a=='ply':return wood(k,'#cda873','xyz'.index(ax or 'x'),spread=.12)
    if a=='plyd':return wood(k,'#9b7146','xyz'.index(ax or 'x'),spread=.15)
    if a=='mdf':return mat(k,'#b08d66',rough=(.75,.9),bump=.35,bscale=900)
    if a=='felt':return mat(k,'#8f9a93',rough=(.9,1),bump=.8,bscale=700,sheen=.6)
    if a=='feltsand':return mat(k,'#c9b99c',rough=(.9,1),bump=.8,bscale=700,sheen=.6)
    if a=='cane':return mat(k,'#d3b483',rough=(.6,.8),bump=.9,weave=55)
    if a=='basket':return mat(k,'#c19a66',rough=(.7,.9),bump=1.2,weave=30)
    if a=='leather':return mat(k,'#8a5a3a',rough=(.45,.6),bump=.35,bscale=260)
    if a=='dark':return mat(k,'#23211f',rough=(.5,.7),bump=.05)
    if a=='rubber':return mat(k,'#2c2b2a',rough=(.6,.8),bump=.1,bscale=300)
    if a=='mirror':return mat(k,'#e9ecea',rough=(.012,.02),bump=0,metal=1)
    if a=='screen':return mat(k,'#0d1013',rough=(.07,.12),bump=0,coat=1)
    if a=='white-gloss':return mat(k,'#f3f1ec',rough=(.12,.2),bump=.02,coat=.6)
    if a=='china':return mat(k,'#efeae0',rough=(.15,.25),bump=.03,coat=.5)
    if a=='blackstone':return stone(k,'#2c2d2c','#5b5a56',.35)
    if a=='marble':return stone(k,'#ece8e0','#a79f94',.5)
    if a=='quartz':return stone(k,'#e2dacb','#cdbfa9',.4,9)
    if a=='greenstone':return stone(k,'#43564b','#7d9080',.4,5)
    if a=='pane':
        m=bpy.data.materials.new(k);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;N.remove(N['Principled BSDF']);t=N.new('ShaderNodeBsdfTransparent');t.inputs[0].default_value=(.975,.985,.98,1);g=N.new('ShaderNodeBsdfGlossy');g.inputs['Roughness'].default_value=.02
        f=N.new('ShaderNodeFresnel');f.inputs[0].default_value=1.45;q=N.new('ShaderNodeMath');q.operation='MULTIPLY';q.inputs[1].default_value=.8;L.new(f.outputs[0],q.inputs[0]);x=N.new('ShaderNodeMixShader');L.new(q.outputs[0],x.inputs[0]);L.new(t.outputs[0],x.inputs[1]);L.new(g.outputs[0],x.inputs[2]);L.new(x.outputs[0],N['Material Output'].inputs[0]);return m
    if a=='glow':return mat(k,'#fff0d6',rough=(.8,.9),sss=.3,emit=.42)
    return {'black':black,'brass':brass,'steel':steel}[a]
def stone(k,base,vein,amt,sc=3):
    m=mat(k,base,rough=(.12,.24),bump=.01,coat=.3);N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF'];tc=N.new('ShaderNodeTexCoord');n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=10;n.inputs['Distortion'].default_value=1.8;L.new(tc.outputs['Object'],n.inputs['Vector'])
    a=N.new('ShaderNodeMath');a.operation='SUBTRACT';a.inputs[1].default_value=.5;q=N.new('ShaderNodeMath');q.operation='ABSOLUTE';L.new(n.outputs[0],a.inputs[0]);L.new(a.outputs[0],q.inputs[0]);r=N.new('ShaderNodeMapRange');r.inputs['From Max'].default_value=.02;r.inputs['To Min'].default_value=amt;r.inputs['To Max'].default_value=0;L.new(q.outputs[0],r.inputs['Value'])
    x=N.new('ShaderNodeMix');x.data_type='RGBA';x.inputs[6].default_value=lin(base);x.inputs[7].default_value=lin(vein);L.new(r.outputs[0],x.inputs[0]);L.new(x.outputs[2],b.inputs['Base Color']);return m
def M(m,dim=None):
    """a name -> the material; wood without an axis runs along the longest side"""
    if not isinstance(m,str):return m
    if dim and '|' not in m and m in ('oak','walnut','ash','teak','birch','smoked','ply','plyd'):m+='|'+'xyz'[max(range(3),key=lambda i:dim[i])]
    if m not in CACHE:CACHE[m]=make(m)
    return CACHE[m]
# ── shapes ──
def solid(vs,fs,m,at=(0,0,0),bev=0,flat_=False):
    me=bpy.data.meshes.new('s');me.from_pydata(vs,[],fs);b=bmesh.new();b.from_mesh(me);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(me);b.free();o=bpy.data.objects.new('s',me);S.collection.objects.link(o);o.location=at;me.materials.append(m)
    return o if flat_ else smooth(o,bev)
def cube_(x0,y0,z0,x1,y1,z1,m,bev=.0016,parent=None):
    x0,x1=sorted((x0,x1));y0,y1=sorted((y0,y1));z0,z1=sorted((z0,z1));c=Vector(((x0+x1)/2,(y0+y1)/2,(z0+z1)/2));a,b,h=(x1-x0)/2,(y1-y0)/2,(z1-z0)/2
    o=solid([(i*a,j*b,k*h) for k in(-1,1) for j in(-1,1) for i in(-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(1,5,7,3),(3,7,6,2),(2,6,4,0)],m,c,min(bev,min(a,b,h)*.6))
    if parent:o.location=c-parent.location;o.parent=parent
    return o
def rod_(a,b,r,m,parent=None,v=32,r2=None):
    a,b=Vector(a),Vector(b);q=b-a;L=q.length;r2=r if r2 is None else r2;c=[(math.cos(2*math.pi*i/v),math.sin(2*math.pi*i/v)) for i in range(v)]
    o=solid([(x*r,y*r,-L/2) for x,y in c]+[(x*r2,y*r2,L/2) for x,y in c],[(i,(i+1)%v,v+(i+1)%v,v+i) for i in range(v)]+[tuple(range(v)),tuple(range(v,2*v))],m,(a+b)/2,min(r,r2,L)*.2 if v>12 else 0);o.rotation_euler=q.to_track_quat('Z','Y').to_euler()
    if parent:l=o.location.copy();o.parent=parent;o.location=l-parent.location
    return o
def box(x,y,z,w,d,h,m,bev=.12):return cube_(x/100,y/100,z/100,(x+w)/100,(y+d)/100,(z+h)/100,M(m,(w,d,h)),bev/100)
def bar(a,b,r,m,r2=None):return rod_([v/100 for v in a],[v/100 for v in b],r/100,M(m,[abs(b[i]-a[i]) for i in range(3)]),r2=None if r2 is None else r2/100)
def turn(pts,m,x,y,z,thick=0,v=64):return lathe([(r/100,h/100) for r,h in pts],M(m),(x/100,y/100,z/100),v,thick/100)
def prism(p,L,m,x=0,y=0,z=0,axis='x',bev=.05,mitre=(0,0)):
    """an outline pushed along an axis: x (y,z) · y (x,z) · z (x,y); a mitre slides the ends with the second number"""
    n=len(p);ax='xyz'.index(axis);vs=[]
    for e in(0,1):
        for u,v in p:s=e*L+mitre[e]*v;vs.append([(s,u,v),(u,s,v),(u,v,s)][ax])
    c=[(min(q[i] for q in vs)+max(q[i] for q in vs))/2 for i in range(3)];dim=[max(q[i] for q in vs)-min(q[i] for q in vs) for i in range(3)]
    return solid([[(q[i]-c[i])/100 for i in range(3)] for q in vs],[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],M(m,dim),[(c[0]+x)/100,(c[1]+y)/100,(c[2]+z)/100],bev/100)
def pipe(pts,r,m,curve=True,closed=False):
    c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=r/100;c.bevel_resolution=6;c.resolution_u=16;c.use_fill_caps=True;s=c.splines.new('BEZIER' if curve else 'POLY');P=s.bezier_points if curve else s.points;P.add(len(pts)-1)
    for q,a in zip(P,pts):
        q.co=[v/100 for v in a] if curve else [v/100 for v in a]+[1]
        if curve:q.handle_left_type=q.handle_right_type='AUTO'
    s.use_cyclic_u=closed;c.materials.append(M(m));o=bpy.data.objects.new('c',c);S.collection.objects.link(o);return o
def cut(o,*cs):
    """drill holes: ('b',x,y,z,w,d,h) or ('c',(x,y,z),(x,y,z),r)"""
    for c in cs:
        k=box(*c[1:],o.data.materials[0],0) if c[0]=='b' else bar(*c[1:],'dark');k.modifiers.clear();k.hide_render=True;k['cutter']=1;b=o.modifiers.new('c','BOOLEAN');b.operation='DIFFERENCE';b.solver='EXACT';b.object=k;o.modifiers.move(len(o.modifiers)-1,0)
    return o
class put:
    """everything made inside moves and turns together (degrees)"""
    def __init__(s,x=0,y=0,z=0,rz=0,rx=0,ry=0):s.l=(x/100,y/100,z/100);s.r=[math.radians(v) for v in(rx,ry,rz)]
    def __enter__(s):s.b=set(S.objects);return s
    def __exit__(s,*a):
        n=[o for o in S.objects if o not in s.b and o.parent is None];e=bpy.data.objects.new('g',None);S.collection.objects.link(e);e.location=s.l;e.rotation_euler=s.r
        for o in n:o.parent=e
arc=lambda cx,cy,r,a,b,n=16:[(cx+r*math.cos(math.radians(a+(b-a)*i/n)),cy+r*math.sin(math.radians(a+(b-a)*i/n))) for i in range(n+1)]
def rrect(w,d,r,n=10):return arc(w-r,r,r,-90,0,n)+arc(w-r,d-r,r,0,90,n)+arc(r,d-r,r,90,180,n)+arc(r,r,r,180,270,n)
# ── parts of furniture ──
def pull(kind,x,y,z,up,L=16):
    """a handle whose foot is on the plane y"""
    if not kind:return
    m={'bar':'black','brass':'brass','steel':'steel'}.get(kind)
    if m:
        a,b=((x,y-2.8,z-L/2),(x,y-2.8,z+L/2)) if up else ((x-L/2,y-2.8,z),(x+L/2,y-2.8,z));bar(a,b,.55,m)
        for t in(.12,.88):q=[a[i]+(b[i]-a[i])*t for i in range(3)];bar(q,(q[0],y+.05,q[2]),.42,m)
    elif kind in('knob','bknob','wknob'):
        with put(x,y,z,rx=90):turn([(.9,0),(.55,.5),(.6,1.2),(1.45,1.9),(1.6,2.5),(1.35,2.9),(.6,3.05)],{'knob':'brass','bknob':'black','wknob':'oak'}[kind],0,0,0,v=40)
    elif kind=='cup':
        with put(x,y,z):prism([(0,0),(0,2.6)]+arc(-.1,-.2,2.7,90,180,8),9.5,'brass',x=-4.75)
    elif kind=='strap':
        with put(x,y,z):prism([(0,2),(-.25,2),(-1.6,.3),(-1.7,-3.6),(-1.4,-3.6),(-1.3,.2),(0,1.6)],2.4,'leather',x=-1.2)
    elif kind=='edge':box(x-(0.6 if up else L/2),y-.9,z-(L/2 if up else .6),1.2 if up else L,1,L if up else 1.2,'black',.2)
def front(w,h,m,style='flat',t=1.9,grain='z'):
    """a door or drawer front from (0,-t,0) to (w,0,h)"""
    fm=m+'|'+grain if isinstance(m,str) and m in WOODS else m
    if style=='flat':box(0,-t,0,w,t,h,fm,.18)
    elif style in('shaker','glass','cane','louvre','mirror'):
        r=min(6.5,w*.22,h*.28) if style!='glass' else min(4.2,w*.2);z1=m+'|z' if m in WOODS else m;x1=m+'|x' if m in WOODS else m
        box(0,-t,0,r,t,h,z1);box(w-r,-t,0,r,t,h,z1);box(r,-t,0,w-2*r,t,r,x1);box(r,-t,h-r,w-2*r,t,r,x1);a=(r-.4,-t+1.0,r-.4,w-2*r+.8,.6,h-2*r+.8)
        if style=='louvre':
            n=int((h-2*r)/3.6)
            for i in range(n):
                with put(0,-t/2,r+(i+.5)*(h-2*r)/n,rx=-38):box(r-.2,-1.7,-.35,w-2*r+.4,3.4,.7,x1,.1)
        else:box(*a,{'shaker':fm,'glass':'pane','cane':'cane','mirror':'mirror'}[style],.05)
    elif style in('slat','flute'):
        box(0,-t+.7,0,w,t-.7,h,fm,.05);n=max(2,round(w/(2.6 if style=='slat' else 3)));p=w/n
        for i in range(n):
            if style=='slat':box(i*p+.35,-t-.3,0,p-.7,1.1,h,fm,.12)
            else:prism(arc(i*p+p/2,-t+.75,p/2-.06,180,360,8),h,fm,axis='z',bev=0)
def door(x,z,w,h,m,hinge='l',open=0,hand='bar',style='flat',hp='m',t=1.9,y=-.2,L=None):
    L=L or (28 if h>120 else 16 if h>45 else 12);l=hinge=='l'
    with put(x+(0 if l else w)+((1.7 if l else -1.7) if open else 0),y,z,rz=-open if l else open):
        with put(0 if l else -w):
            front(w,h,m,style,t);hx=w-3.6 if l else 3.6;pull(hand,hx,-t,{'m':h/2,'t':h-5-L/2,'b':5+L/2}[hp],True,L)
            if open:
                for k in([.1,.9] if h<110 else [.08,.36,.64,.92]):cx=2.6 if l else w-2.6;bar((cx,-.05,h*k),(cx,.12,h*k),1.75,'steel');box(cx-(1.6 if l else .2),0,h*k-.75,1.8,1.5,1.5,'steel')
def drawer(x,z,w,h,d,m,open=0,hand='bar',style='flat',fill=None,box_m='birch',t=1.9,y=-.2,L=None,grain='x'):
    L=L or (min(32,w*.34) if w>30 else 12)
    with put(x,y-open,z):
        front(w,h,m,style,t,grain);pull(hand,w/2,-t,h-4.5 if h>24 else h/2,False,L)
        if open:
            a,b=2.6,w-2.6;s=min(h-5,18) if h>8 else h-2;D=d-6;s2=max(s,h*.55)
            box(a,0,1.6,1.4,D,s2,box_m);box(b-1.4,0,1.6,1.4,D,s2,box_m);box(a+1.4,D-1.4,1.6,b-a-2.8,1.4,s2-1,box_m);box(a+1.4,.02,1.6,b-a-2.8,1.2,s2,box_m);box(a+1.4,1.2,2,b-a-2.8,D-2.6,.8,box_m)
            box(a-1.1,2,1.6+s2*.3,1,D+3,2.6,'steel',.05);box(b+.1,2,1.6+s2*.3,1,D+3,2.6,'steel',.05)
            if fill:
                with put(0,1.6):(FILL[fill] if isinstance(fill,str) else fill)(a+2,2.9,b-a-4,s2,D-4)
def shelves(n,x,z,w,h,d,m,fill=None,t=1.8,y=1):
    """n boards in an opening, a filling for every level from the bottom up"""
    g=(h-n*t)/(n+1)
    for i in range(n+1):
        z0=z+i*(g+t)
        if i:box(x+.05,y,z0-t,w-.1,d-y-1,t,m)
        f=fill[i%len(fill)] if fill else None
        if f:FILL[f](x,z0+.05,w,g,d-1) if isinstance(f,str) else f(x,z0+.05,w,g,d-1)
def unit(w,h,d,body,cols,face=None,hand='bar',style='flat',t=1.8,x=0,y=0,z=0,back=None,inside=None):
    """a cabinet of real boards. cols=[(share,[(share,kind,{options}),...top down])]; kind: o open · d/dr door hinged left/right · dd pair · w drawer · - nothing"""
    face=face or body;ins=inside or body
    with put(x,y,z):
        box(0,0,0,t,d,h,body);box(w-t,0,0,t,d,h,body);box(t,.05,0,w-2*t,d-.1,t,body);box(t,.05,h-t,w-2*t,d-.1,t,body);box(t-.4,d-1.6,t-.4,w-2*t+.8,.8,h-2*t+.8,back or ins,0)
        n=len(cols);iw=w-2*t-(n-1)*t;sw=sum(c[0] for c in cols);x0=t
        for i,(cw,rows) in enumerate(cols):
            W=iw*cw/sw
            if i:box(x0-t,.1,t,t,d-1.7,h-2*t,ins)
            ih=h-2*t-(len(rows)-1)*t;sh=sum(r[0] for r in rows);zt=h-t
            for j,r in enumerate(rows):
                k,o=r[1],(r[2] if len(r)>2 else {});H=ih*r[0]/sh;z0=zt-H
                if j<len(rows)-1:box(x0,.12,z0-t,W,d-1.8,t,ins)
                l,rr=(t if i==0 else t/2)-.15,(t if i==n-1 else t/2)-.15;u,b=(t if j==0 else t/2)-.15,(t if j==len(rows)-1 else t/2)-.15
                fx,fz,fw,fh=x0-l,z0-b,W+l+rr,H+u+b;a=dict(hand=o.get('hand',hand),style=o.get('style',style));fm=o.get('face',face);op=o.get('open',0)
                if k in('o','g') or op and k!='w' or a['style']=='glass':shelves(o.get('n',0),x0,z0,W,H,d-1,ins,o.get('fill'),t,.6 if k=='o' else 2.5)
                if k in('d','dr'):door(fx,fz,fw,fh,fm,'l' if k=='d' else 'r',op,hp=o.get('hp','m'),**a)
                elif k=='dd':
                    q=fw/2-.15;ol,orr=op if isinstance(op,tuple) else (op,op);door(fx,fz,q,fh,fm,'l',ol,hp=o.get('hp','m'),**a);door(fx+q+.3,fz,q,fh,fm,'r',orr,hp=o.get('hp','m'),**a)
                elif k=='w':drawer(fx,fz,fw,fh,d,fm,op,fill=o.get('fill'),**a)
                zt=z0-t
            x0+=W+t
def legs(w,d,h,m='black',kind='sq',ins=6,y=0,x=0,r=1.6):
    for a in(ins,w-ins):
        for b in(ins,d-ins):
            if kind=='sq':box(x+a-r,y+b-r,0,2*r,2*r,h,m,.15)
            else:bar((x+a+(a-w/2)*.05,y+b+(b-d/2)*.1,0),(x+a,y+b,h),r*.62,m,r)
def plinth(w,d,h=8,m='graphite',x=0,y=0):box(x+.5,y+4,0,w-1,d-6,h,m)
def top(w,d,z,h,m,x=0,y=0,over=1.5,bev=.2):return box(x-over,y-over-.8,z,w+2*over,d+over+.8,h,m,bev)
def sink(slab,x,y,z,w=50,d=38,deep=18,m='steel',tap='steel'):
    """a hole in the worktop with a real bowl under it and a tap behind"""
    cut(slab,('b',x,y,z-8,w,d,16));q=.5;zz=z-deep
    for a in((x-q,y-q,zz,q,d+2*q,deep-.6),(x+w,y-q,zz,q,d+2*q,deep-.6),(x,y-q,zz,w,q,deep-.6),(x,y+d,zz,w,q,deep-.6),(x,y,zz-.4,w,d,q)):box(*a,m,.02)
    bar((x+w/2,y+d/2,zz+.1),(x+w/2,y+d/2,zz+.5),3.6,'black');tapp(x+w/2,y+d+4.5,z,tap)
def tapp(x,y,z,m='steel',h=30):
    bar((x,y,z),(x,y,z+1),2.6,m);pipe([(x,y,z),(x,y,z+h*.75),(x,y-5,z+h*.98),(x,y-14,z+h*.98),(x,y-18,z+h*.72)],1.1,m);bar((x+1,y,z+7),(x+4.5,y,z+7),1,m);bar((x+4.3,y,z+7),(x+6,y-1,z+13),.4,m)
def hob(x,y,z,w=58,d=50):
    box(x,y,z,w,d,.6,'screen',.1)
    for a,b,r in((.27,.3,8),(.73,.3,10),(.27,.72,10),(.73,.72,8)):
        for q in(r,r-.35):bar((x+w*a,y+d*b,z+.5),(x+w*a,y+d*b,z+.62+(r-q)*.1),q,'grey' if q==r else 'screen')
# ── things ──
C=lambda v:v/100
def f_books(x,z,w,h,d,s=.75):books(C(x+.8),C(min(d-1.5,19)),C(z),C(w*s),C(h-2),40)
def f_bookfull(x,z,w,h,d):books(C(x+.6),C(min(d-1.5,19)),C(z),C(w-1.5),C(h-2),60)
def f_vase(x,z,w,h,d):vase(C(x+w*random.uniform(.4,.6)),C(min(d*.5,18)),C(z),C(min(h*.72,26)))
def f_flat(x,z,w,h,d):
    zz=flat(C(x+w*.45),C(min(d-3,21)),C(z),random.choice((2,3)))
    if h>19:bowl(C(x+w*.45),C(12),zz,.055)
def f_bowl(x,z,w,h,d):bowl(C(x+w/2),C(min(d/2,16)),C(z),C(min(12,w*.3)))
def f_mix(x,z,w,h,d):
    if w>46:f_books(x,z,w,h,d,.45);vase(C(x+w-13),C(min(d*.5,16)),C(z),C(min(h*.65,19)))
    else:random.choice((f_books,f_vase,f_flat))(x,z,w,h,d)
def f_fold(x,z,w,h,d):
    n=max(1,int((w-4)//31));cw=(w-4)/n
    for i in range(n):folded(C(x+2+i*cw+1),C(min(d-2,36)),C(z),C(min(cw-3,32)),C(min(d-6,32)),max(2,min(int((h-5)/3.2),random.randint(3,6))))
def f_towel(x,z,w,h,d):
    n=max(1,int((w-4)//31));cw=(w-4)/n
    for i in range(n):
        q=z
        for k in range(max(2,min(int((h-5)/5.4),random.randint(3,5)))):
            t=random.uniform(4.6,5.4);c=random.choice((cloth[6],cloth[0],cloth[6],cloth[1]))
            for s in(0,.5):cube(C(x+3+i*cw),C(4),C(q+s*t),C(x+2+i*cw+min(cw-3,32)),C(min(d-2,32)),C(q+(s+.48)*t),c,.011)
            q+=t*.98
def f_hang(x,z,w,h,d,long=False):
    yc=min(d/2,28);zt=z+h-5;bar((x,yc,zt),(x+w,yc,zt),1.25,'steel');q=x+7
    while q<x+w-6:garment(C(q),C(yc),C(zt),C(min(h-16,random.uniform(100,130) if long else random.uniform(70,98))),C(min(44,d-8)),random.choice(cloth));q+=random.uniform(5,7.4)
def f_hanglong(*a):f_hang(*a,long=True)
def plates(x,y,z,n,r=12):
    for i in range(n):turn([(r*.55,0),(r*.6,.15),(r*.75,.5),(r,1.5)],'china',x,y,z+i*.9,.35,48)
def cups(x,y,z,n=1,m='china'):
    for i in range(n):
        turn([(2.4,0),(3.2,.5),(3.9,4),(4,8)],m,x+i*10,y,z,.35,40);pipe([(x+i*10+3.9,y,z+6.8),(x+i*10+6.4,y,z+6),(x+i*10+6.2,y,z+3),(x+i*10+3.7,y,z+2.2)],.4,m)
def f_plates(x,z,w,h,d):
    y=min(d/2,15);n=max(1,int(w//29))
    for i in range(n):
        q=x+w*(i+.5)/n
        if i%2==0:plates(q,y,z,int(min(8,h/2.5)),min(12,d/2-3,w/n/2-1.5))
        else:
            for k in range(3):turn([(3,0),(5,.8),(7.4,3.2),(8,5.6)],clay[(i+1)%4],q,y,z+k*2.3,.35,48)
def f_cups(x,z,w,h,d):
    n=max(1,int((w-3)//11.5));[cups(x+6+i*11.5,min(d/2,14),z) for i in range(n)]
def f_wineglass(x,z,w,h,d):
    n=max(1,int((w-2)//9))
    for i in range(n):turn([(3.2,0),(3.1,.2),(.5,.7),(.4,8),(1.6,9.3),(3.7,12),(3.9,14.5),(3.2,19)],'pane',x+(i+.5)*w/n,min(d/2,14),z,.15,32)
def bottle(x,y,z,m='#2f3d30',h=30,r=3.7,lay=False):
    p=[(r*.9,0),(r,.6),(r,h*.6),(r*.9,h*.66),(r*.42,h*.76),(r*.38,h*.97),(r*.44,h*.975),(r*.44,h)]
    if lay:
        with put(x,y,z,rx=-90):turn(p,m,0,0,0,v=36);turn([(r*.41,0),(r*.41,h*.2)],random.choice(('clay','brass','#7f3b3a')),0,0,h*.81,v=30)
    else:turn(p,m,x,y,z,v=36);turn([(r+.03,0),(r+.03,h*.22)],'cream',x,y,z+h*.2,v=36)
def f_bottles(x,z,w,h,d):
    n=max(1,int((w-2)//9.5))
    for i in range(n):bottle(x+(i+.5)*w/n,min(d/2,14)+random.uniform(-2,2),z,random.choice(('#2f3d30','#5d3a22','#6f7d68','#c9b48a')),min(h-3,random.uniform(24,30)))
def jar(x,y,z,h=16,r=5,c=None):
    turn([(r*.9,0),(r,.6),(r,h-2.4),(r*.86,h-1.4)],'pane',x,y,z,.2,40);turn([(r*.93,0),(r*.93,h*random.uniform(.45,.75))],M(c or random.choice(('#c79a5e','#7a4a2c','#e6dcc4','#a7552f','#86905f','#d9c48f'))),x,y,z+.7,v=40);turn([(r*.95,0),(r*.98,.3),(r*.98,1.7),(r*.9,2)],'oak',x,y,z+h-1.5,v=40)
def f_jars(x,z,w,h,d):
    n=max(1,int((w-2)//12.5))
    for i in range(n):jar(x+(i+.5)*w/n,min(d/2,13)+random.uniform(-1.5,1.5),z,min(h-3,random.choice((13,17,20))),random.uniform(4.6,5.5))
def basket(x,y,z,w,d,h,m='basket'):
    prism(rrect(w,d,3,5),h,m,x,y,z,'z',.6);b=prism(rrect(w-2.4,d-2.4,2.4,5),.5,'dark',x+1.2,y+1.2,z+h-.1,'z');pipe([(x+a,y+b_,z+h) for a,b_ in rrect(w,d,3,5)],.8,m,False,True)
    with put(x+w/2,y,z+h*.62):prism(rrect(8,2.4,1.1,6),.3,'dark',-4,-.15,0,'y',.02)
def f_basket(x,z,w,h,d):
    n=max(1,round(w/44));cw=w/n
    for i in range(n):bw=min(cw-5,40);basket(x+i*cw+(cw-bw)/2,2.5,z,bw,min(d-6,32),min(h*.68,24))
def f_boxes(x,z,w,h,d):
    n=max(1,round(w/38));cw=w/n
    for i in range(n):
        bw=min(cw-4,33);bh=min(h*.72,24);m=random.choice(('cream','sand','sage','mist'));a=x+i*cw+(cw-bw)/2;box(a,3,z,bw,min(d-6,34),bh-5,m,.25);box(a-.3,2.7,z+bh-5,bw+.6,min(d-5.4,34.6),5,m,.3);box(a+bw/2-4,2.5,z+bh*.35,8,.3,3.4,'brass',.05);box(a+bw/2-3.5,2.4,z+bh*.35+.5,7,.3,2.4,'white',0)
def f_files(x,z,w,h,d,s=.85):
    q=x+1
    while q<x+w*s-7:
        t=random.choice((5.2,7.4));c=random.choice(('mist','sand','sage','forest','cream','clay'));hh=min(h-1.5,31);box(q,3,z,t,min(d-5,27),hh,c,.25);box(q+t/2-1.7,2.92,z+hh*.5,3.4,.2,8,'white',.02);bar((q+t/2,2.8,z+hh*.22),(q+t/2,3.2,z+hh*.22),1.1,'steel');q+=t+.15
def shoe(x,y,z,m,rz=0,L=27):
    """heel at the back (+y), toe to the viewer"""
    P=[(0,3.2,7),(.08,5.4,8.2),(.2,6.4,8.2),(.34,6.6,7.6),(.48,7.4,6.6),(.64,8.8,5),(.8,9,3.9),(.92,7.4,3.2),(1,3.4,2.2)];n=20;V=[]
    with put(x,y,z,rz=rz):
        for s,w,h in P:
            for i in range(n):a=2*math.pi*i/n;c,q=math.cos(a),math.sin(a);V.append((w/200*math.copysign(abs(c)**.8,c),-s*L/100,(1.1+h/2+h/2*math.copysign(abs(q)**.75,q))/100))
        F=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(P)-1) for i in range(n)]+[tuple(range(n)),tuple(range((len(P)-1)*n,len(P)*n))]
        o=solid(V,F,M(m),flat_=True);[setattr(p,'use_smooth',True) for p in o.data.polygons];q=o.modifiers.new('s','SUBSURF');q.render_levels=2
        ol=[(w/2+.35,-s*L) for s,w,h in P]+[(0,-L-.9)]+[(-w/2-.35,-s*L) for s,w,h in P[::-1]];prism(ol,1.5,'cream',axis='z',bev=.3)
        with put(0,-L*.2,8.72):
            e=prism([(2.1*math.cos(a/16*math.pi),3.6*math.sin(a/16*math.pi)) for a in range(32)],.7,'dark',axis='z',bev=.2)
def f_shoes(x,z,w,h,d):
    n=max(1,int((w-2)//22));cw=w/n
    for i in range(n):
        c=random.choice(('#8a5a3a','#e9e4d8','#384a46','#6f7b86','#b7694c','#2f2d2b'));q=x+(i+.5)*cw;shoe(q-5,min(d-3,31),z,c,-2,min(27,d-5));shoe(q+5,min(d-3,31),z,c,2,min(27,d-5))
def pot(x,y,z,r=11,h=10,m='graphite'):turn([(r*.95,0),(r,.6),(r,h)],m,x,y,z,.3);turn([(r+.2,0),(r+.3,.5),(r*.6,1.5),(1,1.9)],m,x,y,z+h,0);turn([(1,0),(.7,.8),(1.5,1.6),(1.4,2.4)],'brass',x,y,z+h+1.8,v=30);[pipe([(x+s*r,y-2.5,z+h*.75),(x+s*(r+3.2),y-1.6,z+h*.8),(x+s*(r+3.2),y+1.6,z+h*.8),(x+s*r,y+2.5,z+h*.75)],.45,m) for s in(-1,1)]
def f_pots(x,z,w,h,d):
    n=max(1,int(w//31))
    for i in range(n):pot(x+(i+.5)*w/n,min(d/2,20),z,min(10.5,w/n/2-4),min(10,h-6),('graphite','clay','cream')[i%3])
FILL={k[2:]:v for k,v in list(globals().items()) if k.startswith('f_')}
def lamp(x,y,z,m='brass',h=38,shade='cream'):turn([(7,0),(7.2,.8),(1.6,1.6),(1,4),(1,h*.6)],m,x,y,z);turn([(12.5,0),(9,h*.44)],'glow',x,y,z+h*.56,.2);l=bpy.data.lights.new('p','POINT');l.energy=1;l.color=lin('#ffc987')[:3];l.shadow_soft_size=.05;o=bpy.data.objects.new('p',l);o.location=(C(x),C(y),C(z+h*.75));S.collection.objects.link(o)
def plant(x,y,z,h=60,r=11,n=7,m=0,lf=.07):turn([(r*.76,0),(r,r*.3),(r*1.1,r*1.2),(r,r*1.8)],clay[m],x,y,z,.7);bar((x,y,z+r*1.5),(x,y,z+r*1.6),r*.98,'dark');branches(C(x),C(y),C(z+r*1.5),n,C(h),.5,lf)
def twigs(x,y,z,vh=24,h=45,m=0,k=0,n=5):vase(C(x),C(y),C(z),C(vh),clay[m],k);branches(C(x),C(y),C(z+vh*.9),n,C(h),.5)
def tv(x,y,z,w=120,stand=True):
    h=w*.565;box(x,y,z+(6 if stand else 0),w,2.4,h,'screen',.3);box(x+w*.2,y+2.3,z+(12 if stand else 6),w*.6,2.6,h*.6,'dark',.8)
    if stand:
        for s in(.2,.8):box(x+w*s-1.2,y-9,z,2.4,20,1,'black',.2);box(x+w*s-1,y+.5,z+.5,2,1.6,8,'black',.1)
def monitor(x,y,z,w=54,rz=0):
    with put(x,y,z,rz=rz):box(-w/2,0,12,w,2,w*.58,'screen',.25);box(-w/2+4,1.8,18,w-8,2,w*.4,'dark',.6);bar((0,4.5,0),(0,4.5,24),1.6,'steel');box(-2,2.5,20,4,3,6,'steel');box(-11,-5,0,22,17,.9,'steel',.3)
def laptop(x,y,z,rz=0):
    with put(x,y,z,rz=rz):
        box(-16,0,0,32,22,1.3,'steel',.4);box(-13.5,9,1.2,27,10,.25,'dark',.05);box(-4.5,1.6,1.2,9,6,.12,'grey',.02)
        with put(0,22,1.2,rx=-18):box(-16,-.2,0,32,.7,21,'steel',.2);box(-15.2,-.3,.9,30.4,.2,19.4,'screen',.02)
def keyboard(x,y,z):box(x,y,z,42,12,1.1,'cream',.4);[box(x+1.2+i*2.84,y+1+j*2.7,z+1,2.4,2.2,.45,'white',.12) for i in range(14) for j in range(4)];prism([(2.9*math.cos(a/12*math.pi),5*math.sin(a/12*math.pi)) for a in range(24)],2.4,'cream',x+51,y+6,z,'z',.9)
def cushion(x,y,z,w,d,h,m,rz=0,rx=0):
    with put(x,y,z,rz=rz,rx=rx):o=cube_(0,0,0,C(w),C(d),C(h),m,C(min(w,d,h)*.42));o.modifiers['b'].segments=8;o.modifiers['b'].width=C(min(w,d,h)*.42)
# ── the studio ──
PROD={}
def product(name,yaw=24,pitch=9,fill=.80,wall=0,lens=90,dof=0,light=1):
    def w(f):PROD[name]=(f,yaw,pitch,fill,wall,lens,dof,light);return f
    return w
def studio(yaw,pitch,fill,wall,lens,dof,light):
    bpy.context.view_layer.update();ob=[o for o in S.objects if o.type in('MESH','CURVE') and not o.hide_render];P=np.array([o.matrix_world@Vector(c) for o in ob for c in o.bound_box]);lo,hi=P.min(0),P.max(0);c=(lo+hi)/2;R=float(np.linalg.norm(hi-lo))/2
    fx,yb=0,hi[1]+(.0015 if wall else R*.9);r=.004*R if wall else R*.8;f=min(lo[2],0) if wall!=2 else lo[2]-R*3;w=R*14;pr=[(-R*16,f)]+[(yb-r+r*math.cos(a),f+r-r*-math.sin(a)) for a in [-math.pi/2+math.pi/2*i/24 for i in range(25)]]+[(yb,f+R*14)]
    m=mat('back','#e4e4e5',rough=(.85,.95),bump=.0);o=solid([(c[0]+s*w,y,z) for s in(-1,1) for y,z in pr],[(i,i+1,len(pr)+i+1,len(pr)+i) for i in range(len(pr)-1)],m,flat_=True)
    for p in o.data.polygons:p.use_smooth=True
    cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;cam.lens=lens;cam.sensor_width=36;cam.clip_end=500;cam.clip_start=.01;a,b=math.radians(yaw),math.radians(pitch);dr=Vector((-math.sin(a)*math.cos(b),-math.cos(a)*math.cos(b),math.sin(b)));t=Vector(c);D=R*2*lens/36
    vw=Vector((dr.x,dr.y,0)).normalized() if pitch<=16 else dr;co.rotation_euler=(-vw).to_track_quat('-Z','Y').to_euler();q=co.rotation_euler.to_matrix();rx,up=q@Vector((1,0,0)),q@Vector((0,1,0));k=lens/36
    PV=np.array([o.matrix_world@v.co for o in ob if o.type=='MESH' for v in list(o.data.vertices)[::1 if len(o.data.vertices)<200 else 5]]+[tuple(p) for o in ob if o.type=='CURVE' for p in [o.matrix_world@Vector(c) for c in o.bound_box]])
    for _ in range(12):
        e=t+dr*D;v=PV-np.array(e);z=-(v@np.array(vw));u=(v@np.array(rx))/z*k;n=(v@np.array(up))/z*k;mu,mn=(u.min()+u.max())/2,(n.min()+n.max())/2;t=t+rx*float(mu*D/k);cam.shift_y=float(mn+.012) if vw is not dr else 0;t=t if vw is not dr else t+up*float((mn+.012)*D/k);D*=max(np.ptp(u),np.ptp(n))/fill
    co.location=t+dr*D
    if dof:cam.dof.use_dof=True;cam.dof.focus_distance=D-R*.35;cam.dof.aperture_fstop=dof
    def area(p,sx,sy,e,col):
        l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx*R;l.size_y=sy*R;l.energy=e*R*R*light;l.color=lin(col)[:3];o=bpy.data.objects.new('a',l);o.location=Vector(c)+Vector(p)*R;o.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(o)
    area((-3.6,-2.9,2.5),1.5,1.7,190,'#fff3e2');area((2.8,-4.2,1.6),3.2,3,46,'#fffaf3');area((-.2,-.8,5),4.4,3.4,60,'#fffaf3')                    # the window on the left, the room on the right, the ceiling
    wd=bpy.data.worlds.new('w');S.world=wd;wd.use_nodes=True;bg=wd.node_tree.nodes['Background'];bg.inputs[0].default_value=lin('#f8f2e8');bg.inputs[1].default_value=.34
TARGET=((np.array([239,233,221])/255+.055)/1.055)**2.4                              # #EFE9DD, linear
def shoulder(a):return np.where(a>.8,.8+.2*(1-np.exp(-np.maximum(a-.8,0)/.2)),a)
def unshoulder(y):return y if y<=.8 else .8-.2*math.log(1-(y-.8)/.2)
def grade(src,dst,q=82):
    im=bpy.data.images.load(src);w,h=im.size;a=np.empty(w*h*4,'f');im.pixels.foreach_get(a);bpy.data.images.remove(im);a=a.reshape(h,w,4)[::-1,:,:3].astype('f8')
    k=max(3,h//22);s=np.concatenate([a[:k,:k*3].reshape(-1,3),a[:k,-k*3:].reshape(-1,3),a[k*3:h//2,:k//2].reshape(-1,3),a[k*3:h//2,-k//2:].reshape(-1,3)]);b=np.median(a[:k].reshape(-1,3),0);b*=np.percentile(s.mean(1),51)/b.mean();a*=np.array([unshoulder(t) for t in TARGET])/b;a=np.clip(shoulder(a),0,1)     # the empty backdrop becomes the same warm paper in every picture
    s=np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055);s=s+(s-.5)*.05*(1-abs(2*s-1));Image.fromarray((np.clip(s,0,1)*255+.5).astype('uint8')).save(dst,quality=q,method=6)
def render(name,out,size,spp):
    f,yaw,pitch,fill,wall,lens,dof,light=PROD[name];fresh(name);f();studio(yaw,pitch,fill,wall,lens,dof,light);S.render.engine='CYCLES';C_=S.cycles;C_.device='CPU';C_.samples=spp;C_.use_adaptive_sampling=True;C_.adaptive_threshold=.08;C_.adaptive_min_samples=12;C_.use_denoising=True;C_.denoiser='OPENIMAGEDENOISE';C_.max_bounces=6;C_.diffuse_bounces=3;C_.glossy_bounces=3;C_.transmission_bounces=4;C_.transparent_max_bounces=16;C_.caustics_reflective=C_.caustics_refractive=False;C_.sample_clamp_indirect=6
    S.render.resolution_x=S.render.resolution_y=size;S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_mode='RGB';S.view_settings.view_transform='Standard';t='/tmp/case/%d.exr'%os.getpid();S.render.filepath=t;bpy.ops.render.render(write_still=True);grade(t,out);os.remove(t)

# ════ the products ════
# living room
@product('tv-units')
def _():
    unit(190,38,42,'oak',[(1,[(1,'d',{'style':'slat'})]),(1.15,[(1,'o',{'n':1,'fill':['flat',None]})]),(1,[(1,'dr',{'style':'slat'})])],hand=None,z=14);legs(190,42,14,'black',ins=9);tv(38,22,52.1,114);twigs(172,20,52,22,38,0,0);zz=flat(C(16),C(34),C(52),2);bowl(C(16),C(24),zz,.055)
@product('nightstands',pitch=12)
def _():
    unit(46,46,40,'forest',[(1,[(1,'w',{'open':13,'fill':lambda x,z,w,h,d:flat(C(x+w/2),C(20),C(z),2)}),(1,'w')])],hand='knob',z=12);legs(46,40,12,'oak','r',5,r=1.7);top(46,40,58,2,'oak',over=.8);lamp(13,24,60,h=40);zz=flat(C(32),C(26),C(60),2);cups(31,17,zz*100,1,clay[1])
@product('wardrobes')
def _():
    f=dict(hp='m');unit(156,206,58,'white',[(1,[(1,'d')]),(2,[(4,'dd',{'open':(0,98),'fill':['hang']}),(1,'w')])],style='shaker',hand='brass',z=8,inside='oak');plinth(156,58,8,'white');top(156,58,214,2.4,'white',over=1.2)
@product('kitchen-islands',pitch=14)
def _():
    unit(180,84,62,'forest',[(1,[(1,'w'),(1,'w',{'open':20,'fill':f_pots}),(1,'w')]),(1,[(1,'dd',{'hp':'t'})]),(1,[(1,'o',{'n':1,'fill':['basket','bookfull']})])],hand='brass',z=8);plinth(180,62);s=top(180,92,92,4,'marble',over=3,bev=.3);sink(s,70,14,96,46,34,tap='brass');bowl(C(152),C(30),.96,.15);box(14,20,96,34,24,2,'walnut',.4);jar(24,60,96,17);plant(158,68,96,30,7,5,1,.05)
@product('wooden-doors',yaw=-26)
def _():doorset(leaf=lambda w,h,t:panelled(w,h,t,'oak',[(.34,2),(.14,1),(.52,2)]),open=38,frame='oak')
@product('hinges',yaw=28,pitch=32,fill=.82)
def _():cuphinge(0,3,0,rz=16);cuphinge(10,4.5,0,rz=-10,open=70);butt(6.5,-17,0,8,14)
# doors: one doorset, many leaves
def lever(x,y,z,m='black',s=1,side=-1):                                         # on the plane y, the grip goes along s
    bar((x,y,z),(x,y+side*.9,z),2.6,m);bar((x,y+side*.8,z),(x,y+side*5,z),.95,m);bar((x-s*.6,y+side*5,z),(x+s*12.5,y+side*5,z),.95,m);bar((x,y,z-9),(x,y+side*.8,z-9),2.4,m);box(x-.35,y+side*.95-.1,z-10.2,.7,.2,2.4,'dark',.02)
def panelled(w,h,t,m,rows,st=11,raised=True):
    """rows from the top: (share of the height, panels beside each other)"""
    v,u=(m+'|z',m+'|x') if m in WOODS else (m,m);box(0,-t,0,st,t,h,v,.15);box(w-st,-t,0,st,t,h,v,.15);n=len(rows);rb=[st]*n+[st*1.7];free=h-sum(rb);z=h-rb[0];box(st,-t,z,w-2*st,t,rb[0],u,.15);s=sum(r[0] for r in rows)
    for i,(k,c) in enumerate(rows):
        H=free*k/s;z-=H;cw=(w-2*st-(c-1)*st*.85)/c
        for j in range(c):
            x=st+j*(cw+st*.85)
            if j:box(x-st*.85,-t,z,st*.85,t,H,v,.15)
            box(x-.3,-t+1.4,z-.3,cw+.6,t-2.8,H+.6,v,0)
            if raised:
                for q in(-t+.45,-1.5):box(x+2.6,q,z+2.6,cw-5.2,1.05,H-5.2,v,.7)
        z-=rb[i+1];box(st,-t,z,w-2*st,t,rb[i+1],u,.15)
def doorset(w=86,h=208,t=4.4,leaf=None,open=0,frame='white',wallm='plaster',arch=7,hand='black',stub=24,hinges='steel',head=20,double=False):
    f=3.2;D=13;W=w*(2 if double else 1)+(.3 if double else 0)
    if wallm:
        for a in(-stub-f,W+f):box(a,0,0,stub,D-2,h+f+head,wallm,.2)
        box(-f,0,h+f,W+2*f,D-2,head,wallm,.2)
    v,u=(frame+'|z',frame+'|x') if frame in WOODS else (frame,frame);box(-f,-1,0,f-.3,D,h+.3,v);box(W+.3,-1,0,f-.3,D,h+.3,v);box(-f,-1,h+.3,W+2*f,D,f,u);box(-.3,t+.4,0,1.4,3.5,h+.3,v);box(W-1.1,t+.4,0,1.4,3.5,h+.3,v);box(1.1,t+.4,h-1.1,W-2.2,3.5,1.4,u)
    if arch:
        pr=[(0,0),(-1.1,0),(-1.5,.5),(-1.5,arch-2),(-2,arch-1.2),(-2,arch-.3),(-1.7,arch),(0,arch)];a0=-1.2                                             # profile across the board: (depth, width)
        for s,x in((-1,a0),(1,W-a0)):prism_v(pr,x,s,h-a0,arch,v)
        prism(pr,W-2*a0,u,x=a0,z=h-a0,bev=.04,mitre=(-1,1))
    def one(x,l,op,main=True):
        with put(x,0,.6,rz=-op if l else op):
            with put(.2 if l else -w+.2,t):leaf(w-.5,h-1,t);hx=w-7 if l else 6.5;(lever(hx,-t,102,hand,-1 if l else 1),lever(hx,0,102,hand,-1 if l else 1,1)) if hand and main else None
        for k in(.1,.52,.88):bar((x+(-.35 if l else .35),-.9,h*k-5),(x+(-.35 if l else .35),-.9,h*k+5),.75,hinges)
    if not leaf:
        for k in(.1,.52,.88):bar((-.35,-.9,h*k-5),(-.35,-.9,h*k+5),.75,hinges);box(-.32,-.4,h*k-5,.2,3.6,10,hinges,.02)
        box(W-.05,t-3.8,96,.25,2.6,15,hinges,.02);return
    ol=open if isinstance(open,tuple) else (open,0);one(0,True,ol[0]);double and one(W,False,ol[1])
def prism_v(pr,x,s,z1,arch,m):
    """an upright architrave whose top is cut at 45 degrees"""
    n=len(pr);V=[(x+s*b,a-1,0) for a,b in pr]+[(x+s*b,a-1,z1+b) for a,b in pr];c=(x+s*arch/2,-2,z1/2);return solid([[(q[i]-c[i])/100 for i in range(3)] for q in V],[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],M(m),[v/100 for v in c],.0004)
# hardware
def screw(x,y,z,m='steel',r=.42):bar((x,y,z),(x,y,z+.18),r,m);box(x-r*.75,y-.05,z+.17,r*1.5,.1,.03,'dark',0);box(x-.05,y-r*.75,z+.17,.1,r*1.5,.03,'dark',0)
def cuphinge(x,y,z,rz=0,open=0):
    """a concealed hinge: plate and arm lie flat, the cup hangs on two links"""
    with put(x,y,z,rz=rz):
        p=prism(rrect(3.4,4.6,.6,5),.35,'steel',-1.7,0,0,'z',.05);box(-1.7,-1.1,0,3.4,6.8,.3,'steel',.1);box(-.75,-2.4,.3,1.5,8.2,.9,'steel',.12)
        a=box(-1,-3,1.2,2,9.2,.22,'steel',.08);box(-1,-3,.45,.2,9.2,.9,'steel',.04);box(.8,-3,.45,.2,9.2,.9,'steel',.04);cut(a,('c',(0,3.4,0),(0,3.4,3),.45));[screw(0,q,1.38,r=.36) for q in(4.9,.6)];[screw(s*1.25,5.1,.3,r=.3) for s in(-1,1)]
        with put(0,-3.2,1.1,rx=open):
            for s in(-.62,.5):box(s,-2.6,-.2,.14,3,.75,'steel',.03)
            bar((-.8,-.1,.15),(.8,-.1,.15),.2,'steel');bar((-.8,-2.4,.15),(.8,-2.4,.15),.2,'steel')
            with put(0,-3.6,-1.15):turn([(1.6,0),(1.75,.15),(1.75,1.2)],'steel',0,0,0,.08);pl=prism([(x_,y_) for x_,y_ in arc(0,0,1.95,200,340,14)]+[(3.1,.5),(3.1,2)]+[(-3.1,2),(-3.1,.5)],.16,'steel',0,0,1.15,'z',.04);cut(pl,('c',(0,0,0),(0,0,3),1.6));[screw(s*2.55,1.25,1.3,r=.34) for s in(-1,1)]
def butt(x,y,z,w=8,rz=0,m='brass',h=9.5):
    """an open butt hinge flat on the table"""
    with put(x,y,z,rz=rz):
        for s in(-1,1):
            q=box(min(0,s*w/2)+s*.42,0,.5,w/2-.1,h,.28,m,.06)
            for a,b in((.62,1.6),(.8,h/2),(.62,h-1.6)):xx=s*(.42+w/2*a);cut(q,('c',(xx,b,0),(xx,b,2),.3));bar((xx,b,.05),(xx,b,.52),.45,'dark')
            for k in range(5):
                if (k%2==0)==(s<0):bar((0,k*h/5+.03,.62),(0,(k+1)*h/5-.03,.62),.55,m)
        for q in(-.35,h+.35):bar((0,q-.35,.62),(0,q+.35,.62),.5,m)
@product('tv-cabinets',yaw=20)
def _():
    unit(200,44,42,'walnut',[(1,[(1,'w'),(1,'w')]),(1.2,[(1,'dd')]),(1,[(1,'w'),(1,'w')])],hand='edge',z=7);plinth(200,42,7);n=46
    box(0,38,51,152,2,118,'smoked',.1);[box(i*152/n+.5,36.2,51,152/n-1,2,118,'walnut|z',.15) for i in range(n)];tv(16,33.6,82,120,False);unit(47,118,34,'walnut',[(1,[(1,'o',{'n':2,'fill':['books','vase','flat']})])],x=153,y=6,z=51);box(24,8,51,80,9,6.5,'dark',1.2);zz=flat(C(130),C(28),C(51),2)
@product('display-cabinets',yaw=22)
def _():
    unit(96,176,38,'forest',[(1,[(4,'dd',{'style':'glass','n':3,'fill':['plates','vase','cups','plates']}),(1,'w')])],hand='brass',z=16,inside='oak');legs(96,38,16,'brass','r',6,r=1.6)
@product('bookcases',yaw=22)
def _():
    o=lambda *f:(1,'o',{'fill':list(f)});unit(126,206,32,'oak',[(1.5,[o('books'),o('mix'),o('bookfull'),o('basket'),o('books'),o('bookfull')]),(1,[(1.4,'o',{'fill':['vase']}),o('books'),(1.6,'o',{'fill':['books']}),o('flat'),(1.3,'o',{'fill':['basket']})])]);plant(30,16,206,34,8,7,1,.05)
@product('wall-units',yaw=18)
def _():
    d=lambda:(1,'d',{'hp':'t'});unit(286,62,46,'sand',[(1,[(1,'dd',{'hp':'t'})]),(1.5,[(1,'w'),(1,'w')]),(1,[(1,'dd',{'hp':'t'})])],z=7,hand='edge');plinth(286,46,7,'sand')
    unit(81,146,34,'sand',[(1,[(1,'o',{'fill':['mix']}),(1,'o',{'fill':['books']}),(1,'o',{'fill':['vase']}),(1,'o',{'fill':['bookfull']})])],y=11,z=69.1,inside='oak');unit(81,146,34,'sand',[(1,[(1,'o',{'fill':['books']}),(2.05,'d',{'style':'glass','n':1,'fill':['plates','cups']}),(1,'o',{'fill':['basket']})])],x=205,y=11,z=69.1,inside='oak');unit(123.8,36,34,'sand',[(1,[(1,'d',{'hp':'b'})]),(1,[(1,'dr',{'hp':'b'})])],x=81.1,y=11,z=179.1,hand='edge');box(81.1,44,69.1,123.8,1,110,'oak|z',0);tv(92,34,84,102,False);zz=flat(C(180),C(34),C(69.1),2)
# bedroom
@product('bedside-tables',pitch=13)
def _():
    unit(52,34,38,'oak',[(1,[(1,'w'),(1.35,'o',{'fill':['flat']})])],hand='strap',z=18);legs(52,38,18,'oak','r',5,r=1.9)
    turn([(5.5,0),(5.8,.5),(5.8,2.4),(5,3)],'black',14,20,52);turn([(1,0),(1,12)],'black',14,20,54.5);turn([(9.5*math.sin(a),9.5-9.5*math.cos(a)) for a in [.12+i*(math.pi-.13)/22 for i in range(23)]],'glow',14,20,64);twigs(41,24,52,15,24,3,1,4);turn([(3,0),(3.3,.4),(3.6,9)],'pane',30,12,52,.2)
@product('walk-in-wardrobes',yaw=-26,pitch=11,fill=.86)
def _():
    unit(210,220,52,'oak',[(1.1,[(1,'o',{'fill':['hang']}),(1,'o',{'fill':['hang']})]),(.8,[(2.2,'o',{'n':3,'fill':['fold','fold','boxes','fold']}),(1,'w'),(1,'w'),(1,'w')]),(1.1,[(3,'o',{'fill':['hanglong']}),(1,'w')])],hand='edge')
    with put(-.1,-150.2,rz=90):
        with put():unit(150,220,52,'oak',[(1,[(1,'o',{'n':4,'fill':['shoes','shoes','basket','fold','boxes']})]),(1,[(1,'o',{'fill':['hang']}),(1,'o',{'n':1,'fill':['shoes','fold']})])])
@product('chest-of-drawers',pitch=11)
def _():
    unit(104,82,46,'sand',[(1,[(.8,'-'),(1,'w'),(1,'w',{'open':17,'fill':'fold'}),(1,'w')])],hand='wknob',z=13);h=(82-3.6-5.4)*.8/3.8+1.65+.75;[drawer(.15+i*52,13+82-.15-h,51.7,h,46,'sand',hand='wknob') for i in(0,1)];legs(104,46,13,'oak','r',6,r=2);top(104,46,95,2,'oak',over=.8);twigs(84,24,97,24,40,0,0);zz=flat(C(30),C(34),C(97),2);bowl(C(30),C(24),zz,.06)
@product('bedroom-cabinets')
def _():
    unit(96,146,44,'sage',[(1,[(2.5,'dd',{'style':'cane','open':(0,80),'n':2,'fill':['fold','boxes','fold']}),(1,'w'),(1,'w')])],hand='knob',z=12,inside='oak');legs(96,44,12,'oak','r',6,r=2);basket(16,8,158,36,28,18);vase(C(76),C(22),1.58,.24,clay[0],0)
# wardrobes and storage
@product('built-in-wardrobes',yaw=20,fill=.86)
def _():
    box(-26,-1,0,25,64,246,'plaster',.2);box(237,-1,0,25,64,246,'plaster',.2);box(-1,-1,232,238,64,14,'plaster',.2);box(-26,-2,0,25,1,9,'white');box(237,-2,0,25,1,9,'white')
    q=lambda *a:[(1,'dd' if len(a)<1 else 'dd',{'open':a[0] if a else 0,'fill':['fold']}),(3.6,'dd',{'open':a[0] if a else 0,'fill':['hang']})]
    unit(235.4,223,58,'mist',[(1,q()),(1,q((100,82))),(1,q())],style='shaker',hand='brass',z=8.5,x=.3,y=2,inside='oak');box(0,4,0,236,50,8.4,'mist')
@product('sliding-door-wardrobes',yaw=22)
def _():
    unit(236,214,62,'oak',[(1,[(1,'o',{'n':1,'fill':['hang','boxes'][::1]})]),(1,[(1,'o',{'fill':['hanglong']})])],inside='cream');[box(0,-9.4,z,236,9.3,2.2,'black',.1) for z in(-2.3,214.1)]
    with put(0,-1.2,0):front(119,213.4,'oak','flat',2.4);box(115.5,-3,0,3.5,3.6,213.4,'black',.1);box(0,-3,0,2,3.6,213.4,'black',.1)
    with put(84,-5.4,0):front(119,213.4,'black','mirror',2.4)
@product('hinged-door-wardrobes',yaw=20)
def _():
    unit(204,214,58,'walnut',[(1,[(1,'dd')]),(1,[(1,'dd',{'open':(108,96),'fill':[lambda x,z,w,h,d:(f_hang(x,z+56,w,h-56,d),drawer(x+.3,z+1,w-.6,24,d-4,'oak',hand='edge',y=5),drawer(x+.3,z+25.4,w-.6,24,d-4,'oak',hand='edge',y=5),box(x,5,z+50,w,d-6,1.8,'oak'))]})])],hand='bar',z=7,inside='oak');plinth(204,58,7)
@product('walk-in-closets',yaw=0,pitch=13,fill=.9,lens=30)
def _():
    D=46;H=224;unit(210,H,D,'smoked',[(1,[(1,'o',{'fill':['hang']}),(1,'o',{'fill':['hang']})]),(1.05,[(2.6,'o',{'n':3,'fill':['fold','boxes','fold','basket']}),(1,'w'),(1,'w')]),(1,[(3.4,'o',{'fill':['hanglong']}),(1,'o',{'fill':['shoes']})])],hand='brass',inside='walnut')
    with put(-46.1,-120.2,rz=0):
        with put(46,0,rz=90):unit(120,H,D,'smoked',[(1,[(1,'o',{'n':5,'fill':['shoes','shoes','shoes','fold','basket','boxes']})]),(1,[(1,'o',{'fill':['hang']}),(1,'o',{'fill':['hang']})])],inside='walnut')
    with put(210.1,0,rz=-90):unit(120,H,D,'smoked',[(1,[(1,'o',{'fill':['hang']}),(1,'o',{'fill':['hang']})]),(1,[(1,'o',{'n':5,'fill':['shoes','basket','fold','fold','boxes','fold']})])],inside='walnut')
    with put(63,-140):unit(84,76,52,'cream',[(1,[(1,'w'),(1,'w'),(1,'w')]),(1,[(1,'w'),(1,'w'),(1,'w')])],hand='brass',z=6);plinth(84,52,6);top(84,52,82,2.5,'marble',over=1);twigs(16,30,84.5,20,30,0,2);basket(48,12,84.5,24,18,9)
@product('modular-wardrobes',yaw=20)
def _():
    unit(74,212,56,'sage',[(1,[(1,'dd')])],hand='edge',z=3);unit(74,212,56,'white',[(1,[(3,'o',{'fill':['hang']}),(1,'w'),(1,'w'),])],x=74.4,z=3,hand='edge',inside='oak');unit(74,136,56,'sand',[(1,[(1,'o',{'n':1,'fill':['boxes','fold']}),(1,'dd')])],x=148.8,z=3,hand='edge',inside='oak');unit(74,75.6,56,'oak',[(1,[(1,'o',{'n':1,'fill':['basket','fold']})])],x=148.8,z=139.4);unit(50,66,56,'sand',[(1,[(1,'w'),(1,'w')])],x=223.2,z=3,hand='edge');[box(a+3,4,0,b-6,48,3,'graphite') for a,b in((0,74),(74.4,74),(148.8,74),(223.2,50))];twigs(247,26,69,26,44,0,0)
@product('shoe-cabinets',yaw=26,pitch=16)
def _():
    W=86;box(0,0,8,1.8,24,122,'white');box(W-1.8,0,8,1.8,24,122,'white');box(1.8,0,8,W-3.6,24,1.8,'white');box(1.8,23,9.8,W-3.6,.8,118,'white',0);box(-1,-3,130,W+2,28,2.2,'oak');plinth(W,24,8,'oak')
    for i in range(3):
        z=10.2+i*39.9
        if i!=0:
            with put(.2,-.2,z):front(W-.4,39.5,'white');pull('strap',W/2-.2,-1.9,36,False)
        else:
            with put(.2,-.2,z,rx=40):
                front(W-.4,39.5,'white');pull('strap',W/2-.2,-1.9,36,False);box(2.6,.05,2,1,15,24,'white');box(W-4,.05,2,1,15,24,'white');box(3.6,.05,2,W-7.6,15,1,'white');box(3.6,14.2,2,W-7.6,.8,22,'white')
                with put(0,0,3.2,rx=0):[shoe_up(8.5+k*9.2+(k//2)*3.4,8.5,0,c) for k,c in enumerate(['#8a5a3a']*2+['#e9e4d8']*2+['#384a46']*2)]
            box(1.8,2,z-1,W-3.6,20,.8,'white')
    shoe(W+14,4,0,'#8a5a3a',-12);shoe(W+25,3,0,'#8a5a3a',-4)
    vase(C(16),C(12),1.322,.2,clay[1],2);basket(48,2,132.2,28,18,9)
def shoe_up(x,y,z,m):
    with put(x,y,z,rx=-90):shoe(0,0,-3.5,m,0,25)                                    # standing on its toe
@product('storage-cabinets',yaw=22)
def _():
    unit(98,196,44,'mist',[(1,[(1,'dd',{'open':(0,96),'n':4,'fill':['boxes','files','files','boxes','files']})])],hand='steel',z=5,t=1.4,inside='grey');legs(98,44,5,'graphite',ins=5)
@product('linen-cabinets',yaw=22)
def _():
    unit(66,204,42,'cream',[(1,[(2.4,'dr',{'open':94,'n':3,'fill':['towel','towel','basket','towel'],'style':'louvre'}),(1,'d',{'style':'louvre'})])],hand='knob',z=8,inside='oak');plinth(66,42,8,'cream');top(66,42,212,2.4,'cream',over=2.4)
@product('utility-cabinets',yaw=22)
def _():
    def broom(x,z,w,h,d):
        bar((x+10,18,z+6),(x+12,20,z+138),1.1,'oak');box(x+2,14,z,18,8,6,'#b7694c',1);bar((x+24,18,z+30),(x+24,21,z+140),1.1,'steel');turn([(9,0),(7.5,12),(2,28),(1.6,33)],'cream',x+24,18,z,v=40)
    def low(x,z,w,h,d):turn([(10,0),(13.5,24),(14.2,24.6)],'sage',x+18,17,z,.4);pipe([(x+4.4,17,z+22),(x+8,13,z+13),(x+18,8,z+10),(x+28,13,z+13),(x+31.6,17,z+22)],.3,'steel')
    unit(102,200,46,'white',[(1,[(1,'d',{'open':100,'fill':[broom]})]),(1,[(1,'dr',{'open':96,'n':3,'fill':[low,'towel','bottles','boxes']})])],hand='edge',z=6,inside='birch');plinth(102,46,6)
@product('wall-mounted-storage',yaw=20,pitch=4,wall=2,fill=.8)
def _():
    unit(64,42,28,'sage',[(1,[(1,'d',{'hp':'b'})])],hand='edge',y=0,z=0);unit(64,42,28,'oak',[(1,[(1,'o',{'fill':['books']})])],x=64.2,z=0);unit(40,68,28,'oak',[(1,[(1,'o',{'n':1,'fill':['vase','books']})])],x=128.4,z=-26)
    unit(40,34,28,'forest',[(1,[(1,'w')])],hand='edge',x=0,z=78);box(48,4,78,112,24,3,'oak');books(C(52),C(24),.8105,.4,.3,12);twigs(112,16,81,20,34,1,2);box(64,8,-26,60,20,2.6,'oak');[pull('bknob',72+i*15,28,-36,False) for i in range(4)];box(66,27,-39.5,56,1,7,'oak|x')
@product('pantry-cabinets',yaw=0,pitch=8,fill=.84)
def _():
    unit(104,210,54,'forest',[(1,[(3,'-'),(1,'w',{'open':16,'fill':'pots','face':'forest'}),(1,'w')])],hand='brass',z=8,inside='oak');plinth(104,54,8);H=(210-3.6-3.6)*3/5;z0=8+210-1.8-H;shelves(3,1.8,z0,100.4,H,53,'oak',['basket','jars','bottles','jars'],y=9)
    for s in(0,1):
        with put(1.7 if not s else 102.3,-.2,z0-.75,rz=-118 if not s else 118):
            with put(0 if not s else -51.7):
                front(51.7,H+2.4,'forest','shaker');pull('brass',48 if not s else 3.7,-1.9,34,True,28)
                for k in range(4):z=8+k*28;box(5,.1,z,41.7,9,1.2,'oak');box(5,8.4,z+1.2,41.7,.8,5,'oak');[(jar if (i+k)%2 else lambda a,b,c,h,r:bottle(a,b,c,'#6f7d68',h+4,3.3))(11+i*10,4.6,z+1.2,13,3.6) for i in range(4)]
@product('custom-storage-units',yaw=16,fill=.88)
def _():
    n=5;w=54;sl=.76;H=lambda x:226-x*sl
    for i in range(n):                                                               # cabinets that follow the line of a staircase
        x=i*w;m='white';a,b=H(x),H(x+w)
        if i==1:
            prism([(x,8),(x,a-2),(x+1.8,a-2-1.8*sl),(x+1.8,8)],58,'oak',axis='y');prism([(x+w-1.8,8),(x+w-1.8,b-2+1.8*sl),(x+w,b-2),(x+w,8)],58,'oak',axis='y');box(x+1.8,.2,8,w-3.6,57,1.8,'oak');prism([(x+1.8,9),(x+1.8,a-3.2),(x+w-1.8,b-.5),(x+w-1.8,9)],1,'oak|z',y=56,axis='y',bev=0);k=4
            hh=b-12-8
            shelves(k,x+1.8,9.8,w-3.6,hh,56,'oak',['basket','books','boxes','vase','books'] if k else ['basket'])
        else:
            prism([(x,8),(x,a-2),(x+w,b-2),(x+w,8)],57,'cream',y=.3,axis='y');g=.25
            pr=lambda z0,z1a,z1b:prism([(x+g,z0),(x+g,z1a),(x+w-g,z1b),(x+w-g,z0)],1.9,m,y=-1.7,axis='y',bev=.15)
            if i==0:pr(8.2,150,150);pr(150.4,a-2.2,b-2);pull('brass',x+w-6,-1.7,96,True,24);pull('brass',x+w-6,-1.7,162,True,12)
            elif i==4:pr(8.2,a-2.2,b-2)
            else:
                pr(8.2,48,48);pull('brass',x+w/2,-1.7,40,False);pr(48.4,a-2.2,b-2);pull('brass',x+6,-1.7,72,True,16)
    prism([(-3,H(-3)),(-3,H(-3)+5),(n*w+3,H(n*w+3)+5),(n*w+3,H(n*w+3))],64,'oak|x',y=-4,axis='y',bev=.2,z=-1.7);box(0,4,0,n*w,50,8,'graphite');[bar((14+i*30,6,H(14+i*30)+2),(14+i*30,6,H(14+i*30)+30),.7,'black') for i in range(9)];prism([(4,H(4)+30),(4,H(4)+34),(264,H(264)+34),(264,H(264)+30)],4,'oak|x',y=4,axis='y',bev=.6)
# kitchen
@product('kitchen-cabinets',yaw=20,pitch=10,fill=.88,wall=1)
def _():
    b=dict(hand='edge',z=10);unit(60,206,58,'oak',[(1,[(1.3,'d'),(1,'d')])],**b);plinth(60,58,10)
    with put(60.1):
        unit(210,78,58,'sage',[(1,[(1,'w'),(1.6,'w'),(1.6,'w')]),(1,[(1,'dd',{'hp':'t'})]),(1,[(1,'-')])],**b);plinth(210,58,10);s=box(0,-3,88,210,61,3.6,'quartz',.2);sink(s,80,12,91.6,48,34);hob(146,8,91.6);box(0,57,91.7,210,1.2,48,'quartz',0);oven(140.6,12.2,-.2,68.2,73.4)
        unit(210,66,34,'sage',[(1,[(1,'dd',{'hp':'b'})]),(1,[(1,'o',{'n':1,'fill':['plates','cups']})]),(1,[(1,'dd',{'hp':'b'})])],y=24,z=150,hand='edge',inside='oak');jar(12,44,91.6,20);jar(25,46,91.6,15);bottle(38,46,91.6);plant(63,44,91.6,26,6,5,1,.05);box(14,10,91.6,40,26,2,'walnut',.4)
def oven(x,z,y,w,h):
    box(x,y-1.9,z,w,2,h,'dark',.2);box(x+1.5,y-2.2,z+2,w-3,.5,h-14,'screen',.2);bar((x+6,y-5,z+h-15),(x+w-6,y-5,z+h-15),.8,'steel');[bar((x+s,y-5,z+h-15),(x+s,y-2,z+h-15),.6,'steel') for s in(8,w-8)];[bar((x+w*q,y-4,z+h-6),(x+w*q,y-1.9,z+h-6),1.8,'steel') for q in(.14,.86)];box(x+w/2-8,y-2,z+h-8.5,16,.2,5,'screen',0)
@product('base-cabinets',pitch=13)
def _():
    unit(60,76,58,'oak',[(1,[(1,'w'),(1.5,'w',{'open':26,'fill':'pots'}),(1.5,'w')])],hand='edge',z=10);unit(60,76,58,'oak',[(1,[(1,'d',{'hp':'t'})])],hand='edge',x=60.1,z=10);unit(60,76,58,'oak',[(1,[(1,'dr',{'open':88,'n':1,'fill':['basket','plates']})])],hand='edge',x=120.2,z=10,inside='cream');plinth(180,58,10);box(-1,-3,86.1,182.2,62,3.6,'blackstone',.2);box(12,22,89.7,38,26,2,'ash',.4);jar(74,40,89.7,19);jar(87,42,89.7,14);bowl(C(140),C(26),.897,.15)
@product('wall-cabinets',yaw=20,pitch=2,wall=2)
def _():
    unit(60,72,34,'sage',[(1,[(1,'dd',{'hp':'b'})])],hand='edge');unit(80,72,34,'sage',[(1,[(1,'-')])],x=60.1,inside='oak');shelves(1,61.9,1.8,76.4,68.4,33,'oak',['plates','cups'])
    with put(60.3,-.4,71.8,rx=-99):
        with put(0,0,-71.6):front(79.6,71.4,'sage')
    unit(60,72,34,'oak',[(1,[(1,'o',{'n':1,'fill':['jars','plates']})])],x=140.2);bar((62,30,-14),(138,30,-14),.7,'black');[bar((a,34,-14),(a,30,-14),.6,'black') for a in(66,134)]
    for i,h in enumerate((24,20,26)):bar((74+i*9,29,-14.5),(74+i*9,29,-14-h),.45,'steel');turn([(.6,0),(3.4,.8),(3.7,4)],'steel',74+i*9,29,-16-h,.15,30)
    [(pipe([(112+i*11,30,-14),(112+i*11,29,-17)],.3,'black'),cups(112+i*11,28,-26,1,clay[i])) for i in range(2)]
@product('tall-cabinets',yaw=22)
def _():
    unit(60,212,58,'walnut',[(1,[(1.35,'d'),(1,'d')])],hand='edge',z=8);unit(60,212,58,'walnut',[(1,[(.75,'dd',{'hp':'b'}),(.72,'-'),(1.05,'-'),(.55,'w'),(.55,'w')])],hand='edge',x=60.1,z=8);unit(60,212,58,'walnut',[(1,[(1.35,'dr',{'open':92,'n':3,'fill':['jars','boxes','basket','plates']}),(1,'dr')])],hand='edge',x=120.2,z=8,inside='oak');plinth(180.2,58);ih=212-3.6-7.2;u=ih/3.62;zt=8+210.2-.75*u-1.8;box(60.3,-2.1,zt-.72*u-.7,59.6,2,.72*u+1.4,'dark',.2);box(62,-2.5,zt-.72*u+2,40,.6,.72*u-5,'screen',.2);bar((104,-5,zt-.72*u+6),(104,-5,zt-6),.7,'steel');[bar((104,-5,q),(104,-2,q),.5,'steel') for q in(zt-.72*u+8,zt-8)];z=zt-1.8-1.77*u;oven(60.3,z-.7,-.2,59.6,1.05*u+1.3)
@product('pantry-units',yaw=-46,pitch=9)
def _():
    unit(60,206,58,'cream',[(1,[(1,'d')])],hand='brass',z=8);plinth(100.2,58);W=40
    with put(60.1,0,8):
        box(0,0,0,1.8,58,206,'cream');box(W-1.8,0,0,1.8,58,206,'cream');[box(1.8,0,z,W-3.6,58,1.8,'cream') for z in(0,204.2)];box(1.8,57,2,W-3.6,.8,202,'oak',0)
        with put(0,-48):                                                              # the larder pulls out as one piece
            with put(.2,-.2,.2):front(W-.4,205.6,'cream');pull('brass',W/2,-1.9,104,True,32)
            box(4,1,4,W-8,1.2,196,'oak|z');box(4,49,4,W-8,1.2,196,'oak|z');f=['bottles','jars','jars','boxes','jars']
            for k in range(5):
                z=6+k*39;box(4,2.2,z,W-8,47,1.4,'oak|y');[(bar((s,2.2,z+7),(s,49,z+7),.35,'brass')) for s in(4.6,W-4.6)]
                for j in range(4):
                    y=8+j*11.5
                    if k in(0,3):bottle(W/2-6,y,z+1.4,random.choice(('#2f3d30','#5d3a22','#c9b48a')),27,3.6);bottle(W/2+6,y,z+1.4,random.choice(('#6f7d68','#c9b48a','#7a4a2c')),24,3.6)
                    else:jar(W/2-6.3,y,z+1.4,random.choice((14,18,22)),5);jar(W/2+6.3,y,z+1.4,random.choice((14,18,22)),5)
            box(W/2-1.5,6,-1.6,3,46,1.6,'steel');box(W/2-1.5,6,201,3,46,1.6,'steel')
@product('kitchen-countertops',yaw=24,pitch=24,fill=.84)
def _():
    box(10,8,0,76,46,26,'cream');box(160,8,0,14,46,26,'cream');s=box(0,0,26,184,62,4,'marble',.3);sink(s,96,12,30,56,38,tap='brass');box(36,14,30,40,28,2,'oak',.4);bowl(C(20),C(40),.30,.13);plant(170,50,30,28,6,5,1,.05)
    for x,m,w in((4,'blackstone',46),(56,'greenstone',46),(108,'oak|x',46)):
        with put(x,-12,0,rx=-22):box(0,0,0,w,3 if m[0]!='o' else 4,34-6,m,.25)
@product('sideboards')
def _():
    unit(180,62,44,'forest',[(1,[(1,'dd',{'style':'flute'})]),(1,[(1,'dd',{'style':'flute'})])],hand='knob',z=15);legs(180,44,15,'brass','r',9,r=1.8);top(180,44,77,2,'greenstone',over=.6);lamp(24,24,79,h=44);twigs(154,24,79,27,44,0,0);zz=flat(C(92),C(34),C(79),2);bowl(C(92),C(25),zz,.075)
@product('buffets',pitch=11)
def _():
    unit(148,84,44,'sand',[(1,[(1,'w'),(3,'d',{'style':'shaker','hp':'t'})]),(1,[(1,'w'),(3,'o',{'n':1,'fill':['basket','plates']})]),(1,[(1,'w'),(3,'dr',{'style':'shaker','hp':'t'})])],hand='bknob',z=8,inside='oak');plinth(148,44,8,'sand');top(148,44,92,3.2,'oak',over=2.4);plates(26,22,95.2,7,13);[turn([(4,0),(7,1),(10,5),(10.6,8)],clay[k],58,22,95.2+k*3,.4) for k in(0,1)];f_wineglass(78,95.2,30,30,30);twigs(128,24,95.2,24,34,2,1)
@product('crockery-cabinets',yaw=22)
def _():
    unit(124,82,46,'cream',[(1,[(1,'w'),(2.4,'dd',{'style':'shaker','hp':'t'})]),(1,[(1,'w'),(2.4,'dd',{'style':'shaker','hp':'t'})])],hand='knob',z=8);plinth(124,46,8,'cream');top(124,46,90,3,'oak',over=1.6)
    def stand(x,z,w,h,d):
        n=int(w//25);[plate_up(x+(i+.5)*w/n,d-9,z,min(11.5,h/2-2),clay[(i*2)%4] if i%2 else 'china') for i in range(n)]
    with put(2,14,93):unit(120,112,30,'cream',[(1,[(1,'d',{'style':'glass','n':2,'fill':['plates',stand,'cups']})]),(1,[(1,'o',{'n':2,'fill':['cups',stand,'plates']})]),(1,[(1,'dr',{'style':'glass','n':2,'fill':['cups',stand,'plates']})])],hand='knob',inside='oak');top(120,30,112,3,'cream',over=2.4)
def plate_up(x,y,z,r,m):
    with put(x,y,z+r*.96,rx=74):turn([(r*.55,0),(r*.62,.2),(r*.8,.6),(r,1.7)],m,0,0,0,.35,56)
@product('wine-cabinets',yaw=24)
def _():
    def rack(x,z,w,h,d):
        n=4;c=w/n;k=int(h//c);c2=h/k
        for i in range(1,n):box(x+i*c-.5,1.5,z,1,d-3,h,'walnut|z')
        for j in range(1,k):box(x,1.4,z+j*c2-.5,w,d-3,1,'walnut|x')
        for i in range(n):
            for j in range(k):
                if (i*3+j*5)%7!=2:bottle_back(x+(i+.5)*c,31,z+j*c2+.6+3.8)
    unit(80,164,40,'walnut',[(1,[(1.5,'dd',{'style':'glass','n':1,'fill':['wineglass','wineglass']}),(1.9,'o',{'fill':[rack]}),(.6,'w')])],hand='brass',z=14,inside='walnut');legs(80,40,14,'brass','r',6,r=1.6);bottle(16,18,178);bottle(27,22,178,'#5d3a22',28);box(44,8,178,28,18,2,'black');turn([(4,0),(7,8),(7.6,16)],'steel',58,17,180,.3)
def bottle_back(x,y,z):
    """lying, the neck to the viewer"""
    with put(x,y,z,rx=90):turn([(3.3,0),(3.7,.6),(3.7,17),(3.3,19),(1.55,22),(1.4,28)],random.choice(('#25331f','#2f3d30','#4a2a1c','#1f2623')),0,0,0,v=36);turn([(1.6,0),(1.6,6)],random.choice(('#7f3b3a','brass','#1d1c1b','clay')),0,0,23.4,v=30)
# office
def desktop(x,y,z,screen=1):
    if screen:monitor(x,y+16,z)
    keyboard(x-28,y-8,z)
@product('executive-desks',yaw=-28,pitch=15)
def _():
    unit(48,70,76,'walnut',[(1,[(1,'-')])]);unit(48,70,76,'walnut',[(1,[(1,'-')])],x=152);box(48,8,18,104,2.2,52,'walnut|x');n=26;[box(-.6+i*201.2/n+.4,-1.5,2,201.2/n-.8,1.6,66,'smoked|z',.2) for i in range(n)];box(-6,-6,70,212,92,5,'walnut|x',.3);box(-6,-6.3,69.2,212,.3,.8,'brass',0);box(68,40,75,62,38,.4,'leather',.1);lamp(24,20,75,h=42)
    with put(99,52,75.4,rz=180):laptop(0,-10,0)
    zz=flat(C(166),C(38),C(75),3);[(turn([(3.6,0),(3.6,10)],'black',182,56,75,.3),[bar((182+q,56,76),(182+q*2.2,56+q,92),.35,'oak') for q in(-1,0,1)])]
@product('manager-desks',yaw=22,pitch=16)
def _():
    box(0,0,71,170,78,3,'oak|x',.25);box(-56,0,71,55.8,164,3,'oak|y',.25);[box(a,b,0,4,4,71,'black') for a,b in((163,3),(163,71),(-53,157),(-6,157))];box(163.2,7,66,3.6,64,4,'black');box(-50,157.2,66,44,3.6,4,'black');unit(42,56,60,'white',[(1,[(1,'w'),(1,'w'),(2,'w')])],hand='edge',x=-50,y=6,z=14.9);[box(a,b,0,3,3,15,'black') for a in(-48,-13) for b in(10,60)]
    monitor(80,44,74);keyboard(52,14,74);lamp(148,58,74,'black',h=40);basket(-46,110,74,32,22,10);plant(-28,80,74,34,8,7,0,.05);zz=flat(C(20),C(40),C(74),3)
@product('workstations',yaw=24,pitch=16,fill=.88)
def _():
    for r in(0,1):
        with put(0 if not r else 284,0 if not r else 160.5,rz=0 if not r else 180):
            for i in(0,1):
                x=i*142.3
                with put(x):box(0,0,71,142,78,2.6,'oak|x',.2);keyboard(44,16,73.6);monitor(71,48,73.6);cups(120,30,73.6,1,clay[(i+r)%4]);unit(38,54,54,'white',[(1,[(1,'w'),(1,'w'),(2,'w')])],hand='edge',x=8,y=14,z=8);plinth(38,54,8,'graphite',8,14)
    for x in(0,140.3,280.6):
        [box(x,y,0,4,5,71,'white') for y in(3,152)];box(x,3,66,4,154,5,'white')
    box(3,79.4,60,278.6,2,56,'felt',.4);[box(x,80.3-3.5,71,3,6,14,'white') for x in(30,140,250)]
@product('office-desks',yaw=24,pitch=15)
def _():
    box(0,0,72,142,70,2.5,'oak|x',.25)
    for x in(4,133):
        box(x,4,0,5,62,3,'black');box(x+.5,31,3,4,8,66,'black');box(x,6,69,5,58,3,'black')
    box(9,34,64,124,3,5,'black');unit(42,11,44,'white',[(1,[(1,'w')])],hand='edge',x=88,y=8,z=60.9);laptop(58,22,74.5,8);cups(98,24,74.5,1,clay[1]);plant(124,52,74.5,30,8,7,0,.05);turn([(4,0),(4,10.5)],clay[2],20,52,74.5,.3);[bar((20+q*1.2,52,76),(20+q*2.6,52+q,92),.4,m) for q,m in((-1,'oak'),(0,'black'),(1,'#7f3b3a'))];zz=flat(C(24),C(38),C(74.5),1)
def fluted(path,h,m,z=0,r=1.7):
    """half round strips along a line on the floor"""
    L=0;q=[]
    for a,b in zip(path,path[1:]):
        n=max(1,round(math.dist(a,b)/(2*r+.15)));q+=[(a[0]+(b[0]-a[0])*(i+.5)/n,a[1]+(b[1]-a[1])*(i+.5)/n) for i in range(n)]
    return [bar((x,y,z),(x,y,z+h),r,m) for x,y in q]
def even(pts,step):
    """points at equal steps on a curve"""
    out=[pts[0]];left=step
    for a,b in zip(pts,pts[1:]):
        L=math.dist(a,b);t=left
        while t<=L:out.append((a[0]+(b[0]-a[0])*t/L,a[1]+(b[1]-a[1])*t/L));t+=step
        left=t-L
    return out
def curved(W,D,r,h,z,m,inset=0):
    a=[(inset,D)]+arc(r,r,r-inset,180,270,20)+arc(W-r,r,r-inset,270,360,20)+[(W-inset,D)];prism(a,h,m,axis='z',z=z,bev=.3);return a
@product('reception-desks',yaw=22,pitch=10)
def _():
    curved(220,76,46,8,0,'graphite',6);a=curved(220,76,46,92,8,'oak|z',2.4);[bar((x,y,9),(x,y,99),1.55,'oak|z') for x,y in even(a,3.3)];curved(220,80,46,4,100,'white-gloss',-2);monitor(160,42,104,50,170);twigs(34,44,104,26,40,0,0);bell(100,18,104)
def bell(x,y,z):turn([(5.6,0),(5.8,.8),(5,1.2)],'black',x,y,z);turn([(4.8,0),(4.5,1.6),(3,3.4),(.8,4.3)],'brass',x,y,z+1.6);turn([(.5,0),(.9,.4),(.5,1.2)],'brass',x,y,z+5.8)
@product('filing-cabinets',yaw=26)
def _():
    def f(x,z,w,h,d):[(box(x+1,2+i*4.4,z,w-2,.35,h+3.5,random.choice(('sand','cream','apricot','sage')),0),box(x+3+(i%4)*8,1.9+i*4.4,z+h+3.4,6,.5,2,'white',0)) for i in range(11)]
    unit(47,132,60,'sage',[(1,[(1,'w',{'open':34,'fill':f}),(1,'w'),(1,'w'),(1,'w')])],hand='steel',t=1.2,z=2)
    for k in range(4):z=2+1.2+k*32.7+24.5;yy=-36.4 if k==3 else -2.2;box(19,yy,z-1.6+(0 if k<3 else 0),9,.3,3,'white',.05)
    box(1,2,0,45,56,2,'graphite');unit(47,99.6,60,'cream',[(1,[(1,'w'),(1,'w'),(1,'w')])],hand='steel',t=1.2,x=47.5,z=2);box(48.5,2,0,45,56,2,'graphite');plant(72,30,101.6,36,9,7,0,.05)
@product('office-partitions',yaw=20,pitch=8)
def _():
    def pan(w,h,m,glass=0):
        box(0,-1.6,4,w,3.2,2.4,'black');box(0,-1.6,h-2.4,w,3.2,2.4,'black');box(0,-1.6,6.4,2.4,3.2,h-8.8,'black');box(w-2.4,-1.6,6.4,2.4,3.2,h-8.8,'black');q=h-glass
        box(2.4,-2.4,6.4,w-4.8,4.8,q-8.8-(1.2 if glass else 0),m,.6)
        if glass:box(2.4,-1.6,q-2.4,w-4.8,3.2,2,'black');box(2.4,-.4,q-.4,w-4.8,.8,glass-2,'pane',0)
        for x in(8,w-14):box(x,-19,0,6,38,1.4,'black',.4);box(x+1,-1.5,1.4,4,3,3,'black')
    pan(90,164,'felt',48)
    with put(90.6,0,rz=-0):pan(90,164,'feltsand',48)
    with put(181.4,-1.6,rz=-62):pan(90,164,'felt',0)
@product('office-pedestals',yaw=28,pitch=14)
def _():
    unit(42,50,56,'white',[(1,[(.55,'w'),(1,'w',{'open':20,'fill':lambda x,z,w,h,d:(f_files(x,z,w,h+14,d,.0),[box(x+1,3+i*3.4,z,w-3,.4,h+4,random.choice(('sand','cream','sage','apricot')),0) for i in range(11)])}),(1.6,'w')])],hand='edge',z=7);lk=(36,-2.2,50.5);bar(lk,(36,-2.6,50.5),.9,'steel');box(35.85,-2.75,50,.3,.2,1,'dark',0)
    for a in(6,36):
        for b in(7,49):box(a-1.2,b-1.2,4.6,2.4,2.4,2.4,'steel');[bar((a+s,b+1.4,2.4),(a+s*.35,b+1.4,2.4),2.4,'rubber') for s in(-2.2,2.2)]
    cushion(.4,.4,57.1,41.2,55,5.4,M('felt'))
@product('credenzas',pitch=10)
def _():
    unit(188,54,46,'walnut',[(1,[(1,'-')]),(1.1,[(1,'o',{'n':1,'fill':['boxes','flat']})]),(1,[(1,'w'),(1,'w')])],hand=None,z=16)
    with put(1.6,-.4,17.6):front(66,50.8,'walnut','slat',2)
    [bar((156,-3.4,z),(156,-2,z),1.5,'brass') for z in(56,31)]
    for x in(16,164):box(x,2,0,3,42,1.4,'black');box(x,2,1.4,3,1.4,14.6,'black');box(x,42.6,1.4,3,1.4,14.6,'black')
    plant(24,24,70,40,10,8,0,.055);zz=flat(C(86),C(34),C(70),3);lamp(162,24,70,'black',h=42)
# hotel
@product('hotel-wardrobes',yaw=22)
def _():
    def safe(x,z,w,h,d):box(x+6,5,z,w-12,d-10,h*.62,'graphite',.4);box(x+8,4.6,z+2,w-16,.5,h*.62-4,'dark',.3);box(x+w-22,4.3,z+7,9,.4,9,'steel',.1);bar((x+14,4.6,z+11),(x+14,2.6,z+11),2,'steel')
    unit(152,214,58,'walnut',[(1.25,[(3.1,'o',{'fill':['hang']}),(.9,'w')]),(1,[(1,'o',{'fill':['towel']}),(1,'o',{'fill':[safe]}),(1.7,'dd',{'hp':'t'})])],hand='brass',z=6,inside='oak');plinth(152,58,6);box(0,-2,220,152,60,3,'smoked|x')
    suitcase(166,6,0)
def suitcase(x,y,z,m='sand',h=54):
    with put(x,y,z):
        b=box(0,0,5,38,24,h,m,3.2);[box(4+i*5.2,-.35,9,1.6,.8,h-8,m,.35) for i in range(6)];[bar((a,c-1,2.2),(a,c+1,2.2),2.2,'rubber') for a in(5,33) for c in(5,19)];[bar((a,20,h+4),(a,20,h+34),.7,'steel') for a in(11,27)];box(9.6,18.6,h+33,18.8,2.8,3,'black',.9);box(-.3,11.6,8,38.6,.8,h-6,'dark',.1);box(13,10,h+5,12,4,2,'black',.8)
@product('hotel-nightstands',yaw=-24,pitch=9,wall=2)
def _():
    n=16;box(-34,0,-34,140,3,118,'smoked');[box(-34+i*8.75+.2,-1.6,-34,8.35,1.8,118,'walnut|z',.2) for i in range(n)]
    with put(8,-41.8,0):unit(56,24,40,'walnut',[(1,[(1,'w'),(.9,'o',{'fill':['flat']})])],hand='brass');box(-.8,-2.6,24.1,57.6,42.6,2,'marble');cups(14,12,26.1,1);zz=flat(C(38),C(30),C(26.1),1);box(30,14,zz*100,12,7,.8,'screen',.2)
    bar((20,-1.6,66),(20,-3,66),4,'brass');pipe([(20,-3,66),(20,-14,66),(20,-16,64)],.7,'brass');turn([(8.6,0),(5.4,13)],'glow',20,-16,51,.2);bar((20,-16,64),(20,-16,66),1.5,'brass');[(box(74+i*9,-2.4,36,8.2,.9,8.2,'black',.2),bar((78.1+i*9,-2.5,40.1),(78.1+i*9,-2.3,40.1),2,'dark')) for i in(0,1)]
@product('hotel-desks',yaw=20,pitch=10,wall=1)
def _():
    unit(132,12,50,'oak',[(1,[(1,'w')]),(1.4,[(1,'o')]),(1,[(1,'w')])],hand='edge',z=62);[bar((a,b,0),(a+(a-66)*-.03,b,62),1.5,'brass') for a in(6,126) for b in(6,44)];box(-1,-1,74.1,134,51,2,'walnut|x');s=48.6
    with put(66,s,132,rx=90):turn([(34,0),(34,1.6),(33,2)],'brass',0,0,0,v=96);turn([(32.6,0),(32.6,.2)],'mirror',0,0,1.9,v=96)
    lamp(17,26,76.1,h=44);laptop(64,16,76.1,-6);cups(108,16,76.1,1);zz=flat(C(112),C(42),C(76.1),2)
@product('hotel-tv-units',yaw=18,fill=.86)
def _():
    unit(72,84,48,'walnut',[(1,[(1,'d',{'hp':'t'})])],hand='brass',z=6);unit(196,26,48,'walnut',[(1,[(1,'w')]),(1,[(1,'o',{'fill':['flat']})]),(1,[(1,'w')])],hand='brass',x=72.1,z=36);plinth(72,48,6);box(256,3,0,3,42,36,'walnut');box(-1,-1,90,74,49.5,2,'marble')
    box(0,48.2,0,268,3,206,'smoked');n=30;[box(72.6+i*195/n,46.4,62.1,195/n-.7,2,143.9,'walnut|z',.15) for i in range(n)];box(0,46.2,92.1,71.6,2,113.9,'oak|z',.1);tv(104,43.8,88,124,False);machine(12,16,92);cups(48,26,92,2)
    zz=flat(C(236),C(36),C(62),2)
def machine(x,y,z,m='black'):box(x,y,z,24,26,3,m,.8);box(x,y+14,z+3,24,12,27,m,1);box(x,y,z+22,24,16,10,m,1);bar((x+12,y+6,z+22),(x+12,y+6,z+19),1.6,'steel');box(x+3,y+1,z+3,18,12,.6,'steel',.1);cups(x+12,y+6,z+3.6,1);bar((x+12,y-.4,z+27),(x+12,y+.2,z+27),2.2,'steel')
@product('bar-counters',yaw=-24,pitch=10)
def _():
    W=214;box(0,6,0,W,60,10,'graphite');box(0,3,10,W,62,92,'forest');[box(i*W/7+2.4,1.6,16,W/7-4.8,1.6,80,'forest',.3) for i in range(7)];[box(i*W/7+7,.6,21,W/7-14,1.6,70,'forest',.5) for i in range(7)];box(-5,-20,102,W+10,90,5,'marble',.5);pipe([(4,-11,20),(W-4,-11,20)],2.2,'brass',False);[(bar((x,-11,20),(x,3,20),1.1,'brass'),bar((x,2.6,20),(x,3.4,20),3,'brass')) for x in(14,W/2,W-14)]
    [bottle(16+i*10,48+i%2*6,107,c,h) for i,(c,h) in enumerate((('#2f3d30',31),('#5d3a22',28),('#c9b48a',30),('#6f7d68',27),('#2b2a2c',32)))];f_wineglass(76,107,44,30,34);turn([(4.6,0),(3.6,2),(4.8,9),(3.2,18),(2.8,20)],'steel',140,20,107,v=40);bowl(C(166),C(16),1.07,.11);tapp(188,42,107,'brass',34)
@product('hotel-reception-desks',yaw=22,pitch=10,fill=.86)
def _():
    W=300;box(6,8,0,W-12,64,8,'graphite');box(0,0,8,120,76,102,'greenstone',.4);box(120.2,6,8,W-120.2,70,78,'walnut|z',.2);n=44;[box(120.6+i*(W-120.6)/n,4,8,(W-120.6)/n-1.2,2.4,78,'walnut|z',.3) for i in range(n)];box(120.2,2,86,W-116,76,4,'marble',.3);box(120.2,2.6,8,W-120.2,1.6,3,'brass',.1);box(-1,-1.4,56,121,1.6,2,'brass',.1);monitor(238,40,90,50,168);monitor(170,44,90,50,186);bell(136,16,90);twigs(56,36,110,34,56,0,0,7);zz=flat(C(268),C(26),C(90),1)
@product('hotel-room-cabinets',yaw=24,pitch=12)
def _():
    def frid(x,z,w,h,d):
        [box(x+a,2,z,.8,d-4,h,'white-gloss') for a in(.3,w-1.1)];box(x,d-3,z,w,1,h,'white-gloss');box(x,2,z,w,d-4,.8,'white-gloss')
        for k in range(1,3):box(x+1,4,z+k*h/3,w-2,d-8,.7,'pane')
        for k in range(3):[bottle(x+7+i*9.4,14,z+k*h/3+.9,random.choice(('#2f3d30','#c9b48a','#7f3b3a','#6f7d68')),17 if k<2 else 16,2.7) for i in range(4)]
    unit(96,82,48,'oak',[(1,[(1,'d',{'open':98,'fill':[frid]})]),(1,[(1,'w',{'open':16,'fill':lambda x,z,w,h,d:[(turn([(3.2,0),(3.2,1.2),(1.6,2.6)],random.choice(('brass','clay','forest','navy')),x+5+i*8,5+j*8,z)) for i in range(4) for j in range(3)]}),(1,'w'),(1.4,'w')])],hand='brass',z=8);plinth(96,48);box(-1,-3,90.1,98,52,2,'marble');machine(10,16,92.1);cups(50,16,92.1,2);turn([(6.5,0),(7,9),(6.4,17),(4.6,19)],'steel',56,36,92.1);tray=box(68,8,92.1,24,34,1,'walnut',.3);[bottle(74+i*11,30,93.1,'#c9b48a',22,3) for i in(0,1)]
# doors and joinery
@product('veneer-doors',yaw=-24)
def _():
    def leaf(w,h,t):
        n=4
        for i in range(2):
            for j in range(n):box(i*w/2+.12,-t,j*h/n+.12,w/2-.24,t,h/n-.24,'walnut|'+('x' if (i+j)%2 else 'z'),.02)
        box(.3,-t+.05,.3,w-.6,t-.1,h-.6,'brass',0)
    doorset(leaf=leaf,open=24,frame='walnut',hand='brass',hinges='brass')
@product('flush-doors',yaw=-26)
def _():doorset(leaf=lambda w,h,t:box(0,-t,0,w,t,h,'white',.18),open=32,frame='white',hand='steel',arch=6,wallm='sage')
@product('solid-wood-doors',yaw=-22)
def _():doorset(w=74,t=5,leaf=lambda w,h,t:panelled(w,h,t,'walnut',[(.2,1),(.42,2),(.3,2)],10),open=(0,58),frame='walnut',hand='brass',hinges='brass',double=True,stub=18)
@product('fire-rated-doors',yaw=24)
def _():
    def leaf(w,h,t):
        x,z,a,b=w-32,122,17,62
        for q in((0,0,w,z),(0,z+b,w,h-z-b),(0,z,x,b),(x+a,z,w-x-a,b)):box(q[0],-t,q[1],q[2],t,q[3],'#8c4038',.02)
        box(x,-t+1.6,z,a,1.2,b,'pane',0)
        for q in((x-1.6,z-1.6,a+3.2,1.8),(x-1.6,z+b-.2,a+3.2,1.8),(x-1.6,z,1.8,b),(x+a-.2,z,1.8,b)):box(q[0],-t-.5,q[1],q[2],.8,q[3],'steel',.1)
        box(2,-t-.15,2,w-4,.2,24,'steel',.02);box(4,-t-5,h-9.5,25,5,6,'steel',.6);bar((22,-t-2.5,h-3.6),(22,-t-2.5,h-2.4),1.1,'steel')
    doorset(leaf=leaf,open=0,frame='grey',hand='steel',arch=0,wallm='cream',t=5.4)
    with put(22,-7.7,207.4-1.8):box(-1,-1,0,2,2,.5,'steel');bar((0,0,.4),(20,-17,.4),.8,'steel');bar((20,-17,-.2),(20,-17,1.4),1.1,'steel');bar((20,-17,1),(34,4.6,1),.6,'steel');box(29,4.6,-.9,10,1.4,4,'steel',.2)
@product('sliding-doors',yaw=20)
def _():
    box(-58,8,0,58,10,236,'plaster',.2);box(92,8,0,118,10,236,'plaster',.2);box(0,8,208,92,10,28,'plaster',.2)
    for x in(0,89):box(x,7,0,3,12,208,'oak|z')
    box(0,7,205,92,12,3,'oak|x');box(-50,4.4,219,250,1,4.4,'black',.1);[bar((x,4.4,221.2),(x,8.2,221.2),1.2,'black') for x in range(-40,200,48)]
    with put(62,0,1.4):
        w=100;[box(i*w/7+.1,-.4,0,w/7-.2,2.4,210,'oak|z',.25) for i in range(7)]
        for z in(6,96,186):box(0,-2.6,z,w,2.2,15,'oak|x',.2)
        for a,b in((21,96),(111,186)):prism([(1,a),(15,a),(w-1,b),(w-15,b)],2.1,'oak|x',y=-2.5,axis='y',bev=.2)
        for x in(16,84):box(x-2.4,-3.2,176,4.8,.7,42,'black',.1);bar((x,-1.6,221.5),(x,3.6,221.5),4.6,'black');bar((x,-3.4,221.5),(x,-3,221.5),1.2,'steel');[bar((x,-3.6,q),(x,-3.2,q),1,'steel') for q in(181,197)]
        pull('bar',92,-.4,136,True,34)
@product('pocket-doors',yaw=-20)
def _():
    W=84;H=208
    box(-104,9,0,104,1.4,234,'plaster',.1);box(W,0,0,24,10.4,234,'plaster',.2);box(-104,0,H+3,W+104,10.4,23,'plaster',.2)
    prism([(-104,0),(0,0),(0,92),(-104,150)],1.4,'plaster',axis='y',bev=.1)
    box(-104,1.5,0,4,7.4,211,'steel',.1);[box(-100,1.5,z,98,1.2,4,'steel',.05) for z in(166,190)];[box(-100,7.7,z,98,1.2,4,'steel',.05) for z in(120,166,190)];box(-104,2,H-2,W+104,7,4,'steel',.1);box(-3,-.9,0,3,2.6,H,'oak|z');box(-3,8.6,0,3,2.6,H,'oak|z');box(W-3,-.9,0,3,12.1,H,'oak|z');box(0,-.9,H-3,W-3,2.6,3,'oak|x');box(0,8.6,H-3,W-3,2.6,3,'oak|x')
    with put(-42,7.4,.8):front(84,204,'sage','shaker',4);box(75,-4.2,94,4,.3,16,'black',.1);bar((77,-4.3,102),(77,-4.1,102),1.3,'dark')
@product('door-frames',yaw=30)
def _():
    with put(58,70):doorset(leaf=None,frame='walnut',wallm=None,hinges='brass')
    doorset(leaf=None,frame='oak',wallm=None);box(-3.2,12,0,3.2,1.2,211,'oak|z');box(86,12,0,3.2,1.2,211,'oak|z')
@product('door-architraves',yaw=24,pitch=12,fill=.84)
def _():
    P=[(0,0),(-1,0),(-1.4,.5),(-1.4,3.2),(-1.9,3.8),(-1.9,5),(-1.5,5.6),(-1.5,7),(-2.3,7.6),(-2.6,8.4),(-2.6,9.4),(-2.2,10),(0,10)]
    prism([(-34,0),(-34,70),(52,70),(52,48),(0,48),(0,0)],11,'plaster',axis='y',bev=.2);box(0,-.4,0,2.6,11.8,48,'white');box(2.6,-.4,45.4,49.4,11.8,2.6,'white')
    prism_v([(a+.6,b) for a,b in P],1.2,-1,46.8,10,'white');prism(P,51,'white',x=1.2,z=46.8,bev=.04,mitre=(-1,0))
    Q=[(0,0),(-1.6,0),(-1.6,8),(0,8)];R_=[(0,0),(-1,0)]+[(-1.6-.7*math.sin(i/12*math.pi*5),.6+i*.73) for i in range(13)]+[(0,9.4)]
    for i,(p,m) in enumerate(((P,'oak'),(Q,'walnut'),(R_,'sage'))):
        with put(8+i*15,-10-i*1.5,0,rz=0,rx=0):prism([(b-5,a) for a,b in p],26-i*3,m+'|z' if m in WOODS else m,axis='z',bev=.04)
@product('wall-cladding',yaw=22,pitch=6)
def _():
    box(0,3.2,0,200,8,206,'plaster',.2);[box(0,1.4,z,200,1.8,5,'birch|x',.1) for z in(12,60,108,156,192)]
    for i in range(16):
        if i in(13,15):continue
        hh=204-(0 if i<12 else 0);box(i*12.4+.35,-.6,0,11.7,2,hh,'oak|z',.35);box(i*12.4-.2,.2,0,.8,1,hh,'dark',0)
    with put(166,-9,0,ry=0,rx=-2):box(0,-.6,0,11.7,2,196,'oak|z',.35)
def relief(w,h,f,m,x,y,z,nx=90,back=2):
    """a panel whose face is a height map: f(u,v) in cm to the viewer"""
    ny=int(nx*h/w);V=[((i/nx*w-w/2)/100,-(f(i/nx*w,j/ny*h))/100,(j/ny*h-h/2)/100) for j in range(ny+1) for i in range(nx+1)];F=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)];me=bpy.data.meshes.new('r');me.from_pydata(V,[],F);o=bpy.data.objects.new('r',me);S.collection.objects.link(o);o.location=(C(x+w/2),C(y),C(z+h/2));me.materials.append(M(m,(w,1,h)));[setattr(p,'use_smooth',True) for p in me.polygons];box(x,y-.05,z,w,back,h,m,.05);return o
@product('decorative-wall-panels',yaw=20,pitch=6,wall=1)
def _():
    def dia(u,v):
        a,b=(u/15)%1,(v/30)%1;return .5+2.6*max(0,1-abs(a-.5)*2-abs(b-.5)*2)
    for i in range(3):
        with put(i*68+(3 if i else 0),-7-i*.5,0,rx=-2.6):
            if i==0:front(62,196,'walnut','flute',2.2)
            elif i==1:relief(62,196,lambda u,v:1.6+.95*math.sin(u*.42+1.5*math.sin(v*.032)),'cream',0,0,0,150)
            else:relief(60,196,lambda u,v:.4+2.2*max(0,1-abs((u/15)%1-.5)*2-abs((v/28)%1-.5)*2),'sage',0,0,0,160)
@product('wooden-partitions',yaw=20,pitch=8)
def _():
    box(0,-8,0,190,16,6,'smoked|x',.3);box(0,-5,212,190,10,5,'smoked|x',.3)
    for i in range(15):
        with put(10+i*12.15,0,6,rz=-32):box(-1.4,-6,0,2.8,12,206,'walnut|z',.3)
    box(196,-14,0,44,28,34,'cream',.8);box(198,-12,33.6,40,24,.5,'dark',0);[branches(C(204+i*9.5),C(random.uniform(-5,5)),.33,5,C(random.uniform(48,75)),.5,.1) for i in range(4)]
@product('skirting-boards',yaw=38,pitch=20,fill=.86)
def _():
    P=[(0,0),(-1.6,0),(-1.6,7.6),(-1.3,8.4),(-1.3,9),(-.9,9.8),(-.7,11.4),(-.4,12),(0,12)]
    for i in range(6):box(28,-59.5+i*10.2,-2,90,10,2,'oak|x',.1)
    box(28,1.7,-2,90,7,33,'sage',.2);box(118.2,-59.5,-2,7,68.2,33,'sage',.2);mitred_run(P,118.1,1.6,-59.5,'white',28)
    for i,(p,m) in enumerate((([(0,0),(-1.5,0),(-1.5,9),(-1.1,9.6),(0,9.6)],'oak'),([(0,0),(-2,0),(-2,6),(-1.5,6.6),(-1.5,8),(-.8,9),(-.8,11),(0,11)],'walnut'),([(0,0),(-1.6,0),(-1.6,3)]+[(-1.6+1.2*math.sin(k/8*1.57),3+k*.9) for k in range(9)]+[(0,10.4)],'forest'))):
        with put(36+i*6,-22-i*12,0,rz=8):prism(p,48,m,bev=.04)
def mitred_run(P,xc,yw,y0,m,x0=0):
    """a skirting along the back wall that turns the corner to the right wall"""
    n=len(P)
    A=[(x0,yw+a,b) for a,b in P]+[(xc+a,yw+a,b) for a,b in P];B=[(xc+a,yw+a,b) for a,b in P]+[(xc+a,y0,b) for a,b in P]
    for V in(A,B):solid([[v/100 for v in q] for q in V],[tuple(range(n)),tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)],M(m),bev=.0003)
@product('custom-joinery',yaw=18,pitch=8,fill=.86)
def _():
    k=dict(hand='knob',z=7,inside='oak');col=lambda a,b:[(1,[(1,'o',{'fill':[a]}),(1,'o',{'fill':[b]}),(1,'o',{'fill':['books']}),(1,'o',{'fill':['mix']}),(1.5,'d',{'style':'shaker','hp':'t'})])]
    unit(58,216,46,'forest',col('vase','bookfull'),**k);unit(58,216,46,'forest',col('books','flat'),x=198,**k);unit(139.8,38,60,'forest',[(1,[(1,'w',{'style':'shaker'})]),(1,[(1,'w',{'style':'shaker'})])],x=58.1,y=-14,**k);box(58.1,-16,45.1,139.8,62,3,'oak|x',.3);unit(139.8,42,40,'forest',[(1,[(1,'dd',{'style':'shaker','hp':'b'})]),(1,[(1,'dd',{'style':'shaker','hp':'b'})])],x=58.1,y=6,z=181,hand='knob');box(58.1,43,48.2,139.8,2,132.6,'oak|z',0);plinth(256,46,7);box(60,-10,0,136,50,7,'graphite')
    cushion(59.6,-15,48.2,137,57,7.5,M('feltsand'));cushion(63,22,55.4,44,13,42,cloth[1],0,-12);cushion(112,20,55.4,40,13,38,cloth[2],0,-14);cushion(152,24,55.4,42,13,42,cloth[6],0,-12);top(256,46,223,3,'forest',over=1.6)
# children
def ball(x,y,z,r,m):return turn([(r*math.sin(max(a,.001)),r-r*math.cos(a)) for a in [i*math.pi/20 for i in range(21)]],m,x,y,z,v=40)
@product('toy-storage',yaw=26,pitch=16)
def _():
    W=112;[prism([(0,0),(0,34),(12,80),(36,80),(36,0)],2,'birch',x=x,bev=.25) for x in(0,W-2)];box(2,34,2,W-4,1,76,'birch|x',0);cs=['sage','apricot','mist','sand','clay','cream','blush','sage','apricot'];w=(W-4)/3
    for r in range(3):
        for c in range(3):
            with put(2+c*w+1,1.5+r*8.2,7+r*24.5,rx=13):bin_(w-2,28 if r<2 else 22,16,cs[(r*3+c*2+r)%9],(r*3+c)%4)
    for r in range(3):bar((1,5+r*8.2,18.6+r*24.5),(W-1,5+r*8.2,18.6+r*24.5),.8,'birch');bar((1,27+r*3,6+r*24.5+10),(W-1,27+r*3,6+r*24.5+10),.8,'birch')
    ball(126,-8,0,9,'clay')
    for x,y,z,m in((-16,-14,0,'sage'),(-8.5,-16,0,'apricot'),(-12.4,-15,7,'mist')):
        with put(x,y,z,rz=12):box(0,0,0,7,7,7,m,.5)
def bin_(w,d,h,m,k):
    prism(rrect(w,d,2.4,5),1,m,axis='z')
    for q in((0,0,w,.8),(0,d-.8,w,.8),(0,.8,.8,d-1.6),(w-.8,.8,.8,d-1.6)):box(q[0],q[1],.6,q[2],q[3],h,m,.35)
    prism([(-1.2,h),(-1.2,h+1),(d+1.2,h+1),(d+1.2,h),(d-.8,h),(d-.8,h+.2),(.8,h+.2),(.8,h)],.9,m,x=-.8,bev=.2);prism([(-1.2,h),(-1.2,h+1),(d+1.2,h+1),(d+1.2,h)],.9,m,x=w,bev=.2);box(-.8,-1.2,h,w+1.7,1.6,1,m,.3);box(-.8,d-.6,h,w+1.7,1.6,1,m,.3)
    box(1,1,h-6,w-2,d-2,.5,'dark',0)
    for i in range(9):
        x,y=5+(i%3)*(w-10)/2,5+(i//3)*(d-10)/2;c=random.choice(('clay','sand','forest','mist','white','apricot','sage'))
        if (i+k)%3==0:ball(x,y,h-5.6,3.6,c)
        elif (i+k)%3==1:
            with put(x,y,h-5.4,rz=random.uniform(0,80),rx=random.uniform(-14,14)):box(-3,-3,0,6,6,6,c,.4)
        else:bar((x-3,y,h-3),(x+4,y+2,h-1),2.2,'birch')
@product('childrens-wardrobes',yaw=24)
def _():
    W=96;H=112;D=48;f=lambda x,z,w,h,d:kid(x,z,w,h,d)
    unit(W,H,D,'white',[(1,[(3.2,'o',{'fill':[f]}),(1,'w',{'face':'blush'})]),(1,[(1,'dr',{'open':86,'n':3,'fill':['fold','boxes','fold','basket'],'face':'blush'})])],hand='wknob',z=10,inside='birch');legs(W,D,10,'birch','r',6,r=2.2)
    y0=122.1;R=38;box(3,D-1.6,y0,W-6,1,6,'white',0);prism([(-1.5,y0),(W+1.5,y0),(W/2,y0+R*.965)],1,'birch|x',y=D-2,axis='y',bev=0)
    for s in(0,1):prism([(-3,y0),(-3+2.6,y0),(W/2,y0+R*.94),(W/2,y0+R)] if not s else [(W+3,y0),(W+.4,y0),(W/2,y0+R*.94),(W/2,y0+R)],D+3,'birch',y=-3,axis='y',bev=.2)
    ball(30,20,y0,7,'apricot');rabbit(58,24,y0)
def kid(x,z,w,h,d):
    bar((x,24,z+h-7),(x+w,24,z+h-7),1.1,'birch');q=x+6
    while q<x+w-5:garment(C(q),.24,C(z+h-7),C(random.uniform(40,52)),.30,random.choice(cloth));q+=random.uniform(5.4,7)
def rabbit(x,y,z,m='cream',s=1):
    with put(x,y,z):
        turn([(4*s,0),(6.4*s,2*s),(6.6*s,5*s),(5*s,9*s),(3*s,11*s)],m,0,0,0);ball(0,-.6*s,9.5*s,4.7*s,m)
        for a in(-1,1):
            with put(a*2*s,0,17.6*s,ry=a*10):turn([(.7*s,0),(1.7*s,3*s),(1.6*s,7*s),(.5*s,10*s)],m,0,0,0)
            with put(a*3.4*s,-5*s,0):ball(0,0,0,2.5*s,m)
            ball(a*5.6*s,-2*s,4*s,2*s,m);ball(a*1.7*s,-5.1*s,14*s,.45*s,'dark')
        ball(0,-5.6*s,12.4*s,.6*s,'clay')
@product('nursery-cabinets',yaw=24,pitch=13)
def _():
    unit(116,72,48,'white',[(1.5,[(1,'w'),(1,'w',{'open':15,'fill':'towel'}),(1,'w')]),(1,[(1,'o',{'n':1,'fill':['basket','basket']})])],hand='wknob',z=14,inside='birch');legs(116,48,14,'birch','r',7,r=2.2);top(116,48,86,2.4,'birch',over=1);box(4,6,88.4,66,40,1,'white',.3);[box(*q,'white',.6) for q in((4,6,88.4,1.6,40,9),(68.4,6,88.4,1.6,40,9),(5.6,44.4,88.4,62.8,1.6,9))]
    cushion(6,7,89.4,62,36,6,cloth[1]);rabbit(92,22,88.4,s=1.25);[bar((78+i*6,34,91.3),(78+i*6,44,91.3),2.8,cloth[k]) for i,k in((0,6),)]
@product('childrens-bookshelves',yaw=26,pitch=10)
def _():
    W=84;[prism([(0,0),(0,20),(20,104)]+arc(27,104,7,180,0,10)+[(34,0)],2.2,'birch',x=x,bev=.3) for x in(0,W-2.2)];cs=['sage','apricot','mist','clay','sand','forest','blush','navy','cream'];k=0
    for r in range(4):
        y=1.5+r*6.6;z=6+r*25;box(2.2,y,z,W-4.4,8,1.6,'birch|x');box(2.2,y-.3,z,W-4.4,1.4,6.4,'birch|x',.3);box(2.2,y+8,z,W-4.4,1.2,22,'birch|x')
        x=6
        while x<W-20:
            w=random.uniform(16,20);h=random.uniform(18,22)
            if x+w>W-4:break
            with put(x,y+2.6,z+1.6,rx=-10):
                c=cs[k%9];c2=cs[(k*2+3)%9];c2=c2 if c2!=c else 'white';box(0,0,0,w,1.1,h,c,.08);box(.3,.15,.2,w-.1,.8,h-.4,'white',0);t=k%3
                if t==0:bar((w/2,-.03,h*.6),(w/2,.1,h*.6),w*.27,c2);box(w*.15,-.03,h*.12,w*.7,.1,h*.1,'white',0)
                elif t==1:prism([(w*.14,h*.2),(w*.5,h*.75),(w*.86,h*.2)],.1,c2,y=-.03,axis='y',bev=0);bar((w*.74,-.03,h*.82),(w*.74,.1,h*.82),1.6,'white')
                else:[box(w*.14,-.03,h*(.16+q*.2),w*(.72-q*.12),.1,h*.11,c2 if q%2 else 'white',0) for q in range(4)]
            x+=w+1.6;k+=1
    rabbit(W+16,14,0,'sand',1.3)
@product('outdoor-storage',yaw=26,pitch=15)
def _():
    W=150;D=66;H=58
    for z in range(6):
        q=6+z*8.6;box(0,0,q,W,2,8,'teak|x',.25);box(0,D-2,q,W,2,8,'teak|x',.25);box(0,2.1,q,2,D-4.2,8,'teak|y',.25);box(W-2,2.1,q,2,D-4.2,8,'teak|y',.25)
    [box(a,b,0,7,7,H-1,'teak|z',.3) for a in(2.1,W-9.1) for b in(2.1,D-9.1)];box(3,3,6,W-6,D-6,2,'teak|x');[box(x,-1.8,0,8,1.7,H-.5,'teak|z',.25) for x in(-.2,W-7.8)];[cushion(12+i*64,8,42+0,58,50,12,cloth[k]) for i,k in((0,1),(1,6))];cushion(16,10,28,120,46,14,cloth[0]);cushion(40,12,54,56,44,11,cloth[2],6)
    with put(0,D-.4,H+2.6,rx=-100):
        for i in range(6):box(-3,-D-4+i*(D+4)/6+.2,0,W+6,(D+4)/6-.4,2,'teak|x',.25)
        [box(x,-D,-2.4,6,D-6,2.4,'teak|y',.2) for x in(16,72,128)]
    turn([(11,0),(12,2),(11.5,20),(7,24)],'sage',W+24,2,0,.3);pipe([(W+13,2,6),(W+4,-3,14),(W-4+2,-8,27)],1.2,'sage');pipe([(W+31,2,24),(W+42,2,24),(W+41,2,10),(W+35,2,6)],1,'sage')
# commercial
@product('library-shelves',yaw=30,pitch=9)
def _():
    n=5;W=92
    for s in(0,1):
        with put(0 if not s else 2*W+10,0 if not s else 62.2,rz=180*s):
            for b in(0,1):
                x=4+b*(W+2);[ (box(x,2,14+k*38,W,27,2,'oak|x'),box(x,1.7,14+k*38-1.6,W,.5,3.6,'white',.05),f_bookfull(x+.4,16+k*38,W-(1 if (k+b)%3 else 24),34,26)) for k in range(5)]
                box(x+W/2-6,1.4,51.5+.3,12,.4,3,'sage',.02)
    [box(x,4,0,2,54.2,206,'cream',.2) for x in(2,W+4,2*W+6)];box(4,30.6,14,2*W+2,1,197.6,'cream',0);[box(x,-1,0,3.4,64.2,212,'oak|z',.3) for x in(-1.4,2*W+8)];box(-1.4,-1,212,2*W+12.8,64.2,3,'oak|x',.3);box(2,5,0,2*W+4,52,12,'graphite');box(-1.9,22,150,.5,18,24,'sage',.1);box(-2.1,25,166,.3,12,1.6,'white',0);box(-2.1,25,161,.3,9,1.2,'white',0)
@product('hospital-cabinets',yaw=24)
def _():
    def med(x,z,w,h,d):
        q=x+2
        while q<x+w-8:
            t=random.uniform(5,9);hh=min(h-4,random.uniform(9,17));m=random.choice(('white','sage','mist','cream','sand'))
            if random.random()<.55:box(q,5,z,t,11,hh,m,.1);box(q,4.9,z+hh*.28,t,.2,hh*.2,random.choice(('forest','clay','navy','sage')),0)
            else:turn([(3,0),(3.1,.4),(3.1,9),(2,10)],'#8a5426',q+t/2,10,z);turn([(2.2,0),(2.2,2)],'white',q+t/2,10,z+10)
            q+=t+1.4
    unit(90,172,42,'white',[(1,[(3.3,'dd',{'style':'glass','n':3,'fill':[med,'towel',med,med],'open':(0,104),'face':'white'}),(.6,'w',{'face':'sage'}),(.6,'w',{'face':'sage'}),(1.2,'dd',{'face':'sage','hp':'t'})])],hand='steel',t=1.4,z=11)
    [(turn([(3,0),(3,.6)],'steel',a,b,9),bar((a-1.3,b,4.2),(a+1.3,b,4.2),4.1,'rubber'),box(a-2,b-1.4,4,.4,2.8,6,'steel'),box(a+1.6,b-1.4,4,.4,2.8,6,'steel')) for a in(8,82) for b in(7,35)]
@product('medical-reception-desks',yaw=22,pitch=12)
def _():
    curved(170,78,40,8,0,'grey',5);curved(170,78,40,96,8,'white',1);[curved(170,78,40,1.2,z,'sage',.4) for z in(30,60)];curved(170,82,40,3.4,104,'oak|x',-3);(box(255,8,0,5,66,71,'white',.4),box(170,40,8,85,3,60,'sage',.2));box(168,4,71,96,72,3.4,'oak|x',.3)
    monitor(214,46,74.4,52,172);monitor(116,48,107.4,48,176);turn([(3.4,0),(3.6,.6),(3.6,12),(1.6,14)],'pane',40,18,107.4);turn([(3.2,0),(3.2,8)],'mist',40,18,107.8);turn([(1.4,0),(1.4,2),(.5,2.2),(.5,4)],'white',40,18,121);bar((40,18,125),(40,12.5,124.6),.55,'white');plant(70,40,107.4,34,8,7,0,.05);keyboard(182,14,74.4);
def beaker(x,y,z,r,h,c,f=.55):turn([(r*.95,0),(r,.4),(r,h),(r*1.06,h+.2)],'pane',x,y,z,.18,40);turn([(r*.95,0),(r*.95,h*f)],c,x,y,z+.4,v=40)
def flask(x,y,z,r,c):turn([(r*.95,0),(r,.6),(r*.32,r*1.9),(r*.3,r*2.7),(r*.38,r*2.8)],'pane',x,y,z,.16,40);turn([(r*.93,0),(r*.95,.5),(r*.62,r)],c,x,y,z+.3,v=40)
@product('laboratory-cabinets',yaw=22,pitch=12)
def _():
    unit(196,76,66,'white',[(1,[(1,'w'),(1,'w'),(1.6,'w')]),(1,[(1,'dd',{'hp':'t'})]),(1,[(1,'w'),(2.6,'dd',{'hp':'t'})])],face='mist',hand='steel',z=10);plinth(196,66,10);s=box(-2,-3,86.1,200,74,3.2,'graphite',.3);sink(s,140,14,89.3,42,36,24,'graphite')
    for x in(2,95,190):box(x,52,89.3,4,4,76,'steel')
    for z in(116,142):box(0,42,z,196,24,1.4,'white');bar((2,43,z+6),(194,43,z+6),.5,'steel')
    f=['#7f9f8c','#d6a04a','#5f86a0','#b7694c','#c9bfa9'];[beaker(12+i*13,54,117.4,4.4,12,f[i],.4+.1*(i%3)) for i in range(5)];[flask(92+i*15,54,117.4,6,f[(i+2)%5]) for i in range(4)];[(turn([(4,0),(4,12),(2,14.5)],'#8a5426' if i%2 else 'white',14+i*12,54,143.4),turn([(2.2,0),(2.2,3)],'dark',14+i*12,54,157.9)) for i in range(9)]
    box(24,14,89.3,26,28,4,'white',.8);bar((37,32,93),(37,32,122),1.4,'steel');box(32,12,112,10,24,7,'white',1.4);bar((37,18,104),(37,18,112),2,'steel');bar((37,12,116),(37,2,124),2.2,'dark');box(30,12,98,14,14,1.4,'dark',.2);box(33,28,93,8,6,16,'white',.8);flask(74,22,89.3,6.5,f[1]);beaker(92,18,89.3,4.6,11,f[2])
@product('retail-display-units',yaw=24,pitch=10)
def _():
    for x in(0,176):box(x,20,0,3,3,196,'black',.2);box(x,62,0,3,3,196,'black',.2);box(x,23,0,3,39,3,'black');box(x,23,193,3,39,3,'black')
    for z in(8,193):box(3,20,z,173,3,3,'black') if z>9 else None;box(3,62,z,173,3,3,'black')
    box(3,22,14,86,41,3,'oak|x');bar((3,42,172),(89,42,172),1.4,'black');x=9
    while x<84:garment(C(x),.42,1.72,C(random.uniform(74,96)),.42,random.choice(cloth));x+=random.uniform(5.2,7)
    box(88,20,3,3,45,190,'black',.2);[box(91,22,z,85,41,2.6,'oak|x') for z in(14,60,106,152)]
    with put(91,24):f_fold(0,62.6,85,40,36);f_boxes(0,16.6,85,42,34);bag(18,14,108.6,'sand');bag(52,12,108.6,'forest');f_fold(0,154.6,62,38,36);vase(C(74),C(18),1.546,.24,clay[1],2)
    with put(10,30):f_shoes(0,17.1,74,30,30)
    unit(70,34,52,'cream',[(1,[(1,'-')])],x=60,y=-60);f=put(66,-58,34.1)
    with f:f_fold(0,0,62,40,40)
def bag(x,y,z,m,w=26,h=20):
    prism([(0,0),(w,0),(w-2.6,h),(2.6,h)],10,m,x=x,y=y,z=z,axis='y',bev=1.4);[pipe([(x+w*.26,y+a,z+h-2),(x+w*.3,y+a,z+h+7),(x+w*.7,y+a,z+h+7),(x+w*.74,y+a,z+h-2)],.55,m) for a in(1,9)];box(x+w/2-1.6,y-.4,z+h*.62,3.2,.5,2.4,'brass',.1)
@product('shop-counters',yaw=24,pitch=15)
def _():
    W=172;D=56;unit(W,52,D,'oak',[(1,[(1,'d',{'style':'slat'})]),(1,[(1,'d',{'style':'slat'})]),(1,[(1,'d',{'style':'slat'})])],hand=None,z=8);plinth(W,D);box(0,0,60.1,W,D,1.6,'cream',.1)
    for a in(0,W-1.6):
        for b in(0,D-1.6):box(a,b,61.7,1.6,1.6,38,'brass',.1)
    for q in((1.6,0,W-3.2,1.6),(1.6,D-1.6,W-3.2,1.6),(0,1.6,1.6,D-3.2),(W-1.6,1.6,1.6,D-3.2)):box(q[0],q[1],98.1,q[2],q[3],1.6,'brass',.1)
    box(1.6,.5,61.7,W-3.2,.5,36.4,'pane',0);box(.5,1.6,61.7,.5,D-3.2,36.4,'pane',0);box(W-1,1.6,61.7,.5,D-3.2,36.4,'pane',0);box(0,0,99.7,W,D,1,'pane',.1);box(1.6,20,79.5,W-3.2,34,.7,'pane',0)
    for i in range(5):
        x=10+i*33;box(x,6,61.7,22,16,3,('sage','cream','sand','forest','blush')[i],.4);[turn([(1.7,0),(1.75,.3),(1.75,.8),(1.7,1)],'brass',x+5+j*6,13,64.7,v=30) for j in range(3)] if i%2 else pipe([(x+11+6*math.cos(t/14*6.283),14+4.6*math.sin(t/14*6.283),65.2) for t in range(14)],.45,'brass',True,True);bar((x+11,40,80.2),(x+11,40,86),1.1,'cream');bottle(x+4,38,80.2,random.choice(('#c9b48a','#6f7d68')),13,2.4);turn([(3,0),(3.4,5),(1.4,6)],'pane',x+18,38,80.2)
    twigs(148,28,100.7,20,32,0,0);box(110,16,100.7,22,16,1.2,'white',.4)
@product('cashier-counters',yaw=-24,pitch=14)
def _():
    unit(150,86,62,'sage',[(1,[(1,'-')])]);unit(70,72,62,'oak',[(1,[(1,'o',{'n':1,'fill':['basket','boxes']})])],x=150.2);box(-2,-4,86.1,154,68,4,'quartz',.3);box(150.2,-1,72.1,72,64,3,'oak|x',.3);n=30;[box(1+i*148/n,-1.6,8,148/n-1.3,1.5,72,'sage',.4) for i in range(n)];box(1,-1.2,0,148,3,8,'graphite')
    with put(112,34,90.1,rz=8):
        box(-11,-8,0,22,18,1.6,'dark',.5);box(-2,2,1,4,3,16,'dark',.4)
        with put(0,0,12,rx=-16):box(-17,-1.4,0,34,2,23,'dark',.5);box(-15.8,-1.6,1.4,31.6,.3,20.4,'screen',0)
        with put(0,5,10,rx=8):box(-11,1,0,22,1.4,14,'dark',.4)
    with put(78,16,90.1,rz=-10,rx=0):
        prism([(0,0),(0,2),(16,5),(16,0)],8.4,'dark',bev=.4)
        with put(4.2,10.4,4.2,rx=10.6):box(-3.2,-1,0,6.4,5.6,.2,'mist',0);[box(-3+(i%3)*2.1,-8+(i//3)*1.7,0,1.7,1.3,.3,'grey',.1) for i in range(12)]
    bag(168,16,75.1,'cream',30,34);[box(18+i*.6,18,90.1+i*1.1,30,22,1,('cream','sand')[i%2],.1) for i in range(5)];twigs(20,48,90.1,20,34,1,2)
@product('exhibition-stands',yaw=26,pitch=11,fill=.86)
def _():
    W=300;D=220;box(0,-160,0,W,D,8,'cream',.3);[box(1+i*24.9,-159,8,24.6,D-2,1,'oak|y',.05) for i in range(12)];box(0,48,9,W,10,241,'forest',.3);box(W-10,-60,9,10,107.8,241,'cream',.3)
    [box(x,-116,236,10,163.8,12,'oak|y',.3) for x in(40,110,180)];box(30,-126,234,176,10,20,'oak|x',.4);[box(x,-122,9,5,5,225,'black',.2) for x in(33,198)]
    box(24,45.6,70,120,2.2,130,'white',.2);bar((84,45.4,146),(84,45.7,146),38,'apricot');prism([(30,76),(30,96),(70,126),(104,98),(138,118),(138,76)],.5,'sage',y=45,axis='y',bev=0);[(box(170,30,z,110,18,3,'oak|x'),) for z in(90,130,170)];[vase(C(186+i*26),.38,C(z),C(22-i*2),clay[(i+k)%4],(i+k)%3) for k,z in enumerate((93,133,173)) for i in range(4)]
    with put(50,-124,9):curved(120,46,22,92,0,'oak|z',0);curved(120,48,22,3.4,92,'marble',-2);twigs(26,24,95.4,22,36,0,0);laptop(76,20,95.4,186)
    for x,y in((214,-72),(262,-104)):turn([(16,0),(16,2),(2.4,3),(2.4,62),(5,66)],'black',x,y,9);turn([(17,0),(18,1.5),(18,5),(16,6.4)],'clay',x,y,75)
@product('mall-kiosks',yaw=30,pitch=12,fill=.86)
def _():
    W=230;D=170;box(-6,-6,0,W+12,D+12,6,'graphite',.4)
    box(0,0,6,W,46,88,'cream',.3);box(0,46.1,6,40,D-46.1,88,'cream',.3);n=44;[box(1+i*(W-2)/n,-2,14,(W-2)/n-1.2,2,72,'oak|z',.4) for i in range(n)];m=32;[box(-2,1+i*(D-2)/m,14,2,(D-2)/m-1.2,72,'oak|z',.4) for i in range(m)];box(-5,-5,94.1,W+10,54,4,'marble',.3);box(-5,49.2,94.1,48,D-44,4,'marble',.3);box(W-40,60,6,40,D-60,88,'cream',.3);box(W-43,60,94.1,48,D-55,4,'marble',.3)
    [box(a,b,98.1,5,5,132,'black',.2) for a in(4,W-9) for b in(4,D-9)];prism(rrect(W+40,D+40,26,8),16,'forest',-20,-20,230,'z',.6);prism(rrect(W+34,D+34,24,8),2,'oak|x',-17,-17,228,'z',.1);[(bar((x,24,204),(x,24,229),.3,'black'),turn([(12,0),(9,8),(2,13)],'brass',x,24,193,.2),ball(x,24,194,3.6,'glow')) for x in(60,115,170)]
    box(W-64,14,98.1,46,26,1,'white');[box(q[0],q[1],99.1,q[2],q[3],26,'pane',0) for q in((W-64,14,46,.5),(W-64,39.5,46,.5),(W-64,14.5,.5,25),(W-18.5,14.5,.5,25))];box(W-64,14,125.1,46,26,.5,'pane',0);[turn([(4.6,0),(5,2),(3.4,4.4),(.6,5)],random.choice(('apricot','#8a5a3a','sand')),W-58+i*8.6,21+j*10,99.1) for i in range(5) for j in(0,1)]
    machine(76,14,98.1);[jar(18+i*13,26,98.1,(20,15,18)[i],5.4) for i in range(3)];cups(120,28,98.1,2);plant(18,150,98.1,40,10,8,0,.07);box(9,D-7,176,W-18,3,44,'cream',.3);bar((W/2,D-7.4,198),(W/2,D-6.8,198),15,'clay')
# made for one place
@product('cnc-designed-furniture',yaw=30,pitch=14)
def _():
    n=46
    for i in range(n):                                                             # every sheet is another cut: the sheets together make the wave
        u=i/(n-1);a=math.sin(u*6.283);b=math.cos(u*6.283*.8+.6);hs=44+5*a;hb=84+13*b;d=54+5*math.sin(u*9)
        P=[(8,0),(4+2*b,14),(2+3*a,hs-6),(5+2*a,hs),(16,hs+1.2),(30,hs-.8),(38,hs+3),(42+2*a,hs+14),(46+3*b,hb-4),(50+3*b,hb),(54+3*b,hb-2),(d+2,hs+4),(d,20),(d-4,0),(d-14,0),(d-17,16),(d-24,hs-15),(26,hs-13),(20,hs-17),(18,14),(19,0)]
        Q=[]
        for k in range(len(P)):                                                    # rounded by one pass of corner cutting
            p,q=P[k],P[(k+1)%len(P)];Q+=[(p[0]*.75+q[0]*.25,p[1]*.75+q[1]*.25),(p[0]*.25+q[0]*.75,p[1]*.25+q[1]*.75)]
        prism(Q,1.8,'ply|y' if i%2 else 'birch|y',x=i*3.9,bev=.08)
    [bar((0,y,z),((n-1)*3.9+1.8,y,z),1,'black') for y,z in((11,6),(47,8))]
@product('built-in-furniture',yaw=16,pitch=8,fill=.88)
def _():
    W=250;H=236;box(-22,-2,0,21.8,50,H+18,'plaster',.2);box(W+.2,-2,0,21.8,50,H+18,'plaster',.2);box(0,-2,H+.2,W,50,17.8,'plaster',.2);k=dict(z=6,y=2,inside='oak')
    unit(74,H-6.2,44,'sage',[(1,[(.9,'dr'),(2.8,'d',{'hp':'t'})])],hand='edge',**k);unit(74,H-6.2,44,'sage',[(1,[(1,'o',{'fill':['boxes']}),(1,'o',{'fill':['books']}),(1,'o',{'fill':['vase']}),(1,'o',{'fill':['bookfull']}),(2,'dd',{'hp':'t'})])],x=W-74,hand='edge',**k)
    unit(101.8,50,44,'sage',[(1,[(1,'dd',{'hp':'b'})])],x=74.1,y=2,z=H-50.2,hand='edge');box(74.1,45,0,101.8,1,186,'oak|z',0);box(74.1,20,146,101.8,25,3,'oak|x');books(C(78),C(43),1.4905,.5,.3,14);twigs(158,32,149,16,18,1,2);box(74.1,-2,70,101.8,47,4,'oak|x',.25);drawer(74.4,54,101.2,15.6,40,'sage',hand='edge',y=1);box(74.4,2,54,1,40,15.6,'sage');lamp(90,32,74,'black',36);laptop(128,12,74,6);plinth(74,46,6,'sage');box(W-73.5,6,0,73,38,6,'sage')
@product('made-to-measure-furniture',yaw=18,pitch=8,fill=.88)
def _():
    W=270;hl,hr=218,96;H=lambda x:hl+(hr-hl)*x/W;n=4;w=W/n;t=2;box(-14,-6,0,13.8,60,231.8,'plaster',.2);prism([(-14,H(0)+14),(-14,H(0)+34),(W+12,H(W+12)+15),(W+12,H(W+12)+.4),(0,H(0)+.4),(0,H(0)+14)],60,'plaster',y=-6,axis='y',bev=.1)
    F=[['vase','books','flat','bookfull'],['basket','books','mix'],['bookfull','vase'],['books']]
    for i in range(n+1):
        x=min(i*w,W-t) if i<n else W-t;prism([(x,56),(x,H(x)),(x+t,H(x+t)),(x+t,56)],44,'oak',axis='y',bev=.08)
    prism([(0,H(0)-t),(0,H(0)),(W,H(W)),(W,H(W)-t)],44,'oak|x',y=-.1,axis='y',bev=.08);prism([(1,57),(1,H(1)-2),(W-1,H(W-1)-2),(W-1,57)],1,'oak|z',y=42,axis='y',bev=0)
    box(.1,.4,56.1,W-.2,42.4,1.9,'oak|x')
    for i in range(n):
        x=i*w+t;z=58
        for k,f in enumerate(F[i]):
            hh=34 if z+37<H(x+w-t)-6 else H(x+w-t)-z-5
            if hh<20:break
            FILL[f](x,z+.05,w-t-1,hh,40);z+=36
            if z<H(x+w-t)-24:box(x+.02,1,z,(w-t)-.06,40,2,'oak|x')
            else:break
    unit(W,48,44,'oak',[(1,[(1,'d',{'hp':'t'})]),(1,[(1,'w'),(1,'w')]),(1,[(1,'w'),(1,'w')]),(1,[(1,'dr',{'hp':'t'})])],face='forest',hand='brass',z=8);plinth(W,44)
    box(214,-20,0,9,5,8,'apricot',1.2);box(223,-19.4,.6,40,.2,2.4,'#e6c65a',0);box(262.6,-19.6,-.0,.6,.6,3.4,'steel',.05)
@product('architectural-furniture',yaw=24,pitch=7)
def _():
    W=236;H=214;D=38;n=3;w=W/n;o=box(0,0,0,W,D,H,'#cbb48e',.5)
    for i in range(n):
        for j,(z,h) in enumerate(((8,60),(80,54),(146,58))):
            a=i*w+7;b=w-14;r=b/2;h=(h if i!=1 else (128 if j==0 else 0 if j==1 else 58));z=z if not(i==1 and j==0) else 8
            if h<1:continue
            c=prism([(a,z),(a+b,z)]+arc(a+r,z+h-r,r,0,180,28),D-3+4,'dark',y=-4,axis='y',bev=0);c.modifiers.clear();c.hide_render=True;q=o.modifiers.new('c','BOOLEAN');q.operation='DIFFERENCE';q.solver='EXACT';q.object=c;o.modifiers.move(len(o.modifiers)-1,0);c['arch']=1
            box(a+.2,.8,z,b-.4,D-4.6,1.6,'oak|x',.1)
            f=[['books','flat','vase'],['', '','books'],['basket','books','bowl']][i][j]
            if f:FILL[f](a+2,z+1.65,b-4,h-18,D-6)
    twigs(W/2,18,9.6,42,64,1,0,7)
# parts and boards
def staves(x,y,z,w,d,h,m,n=7):
    """edge glued: narrow boards side by side, up the panel"""
    for i in range(n):box(x+i*w/n,y,z,w/n,d,h,m+('d' if i in(1,4,6,9) else '')+'|z',.09)
def lean(x,y,f,a=12,rz=0):
    with put(x,y,0,rx=-a,rz=rz):f()
@product('wooden-panels',yaw=26,pitch=12)
def _():
    lean(0,0,lambda:staves(0,0,0,76,2.7,128,'walnut',8),9);lean(20,-12,lambda:staves(0,0,0,76,2.7,104,'oak',9),11);lean(42,-24,lambda:staves(0,0,0,76,2.7,78,'ash',10),13)
    with put(-26,-44,0,rz=6):[box(i*9.2,0,0,9.2,36,2.7,'teak|y',.02) for i in range(5)];[box(i*9.2+4,3,2.75,9.2,36,2.7,'oak|y',.02) for i in range(4)]
@product('mdf-boards',yaw=28,pitch=18)
def _():
    z=0
    for i,(t,m) in enumerate(((2.5,'mdf'),(1.9,'mdf'),(2.5,'mdf'),(1.6,'mdf'),(1.2,'mdf'),(1.9,'mdf'))):
        with put(random.uniform(-1.6,1.6),random.uniform(-1.6,1.6),z,rz=random.uniform(-1.2,1.2)):box(0,0,0,92,60,t,m,.05)
        z+=t+.04
    for i,(m) in enumerate(('sage','sand','forest')):
        with put(8+i*13,6+i*4,z+i*1.86,rz=8-i*9):box(0,0,0,40,34,1.8,'mdf',.06);box(.04,.04,1.8,39.92,33.92,.05,m,0)
    with put(20,62,0,rx=-7):box(0,0,0,92,1.9,74,'mdf',.05)
@product('plywood-panels',yaw=28,pitch=18)
def _():
    def ply(w,d,n,t=.36,top_='birch|x'):
        for k in range(n):box(0 if k%2 else .02,0 if k%2 else .02,k*t,w-(0 if k%2 else .04),d-(0 if k%2 else .04),t,(top_ if k in(0,n-1) else 'birch|x' if k%2==0 else 'smoked|y'),0)
        return n*t
    z=0
    for i,n in enumerate((9,5,7,5,9)):
        with put(i*1.4-3+random.uniform(-1,1),i*1.6-2,z,rz=random.uniform(-1.4,1.4)):z+=ply(90,58,n)+.04
    with put(30,14,z,rz=24):ply(48,32,7)
    with put(2,72,0,rx=83):ply(88,70,7,top_='birch|y')
@product('veneer-panels',yaw=24,pitch=26)
def _():
    ms=['walnut','oak','ash','smoked','teak','birch','walnut','oak']
    for i,m in enumerate(ms):
        with put(0,0,.1+i*.16,rz=34-i*10.5):sheet(-9,4,18,66,m,3+i*1.1)
    turn([(1.5,0),(1.6,.3),(1.6,.6),(.7,1)],'brass',0,7,2.0,v=40)
    with put(-46,78,0,rx=-10):[box(12+i*22,0,0,22,1.8,58,'walnut|z',.02) for i in range(4)]
def sheet(x,y,w,L,m,lift):
    """a thin veneer leaf whose far end curls up"""
    n=30;V=[];F=[]
    for j in range(n+1):
        t=j/n
        for k in(0,1):
            for i in(0,1):V.append(((i-.5)*w/100,(t-.5)*L/100,(lift*t**3+k*.07)/100))
    for j in range(n):a=j*4;b=a+4;F+=[(a,a+1,b+1,b),(a+2,b+2,b+3,a+3),(a,b,b+2,a+2),(a+1,a+3,b+3,b+1)]
    F+=[(0,2,3,1),(n*4,n*4+1,n*4+3,n*4+2)];o=solid(V,F,M(m+'|y'),(C(x+w/2),C(y+L/2),0));return o
@product('solid-wood-components',yaw=28,pitch=20)
def _():
    box(0,34,0,70,9,9,'oak|x',.25);box(3,45,0,62,7,7,'walnut|x',.25);box(6,36,9.05,54,6,6,'ash|x',.25)
    L=[(2.6,0),(3,1),(2.2,3),(3.4,8),(2.2,13),(3,15),(1.9,17),(2.5,22),(3.4,34),(2.9,44),(2,50),(2.9,52),(2,54)];turn(L,'oak|z',84,30,0);box(80.6,26.6,54,6.8,6.8,14,'oak|z',.25);prism([(0,0),(3,0),(6.4,62),(0,62)],5,'walnut|z',94,34,0,'y',.3);turn([(1.7,0),(3.1,60)],'ash|z',76,44,0)
    with put(6,12,0,rz=4):box(0,0,0,46,7,4.4,'oak|x',.15);box(46,1.6,1.1,6,3.8,2.2,'oak|x',.1)                                     # a rail with its tenon, and the leg that takes it
    o=box(62,4,0,8,26,8,'walnut|y',.2);cut(o,('b',58,14.6,2.4,8,4,2.4))
    prism([(u,-6+7*math.sin(u/46*math.pi)) for u in range(0,47,2)]+[(u,-1+7*math.sin(u/46*math.pi)) for u in range(46,-1,-2)],3.4,'ash|x',10,-4,0,'z',.4);[bar((78+i*5,6+i*1.5,1.1),(81+i*5,22+i*1.5,1.1),1.1,'birch') for i in range(3)]
def dovetail(w,d,h,m,front_=None):
    """an open box: the tails of the front show at the corner"""
    t=1.5;box(0,t,0,t,d-2*t,h,m);box(w-t,t,0,t,d-2*t,h,m);box(0,0,0,w,t,h,m);box(0,d-t,0,w,t,h,m);box(t,t,1,w-2*t,d-2*t,.8,'birch|x',0);n=max(2,round(h/3.6));p=h/n
    for i in range(n):
        for yy in(0,d-t):prism([(yy-.03 if yy==0 else yy+t+.03,i*p+p*.18),(yy-.03 if yy==0 else yy+t+.03,i*p+p*.82),(yy+t if yy==0 else yy,i*p+p*.7),(yy+t if yy==0 else yy,i*p+p*.3)],.3,'walnut|y',x=-.03,bev=0);prism([(yy-.03 if yy==0 else yy+t+.03,i*p+p*.18),(yy-.03 if yy==0 else yy+t+.03,i*p+p*.82),(yy+t if yy==0 else yy,i*p+p*.7),(yy+t if yy==0 else yy,i*p+p*.3)],.3,'walnut|y',x=w-.27,bev=0)
@product('drawer-boxes',yaw=30,pitch=24)
def _():
    with put(0,0,0):dovetail(56,46,16,'birch')
    with put(3,5,16.05,rz=7):
        dovetail(46,38,11,'oak');[box(15.5*k+1,1.6,1.8,.8,34.6,7,'birch') for k in(1,2)]
        for i in range(5):box(3+i*2.4,5+i*.5,1.9,1.7,24,1.6,'steel',.3)
        folded(.19,.33,.0185,.12,.26,2);[bar((36.6+i*3.4,6,3),(36.6+i*3.4,28,3),1.1,('walnut','ash','teak')[i]) for i in range(3)]
@product('drawer-fronts',yaw=24,pitch=8)
def _():
    L=[('sage','shaker','knob',22),('oak','slat',None,26),('walnut','flat','bar',20),('sand','flute',None,18),('forest','flat','cup',18)];z=0
    with put(0,0,0,rx=-5):
        box(-6,.1,0,74,1.9,109,'grey',.2)
        for i,(m,st,h,H) in enumerate(L):
            with put((0,5,-2,4,0)[i],0,z):front(62,H,m,st,2.2,'x');pull(h,31,-2.2,H*.55,False,20)
            z+=H+.15
    lean(30,-20,lambda:(front(58,24,'clay','flat',2.2),pull('brass',29,-2.2,15,False,22)),16)
@product('cabinet-doors',yaw=20,pitch=6,wall=1)
def _():
    for i,(m,st,h,H) in enumerate((('forest','shaker','brass',150),('oak','slat',None,138),('black','glass','bar',126),('sand','louvre','wknob',112),('oak','cane','bknob',96))):
        lean(i*31,-7-i*7,lambda:(front(44,H,m,st,2.1),pull(h,40.4 if st!='glass' else 42,-2.1,H*.5,True,18)),4.2+i*.6)
@product('handles-and-knobs',yaw=22,pitch=24,wall=0)
def _():
    with put(0,0,0,rx=-32):
        for i,m in enumerate(('forest','oak','cream')):box(i*22.1,0,0,21.8,2,46,m+'|z' if m in WOODS else m,.2)
        pull('brass',5.5,0,24,True,30);pull('knob',15,0,38,False);pull('cup',14.6,0,25,False);pull('wknob',15,0,9,False)
        with put(22.1):pull('bar',5.5,0,24,True,30);pull('bknob',15,0,38,False);pull('strap',15,0,25,False);pull('steel',14.6,0,8,False,10)
        with put(44.2):pull('steel',5.5,0,24,True,30);pull('wknob',15,0,38,False);pipe([(9.6,0,25),(9.6,-3,25),(19.6,-3,25),(19.6,0,25)],.55,'brass');pull('knob',15,0,9,False)
def channel(L,w,h,t,m,x,y,z):return prism([(0,0),(h,0),(h,t*2.4),(h-t,t*2.4),(h-t,t),(t,t),(t,w-t),(h-t,w-t),(h-t,w-t*2.4),(h,w-t*2.4),(h,w),(0,w)],L,m,x,y,z,'x',.02)
@product('drawer-runners',yaw=42,pitch=38,fill=.88)
def _():
    def slide(ext,x,y,rz=0):
        """three channels that run in each other, lying on the wide side"""
        with put(x,y,0,rz=rz):
            def ch(x0,L,w,h,z,holes):
                o=box(x0,-w/2,z,L,w,.14,'steel',.03);cut(o,*[('c',(x0+q,s,z-1),(x0+q,s,z+1),r) for q,s,r in holes])
                for s in(-1,1):box(x0,s*w/2-.07,z,L,.14,h,'steel',.03);box(x0,s*(w/2-.22)-.22,z+h-.14,L,.44,.14,'steel',.03)
            ch(0,30,4.6,1.25,0,[(3,0,.32),(9,0,.45),(17,0,.32),(26,0,.32)]);ch(ext*.5,30,3.3,.95,.2,[(3,0,.5),(16,0,.6),(27,0,.4)]);ch(ext,30,2.1,.8,.42,[(2.4,0,.3),(8,0,.42),(20,0,.3),(27.6,0,.3)])
            for q in range(5):[turn([(.02,0),(.22,.1),(.25,.25),(.22,.4),(.02,.5)],'steel',ext*.5+4+q*1.6+12,s*1.98,.62,v=16) for s in(-1,1)]
            box(ext+22,-.5,.95,6,.9,.35,'black',.15)
    slide(20,0,0);slide(9,1,8.5);slide(0,3,-8.5)
    for i in range(4):
        with put(37+i*2.6,-9+i%2*3,.42,rz=30+i*50,ry=90):turn([(.02,0),(.2,.5),(.24,2.2),(.42,2.5),(.46,2.6)],'steel',0,0,-1.3,v=20)
def key(x,y,z,rz,m='brass'):
    with put(x,y,z,rz=rz):
        o=prism(arc(0,0,1.25,0,360,30)[:-1],.24,m,axis='z',bev=.04);cut(o,('c',(-.45,0,-1),(-.45,0,1),.35));prism([(1.1,-.38),(3.2,-.38),(3.4,-.1),(3.7,-.4),(4,-.05),(4.3,-.35),(4.7,-.1),(4.9,.12),(4.6,.38),(1.1,.38)],.22,m,0,0,.01,'z',.02);box(1.2,-.08,.2,3.2,.16,.06,'dark',0)
@product('locks',yaw=28,pitch=30)
def _():
    with put(0,0,0):                                                              # a mortice lock lying down: case, face plate, bolt, latch, cylinder
        o=box(0,0,0,16.5,8.6,1.5,'steel',.12);cut(o,('c',(4.4,4.6,-1),(4.4,4.6,3),1),('c',(11.8,5,-1),(11.8,5,3),.55));box(-3.4,-1,-.25+.25,23.4,1,2.2,'brass',.1);box(2.6,-3,.3,3,2,1.2,'brass',.15);prism([(0,0),(2.4,0),(2.4,-1.3),(0,-2.2)],1.1,'brass',9.4,-1,.35,'z',.1);[screw(q,8,1.5,r=.32) for q in(1.2,8.2,15.3)];[bar((q,-1.05,1.1),(q,-.95,1.1),.42,'dark') for q in(-2.2,18.6)];box(11.2,4.4,1.45,1.2,1.2,.06,'dark',0)
    with put(-4,-9.6,1.35,rz=12):                                                 # the profile cylinder
        prism(arc(0,0,.95,-60,240,24)+[(-.52,-2.2),(.52,-2.2)],6.4,'brass',axis='x',bev=.05);bar((-.02,0,0),(6.42,0,0),.68,'steel')
    with put(14,-8.6,0,rz=-18):                                                   # a cam lock for a drawer
        with put(0,0,1.7,rx=90):turn([(1.75,0),(1.75,.3),(1.3,.55),(1.3,.5)],'steel',0,0,0);bar((0,0,-3),(0,0,0),1.12,'steel');turn([(1.05,0),(1,.08)],'brass',0,0,.52);box(-.1,-.45,.58,.2,.9,.06,'dark',0);box(-.6,-.5,-3.5,4.4,1.3,.3,'steel',.1);bar((0,0,-3.9),(0,0,-3.4),.75,'brass')
    key(3,-15.5,0,20);key(9.4,-16.4,0,-24,'steel');key(8.4,-15.6,.25,6,'steel')
@product('brackets',yaw=30,pitch=22)
def _():
    def ell(a,b,w,t,m,g=0):
        p=[(0,0),(a,0),(a,t),(t+.5,t),(t+.15,t+.15),(t,t+.5),(t,b),(0,b)];o=prism(p,w,m,axis='y',bev=.05);k=[('c',(q,w/2,-1),(q,w/2,2),.36*w/3.4) for q in(a*.45,a*.8)]+[('c',(-1,w/2,q),(2,w/2,q),.36*w/3.4) for q in(b*.45,b*.8)];cut(o,*k)
        if g:prism([(t,t),(a*.55,t),(t,b*.55)],.4,m,y=w/2-.2,axis='y',bev=.05)
    with put(0,6,0):ell(20,24,3.6,.5,'black');prism([(15.4,.5),(16.4,.5),(.5,19.4),(.5,18.4)],.8,'black',y=1.4,axis='y',bev=.1)
    with put(9,-6,0,rz=-14):ell(9,9,5,.35,'steel',1)
    with put(-8,-8,0,rz=24):ell(7,7,2.4,.3,'brass')
    with put(20,-13,0,rz=6):o=prism([(0,0),(9,0),(9,2.2),(2.2,2.2),(2.2,9),(0,9)],.3,'brass',axis='z',bev=.05);cut(o,*[('c',(a,b,-1),(a,b,1),.32) for a,b in((1.1,1.1),(7.6,1.1),(1.1,7.6),(4.4,1.1),(1.1,4.4))])
    with put(27,4,0,rz=-30):ell(8,12,3,.35,'steel',1)
    for i in range(5):
        with put(2+i*3.1,-14+i%2*1.8,.42,rz=20+i*37,ry=90):turn([(.02,0),(.2,.5),(.24,3),(.42,3.3),(.46,3.4)],'steel',0,0,-1.7,v=20)
@product('furniture-fittings',yaw=26,pitch=34,fill=.84)
def _():
    def lay(x,y,r,rz,f):
        with put(x,y,r,rz=rz,ry=90):f()
    def thread(r,L,m='steel',p=.34):
        bar((0,0,0),(0,0,L),r*.78,m);n=int(L/p);k=10;pipe([(r*.86*math.cos(i/k*6.283),r*.86*math.sin(i/k*6.283),.1+i/k*p) for i in range(n*k)],r*.16,m,False)
    [lay(-9+i*2.6,6+i*.3,.55,80-i*5,lambda:(prism([(.5*math.cos(t/18*6.283)*(1 if t%2 else .86),.5*math.sin(t/18*6.283)*(1 if t%2 else .86)) for t in range(18)],3.6,'birch|z',axis='z',bev=.12))) for i in range(4)]
    for i in range(3):                                                             # cams and their bolts
        turn([(.95,0),(1,.1),(1,1.15),(.94,1.25)],'steel',4+i*3.1,8+i%2*.8,0,v=40)
        with put(4+i*3.1,8+i%2*.8,1.24,rz=i*40):box(-.6,-.1,0,1.2,.2,.06,'dark',0);box(-.1,-.6,0,.2,1.2,.06,'dark',0)
        lay(3+i*3.4,3-i*.4,.5,96+i*14,lambda:(thread(.34,1.3),bar((0,0,1.3),(0,0,1.55),.5,'steel'),bar((0,0,1.5),(0,0,3.6),.27,'steel'),bar((0,0,3.6),(0,0,4.1),.4,'steel')))
    [lay(-9+i*2.2,-4-i*.5,.52,72+i*9,lambda:(thread(.36,4.2),bar((0,0,4.2),(0,0,4.8),.36,'steel'),turn([(.36,0),(.58,.35),(.5,.42)],'steel',0,0,4.8,v=30))) for i in range(4)]
    for i in range(3):bar((14.5+i*2,3+i,0),(14.5+i*2,3+i,.9),.26,'brass');turn([(.55,0),(.55,.18),(.27,.24),(.27,1)],'brass',14.5+i*2,3+i,.9,v=26)
    with put(4,-7,0,rz=-16):o=prism([(0,0),(3.6,0),(3.6,.4),(.4,3.6),(0,3.6)],3,'cream',axis='y',bev=.2);cut(o,('c',(1.9,1.5,-1),(1.9,1.5,5),.3))
    with put(13,-5.5,0):turn([(2.4,0),(2.6,.3),(2.6,1.1),(1.2,1.5)],'black',0,0,0);thread_=[bar((0,0,1.4),(0,0,5),.5,'steel')];o=prism([(1.15*math.cos(t*1.0472),1.15*math.sin(t*1.0472)) for t in range(6)],.7,'steel',0,0,2.6,'z',.08);turn([(1.9,0),(1.9,.25)],'steel',0,0,5)
    pipe([(-10,-10.5,.35),(-3.5,-11.8,.35),(1.6,-12.8,.35),(2.9,-12.4,.35),(3.2,-11,.35),(3.4,-9.6,.35)],.3,'black')
def coil(x,y,z,r0,r1,h,m,t=.13,tail=0):
    """a flat tape wound on itself, its loose end runs out"""
    n=int((r1-r0)/t);core=bar((x,y,z),(x,y,z+h),r1-.06,m)
    P=[((r1+.06)*math.cos(a),(r1+.06)*math.sin(a)) for a in [i/30*6.283 for i in range(-18,9)]];P=P if tail else []
    turn([(r0+.6,0),(r0+.6,.1)],'cream',x,y,z+h-.05);bar((x,y,z+h-.02),(x,y,z+h+.1),r0,'dark')
    for k in range(1,int((r1-r0)/.32)):
        r=r0+.6+k*.3
        if r<r1:pipe([(x+r*math.cos(i/36*6.283),y+r*math.sin(i/36*6.283),z+h) for i in range(36)],.055,m,False,True)
def ribbon(pts,h,t,m,z=0):
    q=[];n=len(pts)
    for i,(a,b) in enumerate(pts):
        p0,p1=pts[max(0,i-1)],pts[min(n-1,i+1)];dx,dy=p1[0]-p0[0],p1[1]-p0[1];L=math.hypot(dx,dy) or 1;q.append((a-dy/L*t,b+dx/L*t))
    V=[(C(a),C(b),C(z)) for a,b in pts]+[(C(a),C(b),C(z+h)) for a,b in pts]+[(C(a),C(b),C(z)) for a,b in q]+[(C(a),C(b),C(z+h)) for a,b in q];F=[]
    for i in range(n-1):F+=[(i,i+1,n+i+1,n+i),(2*n+i,3*n+i,3*n+i+1,2*n+i+1),(i,2*n+i,2*n+i+1,i+1),(n+i,n+i+1,3*n+i+1,3*n+i)]
    F+=[(0,n,3*n,2*n),(n-1,3*n-1,4*n-1,2*n-1)];o=solid(V,F,M(m),flat_=True);[setattr(p,'use_smooth',True) for p in o.data.polygons];o.modifiers.new('n','WEIGHTED_NORMAL').keep_sharp=True;return o
@product('edge-banding',yaw=24,pitch=28)
def _():
    def roll(x,y,z,R,m,a0=-90,tail=16,h=2.3):
        """a real spiral of tape round a card core"""
        k=R/.34;P=[]
        for i in range(int(k*0)+1):pass
        n=int((R-3.6)/.3);P=[((3.6+.3*i/40)*math.cos(math.radians(a0)+i/40*6.283),(3.6+.3*i/40)*math.sin(math.radians(a0)+i/40*6.283)) for i in range(n*40+1)];e=P[-1];an=math.radians(a0)+math.pi/2
        if tail:P+=[(e[0]+math.cos(an+.0009*j*j)*j*tail/16*1.0,e[1]+math.sin(an+.0009*j*j)*j*tail/16) for j in range(1,17)]
        ribbon([(x+a,y+b) for a,b in P],h,.16,m,z);turn([(3.45,0),(3.45,h)],'mdf',x,y,z,.12)
    roll(0,0,0,9,'oak|x',-90,17);roll(-3,16,0,8,'white',-90,0,2.3);roll(-3,16,2.35,7.4,'sage',-60,0,2.3);roll(17,17,0,8.4,'walnut|x',-90,14)
    with put(14,-8,0,rz=8):box(0,0,0,30,16,1.8,'mdf',.02);box(0,0,1.8,30,16,.06,'oak|x',0);box(0,-.12,0,30.1,.12,1.86,'oak|x',.01)
@product('decorative-mouldings',yaw=26,pitch=24,fill=.88)
def _():
    crown=[(0,0),(0,1),(1.2,1.6)]+[(1.2+5*(1-math.cos(a)),1.6+5*math.sin(a)) for a in [i/12*1.5708 for i in range(13)]]+[(7.4,7),(7.4,9),(8.4,9),(8.4,0)]
    ogee=[(0,0),(6.4,0)]+[(6-i*.42,1.4+1.1*math.sin((i/10-.5)*math.pi)) for i in range(11)]+[(1.2,3.2),(0,3.2)]
    half=[(0,0),(5,0)]+[(2.5+2.5*math.cos(a),2.2*math.sin(a)) for a in [i/14*math.pi for i in range(1,14)]]
    dado=[(0,0),(8,0),(8,1),(7,1.2),(6.6,2.2),(5.4,3),(4,3.2),(2.6,3),(1.4,2.2),(1,1.2),(0,1)]
    reed=[(0,0),(6.6,0)]+[(6.6-(k*2.2+1.1-1.1*math.cos(a)),1+1.1*math.sin(a)) for k in range(3) for a in [i/8*math.pi for i in range(9)]]
    for i,(p,m,L,x) in enumerate(((crown,'sand',44,0),(dado,'oak',42,11),(reed,'sage',38,21.5),(ogee,'walnut',34,30.5),(half,'forest',30,39))):
        with put(x,i*-1.5,0,rz=0):prism(p,L,m+'|y' if m in WOODS else m,axis='y',bev=.03)
    with put(-4,-9,0,rz=10):beads(26)
    turn([(6.5,0),(6.8,.6),(6,1.4),(5.6,1.2),(5,1.6),(4.4,1.2),(3,1.4),(2.4,2.3),(1.2,2.9),(.3,3)],'white',32,-15,0,v=80)
def beads(n):
    box(0,0,0,n*1.05,1.6,.7,'oak|x',.05)
    for i in range(n):ball(.55+i*1.05,.8,.45,.5,'oak')

if __name__=='__main__':
    out,size,spp=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);ids=sys.argv[4:];os.makedirs(out,exist_ok=True)
    for n in ids or list(PROD):
        p='%s/%s.webp'%(out,n)
        if not ids and os.path.exists(p):continue
        t=time.time()
        try:render(n,p,size,spp);print('OK',n,round(time.time()-t),'s',os.path.getsize(p)//1024,'KB',flush=True)
        except Exception as e:
            import traceback;traceback.print_exc();print('FAIL',n,e,flush=True)
