#!/usr/bin/env python3
"""Stage licensed animated GLBs for Vale Filament Lab, not the stable GLES2 APK.

Default: validate locally downloaded high-detail files named by --input-dir.
Optional --download-previews: fetch the author's lighter animated models for
pipeline/LOD experiments only; these are NOT the high-detail selections.
No network is needed for local staging. Originals are never overwritten.
"""
import argparse
import hashlib
import json
import pathlib
import shutil
import struct
import tempfile
import urllib.request

CATALOG = {
    "deer": {
        "title": "White-Tailed Buck", "author": "vinish.dev",
        "source": "https://vinish.dev/free-3d-models/deer-elk-and-moose",
        "license": "CC BY 4.0", "rig": "node", "clips": ["idle", "walk", "run"],
        "preview": ("Deer", "https://models.vinish.dev/animals/deer.glb",
                    "https://vinish.dev/free-3d-models/animals")
    },
    "wolf": {
        "title": "Gray Wolf", "author": "vinish.dev",
        "source": "https://vinish.dev/free-3d-models/wolves-and-foxes",
        "license": "CC BY 4.0", "rig": "skin", "clips": ["idle", "walk", "run"],
        "preview": ("Wolf", "https://models.vinish.dev/animals/wolf.glb",
                    "https://vinish.dev/free-3d-models/animals")
    },
    "fox": {
        "title": "Red Fox", "author": "vinish.dev",
        "source": "https://vinish.dev/free-3d-models/wolves-and-foxes",
        "license": "CC BY 4.0", "rig": "skin", "clips": ["idle", "walk", "run"],
        "preview": ("Red Fox", "https://models.vinish.dev/wildlife/fox.glb",
                    "https://vinish.dev/free-3d-models/wildlife")
    },
}
MAX_BYTES = 16 * 1024 * 1024
MAX_TRIS = 110000
LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/"

def inspect(data, rig, required):
    if len(data) < 20 or len(data) > MAX_BYTES:
        raise ValueError("GLB size outside budget")
    magic, version, size = struct.unpack_from("<4sII", data)
    if magic != b"glTF" or version != 2 or size != len(data):
        raise ValueError("invalid GLB 2 header")
    n, kind = struct.unpack_from("<I4s", data, 12)
    if kind != b"JSON" or n % 4 or n > len(data) - 20:
        raise ValueError("invalid JSON chunk")
    doc = json.loads(data[20:20+n].decode("utf-8"))
    if doc.get("asset", {}).get("version") != "2.0":
        raise ValueError("not glTF 2.0")
    if any("uri" in x for x in doc.get("buffers", []) + doc.get("images", [])):
        raise ValueError("GLB must have embedded resources")
    if doc.get("extensionsRequired"):
        raise ValueError("required extensions must be reviewed for Filament 1.56")
    animations = doc.get("animations", [])
    names = [a.get("name", "") for a in animations if a.get("channels")]
    if not all(any(clip == name.casefold() for name in names) for clip in required):
        raise ValueError("missing required animation clips: " + repr(names))
    if rig == "skin" and not (doc.get("skins") and
                             any("skin" in n for n in doc.get("nodes", []))):
        raise ValueError("expected skinned mesh")
    triangles = 0
    accessors = doc.get("accessors", [])
    for mesh in doc.get("meshes", []):
        for p in mesh.get("primitives", []):
            if p.get("mode", 4) != 4:
                raise ValueError("non-triangle primitive")
            accessor = p.get("indices", p.get("attributes", {}).get("POSITION"))
            if accessor is None:
                raise ValueError("missing geometry")
            count = accessors[accessor]["count"]
            if count % 3:
                raise ValueError("invalid triangle count")
            triangles += count // 3
    if not 0 < triangles <= MAX_TRIS:
        raise ValueError("triangle budget exceeded")
    return {"bytes": len(data), "triangles": triangles, "clips": names,
            "skins": len(doc.get("skins", [])), "sha256": hashlib.sha256(data).hexdigest()}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--input-dir", type=pathlib.Path)
    p.add_argument("--download-previews", action="store_true")
    p.add_argument("--output", type=pathlib.Path, default=pathlib.Path("build/filament/fauna"))
    p.add_argument("--species", nargs="+", choices=sorted(CATALOG), default=list(CATALOG))
    args = p.parse_args()
    if bool(args.input_dir) == args.download_previews:
        p.error("choose exactly one of --input-dir or --download-previews")
    if args.output.exists():
        p.error("output already exists; use a new directory to avoid mixing versions")
    args.output.parent.mkdir(parents=True, exist_ok=True)
    if len(set(args.species)) != len(args.species):
        p.error("duplicate species")
    manifest = []
    with tempfile.TemporaryDirectory(dir=args.output.parent) as tmp:
        staged = pathlib.Path(tmp) / "fauna"
        staged.mkdir()
        for species in args.species:
            entry = CATALOG[species]
            title, source, rig = entry["title"], entry["source"], entry["rig"]
            if args.download_previews:
                title, url, source = entry["preview"]
                rig = "node"
                req = urllib.request.Request(url, headers={"User-Agent": "ValeDaBruma-asset-import/1.0"})
                with urllib.request.urlopen(req, timeout=45) as response:
                    data = response.read(MAX_BYTES + 1)
            else:
                with (args.input_dir / (species + ".glb")).open("rb") as f:
                    data = f.read(MAX_BYTES + 1)
            metadata = inspect(data, rig, entry["clips"])
            (staged / (species + ".glb")).write_bytes(data)
            manifest.append(dict(metadata, species=species, title=title,
                                 author=entry["author"], source=source,
                                 license=entry["license"], license_url=LICENSE_URL,
                                 tier="preview" if args.download_previews else "candidate",
                                 rig=rig))
        (staged / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        (staged / "CREDITS.txt").write_text("\n".join(
            '"{}" by {} ({}) — {} ({})'.format(x["title"], x["author"], x["source"],
                x["license"], LICENSE_URL) for x in manifest) + "\n", encoding="utf-8")
        shutil.move(str(staged), str(args.output))
    print(json.dumps(manifest, indent=2))

if __name__ == "__main__":
    main()
