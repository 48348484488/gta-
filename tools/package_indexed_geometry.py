#!/usr/bin/env python3
"""Package verified Meshoptimizer vertex/index streams for Android."""
import hashlib, struct
from pathlib import Path
import sys
root=Path(sys.argv[1] if len(sys.argv)>1 else "build/host")
out=Path(sys.argv[2] if len(sys.argv)>2 else "assets/geometry")
out.mkdir(parents=True,exist_ok=True)
for i in range(5):
    prefix=root/("mesh"+str(i))
    source=prefix.with_suffix(".bin").read_bytes()
    vertices=prefix.with_suffix(".vertices").read_bytes()
    indices=prefix.with_suffix(".indices").read_bytes()
    n=len(source)//28; v=len(vertices)//28
    assert len(source)==n*28 and len(vertices)==v*28 and len(indices)==n*2
    rows=[line.split(",") for line in prefix.with_suffix(".parts").read_text().splitlines()]
    meta=bytearray()
    offset=base=0
    for row in rows:
        first,count,start,unique=map(int,row[:4])
        assert first==offset and start==base and 0<unique<=65536 and count%3==0
        meta.extend(struct.pack(">4I",first,count,start,unique))
        offset+=count;base+=unique
    assert offset==n and base==v
    payload=bytes(meta)+vertices+indices
    header=struct.pack(">4I",0x564d4931,n,v,len(rows))+hashlib.sha256(source).digest()+hashlib.sha256(payload).digest()
    dst=out/("mesh"+str(i)+".vmi")
    dst.write_bytes(header+payload)
    print(dst,len(header+payload),"bytes")
