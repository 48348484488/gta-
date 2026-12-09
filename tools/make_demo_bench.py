#!/usr/bin/env python3
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'assets/models';out.mkdir(parents=True,exist_ok=True)
lines=['# Original example asset; meters, Y up','mtllib bench.mtl'];n=0
def beam(x,y,z,w,h,d,mat,tilt=0):
    global n
    b=min(.025,w*.22,d*.22)
    ring=[(-w/2+b,-d/2),(w/2-b,-d/2),(w/2,-d/2+b),(w/2,d/2-b),(w/2-b,d/2),(-w/2+b,d/2),(-w/2,d/2-b),(-w/2,-d/2+b)]
    lines.append('usemtl '+mat)
    for Y in (0,h):
        for X,Z in ring:lines.append(f'v {x+X:.6f} {y+Y:.6f} {z+Z+Y*tilt:.6f}')
    a=[n+i+1 for i in range(16)]
    lines.append('f '+' '.join(map(str,a[:8])));lines.append('f '+' '.join(map(str,a[8:][::-1])))
    for i in range(8):
        j=(i+1)%8;lines.append(f'f {a[i]} {a[i+8]} {a[j+8]} {a[j]}')
    n+=16
for x in (-.72,.72):
    beam(x,-.07,-.18,.085,.53,.09,'iron',.10);beam(x,-.07,.25,.085,.99,.09,'iron',.16);beam(x,.37,.04,.13,.07,.57,'iron');beam(x,.66,.10,.09,.045,.40,'iron')
for i in range(4):beam(0,.44,-.20+i*.126,1.86,.063,.112,'wood'+str(i%2))
for i in range(3):beam(0,.62+i*.115,.25+i*.019,1.86,.095,.065,'wood'+str(i%2))
beam(0,.21,.14,1.52,.065,.065,'iron')
# Unwrap each convex face independently along its two longest coordinate axes.
positions=[]; mapped=[]; uv_count=0
for line in lines:
    parts=line.split()
    if parts[0]=='v':positions.append(tuple(map(float,parts[1:])))
    if parts[0]!='f':mapped.append(line);continue
    ids=list(map(int,parts[1:]));pts=[positions[i-1] for i in ids]
    lo=[min(p[k] for p in pts) for k in range(3)];hi=[max(p[k] for p in pts) for k in range(3)]
    a,b=sorted(range(3),key=lambda k:hi[k]-lo[k],reverse=True)[:2]
    refs=[]
    for i,p in zip(ids,pts):
        u=(p[a]-lo[a])/max(hi[a]-lo[a],1e-8);v=(p[b]-lo[b])/max(hi[b]-lo[b],1e-8)
        uv_count+=1;mapped.append(f'vt {u:.6f} {v:.6f}');refs.append(f'{i}/{uv_count}')
    mapped.append('f '+' '.join(refs))
lines=mapped
(out/'bench.obj').write_text('\n'.join(lines)+'\n');(out/'bench.mtl').write_text('newmtl iron\nKd .21 .23 .22\nmap_Kd iron.png\nnewmtl wood0\nKd .48 .32 .17\nmap_Kd wood0.png\nnewmtl wood1\nKd .43 .28 .145\nmap_Kd wood1.png\n')
