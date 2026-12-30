import bpy,bmesh,sys,os,math,random
from mathutils import Vector,Matrix,Euler,noise
from mathutils.bvhtree import BVHTree
OUT='kerja/out/'
def rst(): bpy.ops.wm.read_factory_settings(use_empty=True)
MATS={}
def mat(n,c,r=.7,m=0,em=None):
    if n in bpy.data.materials: return bpy.data.materials[n]
    x=bpy.data.materials.new(n); x.use_nodes=True; b=x.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    if em: b.inputs['Emission Color'].default_value=(*em,1); b.inputs['Emission Strength'].default_value=1
    return x
class B:
    def __init__(s,name): s.name=name; s.bm=bmesh.new(); s.mats=[]; s.sm=[]
    def mi(s,m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def add(s,bm2,m,M=None,smooth=False):
        if M: bm2.transform(M)
        i=s.mi(m); mp={v:s.bm.verts.new(v.co) for v in bm2.verts}
        for f in bm2.faces:
            try: g=s.bm.faces.new([mp[v] for v in f.verts]); g.material_index=i; g.smooth=smooth or f.smooth
            except ValueError: pass
        bm2.free()
    def box(s,m,c,d,bev=.01,seg=2,rot=None,taper=None,smooth=False):
        b=bmesh.new(); bmesh.ops.create_cube(b,size=1)
        for v in b.verts:
            k=1
            if taper and v.co.z>0: v.co.x*=taper[0]; v.co.y*=taper[1]
            v.co=Vector((v.co.x*d[0],v.co.y*d[1],v.co.z*d[2]))
        if bev: bmesh.ops.bevel(b,geom=b.edges[:],offset=min(bev,min(d)*.45),segments=seg,affect='EDGES',profile=.5)
        s.add(b,m,Matrix.Translation(c)@((Euler(rot).to_matrix().to_4x4()) if rot else Matrix()),smooth)
    def cyl(s,m,a,b_,r,r2=None,n=12,cap=True,smooth=True):
        a,b_=Vector(a),Vector(b_); d=b_-a; b=bmesh.new(); bmesh.ops.create_cone(b,cap_ends=cap,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=d.length)
        for f in b.faces: f.smooth=smooth and len(f.verts)==4
        s.add(b,m,Matrix.Translation((a+b_)/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4())
    def prof(s,m,pts,x0,x1,bev=.008):  # polygon in (y,z) extruded over x
        b=bmesh.new(); vs=[b.verts.new((x0,p[0],p[1])) for p in pts]; f=b.faces.new(vs); r=bmesh.ops.extrude_face_region(b,geom=[f])
        for v in r['geom']:
            if isinstance(v,bmesh.types.BMVert): v.co.x=x1
        bmesh.ops.recalc_face_normals(b,faces=b.faces)
        if bev: bmesh.ops.bevel(b,geom=b.edges[:],offset=bev,segments=1,affect='EDGES')
        bmesh.ops.triangulate(b,faces=[f for f in b.faces if len(f.verts)>4]); s.add(b,m)
    def lathe(s,m,pts,n=28,M=None,smooth=True): # (r,z)
        b=bmesh.new(); R=[[b.verts.new((p[0]*math.cos(a),p[0]*math.sin(a),p[1])) for p in pts] for a in [2*math.pi*i/n for i in range(n)]]
        for i in range(n):
            for j in range(len(pts)-1):
                q=[R[i][j],R[(i+1)%n][j],R[(i+1)%n][j+1],R[i][j+1]]
                try: f=b.faces.new(q); f.smooth=smooth
                except: pass
        bmesh.ops.remove_doubles(b,verts=b.verts,dist=1e-5); bmesh.ops.recalc_face_normals(b,faces=b.faces); s.add(b,m,M)
    def quad(s,m,vs):
        b=bmesh.new(); b.faces.new([b.verts.new(v) for v in vs]); s.add(b,m)
    def tube(s,m,pts,r,n=8,flat=1):
        pts=[Vector(p) for p in pts]; b=bmesh.new(); rings=[]
        for i,p in enumerate(pts):
            t=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); q=t.to_track_quat('Z','Y'); rr=r[i] if isinstance(r,(list,tuple)) else r
            rings.append([b.verts.new(p+q@Vector((math.cos(a)*rr,math.sin(a)*rr*flat,0))) for a in [2*math.pi*k/n for k in range(n)]])
        for i in range(len(rings)-1):
            for k in range(n): f=b.faces.new([rings[i][k],rings[i][(k+1)%n],rings[i+1][(k+1)%n],rings[i+1][k]]); f.smooth=True
        for R in(rings[0],rings[-1]): 
            try:b.faces.new(R)
            except:pass
        bmesh.ops.recalc_face_normals(b,faces=b.faces); s.add(b,m)
    def make(s,loc=(0,0,0)):
        me=bpy.data.meshes.new(s.name); s.bm.to_mesh(me); s.bm.free()
        for m in s.mats: me.materials.append(m)
        o=bpy.data.objects.new(s.name,me); o.location=loc; bpy.context.collection.objects.link(o); return o
def ao(objs,dist=.6,rays=40,ground=True,floor=.35):
    random.seed(1); dirs=[]
    for i in range(rays):
        z=random.random()**.5; a=random.random()*6.283; r=math.sqrt(1-z*z); dirs.append(Vector((r*math.cos(a),r*math.sin(a),z)))
    V=[];F=[]
    for o in objs:
        k=len(V); V+=[o.matrix_world@v.co for v in o.data.vertices]; F+=[[k+i for i in p.vertices] for p in o.data.polygons]
    if ground: k=len(V); V+=[Vector((x,y,-.001)) for x,y in((-9,-9),(9,-9),(9,9),(-9,9))]; F.append([k,k+1,k+2,k+3])
    t=BVHTree.FromPolygons(V,F)
    for o in objs:
        me=o.data; at=me.color_attributes.new('Color','BYTE_COLOR','CORNER'); cache={}
        nm=me.corner_normals
        for li,l in enumerate(me.loops):
            n=(o.matrix_world.to_3x3()@Vector(nm[li].vector)).normalized(); key=(l.vertex_index,round(n.x,1),round(n.y,1),round(n.z,1))
            if key not in cache:
                q=n.to_track_quat('Z','Y'); p=o.matrix_world@me.vertices[l.vertex_index].co+n*.004; h=0
                for d in dirs:
                    r=t.ray_cast(p,q@d,dist)
                    if r[0] is not None: h+=1-r[3]/dist
                v=1-h/rays; cache[key]=floor+(1-floor)*v
            v=cache[key]; at.data[li].color=(v,v,v,1)
def export(objs,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    p=OUT+name+'.glb'; bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',use_selection=True,export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_animations=False,export_image_format='WEBP',export_image_quality=80)
    print('OUT',name,os.path.getsize(p)//1000,'KB',sum(len(o.data.polygons) for o in objs if o.type=='MESH'))
def arc(cy,cz,r,a0,a1,n): return [(cy+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cz+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def jip():
    rst(); P=mat('cat',(.8,.8,.8),.38); W=mat('putih',(.72,.70,.64),.45); G=mat('kaca',(.012,.016,.02),.06,.0); K=mat('karet',(.018,.018,.018),.92); H=mat('hitam',(.025,.025,.027),.6); C=mat('krom',(.55,.55,.55),.28,1); L=mat('lampu',(.9,.88,.8),.12); R=mat('merah',(.4,.01,.01),.25); O=mat('terpal',(.45,.16,.05),.9); J=mat('jerigen',(.10,.13,.07),.6)
    b=B('bodi'); wr=.40; ra=1.12; fa=-1.165
    # bak belakang
    tub=[(-.62,.55),(ra-.52,.55)]+arc(ra,.42,.50,165,15,9)+[(1.72,.62),(1.76,.70),(1.76,1.20),(-.62,1.20)]
    b.prof(P,tub,-.76,.76,.012)
    # kap mesin
    hood=[(-.62,-1),( .62,-1)]
    for i in range(1):
        bb=bmesh.new(); pr=[(-.60,.80),(-.60,1.12),(-.53,1.19),(-.3,1.215),(0,1.222),(.3,1.215),(.53,1.19),(.60,1.12),(.60,.80)]
        a=[bb.verts.new((x,-1.74,z-.03)) for x,z in pr]; c=[bb.verts.new((x*1.04,-.6,z)) for x,z in pr]
        for k in range(len(pr)-1): f=bb.faces.new([a[k],c[k],c[k+1],a[k+1]]); f.smooth=1<k<6
        bb.faces.new(a); bb.faces.new(c[::-1]); bmesh.ops.recalc_face_normals(bb,faces=bb.faces); b.add(bb,P)
    b.box(H,(0,-1.17,1.205),(.012,1.1,.012),0); 
    for s in(-1,1):
        b.box(P,(s*.71,-1.24,1.00),(.27,1.24,.035),.012); b.prof(P,[(-1.86,.99),(-1.86,.80),(-1.82,.80),(-1.80,.97)],s*.575,s*.845,.004)
        b.prof(P,[(-.62,1.0),(-.62,.52),(-.70,.52),(-.76,.74),(-.80,.98)],s*.575,s*.845,.004)
        b.box(H,(s*.62,-1.2,.8),(.03,1.0,.34),0); b.box(H,(s*.80,.0,.50),(.10,1.05,.045),.01)
        b.cyl(L,(s*.71,-1.86,1.055),(s*.71,-1.72,1.055),.035,n=10); b.box(mat('sein',(.8,.28,.02),.2),(s*.71,-1.84,1.05),(.07,.05,.05),.012)
        # celah pintu, gagang, spion
        for y in(-.52,.38): b.box(H,(s*.7615,y,.92),(.004,.010,.56),0)
        b.box(H,(s*.7615,-.07,.64),(.004,.9,.010),0); b.box(C,(s*.775,.28,1.08),(.02,.12,.022),.006); b.box(H,(s*.772,-.48,1.05),(.03,.03,.1),.006);b.box(H,(s*.772,-.48,.76),(.03,.03,.1),.006)
        b.tube(H,[(s*.70,-.66,1.22),(s*.84,-.72,1.32),(s*.90,-.70,1.42)],.010,6); b.box(H,(s*.91,-.69,1.47),(.12,.03,.17),.012)
        b.box(R,(s*.66,1.775,1.02),(.09,.03,.15),.01)
        # list samping putih
        b.box(W,(s*.7625,.62,1.13),(.004,2.2,.045),0)
    # muka
    b.box(W,(0,-1.765,1.0),(1.18,.05,.33),.02); b.box(H,(0,-1.785,1.0),(.62,.03,.22),.01)
    for i in range(7): b.box(H if i%2 else C,(0,-1.80,.915+i*.028),(.60,.012,.010),0)
    for s in(-1,1):
        b.lathe(C,[(.115,0),(.125,.02),(.115,.045),(.10,.05)],20,Matrix.Translation((s*.44,-1.79,1.0))@Euler((math.pi/2,0,0)).to_matrix().to_4x4())
        b.lathe(L,[(.0,.065),(.05,.06),(.085,.05),(.102,.035)],20,Matrix.Translation((s*.44,-1.79,1.0))@Euler((math.pi/2,0,0)).to_matrix().to_4x4())
    b.box(H,(0,-1.93,.62),(1.62,.10,.13),.02); b.box(H,(0,1.86,.60),(1.45,.10,.12),.02); b.box(W,(0,-1.985,.63),(.40,.008,.12),.003); b.box(W,(.45,1.79,.80),(.40,.012,.12),.003)
    b.tube(H,[(-.42,-1.9,.66),(-.42,-2.02,.95),(-.36,-2.03,1.10),(.36,-2.03,1.10),(.42,-2.02,.95),(.42,-1.9,.66)],.024,8); 
    for s in(-1,1): b.lathe(L,[(0,.03),(.07,.02),(.085,0),(.085,-.06),(0,-.08)],16,Matrix.Translation((s*.24,-2.06,1.02))@Euler((math.pi/2,0,0)).to_matrix().to_4x4())
    b.box(H,(0,.0,.52),(1.1,3.4,.14),.02); b.cyl(H,(-.72,fa,.42),(.72,fa,.42),.05); b.cyl(H,(-.72,ra,.42),(.72,ra,.42),.05); b.cyl(H,(-.12,ra,.42),(.12,ra,.42),.14)
    # kabin
    z0,z1=1.20,1.80
    def gh(y0,y1,y0t,y1t,x0,x1,m):
        bb=bmesh.new(); q=[bb.verts.new(v) for v in((-x0,y0,z0),(x0,y0,z0),(x0,y1,z0),(-x0,y1,z0),(-x1,y0t,z1),(x1,y0t,z1),(x1,y1t,z1),(-x1,y1t,z1))]
        for f in((0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)): bb.faces.new([q[i] for i in f])
        bmesh.ops.recalc_face_normals(bb,faces=bb.faces); bmesh.ops.bevel(bb,geom=[e for e in bb.edges if abs(e.verts[0].co.z-e.verts[1].co.z)>.3],offset=.05,segments=3,affect='EDGES'); b.add(bb,m)
    gh(-.60,1.76,-.50,1.70,.75,.70,W)
    def side(y0,y1,s,zb=1.27,zt=1.73):
        X=lambda z:s*(.75-.05*(z-z0)/(z1-z0)+.004); b.quad(H,[(X(zb-.022),y0-.022,zb-.022),(X(zb-.022),y1+.022,zb-.022),(X(zt+.022),y1+.022,zt+.022),(X(zt+.022),y0-.022+.03,zt+.022)])
        X2=lambda z:X(z)+s*.003; b.quad(G,[(X2(zb),y0,zb),(X2(zb),y1,zb),(X2(zt),y1,zt),(X2(zt),y0+.03,zt)])
    for s in(-1,1): side(-.43,.30,s); side(.50,1.60,s)
    Y=lambda z:-.60+.10*(z-z0)/(z1-z0)-.004
    for x0,x1 in((-.62,-.02),(.02,.62)):
        b.quad(H,[(x0-.02,Y(1.25),1.25),(x1+.02,Y(1.25),1.25),(x1+.0,Y(1.75),1.75),(x0-.0,Y(1.75),1.75)]); b.quad(G,[(x0,Y(1.27)-.003,1.27),(x1,Y(1.27)-.003,1.27),(x1-.02,Y(1.73)-.003,1.73),(x0+.02,Y(1.73)-.003,1.73)])
        b.tube(H,[(x0+.1,Y(1.24)-.02,1.24),(x0+.36,Y(1.4)-.02,1.42)],.007,5)
    b.quad(G,[(.55,1.765,1.28),(-.55,1.765,1.28),(-.52,1.72,1.72),(.52,1.72,1.72)])
    b.box(W,(0,.59,1.835),(1.50,2.36,.075),.036,3); b.box(H,(0,.59,1.80),(1.53,2.39,.018),.006)
    # rak atap + barang
    for s in(-1,1):
        b.tube(H,[(s*.62,-.30,1.97),(s*.62,1.62,1.97)],.014,6)
        for y in(-.30,.34,.98,1.62): b.cyl(H,(s*.62,y,1.86),(s*.62,y,1.97),.012,n=6)
    for y in(-.30,.02,.34,.66,.98,1.30,1.62): b.cyl(H,(-.62,y,1.90),(.62,y,1.90),.010,n=6)
    for y in(-.30,1.62): b.cyl(H,(-.62,y,1.97),(.62,y,1.97),.014,n=6)
    b.box(O,(-.18,1.05,2.03),(.75,.85,.24),.09,4,smooth=True); b.box(J,(.40,.95,2.06),(.17,.34,.32),.03); b.box(J,(.40,1.35,2.06),(.17,.34,.32),.03); b.box(mat('tas',(.05,.09,.16),.9),(.05,.2,2.0),(.9,.45,.19),.08,4,smooth=True)
    def ban(name,loc,spare=False,s=1):
        w=B(name); t=[(.235,-.085),(.30,-.108),(.355,-.112),(.385,-.095),(.398,-.05),(.40,0),(.398,.05),(.385,.095),(.355,.112),(.30,.108),(.235,.085)]
        rm=Euler((0,math.pi/2,0)).to_matrix().to_4x4(); w.lathe(K,t,32,rm); 
        w.lathe(W,[(.236,.085),(.225,.07),(.215,.02),(.16,.0),(.10,.02),(.085,.055),(.05,.062),(0,.062)],24,rm if s>0 else Euler((0,-math.pi/2,0)).to_matrix().to_4x4())
        w.lathe(H,[(.236,.085),(.225,.06),(.2,-.03),(0,-.03)],20,Euler((0,-math.pi/2,0)).to_matrix().to_4x4() if s>0 else rm)
        for i in range(26):
            a=2*math.pi*i/26
            for q in(-1,1):
                A=a+(q*.06); w.box(K,(q*.055,math.cos(A)*.398,math.sin(A)*.398),(.085,.052,.03),0,rot=(A-math.pi/2,0,0))
        return w.make(loc)
    rs=[ban('roda_dl',(-.70,fa,.41),s=-1),ban('roda_dr',(.70,fa,.41)),ban('roda_bl',(-.70,ra,.41),s=-1),ban('roda_br',(.70,ra,.41))]
    sp=ban('serep',(-.18,1.90,1.10)); sp.rotation_euler=(0,0,math.pi/2)
    o=b.make(); bpy.context.view_layer.update(); A=[o,sp]+rs; ao(A,.5,36); export(A,'jip')
def tas():
    F=mat('kain_tas',(.62,.145,.022),.82); D=mat('kain_gelap',(.035,.037,.042),.88); M=mat('matras',(.05,.12,.15),.8); C=mat('gesper',(.3,.3,.3),.4,1); Bt=mat('botol',(.35,.38,.40),.3,.9)
    b=B('tas')
    def soft(m,c,d,p=.42,rot=None):
        bb=bmesh.new(); bmesh.ops.create_cube(bb,size=1); bmesh.ops.subdivide_edges(bb,edges=bb.edges[:],cuts=7,use_grid_fill=True)
        for v in bb.verts:
            q=v.co*2; e=5; n=(abs(q.x)**e+abs(q.y)**e+abs(q.z)**e)**(1/e) or 1; q=q/n
            w=noise.noise(Vector((v.co.x*7,v.co.y*7,v.co.z*9))+Vector(c)*9)*.035; q*=(1+w); v.co=Vector((q.x*d[0]/2,q.y*d[1]/2,q.z*d[2]/2))
        for f in bb.faces: f.smooth=True
        b.add(bb,m,Matrix.Translation(c)@(Euler(rot).to_matrix().to_4x4() if rot else Matrix()))
    # asal = punggung (y=0 menempel punggung, y+ ke belakang), z=0 tengah tas
    soft(F,(0,.125,0),(.31,.22,.50)); soft(D,(0,.13,.285),(.30,.23,.12)); soft(F,(0,.135,.32),(.27,.21,.09)); soft(D,(0,.245,-.05),(.23,.09,.30)); soft(F,(0,.262,-.03),(.20,.085,.24))
    for s in(-1,1):
        soft(D,(s*.165,.13,-.10),(.075,.15,.22)); b.tube(D,[(s*.105,.225,.33),(s*.105,.295,.2),(s*.105,.312,.0),(s*.105,.29,-.18),(s*.10,.20,-.27)],.013,6,.35); b.box(C,(s*.105,.316,.07),(.036,.012,.028),.004)
        b.tube(D,[(s*.12,.02,.22),(s*.145,.05,.0),(s*.15,.1,-.12)],.008,5,.4)
    b.cyl(Bt,(.185,.13,-.10),(.185,.13,.10),.034,n=14); b.cyl(D,(.185,.13,.10),(.185,.13,.13),.026,n=12)
    b.cyl(M,(-.23,.13,-.315),(.23,.13,-.315),.075,n=22); 
    for x in(-.12,.12): b.tube(D,[(x,.13+math.cos(a)*.079,-.315+math.sin(a)*.079) for a in [2*math.pi*i/16 for i in range(17)]],.009,5)
    for r in(.05,.025): b.lathe(D,[(r,-.232),(r+.006,-.2325)],18,Matrix.Translation((0,.13,-.315))@Euler((0,math.pi/2,0)).to_matrix().to_4x4())
    b.tube(D,[(-.04,.05,.33),(-.03,.02,.38),(.03,.02,.38),(.04,.05,.33)],.009,6)
    return b
def pasangtas():
    bpy.ops.wm.open_mainfile(filepath=OUT+'pemain.blend'); arm=bpy.data.objects['rangka']; body=bpy.data.objects['badan']
    dg=bpy.context.evaluated_depsgraph_get(); t=BVHTree.FromPolygons([body.matrix_world@v.co for v in body.data.vertices],[list(p.vertices) for p in body.data.polygons])
    def back(x,z): r=t.ray_cast(Vector((x,1,z)),Vector((0,-1,0))); return r[0].y if r[0] else None
    def front(x,z): r=t.ray_cast(Vector((x,-1,z)),Vector((0,1,0))); return r[0].y if r[0] else None
    def top(x,y): r=t.ray_cast(Vector((x,y,3)),Vector((0,0,-1))); return r[0].z if r[0] else None
    zc=1.23; y0=max(back(0,z) or 0 for z in(1.05,1.15,1.25,1.35,1.42)); print('back',y0,front(0,1.3),top(.11,0.02))
    b=tas(); D=bpy.data.materials['kain_gelap']; b.bm.transform(Matrix.Translation((0,y0-.012,zc)))
    for s in(-1,1):
        pts=[(s*.10,y0+.03,zc+.24)]
        for y in(.09,.05,.01,-.03): 
            z=top(s*.115,y); pts.append((s*.115,y,(z or 1.5)+.010))
        for z in(1.44,1.38,1.31,1.24,1.17):
            x=s*(.12+.018*(1.44-z)/.1*.35); y=front(x,z); pts.append((x,(y if y is not None else -.12)-.010,z))
        x=s*.165; pts+= [(s*.172,-.02,1.09),(s*.165,y0+.03,1.04)]
        pts=[Vector(p) for p in pts]; dense=[]
        for i in range(len(pts)-1):
            for k in range(3):
                u=k/3; p0,p1,p2,p3=pts[max(i-1,0)],pts[i],pts[i+1],pts[min(i+2,len(pts)-1)]
                dense.append(.5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u**3))
        dense.append(pts[-1])
        # pita: penampang lebar-x
        bb=bmesh.new(); R=[]
        for i,p in enumerate(dense):
            T=(dense[min(i+1,len(dense)-1)]-dense[max(i-1,0)]).normalized(); X=Vector((1,0,0)); X=(X-T*X.dot(T)).normalized(); N=T.cross(X); w=.029 if i<len(dense)-7 else .013
            R.append([bb.verts.new(p+X*a*w+N*c*.008) for a,c in((-1,-1),(1,-1),(1,1),(-1,1))])
        for i in range(len(R)-1):
            for k in range(4): f=bb.faces.new([R[i][k],R[i][(k+1)%4],R[i+1][(k+1)%4],R[i+1][k]]); f.smooth=True
        bmesh.ops.recalc_face_normals(bb,faces=bb.faces); b.add(bb,D)
    b.box(D,(0,(front(0,1.33) or -.1)-.006,1.33),(.23,.010,.018),.003)
    o=b.make(); ao([o],.14,36,False,.3)
    o.parent=arm; o.matrix_parent_inverse=arm.matrix_world.inverted(); g=o.vertex_groups.new(name='Spine2'); g.add(range(len(o.data.vertices)),1,'REPLACE'); m=o.modifiers.new('a','ARMATURE'); m.object=arm
    # tali depan ikut Spine2 juga
    bpy.ops.export_scene.gltf(filepath=OUT+'pemain.glb',export_format='GLB',export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_animations=False,export_skins=True,export_image_format='WEBP',export_image_quality=84); print('OUT pemain',os.path.getsize(OUT+'pemain.glb')//1000,'KB')
def pura():
    rst(); S=mat('batu',(.20,.19,.18),.95); I=mat('ijuk',(.035,.030,.026),1); Y=mat('kain_kuning',(.72,.46,.05),.85); U=mat('kayu',(.16,.075,.035),.8); G=mat('emas',(.6,.38,.10),.4,.6)
    def half(b,s,x0):  # gapura candi bentar
        w=[1.7,1.75,1.5,1.55,1.35,1.4,1.2,1.05,1.1,.9,.75,.8,.6,.45,.48,.3,.18]; h=[.5,.14,.7,.14,.75,.16,.9,.14,.16,.55,.13,.16,.45,.12,.14,.4,.5]; z=0
        for i,(a,c) in enumerate(zip(w,h)):
            b.box(S,(x0+s*a/2,0,z+c/2),(a,1.25*(a/1.75)**.6+(.1 if c<.2 else 0),c),.02,1); 
            if c<.2 and a>.5: b.box(S,(x0+s*(a+.03),0,z+c+.13),(.16,.22,.26),.03,1,taper=(.4,.4))
            z+=c
    b=B('gapura'); half(b,1,1.3); half(b,-1,-1.3)
    for i in range(4): b.box(S,(0,0,.06+i*.0),(2.7,2.2,.12),.02,1)
    g=b.make(); ao([g],1.0,30,floor=.4); export([g],'gapura')
    rst(); S=mat('batu',(.20,.19,.18),.95)
    b=B('tembok'); b.box(S,(0,0,.25),(6,.62,.5),.02,1); b.box(S,(0,0,1.0),(6,.42,1.1),.01,1); b.box(S,(0,0,1.62),(6,.6,.16),.02,1); b.box(S,(0,0,1.76),(6,.44,.12),.02,1)
    for x in(-3,):
        b.box(S,(x,0,1.05),(.75,.75,2.1),.02,1); b.box(S,(x,0,2.18),(.95,.95,.16),.02,1); b.box(S,(x,0,2.36),(.7,.7,.2),.02,1); b.box(S,(x,0,2.62),(.42,.42,.34),.03,1,taper=(.5,.5))
    for x in(-1.8,-.6,.6,1.8): b.box(S,(x,0,1.0),(.8,.5,.7),.02,1)
    g=b.make(); ao([g],1.0,30,floor=.4); export([g],'tembok')
    rst(); S=mat('batu',(.20,.19,.18),.95); I=mat('ijuk',(.035,.030,.026),1); U=mat('kayu',(.16,.075,.035),.8); G=mat('emas',(.6,.38,.10),.4,.6); Y=mat('kain_kuning',(.72,.46,.05),.85)
    b=B('meru'); z=0
    for a,c in((3.0,.4),(2.6,.5),(2.9,.16),(2.2,.9),(2.5,.16)): b.box(S,(0,0,z+c/2),(a,a,c),.03,1); z+=c
    b.box(U,(0,0,z+.55),(1.5,1.5,1.1),.02,1); b.box(Y,(0,0,z+.35),(1.56,1.56,.5),.02,1)
    for s in(-1,1):
        for t in(-1,1): b.cyl(U,(s*1.0,t*1.0,z),(s*1.0,t*1.0,z+1.15),.06,n=8)
    z+=1.1; w=3.3
    for i in range(5):
        h=.75 if i<4 else 1.0
        bb=bmesh.new(); pr=[(1,-.10),(1.0,0),(.8,.22),(.55,.52),(.36,.86 if i<4 else 1.3)]; R=[]
        for p,q in pr: R.append([bb.verts.new((sx*w/2*p*(1 if abs(p)<.99 else 1),sy*w/2*p,q*h)) for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1))])
        for a in range(len(R)-1):
            for k in range(4): bb.faces.new([R[a][k],R[a][(k+1)%4],R[a+1][(k+1)%4],R[a+1][k]])
        bb.faces.new(R[0][::-1]); bb.faces.new(R[-1]); bmesh.ops.recalc_face_normals(bb,faces=bb.faces); bmesh.ops.bevel(bb,geom=[e for e in bb.edges if abs(e.verts[0].co.z-e.verts[1].co.z)>.05],offset=.05,segments=2,affect='EDGES'); b.add(bb,I,Matrix.Translation((0,0,z)))
        z+=h*.80; b.box(U,(0,0,z+.12),(w*.33,w*.33,.4),.01,1); z+=.26; w*=.80
    b.cyl(G,(0,0,z+.3),(0,0,z+1.0),.09,.02,n=8)
    g=b.make(); ao([g],1.2,30,floor=.4); export([g],'meru')
    # pedupaan puncak: padma kecil berkain kuning
    rst(); S=mat('batu',(.20,.19,.18),.95); Y=mat('kain_kuning',(.72,.46,.05),.85)
    b=B('padma'); z=0
    for a,c in((1.1,.16),(.9,.25),(1.0,.08),(.62,.55),(.78,.08),(.7,.12)): b.box(S,(0,0,z+c/2),(a,a,c),.02,1); z+=c
    b.box(Y,(0,0,.78),(.68,.68,.36),.02,1); b.box(S,(0,.22,z+.28),(.66,.16,.56),.04,1,taper=(.7,.8)); b.box(S,(-.29,0,z+.12),(.1,.5,.24),.02,1); b.box(S,(.29,0,z+.12),(.1,.5,.24),.02,1)
    g=b.make(); ao([g],.6,30,floor=.4); export([g],'padma')
def warung():
    rst(); random.seed(4); U=mat('bambu',(.34,.23,.11),.75); T=mat('terpal_biru',(.03,.13,.36),.55); T2=mat('terpal_oranye',(.60,.17,.03),.6); K=mat('kayu_tua',(.17,.11,.07),.9); W=mat('termos',(.45,.03,.03),.3); L=mat('kaleng',(.6,.6,.58),.35,.8); P=mat('plastik',(.75,.6,.1),.4); D=mat('gelap',(.03,.03,.03),.8)
    b=B('warung')
    for x in(-1.6,1.6):
        b.cyl(U,(x,-1.0,0),(x,-1.02,2.35),.045,n=8); b.cyl(U,(x,1.0,0),(x,1.0,2.0),.045,n=8)
    for y,z in((-1.02,2.33),(1.0,1.98)): b.cyl(U,(-1.75,y,z),(1.75,y,z),.035,n=8)
    bb=bmesh.new(); N=18; V=[[bb.verts.new(((i/N-.5)*3.9,(j/N-.5)*2.7,2.37-.36*(j/N)-.13*math.sin(math.pi*i/N)**1*math.sin(math.pi*j/N)+.03*noise.noise(Vector((i*.6,j*.5,1))))) for j in range(N+1)] for i in range(N+1)]
    for i in range(N):
        for j in range(N): f=bb.faces.new([V[i][j],V[i+1][j],V[i+1][j+1],V[i][j+1]]); f.smooth=True
    b.add(bb,T); bb=bmesh.new(); V=[[bb.verts.new(((i/N-.5)*3.3,1.02+.05*noise.noise(Vector((i*.5,j*.4,7))),2.0*j/N)) for j in range(N+1)] for i in range(N+1)]
    for i in range(N):
        for j in range(N): f=bb.faces.new([V[i][j],V[i+1][j],V[i+1][j+1],V[i][j+1]]); f.smooth=True
    b.add(bb,T2)
    b.box(K,(0,-.55,.80),(3.0,.7,.05),.01,1); 
    for i in range(9): b.box(K,(-1.35+i*.34,-.88,.42),(.31,.03,.72),.006,1,rot=(0,random.uniform(-.02,.02),0))
    b.box(K,(0,-1.75,.42),(2.6,.28,.05),.01,1); 
    for x in(-1.1,1.1): b.box(K,(x,-1.75,.2),(.06,.24,.4),.005,1)
    for x in(-1.2,-1.0): b.cyl(W,(x,-.5,.83),(x,-.5,1.15),.07,n=14); b.cyl(L,(x,-.5,1.15),(x,-.5,1.22),.045,n=12)
    for i in range(8): b.cyl(P if i%2 else L,(-.6+i*.13,-.45,.83),(-.6+i*.13,-.45,.95),.045,.055,n=10)
    for i in range(6): b.cyl(mat('gelas',(.5,.3,.15),.1),(.0+i*.12,-.72,.83),(.0+i*.12,-.72,.92),.03,n=8)
    b.box(K,(1.0,-.5,.98),(.6,.45,.3),.01,1); b.cyl(D,(1.0,-.5,1.13),(1.0,-.5,1.32),.12,n=16)
    for i in range(7): 
        x=-1.3+i*.42; b.cyl(D,(x,-1.02,2.3),(x,-1.02,2.05),.003,n=4); b.box(P if i%3 else W,(x,-1.02,1.95),(.16,.03,.22),.01,1)
    g=b.make(); ao([g],.8,30,floor=.35); export([g],'warung')
if __name__=='__main__':
    for f in sys.argv[1:]: globals()[f]()
