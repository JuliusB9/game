import bpy,sys,os,math,json,numpy as np
from mathutils import Matrix,Vector,Quaternion
from PIL import Image
RB='kerja/rb/raw/'; OUT='kerja/out/'
TMP=OUT+'tmp/'; os.makedirs(TMP,exist_ok=True)
def rst(): bpy.ops.wm.read_factory_settings(use_empty=True)
def sm(n): return n.replace('Bip01 ','').replace('horse ','').replace(' ','_')
FACE=['Eye','Jaw','Lip','Tongue','Mouth','Masseter','Caninus','Cheek','Eyebrow','Nose','Ear','Xtra']
def tex(src,dst,size,mode='RGB',f=None):
    a=Image.open(src); a=a.convert(mode); a=a.resize((size,size),Image.LANCZOS)
    if f: a=f(a)
    a.save(dst); return bpy.data.images.load(dst)
def material(m,base,size,alpha=False,rough=.85,tint=None):
    m.use_nodes=True; nt=m.node_tree; nt.nodes.clear()
    out=nt.nodes.new('ShaderNodeOutputMaterial'); b=nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(b.outputs[0],out.inputs[0])
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=0
    t=nt.nodes.new('ShaderNodeTexImage'); t.image=tex(base+'_color.tga',TMP+m.name+'_c.png',size,'RGBA' if alpha else 'RGB',tint)
    nt.links.new(t.outputs[0],b.inputs['Base Color'])
    if alpha: nt.links.new(t.outputs[1],b.inputs['Alpha'])
    if os.path.exists(base+'_normal.tga') and not alpha:
        n=nt.nodes.new('ShaderNodeTexImage'); n.image=tex(base+'_normal.tga',TMP+m.name+'_n.png',size); n.image.colorspace_settings.name='Non-Color'
        k=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(n.outputs[0],k.inputs['Color']); nt.links.new(k.outputs[0],b.inputs['Normal'])
def load(path): 
    before=set(bpy.data.objects); bpy.ops.import_scene.fbx(filepath=path); return [o for o in bpy.data.objects if o not in before]
def dropbones(arm,mesh,keep):
    # weight -> nearest kept ancestor
    par={}
    for b in arm.data.bones:
        p=b
        while p and not keep(p.name): p=p.parent
        par[b.name]=p.name if p else None
    names=[g.name for g in mesh.vertex_groups]; n=len(mesh.data.vertices)
    W={}
    for v in mesh.data.vertices:
        for g in v.groups:
            t=par.get(names[g.group]); 
            if t: W.setdefault(t,{}); W[t][v.index]=W[t].get(v.index,0)+g.weight
    mesh.vertex_groups.clear()
    for t,d in W.items():
        g=mesh.vertex_groups.new(name=t)
        for i,w in d.items(): g.add([i],w,'REPLACE')
    bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='EDIT')
    for e in list(arm.data.edit_bones):
        if not keep(e.name): arm.data.edit_bones.remove(e)
    bpy.ops.object.mode_set(mode='OBJECT')
def rename(arm,mesh):
    for b in arm.data.bones: b.name=sm(b.name)
    for g in mesh.vertex_groups: g.name=sm(g.name)
def export(path,anim=False):
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_image_format='WEBP',export_image_quality=82,export_animations=anim,
        export_animation_mode='ACTIONS',export_force_sampling=True,export_optimize_animation_size=True,export_skins=True,export_def_bones=False,export_yup=True,export_tangents=False,export_morph=False)
    print('OUT',path,round(os.path.getsize(path)/1e6,2),'MB')
def avatar(kind,name,size,rat=1,tints={},props=None,fingers=True):
    rst(); d=RB+kind+name+'/'; new=load(d+'Export/'+name+'.fbx')
    arm=[o for o in new if o.type=='ARMATURE'][0]; mesh=[o for o in new if o.type=='MESH'][0]
    for o in new:
        if o.type=='EMPTY': bpy.data.objects.remove(o)
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    arm.animation_data_clear()
    for pb in arm.pose.bones: pb.matrix_basis=Matrix()
    def keep(n):
        if any(f in n for f in FACE): return False
        if 'Finger' in n and not fingers: return False
        if 'Finger' in n and n[-2:] in ('02','12','22','32','42') : return False
        return True
    dropbones(arm,mesh,keep); rename(arm,mesh)
    td=d+'Textures/'; 
    for m in mesh.data.materials:
        stem=m.name.split('.')[0]
        cand=[f[:-10] for f in os.listdir(td) if f.endswith('_color.tga')]
        pick=next((c for c in cand if c==stem),None)
        if kind=='': pick={'main':'horse_brown','reins':'horse_reins'}.get(stem,next((c for c in cand if 'saddle' in c),cand[0]))
        if kind=='' and pick=='horse_brown': pick=next(c for c in cand if 'reins' not in c)
        s=size//2 if ('opacity' in stem or 'reins' in (pick or '')) else size
        material(m,td+pick,s,alpha=('opacity' in stem or 'reins' in pick),rough=.62 if 'head' in stem else (.7 if kind=='' else .88),tint=tints.get(stem.split('_')[-1]))
    if rat<1:
        md=mesh.modifiers.new('d','DECIMATE'); md.ratio=rat; bpy.context.view_layer.objects.active=mesh
        bpy.ops.object.modifier_move_to_index(modifier='d',index=0); bpy.ops.object.modifier_apply(modifier='d')
    mesh.name='badan'; arm.name='rangka'
    bpy.context.view_layer.update()
    return arm,mesh
