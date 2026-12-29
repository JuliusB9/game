# Mengubah HDRI Poly Haven (.hdr) jadi WebP skala log: belahan atas saja, dinormalkan supaya langitnya seterang yang diharapkan game.
import cv2, numpy as np, sys
os_in, out = sys.argv[1], sys.argv[2]
L = {'siang':('kloofendal_48d_partly_cloudy_puresky',.62),'pagi':('qwantani_morning_puresky',.55),'sore':('table_mountain_1_puresky',.42),'senja':('belfast_sunset_puresky',.34),'emas':('wasteland_clouds_puresky',.42),'mendung':('kloofendal_overcast_puresky',.5)}
import glob
for n,(f,t) in L.items():
    p = glob.glob(f'{os_in}/{f}*.hdr')
    if not p: print('tidak ada', f); continue
    a = cv2.imread(p[0], cv2.IMREAD_UNCHANGED).astype(np.float32); h = a.shape[0]//2; w = a.shape[1]; b = np.minimum(a[:h], 60); l = b.mean(2); el = (h-np.arange(h)-.5)/h*90; wt = np.cos(np.radians(el))[:,None]; m = np.minimum(l, np.percentile(l,97)); k = t/((m*wt).sum()/(wt.sum()*w)); b *= k
    y, x = np.unravel_index(np.argmax(cv2.GaussianBlur(l,(0,0),4)), l.shape); u = x/w; print(n, 'matahari u=%.4f el=%.1f k=%.3f'%(u, el[y], k), end=' ')
    def rt(e0,e1,ds=None):
        s = b[(el>=e0)&(el<e1)]; xs=(np.arange(w)/w-u+.5)%1-.5; 
        if ds is not None: s = s[:, (np.abs(xs)>=ds[0])&(np.abs(xs)<ds[1])]
        s = np.minimum(s,3).reshape(-1,3).mean(0)[::-1]; return '('+','.join('%.3f'%q for q in s)+')'
    print('kaki', rt(1,7,(.12,.5)), 'dekat surya', rt(1,9,(0,.06)), 'tengah', rt(12,30,(.1,.5)), 'atas', rt(45,90))
    e = np.log2(1+8*np.minimum(b,12))/6.59991284
    for q,s in ((4096,''),(2048,'-kecil')): cv2.imwrite(f'{out}/langit-{n}{s}.webp', np.clip(cv2.resize(e,(q,q//4),interpolation=cv2.INTER_AREA)*255,0,255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 94])
