import numpy as np, glob, os, sys
from PIL import Image, ImageFilter
from scipy import ndimage as nd
O='public/eshop/cut/'
S=os.path.dirname(os.path.abspath(__file__))   # needs silueta.onnx (github.com/danielgatis/rembg releases) beside this file
thumbs=[]
import onnxruntime as ort
ses=ort.InferenceSession(S+'/silueta.onnx')
def ml(im):
    W,H=im.size; pad=Image.new('RGB',(int(W*1.12),int(H*1.12)),(255,255,255)); ox,oy=int(W*.06),int(H*.06); pad.paste(im,(ox,oy))
    x=np.asarray(pad.resize((320,320),Image.LANCZOS)).astype('float32')/255; x=(x-[.485,.456,.406])/[.229,.224,.225]
    y=ses.run(None,{ses.get_inputs()[0].name:x.transpose(2,0,1)[None].astype('float32')})[0][0,0]; y=(y-y.min())/(y.max()-y.min())
    return np.asarray(Image.fromarray((y*255).astype('uint8')).resize(pad.size,Image.BICUBIC).crop((ox,oy,ox+W,oy+H))).astype(float)/255
for f in sorted(glob.glob('public/eshop/products/*.webp')):
    n=os.path.basename(f); im=Image.open(f).convert('RGB'); a=np.asarray(im).astype(float)
    mn=a.min(2); sat=a.max(2)-mn; H,W=mn.shape
    grad=nd.gaussian_gradient_magnitude(a.mean(2),1.0)
    # background-like: neutral, light, smooth
    bg=(mn>196)&(sat<9)&(grad<5.0)
    lab,k=nd.label(bg)
    edge=set(np.unique(np.concatenate([lab[0],lab[:, 0],lab[:,-1],lab[-1]])))-{0}
    # pure white enclosed areas (between legs)
    sizes=nd.sum(np.ones_like(lab),lab,range(1,k+1)); means=nd.mean(mn,lab,range(1,k+1)); 
    keep=set(edge)
    for i in range(k):
        if means[i]>250 and sizes[i]>400: keep.add(i+1)
    m=np.isin(lab,list(keep))
    m=nd.binary_dilation(m,iterations=2,mask=(mn>205)&(sat<14))
    # shadows on the floor: neutral mid greys touching the background, bottom 45%
    base=np.percentile(mn[m],90)
    P=ml(im)
    solid=nd.binary_erosion(P>.9,iterations=8)&('desk' not in n)
    white_hole=(mn>252)&(sat<3)&(nd.uniform_filter(mn,15)>251.5)
    fg=(~m)|(solid&~white_hole)
    # pale neutral pixels the model does not call furniture are floor or halo
    fg&=~((P<.45)&(sat<16)&(mn>120))
    fg=nd.binary_opening(fg,iterations=1)|(fg&(mn<120))
    # drop small islands of foreground
    l2,k2=nd.label(fg); sz=nd.sum(fg,l2,range(1,k2+1)); fg=np.isin(l2,[i+1 for i in range(k2) if sz[i]>0.004*H*W])
    fg=nd.gaussian_filter(fg.astype(float),2.2)>.5 if 'desk' not in n else fg   # smooth the outline
    soft=np.asarray(Image.fromarray((fg*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.9))).astype(float)/255
    soft=np.clip((soft-.62)/.36,0,1)   # pull the edge in: no white fringe
    sh=np.clip((base-9-a.mean(2))/base,0,1)*(~fg)*1.25
    yy,xx=np.mgrid[0:H,0:W]; sh*=np.clip(np.minimum(np.minimum(xx,W-1-xx),H-1-yy)/40,0,1); sh=nd.gaussian_filter(sh,3)   # soft floor shadow, no box edge
    ys,xs=np.where(fg); x0,x1,y1=max(0,xs.min()-26),min(W,xs.max()+27),min(H,ys.max()+20); sh*=np.clip(np.minimum(np.minimum(xx-x0,x1-1-xx)/26,(y1-1-yy)/14),0,1)   # fade to nothing at the crop
    alpha=np.maximum(soft,sh); 
    inner=nd.binary_erosion(fg,iterations=3); idx=nd.distance_transform_edt(~inner,return_distances=False,return_indices=True); near=fg&~inner; bright=near&(a.mean(2)>a[idx[0],idx[1]].mean(2)+14); a[bright]=a[idx[0],idx[1]][bright]   # repaint pale edge pixels with the colour just inside
    rgb=np.where((soft>sh)[...,None],a,np.array([40,30,22.]))
    out=np.dstack([rgb,alpha*255]).clip(0,255).astype('uint8')
    o=Image.fromarray(out,'RGBA')
    ys,xs=np.where(fg); box=(x0,max(0,ys.min()-6),x1,y1)
    o=o.crop(box); o.save(O+n,quality=86,method=6,alpha_quality=90)
    thumbs.append((n,o)); print(n,o.size,os.path.getsize(O+n)//1024,'KB base',base)
sheet=Image.new('RGB',(1600,1200),(205,212,196))
for i,(n,o) in enumerate(thumbs):
    t=o.copy(); t.thumbnail((380,380)); sheet.paste(t,(i%4*400+10,i//4*400+390-t.size[1]),t)
sheet.save(S+'/cut.jpg',quality=85)
