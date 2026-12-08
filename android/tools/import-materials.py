#!/usr/bin/env python3
"""Replace generated placeholders with CC0 photogrammetric material maps.
Powered by Poly Haven (polyhaven.com). Network access is only during build.
"""
import hashlib, io, json, pathlib, urllib.request, time
from PIL import Image, ImageOps
ROOT=pathlib.Path(__file__).resolve().parents[1]
OUT=ROOT/'app/src/main/assets'
REPORT=ROOT.parent/'android-validation'
REPORT.mkdir(exist_ok=True)
MATERIALS={
 'asphalt':'asphalt_01',
 'plaster':'concrete_wall_005',
 'brick':'concrete_brick_wall_001',
 'stone':'concrete',
 'wood':'oak_wood_planks',
 'tile':'concrete_tiles',
 'roof':'clay_roof_tiles',
 'concrete':'concrete_pavement',
}
def get(url):
 req=urllib.request.Request(url,headers={'User-Agent':'GTA-3D-material-build/1.0 (github.com/48348484488/gta-)'})
 for attempt in range(3):
  try:
   with urllib.request.urlopen(req,timeout=25) as response:
    data=response.read(24*1024*1024+1)
    if len(data)>24*1024*1024: raise ValueError('download too large')
    return data
  except Exception:
   if attempt==2: raise
   time.sleep(2**attempt)
manifest={}
for key,asset in MATERIALS.items():
 try:
  meta=json.loads(get('https://api.polyhaven.com/files/'+asset))
  maps=meta['diff']['1k']
  option=maps.get('jpg') or maps.get('png')
  if not option: raise ValueError('no diffuse 1k JPG/PNG')
  url=option['url']
  if not url.startswith('https://dl.polyhaven.org/'): raise ValueError('unexpected host')
  data=get(url)
  if option.get('md5') and hashlib.md5(data).hexdigest()!=option['md5']: raise ValueError('checksum mismatch')
  # Preserve tint variation through the existing per-building color system.
  im=ImageOps.autocontrast(Image.open(io.BytesIO(data)).convert('L'),cutoff=1)
  im=im.point(lambda x: int(100+x*155/255))
  im=im.resize((512,512),Image.Resampling.LANCZOS).convert('RGBA')
  target=OUT/('arch_'+key+'.png')
  im.save(target,optimize=True)
  manifest[key]={'status':'imported','asset':asset,'source':'https://polyhaven.com/a/'+asset,'license':'CC0','sha256':hashlib.sha256(data).hexdigest()}
 except Exception as exc:
  manifest[key]={'status':'procedural fallback','asset':asset,'error':str(exc)}
  print(key, 'fallback:',exc)
(REPORT/'material-import.json').write_text(json.dumps(manifest,indent=2))
print('Photographic materials imported:',sum(x['status']=='imported' for x in manifest.values()),'/',len(manifest))
