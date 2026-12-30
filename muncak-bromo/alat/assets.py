import numpy as np,cv2,json,base64,sys,glob,os
from PIL import Image
S='kerja/'; G='../aset/'; os.makedirs(G+'tekstur',exist_ok=True)
def sv(a,p,q=82,**k): Image.fromarray(a).save(G+'tekstur/'+p,quality=q,method=5,**k); print(p,os.path.getsize(G+'tekstur/'+p)//1000,'KB')
def tanah():
    L=[('gravelly_sand',.90,(106,104,102),1.0),('rocks_ground_02',.82,(98,95,92),1.0),('rock_face_03',.72,(96,91,86),1.05),('forrest_ground_01',.50,(128,113,74),1.0),('worn_asphalt',.65,(104,101,97),1.0)]
    for i,(n,ds,mean,ct) in enumerate(L):
        a=cv2.imread(f'{S}ph/tx/{n}_diffuse.jpg')[:,:,::-1].astype(np.float32); g=a.mean(2,keepdims=True); a=g+(a-g)*(1-ds); lo=__import__("scipy.ndimage",fromlist=["x"]).gaussian_filter(a,(70,70,0),mode="wrap",truncate=2); a=a-lo*.6+lo.mean((0,1))*.6
        a=(a-a.mean((0,1)))*ct+np.array(mean); a=np.clip(a,0,255).astype(np.uint8)
        nr=cv2.imread(f'{S}ph/tx/{n}_nor_gl.jpg')[:,:,::-1]; ro=cv2.imread(f'{S}ph/tx/{n}_rough.jpg',0); nr=np.dstack([nr[:,:,0],nr[:,:,1],ro])
        for s in(1024,512): sv(cv2.resize(a,(s,s),interpolation=cv2.INTER_AREA),f't{i}d_{s}.webp',80); sv(cv2.resize(nr,(s,s),interpolation=cv2.INTER_AREA),f't{i}n_{s}.webp',84)
    a=cv2.imread(S+'ph/tx/dirty_concrete_diffuse.jpg')[:,:,::-1].astype(np.float32); g=a.mean(2,keepdims=True); a=np.clip((g+(a-g)*.5)*np.array([.86,.83,.78]),0,255).astype(np.uint8); sv(cv2.resize(a,(512,512),interpolation=cv2.INTER_AREA),'beton.webp',80); sv(cv2.resize(cv2.imread(S+'ph/tx/dirty_concrete_nor_gl.jpg')[:,:,::-1],(512,512),interpolation=cv2.INTER_AREA),'beton_n.webp',84)
def langit():
    a=cv2.imread(S+'ph/h4/table_mountain_2_puresky_4k.hdr',-1) if os.path.exists(S+'ph/h4/table_mountain_2_puresky_4k.hdr') else cv2.imread(S+'ph/h4/table_mountain_2_puresky.hdr',-1)
    a=np.nan_to_num(a[:,:,::-1],posinf=6e4); h,w,_=a.shape; lum=a.mean(2); b=cv2.GaussianBlur(lum,(0,0),6); y,x=np.unravel_index(np.argmax(b),b.shape); print('matahari px',x/w,y/h,'el',90-180*y/h)
    med=np.median(lum[:h//2]); a=a/med*.42; top=int(h*95/180); e=np.sqrt(a[:top]/(a[:top]+2.0)); sv((np.clip(e,0,1)*255+.5).astype(np.uint8),'langit.webp',88)
    sv((np.clip(cv2.resize(e,(2048,top//2),interpolation=cv2.INTER_AREA),0,1)*255+.5).astype(np.uint8),'langit_k.webp',88)
    c=np.minimum(a,14); c[h//2:]=np.array([.17,.155,.14])*1.1; c=cv2.resize(c,(128,64),interpolation=cv2.INTER_AREA)
    hz=a[int(h*.47):int(h*.497)]; col=cv2.resize(np.minimum(hz,6).mean(0,keepdims=True),(32,1),interpolation=cv2.INTER_AREA)[0]
    json.dump({'w':128,'h':64,'d':base64.b64encode(c.astype('<f4').tobytes()).decode(),'mx':x/w,'el':float(90-180*y/h),'cakrawala':np.round(col,4).tolist()},open(G+'langit.json','w'))
def daun():
    def go(n,out,f,q=80):
        a=np.array(Image.open(S+f'out/{n}.png')).astype(np.float32); rgb,al=a[:,:,:3],a[:,:,3]
        if 'rumput' in n: al=al*np.clip((rgb.max(2)-26)/26,0,1)
        rgb=f(rgb); m=(al>90).astype(np.float32); # sebar warna ke luar tepi
        acc=rgb*m[...,None]; ww=m.copy(); o=rgb.copy(); fill=np.zeros_like(rgb); done=m.copy()
        for s in(2,5,12,40): 
            k=cv2.GaussianBlur(acc,(0,0),s); kw=cv2.GaussianBlur(ww,(0,0),s)[...,None]; v=k/np.maximum(kw,1e-4); u=(done==0)&(kw[...,0]>1e-3); fill[u]=v[u]; done[u]=1
        fill[done==0]=(acc.sum((0,1))/max(ww.sum(),1)); o=np.where(m[...,None]>0,rgb,fill)
        sv(np.dstack([np.clip(o,0,255),np.clip(al,0,255)]).astype(np.uint8),out,q,exact=True,alpha_quality=90)
    def emas(c):
        g=c.mean(2,keepdims=True); t=np.clip(g/150,0,1.25); return np.clip(np.array([228,184,104])*t*1.05+np.array([26,18,8]),0,255)
    go('k_rumput','rumput.webp',emas); go('k_rumput2','rumput2.webp',emas)
    go('k_pinus','pinus.webp',lambda c:np.clip(c*np.array([1.0,1.02,.82])*1.0,0,255)); go('k_pinus2','pinus2.webp',lambda c:np.clip(c*np.array([1.0,1.02,.82]),0,255))
    go('k_semak2','semak.webp',lambda c:np.clip(c*np.array([.80,.80,.62]),0,255))
def asap():
    N=112; r=np.random.default_rng(3); A=np.zeros((512,512,4),np.float32)
    def n3(sd,f):
        out=0;am=1
        for o in range(5):
            m=max(2,int(f*2**o)); g=np.random.default_rng(sd*17+o).random((m+3,)*3).astype(np.float32); from scipy.ndimage import map_coordinates
            c=np.linspace(0,m,N,dtype=np.float32); z=np.stack(np.meshgrid(c,c,c,indexing='ij')); out=out+am*map_coordinates(g,z,order=1); am*=.55
        return out/2.1
    ax=np.linspace(-1,1,N); Z,Y,X=np.meshgrid(ax,ax,ax,indexing='ij'); R=np.sqrt(X*X+Y*Y+Z*Z)
    for i in range(4):
        n=n3(i+1,3); d=np.clip((1-R*1.12)*1.5+(n-.5)*2.4-.28,0,1)*np.clip((1-R)*5,0,1); st=.115
        T=lambda ax_,rev:np.exp(-(np.flip(np.cumsum(np.flip(d,ax_),ax_),ax_) if rev else np.cumsum(d,ax_))*st*.9)
        L=[T(2,False),T(2,True),T(1,False)]  # sinar dari kiri, kanan, atas
        tr=np.exp(-np.cumsum(d,0)*st*1.6); al=1-tr[-1]; w=d*tr; sw=w.sum(0)+1e-6
        t=np.dstack([(l*w).sum(0)/sw for l in L]+[al]); t=cv2.resize(t.astype(np.float32),(256,256),interpolation=cv2.INTER_CUBIC); A[(i//2)*256:(i//2)*256+256,(i%2)*256:(i%2)*256+256]=t
    sv((np.clip(A,0,1)*255).astype(np.uint8),'asap.webp',88,exact=True,alpha_quality=95)
def peta():
    import shutil
    for f in('topeng','cahaya','normal','jauh'): shutil.copy(S+f'out/{f}.webp',G+f'tekstur/{f}.webp')
    shutil.copy(S+'out/medan.json',G+'medan.json')
def model():
    for n in 'anim pemain rival org1 org2 org3 org4 kuda1 kuda2 jip gapura tembok meru padma warung batu1 batu3 batu4 kayu'.split():
        b=open(S+f'out/{n}.glb','rb').read(); json.dump({'glb':base64.b64encode(b).decode()},open(G+f'3d/{n}.json','w'))
for f in sys.argv[1:]: globals()[f]()
