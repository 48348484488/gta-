#!/usr/bin/env python3
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1]/'assets/materials'
n=248;rng=np.random.default_rng(1632);y,x=np.mgrid[0:n,0:n]/n
wood=np.array(Image.open(root/'wood.png').convert('L').resize((n,n)),float)/255
stone=np.array(Image.open(root/'stone.png').convert('L').resize((n,n)),float)/255
noise=rng.normal(0,.026,(n,n));grain=.5+.5*np.sin(2*np.pi*(y*15+.14*np.sin(x*9+y*4)+.025*np.sin(x*34)))
height=np.clip(.64*wood+.16*grain+.20+noise*.5,0,1)
for name,base,h in [('wood0',[.48,.295,.135],height),('wood1',[.40,.235,.105],np.roll(height,37,axis=0)),('iron',[.22,.245,.235],np.clip(.48+stone*.14+noise,0,1)),('bark',[.27,.18,.12],np.clip(.3*stone+.7*(.5+.5*np.sin(2*np.pi*(x*22+.12*np.sin(y*24)))),0,1))]:
    color=np.clip(np.array(base)[None,None,:]*(.82+.36*h[...,None])+noise[...,None]*.12,0,1)
    rgba=np.concatenate([color,h[...,None]],axis=-1);Image.fromarray(np.round(rgba*255).astype('uint8'),'RGBA').save(root/(name+'.png'))
