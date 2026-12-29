# The man who stands beside a piece in the designer, 175 cm: python man.py <makehuman data folder> <mpfb folder> <out folder> <samples> <yaw degrees...> (the shop uses -80 to 80, every 10). man-pics.py cuts the web pictures
# Body, skin, clothes and hair are MakeHuman assets (www.makehumancommunity.org): released CC0, and MakeHuman puts no limit on renderings. He is nobody's likeness.
import bpy,sys,json,gzip,math,numpy as np
from mathutils import Vector
D,M,OUT=sys.argv[1]+'/',sys.argv[2]+'/',sys.argv[3]+'/';SPP=int(sys.argv[4]);YAW=[float(a) for a in sys.argv[5:]];HEIGHT=1.75
npz=lambda p:np.load(p,allow_pickle=True)
b=npz(D+'3dobjs/base.npz');V=b['coord'].astype(float);names=[]
fg=b''.join(b['fgstr']).decode();ix=list(b['fgidx'])+[len(fg)];names=[fg[ix[i]:ix[i+1]] for i in range(len(ix)-1)]
def tgt(p,w):
    for l in gzip.open(M+'data/targets/'+p+'.target.gz','rt'):
        q=l.split()
        if len(q)==4 and q[0][0]!='#':V[int(q[0])]+=w*np.array([float(x) for x in q[1:]])
for r,w in(('caucasian',.62),('african',.14),('asian',.24)):
    tgt(f'macrodetails/{r}-male-young',w*.8);tgt(f'macrodetails/{r}-male-old',w*.2)
for a,w in(('young',.8),('old',.2)):tgt(f'macrodetails/universal-male-{a}-averagemuscle-averageweight',w)
tgt('macrodetails/proportions/male-young-averagemuscle-averageweight-idealproportions',.6)
# ── pose: arms down, a little bend, the head turned to the viewer ──
rig=json.load(open(M+'data/rigs/standard/rig.default.json'));rig=rig.get('bones',rig);W=json.load(open(M+'data/rigs/standard/weights.default.json'))['weights']
gi={n:i for i,n in enumerate(names)}
def joint(n):f=b['fvert'][b['group']==gi[n]];return V[np.unique(f)].mean(0)
def rot(ax,deg):
    a=math.radians(deg);c,s=math.cos(a),math.sin(a);x,y,z=ax;return np.array([[c+x*x*(1-c),x*y*(1-c)-z*s,x*z*(1-c)+y*s],[y*x*(1-c)+z*s,c+y*y*(1-c),y*z*(1-c)-x*s],[z*x*(1-c)-y*s,z*y*(1-c)+x*s,c+z*z*(1-c)]])
Z,XX,YY=(0,0,1),(1,0,0),(0,1,0)
P={'clavicle.L':rot(Z,-9),'clavicle.R':rot(Z,9),'shoulder01.L':rot(Z,-9),'shoulder01.R':rot(Z,9),'upperarm01.L':rot(XX,9)@rot(Z,-11),'upperarm01.R':rot(XX,12)@rot(Z,12),'upperarm02.L':rot(Z,-6),'upperarm02.R':rot(Z,6),'lowerarm01.L':rot(XX,12)@rot(Z,-3),'lowerarm01.R':rot(XX,4)@rot(Z,2),'wrist.L':rot(XX,6),'wrist.R':rot(XX,4),'neck02':rot(YY,4),'head':rot(YY,7)@rot(XX,2),'upperleg01.L':rot(Z,-3.5),'upperleg01.R':rot(Z,4)@rot(XX,-3),'lowerleg01.R':rot(XX,5),'spine03':rot(Z,-.8)}
for s,k in(('L',1),('R',-1)):
    P[f'finger1-1.{s}']=rot(XX,14);P[f'lowerarm02.{s}']=rot(YY,k*22)
    for f in range(2,6):P[f'finger{f}-1.{s}']=rot(XX,-(f-3.2)*7)@rot(Z,-k*16);P[f'finger{f}-2.{s}']=rot(Z,-k*24)
head={n:joint(v['head']['cube_name']) if v['head'].get('cube_name') else V[v['head']['vertex_indices']].mean(0) if 'vertex_indices' in v['head'] else V[v['head']['vertex_index']] for n,v in rig.items()}
G={}
def world(n):
    if n in G:return G[n]
    T=np.eye(4);R=P.get(n)
    if R is not None:T[:3,:3]=R;T[:3,3]=head[n]-R@head[n]
    p=rig[n].get('parent');G[n]=(world(p) if p else np.eye(4))@T;return G[n]
