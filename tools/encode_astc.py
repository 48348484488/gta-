#!/usr/bin/env python3
"""Encode static material atlases with Arm astcenc and check decoded quality."""
import json, hashlib, subprocess, tempfile, math, sys
from pathlib import Path
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]/"assets/materials"
SPECS=[("object",512,6,30.),("normal",512,4,33.),("specular",128,4,32.)]
def validate_astc(data,n,b):
    assert data[:4]==bytes([0x13,0xab,0xa1,0x5c])
    assert data[4:7]==bytes([b,b,1])
    assert [int.from_bytes(data[i:i+3],"little") for i in (7,10,13)]==[n,n,1]
    assert len(data)==16+16*math.ceil(n/b)**2
def main():
    enc=sys.argv[1] if len(sys.argv)>1 else "astcenc"
    preview=Path(sys.argv[2]) if len(sys.argv)>2 else None
    if preview is not None: preview.mkdir(parents=True,exist_ok=True)
    report=[]
    with tempfile.TemporaryDirectory() as tmp:
        temp=Path(tmp)
        for name,n,b,min_psnr in SPECS:
            raw=(ROOT/(name+".rgba")).read_bytes()
            assert len(raw)==n*n*4
            image=Image.frombytes("RGBA",(n,n),raw)
            src=temp/(name+".png");dst=temp/(name+".astc");decoded=temp/(name+"-decoded.png")
            image.save(src)
            subprocess.run([enc,"-cl",str(src),str(dst),f"{b}x{b}","-thorough"],check=True)
            data=dst.read_bytes();validate_astc(data,n,b)
            subprocess.run([enc,"-dl",str(dst),str(decoded)],check=True)
            a=np.asarray(image,dtype=np.float32)
            q=np.asarray(Image.open(decoded).convert("RGBA"),dtype=np.float32)
            mse=np.mean((a-q)**2);psnr=10*math.log10(255**2/max(mse,1e-12))
            alpha_mae=float(np.mean(abs(a[:,:,3]-q[:,:,3])))
            print(name,"PSNR",round(psnr,2),"alpha MAE",round(alpha_mae,3),"payload",len(data)-16,flush=True)
            assert psnr>=min_psnr,(name,psnr)
            assert alpha_mae<=4.0,(name,alpha_mae)
            if preview is not None: (preview/(name+".rgba")).write_bytes(q.astype(np.uint8).tobytes())
            (ROOT/(name+".astc")).write_bytes(data)
            report.append({"name":name,"size":n,"block":b,"raw_bytes":len(raw),"compressed_payload":len(data)-16,"psnr_db":psnr,"alpha_mae":alpha_mae,"raw_sha256":hashlib.sha256(raw).hexdigest(),"astc_sha256":hashlib.sha256(data).hexdigest()})
        (ROOT/"astc-report.json").write_text(json.dumps(report,indent=2)+"\n")
    print("PASS ASTC payload, decode, and quality gates")
if __name__=="__main__":main()
