# Haze, bloom and colour grade, then WebP: python grade.py in.exr fog.exr|- out.webp [quality]
import sys,bpy,numpy as np
from PIL import Image
src,fog,dst=sys.argv[1:4];q=int(sys.argv[4]) if len(sys.argv)>4 else 82
def load(p):
    im=bpy.data.images.load(p);w,h=im.size;a=np.empty(w*h*4,'f');im.pixels.foreach_get(a);return a.reshape(h,w,4)[::-1,:,:3].copy()
def blur(x,r):
    k=np.exp(-.5*(np.arange(-int(3*r),int(3*r)+1)/r)**2);k/=k.sum();n=len(k)//2
    for ax in(0,1):x=np.moveaxis(x,ax,0);p=np.pad(x,((n,n),)+((0,0),)*2,'edge');x=np.moveaxis(np.apply_along_axis(lambda c:np.convolve(c,k,'valid'),0,p),0,ax)
    return x
a=load(src);h,w=a.shape[:2]
if fog!='-':                                                                  # volumetrics, rendered small because haze has no detail
    f=load(fog);f=blur(f,1.1);f=np.dstack([np.asarray(Image.fromarray(f[...,i]).resize((w,h),Image.BICUBIC)) for i in range(3)]);a=a+np.clip(f,0,None)
a=a*1.13;hi=np.minimum(np.clip(a-.92,0,None),5);a=a+sum(blur(hi,w*r)*g for r,g in((.004,.12),(.013,.10),(.04,.12)))
a=np.where(a>.78,.78+.22*(1-np.exp(-(a-.78)/.22)),a)                          # soft shoulder: white doors keep their edges
L=(a@np.array([.2126,.7152,.0722]))[...,None];a=L+(a-L)*1.0;t=np.clip(L,0,1);a=a*(np.array([.985,.99,1.03])*(1-t)+np.array([1.012,1.0,.985])*t);a=np.clip(a,0,1)
s=np.where(a<=.0031308,a*12.92,1.055*a**(1/2.4)-.055);s=s+(s-.5)*.035*(1-abs(2*s-1))   # a little contrast in the middle only
o=Image.fromarray((np.clip(s,0,1)*255+.5).astype('uint8'));o.save(dst,quality=q,method=6)
if dst.endswith('.webp'):o.resize((480,480),Image.LANCZOS).save(dst[:-5]+'-s.webp',quality=q,method=6)     # for the cards and phones
