#!/usr/bin/env python3
"""Prefilter real HDR environments using GGX importance sampling, offline only."""
import json,hashlib
import numpy as np
from bake_hdr_irradiance import ASSETS,ROOT,download,decode
W,H=62,30
ROUGHNESS=(.12,.35,.60,.90)
N=128
def sample(rgb,d):
    h,w=rgb.shape[:2]
    u=np.mod(np.arctan2(d[...,2],d[...,0])/(2*np.pi),1)*w-.5
    v=np.arccos(np.clip(d[...,1],-1,1))/np.pi*h-.5
    x=np.floor(u).astype(int);y=np.floor(v).astype(int)
    a=(u-x)[...,None];b=(v-y)[...,None]
    y0=np.clip(y,0,h-1);y1=np.clip(y+1,0,h-1)
    return (rgb[y0,x%w]*(1-a)+rgb[y0,(x+1)%w]*a)*(1-b)+(rgb[y1,x%w]*(1-a)+rgb[y1,(x+1)%w]*a)*b
def normalized(rgb):
    lum=rgb@np.array([.2126,.7152,.0722])
    cap=max(1e-8,np.percentile(lum,98))
    rgb=rgb*np.minimum(1,cap/np.maximum(lum,1e-8))[:,:,None]
    theta=(np.arange(rgb.shape[0])+.5)*np.pi/rgb.shape[0]
    weight=np.maximum(0,np.cos(theta))*np.sin(theta)
    reference=(rgb*weight[:,None,None]).sum(axis=(0,1))/(weight.sum()*rgb.shape[1])
    return rgb/max(1e-8,reference@np.array([.2126,.7152,.0722]))
def filtered(rgb,r):
    t,p=np.meshgrid((np.arange(H)+.5)*np.pi/H,(np.arange(W)+.5)*2*np.pi/W,indexing="ij")
    n=np.stack((np.sin(t)*np.cos(p),np.cos(t),np.sin(t)*np.sin(p)),axis=-1)
    tangent=np.stack((-np.sin(p),np.zeros_like(p),np.cos(p)),axis=-1)
    bitangent=np.cross(n,tangent)
    acc=np.zeros_like(n);weights=np.zeros((H,W,1))
    a=r*r
    for k in range(N):
        u=(k+.5)/N;v=(k*.61803398875)%1
        cos=np.sqrt((1-u)/(1+(a*a-1)*u));sin=np.sqrt(max(0,1-cos*cos))
        half=n*cos+tangent*(sin*np.cos(2*np.pi*v))+bitangent*(sin*np.sin(2*np.pi*v))
        l=2*cos*half-n
        weight=max(0,2*cos*cos-1)
        acc+=sample(rgb,l)*weight;weights+=weight
    return acc/np.maximum(weights,1e-8)
def main():
    atlas=np.zeros((128,128,4),np.uint8);atlas[:,:,3]=255
    metadata=[]
    for col,asset in enumerate(ASSETS):
        data,url=download(asset);rgb=normalized(decode(data))
        for row,r in enumerate(ROUGHNESS):
            result=filtered(rgb,r)
            assert np.isfinite(result).all()
            # Fixed nonlinear RGB encoding, range 0..4; border wraps longitude.
            tile=np.rint(np.sqrt(np.clip(result/4,0,1))*255).astype(np.uint8)
            tile=np.pad(tile,((0,0),(1,1),(0,0)),mode="wrap")
            tile=np.pad(tile,((1,1),(0,0),(0,0)),mode="edge")
            atlas[row*32:(row+1)*32,col*64:(col+1)*64,:3]=tile
        metadata.append({"asset":asset,"license":"CC0","url":url,"sha256":hashlib.sha256(data).hexdigest()})
    assert atlas[:,:,:3].std()>5
    (ROOT/"specular.rgba").write_bytes(atlas.tobytes())
    (ROOT/"specular-sources.json").write_text(json.dumps({"sources":metadata,"roughness":ROUGHNESS,"samples":N,"layout":"128x128 RGBA, weather columns, roughness rows, sqrt radiance/4"},indent=2)+"\n")
    print("PASS GGX environment atlas",atlas.nbytes,"bytes")
if __name__=="__main__":main()
