# One Bloom shop picture: python scene.py job.json size samples out.exr [fog]
# Bevel, area light, bump map, roughness map, scatter (subsurface), emission, volumetrics (the `fog` pass) and depth of field are here; bloom and colour grade are in grade.py.
# Metres. x right, y away from the viewer (the wall is y=0), z up. The lamp, plant and things are for the room only; no light is built into a piece, because the shop does not sell one.
import bpy,sys,json,math,random
from mathutils import Vector
J=json.load(open(sys.argv[1]));SIZE=int(sys.argv[2]);SPP=int(sys.argv[3]);OUT=sys.argv[4];FOG=len(sys.argv)>5
d=J['design'];W,H,D=d['w']/100,d['h']/100,d['d']/100;K=d['k'];TALL=H>1.4;WR=K=='wardrobe'
random.seed(sum(map(ord,J['id'][:2]))*7)
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
def lin(h,k=1):
    c=[int(h[i:i+2],16)/255 for i in(1,3,5)];return tuple((v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4)*k for v in c)+(1,)
def new(name):
    m=bpy.data.materials.new(name);m.use_nodes=True;T=m.node_tree;return m,T.nodes,T.links,T.nodes['Principled BSDF']
def mat(name,col,rough=(.35,.5),bump=.05,bscale=60,metal=0,coat=0,sss=0,sheen=0,weave=0,emit=0):
    m,N,L,b=new(name);b.inputs['Base Color'].default_value=lin(col);b.inputs['Metallic'].default_value=metal;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.18;b.inputs['Sheen Weight'].default_value=sheen
    if sss: b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(1,.7,.5);b.inputs['Subsurface Scale'].default_value=.02
    if emit: b.inputs['Emission Color'].default_value=lin(col);b.inputs['Emission Strength'].default_value=emit
    tc=N.new('ShaderNodeTexCoord');n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=3.2;n.inputs['Detail'].default_value=9;L.new(tc.outputs['Object'],n.inputs['Vector'])
    r=N.new('ShaderNodeMapRange');r.inputs['From Min'].default_value=.33;r.inputs['From Max'].default_value=.67;r.inputs['To Min'].default_value=rough[0];r.inputs['To Max'].default_value=rough[1];L.new(n.outputs[0],r.inputs['Value']);L.new(r.outputs[0],b.inputs['Roughness'])
    if weave:
        a=[];
        for ax in('X','Z'):
            w=N.new('ShaderNodeTexWave');w.inputs['Scale'].default_value=weave;w.bands_direction=ax;w.inputs['Distortion'].default_value=.6;L.new(tc.outputs['Object'],w.inputs['Vector']);a.append(w.outputs[1])
        q=N.new('ShaderNodeMath');q.operation='MAXIMUM';L.new(a[0],q.inputs[0]);L.new(a[1],q.inputs[1]);h=q.outputs[0]
    else:
        q=N.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=bscale;q.inputs['Detail'].default_value=4;L.new(tc.outputs['Object'],q.inputs['Vector']);h=q.outputs[0]
    bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.004;L.new(h,bp.inputs['Height']);L.new(bp.outputs[0],b.inputs['Normal']);return m
