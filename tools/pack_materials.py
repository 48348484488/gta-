#!/usr/bin/env python3
import argparse
from pathlib import Path
from PIL import Image
p=argparse.ArgumentParser();p.add_argument('folder',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
channels=[]
for name in ('grass','stone','wood','leaf'):
    with Image.open(a.folder/(name+'.png')) as im:
        if im.size!=(512,512): raise ValueError(f'{name}: expected 512x512')
        channels.append(im.convert('L'))
a.output.write_bytes(Image.merge('RGBA',channels).tobytes())
