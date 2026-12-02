"""Export only the character atlas. No city, web server, browser or gameplay assets."""
from pathlib import Path
from PIL import Image
import base64,io,json,subprocess,sys,math
lab=Path(__file__).resolve().parents[1]
source=lab.parent/'android'/'adrian-assets'
subprocess.run([sys.executable,str(source/'build-v11.py')],check=True)
atlas=json.loads((source/'atlas-v11.json').read_text())
subprocess.run([sys.executable,str(lab/'tools/build_modular.py')],check=True)
atlas.update(json.loads((lab/'app/src/main/cpp/generated/modular.json').read_text()))
subprocess.run([sys.executable,str(lab/'tools/build_jointed.py')],check=True)
atlas.update(json.loads((lab/'app/src/main/cpp/generated/jointed.json').read_text()))
assets=lab/'app/src/main/assets';assets.mkdir(parents=True,exist_ok=True)
generated=lab/'app/src/main/cpp/generated';generated.mkdir(parents=True,exist_ok=True)
names=[];parts=[];textures=[]
def pot(x):return 1<<(x-1).bit_length()
def f(x):
 assert math.isfinite(x)
 return f'{float(x):.6f}f'
for name,v in atlas.items():
 w,h=v['w'],v['h'];p=v['p'];e=v.get('end',[0,0])
 im=Image.open(io.BytesIO(base64.b64decode(v['src'].split(',')[1]))).convert('RGBA')
 assert im.size==(w,h)
 assert set(im.getchannel('A').getdata())=={0,255}
 assert all(0<=a<=b for a,b in zip(p,(w,h)))
 assert all(0<=a+b<=c for a,b,c in zip(p,e,(w,h)))
 tw,th=pot(w),pot(h)
 padded=Image.new('RGBA',(tw,th));padded.paste(im,(0,0))
 file='rig_'+name+'.png';padded.save(assets/file)
 parts.append('{'+','.join([json.dumps(name),str(len(names)),*map(f,[w,h,*p,*e]),'true' if 'end'in v else 'false'])+'}')
 textures.append('{'+','.join(map(str,[w,h,tw,th]))+'}')
 names.append(file)
assert len(names)==176
(assets/'names.txt').write_text('\n'.join(names)+'\n')
(generated/'original.hpp').write_text('#pragma once\nnamespace original {\nstruct Tex{int w,h,tw,th;};\nstruct RigPart{const char* name;int tex;float w,h,px,py,ex,ey;bool segment;};\ninline constexpr const char* rigIdentity="lab-v4-jointed-atlas";\ninline constexpr Tex textures[]={'+','.join(textures)+'};\ninline constexpr RigPart rigParts[]={'+','.join(parts)+'};\n}\n')
print('LAB_ATLAS_READY',len(names))