def wood(name,hexc,axis,rough=(.36,.58),spread=.24,plank=False):
    """grain along `axis` (0 x, 2 z), another cut on every board"""
    m,N,L,b=new(name);tc=N.new('ShaderNodeTexCoord');oi=N.new('ShaderNodeObjectInfo');sh=N.new('ShaderNodeVectorMath');sh.operation='ADD';mu=N.new('ShaderNodeVectorMath');mu.operation='SCALE';mu.inputs[0].default_value=(7.3,3.1,9.7);L.new(oi.outputs['Random'],mu.inputs['Scale']);L.new(tc.outputs['Object'],sh.inputs[0]);L.new(mu.outputs[0],sh.inputs[1])
    mp=N.new('ShaderNodeMapping');s=[11,11,11];s[axis]=.62;mp.inputs['Scale'].default_value=s;L.new(sh.outputs[0],mp.inputs['Vector'])
    g=N.new('ShaderNodeTexNoise');g.inputs['Scale'].default_value=1.5;g.inputs['Detail'].default_value=4;g.inputs['Distortion'].default_value=1.1;L.new(mp.outputs[0],g.inputs['Vector'])
    mp2=N.new('ShaderNodeMapping');s=[190,190,190];s[axis]=2.4;mp2.inputs['Scale'].default_value=s;L.new(sh.outputs[0],mp2.inputs['Vector']);f=N.new('ShaderNodeTexNoise');f.inputs['Scale'].default_value=1;f.inputs['Detail'].default_value=3;L.new(mp2.outputs[0],f.inputs['Vector'])
    wv=N.new('ShaderNodeMath');wv.operation='MULTIPLY';wv.inputs[1].default_value=5 if hexc!='#c3a583' else 7;L.new(g.outputs[0],wv.inputs[0]);pp=N.new('ShaderNodeMath');pp.operation='PINGPONG';pp.inputs[1].default_value=1;L.new(wv.outputs[0],pp.inputs[0])   # rings
    mx=N.new('ShaderNodeMath');mx.operation='MULTIPLY_ADD';mx.inputs[1].default_value=.55;L.new(pp.outputs[0],mx.inputs[0]);ff=N.new('ShaderNodeMath');ff.operation='MULTIPLY';ff.inputs[1].default_value=.5;L.new(f.outputs[0],ff.inputs[0]);L.new(ff.outputs[0],mx.inputs[2])
    cr=N.new('ShaderNodeValToRGB');e=cr.color_ramp.elements;e[0].position=.12;e[1].position=.78;c=lin(hexc);e[0].color=tuple(v*(1-spread) for v in c[:3])+(1,);e[1].color=tuple(min(1,v*(1+spread*.62)) for v in c[:3])+(1,);L.new(mx.outputs[0],cr.inputs[0]);col=cr.outputs[0]
    hs=N.new('ShaderNodeHueSaturation');vr=N.new('ShaderNodeMapRange');vr.inputs['To Min'].default_value=.9;vr.inputs['To Max'].default_value=1.08;L.new(oi.outputs['Random'],vr.inputs['Value']);L.new(vr.outputs[0],hs.inputs['Value']);L.new(col,hs.inputs['Color']);L.new(hs.outputs[0],b.inputs['Base Color'])
    r=N.new('ShaderNodeMapRange');r.inputs['To Min'].default_value=rough[1];r.inputs['To Max'].default_value=rough[0];L.new(mx.outputs[0],r.inputs['Value']);L.new(r.outputs[0],b.inputs['Roughness'])
    bp=N.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.22;bp.inputs['Distance'].default_value=.0016;L.new(f.outputs[0],bp.inputs['Height']);L.new(bp.outputs[0],b.inputs['Normal']);b.inputs['Coat Weight'].default_value=.12;b.inputs['Coat Roughness'].default_value=.35;return m
F=J['finish'];hx=F['hex']
def calm(h,k=.90,g=.10):                                                       # light that bounces between boards adds colour and brightness: take it out first, so the picture matches the swatch
    c=[int(h[i:i+2],16) for i in(1,3,5)];m=sum(c)/3;return '#'+''.join('%02x'%max(0,min(255,round((v+(m-v)*g)*k))) for v in c)
hx=calm(hx,*((.95,.08) if F['wood'] else (.93,.16)))
if F['wood']:vert,horz=wood('v',hx,2),wood('h',hx,0)
elif F['paint']:vert=horz=mat('paint',hx,rough=(.34,.46),bump=.10,bscale=420,coat=.10)          # a sprayed satin front: fine orange peel
else:vert=horz=mat('mel',hx,rough=(.42,.55),bump=.12,bscale=700)
black=mat('black','#1d1c1b',rough=(.28,.42),bump=.04,bscale=300,metal=.75);brass=mat('brass','#b4935c',rough=(.2,.36),bump=.03,bscale=300,metal=1);steel=mat('steel','#c4c6c7',rough=(.2,.32),bump=.02,metal=1)
def smooth(o,bev,seg=3):
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=seg;b.limit_method='ANGLE'
    for p in o.data.polygons:p.use_smooth=True
    n=o.modifiers.new('n','WEIGHTED_NORMAL');n.keep_sharp=True;return o
def cube(x0,y0,z0,x1,y1,z1,m,bev=.0016,parent=None):
    """corners in metres; y0 is the front"""
    bpy.ops.mesh.primitive_cube_add(size=1,location=((x0+x1)/2,(y0+y1)/2,(z0+z1)/2));o=bpy.context.object;o.scale=(abs(x1-x0),abs(y1-y0),abs(z1-z0));bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(m);smooth(o,min(bev,min(abs(x1-x0),abs(y1-y0),abs(z1-z0))*.3))
    if parent:
        l=o.location.copy();o.parent=parent;o.location=l-parent.location
    return o
