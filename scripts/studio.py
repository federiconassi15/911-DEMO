"""Blender lighting scene for the standalone model, after check_model.py --save."""
import os,sys,math,bpy
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:]
size=int(args[1]) if len(args)>1 else 1920
samples=int(args[2]) if len(args)>2 else 32
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.samples=samples
s.cycles.use_denoising=False
s.cycles.max_bounces=5
s.cycles.diffuse_bounces=3
s.cycles.glossy_bounces=3
s.cycles.transparent_max_bounces=12
s.render.resolution_x=size
s.render.resolution_y=size*9//16
s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG'
s.render.image_settings.color_mode='RGB'
s.render.filepath='//FED-003-Studio.png'
s.world=bpy.data.worlds.new('Cyclorama')
s.world.use_nodes=True
s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.38,.42,.49,1)
s.world.node_tree.nodes.get('Background').inputs[1].default_value=.56
s.view_settings.view_transform='Khronos PBR Neutral'
s.view_settings.exposure=-1.05
s.cycles.sample_clamp_indirect=3.0
s.cycles.adaptive_threshold=.012
for m in bpy.data.materials:
 if m.name.startswith('Markings') and m.use_nodes:
  b=m.node_tree.nodes.get('Principled BSDF')
  if b:b.inputs['Specular IOR Level'].default_value=.109
# Material work in object coordinates, so moving a wheel or opening a door keeps the weave fixed.
for m in bpy.data.materials:
 if not m.use_nodes:continue
 graph=m.node_tree; nodes=graph.nodes; link=graph.links.new
 bs=nodes.get('Principled BSDF')
 if not bs:continue
 def node(kind,pos):
  n=nodes.new(kind);n.location=pos;return n
 if m.name.startswith('Composite'):
  uv=node('ShaderNodeTexCoord',(-1220,-410))
  rot=node('ShaderNodeVectorRotate',(-1000,-410));rot.inputs['Angle'].default_value=.785
  link(uv.outputs['Object'],rot.inputs['Vector'])
  tex=node('ShaderNodeTexChecker',(-744,-410));tex.inputs['Scale'].default_value=480
  link(rot.outputs['Vector'],tex.inputs['Vector'])
  bump=node('ShaderNodeBump',(-305,-410));bump.inputs['Distance'].default_value=.000062;bump.inputs['Strength'].default_value=.21
  link(tex.outputs['Fac'],bump.inputs['Height']);link(bump.outputs[0],bs.inputs['Normal'])
  bs.inputs['Coat Weight'].default_value=.32;bs.inputs['Coat Roughness'].default_value=.26
 elif m.name.startswith('Paint') and bs.inputs['Roughness'].default_value<.22:
  bs.inputs['Coat Weight'].default_value=.58;bs.inputs['Coat Roughness'].default_value=.087
 elif m.name.startswith(('Road tyre','Paint')) and bs.inputs['Roughness'].default_value>.44:
  coords=node('ShaderNodeTexCoord',(-1020,-400));tex=node('ShaderNodeTexNoise',(-715,-410))
  tex.inputs['Scale'].default_value=1120;tex.inputs['Detail'].default_value=2.
  link(coords.outputs['Object'],tex.inputs['Vector'])
  bump=node('ShaderNodeBump',(-320,-360));bump.inputs['Strength'].default_value=.265;bump.inputs['Distance'].default_value=.000145
  link(tex.outputs['Fac'],bump.inputs['Height']);link(bump.outputs[0],bs.inputs['Normal'])
  if bs.inputs['Roughness'].default_value>.8:bs.inputs['Sheen Weight'].default_value=.17
 elif m.name.startswith(('Signal','Instrument')):
  if bs.inputs['Base Color'].is_linked:link(bs.inputs['Base Color'].links[0].from_socket,bs.inputs['Emission Color'])
  bs.inputs['Emission Strength'].default_value=1.6 if m.name.startswith('Signal') else .68
 elif m.name.startswith('Glazing'):
  bs.inputs['Alpha'].default_value=.63
  bs.inputs['Roughness'].default_value=.125

s.unit_settings.system='METRIC'
studio=bpy.data.collections.new('Studio • Lights and sweep')
s.collection.children.link(studio)
def place(name,data,at,focus):
 obj=bpy.data.objects.new(name,data)
 studio.objects.link(obj)
 obj.location=at
 obj.rotation_euler=(Vector(focus)-Vector(at)).to_track_quat('-Z','Y').to_euler()
 return obj
def area(name,at,power,w,h,color,focus=(0,0,.2)):
 data=bpy.data.lights.new(name,'AREA')
 data.energy=power
 data.shape='RECTANGLE'
 data.size=w
 data.size_y=h
 data.color=color
 return place(name,data,at,focus)
area('01  •  Long key',(-2.2,-2.4,4.35),420,5.8,1.56,(1,.96,.93))
area('02  •  Horizon',(1,2.2,2.55),555,5.6,.64,(.83,.91,1))
area('03  •  Nose strip',(-4.3,.52,1.74),140,2.96,.79,(1,.982,.92))
area('04  •  Tail kicker',(3.7,-1.03,2.82),290,3,.942,(1,.892,.79))
area('05  •  Ceiling',(0,.43,5.38),360,5.98,3.8,(1,1,1))
camera=bpy.data.cameras.new('Studio · 68 mm')
camera.lens=68
s.camera=place('01  •  Front three-quarter',camera,(-6.19,-7.64,2.81),(-.142,0,.696))
for name,at,target,lens in [('02  •  Side',(-.06,-10.15,1.17),(0,0,.71),68),('03  •  Overhead',(.01,-.01,8.52),(0,0,.2),58),('04  •  Cockpit',(.177,-.351,1.008),(-.334,-.343,.815),17),('05  •  Rear',(5.6,-7.21,2.5),(.152,0,.702),65)]:
 cam=bpy.data.cameras.new(name);cam.lens=lens;cam.clip_start=.01
 place(name,cam,at,target)
mesh=bpy.data.meshes.new('Studio floor')
mesh.from_pydata([(-60,-60,-.002),(60,-60,-.002),(60,60,-.002),(-60,60,-.002)],[],[(0,1,2,3)])
obj=bpy.data.objects.new('Floor',mesh);studio.objects.link(obj)
floor=bpy.data.materials.new('Arctic white • satin')
floor.use_nodes=True
bs=floor.node_tree.nodes.get('Principled BSDF')
bs.inputs['Base Color'].default_value=(.73,.793,.899,1)
bs.inputs['Roughness'].default_value=.39
floor.diffuse_color=(.73,.793,.899,1)
obj.data.materials.append(floor)
for o in bpy.context.selected_objects:o.select_set(False)
for screen in bpy.data.screens:
 for a in screen.areas:
  if a.type=='VIEW_3D':
   sp=a.spaces.active
   sp.region_3d.view_perspective='CAMERA'
   sp.overlay.show_overlays=False
   sp.shading.color_type='VERTEX'
   sp.region_3d.view_camera_zoom=8
   sp.clip_start=.004
bpy.ops.file.pack_all()
if '--write' in args:
 s.render.image_settings.color_mode='RGB'
 s.render.filepath='//FED-003-Studio.png'
 s.render.resolution_x=2560;s.render.resolution_y=1440;s.cycles.samples=128
 bpy.ops.wm.save_as_mainfile(filepath=bpy.data.filepath,compress=True)
s.render.resolution_x=size;s.render.resolution_y=size*9//16;s.cycles.samples=samples
s.render.filepath=os.path.abspath(args[0])
bpy.ops.render.render(write_still=True)
