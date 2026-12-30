# The 3D models of the catalogue: python export.py OUTDIR [id ...]   writes OUTDIR/<id>.bin + <id>.json from the very shapes of soft.py and case.py; pack.mjs turns them into the .glb files of public/bloom/m.
# Every part keeps a name: cover, wood, paint, stone, metal, weave (with a number when a product has two), or a fixed one. Things that only stand on the piece (books, vases, clothes) are marked, so the visitor can hide them. Doors and drawers are built closed and keep their hinge or their way out, so the page can open them.
import sys,os,json,random,zlib,colorsys,traceback,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__));OUT=sys.argv[1];IDS=sys.argv[2:];os.makedirs(OUT,exist_ok=True);sys.argv=['x','none']
import bpy
from mathutils import Vector
SWAP={'case.py':[("with put(x,0,.6,rz=-op if l else op):","with LEAF('h',l,x,0,.6):"),
  ("if k in('o','g') or op and k!='w' or a['style']=='glass':shelves(o.get('n',0)","if k not in('w','-') or a['style']=='glass':shelves(o.get('n',0 if k in('o','g') or op else 4 if H>140 else 2 if H>70 else 1 if H>40 else 0)")]}
def load(f):
    t=open(HERE+'/'+f).read()
    for a,b in SWAP.get(f,[]):assert a in t,a;t=t.replace(a,b)
    g={'__name__':'m_'+f,'__file__':HERE+'/'+f};exec(compile(t,f,'exec'),g);return g
C=load('case.py');SF=load('soft.py')
LIN=lambda v:12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055
hexof=lambda c:'#'+''.join('%02x'%round(255*min(1,max(0,LIN(v)))) for v in list(c)[:3])
PROPS_S='vase book twig bowl cup plate'.split()
PROPS_C='books vase branches garment flat bowl f_books f_bookfull f_vase f_flat f_bowl f_mix f_fold f_towel f_hang f_hanglong plates cups f_plates f_cups f_wineglass bottle f_bottles jar f_jars basket f_basket f_boxes f_files shoe shoe_up f_shoes pot f_pots lamp plant twigs tv monitor laptop keyboard suitcase machine rabbit beaker flask bag desktop bell kid plate_up bottle_back'.split()
depth=[0];made=set()
def prop(f,g):
    def w(*a,**k):
        b=set(o.name for o in bpy.context.scene.objects);depth[0]+=1
        try:return f(*a,**k)
        finally:
            depth[0]-=1
            if not depth[0]:
                for o in bpy.context.scene.objects:
                    if o.name not in b:o['prop']=1
    return w
for n in PROPS_S:SF[n]=prop(SF[n],SF)
def wrap_case():
    for n in PROPS_C:
        if n in C and callable(C[n]) and not getattr(C[n],'_w',0):q=prop(C[n],C);q._w=1;C[n]=q
    if 'FILL' in C:
        for k,v in list(C['FILL'].items()):
            if callable(v) and not getattr(v,'_w',0):q=prop(v,C);q._w=1;C['FILL'][k]=q
class LEAF:
    def __init__(s,t,l,*a):s.t,s.l,s.p=t,l,C['put'](*a)
    def __enter__(s):return s.p.__enter__()
    def __exit__(s,*a):s.p.__exit__(*a);tag(bpy.data.objects[-1] if 0 else newest(),s.t,s.l)
C['LEAF']=LEAF
newest=lambda:[o for o in bpy.context.scene.objects if o.type=='EMPTY' and o.parent is None and 'leaf' not in o][-1]
def tag(e,t,l):e['leaf']=t;e['side']=-1 if l else 1
def shut(f,t):
    import inspect;sg=inspect.signature(f)
    def w(*a,**k):
        b=sg.bind(*a,**k);b.arguments['open']=0 if t=='h' else .001;d=set(o.name for o in bpy.context.scene.objects);r=f(*b.args,**b.kwargs);e=[o for o in bpy.context.scene.objects if o.name not in d and o.type=='EMPTY' and o.parent is None][-1];tag(e,t,b.arguments.get('hinge','l')=='l');return r
    return w
C['door']=shut(C['door'],'h');C['drawer']=shut(C['drawer'],'d')
METAL={'black':'#2b2926','brass':'#c4a26c','steel':'#c6c7c6','white':'#e9e5db','sand':'#c9bca4','bronze':'#6f5a41'}
def kind_soft(key):
    f,a,k=key;k=dict(k)
    if f=='fabric':return 'cover',a[0],{'t':k.get('kind',a[1] if len(a)>1 else 'plain')}
    if f=='hide':return 'cover',a[0],{'t':'leather'}
    if f=='wood':
        w=a[0] if a else k.get('kind','oak');ax=a[1] if len(a)>1 else k.get('axis',0);return 'wood',SF['WOODS'][w],{'ax':ax}
    if f=='paint':
        me=(a[3] if len(a)>3 else k.get('metal',0));return ('metal' if me else 'paint'),a[0],{}
    if f in('stone','terrazzo'):return 'stone',a[0] if a else k.get('h','#ece7dd'),{}
    if f=='wicker':return 'weave',a[0],{}
    if f=='glass':return 'glass','#ffffff',{}
    if f=='mirror':return 'mirror','#dfe3e2',{}
    if f=='foamm':return 'foam',a[0],{}
    return 'fixed','#999999',{}
