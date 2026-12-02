"""Offline diagnostic render of actual C++ projected mesh vertices and UVs.
This is not a GLES screenshot: affine UV interpolation approximates perspective
texture interpolation. Draw order is the same as the native rig renderer.
"""
import json,sys,io,base64
from pathlib import Path
from PIL import Image,ImageDraw,ImageChops,ImageEnhance
lab=Path(__file__).resolve().parents[1]
data=json.loads(Path(sys.argv[1]).read_text())
atlas=json.loads((lab.parent/'android/adrian-assets/atlas-v11.json').read_text())
art=len(sys.argv)>2 and sys.argv[2] in ('art','joint')
jointed=art and sys.argv[2]=='joint'
atlas.update(json.loads((lab/'app/src/main/cpp/generated/modular.json').read_text()))
atlas.update(json.loads((lab/'app/src/main/cpp/generated/jointed.json').read_text()))
textures=[Image.open(io.BytesIO(base64.b64decode(v['src'].split(',')[1]))).convert('RGBA') for v in atlas.values()]
w,h=data['width'],data['height']
out=lab/'evidence';out.mkdir(parents=True,exist_ok=True)
tris=[]
for y in range(4):
 for x in range(4):
  i=y*5+x;j=i+5
  tris.extend([(i,i+1,j+1),(i,j+1,j)])
def render(frame):
 im=Image.new('RGBA',(w,h),(207,211,207,255))
 for s in frame['surfaces']:
  tex=textures[s['tex']]
  shade=ImageEnhance.Brightness(tex.convert('RGB')).enhance(s['light']).convert('RGBA')
  shade.putalpha(tex.getchannel('A'))
  for ids in tris:
   p,q,r=[s['vertices'][i] for i in ids]
   x,y=p[:2];a,b=q[0]-x,q[1]-y;c,d=r[0]-x,r[1]-y
   det=a*d-b*c
   if abs(det)<1e-5:continue
   ux,uy=p[2]*tex.width,p[3]*tex.height
   du,dv=(q[2]-p[2])*tex.width,(r[2]-p[2])*tex.width
   eu,ev=(q[3]-p[3])*tex.height,(r[3]-p[3])*tex.height
   A,B=(du*d-dv*b)/det,(dv*a-du*c)/det
   D,E=(eu*d-ev*b)/det,(ev*a-eu*c)/det
   left=max(0,int(min(p[0],q[0],r[0])));top=max(0,int(min(p[1],q[1],r[1])))
   right=min(w,int(max(p[0],q[0],r[0]))+2);bottom=min(h,int(max(p[1],q[1],r[1]))+2)
   if right<=left or bottom<=top:continue
   transformed=shade.transform((right-left,bottom-top),Image.Transform.AFFINE,(A,B,ux+A*(left-x)+B*(top-y),D,E,uy+D*(left-x)+E*(top-y)),Image.Resampling.NEAREST)
   mask=Image.new('L',transformed.size)
   ImageDraw.Draw(mask).polygon([(v[0]-left,v[1]-top) for v in (p,q,r)],fill=255)
   transformed.putalpha(ImageChops.multiply(transformed.getchannel('A'),mask))
   im.alpha_composite(transformed,(left,top))
 return im
frames={(f['gait'],f['angle'],f['phase'],f['v2']):f for f in data['frames']}
names=['walk','run','crouch']+(['idle'] if art else [])
for gait,name in enumerate(names):
 for angle in ((0,45,90,135,180,225,270,315) if art else (0,45,90,180)):
  sheet=Image.new('RGB',(w*2+24,h*4+112),(30,39,48))
  draw=ImageDraw.Draw(sheet)
  draw.text((12,9),f'{name.upper()} / camera {angle} degrees / CPU diagnostic',fill='white')
  draw.text((12,33),'V11 separate segments' if jointed else 'V11 old art' if art else 'V1 procedural',fill='white')
  draw.text((w+12,33),'V4 continuous limbs' if jointed else 'V3 modular art' if art else 'V2 keyframed',fill='white')
  for row,phase in enumerate((0,.25,.5,.75)):
   y=52+row*(h+12)
   for improved in (0,1):
    frame=render(frames[gait,angle,phase,improved])
    sheet.paste(frame,(12+improved*w,y))
   draw.text((16,y+4),f'phase {phase:.2f}',fill=(25,35,42))
  sheet.save(out/f'cpu-{"joint" if jointed else "art" if art else "motion"}-{name}-{angle:03}.png')
print('CPU_VISUAL_EVIDENCE',len(names)*(8 if art else 4),'sheets; not GPU screenshots')