def rod(a,b,r,m,parent=None,v=32):
    a,b=Vector(a),Vector(b);q=b-a;bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=q.length,vertices=v,location=(a+b)/2);o=bpy.context.object;o.rotation_euler=q.to_track_quat('Z','Y').to_euler();o.data.materials.append(m);smooth(o,r*.25,2)
    if parent:
        l=o.location.copy();o.parent=parent;o.location=l-parent.location
    return o
def lathe(pts,m,at,v=64,thick=0):
    me=bpy.data.meshes.new('l');vs=[];fs=[]
    for r,z in pts:
        for i in range(v):t=2*math.pi*i/v;vs.append((r*math.cos(t),r*math.sin(t),z))
    for j in range(len(pts)-1):
        for i in range(v):k=(i+1)%v;fs.append((j*v+i,j*v+k,(j+1)*v+k,(j+1)*v+i))
    fs.append(tuple(range(v-1,-1,-1)))
    if not thick:fs.append(tuple((len(pts)-1)*v+i for i in range(v)))
    me.from_pydata(vs,[],fs);o=bpy.data.objects.new('l',me);S.collection.objects.link(o);o.location=at;me.materials.append(m)
    for p in me.polygons:p.use_smooth=len(p.vertices)<5
    if thick:q=o.modifiers.new('s','SOLIDIFY');q.thickness=thick;q.offset=1
    return o

# ── the piece ──
GAP=.016;OPEN={'w1':[0],'w2':[0],'w3':[1]}.get(J['id'][:2],[]);X=lambda x:x/100-W/2
hinge={}
def leaf(x,w,left,cell,z):
    k=(round(x,1),cell)
    if k not in hinge:
        e=bpy.data.objects.new('h',None);S.collection.objects.link(e);e.location=(X(x if left else x+w),-GAP-z/100,0);hinge[k]=(e,left,cell)
    return hinge[k][0]
for b in J['boards']:
    r=b['role'];x0,x1=X(b['x']),X(b['x']+b['w']);y1,y0=-GAP-b['z']/100,-GAP-(b['z']+b['d'])/100;z0,z1=b['y']/100,(b['y']+b['h'])/100
    m=vert if (z1-z0)>(x1-x0) else horz
    if r=='body':
        inner=b['x']>.1 and b['x']+b['w']<d['w']-.1 or (b['h']<2 and .5<b['y']<d['h']-2.5)
        flat_=b['h']<2 and b['w']>=d['w']-.1;side=b['w']<2 and not inner                       # boards that cross never share a face
        mid=flat_ and b['y']>.1 and b['y']<d['h']-2.5 and b['y']!=10
        if flat_:x0+=.0175 if mid else .0012;x1-=.0175 if mid else .0012;z1-=.0004 if b['y']<d['h']-2.5 else 0
        if side:z1-=.0005;z0+=.0002
        if inner and not flat_:z1=min(z1,H-.0015);z0=max(z0,.002)
        cube(x0,y0+(.003 if inner else .0008 if flat_ else 0),z0,x1,y1-(.0003 if flat_ or inner else 0),z1,m,.0012)
    elif r=='back':cube(x0,y0,z0,x1,y1,z1,vert,0)
    elif r=='door':
        o=cube(x0,y0,z0,x1,y1,z1,vert,.0022,leaf(b['x'],b['w'],b['hinge']=='l',b['cell'],b['z']))
    elif r=='drawer':
        off=.0 if not b.get('inner') else 0;cube(x0,y0-off,z0,x1,y1-off,z1,vert if F['wood'] and not b.get('inner') else m,.0022)
    elif r=='handle':
        par=leaf(b['of'][0],b['of'][1],b['hinge']=='l',b['cell'],b['z']-1.8) if b.get('hinge') else None;up=(z1-z0)>(x1-x0);cx,cz=(x0+x1)/2,(z0+z1)/2;yb=y0-.004
        a,c=((cx,yb,z0),(cx,yb,z1)) if up else ((x0,yb,cz),(x1,yb,cz));rod(a,c,.0055,black,par)
        for t in(.12,.88):p=[a[i]+(c[i]-a[i])*t for i in range(3)];rod(p,(p[0],y1+.001,p[2]),.0042,black,par)
    elif r=='rail':rod((x0,(y0+y1)/2,(z0+z1)/2),(x1,(y0+y1)/2,(z0+z1)/2),.0125,steel)
    elif r=='leg':cube(x0+.006,y0+.006,z0,x1-.006,y1-.006,z1,black,.004)