def kind_case(k):
    a,_,ax=k.partition('|')
    if a in C['WOODS'] or a in('ply','plyd'):return 'wood',C['WOODS'].get(a,'#cda873' if a=='ply' else '#9b7146'),{'ax':'xyz'.index(ax or 'z')}
    if a=='plaster':return 'fixed','#ddd6c8',{'r':.95}
    if a in C['PAINT']:return 'paint',C['PAINT'][a],{}
    if a[0]=='#':return 'paint',a,{}
    if a in('black','brass','steel'):return 'metal',METAL[a],{}
    if a in('marble','quartz'):return 'stone','#e9e4da',{}
    if a=='blackstone':return 'stone','#2c2d2c',{}
    if a=='greenstone':return 'stone','#43564b',{}
    if a in('felt','feltsand'):return 'cover','#8f9a93' if a=='felt' else '#c9b99c',{'t':'plain'}
    if a in('cane','basket'):return 'weave','#d3b483' if a=='cane' else '#c19a66',{}
    if a=='leather':return 'fixed','#8a5a3a',{'r':.55}
    if a=='pane':return 'glass','#ffffff',{}
    if a=='mirror':return 'mirror','#dfe3e2',{}
    return 'fixed',{'mdf':'#b08d66','dark':'#23211f','rubber':'#2c2b2a','screen':'#0d1013','white-gloss':'#f3f1ec','china':'#efeae0','glow':'#fff0d6'}.get(a,'#999999'),{'r':{'screen':.1,'white-gloss':.2,'china':.2}.get(a,.8)}
def avg(m):
    """the colour of a material that has no name here (books, clothes, clay)"""
    try:
        b=m.node_tree.nodes['Principled BSDF'].inputs['Base Color']
        if not b.is_linked:return hexof(b.default_value)
        n=b.links[0].from_node
        for _ in range(4):
            if n.type=='VALTORGB':return hexof(np.mean([list(e.color)[:3] for e in n.color_ramp.elements],0))
            if n.type=='MIX' and n.data_type=='RGBA':return hexof(np.mean([list(n.inputs[6].default_value)[:3],list(n.inputs[7].default_value)[:3]],0))
            l=[i for i in n.inputs if i.is_linked and i.name in('Color','A','B','Color1')]
            if not l:break
            n=l[0].links[0].from_node
    except Exception:pass
    return '#a89f90'
