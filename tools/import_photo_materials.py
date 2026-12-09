#!/usr/bin/env python3
"""Import CC0 surface photogrammetry from ambientCG into Vale's existing atlases.
Run offline at development/build preparation time, never on the phone.
"""
import hashlib, io, json, urllib.request, zipfile
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets/materials"
ASSETS = {1: "Wood080", 2: "Planks021", 3: "Bark014"}
GROUND = {0: "Ground037", 1: "Rock057"}
SIZE = 512
FILTER = Image.Resampling.LANCZOS

def download(asset):
    url = "https://ambientcg.com/get?file=" + asset + "_1K-JPG.zip"
    req = urllib.request.Request(url, headers={"User-Agent": "ValeDaBrumaAssetTools/1.0 (CC0 material import)"})
    with urllib.request.urlopen(req, timeout=90) as response:
        data = response.read(48*1024*1024+1)
    if len(data)>48*1024*1024:
        raise ValueError("Oversized source")
    print(asset, len(data), hashlib.sha256(data).hexdigest(), flush=True)
    return zipfile.ZipFile(io.BytesIO(data)), hashlib.sha256(data).hexdigest()

def image(z, name, mode, size):
    candidates=[x for x in z.namelist() if Path(x).stem.lower().endswith("_"+name.lower()) and Path(x).suffix.lower() in (".jpg",".jpeg",".png")]
    if len(candidates)!=1: raise ValueError((name,candidates,z.namelist()))
    with z.open(candidates[0]) as stream:
        im=Image.open(io.BytesIO(stream.read())).convert(mode).resize((size,size),FILTER)
    return np.asarray(im).copy()

def pad(a):
    # Wrap at the tile edge; 248 texels plus 4 on each side.
    return np.pad(a,((4,4),(4,4),(0,0)),mode="wrap")

def main():
    obj=np.frombuffer((OUT/"object.rgba").read_bytes(),np.uint8).reshape(SIZE,SIZE,4).copy()
    normal=np.frombuffer((OUT/"normal.rgba").read_bytes(),np.uint8).reshape(SIZE,SIZE,4).copy()
    detail=np.frombuffer((OUT/"detail.rgba").read_bytes(),np.uint8).reshape(SIZE,SIZE,4).copy()
    sources=[]
    for slot,asset in ASSETS.items():
        z,sha=download(asset)
        with z:
            color=image(z,"Color","RGB",248)
            n=image(z,"NormalGL","RGB",248)
            rough=image(z,"Roughness","L",248)
        # Atlas UV row zero is the bottom; flip all maps together.
        # Alpha on albedo is neutral detail; normal alpha carries roughness.
        rgba=np.dstack([color,np.full((248,248),128,np.uint8)])
        nr=np.dstack([n,rough])
        x=(slot%2)*256;y=(slot//2)*256
        obj[y:y+256,x:x+256]=pad(rgba[::-1])
        normal[y:y+256,x:x+256]=pad(nr[::-1])
        sources.append({"asset":asset,"license":"CC0","source":"https://ambientcg.com/a/"+asset,"zip_sha256":sha,"atlas_slot":slot})
    for channel,asset in GROUND.items():
        z,sha=download(asset)
        with z: gray=image(z,"Color","L",SIZE)
        # Keep terrain palette and replace only its procedural contrast mask.
        v=gray.astype(np.float32)
        v=np.clip(128+(v-v.mean())*min(1.35,42/max(1,v.std())),0,255).astype(np.uint8)
        detail[:,:,channel]=v[::-1]
        sources.append({"asset":asset,"license":"CC0","source":"https://ambientcg.com/a/"+asset,"zip_sha256":sha,"detail_channel":channel})
    for name,a in [("object",obj),("normal",normal),("detail",detail)]:
        (OUT/(name+".rgba")).write_bytes(a.tobytes())
    (OUT/"photogrammetry-sources.json").write_text(json.dumps(sources,indent=2)+"\n")
    print("PASS 3 photo material tiles, 2 terrain masks; unchanged atlas dimensions")
if __name__=="__main__": main()
