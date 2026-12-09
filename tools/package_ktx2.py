#!/usr/bin/env python3
"""Wrap already validated ASTC blocks in KTX2 without re-encoding."""
import hashlib,json,struct,subprocess,sys,tempfile
from pathlib import Path
root=Path(__file__).resolve().parents[1]/"assets/materials"
ktx=sys.argv[1] if len(sys.argv)>1 else "ktx"
report=[]
with tempfile.TemporaryDirectory() as tmp:
    for name,n,b,fmt in [("object",512,6,165),("normal",512,4,157),("specular",128,4,157)]:
        original=(root/(name+".astc")).read_bytes()
        assert original[:7]==bytes([0x13,0xab,0xa1,0x5c,b,b,1])
        blocks=original[16:]
        assert len(blocks)==((n+b-1)//b)**2*16
        raw=Path(tmp)/(name+".raw");raw.write_bytes(blocks)
        target=root/(name+".ktx2")
        subprocess.run([ktx,"create","--raw","--format",f"VK_FORMAT_ASTC_{b}x{b}_UNORM_BLOCK","--width",str(n),"--height",str(n),str(raw),str(target)],check=True)
        subprocess.run([ktx,"validate",str(target)],check=True)
        data=target.read_bytes()
        assert data[:12]==bytes.fromhex("ab4b5458203230bb0d0a1a0a")
        assert struct.unpack_from("<9I",data,12)==(fmt,1,n,n,0,0,1,1,0)
        offset,size,uncompressed=struct.unpack_from("<3Q",data,80)
        assert size==uncompressed==len(blocks)
        assert data[offset:offset+size]==blocks,"ASTC blocks altered"
        report.append({"name":name,"astc_bytes":len(original),"ktx2_bytes":len(data),"gpu_bytes":len(blocks),"payload_sha256":hashlib.sha256(blocks).hexdigest()})
        print(name,"KTX2 PASS identical GPU blocks",size,flush=True)
(root/"ktx2-report.json").write_text(json.dumps(report,indent=2)+"\n")
