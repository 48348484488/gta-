"""V11: extend internal joint coverage without changing source identity or skeleton lengths."""
from pathlib import Path
import subprocess,sys,json,base64,io,math
from PIL import Image,ImageDraw
P=Path(__file__).parent
out=P/'atlas-v11.json'
subprocess.run([sys.executable,str(P/'build-v10.py'),str(P/'atlas-v10.json')],check=True)
atlas=json.loads((P/'atlas-v10.json').read_text())
n=0
for name,v in atlas.items():
 if not any(k in name for k in ('upper','lower','thigh','calf')) or 'end' not in v:continue
 im=Image.open(io.BytesIO(base64.b64decode(v['src'].split(',')[1]))).convert('RGBA')
 # Work in the original 1x pixel grid; upscale exactly as V10.
 w,h=im.size
 if w%3 or h%3:raise ValueError(name)
 im=im.resize((w//3,h//3),Image.Resampling.NEAREST)
 px,py=[i/3 for i in v['p']];ex,ey=[i/3 for i in v['end']]
 skin='upper' in name or 'lower' in name
 radius=2.2 if skin else 3.1
 pad=4
 base=Image.new('RGBA',(im.width+pad*2,im.height+pad*2))
 # Sample opaque interior colors near each pivot; exclude outer ink.
 for x,y in ((px,py),(px+ex,py+ey)):
  candidates=[]
  for iy in range(max(0,int(y)-4),min(im.height,int(y)+5)):
   for ix in range(max(0,int(x)-4),min(im.width,int(x)+5)):
    r,g,b,a=im.getpixel((ix,iy))
    if a and (r>g*1.12 and r>b*1.28 and r>80 if skin else 32<max(r,g,b)<105):
     candidates.append((r,g,b,255))
  if not candidates:continue
  candidates.sort(key=lambda p:sum(p[:3]));fill=candidates[len(candidates)//2]
  cx,cy=x+pad,y+pad
  ImageDraw.Draw(base).ellipse((round(cx-radius),round(cy-radius),round(cx+radius),round(cy+radius)),fill=fill)
 base.alpha_composite(im,(pad,pad))
 # Remove ink crossing the very center of a joint, not the external silhouette.
 for x,y in ((px+pad,py+pad),(px+ex+pad,py+ey+pad)):
  for iy in range(max(1,int(y)-1),min(base.height-1,int(y)+2)):
   for ix in range(max(1,int(x)-1),min(base.width-1,int(x)+2)):
    r,g,b,a=base.getpixel((ix,iy))
    if not a or max(r,g,b)>(55 if skin else 31):continue
    near=[base.getpixel((ix+dx,iy+dy)) for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))]
    if not all(c[3] for c in near):continue
    valid=[c for c in near if max(c[:3])>(80 if skin else 32)]
    if valid:base.putpixel((ix,iy),max(valid,key=lambda c:sum(c[:3])))
 base=base.resize((base.width*3,base.height*3),Image.Resampling.NEAREST)
 b=io.BytesIO();base.save(b,format='PNG',optimize=True)
 v['w'],v['h']=base.size;v['p']=[v['p'][0]+pad*3,v['p'][1]+pad*3];v['src']='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
 assert set(base.getchannel('A').getdata())<={0,255}
 n+=1
assert n==20,n
out.write_text(json.dumps(atlas,separators=(',',':')))
print('V11 joint coverage:',n,'segments,',len(atlas),'textures')
