#!/usr/bin/env python3
"""Experimental Filament bridge: convert exact world triangles to glTF 2.0.
Static geometry only. Encoded material channels become real UVs and PBR materials.
"""
import json,struct,sys
from pathlib import Path
import numpy as np
from PIL import Image
import io
root=Path(sys.argv[1] if len(sys.argv)>1 else "build/host")
out=Path(sys.argv[2] if len(sys.argv)>2 else "build/filament/vale.glb")
out.parent.mkdir(parents=True,exist_ok=True)
compact_wind="--dense-wind" not in sys.argv[3:]
mobile_chunks="--mobile-chunks" in sys.argv[3:]
doc={"asset":{"version":"2.0","generator":"Vale Filament experiment"},"scene":0,"scenes":[{"nodes":[]}],"nodes":[],"meshes":[],"materials":[],"accessors":[],"bufferViews":[],"buffers":[],"images":[],"textures":[],"samplers":[{"magFilter":9729,"minFilter":9729,"wrapS":33071,"wrapT":33071},{"magFilter":9729,"minFilter":9729,"wrapS":10497,"wrapT":10497}]}
if mobile_chunks:
    doc["samplers"][1]["minFilter"]=9987 # seamless detail textures
    doc["samplers"].append({"magFilter":9729,"minFilter":9987,"wrapS":33071,"wrapT":33071})
blob=bytearray()
def view(data,target=None):
    while len(blob)%4:blob.append(0)
    offset=len(blob);blob.extend(data);v={"buffer":0,"byteOffset":offset,"byteLength":len(data)}
    if target:v["target"]=target
    doc["bufferViews"].append(v);return len(doc["bufferViews"])-1
def accessor(a,kind,component=5126,bounds=False,target=34962,normalized=False):
    a=np.ascontiguousarray(a)
    v={"bufferView":view(a.tobytes(),target),"componentType":component,"count":len(a),"type":kind}
    if normalized:v["normalized"]=True
    if bounds:v.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
    doc["accessors"].append(v);return len(doc["accessors"])-1
def texture(name,a=None,repeat=False):
    if a is None:a=np.fromfile(root/(name+".rgba"),np.uint8).reshape(512,512,4)
    if name=="object":
        a[:,:,3]=255
        if mobile_chunks:
            # Slot 3 is the existing cylindrical bark UV atlas. Preserve all other tiles.
            before=a.copy()
            yy,xx=np.mgrid[0:256,0:256].astype(np.float32)
            wave=xx+2.5*np.sin(yy*.037+xx*.041)+1.4*np.sin(yy*.093)
            ridge=.5+.5*np.sin(wave*.64)
            split=np.power(.5+.5*np.sin(wave*1.37+np.sin(yy*.029)),9)
            coarse=.5+.5*np.sin(xx*.091+np.sin(yy*.018)*1.4)
            tint=1+.08*(ridge-.5)+.05*(coarse-.5)-.13*split
            bark=a[256:,256:,:3].astype(np.float32)
            a[256:,256:,:3]=np.rint(np.clip(bark*tint[:,:,None],0,255)).astype(np.uint8)
            assert np.array_equal(a[:256],before[:256]) and np.array_equal(a[256:,:256],before[256:,:256])
            print("BARK_ATLAS PASS other tiles unchanged")
    if mobile_chunks and name=="conifers":
        # Independent tile gutters prevent adjacent species bleeding into mip levels.
        from PIL import Image as PILImage
        padded=np.empty_like(a)
        for tile in range(2):
            region=a[:,tile*256:(tile+1)*256]
            inner=np.asarray(PILImage.fromarray(region).resize((240,496),PILImage.Resampling.LANCZOS))
            padded[:,tile*256:(tile+1)*256]=np.pad(inner,((8,8),(8,8),(0,0)),mode="edge")
        a=padded
    buf=io.BytesIO();Image.fromarray(a).save(buf,format="PNG")
    doc["images"].append({"bufferView":view(buf.getvalue()),"mimeType":"image/png","name":name})
    doc["textures"].append({"sampler":1 if repeat else 2 if mobile_chunks and name=="conifers" else 0,"source":len(doc["images"])-1})
    return len(doc["textures"])-1
