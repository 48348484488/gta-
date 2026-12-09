#!/usr/bin/env python3
"""Prepare a CC0 external conifer and meshoptimizer LODs (development only)."""
import hashlib, json, subprocess, urllib.request, sys, os
from pathlib import Path
from urllib.parse import urlparse
ASSET="pine_tree_01"
USER_AGENT="ValeDaBrumaAssetTools/1.0 (individual development project)"
def get(url,limit=100*1024*1024):
    req=urllib.request.Request(url,headers={"User-Agent":USER_AGENT})
    with urllib.request.urlopen(req,timeout=120) as response:
        data=response.read(limit+1)
    if len(data)>limit: raise RuntimeError("Download exceeds limit")
    return data
def file_record(record, root, name, manifest):
    p=(root/name).resolve()
    if root.resolve() not in p.parents: raise ValueError("Unsafe asset path")
    url=record["url"]; host=urlparse(url).hostname or ""
    if not host.endswith(("polyhaven.org","polyhaven.com")): raise ValueError("Unexpected asset host")
    payload=get(url)
    if "size" in record and isinstance(record["size"],int) and len(payload)!=record["size"]: raise ValueError("Size mismatch "+name)
    if record.get("md5") and hashlib.md5(payload).hexdigest()!=record["md5"]: raise ValueError("Hash mismatch "+name)
    p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(payload)
    manifest.append({"file":name,"url":url,"sha256":hashlib.sha256(payload).hexdigest(),"bytes":len(payload)})
def count(path):
    g=json.loads(path.read_text())
    n=0;v=0
    for m in g["meshes"]:
        for p in m["primitives"]:
            if p.get("mode",4)!=4: raise ValueError("Unexpected primitive")
            v+=g["accessors"][p["attributes"]["POSITION"]]["count"]
            n+=g["accessors"][p["indices"]]["count"]//3 if "indices" in p else g["accessors"][p["attributes"]["POSITION"]]["count"]//3
    return {"triangles":n,"vertices":v,"materials":len(g.get("materials",[]))}
def main():
    root=Path(sys.argv[1]).resolve();root.mkdir(parents=True,exist_ok=True)
    pack=sys.argv[2]
    meta=json.loads(get("https://api.polyhaven.com/files/"+ASSET,2*1024*1024))
    r=meta["gltf"]["1k"]["gltf"]
    src=root/"source";src.mkdir(exist_ok=True)
    name=Path(urlparse(r["url"]).path).name;manifest=[]
    file_record(r,src,name,manifest)
    for rel,record in r.get("include",{}).items():
        file_record(record,src,rel,manifest)
    original=src/name
    counts={"original":count(original)}
    for label,ratio in [("LOD0",.20),("LOD1",.06),("LOD2",.015)]:
        out=root/label;out.mkdir(exist_ok=True)
        dst=out/(ASSET+".gltf")
        subprocess.run([pack,"-i",str(original),"-o",str(dst),"-si",str(ratio),"-sa","-noq","-km"],check=True)
        counts[label]=count(dst)
        assert counts[label]["triangles"]>0
        assert counts[label]["triangles"]<=counts["original"]["triangles"]
    assert counts["LOD2"]["triangles"]<counts["original"]["triangles"],"no simplification"
    report={"asset":ASSET,"license":"CC0","page":"https://polyhaven.com/a/"+ASSET,"tool":"gltfpack 0.25.0 / meshoptimizer","counts":counts,"files":manifest}
    (root/"manifest.json").write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps(counts,indent=2),flush=True)
if __name__=="__main__": main()