def export(i):
    soft=i in SF['PRODUCTS'];s=zlib.crc32(i.encode())
    if soft:
        for o in list(bpy.data.objects):bpy.data.objects.remove(o,do_unlink=True)
        SF['MATS'].clear();SF['TEX'].clear();SF['S']=bpy.context.scene;random.seed(s);np.random.seed(s%2**31);SF['PRODUCTS'][i]()
        for k,m in SF['MATS'].items():pass
        name={m.name:kind_soft(k) for k,m in SF['MATS'].items()}
    else:
        C['fresh'](i);wrap_case();C['PROD'][i][0]();name={m.name:kind_case(k) for k,m in C['CACHE'].items()}
        if soft is False:SF['S']=bpy.context.scene
    bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();parts={}
    for o in bpy.context.scene.objects:
        if o.type not in('MESH','CURVE') or o.hide_render:continue
        e=o.evaluated_get(dg);me=e.to_mesh()
        if not me or not len(me.polygons):continue
        me.calc_loop_triangles();nl=len(me.loops);nt=len(me.loop_triangles);co=np.empty(len(me.vertices)*3,'f');me.vertices.foreach_get('co',co);co=co.reshape(-1,3);vi=np.empty(nl,'i');me.loops.foreach_get('vertex_index',vi);cn=np.empty(nl*3,'f');me.corner_normals.foreach_get('vector',cn);cn=cn.reshape(-1,3)
        tl=np.empty(nt*3,'i');me.loop_triangles.foreach_get('loops',tl);mi=np.empty(nt,'i');me.loop_triangles.foreach_get('material_index',mi);fn=np.empty(nt*3,'f');me.loop_triangles.foreach_get('normal',fn);fn=fn.reshape(-1,3)
        M=np.array(o.matrix_world);sc=np.linalg.norm(M[:3,:3],axis=0);P=co[vi]@M[:3,:3].T+M[:3,3];N=cn@np.linalg.inv(M[:3,:3]);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9);L=co[vi]*sc;rnd=np.random.RandomState(zlib.crc32(o.name.encode())%2**31).rand(2)
        flip=np.linalg.det(M[:3,:3])<0;pr=bool(o.get('prop'));lf=o
        while lf is not None and 'leaf' not in lf:lf=lf.parent
        lk=None
        if lf is not None:W=np.array(lf.matrix_world);lk=(lf['leaf'],int(lf['side']),tuple(W[:3,3].round(4).tolist()),tuple((-W[:3,1]/np.linalg.norm(W[:3,1])).round(3).tolist()))
        slots=[x.material for x in o.material_slots] or [None]
        for q in np.unique(mi):
            m=slots[min(q,len(slots)-1)];K=name.get(m.name) if m else None
            if pr or K is None:K=('thing' if (pr or not soft) else 'fixed',(K[1] if K else avg(m) if m else '#999999'),{'r':.8,**({'w':1} if K and K[0]=='wood' else {})}) if not(K and K[0] in('glass','mirror')) else ('glass' if K[0]=='glass' else 'thing','#ffffff',{})
            t=tl.reshape(-1,3)[mi==q];d=np.argmax(np.abs(fn[mi==q])+[1e-4,0,2e-4],1);ax=K[2].get('ax');l=t.reshape(-1);D=np.repeat(d,3);c=L[l]
            if K[0]=='wood':
                a=ax;oth=np.array([[ [x for x in range(3) if x!=a and x!=n] for n in range(3)]],dtype=object)[0];ac=np.array([o_[0] for o_ in oth])[D];al=np.where(D==a,[o_[-1] for o_ in oth][a],a)
                uv=np.stack([c[np.arange(len(l)),ac]/.6+rnd[0],c[np.arange(len(l)),al]/2.4+rnd[1]],1)
            else:u=np.array([1,0,0])[D];v=np.array([2,2,1])[D];uv=np.stack([c[np.arange(len(l)),u]+rnd[0],c[np.arange(len(l)),v]+rnd[1]],1)
            idx=np.arange(len(l)).reshape(-1,3);idx=idx[:,::-1] if flip else idx
            key=(K[0],K[1],K[2].get('t',''),K[2].get('r',0),pr,K[2].get('w',0));parts.setdefault(key,{}).setdefault(lk,[]).append((P[l],N[l],uv,idx))
        e.to_mesh_clear()
    area=lambda L:sum(float(np.linalg.norm(np.cross(p[ix[:,1]]-p[ix[:,0]],p[ix[:,2]]-p[ix[:,0]]),axis=1).sum()/2) for p,n,u,ix in L)
    A={k:sum(area(L) for L in v.values()) for k,v in parts.items()};own=[k for k in A if not k[4]] or list(A);total=sum(A[k] for k in own)
    allp=np.concatenate([x[0] for k in own for L in parts[k].values() for x in L]);lo,hi=allp.min(0),allp.max(0);c=(lo+hi)/2
    CH=('cover','wood','paint','stone','metal','weave');cnt={};slot={}
    for k in sorted(A,key=lambda k:-A[k]):
        if k[0] in CH and not k[4] and A[k]/total>=.004 and cnt.get(k[0],0)<(1 if k[0] in('metal','weave','stone') else 2) and len(slot)<5:cnt[k[0]]=cnt.get(k[0],0)+1;slot[k]=k[0]+(str(cnt[k[0]]) if cnt[k[0]]>1 else '')
    f=open(OUT+'/'+i+'.bin','wb');meta=[];Y=lambda P,o:np.stack([(P[:,0]-o[0]),(P[:,2]-o[2]),-(P[:,1]-o[1])],1);org=(c[0],c[1],lo[2])
    def w(a):p=f.tell();f.write(a.tobytes());return [p,a.size]
    for k,v in parts.items():
        for lk,L in v.items():
            off=0;I=[]
            for p,n,u,ix in L:I.append(ix+off);off+=len(p)
            at=lk[2] if lk else org;P=np.concatenate([x[0] for x in L])
            meta.append(dict(kind=k[0],hex=k[1],tex=k[2],rough=k[3],prop=bool(k[4]),slot=slot.get(k,''),share=round(A[k]/total,4),p=w((Y(P,at)*100).astype('f')),n=w(Y(np.concatenate([x[1] for x in L]),(0,0,0)).astype('f')),u=w(np.concatenate([x[2] for x in L]).astype('f')),i=w(np.concatenate(I).astype('u4')),
              leaf=None if not lk else dict(t=lk[0],s=lk[1],at=[round(float(q)*100,2) for q in Y(np.array([at]),org)[0]],to=[lk[3][0],lk[3][2],-lk[3][1]])))
    f.close();json.dump(dict(id=i,size=[round(float(v)*100,1) for v in (hi-lo)[[0,2,1]]],parts=meta),open(OUT+'/'+i+'.json','w'))
    print('OK',i,[round(float(v)*100) for v in (hi-lo)[[0,2,1]]],sum(m['i'][1] for m in meta)//3,sorted(slot.values()),'leaves',len(set(str(m['leaf']) for m in meta if m['leaf'])),flush=True)
if __name__=='m' or True:
    for i in IDS or [*SF['PRODUCTS'],*C['PROD']]:
        if not IDS and os.path.exists(OUT+'/'+i+'.json'):continue
        try:export(i)
        except Exception:traceback.print_exc();print('FAIL',i,flush=True)
