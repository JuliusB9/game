import bpy,json,base64
S='kerja/'
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=S+'out/batu1.glb')
o=[x for x in bpy.data.objects if x.type=='MESH'][0]; bpy.context.view_layer.objects.active=o; o.select_set(True)
n=len(o.data.polygons); m=o.modifiers.new('d','DECIMATE'); m.ratio=90/n; bpy.ops.object.modifier_apply(modifier='d'); bpy.ops.object.shade_smooth()
bpy.ops.export_scene.gltf(filepath=S+'out/kerikil.glb',export_format='GLB',use_selection=True,export_materials='NONE',export_animations=False)
b=open(S+'out/kerikil.glb','rb').read(); json.dump({'glb':base64.b64encode(b).decode()},open('../aset/3d/kerikil.json','w')); print('OUT',n,len(o.data.polygons),len(b))
