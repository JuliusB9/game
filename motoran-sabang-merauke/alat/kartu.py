# Menyusun kartu rumput/semak jadi satu atlas 4x2 dengan tepi warna yang diperlebar (supaya tidak ada garis hitam saat diperkecil)
import cv2, numpy as np, sys
S, T, out = sys.argv[1:4]; W = np.zeros((1024,2048,4), np.float32)
for i in range(8):
    a = cv2.imread(f'{S}/kartu{i}.png' if i<7 else T, cv2.IMREAD_UNCHANGED); a = cv2.resize(a,(512,512),interpolation=cv2.INTER_AREA).astype(np.float32); al = a[...,3:]/255; c = a[...,:3]
    if i<7: c = np.where(al>.02, c, 0)
    c = np.clip(c*[1.35,1.35,1.4,1.4,1.25,1.3,1.2,1][i],0,255)
    h = cv2.cvtColor((c/255).astype(np.float32),cv2.COLOR_BGR2HSV)
    if i in (5,6): h[...,0] = h[...,0]*.55+92*.45; h[...,1] = np.clip(h[...,1]*1.35,0,1)
    if i==7: h[...,0] = h[...,0]*.6+80*.4
    c = cv2.cvtColor(h,cv2.COLOR_HSV2BGR)*255; w = al.copy(); f = c*al
    for s in (2,4,8,16,40): f2 = cv2.GaussianBlur(f,(0,0),s); w2 = cv2.GaussianBlur(w,(0,0),s)[...,None] if w.ndim==2 or w.shape[2]==1 else w; c = np.where(al>.35, c, f2/np.maximum(w2,1e-4)) if s==2 else np.where((al>.35)|(cv2.GaussianBlur(w,(0,0),s/2)[...,None]>.02), c, f2/np.maximum(w2,1e-4))
    if i==6:
        yy,xx = np.mgrid[0:512,0:512]; r = np.random.default_rng(3); z = cv2.resize(r.random((40,40)).astype(np.float32),(512,512),interpolation=cv2.INTER_CUBIC); al = al*((((xx-256)/250)**2+((yy-512)/400)**2+(z-.5)*.34)<.86)[...,None]
    if i==7: al[:, 440:] = 0
    al[:, :5] = 0; al[:, -5:] = 0; al[:5] = 0; y, x = divmod(i,4); W[y*512:y*512+512, x*512:x*512+512] = np.dstack([np.clip(c,0,255), al*255])
cv2.imwrite(out+'/rumput.webp', W.astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84]); cv2.imwrite(out+'/rumput-kecil.webp', cv2.resize(W,(1024,512),interpolation=cv2.INTER_AREA).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 84])
