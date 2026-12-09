#!/usr/bin/env python3
"""Generate tangent-space RGB normals from existing height alpha, +V follows OBJ."""
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1]/'assets/materials'
atlas=np.zeros((512,512,4),np.uint8)
for i,name in enumerate(['iron','wood0','wood1','bark']):
    a=np.asarray(Image.open(root/(name+'.png')).convert('RGBA'))
    if a.shape!=(248,248,4):raise ValueError(name)
    h=a[:,:,3].astype(float)/255
    dy,dx=np.gradient(h)
    strength=[2.,3.5,3.5,4.5][i]
    n=np.stack([-dx*strength,dy*strength,np.ones_like(h)],axis=-1)
    n/=np.linalg.norm(n,axis=-1,keepdims=True)
    rgb=np.clip(np.rint(n*127+128),0,255).astype(np.uint8)
    rgba=np.concatenate([rgb,np.full((248,248,1),255,np.uint8)],axis=-1)
    Image.fromarray(rgba,'RGBA').save(root/(name+'-normal.png'))
    tile=np.pad(rgba[::-1],((4,4),(4,4),(0,0)),mode='edge')
    x,y=i%2*256,i//2*256;atlas[y:y+256,x:x+256]=tile
(root/'normal.rgba').write_bytes(atlas.tobytes())
