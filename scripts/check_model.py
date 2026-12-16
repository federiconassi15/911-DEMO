"""blender -b --factory-startup -t 2 -P scripts/check_model.py -- path/to/model.glb"""
import bpy,sys,os
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
path=os.path.abspath(sys.argv[sys.argv.index('--')+1])
assert bpy.ops.import_scene.gltf(filepath=path)=={'FINISHED'}
bpy.context.view_layer.update()
objects=[m for m in bpy.context.scene.objects if m.type=='MESH']
assert len(objects)>65
bounds=[m.matrix_world@Vector(c) for m in objects for c in m.bound_box]
dimensions=[max(p[i] for p in bounds)-min(p[i] for p in bounds) for i in range(3)]
print('Assembly envelope in metres',dimensions)
assert 4.50<dimensions[0]<4.65 and 1.99<dimensions[1]<2.09 and 1.36<dimensions[2]<1.46
assert any('crank' in m.name.lower() for m in objects)
assert any('steering' in m.name.lower() for m in objects)
assert any(img.size[0]==1024 and img.size[1]==4096 for img in bpy.data.images)
assert all(m.data.materials for m in objects)
print('Verified',len(objects),'meshes and',sum(len(m.data.polygons) for m in objects),'polygons')
if '--save' in sys.argv:
 bpy.ops.wm.save_as_mainfile(filepath=path[:-4]+'.blend',compress=True)
