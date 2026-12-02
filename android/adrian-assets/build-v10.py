"""Deterministically build 46 rig textures from the new indexed turnaround.
The hidden profile garment/thigh is reconstructed; original weapon retained.
Pillow required. No automatic pose generation or visual approval claimed.
"""
from PIL import Image,ImageDraw,ImageChops,ImageFilter
from pathlib import Path
import json,io,base64,zlib,sys
P=Path(__file__).parent
N=Image.Resampling.NEAREST
source=json.loads((P/'turnaround-v10.json').read_text())
palette=[(0,0,0,0)]+[tuple(source['palette'][i:i+3])+(255,) for i in range(0,len(source['palette']),3)]
views={}
for d,w,encoded in zip('FSB',(49,28,49),source['views']):
 data=zlib.decompress(base64.b64decode(encoded));assert len(data)==w*122
 im=Image.new('RGBA',(w,122));im.putdata([palette[i] for i in data]);views[d]=im
old=json.loads((P/'atlas-repaired.json').read_text())
atlas={};S=3
def encode(im):
 b=io.BytesIO();im.save(b,format='PNG',optimize=True);return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
def add(key,im,p,end=None):
 box=im.getbbox();assert box,key
 im=im.crop(box);p=[(p[0]-box[0])*S,(p[1]-box[1])*S]
 im=im.resize((im.width*S,im.height*S),N);v={'w':im.width,'h':im.height,'p':p,'src':encode(im)}
 if end is not None:v['end']=[end[0]*S,end[1]*S]
 atlas[key]=v
def crop(key,im,poly,p,target=None):
 mask=Image.new('L',im.size);ImageDraw.Draw(mask).polygon(poly,fill=255)
 out=im.copy();out.putalpha(ImageChops.multiply(im.getchannel('A'),mask))
 if any(k in key for k in ('upper','lower','hand')):
  skin=Image.new('L',out.size)
  for y in range(out.height):
   for x in range(out.width):
    r,g,b,a=out.getpixel((x,y))
    if a and r>g*1.12 and r>b*1.28 and r>65:skin.putpixel((x,y),255)
  border=skin.filter(ImageFilter.MaxFilter(3))
  for y in range(out.height):
   for x in range(out.width):
    r,g,b,a=out.getpixel((x,y))
    if not skin.getpixel((x,y)):
     if a and border.getpixel((x,y)) and max(r,g,b)<95:out.putpixel((x,y),(30,21,20,255))
     else:out.putpixel((x,y),(0,0,0,0))
 add(key,out,p,None if target is None else (target[0]-p[0],target[1]-p[1]))
for d in 'FB':
 im=views[d]
 crop(d+'head',im,[(0,0),(48,0),(48,23),(29,27),(19,27),(0,23)],(24,24))
 crop(d+'torso',im,[(16,24),(32,24),(35,32),(33,47),(35,58),(13,58),(15,47),(13,32)],(24,54),(24,25))
 crop(d+'pelvis',im,[(14,53),(34,53),(37,68),(34,76),(25,77),(24,73),(23,77),(14,76),(11,68)],(24,68),(24,54))
 for side in range(2):
  flip=lambda x:48-x if side else x
  def c(name,poly,p,t=None):
   crop(d+name+str(side),im,[(flip(x),y) for x,y in poly],(flip(p[0]),p[1]),None if t is None else (flip(t[0]),t[1]))
  c('upper',[(7,27),(15,27),(17,34),(13,44),(11,49),(4,48),(4,35)],(11,32),(7,46))
  c('lower',[(5,42),(13,43),(10,53),(7,64),(0,64),(0,55)],(7,46),(4,61))
  c('hand',[(0,58),(8,58),(8,70),(6,75),(0,75)],(4,62))
  c('thigh',[(11,64),(24,65),(25,78),(22,91),(18,96),(7,95),(9,78)],(16,70),(14,91))
  c('calf',[(7,87),(21,88),(21,105),(18,116),(4,116),(3,106)],(14,91),(11,114))
  c('foot',[(3,110),(18,110),(18,122),(2,122)],(11,114))
im=views['S']
crop('Shead',im,[(0,0),(27,0),(27,24),(17,27),(10,25),(0,23)],(15,24))
def profile_from_front(key,box,width,p,end):
 src=views['F'].crop(box);src=src.resize((width,src.height),N);add('S'+key,src,p,end)
profile_from_front('torso',(17,25,32,59),16,(8,29),(0,-29))
profile_from_front('pelvis',(12,53,37,77),17,(8,15),(0,-14))
crop('Supper',im,[(6,26),(20,26),(20,39),(16,47),(7,47),(5,36)],(13,32),(12,46))
crop('Slower',im,[(8,42),(15,42),(17,57),(15,65),(8,65),(7,51)],(12,46),(12,62))
crop('Shand',im,[(8,58),(17,58),(18,76),(8,76)],(12,62))
side=im.copy()
for y in range(63,78):
 for x in range(8,18):
  side.putpixel((x,y),im.getpixel((x,min(99,80+y-63))))
crop('Sthigh',side,[(7,64),(22,64),(23,81),(21,95),(5,95),(6,79)],(14,70),(13,91))
crop('Scalf',im,[(5,86),(21,86),(21,102),(18,116),(3,116),(2,106)],(13,91),(11,114))
crop('Sfoot',im,[(3,111),(20,111),(27,116),(27,122),(3,122)],(11,114))
for d in 'FSB':
 im=views[d];add('ref'+d,im,(im.width//2,im.height-1))
 z=Image.new('RGBA',im.size,(0,0,0,255));z.putalpha(im.getchannel('A'));add('z'+d,z,(im.width//2,im.height-1))
atlas['gun']=old['gun'];assert set(atlas)==set(old)
n=0
for k,v in atlas.items():
 im=Image.open(io.BytesIO(base64.b64decode(v['src'].split(',')[1]))).convert('RGBA')
 assert im.size==(v['w'],v['h']) and set(im.getchannel('A').getdata())<={0,255},k
 x,y=v['p'];assert 0<=x<=v['w'] and 0<=y<=v['h'],k;n+=1
 if 'end' in v:
  x+=v['end'][0];y+=v['end'][1];assert 0<=x<=v['w'] and 0<=y<=v['h'],k;n+=1
out=Path(sys.argv[1]) if len(sys.argv)>1 else P/'atlas-v10.json'
out.write_text(json.dumps(atlas,separators=(',',':')))
print(f'V10 atlas: {len(atlas)} textures, {n} pivot/endpoint checks passed')
