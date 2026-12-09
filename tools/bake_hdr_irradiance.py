#!/usr/bin/env python3
"""Bake compact ambient-cube irradiance from two CC0 Radiance HDR environments."""
import hashlib, io, json, urllib.request, struct
from pathlib import Path
import numpy as np
ASSETS=["kloofendal_48d_partly_cloudy","kloofendal_overcast"]
ROOT=Path(__file__).resolve().parents[1]/"assets/materials"
def download(asset):
    url="https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/"+asset+"_1k.hdr"
    req=urllib.request.Request(url,headers={"User-Agent":"ValeDaBrumaAssetTools/1.0"})
    with urllib.request.urlopen(req,timeout=90) as response: data=response.read(16*1024*1024+1)
    if len(data)>16*1024*1024: raise ValueError("HDR size limit")
    return data,url
def decode(data):
    f=io.BytesIO(data)
    if not f.readline().startswith(b"#?"): raise ValueError("Not Radiance HDR")
    while True:
        line=f.readline()
        if not line: raise ValueError("Truncated HDR")
        if not line.strip(): break
    res=f.readline().split()
    if len(res)!=4 or res[0]!=b"-Y" or res[2]!=b"+X": raise ValueError("Unsupported HDR orientation")
    h,w=int(res[1]),int(res[3])
    if not (8<=w<=2048 and 4<=h<=1024): raise ValueError("HDR resolution")
    out=np.zeros((h,w,4),np.uint8)
    for y in range(h):
        hdr=f.read(4)
        if len(hdr)!=4 or hdr[:2]!=b"\x02\x02" or (hdr[2]*256+hdr[3])!=w: raise ValueError("Unsupported HDR scanline")
        for c in range(4):
            x=0
            while x<w:
                n=f.read(1)
                if not n or n[0]==0: raise ValueError("Invalid HDR RLE")
                count=n[0]
                if count>128:
                    count-=128;v=f.read(1)
                    if len(v)!=1 or x+count>w: raise ValueError("Invalid HDR run")
                    out[y,x:x+count,c]=v[0]
                else:
                    v=f.read(count)
                    if len(v)!=count or x+count>w: raise ValueError("Invalid HDR literal")
                    out[y,x:x+count,c]=np.frombuffer(v,np.uint8)
                x+=count
    exponent=out[:,:,3].astype(np.int32)
    return out[:,:,:3].astype(np.float64)*np.where(exponent>0,np.exp2(exponent-136),0)[:,:,None]
def bake(rgb):
    h,w=rgb.shape[:2]
    theta=(np.arange(h)+.5)*np.pi/h
    phi=(np.arange(w)+.5)*2*np.pi/w
    t,p=np.meshgrid(theta,phi,indexing="ij")
    dirs=np.stack([np.sin(t)*np.cos(p),np.cos(t),np.sin(t)*np.sin(p)],axis=-1)
    solid=np.sin(t)
    lum=rgb@np.array([.2126,.7152,.0722])
    # Remove the brightest direct sun contribution; the live directional light handles it.
    cap=max(1e-8,np.percentile(lum,98))
    rgb=rgb*np.minimum(1,cap/np.maximum(lum,1e-8))[:,:,None]
    coeff=[]
    for axis in np.array([[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]):
        weight=np.maximum(0,dirs@axis)*solid
        coeff.append((rgb*weight[:,:,None]).sum(axis=(0,1))/weight.sum())
    coeff=np.array(coeff)
    reference=max(1e-8,coeff[2]@np.array([.2126,.7152,.0722]))
    coeff=np.clip(coeff/reference,.18,1.65)
    assert np.isfinite(coeff).all() and coeff.std()>.01
    return coeff
def main():
    all_values=[];sources=[]
    for asset in ASSETS:
        data,url=download(asset);rgb=decode(data);values=bake(rgb)
        all_values.extend(values.ravel())
        sources.append({"asset":asset,"source":"https://polyhaven.com/a/"+asset,"url":url,"license":"CC0","sha256":hashlib.sha256(data).hexdigest(),"resolution":list(rgb.shape[:2][::-1]),"ambient_cube":values.tolist()})
        print(asset,values.tolist(),flush=True)
    ROOT.mkdir(parents=True,exist_ok=True)
    (ROOT/"irradiance.bin").write_bytes(struct.pack(">36f",*all_values))
    (ROOT/"irradiance-sources.json").write_text(json.dumps(sources,indent=2)+"\n")
    print("PASS two HDR ambient cubes, 144 bytes")
if __name__=="__main__": main()
