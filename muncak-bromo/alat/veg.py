# render kartu tumbuhan (albedo+alpha) ortografik dari model Poly Haven
import bpy,sys,math,os
from mathutils import Vector
S='kerja/'; 
def run(model,sel,out,w,h,cw,ch,place,rotx=0):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{S}ph/m/{model}/{model}.gltf')
    obs=[o for o in bpy.data.objects if o.type=='MESH']; use=[o for o in obs if any(k in o.name for k in sel)] if sel else obs
    for m in bpy.data.materials: # albedo -> emisi
        nt=m.node_tree; b=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'); o=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL')
        e=nt.nodes.new('ShaderNodeEmission'); src=b.inputs['Base Color'].links; 
        if src: nt.links.new(src[0].from_socket,e.inputs[0])
        a=b.inputs['Alpha'].links; mx=nt.nodes.new('ShaderNodeMixShader'); tr=nt.nodes.new('ShaderNodeBsdfTransparent')
        if a: nt.links.new(a[0].from_socket,mx.inputs[0])
        else: mx.inputs[0].default_value=1
        # sisi bawah/dalam lebih gelap
        nt.links.new(tr.outputs[0],mx.inputs[1]); nt.links.new(e.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],o.inputs['Surface'])
    for o in obs: o.hide_render=True
    import random; random.seed(3); col=bpy.context.collection
    for (i,x,y,s,r,lean) in place:
        q=use[i%len(use)]; c=bpy.data.objects.new('c',q.data); col.objects.link(c); c.location=(x,y,0); c.scale=(s,s,s); c.rotation_euler=(rotx,lean,r)
    sc=bpy.context.scene; cam=bpy.data.cameras.new('k'); cam.type='ORTHO'; cam.ortho_scale=max(cw,ch); co=bpy.data.objects.new('k',cam); col.objects.link(co); co.location=(0,-6,ch/2-.01); co.rotation_euler=(math.pi/2,0,0); sc.camera=co
    sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.cycles.use_denoising=False; sc.render.film_transparent=True; sc.render.resolution_x=w; sc.render.resolution_y=h; sc.view_settings.view_transform='Standard'; sc.render.image_settings.color_mode='RGBA'; sc.cycles.transparent_max_bounces=24; sc.world=bpy.data.worlds.new('w')
    sc.render.filepath=S+'out/'+out+'.png'; bpy.ops.render.render(write_still=True); print('OK',out)
import random; random.seed(int(5)); R=random.uniform
k=sys.argv[1]
if k=='rumput': run('grass_medium_01',['tall','mid'],'k_rumput',1024,512,1.2,.6,[(i,R(-.5,.5),R(-.12,.12),R(1.0,1.75),R(0,6.28),R(-.12,.12)) for i in range(70)])
if k=='rumput2': run('grass_medium_02',['_d','_e','_c'],'k_rumput2',1024,512,1.2,.6,[(i,R(-.45,.45),R(-.1,.1),R(.8,1.35),R(0,6.28),R(-.1,.1)) for i in range(16)])
if k=='pinus': run('pine_sapling_small',['_a'],'k_pinus',512,768,.9,1.35,[(0,0,0,1,0,0)])
if k=='pinus2': run('pine_sapling_small',['_b'],'k_pinus2',512,768,.9,1.35,[(0,0,0,1.2,1.5,0)])
if k=='semak': run('shrub_02',['_a','_c'],'k_semak',768,512,2.4,1.6,[(0,-.2,0,.9,0,0),(1,.3,.1,.85,1,0)])
if k=='semak2': run('shrub_04',[''],'k_semak2',768,512,.6,.4,[(0,-.1,0,1.3,0,0),(0,.1,.05,1.4,1.5,0),(0,0,-.05,1.5,2.7,0)])