for (e,left,cell) in hinge.values():
    if cell in OPEN:e.rotation_euler=(0,0,math.radians(-104 if left else 104))
    else:e.rotation_euler=(0,0,0)

# ── things that make it a home ──
LINEN=['#d9d3c6','#8f9a93','#b88a70','#5a665f','#cdb991','#6f7b86','#efe9dd'];cloth=[mat('c%d'%i,c,rough=(.75,.95),bump=.35,weave=260,sheen=.5,sss=.06) for i,c in enumerate(LINEN)]
cover=[mat('b%d'%i,c,rough=(.5,.75),bump=.25,bscale=500) for i,c in enumerate(['#c9bfa9','#7f3b3a','#384a46','#d8d2c4','#9a7b52','#54606c','#b7694c','#e9e4d8'])];page=mat('page','#efe8d6',rough=(.8,.95),bump=.6,bscale=900,sss=.2)
clay=[mat('k%d'%i,c,rough=(.55,.85),bump=.5,bscale=120,sss=.08) for i,c in enumerate(['#ddd2bf','#a9694c','#5f6b62','#d2c3a8'])];glass,gn,gl,gb=new('glass');gb.inputs['Transmission Weight'].default_value=1;gb.inputs['Roughness'].default_value=.03;gb.inputs['IOR'].default_value=1.45
def book(x,y,z,t,h,dp,c,lean=0):
    e=bpy.data.objects.new('e',None);S.collection.objects.link(e);e.location=(x,y,z)
    for a in(0,t-.0022):cube(x+a,y-dp,z,x+a+.0022,y,z+h,c,.0008,e)
    cube(x,y-dp-.0015,z,x+t,y-dp+.0022,z+h,c,.0012,e);cube(x+.0022,y-dp+.003,z+.003,x+t-.0022,y-.004,z+h-.003,page,0,e);e.rotation_euler=(0,lean,0)
def books(x,y,z,room,hmax,n):
    q=x
    for i in range(n):
        t=random.uniform(.016,.036)
        if q+t>x+room:break
        h=min(hmax,random.uniform(.17,.25));book(q,y+random.uniform(-.01,.008),z,t,h,random.uniform(.13,.165),random.choice(cover));q+=t+.0007
    if hmax>.2 and q+.09<x+room:book(q+.004,y,z,.024,min(hmax-.03,.2),.15,random.choice(cover),.24)
def flat(x,y,z,n):
    for i in range(n):
        t=random.uniform(.018,.03);w=random.uniform(.2,.25);a=random.uniform(-.1,.1);e=bpy.data.objects.new('e',None);S.collection.objects.link(e);e.location=(x,y,z);c=random.choice(cover);cube(x-w/2,y-.16,z,x+w/2,y,z+t,page,0,e)
        for k in(0,t-.002):cube(x-w/2-.003,y-.163,z+k,x+w/2+.003,y+.002,z+k+.002,c,.0006,e)
        cube(x-w/2-.003,y-.163,z,x+w/2+.003,y-.161,z+t,c,.0006,e);e.rotation_euler=(0,0,a);z+=t+.0005
    return z
def vase(x,y,z,h,m=None,k=None):
    k=random.randrange(3) if k is None else k;P=[[(.35,0),(.52,.08),(.62,.32),(.5,.6),(.24,.8),(.2,.9),(.27,1)],[(.42,0),(.46,.03),(.42,.5),(.36,.93),(.38,1)],[(.3,0),(.55,.16),(.66,.42),(.58,.66),(.36,.86),(.34,1)]][k];r=[]
    for j in range(len(P)-1):
        for s in range(6):
            t=s/6;t2=t*t*(3-2*t);r.append(((P[j][0]+(P[j+1][0]-P[j][0])*t2)*h*.62,(P[j][1]+(P[j+1][1]-P[j][1])*t)*h))
    r.append((P[-1][0]*h*.62,h));lathe(r,m or random.choice(clay),(x,y,z),thick=.004)