objecttex=texture("object");conifertex=texture("conifers")
source_normal=np.fromfile(root/"normal.rgba",np.uint8).reshape(512,512,4)
mr=np.full((512,512,4),255,np.uint8)
mr[:,:,1]=np.clip(source_normal[:,:,3],102,245)
mr[:,:,2]=0
mr[:256,:256,1]=110;mr[:256,:256,2]=184
mrtex=texture("metallic-roughness",mr)
# Reproduce the legacy leafMask alpha test in a texture for glTF alpha-mask materials.
u,v=np.meshgrid((np.arange(512)+.5)/512,(np.arange(512)+.5)/512)
y=v-.5; a=np.abs(y); phase=np.mod(u*3+np.where(y>=0,.16,0),1)
lx=(phase-.55)*3.15-a*1.65;ly=(a-.235)*4.9
pair=1-lx*lx-ly*ly+.055*np.sin(phase*42+a*38)
tip=1-((u-.86)*7.5)**2-(y*6.7)**2
stem=(.019-a)*15
mask=np.maximum(np.maximum(pair,tip),stem)
leaf_rgba=np.full((512,512,4),255,np.uint8)
leaf_rgba[:,:,3]=np.clip(128+mask*512,0,255).astype(np.uint8)
if mobile_chunks:
    # Leaf veins and subtle mottling in the existing alpha texture; no extra lookup.
    alpha=leaf_rgba[:,:,3].copy()
    vein=np.exp(-np.abs(y)*76)
    lateral=np.exp(-np.abs(np.sin((u*3-np.abs(y)*1.2)*np.pi*3))*9)
    mottling=.5+.5*np.sin(u*71+y*48)*np.cos(y*53-u*26)
    tint=np.clip(.91+.04*mottling+.05*vein-.045*lateral,.84,1)
    leaf_rgba[:,:,:3]=np.rint(tint[:,:,None]*np.array([255,255,246])[None,None,:]).astype(np.uint8)
    assert np.array_equal(alpha,leaf_rgba[:,:,3])
    print("LEAF_VEINS PASS original alpha mask retained")
leaftex=texture("procedural-leaf-mask",leaf_rgba)
# Existing seamless surface masks become repeating detail textures, retaining vertex base color.
detail=np.fromfile(root/"detail.rgba",np.uint8).reshape(512,512,4).astype(np.float32)/255
def neutral_detail(name,channel,contrast=.55):
    shade=np.clip(1.-contrast*(1.-channel),.25,1.)
    img=np.full((512,512,4),255,np.uint8)
    img[:,:,:3]=np.round(shade[:,:,None]*255).astype(np.uint8)
    return texture(name,img,repeat=True)
groundtex=neutral_detail("ground-microdetail",detail[:,:,0],.55)
terraintex=groundtex
if mobile_chunks:
    # Bake multiple spatial frequencies into ONE repeating terrain texture.
    # The former ~1.1m tile loses almost all detail in distant mip levels.
    # This 16m tile retains meter-scale mineral/soil structure while also
    # providing fine grain nearby, with the same single texture lookup.
    rng=np.random.default_rng(83129)
    def periodic_field(n):
        grid=rng.random((n,n),dtype=np.float32)
        q=np.arange(512,dtype=np.float32)*n/512
        i=q.astype(np.int32);t=q-i;t=t*t*(3-2*t)
        j=(i+1)%n
        lo=grid[i[:,None],i[None,:]]*(1-t[None,:])+grid[i[:,None],j[None,:]]*t[None,:]
        hi=grid[j[:,None],i[None,:]]*(1-t[None,:])+grid[j[:,None],j[None,:]]*t[None,:]
        return lo*(1-t[:,None])+hi*t[:,None]
    broad=periodic_field(8);mid=periodic_field(32);fine=periodic_field(128)
    mineral=1-np.minimum(1,np.abs(periodic_field(16)-.5)*7)
    pattern=.42*broad+.27*mid+.19*fine+.12*detail[:,:,1]-.09*mineral
    # Preserve average brightness and keep subtle variation rather than black cracks.
    pattern=np.clip(pattern-pattern.mean()+detail[:,:,0].mean(),.18,.88)
    assert np.isfinite(pattern).all() and pattern.std()>.04
    terraintex=neutral_detail("terrain-multiscale-16m",pattern,.55)
    print("TERRAIN_DETAIL_BAKE PASS tile=16m resolution=512 samples_per_pixel=1 std=%.4f"%pattern.std())
rocktex=neutral_detail("rock-microdetail",detail[:,:,1],.56)
if mobile_chunks:
    # Bake weathered timber and coarse handwoven cloth into the existing
    # texture slots. No new texture samples or material passes.
    # The weave uses integer spatial frequencies, so repeat seams match.
    u,v=np.meshgrid(np.arange(512,dtype=np.float32)/512,np.arange(512,dtype=np.float32)/512)
    grain=detail[:,:,2]
    wear=periodic_field(8)
    fissure=np.power(.5+.5*np.sin(2*np.pi*(v*43+.18*np.sin(2*np.pi*u*3)+.09*np.sin(2*np.pi*u*7))),12)
    timber=np.clip(.78*grain+.22*wear-.09*fissure,.10,.92)
    # Alternating warp and weft threads rather than the former grass mask.
    warp=.5+.5*np.cos(2*np.pi*u*64)
    weft=.5+.5*np.cos(2*np.pi*v*64)
    crossing=.5+.5*np.cos(2*np.pi*u*32)*np.cos(2*np.pi*v*32)
    weave=.55+.15*(warp*crossing+weft*(1-crossing))-.16*(1-warp)*(1-weft)
    fabric=np.clip(weave+.14*(periodic_field(16)-.5)+.08*(detail[:,:,0]-.5),.25,.90)
    assert np.isfinite(timber).all() and np.isfinite(fabric).all()
    assert timber.std()>.04 and fabric.std()>.025
    woodtex=neutral_detail("aged-wood-grain",timber,.64)
    clothtex=neutral_detail("coarse-woven-fabric",fabric,.50)
    print("CABIN_TEXTURES PASS aged timber and woven cloth; original texture count")
