"""Deterministic pixel retouch of the extracted Adrian candidate. Pillow only.
Input is the original 46-entry atlas. Outputs same metadata, repaired PNGs.
Hidden surfaces are approximated from neighboring cloth; not new authored art.
"""
import base64, io, json, sys
from pathlib import Path
from PIL import Image, ImageDraw

N = Image.Resampling.NEAREST

def decode(t):
    im=Image.open(io.BytesIO(base64.b64decode(t['src'].split(',')[1]))).convert('RGBA')
    assert im.size==(t['w'],t['h']) and im.width%2==im.height%2==0
    return im.resize((im.width//2,im.height//2),N)

def encode(im):
    b=io.BytesIO(); im.resize((im.width*2,im.height*2),N).save(b,format='PNG',optimize=True)
    return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()

def skin(p):
    r,g,b,a=p; return a and r>g*1.1 and g>b*1.07 and r>b*1.3

def denim(p):
    r,g,b,a=p; return a and b>r*1.12 and b>g*1.03

def repair(atlas):
    originals={k:decode(atlas[k]) for k in ('Storso','Spelvis','Sthigh','Supper','Slower','Shand','Ftorso','Fpelvis','Bpelvis')}
    fixed={}
    # Side shirt: trace the back edge and preserve visible chest; fill the occluded
    # fabric from the front garment, horizontally compressed, with a dark seam.
    t=originals['Storso'].copy(); f=originals['Ftorso'];
    for y in range(7,45):
        left=4 if y<14 else 3 if y<27 else 4 if y<37 else 5
        right=max(x for x in range(t.width) if t.getpixel((x,y))[3])
        row=[x for x in range(left,right+1) if t.getpixel((x,y))[3] and not skin(t.getpixel((x,y))) and min(t.getpixel((x,y))[:3])>85]
        start=min(row) if row else right-2
        fy=min(f.height-2,y)
        for x in range(t.width):
            if x<left or x>right: t.putpixel((x,y),(0,0,0,0)); continue
            p=t.getpixel((x,y))
            if x<start or skin(p) or not p[3]:
                sx=11+round((x-left)*11/max(1,right-left)); c=f.getpixel((sx,fy));
                if not c[3] or skin(c): c=f.getpixel((17,min(f.height-3,max(16,fy))))
                shade=.63 if x==left or x==right else .83 if x==left+1 else .95
                t.putpixel((x,y),tuple(round(v*shade) for v in c[:3])+(255,))
    for x in range(t.width):
        if t.getpixel((x,45))[3]: t.putpixel((x,45),(0,0,0,0))
    fixed['Storso']=t
    # Side waistband: replace the entire occluded belt area with the same belt
    # sampled from the clean front-center. Denim is sampled from the side leg.
    p=originals['Spelvis'].copy(); f=originals['Fpelvis']; thigh=originals['Sthigh'];
    for y in range(1,33):
        row=[x for x in range(p.width) if p.getpixel((x,y))[3]]
        if not row: continue
        lo,hi=min(row),max(row)
        if y<=6:
            for x in row:
                sx=11+round((x-lo)*17/max(1,hi-lo)); c=f.getpixel((sx,min(y,8)))
                p.putpixel((x,y),c if c[3] else (42,34,31,255))
        else:
            for x in row:
                c=p.getpixel((x,y))
                if 7<=y<=25 and 5<=x<=21:
                    sx=6+round((x-5)*17/16); sy=min(37,12+y//2)
                    q=thigh.getpixel((sx,sy));p.putpixel((x,y),q if denim(q) else (40,52,72,255))
                elif skin(c): p.putpixel((x,y),(38,46,60,255))
    fixed['Spelvis']=p
    # Hand overlaps the thigh at its top. Reuse aligned rows from below.
    t=originals['Sthigh'].copy()
    for y in range(1,8):
        for x in range(t.width):
            c=t.getpixel((x,y))
            if c[3] and 9<=x<=22 and not denim(c):
                q=t.getpixel((x,10+y));t.putpixel((x,y),q if denim(q) else (36,48,65,255))
    fixed['Sthigh']=t
    # Retain contiguous warm arm silhouette and one outline pixel, removing shirt/denim halos.
    for k in ('Supper','Slower','Shand'):
        im=originals[k].copy()
        for y in range(im.height):
            xs=[x for x in range(im.width) if skin(im.getpixel((x,y)))]
            for x in range(im.width):
                p=im.getpixel((x,y))
                if not p[3]: continue
                if not xs or x<min(xs)-1 or x>max(xs)+1 or denim(p): im.putpixel((x,y),(0,0,0,0))
                elif not skin(p): im.putpixel((x,y),(53,31,23,255))
        fixed[k]=im
    # Frontal/rear pelvis: remove hand fragments outside the jeans; preserve the belt.
    for k in ('Fpelvis','Bpelvis'):
        im=originals[k].copy()
        for y in range(1,27):
            for x in range(im.width):
                p=im.getpixel((x,y))
                if p[3] and (x<5 or x>33) and (skin(p) or not denim(p) and y>=10):im.putpixel((x,y),(0,0,0,0))
        fixed[k]=im
    for k,im in fixed.items(): atlas[k]['src']=encode(im)
    return fixed

if __name__=='__main__':
    a=json.loads(Path(sys.argv[1]).read_text());fixed=repair(a)
    Path(sys.argv[2]).write_text(json.dumps(a,separators=(',',':')))
    print('Repaired:', ', '.join(fixed))