def sk(v0):                                                                   # linear blend skinning
    acc=np.zeros((len(v0),4,4));tot=np.zeros(len(v0))
    for n,l in W.items():
        if n not in rig or not l:continue
        a=np.array(l);i=a[:,0].astype(int);np.add.at(acc,i,a[:,1][:,None,None]*world(n));np.add.at(tot,i,a[:,1])
    e=tot<1e-6;acc[e]=np.eye(4);tot[e]=1;acc/=tot[:,None,None];return acc
SKIN=sk(V);REST=V.copy();V=np.einsum('nij,nj->ni',SKIN,np.c_[V,np.ones(len(V))])[:,:3]
body=b['group']==gi['body'];gone=np.zeros(len(V),bool)
def proxy(p):
    """an mhclo: every vertex hangs on three of the body"""
    name=p.split('/')[-1];txt=open(f'{D}{p}/{name}.mhclo',errors='ignore').read().split('\n');sc=[1,1,1];rows=[];mode=0
    for l in txt:
        q=l.split()
        if not q or q[0][0]=='#':continue
        if q[0] in('x_scale','y_scale','z_scale'):k='xyz'.index(q[0][0]);sc[k]=abs(REST[int(q[1])][k]-REST[int(q[2])][k])/float(q[3]);continue
        if q[0]=='verts':mode=1;continue
        if q[0]=='delete_verts':mode=2;continue
        if mode==1:
            if len(q)==1:rows.append((int(q[0]),0,1,1,0,0,0,0,0))
            elif len(q)>=9:rows.append(tuple(int(x) for x in q[:3])+tuple(float(x) for x in q[3:9]))
        if mode==2:
            j=0
            while j<len(q):
                if j+2<len(q) and q[j+1]=='-':gone[int(q[j]):int(q[j+2])+1]=True;j+=3
                else:
                    if q[j].isdigit():gone[int(q[j])]=True
                    j+=1
    a=np.array(rows);i=a[:,:3].astype(int);w=a[:,3:6];r=(REST[i]*w[:,:,None]).sum(1)+a[:,6:9]*np.array(sc);T=(SKIN[i]*w[:,:,None,None]).sum(1);T/=T[:,3:4,3:4];return np.einsum('nij,nj->ni',T,np.c_[r,np.ones(len(r))])[:,:3],npz(f'{D}{p}/{name}.npz')
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;root=bpy.data.objects.new('man',None);S.collection.objects.link(root)
def mesh(n,v,z,m,keep=None,sub=1):
    f=z['fvert'];uv=z['fuvs'];t=z['texco'];sel=np.arange(len(f)) if keep is None else np.where(keep)[0];me=bpy.data.meshes.new(n);fs=[];us=[]
    for i in sel:
        q=list(f[i]);u=list(uv[i])
        if q[3]==q[0]:q=q[:3];u=u[:3]
        fs.append([int(x) for x in q]);us+=[tuple(t[k]) for k in u]
    me.from_pydata([(x/10,-zz/10,y/10) for x,y,zz in v],[],fs);l=me.uv_layers.new();l.data.foreach_set('uv',np.array(us,'f').ravel());me.materials.append(m)
    for p in me.polygons:p.use_smooth=True
    o=bpy.data.objects.new(n,me);S.collection.objects.link(o);o.parent=root
    if sub:q=o.modifiers.new('s','SUBSURF');q.levels=0;q.render_levels=sub
    return o