# ---------- animation retarget
def bake(arm,src,clip,looped=True,f0=None,f1=None):
    new=load(RB+src); sa=[o for o in new if o.type=='ARMATURE'][0]; he=[o for o in new if o.name.startswith('MotionExtraction')]
    sc=bpy.context.scene; r=sa.animation_data.action.frame_range; a,b=int(r[0]),int(r[1])
    if f0: a,b=f0,f1
    rest={b_.name:(b_.parent.matrix_local.inverted()@b_.matrix_local if b_.parent else b_.matrix_local.copy()) for b_ in arm.data.bones}
    A=arm.matrix_world.copy(); act=bpy.data.actions.new(clip); arm.animation_data_create(); arm.animation_data.action=act
    first=None; frames=[]
    for f in range(a,b+1):
        sc.frame_set(f); h=he[0].matrix_world.copy() if he else Matrix(); 
        if first is None: first=h.copy()
        mv=h.translation-first.translation; S=sa.matrix_world.copy(); fr={}
        for pb in sa.pose.bones:
            n=sm(pb.name)
            if n not in rest: continue
            if pb.parent: L=pb.parent.matrix.inverted()@pb.matrix
            else:
                W=S@pb.matrix; W.translation-=mv; L=A.inverted()@W
            fr[n]=rest[n].inverted()@L
        frames.append((fr,mv.copy()))
    dist=frames[-1][1].length; print('CLIP',clip,len(frames),'f dist',round(dist,3),'speed',round(dist/((len(frames)-1)/30),2),'dir',[round(x,2) for x in frames[-1][1]])
    prev={}
    for i,(fr,_) in enumerate(frames):
        for n,M in fr.items():
            pb=arm.pose.bones[n]; pb.rotation_mode='QUATERNION'; q=M.to_quaternion()
            if n in prev and prev[n].dot(q)<0: q=-q
            prev[n]=q.copy(); pb.rotation_quaternion=q; pb.keyframe_insert('rotation_quaternion',frame=i)
            if n=='Pelvis': pb.location=M.translation; pb.keyframe_insert('location',frame=i)
    for o in new: bpy.data.objects.remove(o)
    for x in list(bpy.data.actions):
        if '|' in x.name: bpy.data.actions.remove(x)
    arm.animation_data.action=None
    for pb in arm.pose.bones: pb.matrix_basis=Matrix()
    act.use_fake_user=True
    return act
XY='all_animations_max_motextr_xy/'; ST='all_animations_max_motextr_static/'
CL=[('jalan',XY+'m_walk_fast_01.max.fbx'),('lari',XY+'m_run_neutral.max.fbx'),('sprint',XY+'m_run_fast_01.max.fbx'),('diam',ST+'m_idle_breathe_01.max.fbx'),('sorak',ST+'m_cheer_01.max.fbx'),('capek',XY+'m_walk_drunk.max.fbx'),('jalan2',XY+'m_walk_neutral.max.fbx'),('jalanf',XY+'f_walk_neutral.max.fbx'),('nunduk',ST+'m_crouch_idle.max.fbx')]
if __name__=='__main__':
    what=sys.argv[1]
    if what=='anim':
        arm,mesh=avatar('Adults/','Male_Adult_06',64,rat=.05)
        for c,s in CL:
            r=(1,75) if c in('diam','nunduk') else ((1,120) if c=='sorak' else (None,None)); bake(arm,s,c,f0=r[0],f1=r[1])
        # tracks only
        export(OUT+'anim.glb',True)
    else:
        kind,name,size,rat,out=sys.argv[2],sys.argv[3],int(sys.argv[4]),float(sys.argv[5]),sys.argv[6]
        kind='' if kind=='-' else kind
        TMP=OUT+'tmp/'+out+'/'; os.makedirs(TMP,exist_ok=True)
        arm,mesh=avatar(kind,name,size,rat,fingers=(out=='pemain'))
        bpy.ops.wm.save_as_mainfile(filepath=OUT+out+'.blend')
        export(OUT+out+'.glb')
