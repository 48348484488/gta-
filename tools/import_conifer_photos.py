#!/usr/bin/env python3
"""Import photographic conifer cutouts (CC0, rubberduck/OpenGameArt) into a 512px RGBA atlas."""
import io,json,hashlib,urllib.request,zipfile
from pathlib import Path
from PIL import Image
import numpy as np
URL="https://opengameart.org/sites/default/files/trees_1K.zip"
PAGE="https://opengameart.org/content/high-res-tree-textures"
def main():
    root=Path(__file__).resolve().parents[1]/"assets/materials"
    req=urllib.request.Request(URL,headers={"User-Agent":"ValeDaBrumaAssetTools/1.0"})
    with urllib.request.urlopen(req,timeout=90) as r: data=r.read(24*1024*1024+1)
    if len(data)>24*1024*1024: raise ValueError("Oversized tree archive")
    candidates=[]
    def split_sheet(im):
        a=np.asarray(im)[:,:,3]
        occupied=(a>32).any(axis=0)
        edges=np.flatnonzero(np.diff(np.r_[False,occupied,False].astype(np.int8)))
        spans=[(int(l),int(r)) for l,r in zip(edges[::2],edges[1::2]) if r-l>=8]
        if im.width>im.height*1.5 and len(spans)<2:
            raise ValueError("Tree sheet lacks distinct alpha-separated silhouettes")
        if im.width<=im.height*1.5: return [(0,im)]
        return [(k,im.crop((l,0,r,im.height))) for k,(l,r) in enumerate(spans)]
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        print("Archive files:",z.namelist(),flush=True)
        for info in z.infolist():
            name=info.filename.lower()
            if not name.endswith(".png") or info.file_size>12*1024*1024 or any(s in name for s in ("normal","_nor","_nrm","_n.","normalmap")): continue
            im=Image.open(io.BytesIO(z.read(info))).convert("RGBA")
            for slot,part in split_sheet(im):
                bbox=part.getchannel("A").getbbox()
                if not bbox: continue
                crop=part.crop(bbox)
                a=np.asarray(crop).astype(np.int16)
                visible=a[:,:,3]>127
                if visible.mean()<.05 or crop.height<crop.width*1.12 or crop.height<200: continue
                r,g,b=a[:,:,0],a[:,:,1],a[:,:,2]
                green=((g>r)&(g>b)&visible).sum()/max(1,visible.sum())
                snow=((r>180)&(g>180)&(b>180)&visible).sum()/max(1,visible.sum())
                print("Candidate",info.filename,slot,crop.size,"green",round(green,3),"snow",round(snow,3),flush=True)
                if snow>.28: continue
                candidates.append((green-snow*.8,info.filename+"#"+str(slot),crop))
    candidates.sort(key=lambda x:(-x[0],x[1]))
    if len(candidates)<2: raise ValueError("Expected at least two green transparent tree photos")
    atlas=Image.new("RGBA",(512,512),(36,58,35,0))
    selected=[]
    for i,(_,name,im) in enumerate(candidates[:2]):
        im.thumbnail((248,504),Image.Resampling.LANCZOS)
        # Align the photographed trunk to ground and preserve aspect ratio.
        atlas.paste(im,(i*256+(256-im.width)//2,508-im.height))
        selected.append({"slot":i,"file":name,"width":im.width,"height":im.height})
    raw=np.asarray(atlas)[::-1].copy().tobytes()
    assert len(raw)==512*512*4
    (root/"conifers.rgba").write_bytes(raw)
    (root/"conifers-source.json").write_text(json.dumps({"source":PAGE,"download":URL,"license":"CC0","author":"rubberduck","zip_sha256":hashlib.sha256(data).hexdigest(),"selected":selected},indent=2)+"\n")
    atlas.save(root/"conifers-preview.png")
    print("PASS photographic tree atlas",selected,flush=True)
if __name__=="__main__": main()
