#!/usr/bin/env python3
"""Fetch licensed, small animated GLBs and enforce mobile geometry / animation limits."""
import json, struct, pathlib, sys, urllib.request, hashlib, time
out=pathlib.Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
models=(("amazon_milk_frog",800,("idle","walk","eat")),("piranha",1600,("idle","swim","eat")))
for name,budget,required in models:
    url=f"https://animundo.app/animals/{name}/{name}.glb"
    for attempt in range(3):
        try:
            req=urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 Vale da Bruma asset builder"})
            with urllib.request.urlopen(req,timeout=40) as response: data=response.read(2*1024*1024+1)
            break
        except Exception:
            if attempt==2:raise
            time.sleep(2)
    if len(data)>2*1024*1024 or len(data)<20:raise RuntimeError(name+" invalid size")
    magic,version,total,size,typ=struct.unpack_from("<4sIIII",data)
    if magic!=b"glTF" or version!=2 or total!=len(data) or typ!=0x4e4f534a:raise RuntimeError(name+" invalid GLB")
    doc=json.loads(data[20:20+size])
    if any("uri" in b for b in doc.get("buffers",[])) or any("uri" in i for i in doc.get("images",[])):raise RuntimeError("External GLB resources")
    triangles=0
    for mesh in doc["meshes"]:
        for p in mesh["primitives"]:
            if p.get("mode",4)!=4:raise RuntimeError("Non-triangle primitive")
            count=doc["accessors"][p.get("indices",p["attributes"]["POSITION"])]["count"]
            triangles+=count//3
    names=[a.get("name","").lower() for a in doc.get("animations",[])]
    if triangles>budget or triangles<=0 or not doc.get("skins") or not all(any(r in n for n in names) for r in required):raise RuntimeError(f"{name} unexpected topology/rig/animations {triangles} {names}")
    (out/(name+".glb")).write_bytes(data)
    print("LICENSED_MODEL_PASS",name,"triangles",triangles,"animations",names,"sha256",hashlib.sha256(data).hexdigest())
(out/"CREDITS.txt").write_text("Amazon milk frog and Piranha by Animundo (animundo.app), CC BY 4.0.\nhttps://animundo.app/animals/amazon_milk_frog/\nhttps://animundo.app/animals/piranha/\nhttps://creativecommons.org/licenses/by/4.0/\nModels scaled and animated in game; source GLBs unchanged.\n")
