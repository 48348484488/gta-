import bpy,sys
source,target,budget=sys.argv[sys.argv.index("--")+1:]
budget=int(budget)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=source)
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
def triangles(o):
    o.data.calc_loop_triangles()
    return len(o.data.loop_triangles)
total=sum(triangles(o) for o in meshes)
if not any(o.type=='ARMATURE' for o in bpy.context.scene.objects):raise RuntimeError("No armature")
ratio=min(1,budget/max(1,total)*.90)
for o in meshes:
    if triangles(o)<30:continue
    bpy.context.view_layer.objects.active=o
    mod=o.modifiers.new("Mobile decimation","DECIMATE")
    mod.ratio=ratio
    # Apply only the decimation; preserve armature, skin weights and actions.
    bpy.ops.object.modifier_move_up(modifier=mod.name) if len(o.modifiers)>1 else None
    bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.export_scene.gltf(filepath=target,export_format='GLB',export_animations=True,export_skins=True,export_apply=False)
print("RIGGED_DECIMATION",total,sum(triangles(o) for o in meshes))