def bowl(x,y,z,r):lathe([(r*.35,0),(r*.6,.012),(r*.88,.045),(r,.075)],random.choice(clay),(x,y,z),thick=.004)
leafm=mat('leaf','#5c6e4e',rough=(.4,.6),bump=.2,bscale=200,sss=.25);stem=mat('stem','#6b5541',rough=(.7,.9),bump=.3)
def branches(x,y,z,n,h,spread=.5,lf=.05):
    for i in range(n):
        a=random.uniform(0,2*math.pi);p=Vector((x,y,z));dr=Vector((math.cos(a)*spread*random.uniform(.3,1),math.sin(a)*spread*.45*random.uniform(.2,1),1)).normalized();q=p;L=h*random.uniform(.75,1.05);st=9
        for s in range(st):
            r=q+dr*(L/st);rod(q,r,.0022*(1-s/st*.6),stem,v=8)
            if s>1:
                for sd in(-1,1):
                    me=bpy.data.meshes.new('f');u=lf*random.uniform(.7,1.15);pts=[(0,0,0),(.24,.3,.03),(.2,.68,.05),(0,1,.02),(-.2,.68,.05),(-.24,.3,.03),(0,.5,-.02)];me.from_pydata([(a_*u,b_*u,c_*u) for a_,b_,c_ in pts],[],[(0,1,6),(1,2,6),(2,3,6),(3,4,6),(4,5,6),(5,0,6)]);o=bpy.data.objects.new('f',me);S.collection.objects.link(o);o.location=q.lerp(r,random.random());o.rotation_euler=(random.uniform(-.5,.7),random.uniform(-.6,.6),a+sd*random.uniform(.7,1.6));me.materials.append(leafm)
                    q2=o.modifiers.new('s','SUBSURF');q2.render_levels=2
                    for pp in me.polygons:pp.use_smooth=True
            q=r;dr=(dr+Vector((random.uniform(-.12,.12),random.uniform(-.08,.08),-.07))).normalized()
def folded(x,y,z,w,dp,n):
    for i in range(n):
        t=random.uniform(.026,.036);o=cube(x+random.uniform(-.006,.006),y-dp+random.uniform(-.008,.008),z,x+w,y,z+t,random.choice(cloth),.012);z+=t*.96
def garment(x,yc,top,ln,dp,m,t=.03):
    """a shirt or a dress on a hanger, seen from its side"""
    me=bpy.data.meshes.new('g');nu,nv=56,54;vs=[];fs=[];ph=random.uniform(0,6)
    for j in range(nv+1):
        v=j/nv;z=-v*ln;s=min(1,v*ln/.16);half=dp/2*(.16+.84*s**.7)*(1-.05*v);drop=.0
        for i in range(nu):
            a=2*math.pi*i/nu;c,sn=math.cos(a),math.sin(a);y=half*math.copysign(abs(c)**.7,c);th=t*(.35+.65*s)*(.75+.5*v);w=th*math.copysign(abs(sn)**.8,sn)+.010*min(1,v*2.2)*math.sin(y*46+ph+v*2.2)+.006*v*math.sin(y*90+ph*2)
            vs.append((w,y,z-.05*abs(y/half if half else 0)**2*(1-v)*.6))
    for j in range(nv):
        for i in range(nu):k=(i+1)%nu;fs.append((j*nu+i,(j+1)*nu+i,(j+1)*nu+k,j*nu+k))
    fs.append(tuple(range(nu)));me.from_pydata(vs,[],fs);o=bpy.data.objects.new('g',me);S.collection.objects.link(o);o.location=(x,yc,top-.075);o.rotation_euler=(0,0,random.uniform(-.06,.06));me.materials.append(m)
    for p in me.polygons:p.use_smooth=True
    q=o.modifiers.new('s','SUBSURF');q.levels=0;q.render_levels=1
    rod((x,yc,top-.08),(x,yc,top-.012),.0016,steel,v=10);bpy.ops.mesh.primitive_torus_add(major_radius=.0165,minor_radius=.0016,major_segments=28,minor_segments=8,location=(x,yc,top+.003),rotation=(math.pi/2,0,math.pi/2));bpy.context.object.data.materials.append(steel)
