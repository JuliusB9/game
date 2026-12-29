# Mewarnai ulang bulu sapi belang jadi sapi Bali cokelat dan kambing kacang
import cv2,numpy as np,sys
S=sys.argv[1]; o=S+'/oga/cow/cow/'; tx=S+'/tx/'
im=cv2.imread(o+'colorOpacityCow.png')[:,:,:3].astype(np.float32)/255; ao=cv2.imread(o+'colorOpacityCowAO.png')[:,:,:1].astype(np.float32)/255
im=cv2.resize(im,(1024,1024),interpolation=cv2.INTER_AREA); L=im.mean(2)
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV); h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
yy,xx=np.mgrid[0:1024,0:1024]/1024.
# bagian yang tidak diubah: mulut, mata, hidung, tanduk, kuku, ekor bawah
tetap=np.zeros_like(L)
def kot(x0,y0,x1,y1): tetap[(xx>x0)&(xx<x1)&(yy>y0)&(yy<y1)]=1
kot(0,.37,.14,.67); kot(.83,.37,1,.6); kot(.0,.66,.05,1); kot(0,.79,.33,1); kot(.55,.76,1,1); kot(.21,0,.41,.185); kot(.63,0,.8,.185)
kot(.43,.03,.57,.12); kot(.05,.24,.125,.4); kot(.89,.24,.95,.4); kot(.05,.67,.17,.86); kot(.84,.67,.95,.86)
tetap=cv2.GaussianBlur(tetap,(0,0),5)
co=np.clip((s-.28)/.16,0,1)*np.clip((.62-L)/.12,0,1); co=cv2.GaussianBlur(co,(0,0),1.2) # 1 = belang cokelat
def rata(M): return cv2.GaussianBlur(L*M,(0,0),14)/(cv2.GaussianBlur(M,(0,0),14)+1e-3)
def tegas(M): return np.clip((M-.85)/.12,0,1)+1e-4
mc,mp=rata(tegas(co)),rata(tegas(1-co)); det=np.clip((L/(mc+.02))*co+(L/(mp+.02))*(1-co),.72,1.3); tp=np.clip(1-np.abs(co-.5)*2,0,1); tp=cv2.GaussianBlur(tp,(0,0),2); det=det*(1-tp)+tp
n=cv2.resize(np.random.default_rng(4).random((64,64)).astype(np.float32),(1024,1024),interpolation=cv2.INTER_CUBIC)
kakiD=np.maximum(np.clip((np.abs(xx-.5)-.24)/.07,0,1)*((yy<.42)&(yy>.2)),np.clip((np.abs(xx-.5)-.19)/.08,0,1)*(yy>.56))[...,None]
def simpan(nama,dasar,kaki,gelap):
    c=np.array(dasar[::-1],np.float32)*(1+.22*(n[...,None]-.5)); c=c*(1-kakiD)+np.array(kaki[::-1],np.float32)*kakiD
    g=np.clip(1-np.abs(xx-.5)/.035,0,1)[...,None]*((yy>.25)&(yy<.72))[...,None]*gelap; c=c*(1-g*.6)
    r=c*det[...,None]**1.15; r=r*(1-tetap[...,None])+im*tetap[...,None]; cv2.imwrite(tx+f'satwa__{nama}_d.png',np.clip(r*255,0,255).astype(np.uint8))
simpan('sapi',[.47,.30,.19],[.74,.68,.58],1)
simpan('kambing',[.30,.21,.15],[.16,.12,.10],1)
nr=cv2.resize(cv2.imread(o+'colorOpacityCowNorm.png')[:,:,:3],(1024,1024),interpolation=cv2.INTER_AREA)
for k in('sapi','kambing'): cv2.imwrite(tx+f'satwa__{k}_n.png',nr)
cv2.imwrite(tx+'satwa__mata_d.png',cv2.resize(cv2.imread(o+'cowEye.png')[:,:,:3],(128,128),interpolation=cv2.INTER_AREA))
a=cv2.imread(S+'/oga/chicken/textures/UV-Texture.png')[:,:,:3]; cv2.imwrite(tx+'satwa__ayam_d.png',a); cv2.imwrite(tx+'satwa__ayam_n.png',cv2.imread(S+'/oga/chicken/textures/ChickenNorm.png')[:,:,:3])
