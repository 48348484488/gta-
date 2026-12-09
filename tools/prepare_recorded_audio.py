#!/usr/bin/env python3
"""Fetch attributed field recordings at build time; decode to bounded mono PCM.
No synthetic fallbacks. Original source links and per-surface license files ship in APK.
"""
import sys, pathlib, urllib.request, urllib.parse, html.parser, tempfile, subprocess, zipfile, array, shutil, time, hashlib
out=pathlib.Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
class Links(html.parser.HTMLParser):
    def __init__(self): super().__init__(); self.links=[]
    def handle_starttag(self,tag,attrs):
        if tag in ("a","audio","source"): self.links.extend(v for k,v in attrs if k in ("href","src","data-src") and v)
def request(url):
    for attempt in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0 Vale da Bruma audio asset builder"}),timeout=45) as response:
                return response.read(120_000_001)
        except Exception:
            if attempt==2: raise
            time.sleep(2)
def fetch(page,filename,dest):
    parser=Links();parser.feed(request(page).decode("utf-8","replace"))
    links=[urllib.parse.urljoin(page,l) for l in parser.links if pathlib.PurePosixPath(urllib.parse.unquote(urllib.parse.urlsplit(l).path)).name.lower()==filename.lower()]
    if not links:
        links=[urllib.parse.urljoin(page,l) for l in parser.links if filename.lower() in urllib.parse.unquote(l).lower()]
    if not links: raise RuntimeError("Missing published file: "+filename+" at "+page)
    data=request(links[0])
    if len(data)>120_000_000:raise RuntimeError("Source exceeds size cap")
    dest.write_bytes(data)
    print("AUDIO_SOURCE",filename,hashlib.sha256(data).hexdigest(),flush=True)
def convert(source,name,seconds,loop=False):
    raw=subprocess.check_output(["ffmpeg","-nostdin","-v","error","-i",str(source),"-t",str(seconds),"-ac","1","-ar","24000","-f","s16le","-"])
    pcm=array.array("h");pcm.frombytes(raw)
    if sys.byteorder!="little":pcm.byteswap()
    if len(pcm)<2400:raise RuntimeError("Too short "+name)
    if loop:
        # Overlap the last and first 250ms; join at the end of the overlap.
        n=min(6000,len(pcm)//8)
        for i in range(n):
            a=i/n;pcm[len(pcm)-n+i]=int(pcm[len(pcm)-n+i]*(1-a)+pcm[i]*a)
        del pcm[:n]
    peak=max(1,max(abs(v) for v in pcm))
    factor=min(3,25000/peak)
    pcm=array.array("h",(int(v*factor) for v in pcm))
    if sys.byteorder!="little":pcm.byteswap()
    (out/(name+".pcm")).write_bytes(pcm.tobytes())
    print("AUDIO_CLIP",name,len(pcm)/24000,flush=True)
with tempfile.TemporaryDirectory() as tmp:
    p=pathlib.Path(tmp)
    rain=p/"rain.ogg";fetch("https://opengameart.org/content/amb-rain-loop-2","amb_rain2.ogg",rain);convert(rain,"rain",40,True)
    for name in ("river","wind"):
        wav=p/(name+".wav");fetch("https://opengameart.org/content/park-ambiences","park_ambience_"+name+".wav",wav);convert(wav,name,40,True)
    try:
        birds=p/"birds.ogg";fetch("https://opengameart.org/content/ambient-bird-sounds","birds-isaiah658.ogg",birds);convert(birds,"birds",40,True)
    except Exception as exc: print("AUDIO_UNAVAILABLE birds",repr(exc),flush=True)
    # Verified original Wikimedia media URLs; license/author in the bundled credits.
    for name,url,seconds,loop in (
        ("cow","https://upload.wikimedia.org/wikipedia/commons/4/48/Mudchute_cow_1.ogg",5,False),
        ("hen","https://upload.wikimedia.org/wikipedia/commons/d/d6/Chickens_demanding_food.ogg",12,False),
        ("frog","https://upload.wikimedia.org/wikipedia/commons/7/7f/Croaking_common_toad_%26_mosquitos.ogv",4,False),
        ("cricket","https://upload.wikimedia.org/wikipedia/commons/b/be/Tree_cricket_chirping.ogv",8,True),
    ):
        try:
            source=p/(name+".media");source.write_bytes(request(url));convert(source,name,seconds,loop)
        except Exception as exc: print("AUDIO_UNAVAILABLE",name,repr(exc),flush=True)
    # Field-recorded door set, recorded by laleksic on a phone, CC0.
    try:
        doorzip=p/"door.zip";fetch("https://opengameart.org/content/various-sound-effects","sounds.zip",doorzip)
        with zipfile.ZipFile(doorzip) as z:
            for name,verb in (("door_open","open"),("door_close","clos")):
                found=[n for n in z.namelist() if n.lower().endswith(".wav") and "door" in pathlib.PurePosixPath(n).name.lower() and verb in pathlib.PurePosixPath(n).name.lower()]
                if not found:raise RuntimeError("Missing recorded "+name+" in "+repr(z.namelist()))
                source=p/(name+".wav");source.write_bytes(z.read(sorted(found)[0]));convert(source,name,3)
    except Exception as exc: print("AUDIO_UNAVAILABLE doors",repr(exc),flush=True)
    try:
        archive=p/"footsteps.zip";fetch("https://opengameart.org/content/footsteps-on-different-surfaces","footsteps.zip",archive)
        with zipfile.ZipFile(archive) as z:
            for surface,folder in enumerate(("gravel","wood","boots","water","grass"),1):
                names=sorted(n for n in z.namelist() if not n.startswith("__MACOSX/") and pathlib.PurePosixPath(n).parent.name==folder and n.lower().endswith(".ogg") and not pathlib.PurePosixPath(n).name.startswith("."))
                if not names:raise RuntimeError("No footstep samples for "+folder)
                credits=[n for n in z.namelist() if pathlib.PurePosixPath(n).parent.name==folder and pathlib.PurePosixPath(n).name.lower()=="license.txt" and not n.startswith("__MACOSX/")]
                if not credits:raise RuntimeError("Missing credits "+folder)
                (out/("credits_"+folder+".txt")).write_bytes(z.read(credits[0]))
                for i in range(4):
                    source=p/"step.ogg";source.write_bytes(z.read(names[i%len(names)]));convert(source,"step%d_%d"%(surface,i),1.5)
    except Exception as exc: print("AUDIO_UNAVAILABLE footsteps",repr(exc),flush=True)
shutil.copyfile("experiments/filament/AUDIO_CREDITS.md",out/"CREDITS.txt")
actual=len(list(out.glob("*.pcm")))
assert all((out/(name+".pcm")).is_file() for name in ("rain","river","wind"))
print("RECORDED_AUDIO_BANK",actual,"/30 clips; PCM mono 24kHz; credits included",flush=True)