T=.018
if WR:
    top=(d['h']-J['topBox'])/100;bs=J['boards']
    for c in J['cells']:
        if d.get('n') and c['i'] not in OPEN:continue
        x0,x1=X(c['x'])+T/2,X(c['x']+c['w'])-T/2;v=c['v']
        if v!='s':
            base=.62+T if v=='m' else .34+T;x=x0+.075
            while x<x1-.09:
                ln=random.uniform(.72,1.02) if v=='m' else random.uniform(.92,1.32);ln=min(ln,top-.1-base-.03);garment(x,-GAP-D/2,top-.08+.0,ln,min(.44,D-.12),random.choice(cloth));x+=random.uniform(.052,.075)
            if v=='h':
                folded(x0+.06,-D*.3,T+.001,.3,.3,3) if c['w']>50 else None
        else:
            n=max(3,round(top*100/38))
            for k in range(n):
                z=(k*top/n)+T+.001 if k else T+.001;w=min(.32,(x1-x0)-.1);folded(x0+.04,-D*.22,z,w,.32,random.randint(3,5))
                if x1-x0>.66:folded(x0+.06+w,-D*.22,z,min(.3,x1-x0-w-.1),.32,random.randint(2,5))
        if J['topBox']:cube(x0+.06,-D*.82,top+T+.001,x0+.06+min(.46,x1-x0-.12),-D*.2,top+T+.22,cloth[0],.02)
else:
    for c in J['cells']:
        if c['v']!='o' or c['w']<20 or c['h']<18:continue
        first=c['x']<1;x0,x1=X(c['x'])+(T if first else T/2),X(c['x']+c['w'])-(T if c['x']+c['w']>d['w']-1 else T/2);z=c['y']/100+(T if c['r']==0 else T/2)+.0005;room=x1-x0;hh=c['h']/100-T-.02;y=-GAP-.02;yf=-D*.45;k=(c['i']*5+len(J['id'][:2])+c['r']*2)%7
        if K=='bedside':flat(x0+room*.38,-D*.25,z,3);continue
        if k in(0,3) :books(x0+.012,-GAP-D*.3+.05,z,room*.72,hh,9)
        elif k==1:vase(x0+room*.5,yf,z,min(hh*.8,.24))
        elif k==2:zz=flat(x0+room*.4,-D*.28,z,3);bowl(x0+room*.4,-D*.28-.08,zz,.05) if hh>.2 else None
        elif k==4:
            books(x0+.012,-GAP-D*.3+.05,z,room*.45,hh,5)
            if room>.4:vase(x1-.12,yf,z,min(hh*.62,.17))
        elif k==5:bowl(x0+room*.5,yf,z,min(.12,room*.3))
        else:cube(x0+.03,-D*.86,z,x0+.03+min(.34,room-.06),-GAP-.03,z+min(.2,hh*.75),cloth[4],.018)     # a woven box

# ── the room ──
wall=mat('wall','#dcd7cb',rough=(.8,.95),bump=.35,bscale=14);floor=wood('floor','#c3a583',1,rough=(.3,.5),spread=.16);skirt=mat('skirt','#efece4',rough=(.4,.55));rug=mat('rug','#d8d1c2',rough=(.9,1),bump=1,weave=70,sheen=.4)
cube(-9,0,-.02,9,.1,4.2,wall,0);cube(-9,-.013,0,9,0,.085,skirt,.004)
for i in range(-14,15):cube(i*.19,-9,-.02,i*.19+.1885,0,0,floor,.0011)
SX=1.65 if TALL or W>1.7 else 1.25
WX=-W/2-1.5                                                                   # the window wall, left
def pane(y0,z0,y1,z1):cube(WX-.12,y0,z0,WX,y1,z1,wall,0)
pane(-9,-.02,-3.3,4.2);pane(-.7,-.02,.1,4.2);pane(-3.3,-.02,-.7,.35);pane(-3.3,2.7,-.7,4.2)
for y in(-2.43,-1.57):cube(WX-.07,y-.022,.35,WX-.03,y+.022,2.7,skirt,.004)
for z in(1.13,1.92):cube(WX-.07,-3.3,z-.018,WX-.03,-.7,z+.018,skirt,.004)
lampm=mat('shade','#fff0d6',rough=(.8,.9),sss=.4,emit=.95);bulb=mat('bulb','#ffd9a0',emit=9)
def table_lamp(x,y,z):
    lathe([(.075,0),(.078,.012),(.02,.02),(.012,.05),(.012,.2)],brass,(x,y,z));lathe([(.03,.0)]+[(.105*math.sin(a),.105-.105*math.cos(a)) for a in[.35+i*(math.pi-.4)/20 for i in range(21)]],lampm,(x,y,z+.19));l=bpy.data.lights.new('p','POINT');l.energy=3 if K!='bedside' else 1.1;l.color=lin('#ffc987')[:3];l.shadow_soft_size=.1;o=bpy.data.objects.new('p',l);o.location=(x,y-.0,z+.3);S.collection.objects.link(o);l.use_shadow=False
