"""V4 continuous limb textures from the detailed baseline.
Unwrap each pair of parts onto a straight common limb axis and join the two
halves before animation. This retains the original pixel art, not V3 art.
"""
import json,base64,io,math
from pathlib import Path
from PIL import Image
P=Path(__file__).resolve().parents[1]
old=json.loads((P.parent/'android/adrian-assets/atlas-v11.json').read_text())
atlas={}
def decode(p):
 return Image.open(io.BytesIO(base64.b64decode(p['src'].split(',')[1]))).convert('RGBA')
# 96x120/156, sampled on the original 3x pixel grid.
for d in 'FBS':
 for kind,upper,lower in [('arm','upper','lower'),('leg','thigh','calf')]:
  for k in (range(1) if d=='S' else range(2)):
   suf='' if d=='S' else str(k)
   parts=[old[d+upper+suf],old[d+lower+suf]]
   images=[decode(p) for p in parts]
   # Fixed physical transverse scale. Each half has identical bind length.
   half=60 if kind=='arm' else 78
   width=96
   im=Image.new('RGBA',(width,half*2))
   def sample(i,x,t):
    p=parts[i];ex,ey=p['end'];length=math.hypot(ex,ey);ux,uy=ex/length,ey/length
    xx=p['p'][0]+ux*length*t-uy*x
    yy=p['p'][1]+uy*length*t+ux*x
    # Source is nearest-upscaled; lock lookup to native pixel centers.
    xx=int(math.floor(xx/3))*3+1;yy=int(math.floor(yy/3))*3+1
    if 0<=xx<images[i].width and 0<=yy<images[i].height:return images[i].getpixel((xx,yy))
    return (0,0,0,0)
   for y in range(0,im.height,3):
    u=(y+1.5)/half
    i=int(u>=1);t=u-i
    for x in range(0,width,3):
     w=x+1.5-width/2
     c=sample(i,w,t)
     # Use the adjacent source only within the join, not over the whole limb.
     if abs(u-1)<.10 and not c[3]:
      c=sample(1-i,w,u-(1-i))
     if c[3]:
      for a in range(3):
       for b in range(3):im.putpixel((x+a,y+b),c)
   # Guarantee a contiguous join in the central 3-pixel rows by extending
   # neighboring opaque pixels only; never add a black seam or fill exterior.
   center=half
   for y in range(center-3,center+3):
    for x in range(width):
     if not im.getpixel((x,y))[3]:
      a=im.getpixel((x,center-4));b=im.getpixel((x,center+3))
      if a[3] and b[3]:im.putpixel((x,y),a if y<center else b)
   assert im.getbbox() and set(im.getchannel('A').getdata())=={0,255}
   name='J'+d+'_'+kind+suf
   b=io.BytesIO();im.save(b,format='PNG',optimize=True)
   atlas[name]={'w':width,'h':half*2,'p':[width//2,0],'end':[0,half*2],'src':'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()}
assert len(atlas)==10
(P/'app/src/main/cpp/generated/jointed.json').write_text(json.dumps(atlas,separators=(',',':')))
print('CONTINUOUS_LIMBS_READY',len(atlas))
