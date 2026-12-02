from PIL import Image
from pathlib import Path
from collections import deque
root=Path(__file__).resolve().parents[2]
src=root/'src/assets/images'
out=root/'android/app/src/main/assets'
out.mkdir(parents=True,exist_ok=True)
for name,pattern in [('road','gta_city_asphalt_tile*'),('roof','gta_building_roof*')]:
    im=Image.open(next(src.glob(pattern))).convert('RGB')
    im.resize((256,256),Image.Resampling.LANCZOS).save(out/(name+'.png'))
# Temporary card from the existing game's actual protagonist sheet, first cell.
# Flood only near-background connected to image edges; do not erase interior highlights.
im=Image.open(next(src.glob('gta_sleek_leads_sheet*'))).convert('RGBA')
im=im.crop((0,0,im.width//2,im.height//2))
im.thumbnail((256,256),Image.Resampling.LANCZOS)
w,h=im.size
p=im.load()
bg=p[0,0][:3]
seen=set()
q=deque([(x,0) for x in range(w)]+[(x,h-1) for x in range(w)]+[(0,y) for y in range(h)]+[(w-1,y) for y in range(h)])
while q:
    x,y=q.popleft()
    if not (0<=x<w and 0<=y<h) or (x,y) in seen:continue
    seen.add((x,y))
    r,g,b,a=p[x,y]
    if max(abs(r-bg[0]),abs(g-bg[1]),abs(b-bg[2]))>45:continue
    p[x,y]=(r,g,b,0)
    q.extend(((x-1,y),(x+1,y),(x,y-1),(x,y+1)))
box=im.getbbox()
if box:im=im.crop(box)
im.thumbnail((128,248),Image.Resampling.NEAREST)
card=Image.new('RGBA',(128,256))
card.paste(im,((128-im.width)//2,256-im.height))
card.save(out/'player.png')

# Approved Urban Pixel 0.6 art: exact PNG payloads, original pivots and bone endpoints.
import json,base64,io
atlas=json.loads((root/'android/approved-assets/atlas.json').read_text())
assert len(atlas)==46
meta=[]
names=[]
for name,t in atlas.items():
    im=Image.open(io.BytesIO(base64.b64decode(t['src'].split(',',1)[1]))).convert('RGBA')
    assert im.size==(t['w'],t['h']),name
    w,h=im.size
    tw,th=1<<(w-1).bit_length(),1<<(h-1).bit_length()
    padded=Image.new('RGBA',(tw,th))
    padded.paste(im,(0,0))
    padded.save(out/('rig_'+name+'.png'))
    names.append(name)
    p=t['p']; e=t.get('end',[0,0])
    vals=[w,h,tw,th,p[0],p[1],e[0],e[1]]
    meta.append('  {"'+name+'",'+','.join(f'{float(v):.6f}f' for v in vals)+','+str('end' in t).lower()+'},')
(out/'rig_names.txt').write_text('\n'.join(names)+'\n')
gen=root/'android/app/src/main/cpp/generated'
gen.mkdir(parents=True,exist_ok=True)
(gen/'rig_meta.hpp').write_text('#pragma once\nstruct RigMeta { const char* name; float w,h,tw,th,px,py,ex,ey; bool end; };\ninline constexpr RigMeta rigMeta[]={\n'+'\n'.join(meta)+'\n};\n')
print('Prepared',len(names),'approved native textures without resizing.')
