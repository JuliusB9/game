# Membuat lapisan tekstur berulang (aset/ubin) dari foto-scan Poly Haven dan tekstur Asia 3D Assets.
# pakai: python ubin.py <folder poly haven> <folder tekstur hasil ekstrak glb> <proyek>
import cv2, numpy as np, sys, os, json
PH, TX, PR = sys.argv[1:4]; OUT = PR + '/aset/ubin'; N = 1024
def img(p):
    a = cv2.imread(p, cv2.IMREAD_COLOR)
    if a is None: raise SystemExit('tidak ada ' + p)
    return cv2.resize(a, (N, N), interpolation=cv2.INTER_AREA)
def cari(k):
    if '__' in k:
        o = []
        for s in 'dna':
            p = [f for f in os.listdir(TX) if f.startswith(k + '_' + s + '.')]; o.append(img(f'{TX}/{p[0]}') if p else None)
        return o
    return [img(f'{PH}/{k}_{s}.jpg') if os.path.exists(f'{PH}/{k}_{s}.jpg') else None for s in 'dna']
def hijau(a, k=1.0):
    h = cv2.cvtColor(a.astype(np.float32) / 255, cv2.COLOR_BGR2HSV); h[..., 0] += (92 - h[..., 0]) * .72 * k * ((h[..., 0] < 140)); h[..., 0][h[..., 0] > 140] = 80; h[..., 1] = np.clip(h[..., 1] * 1.15, 0, .72); return np.clip(cv2.cvtColor(h, cv2.COLOR_HSV2BGR) * 255, 0, 255)
def rimbun():  # dedaunan rapat yang bisa diulang: ratusan daun ditumpuk acak
    rng = np.random.default_rng(4); c = np.zeros((N, N, 3), np.float32); c[:] = (14, 26, 16); H = np.zeros((N, N), np.float32); s = cv2.imread([f'{TX}/{f}' for f in os.listdir(TX) if f.startswith('mango_tree__leaf_round_d')][0], cv2.IMREAD_UNCHANGED).astype(np.float32)
    for i in range(150):
        z = i / 150; k = int(300 - 90 * z); M = cv2.getRotationMatrix2D((s.shape[1] / 2, s.shape[0] / 2), rng.uniform(0, 360), k / s.shape[0] * 1.3); M[0, 2] += k / 2 - s.shape[1] / 2; M[1, 2] += k / 2 - s.shape[0] / 2
        t = cv2.warpAffine(s, M, (k, k)); a = (t[..., 3:] > 110).astype(np.float32); x, y = rng.integers(0, N, 2); ix = (np.arange(k) + x) % N; iy = (np.arange(k) + y) % N; g = np.ix_(iy, ix)
        t3 = t[..., :3] * (.38 + .75 * z) * rng.uniform(.85, 1.12); c[g] = c[g] * (1 - a) + t3 * a; lum = t[..., 1:2] / 255; H[g] = (H[g][..., None] * (1 - a) + (z * 2 + lum * .5) * a)[..., 0]
    b = cv2.copyMakeBorder(H, 8, 8, 8, 8, cv2.BORDER_WRAP); b = cv2.GaussianBlur(b, (0, 0), 1.6); dx = cv2.Sobel(b, cv2.CV_32F, 1, 0)[8:-8, 8:-8]; dy = cv2.Sobel(b, cv2.CV_32F, 0, 1)[8:-8, 8:-8]
    n = np.dstack([np.ones_like(dx), dy * .9, -dx * .9]); n /= np.linalg.norm(n, axis=2, keepdims=True); return [c, n * 127.5 + 127.5, None]
L = ['asphalt_04', 'leafy_grass', 'dirt', 'coast_sand_01', 'red_brick_03', 'kampung_house__wall', 'joglo__timber', 'joglo__roof_tiles', 'concrete_wall_008', 'rain_tree__bark', 'paddy_hut__thatch', 'boulders__rock', 'closed_kiosk__shutter', '*', 'fabric_leather_02', '-',
     'kampung_house__floor_tiles', 'withered_grass', 'red_dirt_mud_01', 'forest_leaves_02', 'rock_face_03', 'concrete_pavers', 'paddy_hut__bamboo', 'closed_kiosk__planks_old', 'closed_kiosk__roof_rusty', 'asphalt_02', 'coconut_palm__palm_bark', 'shophouse__plaster_worn']
R = []
for i, k in enumerate(L):
    if k == '-': d = np.full((N, N, 3), 214, np.float32); n = a = None
    else: d, n, a = rimbun() if k == '*' else cari(k)
    d = d.astype(np.float32)
    if k == 'leafy_grass': d = hijau(d)
    if k == 'forest_leaves_02': d = hijau(d, .35)
    if n is None: n = np.zeros((N, N, 3), np.float32); n[:] = (255, 127.5, 127.5)
    r = np.full((N, N), .55 * 255 if k == '-' else 210, np.float32) if a is None else a[..., 1].astype(np.float32)
    p = np.dstack([r, n[..., 1], n[..., 2]])  # BGR: B=kasar, G=ny, R=nx
    lin = (d / 255) ** 2.2; R.append([round(float(x), 4) for x in lin.reshape(-1, 3).mean(0)[::-1]])
    for u, q in ((1024, 78), (512, 76)):
        f = lambda x: cv2.resize(np.clip(x, 0, 255).astype(np.uint8), (u, u), interpolation=cv2.INTER_AREA)
        cv2.imwrite(f'{OUT}/{u}-{i}d.webp', f(d), [cv2.IMWRITE_WEBP_QUALITY, q]); cv2.imwrite(f'{OUT}/{u}-{i}p.webp', f(p), [cv2.IMWRITE_WEBP_QUALITY, q + 4])
print(json.dumps(R))
json.dump(R, open(PR + '/alat/rerata.json', 'w'))
