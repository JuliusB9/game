import bpy,os
S='kerja/'
from PIL import Image,ImageOps
def go(model,name,tris,size=512,grey=.75,scale=1.0,tint=(1,.97,.93),bright=.62):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{S}ph/m/{model}/{model}.gltf')
    o=[x for x in bpy.data.objects if x.type=='MESH'][0]; bpy.context.view_layer.objects.active=o; o.select_set(True)
    n=sum(len(p.vertices)-2 for p in o.data.polygons); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,tris/n); bpy.ops.object.modifier_apply(modifier='d')
    for im in list(bpy.data.images):
        p=bpy.path.abspath(im.filepath)
        if not os.path.exists(p): continue
        a=Image.open(p).convert('RGB').resize((size,size),Image.LANCZOS)
        if 'diff' in p:
            g=ImageOps.grayscale(a).convert('RGB'); a=Image.blend(a,g,grey); r=[c.point(lambda v,k=k:min(255,int(v*k*bright))) for c,k in zip(a.split(),tint)]; a=Image.merge('RGB',r)
        q=f'{S}out/tmp/{name}_{"d" if "diff" in p else "n" if "nor" in p else "a"}.png'; a.save(q); im.filepath=q; im.reload()
    b=o.dimensions; k=scale/max(b); o.scale=[v*k for v in o.scale]; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    me=o.data; zs=[v.co.z for v in me.vertices]; cx=sum(v.co.x for v in me.vertices)/len(zs); cy=sum(v.co.y for v in me.vertices)/len(zs); z0=min(zs)
    for v in me.vertices: v.co.x-=cx; v.co.y-=cy; v.co.z-=z0
    o.name=name; bpy.ops.object.shade_smooth()
    bpy.ops.export_scene.gltf(filepath=f'{S}out/{name}.glb',export_format='GLB',use_selection=True,export_image_format='WEBP',export_image_quality=80,export_animations=False); print('OUT',name,os.path.getsize(f'{S}out/{name}.glb')//1000,'KB',len(o.data.polygons),[round(x,2) for x in o.dimensions])
go('namaqualand_boulder_03','batu1',1400); go('boulder_01','batu2',900); go('namaqualand_boulder_02','batu3',1000); go('rock_face_02','batu4',1500,scale=1); go('dead_tree_trunk_02','kayu',2600,grey=.25,bright=.8,scale=4.05,tint=(1,.95,.88))