def floor_lamp(x,y):
    lathe([(.14,0),(.14,.018),(.012,.026),(.009,.05)],brass,(x,y,0));rod((x,y,.04),(x,y,1.46),.008,brass);lathe([(.17,0),(.13,.24)],lampm,(x,y,1.42),thick=.002);l=bpy.data.lights.new('p','POINT');l.energy=9;l.color=lin('#ffc987')[:3];l.shadow_soft_size=.06;o=bpy.data.objects.new('p',l);o.location=(x,y,1.5);S.collection.objects.link(o)
def art(x,z,w,h):
    cube(x-w/2,-.03,z-h/2,x+w/2,-.004,z+h/2,black if F['id'] in('white','grey','sand') else brass,.002);cube(x-w/2+.012,-.032,z-h/2+.012,x+w/2-.012,-.028,z+h/2-.012,page,0)
    c=random.sample(clay,3);cx=x;bpy.ops.mesh.primitive_cylinder_add(radius=w*.22,depth=.002,vertices=80,location=(cx-w*.06,-.0335,z+h*.1),rotation=(math.pi/2,0,0));bpy.context.object.data.materials.append(c[0]);cube(cx-w*.26,-.0345,z-h*.3,cx+w*.24,-.033,z-h*.06,c[1],.0);cube(cx+w*.02,-.0355,z-h*.36,cx+w*.12,-.034,z+h*.24,c[2],0)
Hz=H+.0005
if K=='tv':
    tw=min(1.45,W*.66);th=tw*.565;scr=mat('scr','#0b0d10',rough=(.08,.14),bump=0,coat=1);cube(-tw/2,-D*.42,Hz+.06,tw/2,-D*.42+.03,Hz+.06+th,scr,.004);cube(-tw*.16,-D*.62,Hz,tw*.16,-D*.2,Hz+.01,black,.003);cube(-.03,-D*.42+.02,Hz,.03,-D*.42+.035,Hz+.12,black,.002);table_lamp(W/2-.17,-D*.5,Hz)
elif K in('sideboard','chest'):
    table_lamp(-W/2+.2,-D*.5,Hz);zz=flat(W*.06,-D*.36,Hz,2);bowl(W*.06,-D*.36-.08,zz,.07);vase(W/2-.24,-D*.5,Hz,.26,clay[0],0);branches(W/2-.24,-D*.5,Hz+.24,6,.5,.55);art(-W*.08,Hz+.62,.5,.66)
elif K=='bedside':
    table_lamp(-W*.14,-D*.45,Hz);lathe([(.03,0),(.033,.004),(.036,.1)],glass,(W*.27,-D*.62,Hz),thick=.0022);cube(W/2+.18,-2.1,.12,W/2+1.8,-.02,.34,cloth[6],.05);cube(W/2+.17,-2.12,.3,W/2+1.8,-.03,.5,cloth[0],.07);cube(W/2+.14,-.08,0,W/2+1.8,-.014,1.02,cloth[1],.04);cube(W/2+.3,-.62,.5,W/2+.95,-.12,.66,cloth[6],.075)
elif TALL and H<2.45 and not WR:vase(-W/2+.2,-D*.5,Hz,.2,clay[1],2)
if TALL:
    side=W/2+.42;floor_lamp(side,-.34) if not WR else None
    if WR or W<1.9:lathe([(.13,0),(.17,.05),(.19,.24),(.175,.34)],clay[0],(W/2+.5,-.42,0),thick=.008);lathe([(.17,.3)]*2,stem,(W/2+.5,-.42,0));branches(W/2+.5,-.42,.32,9,1.15,.55,.11)
if not WR:cube(-max(W*.62,.9),-D-1.9,0,max(W*.62,.9),-D-.5,.012,rug,.005)