else:
    woodtex=neutral_detail("wood-grain-detail",detail[:,:,2],.47)
    clothtex=neutral_detail("fabric-detail",detail[:,:,0],.28)
def material(name,rough,metal=0,tex=None,mask=False,mr=None):
    p={"baseColorFactor":[1,1,1,1],"metallicFactor":metal,"roughnessFactor":rough}
    if tex is not None:p["baseColorTexture"]={"index":tex}
    if mr is not None:p.update(metallicRoughnessTexture={"index":mr},roughnessFactor=1.,metallicFactor=1.)
    m={"name":name,"pbrMetallicRoughness":p,"doubleSided":True}
    if mask:m.update(alphaMode="MASK",alphaCutoff=.48)
    doc["materials"].append(m);return len(doc["materials"])-1
plain=material("procedural surfaces",.84)
groundmat=material("terrain microdetail",.86,tex=terraintex)
if mobile_chunks:
    # Terrain grid has upward-facing winding; avoid rasterizing the back faces.
    doc["materials"][groundmat]["doubleSided"]=False
rockmat=material("rock microdetail",.80,tex=rocktex)
woodmat=material("wood grain",.72,tex=woodtex)
clothmat=material("fabric",.93,tex=clothtex)
shrubmat=material("leafy shrub microdetail",.87,tex=groundtex)
cascademat=material("cascade water fallback",.36,tex=rocktex)
metal=material("iron",.43,.72,objecttex,mr=mrtex)
mapped=material("scanned materials",.78,0,objecttex,mr=mrtex)
photo=material("photo conifers",.86,0,conifertex,True)
leaf=material("procedural foliage alpha-mask",.72,0,leaftex,True)
lod_triangles=0;lod_source_triangles=0;lod_nodes=0
lod_draws_before=0;lod_draws_after=0;lod_nodes_before=0
interior_materials={}
interior_triangles=0
interior_material_detail_corners=0
interior_exposure_min=1.
interior_exposure_max=0.
cheap_lod={}
cheap_lod_triangles=0
color_bytes_saved=0
foliage_smoothed_corners=0
bark_smoothed_corners=0
if mobile_chunks:
    import copy
    doc["extensionsUsed"]=["KHR_materials_unlit"]
    for mat in (plain,shrubmat):
        m=copy.deepcopy(doc["materials"][mat])
        m["name"]="vale-far-"+str(mat)
        m["extensions"]={"KHR_materials_unlit":{}}
        m["pbrMetallicRoughness"]["baseColorFactor"]=[1,1,1,1]
        cheap_lod[mat]=len(doc["materials"]);doc["materials"].append(m)
def color_accessor(col):
    if not mobile_chunks:return accessor(col,"VEC3")
    rgba=np.full((len(col),4),255,np.uint8)
    rgba[:,:3]=np.rint(np.clip(col,0,1)*255).astype(np.uint8)
    assert np.max(np.abs(rgba[:,:3].astype(np.float32)/255-col))<=.5/255+1e-6
    return accessor(rgba,"VEC4",5121,normalized=True)
count=0;degenerate=0;unique_total=0;source_total=0;wind_vertices=0;wind_error=0.;morph_bytes=0;static_triangles=0
mesh_count=6 if (root/'mesh5.bin').exists() else 5
canopy_cells=0;canopy_shaded_corners=0;canopy_color_min=1.;canopy_color_max=0.
class CanopyExposure:
    """Offline, area-weighted foliage density. No additional runtime attributes."""
    step=1.5
    def __init__(self):
        entries=[]
        for mesh_id in (1,3):
            a=np.fromfile(root/("mesh%d.bin"%mesh_id),dtype="<f4").reshape(-1,3,7)
            col=a[:,0,3:6];r,g,b=col.T
            leafy=(r>=0)&(r<1.5)&(g>r*1.35)&(g>b*1.45)
            card=(r<-.5)&(r>=-3)
            # Moving foliage or alpha-tested leaf cards; never include rock, wood or flowers.
            pick=(leafy|card)&np.any(a[:,:,6]>0,axis=1)
            p=a[pick,:,:3]
            if not len(p):continue
            area=np.linalg.norm(np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0]),axis=1)*.5
            # Alpha-tested cards cover only part of their bounding polygon.
            area*=np.where(card[pick],.45,1.)
            entries.append((p.mean(axis=1),area))
        centers=np.concatenate([p for p,_ in entries],axis=0)
        areas=np.concatenate([a for _,a in entries])
        self.origin=np.floor(centers.min(axis=0)/self.step).astype(np.int32)-4
        upper=np.ceil(centers.max(axis=0)/self.step).astype(np.int32)+5
        shape=tuple(upper-self.origin)
        assert np.prod(shape)<8000000,shape
        grid=np.zeros(shape,np.float32)
        idx=np.floor(centers/self.step).astype(np.int32)-self.origin
        np.add.at(grid,tuple(idx.T),areas/(self.step*self.step))
        self.cells=int(np.count_nonzero(grid))
        assert self.cells>0 and np.isfinite(grid).all()
        # Separable tent filter to avoid hard density boundaries between voxels.
        for axis in range(3):
            grid=.5*grid+.25*np.roll(grid,1,axis=axis)+.25*np.roll(grid,-1,axis=axis)
        # Approximate sky exposure using foliage directly above the sample.
        self.density=grid
        self.overhead=.50*np.roll(grid,-1,axis=1)+.30*np.roll(grid,-2,axis=1)+.20*np.roll(grid,-3,axis=1)
    def sample(self,p,field):
        q=p/self.step-self.origin-.5
        lo=np.floor(q).astype(np.int32);f=q-lo
        lo=np.clip(lo,0,np.array(field.shape)-2);f=np.clip(f,0,1)
        out=np.zeros(len(p),np.float32)
        for dx in (0,1):
            for dy in (0,1):
                for dz in (0,1):
                    weight=(f[:,0] if dx else 1-f[:,0])*(f[:,1] if dy else 1-f[:,1])*(f[:,2] if dz else 1-f[:,2])
                    out+=weight*field[lo[:,0]+dx,lo[:,1]+dy,lo[:,2]+dz]
        return out
    def shade(self,p):
        local=self.sample(p,self.density);above=self.sample(p,self.overhead)
        # Bounded ambient-cavity approximation: open leaf tips stay bright,
        # inner foliage loses ambient light. Existing PBR still handles sunlight.
        occlusion=1-np.exp(-(.25*local+.8*above))
        return np.clip(1.045-.22*occlusion,.825,1.045)
