import numpy as np,json,base64,sys,time
from scipy.ndimage import gaussian_filter,map_coordinates,distance_transform_edt
from scipy.interpolate import CubicSpline,PchipInterpolator
from PIL import Image
OUT='kerja/out/'
rng=np.random.default_rng(7)
def noise(X,Z,scale,seed,oct=5,gain=.5,ridged=False):
    r=np.random.default_rng(seed); tot=np.zeros_like(X,dtype=np.float64); amp=1; f=1/scale; s=0
    for o in range(oct):
        g=r.random((256,256)); a=r.random()*6.28; ca,sa=np.cos(a),np.sin(a)
        x=(X*ca-Z*sa)*f+r.random()*99; z=(X*sa+Z*ca)*f+r.random()*99
        i=np.floor(x).astype(int); j=np.floor(z).astype(int); u=x-i; v=z-j; u=u*u*u*(u*(u*6-15)+10); v=v*v*v*(v*(v*6-15)+10)
        n=(g[i&255,j&255]*(1-u)+g[(i+1)&255,j&255]*u)*(1-v)+(g[i&255,(j+1)&255]*(1-u)+g[(i+1)&255,(j+1)&255]*u)*v; n=n*2-1
        if ridged: n=1-2*np.abs(n)
        tot+=n*amp; s+=amp; amp*=gain; f*=2.03
    return tot/s
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
SUNAZ=np.arctan2(-.36,-.933)  # arah ke matahari (x,z)
BR=(-70.,-500.); BT=(235.,-430.); CAL=(-20.,-200.)
def world(X,Z,far=False):
    wx=noise(X,Z,260,1,4)*28; wz=noise(X,Z,260,2,4)*28
    # dinding kaldera
    dx,dz=X-CAL[0]+wx,Z-CAL[1]+wz; r=np.hypot(dx,dz); th=np.arctan2(dz,dx)
    low=.5+.5*np.cos(th-SUNAZ); Hw=112-84*ss(.45,.97,low); Rw=690+60*np.sin(3*th+1)+40*np.sin(5*th)
    fur=noise(np.cos(th)*820,np.sin(th)*820,46,3,3,ridged=True); w=ss(0,150,r-Rw+fur*16)
    plateau=Hw*(1+.22*noise(X,Z,520,4,5))+ (r-Rw)*.02
    h=w*plateau + noise(X,Z,160,5,4)*1.2
    # Bromo
    dx,dz=X-BR[0],Z-BR[1]; rb=np.hypot(dx,dz); tb=np.arctan2(dz,dx); rr=rb+noise(X,Z,70,6,3)*9
    rim=108+15*np.exp(-((((tb-np.pi-.75)+np.pi)%(2*np.pi)-np.pi)/.75)**2)+4*np.sin(2*tb+.7)
    t=np.clip((rr-78)/235,0,1); out=rim*(1-t)**1.55
    g=noise(np.cos(tb)*300+rb*.12,np.sin(tb)*300,19,7,3,ridged=True); out=out-ss(.03,.35,t)*(1-ss(.75,1,t))*(3.2+3.4*g)*2.0
    tin=np.clip((78-rr)/62,0,1); inn=rim-92*tin**.72+ss(0,.3,tin)*noise(np.cos(tb)*150,np.sin(tb)*150,14,8,3,ridged=True)*7
    b=np.where(rr>78,out,inn); h=np.where(rb<340,np.maximum(h*(1-ss(330,200,rb)),0)+b,h)
    # Batok: kerucut terpancung beralur dalam
    dx,dz=X-BT[0]+wx*.3,Z-BT[1]+wz*.3; r=np.hypot(dx,dz); tt=np.arctan2(dz,dx); t=np.clip((r-26)/185,0,1)
    n=26; ph=tt*n/ (2*np.pi)+.35*noise(np.cos(tt)*200,np.sin(tt)*200,60,9,2)+noise(X,Z,50,10,2)*.10; q=np.abs(((ph)%1)-.5)*2
    q2=np.abs(((ph*2.0+.3)%1)-.5)*2
    bt=176*(1-t)**1.12*1.0; amp=(24*ss(.05,.5,t)*(1-ss(.72,1.0,t))); bt=bt-amp*(1-q)**1.3-amp*.32*(1-q2); bt+=noise(X,Z,40,11,3)*4*ss(0,.4,1-t)
    h=np.maximum(h,np.where(r<215,bt,-99)); h=np.where((r<240)&(r>120),np.maximum(h,bt*1.0),h)
    # punggungan Widodaren
    dx,dz=X-330,Z+840; r=np.hypot(dx*.62+dz*.1,dz); t=np.clip(r/330,0,1); wd=185*(1-t)**1.25+noise(X,Z,120,12,5,ridged=True)*34*(1-t)*ss(0,.4,1-t); h=np.maximum(h,wd)
    return h