def mat(img,rough=.6,alpha=False,sss=0,tint=None,normal=None,sheen=0,noise=0):
    m=bpy.data.materials.new('m');m.use_nodes=True;N,L=m.node_tree.nodes,m.node_tree.links;p=N['Principled BSDF'];t=N.new('ShaderNodeTexImage');t.image=bpy.data.images.load(img);c=t.outputs[0]
    if tint:
        x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;L.new(c,x.inputs[6]);x.inputs[7].default_value=(*tint,1);c=x.outputs[2]
    L.new(c,p.inputs['Base Color']);p.inputs['Roughness'].default_value=rough;p.inputs['Sheen Weight'].default_value=sheen
    if alpha:L.new(t.outputs[1],p.inputs['Alpha'])
    if sss:p.inputs['Subsurface Weight'].default_value=sss;p.inputs['Subsurface Radius'].default_value=(1,.35,.2);p.inputs['Subsurface Scale'].default_value=.006
    if normal:
        q=N.new('ShaderNodeTexImage');q.image=bpy.data.images.load(normal);q.image.colorspace_settings.name='Non-Color';k=N.new('ShaderNodeNormalMap');k.inputs[0].default_value=1.3;L.new(q.outputs[0],k.inputs[1]);L.new(k.outputs[0],p.inputs['Normal'])
    elif noise:
        tc=N.new('ShaderNodeTexCoord');q=N.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=noise;q.inputs['Detail'].default_value=4;L.new(tc.outputs['Object'],q.inputs['Vector']);k=N.new('ShaderNodeBump');k.inputs['Strength'].default_value=.12;k.inputs['Distance'].default_value=.002;L.new(q.outputs[0],k.inputs['Height']);L.new(k.outputs[0],p.inputs['Normal'])
    return m
C=D+'clothes/';suit='male_casualsuit01';v,z=proxy('clothes/'+suit);sub=C+suit+'/'+suit
mesh('suit',v,z,mat(sub+'_diffuse.png',.82,normal=sub+'_normal.png',sheen=.25,tint=(1.25,1.2,1.12)))
v,z=proxy('clothes/shoes01');low=v[z['fvert']][:,:,1].max(1)<v[:,1].min()+1.25;mesh('shoes',v,z,mat(C+'shoes01/shoes01_diffuse.png',.42,normal=C+'shoes01/shoes01_normal.png'),low)    # the sock ends under the trouser leg
keep=body&~gone[b['fvert']].any(1);mesh('skin',V,b,mat(D+'skins/textures/middleage_lightskinned_male_diffuse.png',.47,sss=.12,tint=(.80,.70,.62),noise=900),keep,2)
v,z=proxy('hair/short04');mesh('hair',v,z,mat(D+'hair/short04/short04_diffuse.png',.62,True,tint=(.8,.72,.68)),sub=0)
v,z=proxy('eyebrows/eyebrow001');mesh('brow',v,z,mat(D+'eyebrows/eyebrow001/eyebrow001.png',.6,True,tint=(.35,.3,.3)),sub=0)
v,z=proxy('eyelashes/eyelashes01');mesh('lash',v,z,mat(D+'eyelashes/eyelashes01/eyelashes01.png',.6,True),sub=0)
v,z=proxy('eyes/low-poly');mesh('eyes',v,z,mat(D+'eyes/materials/brown_eye.png',.08,True))
bpy.context.view_layer.update();lo=min((o.matrix_world@Vector(c)).z for o in S.objects if o.type=='MESH' for c in o.bound_box);hi=max((o.matrix_world@x.co).z for o in S.objects if o.name.startswith('hair') for x in o.data.vertices);k=HEIGHT/(hi-lo);print('scale',k)
root.scale=(k,)*3;root.location=(0,0,-lo*k)
def area(loc,to,sx,sy,e,col):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(o)
area((-2.4,-1.8,1.9),(0,0,1.05),1.9,2.2,120,(1,.98,.95));area((1.4,-4.2,2.4),(0,0,1),3,2.4,92,(1,.96,.9));area((2.4,1.2,1.7),(0,0,1.2),.8,1.8,38,(1,.82,.6))
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.93,.88,.8,1);w.node_tree.nodes['Background'].inputs[1].default_value=.38
bpy.ops.mesh.primitive_plane_add(size=6);fl=bpy.context.object;fm=bpy.data.materials.new('f');fm.use_nodes=True;fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.45,.33,.22,1);fl.data.materials.append(fm);fl.visible_camera=False    # warm light from the floor, not in the picture
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;FH=1.86;cam.type='PERSP';cam.sensor_fit='VERTICAL';cam.sensor_height=24;dist=6.5;cam.lens=24/2/(FH/2/dist);co.location=(0,-dist,.915);co.rotation_euler=(math.pi/2,0,0)
S.render.engine='CYCLES';c=S.cycles;c.device='CPU';c.samples=SPP;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.max_bounces=6;c.transparent_max_bounces=24;S.render.film_transparent=True;S.view_settings.view_transform='Standard';S.render.resolution_y=1120;S.render.resolution_x=518;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA'
for y in YAW:root.rotation_euler=(0,0,math.radians(y));S.render.filepath=f'{OUT}man{int(y)}.png';bpy.ops.render.render(write_still=True)
