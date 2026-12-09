#!/usr/bin/env python3
"""Fetch licensed, small animated GLBs and enforce mobile geometry / animation limits."""
import json, struct, pathlib, sys, urllib.request, hashlib, time, subprocess, tempfile
out=pathlib.Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
models=(("amazon_milk_frog",800,("idle","walk","eat")),("piranha",1600,("idle","swim","eat")),("chaffinch",1000,("idle","fly","eat")))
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
(out/"CREDITS.txt").write_text("Amazon milk frog, Piranha and Chaffinch by Animundo (animundo.app), CC BY 4.0.\nhttps://animundo.app/animals/amazon_milk_frog/\nhttps://animundo.app/animals/piranha/\nhttps://creativecommons.org/licenses/by/4.0/\nModels scaled and animated in game; source GLBs unchanged.\n")

# Higher-detail rigged cow: optimize offline, never ship the 60k-triangle original.
try:
    with tempfile.TemporaryDirectory() as tmp:
        original=pathlib.Path(tmp)/"cow.glb"
        req=urllib.request.Request("https://vinish-models.pages.dev/farm-animals/dairy-cow.glb",headers={"User-Agent":"Vale asset builder"})
        with urllib.request.urlopen(req,timeout=40) as response: original.write_bytes(response.read(8*1024*1024+1))
        if original.stat().st_size>8*1024*1024: raise RuntimeError("Cow source too large")
        optimized=pathlib.Path(tmp)/"cow_mobile.glb"
        subprocess.run(["blender","-b","-t","2","--python","tools/optimize_rigged_animal.py","--",str(original),str(optimized),"6000"],check=True,timeout=180)
        data=optimized.read_bytes()
        if len(data)>2*1024*1024: raise RuntimeError("Optimized cow too large")
        magic,version,total,size,typ=struct.unpack_from("<4sIIII",data)
        if magic!=b"glTF" or version!=2 or total!=len(data) or typ!=0x4e4f534a: raise RuntimeError("Invalid cow")
        doc=json.loads(data[20:20+size])
        tris=sum(doc["accessors"][p.get("indices",p["attributes"]["POSITION"])]["count"]//3 for mesh in doc["meshes"] for p in mesh["primitives"])
        names=[a.get("name","").lower() for a in doc.get("animations",[])]
        if not 0<tris<=6000 or not doc.get("skins") or not all(any(n in a for a in names) for n in ("idle","walk","graze")):raise RuntimeError(f"Cow rig/animation/budget check failed: {tris}, {names}")
        (out/"dairy_cow.glb").write_bytes(data)
        with (out/"CREDITS.txt").open("a") as f:f.write("\nDairy Cow by vinish.dev (https://vinish.dev/free-3d-models/farm-animals), CC BY 4.0. Mesh decimated; scaled and animated in game.\n")
        print("LICENSED_MODEL_PASS dairy_cow",tris,names,flush=True)
except Exception as exc:
    print("LICENSED_MODEL_UNAVAILABLE dairy_cow",repr(exc),flush=True)