# ---------- jalur
P=np.array([(0,520),(-22,475),(-14,420),(34,380),(62,325),(38,262),(4,205),(6,135),(32,70),(28,5),(-16,-55),(-78,-108),(-146,-160),(-198,-212),(-210,-262),(-188,-302),(-166,-334),(-154.5,-353.6)],float)
sd=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; cs=CubicSpline(sd,P,bc_type='natural'); u=np.linspace(0,sd[-1],4000); C=cs(u)
top=np.array([BR[0]-78*.5,BR[1]+78*.866]); L1=np.linspace(C[-1],top,300)[1:]
a0=np.arctan2(top[1]-BR[1],top[0]-BR[0]); ang=np.linspace(a0,a0+1.95,600)[1:]  # menyusuri bibir kawah ke kiri (arah matahari)
arcp=np.c_[BR[0]+78*np.cos(ang),BR[1]+78*np.sin(ang)]
# cek arah: harus ke -x
Q=np.r_[C,L1,arcp]; d=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))]; N=int(d[-1]); s=np.linspace(0,N,N+1); X=np.interp(s,d,Q[:,0]); Z=np.interp(s,d,Q[:,1])
X=gaussian_filter(X,5,mode='nearest'); Z=gaussian_filter(Z,5,mode='nearest')
sC=d[len(C)-1]; sT=d[len(C)+len(L1)-1]
print('panjang',N,'kaki tangga',sC,'puncak tangga',sT)
sFloor=350.
ks=[0,40,90,170,260,sFloor,430,560,700,sC-105,sC-60,sC-6,sC,sT,sT+8,sT+45,sT+95,N-10,N+1]
ky=[64,63,57,38,14,2.2,.8,.6,1.2,6,24,54,55.5,108,108.6,111,117,121.5,121.5]
Y=PchipInterpolator(ks,ky)(s); 
m=(s<sC-8)|(s>sT+4); 
# ---------- medan inti
n=1024; cell=2.; ox,oz=-1024.,-1174.
gx=ox+np.arange(n)*cell; gz=oz+np.arange(n)*cell; GX,GZ=np.meshgrid(gx,gz)  # [z,x]
H=world(GX,GZ)
from scipy.spatial import cKDTree
_k=s<sFloor+40; kd0=cKDTree(np.c_[X[_k],Z[_k]]); D0,I0=kd0.query(np.c_[GX.ravel(),GZ.ravel()],distance_upper_bound=330); D0=D0.reshape(n,n); I0=np.minimum(I0,_k.sum()-1).reshape(n,n)
tx=np.gradient(X);tz=np.gradient(Z); sg=np.where((GX-X[I0])*(-tz[I0])+(GZ-Z[I0])*tx[I0]>0,1,-1)
D0=np.where(np.isfinite(D0),D0,330); nn0=noise(GX,GZ,60,51,4)
fade=np.clip(Y[I0]/40,0,1)
spR=Y[I0]+fade*(np.minimum(D0,26)*(.30+.22*nn0)-np.maximum(D0-34,0)*.62)
spL=Y[I0]-np.maximum(D0-7,0)*(.50+.22*nn0)
sp=np.where(sg>0,spR,spL); sp=np.where(Y[I0]>3,sp,-99); H=np.maximum(H,sp)
def erode(H,drops,steps=46,seed=1,k=.32):
    r=np.random.default_rng(seed); n=H.shape[0]; B=40000
    for it in range(drops//B):
        x=r.random(B)*(n-3)+1; z=r.random(B)*(n-3)+1; vx=np.zeros(B); vz=np.zeros(B); w=np.ones(B); sed=np.zeros(B); sp=np.zeros(B)
        for st in range(steps):
            i=x.astype(int); j=z.astype(int); u=x-i; v=z-j; a=H[j,i];b=H[j,i+1];c=H[j+1,i];e=H[j+1,i+1]
            gx=(b-a)*(1-v)+(e-c)*v; gz=(c-a)*(1-u)+(e-b)*u; h=a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+e*u*v
            vx=vx*.35-gx*.65; vz=vz*.35-gz*.65; l=np.hypot(vx,vz)+1e-6; vx/=l;vz/=l
            nx=np.clip(x+vx,1,n-3); nz=np.clip(z+vz,1,n-3); I=nx.astype(int);J=nz.astype(int);U=nx-I;V=nz-J
            nh=H[J,I]*(1-U)*(1-V)+H[J,I+1]*U*(1-V)+H[J+1,I]*(1-U)*V+H[J+1,I+1]*U*V; dh=nh-h
            cap=np.maximum(-dh,.01)*sp*w*2.2; dep=np.where(dh>0,np.minimum(dh,sed),np.where(sed>cap,(sed-cap)*.3,-np.minimum((cap-sed)*k,np.maximum(-dh,0)*.9)))
            sed-=dep
            for (jj,ii,ww) in((j,i,(1-u)*(1-v)),(j,i+1,u*(1-v)),(j+1,i,(1-u)*v),(j+1,i+1,u*v)): np.add.at(H,(jj,ii),dep*ww)
            FL[j,i]+=w
            sp=np.sqrt(np.maximum(sp*sp-dh*1.2,0)); w*=.975; x,z=nx,nz
    return H
FL=np.zeros((n,n)); t0=time.time(); H0=H.copy(); H=erode(H,1000000); H=np.where(np.abs(H-H0)>14,H0+np.sign(H-H0)*14,H); H=gaussian_filter(H,.55); print('erosi',round(time.time()-t0,1),'s')
# pahat jalur
ds=np.arange(0,N+.01,.5); PX=np.interp(ds,s,X);PZ=np.interp(ds,s,Z);PY=np.interp(ds,s,Y)
from scipy.spatial import cKDTree
kd=cKDTree(np.c_[PX,PZ]); D,I=kd.query(np.c_[GX.ravel(),GZ.ravel()],distance_upper_bound=90); D=D.reshape(n,n); I=np.minimum(I,len(ds)-1).reshape(n,n); S=ds[I]; TY=PY[I]
wi=np.interp(S,[0,300,360,700,sC-90,sC,sT,sT+10,N],[5,5,12,12,5,4,3.2,2.2,2.2]); wo=np.interp(S,[0,300,360,700,sC-90,sC,sT,sT+10,N],[30,34,70,70,34,20,15,8,8])
k=np.where(np.isfinite(D),1-ss(0,1,(D-wi)/(wo-wi)),0); H=H*(1-k)+TY*k
# pelataran pura rata
PU=(112.,18.); r=np.hypot(GX-PU[0],GZ-PU[1]); k=1-ss(38,70,r); H=H*(1-k)+1.0*k
# ---------- topeng
sl=np.hypot(*np.gradient(H,cell)); fl=np.log1p(gaussian_filter(FL,.7)); fl=np.clip(fl/np.percentile(fl,99.3),0,1)
rb=np.hypot(GX-BR[0],GZ-BR[1]); rt=np.hypot(GX-BT[0],GZ-BT[1]); nz=noise(GX,GZ,45,21,5)
grass=ss(8,45,H+nz*14)*(1-ss(.75,1.25,sl))*ss(230,330,rb+nz*40)
grass=np.maximum(grass,ss(215,150,rt)*(1-ss(.95,1.5,sl+nz*.3))*(.75+.25*(1-fl)))
grass=np.maximum(grass,ss(.12,.5,nz)*.6*(1-ss(10,20,H))*ss(300,420,rb)*(1-ss(.3,.6,sl)))
rock=ss(.85,1.5,sl+nz*.25)
crater=1-ss(70,88,rb)
def hor(H,cell,maxd,steps):
    c,s_=np.cos(SUNAZ),np.sin(SUNAZ); n=H.shape[0]; J,I=np.mgrid[0:n,0:n].astype(np.float32); best=np.full(H.shape,-1.); 
    for dd in np.geomspace(cell*1.5,maxd,steps): h=map_coordinates(H,[J+s_*dd/cell,I+c*dd/cell],order=1,mode='nearest'); best=np.maximum(best,(h-H)/dd)
    return best
def aof(H,cell,sig): a=0; return np.clip(sum((H-gaussian_filter(H,q))/(q*cell) for q in sig)*1.1/len(sig)*2+.82,0,1)
hz=hor(H,cell,900,56); aoM=aof(H,cell,(2,5,12,28))
def enc(a): a=np.clip(a,-60,1987); return base64.b64encode(np.round((a+60)*32).astype('<u2').tobytes()).decode()
Image.fromarray((np.dstack([grass,rock,fl])*255).astype(np.uint8)).save(OUT+'topeng.webp',quality=88)
Image.fromarray((np.dstack([np.clip(hz/.6,0,1),aoM,crater])*255).astype(np.uint8)).save(OUT+'cahaya.webp',quality=90)
nx=-(np.gradient(H,cell,axis=1)); nzv=-(np.gradient(H,cell,axis=0)); l=np.sqrt(nx**2+nzv**2+1)
Image.fromarray((np.dstack([nx/l*.5+.5,nzv/l*.5+.5,1/l])*255).astype(np.uint8)).save(OUT+'normal.webp',quality=92)
# ---------- medan jauh
nf=512; cf=40.; fx=-nf*cf/2+np.arange(nf)*cf; FX,FZ=np.meshgrid(fx,fx-900)
def farh(X,Z):
    h=world(X,Z); r=np.hypot(X-CAL[0],Z-CAL[1])
    base=95+noise(X,Z,1500,31,6,ridged=True)*150*ss(900,2600,r)+noise(X,Z,4200,32,4)*180*ss(1200,5000,r)-ss(1100,6000,r)*170
    k=ss(800,1300,r); h=h*(1-k)+base*k
    dx,dz=X-900,Z+5200; r=np.hypot(dx,dz)+noise(X,Z,700,33,4)*130; t=np.arctan2(dz,dx); g=noise(np.cos(t)*3000,np.sin(t)*3000,330,34,4,ridged=True)
    r=np.sqrt(r*r+190**2); sem=1500*np.exp(-r/1150)*(1-.13*g*ss(250,1500,r)); h=np.maximum(h,h*.4+sem)
    for (cx,cz,hh,w,sd) in((-3600,-3900,560,1500,35),(4300,-3300,620,1500,36),(-5200,900,430,1700,37)):
        dx,dz=X-cx,Z-cz; r=np.hypot(dx,dz)+noise(X,Z,600,sd,4)*200; h=np.maximum(h,h*.5+hh*np.exp(-r/w)*(1+.12*noise(X,Z,300,sd+9,4,ridged=True)))
    return h
F=farh(FX,FZ); fm=1024; ff=-nf*cf/2+np.arange(fm)*cf/2; AX,AZ=np.meshgrid(ff,ff-900); FH=farh(AX,AZ)+noise(AX,AZ,420,40,5,ridged=True)*34*ss(1000,2500,np.hypot(AX,AZ))
nx=-(np.gradient(FH,cf/2,axis=1)); nzv=-(np.gradient(FH,cf/2,axis=0)); l=np.sqrt(nx**2+nzv**2+1); hzf=hor(FH,cf/2,6000,40)
Image.fromarray((np.dstack([nx/l*.5+.5,nzv/l*.5+.5,np.clip(hzf/.6,0,1)])*255).astype(np.uint8)).save(OUT+'jauh.webp',quality=90)
json.dump({'inti':{'n':n,'sel':cell,'x0':ox,'z0':oz,'h':enc(H)},'jauh':{'n':nf,'sel':cf,'x0':fx[0],'z0':fx[0]-900,'h':enc(F)},
 'jalur':{'x':np.round(X,3).tolist(),'z':np.round(Z,3).tolist(),'y':np.round(Y,3).tolist()},'tanda':{'lantai':sFloor,'kakiTangga':float(sC),'puncakTangga':float(sT),'akhir':N},'bromo':BR,'batok':BT,'pura':PU,'surya':[float(np.cos(SUNAZ)),float(np.sin(SUNAZ))]},open(OUT+'medan.json','w'))
# pratinjau
g=np.gradient(H,cell); L=np.array([np.cos(SUNAZ),.25,np.sin(SUNAZ)]); L/=np.linalg.norm(L); nn=np.dstack([-g[1],np.ones_like(H),-g[0]]); nn/=np.linalg.norm(nn,axis=2,keepdims=True)
sh=np.clip((nn@L),0,1)*(hz<.21)+.18; im=(np.clip(sh*1.6,0,1)[...,None]*np.array([200,185,165])).astype(np.uint8); im[(np.isfinite(D))&(D<2)]=[255,60,40]; Image.fromarray(im).save(OUT+'prev.png'); print('H',H.min(),H.max(),'total',round(time.time()-t0,1))
