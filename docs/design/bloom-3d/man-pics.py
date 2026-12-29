# web pictures of the man: python man-pics.py <folder with man*.png> <public/bloom>
import sys,glob,os
from PIL import Image
for f in glob.glob(sys.argv[1]+'/man*.png'):
    a=int(os.path.basename(f)[3:-4]);Image.open(f).convert('RGBA').save(f"{sys.argv[2]}/man-{'m' if a<0 else 'p'}{abs(a)}.webp",quality=86,alpha_quality=92,method=6)