exposure=CanopyExposure() if mobile_chunks else None
if exposure is not None:canopy_cells=exposure.cells
for i in range(mesh_count):
    a=np.fromfile(root/("mesh%d.bin"%i),dtype="<f4").reshape(-1,3,7)
    assert np.isfinite(a).all()
    pos=a[:,:,:3];raw=a[:,:,3:6]
    cross=np.cross(pos[:,1]-pos[:,0],pos[:,2]-pos[:,0])
    norm=np.linalg.norm(cross,axis=1)
    degenerate+=int(np.count_nonzero(norm<1e-9))
    normals=np.where(norm[:,None]>1e-9,cross/np.maximum(norm[:,None],1e-9),np.array([0,1,0],np.float32))
    c=raw[:,0,0];is_photo=c<-5.5;is_mapped=(c<-3)&~is_photo;is_card=(c<-.5)&~is_mapped&~is_photo
    basic=~(is_photo|is_mapped|is_card)
    wood=basic&(c>5.5);stone=basic&(c>3.5)&~wood;cloth=basic&(c>1.5)&~wood&~stone
    ground=basic&~wood&~stone&~cloth&(i==0)
    # Area-weighted smooth terrain normals, with original world-space vertex positions unchanged.
    if i==0:
        pflat=np.ascontiguousarray(pos.reshape(-1,3))
        _,inv=np.unique(pflat.view(np.dtype((np.void,12))).reshape(-1),return_inverse=True)
        weighted=np.repeat(cross,3,axis=0)
        weighted[weighted[:,1]<0]*=-1
        sums=np.zeros((int(inv.max())+1,3),np.float64);np.add.at(sums,inv,weighted)
        smooth=sums/np.maximum(np.linalg.norm(sums,axis=1,keepdims=True),1e-9)
        normals_per_vertex=smooth[inv].reshape(-1,3,3)
    else:
        normals_per_vertex=np.repeat(normals[:,None,:],3,axis=1)
    # Cascade vertex RGB is a pair of control coordinates, not a display color.
    cascade=np.full(len(a),i==4,dtype=bool)
    shrub=basic&~(wood|stone|cloth|ground)&(i==1)&(raw[:,0,1]>raw[:,0,0]*1.35)&(raw[:,0,1]>raw[:,0,2]*1.45)&~np.any(a[:,:,6]!=0,axis=1)
    if np.any(shrub):
        # Average shared normals within solid green clumps only; preserve mesh positions.
        pp=np.ascontiguousarray(pos[shrub].reshape(-1,3))
        _,ii=np.unique(pp.view(np.dtype((np.void,12))).reshape(-1),return_inverse=True)
        sums=np.zeros((int(ii.max())+1,3),np.float64)
        np.add.at(sums,ii,np.repeat(cross[shrub],3,axis=0))
        sn=sums/np.maximum(np.linalg.norm(sums,axis=1,keepdims=True),1e-9)
        normals_per_vertex[shrub]=sn[ii].reshape(-1,3,3)
    if mobile_chunks and i==1:
        # Smooth connected bark and moving green crowns separately, before sector splits.
        # Keep sharp edges and thin needle cards: never blend opposing normals.
        bark_mask=is_mapped&(np.abs(raw[:,0,2]-3)<.1)
        crown_mask=basic&~(wood|stone|cloth|ground|shrub)&(raw[:,0,1]>raw[:,0,0]*1.35)&(raw[:,0,1]>raw[:,0,2]*1.45)
        for mask_,is_bark in ((bark_mask,True),(crown_mask,False)):
            if not np.any(mask_):continue
            pp=np.ascontiguousarray(pos[mask_].reshape(-1,3))
            _,ii=np.unique(pp.view(np.dtype((np.void,12))).reshape(-1),return_inverse=True)
            face=normals_per_vertex[mask_].reshape(-1,3).copy()
            # Equal-face weights avoid an oversized triangle dominating a small branch.
            sums=np.zeros((int(ii.max())+1,3),np.float64)
            np.add.at(sums,ii,face)
            nn=sums[ii]
            nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-9)
            alignment=np.sum(nn*face,axis=1)
            blend=np.clip((alignment-.45)/.4,0,1)*(.82 if is_bark else .62)
            mixed=face*(1-blend[:,None])+nn*blend[:,None]
            mixed/=np.maximum(np.linalg.norm(mixed,axis=1,keepdims=True),1e-9)
            assert np.isfinite(mixed).all()
            assert np.all(np.sum(mixed*face,axis=1)>=-.0001)
            normals_per_vertex[mask_]=mixed.reshape(-1,3,3)
            changed=int(np.count_nonzero(blend>.05))
            if is_bark:bark_smoothed_corners+=changed
            else:foliage_smoothed_corners+=changed
    groups=[(cascade,cascademat),(shrub,shrubmat),(basic&~(wood|stone|cloth|ground|cascade|shrub),plain),(ground,groundmat),(wood,woodmat),(stone,rockmat),(cloth,clothmat),(is_mapped&(raw[:,0,2]<.5),metal),(is_mapped&(raw[:,0,2]>=.5),mapped),(is_photo,photo),(is_card,leaf)]
    moving=bool(np.any(a[:,:,6]!=0))
    moving_triangle=np.any(a[:,:,6]!=0,axis=1)
    buckets={}
    lod_buckets={}
    work=[]
    for mask,mat in groups:
        if moving and compact_wind:
            work.extend([(mask&~moving_triangle,mat,False),(mask&moving_triangle,mat,True)])
        else:
            work.append((mask,mat,moving))
    if mobile_chunks and i in (0,1,3):
        center=pos.mean(axis=1)
        coords=np.floor(center[:,[0,2]]/(16 if i==3 else 32)).astype(np.int32)
        cells,inverse=np.unique(coords,axis=0,return_inverse=True)
        work=[(mask&(inverse==j),mat,moving,"-%d_%d"%tuple(cell))
              for j,cell in enumerate(cells) for mask,mat,moving in work
              if np.any(mask&(inverse==j))]
    elif mobile_chunks and i==2:
        # Read the floor elevation directly from the shared world generator.
        floor_y=float((root/"cabin-floor.txt").read_text())
        assert np.isfinite(floor_y),"Invalid cabin floor height"
        center=pos.mean(axis=1)
        # Only enclosed surfaces: exterior porch, roof, bench and facade stay outside.
        indoor=(np.abs(center[:,0]+29)<3.85)&(center[:,2]>-.87)&(center[:,2]<4.80)&(center[:,1]>=floor_y-.025)&(center[:,1]<floor_y+2.83)
        assert np.any(indoor) and np.any(~indoor)
        work=[entry for mask,mat,moving in work for entry in ((mask&~indoor,mat,moving,""),(mask&indoor,mat,moving,"-interior")) if np.any(entry[0])]
    else:
        work=[(mask,mat,moving,"") for mask,mat,moving in work]
    for mask,mat,moving,cell in work:
        if not np.any(mask):continue
        p=pos[mask].reshape(-1,3).astype("<f4")
        n=normals_per_vertex[mask].reshape(-1,3).astype("<f4")
        col=raw[mask].reshape(-1,3).copy()
        uv=None
        if mat==cascademat:
            uv=np.stack((col[:,0],p[:,2]),axis=-1)
            foam=np.clip(.32+.55*col[:,1],0,1)[:,None]
            col=np.array([.30,.47,.50])*(1-foam)+np.array([.82,.90,.91])*foam
        elif mat==shrubmat:
            uv=np.stack((p[:,0]*1.7+p[:,1]*.6,p[:,2]*1.7+p[:,1]*.8),axis=-1)
            col*=np.array([1.10,.94,1.13])
        elif mat in (metal,mapped):
            slot=np.floor(col[:,2]+.5)
            uv=np.stack(((slot%2*256+4.5+np.clip(-col[:,0]-4,0,1)*247)/512,(np.floor(slot/2)*256+4.5+np.clip(col[:,1],0,1)*247)/512),axis=-1)
            col[:]=1
            if i in (2,5):
                wood=(slot>=1)&(slot<=2)
                col[wood]=[.72,.57,.43]
        elif mat==photo:
            slot=np.floor(col[:,2]+.5)
            u=np.clip(-col[:,0]-6,0,1);v=np.clip(col[:,1],0,1)
            if mobile_chunks:uv=np.stack(((slot*256+8.5+u*239)/512,(8.5+v*495)/512),axis=-1)
            else:uv=np.stack(((slot*256+.5+u*255)/512,(.5+v*511)/512),axis=-1)
            col[:]=1
        elif mat==leaf:
            uv=np.stack((np.clip(-col[:,0]-1,0,1),np.clip(col[:,1],0,1)),axis=-1)
            tone=np.clip((col[:,2]-.65)/.75,0,1)[:,None]
            col=np.array([.073,.185,.057])*(1-tone)+np.array([.26,.41,.14])*tone
        else:
            r=col[:,0];r-=np.where(r>5.5,6,np.where(r>3.5,4,np.where(r>1.5,2,0)))
            if mat==groundmat:uv=p[:,[0,2]]*(1/16 if mobile_chunks else .9)
            elif mat==rockmat:uv=np.stack(((p[:,0]+p[:,2])*.65,p[:,1]*.8),axis=-1)
            elif mat==woodmat:
                uv=np.stack((p[:,0]*.25+p[:,2]*.19,p[:,1]*1.6+p[:,2]*.47),axis=-1)
                if mobile_chunks and i==2:
                    # Longitudinal grain on horizontal boards; common world
                    # coordinates guarantee continuity across coplanar faces.
                    flat=np.abs(n[:,1])>.85
                    uv[flat]=np.stack((p[flat,2]*.65,p[flat,0]*3.2),axis=-1)
            elif mat==clothmat:
                uv=np.stack((p[:,0]+p[:,1]*.37,p[:,2]+p[:,1]*.69),axis=-1)*(1.5 if mobile_chunks else 3.2)
        # Approximate legacy display-space colors as linear glTF vertex colors.
        col=np.clip(col,0,1)**2.2
        if cell=="-interior":
            # Diffuse aperture contribution baked into vertex colors. This is
            # not a directional sunbeam: it approximates indirect window light.
            window=np.zeros(len(p),np.float32)
            for ax in (-31.43,-26.57):
                d2=(p[:,0]-ax)**2+(p[:,1]-(floor_y+1.72))**2+(p[:,2]-5.08)**2
                window+=1.6/(1.6+d2)
            factor=np.clip(.55+.42*window,.55,.97)
            col*=factor[:,None]
            if mat in (woodmat,clothmat,rockmat):
                # Subtle age variation tied to world position. Keep the
                # original palette; no synthetic paint or polished finish.
                wear=.5+.5*np.sin(p[:,0]*2.1+p[:,2]*1.3)*np.cos(p[:,1]*2.6-p[:,2]*.7)
                if mat==woodmat:shade=.93+.07*wear
                elif mat==clothmat:shade=.91+.09*wear
                else:shade=.85+.15*wear
                col*=shade[:,None]
                interior_material_detail_corners+=len(p)
            interior_exposure_min=min(interior_exposure_min,float(factor.min()))
            interior_exposure_max=max(interior_exposure_max,float(factor.max()))
            interior_triangles+=len(p)//3
        if exposure is not None and i in (1,3):
            src=raw[mask].reshape(-1,3);rr,gg,bb=src.T
            selected=((rr>=0)&(rr<1.5)&(gg>rr*1.35)&(gg>bb*1.45)&(a[mask,:,6].reshape(-1)>0))|(mat==leaf)
            if np.any(selected):
                factors=exposure.shade(p[selected])
                assert np.isfinite(factors).all() and factors.min()>=.824 and factors.max()<=1.046
                col[selected]*=factors[:,None]
                col[selected]=np.clip(col[selected],0,1)
                canopy_shaded_corners+=int(np.count_nonzero(selected))
                canopy_color_min=min(canopy_color_min,float(factors.min()))
                canopy_color_max=max(canopy_color_max,float(factors.max()))
        # Exact attribute deduplication without triangle reorder or quantization.
        flex=a[mask,:,6].reshape(-1,1)
        full=np.ascontiguousarray(np.concatenate([p,n,col.astype("<f4")]+([uv.astype("<f4")] if uv is not None else [])+([flex] if moving else []),axis=1),dtype="<f4")
        key=full.view(np.dtype((np.void,full.shape[1]*4))).reshape(-1)
        _,first,inv=np.unique(key,return_index=True,return_inverse=True)
        unique=full[first]
        assert np.array_equal(unique[inv].view("<u4"),full.view("<u4"))
        source_total+=len(full);unique_total+=len(unique)
        attrs={"POSITION":accessor(unique[:,:3],"VEC3",bounds=True),"NORMAL":accessor(unique[:,3:6],"VEC3"),"COLOR_0":color_accessor(unique[:,6:9])}
        if mobile_chunks:color_bytes_saved+=len(unique)*8
        if uv is not None:attrs["TEXCOORD_0"]=accessor(unique[:,9:11],"VEC2")
        dtype,component=("<u2",5123) if len(unique)<65536 else ("<u4",5125)
        indices=accessor(inv.astype(dtype),"SCALAR",component,target=34963)
        export_mat=mat
        if cell=="-interior":
            if mat not in interior_materials:
                clone=copy.deepcopy(doc["materials"][mat])
                clone["name"]="vale-interior-"+str(mat)
                if mat in (woodmat,clothmat,rockmat):
                    clone["pbrMetallicRoughness"]["roughnessFactor"]={woodmat:.84,clothmat:.97,rockmat:.91}[mat]
                interior_materials[mat]=len(doc["materials"]);doc["materials"].append(clone)
            export_mat=interior_materials[mat]
        primitive={"attributes":attrs,"material":export_mat,"indices":indices,"mode":4}
        if moving:
            x,z=unique[:,0],unique[:,2]
            flex=unique[:,-1]
            px=x*.19+z*.14;pz=x*.12+z*.17
            # Five position-only targets exactly decompose the legacy sinusoidal displacement.
            coeffs=[(.65*flex,0),(.35*flex*np.sin(px),0),(.35*flex*np.cos(px),0),(0,.30*flex*np.sin(pz)),(0,.30*flex*np.cos(pz))]
            targets=[]
            for dx,dz in coeffs:
                delta=np.zeros((len(unique),3),dtype="<f4")
                delta[:,0]=dx;delta[:,2]=dz
                targets.append(delta)
            t=12.7;w=.6
            weights=[w,w*np.cos(t*1.8),w*np.sin(t*1.8),w*np.cos(t*2.2),w*np.sin(t*2.2)]
            recon=sum(d*q for d,q in zip(targets,weights))
            expected=np.stack((flex*w*(.65+.35*np.sin(t*1.8+px)),np.zeros_like(x),flex*w*.30*np.sin(t*2.2+pz)),axis=-1)
            err=float(np.max(np.abs(recon-expected)))
            assert err<1e-4,err
            wind_error=max(wind_error,err);wind_vertices+=int(np.count_nonzero(flex))
            if mobile_chunks:
                # One target instead of five on mobile. Keep the bend envelope and a spatially varied gust.
                # Desktop retains exact five-term decomposition.
                delta=np.zeros((len(unique),3),dtype="<f4")
                delta[:,0]=flex*(.72+.28*np.sin(px))
                delta[:,2]=flex*.30*np.sin(pz)
                targets=[delta]
            primitive["targets"]=[{"POSITION":accessor(delta,"VEC3",bounds=True)} for delta in targets]
            morph_bytes+=sum(delta.nbytes for delta in targets)
        else:
            static_triangles+=len(p)//3
        buckets.setdefault((moving,cell),[]).append(primitive)
        count+=len(p)//3
        if mobile_chunks and i==1:
            # Reuse high-detail vertex attributes, including UVs. Far LOD is static.
            # Merge nearby vertices only within a coarse color band to preserve trunks vs leaves.
            low={k:v for k,v in primitive.items() if k!="targets"}
            original=inv.reshape(-1,3)
            simplified=original
            if mat in (plain,shrubmat) and len(original)>=32:
                points=unique[:,:3]
                bins=np.concatenate([np.floor(points/.42).astype(np.int32),
                    np.floor(unique[:,6:9]*12).astype(np.int32)],axis=1)
                _,members=np.unique(bins,axis=0,return_inverse=True)
                nbin=int(members.max())+1
                totals=np.zeros((nbin,3),np.float64);np.add.at(totals,members,points)
                centers=totals/np.bincount(members)[:,None]
                errors=np.sum((points-centers[members])**2,axis=1)
                # Deterministic nearest representative per cluster.
                order=np.lexsort((np.arange(len(points)),errors,members))
                keys,first_idx=np.unique(members[order],return_index=True)
                representative=np.empty(nbin,np.int64);representative[keys]=order[first_idx]
                candidate=representative[members][original]
                valid=(candidate[:,0]!=candidate[:,1])&(candidate[:,1]!=candidate[:,2])&(candidate[:,2]!=candidate[:,0])
                candidate=candidate[valid]
                if len(candidate):
                    q=points[candidate]
                    candidate=candidate[np.linalg.norm(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]),axis=1)>1e-7]
                if len(candidate):
                    _,first_idx=np.unique(np.sort(candidate,axis=1),axis=0,return_index=True)
                    candidate=candidate[np.sort(first_idx)]
                if 0<len(candidate)<len(original)*.9:
                    simplified=candidate
                    low["indices"]=accessor(simplified.reshape(-1).astype(dtype),"SCALAR",component,target=34963)
            if mat in cheap_lod:
                low["material"]=cheap_lod[mat]
                cheap_lod_triangles+=len(simplified)
            lod_source_triangles+=len(original);lod_triangles+=len(simplified)
            # Far geometry has no animation. Static and formerly animated primitives
            # can share a draw if they use identical material and attribute layout.
            lod_buckets.setdefault((cell,low["material"],uv is not None),[]).append((low,unique,simplified))
            lod_draws_before+=1
    for (animated,cell),primitives in buckets.items():
        if not primitives:continue
        name="cabin-door" if i==5 else "cascade" if i==4 else "world"+str(i)+("-wind" if animated else "-static")+cell
        mesh={"name":name,"primitives":primitives}
        if animated:mesh["weights"]=[0.]*(1 if mobile_chunks else 5)
        mi=len(doc["meshes"]);doc["meshes"].append(mesh)
        ni=len(doc["nodes"]);doc["nodes"].append({"name":name,"mesh":mi});doc["scenes"][0]["nodes"].append(ni)
    if mobile_chunks and i==1:
        lod_nodes_before=len(buckets)
        low_sectors={}
        for (cell,mat,has_uv),parts in lod_buckets.items():
            if len(parts)==1:
                low_sectors.setdefault(cell,[]).append(parts[0][0])
                continue
            # Compact only referenced vertices, keeping all position, normal, color,
            # UV attributes and triangle winding intact. No new approximation.
            vertices=[];indices=[];offset=0
            for original,unique,simplified in parts:
                flat=simplified.reshape(-1)
                used,inv=np.unique(flat,return_inverse=True)
                selected=unique[used,:(11 if has_uv else 9)]
                assert np.array_equal(selected[inv],unique[flat,:(11 if has_uv else 9)])
                vertices.append(selected);indices.append(inv+offset);offset+=len(selected)
            combined=np.concatenate(vertices,axis=0)
            index=np.concatenate(indices)
            dtype,component=("<u2",5123) if len(combined)<65536 else ("<u4",5125)
            attrs={"POSITION":accessor(combined[:,:3],"VEC3",bounds=True),
                   "NORMAL":accessor(combined[:,3:6],"VEC3"),
                   "COLOR_0":color_accessor(combined[:,6:9])}
            if has_uv:attrs["TEXCOORD_0"]=accessor(combined[:,9:11],"VEC2")
            merged={"attributes":attrs,"material":mat,"indices":accessor(index.astype(dtype),"SCALAR",component,target=34963),"mode":4}
            assert len(index)==sum(p[2].size for p in parts)
            low_sectors.setdefault(cell,[]).append(merged)
        for cell,primitives in low_sectors.items():
            low_name="world1-static"+cell+"-lod"
            mi=len(doc["meshes"]);doc["meshes"].append({"name":low_name,"primitives":primitives})
            ni=len(doc["nodes"]);doc["nodes"].append({"name":low_name,"mesh":mi});doc["scenes"][0]["nodes"].append(ni)
            lod_nodes+=1;lod_draws_after+=len(primitives)
        assert lod_draws_after<=lod_draws_before and lod_nodes<=lod_nodes_before
        assert sum(doc["accessors"][p["indices"]]["count"]//3 for ps in low_sectors.values() for p in ps)==lod_triangles
if mobile_chunks:
    assert interior_material_detail_corners>0
    print("CABIN_SURFACES PASS detailed corners=%d; unchanged topology"%interior_material_detail_corners)
    assert interior_triangles>0 and interior_exposure_min<interior_exposure_max and len(interior_materials)>0
    print("INTERIOR_BAKE PASS triangles=%d materials=%d exposure=%.3f..%.3f"%(interior_triangles,len(interior_materials),interior_exposure_min,interior_exposure_max))
    assert canopy_cells>0 and canopy_shaded_corners>0 and canopy_color_min<.99 and canopy_color_max>1
    print("CANOPY_EXPOSURE PASS cells=%d corners=%d factors=%.4f..%.4f"%(canopy_cells,canopy_shaded_corners,canopy_color_min,canopy_color_max))
    assert bark_smoothed_corners>0 and foliage_smoothed_corners>0
    print("TREE_NORMALS PASS bark=%d foliage=%d"%(bark_smoothed_corners,foliage_smoothed_corners))
    assert lod_nodes>0 and 0<lod_triangles<lod_source_triangles,(lod_nodes,lod_triangles,lod_source_triangles)
while len(blob)%4:blob.append(0)
doc["buffers"]=[{"byteLength":len(blob)}]
j=json.dumps(doc,separators=(",",":")).encode();j+=b" "*((-len(j))%4)
out.write_bytes(struct.pack("<III",0x46546c67,2,12+8+len(j)+8+len(blob))+struct.pack("<I4s",len(j),b"JSON")+j+struct.pack("<I4s",len(blob),b"BIN\0")+blob)
assert count==sum((root/("mesh%d.bin"%i)).stat().st_size//84 for i in range(mesh_count))
report={"triangles":count,"degenerate_triangles":degenerate,"bytes":out.stat().st_size,"materials":len(doc["materials"]),"source_vertices":source_total,"unique_vertices":unique_total,"wind_vertices":wind_vertices,"desktop_wind_decomposition_error_m":wind_error,"mobile_wind_approximation":mobile_chunks,"morph_payload_bytes":morph_bytes,"static_triangles_without_morphs":static_triangles,"compact_wind":compact_wind,"mobile_chunks":mobile_chunks,"renderable_nodes":len(doc["nodes"]),"lod_nodes":lod_nodes,"lod_nodes_before_batching":lod_nodes_before,"lod_draws_before_batching":lod_draws_before,"lod_draws_after_batching":lod_draws_after,"lod_source_triangles":lod_source_triangles,"lod_triangles":lod_triangles,"unlit_lod_triangles":cheap_lod_triangles,"color_attribute_bytes_saved":color_bytes_saved,"interior_triangles":interior_triangles,"interior_material_detail_corners":interior_material_detail_corners,"interior_materials":len(interior_materials),"interior_exposure_min":interior_exposure_min,"interior_exposure_max":interior_exposure_max,"canopy_density_cells":canopy_cells,"canopy_shaded_corners":canopy_shaded_corners,"canopy_color_factor_min":canopy_color_min,"canopy_color_factor_max":canopy_color_max,"bark_smoothed_corners":bark_smoothed_corners,"foliage_smoothed_corners":foliage_smoothed_corners,"limitations":["static geometry only","approximate vertex colors","procedural leaf alpha approximated with texture; wind uses position morphs, normals remain static","no water, weather, gameplay or lighting parity"]}
out.with_suffix(".json").write_text(json.dumps(report,indent=2));print(json.dumps(report))
