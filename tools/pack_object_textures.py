#!/usr/bin/env python3
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1]/'assets/materials'
atlas=np.zeros((512,512,4),np.uint8)
for i,name in enumerate(['iron','wood0','wood1','bark']):
    im=Image.open(root/(name+'.png')).convert('RGBA')
    if im.size!=(248,248):raise ValueError(f'{name}: expected 248x248')
    tile=np.pad(np.asarray(im)[::-1],((4,4),(4,4),(0,0)),mode='edge')
    x,y=i%2*256,i//2*256;atlas[y:y+256,x:x+256]=tile
(root/'object.rgba').write_bytes(atlas.tobytes())