# ── light ──
def area(loc,to,sx,sy,e,col):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=e;l.color=lin(col)[:3];o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(o);o.visible_glossy=True;return o
sc=max(1,(W/2+1.6)/2.6)
area((WX+.05,-2,1.55),(.4,-D*.5,.9),2.5,2.3,30*sc,'#fafaff')                                           # the sky in the window
area((W*.35+1.2,-4.4,2.9),(0,0,H*.42),3.6,2.4,74*sc,'#fffaf3')                                        # the room behind the viewer
area((-W*.2-.6,-4.6,1.4),(0,0,H*.4),2.2,2.6,26*sc,'#ffffff')
sun=bpy.data.lights.new('sun','SUN');sun.energy=1.55;sun.angle=.012;sun.color=lin('#ffecd2')[:3];so=bpy.data.objects.new('sun',sun);aim=Vector((W*.12,-.1,H*.36 if TALL else .55));src=Vector((WX,-2.35,2.15 if TALL else 1.85));so.rotation_euler=(aim-src).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(so)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;bg=w.node_tree.nodes['Background'];bg.inputs[0].default_value=lin('#f3efe6');bg.inputs[1].default_value=.2

# ── the viewer ──
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;cam.lens=52 if TALL else 60;cam.sensor_width=36
extra=(.2 if H<2.45 and not WR else .06) if TALL else (.92 if K in('sideboard','chest') else min(1.45,W*.66)*.565+.1 if K=='tv' else .42);yaw=math.radians(17 if WR else 21);tz=(H+extra)*.485;fit=max((W*math.cos(yaw)+D*math.sin(yaw)+(.5 if TALL else .24)+(.42 if OPEN==[0] else 0))*1.05,(H+extra)*1.2,.95);fov=2*math.atan(18/cam.lens);dist=fit/2/math.tan(fov/2)+D
ey=max(1.05 if not TALL else 1.32,tz*1.02);co.location=(math.sin(-yaw)*dist*-1*-1,-math.cos(yaw)*dist,ey+dist*.03);tgt=Vector((-.12 if OPEN==[0] else .06*W if TALL else 0,-D*.5,tz));co.rotation_euler=(tgt-co.location).to_track_quat('-Z','Y').to_euler()
cam.dof.use_dof=True;cam.dof.focus_distance=(Vector((-W*.1,-D,tz))-co.location).length;cam.dof.aperture_fstop=1.5 if TALL else 1.15;cam.dof.aperture_blades=9

# ── render ──
S.render.engine='CYCLES';C=S.cycles;C.device='CPU';C.samples=SPP;C.use_adaptive_sampling=True;C.adaptive_threshold=.03;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.max_bounces=7;C.diffuse_bounces=4;C.glossy_bounces=3;C.transmission_bounces=4;C.caustics_reflective=C.caustics_refractive=False;C.sample_clamp_indirect=6
S.render.resolution_x=S.render.resolution_y=SIZE;S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_mode='RGB';S.view_settings.view_transform='Standard';S.render.filepath=OUT;S.render.threads_mode='AUTO';S.render.use_persistent_data=False
if FOG:                                                                       # volumetrics alone: everything black, the sun shows in the air
    k,N,L,b=new('hole');b.inputs['Base Color'].default_value=(0,0,0,1);b.inputs['Specular IOR Level'].default_value=0;b.inputs['Roughness'].default_value=1
    for o in S.objects:
        if o.type=='MESH':o.data.materials.clear();o.data.materials.append(k)
        elif o.type=='LIGHT' and o!=so:o.hide_render=True
    bg.inputs[1].default_value=0;sun.energy=4
    bpy.ops.mesh.primitive_cube_add(size=1,location=(WX+3.0+.02,-2.6,2));o=bpy.context.object;o.scale=(6,5.2,4);v=bpy.data.materials.new('air');v.use_nodes=True;n=v.node_tree;n.nodes.remove(n.nodes['Principled BSDF']);s=n.nodes.new('ShaderNodeVolumeScatter');s.inputs['Density'].default_value=.05;s.inputs['Anisotropy'].default_value=.35;n.links.new(s.outputs[0],n.nodes['Material Output'].inputs['Volume']);o.data.materials.append(v);C.volume_bounces=0;C.volume_step_rate=2
bpy.ops.render.render(write_still=True)
