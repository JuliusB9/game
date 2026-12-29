# Jaket pengendara: tulisan di punggung dihapus, hijau diganti biru arang supaya cocok dengan semua warna motor.
import cv2, numpy as np, sys, glob
TX = sys.argv[1]; a = cv2.imread(glob.glob(TX + '/ojol_rider__body_main_d.*')[0]); s = a.shape[0] / 900
m = np.zeros(a.shape[:2], np.uint8); x0, x1, y0, y1 = [int(q * s) for q in (368, 534, 210, 276)]; r = a[y0:y1, x0:x1].astype(int); m[y0:y1, x0:x1] = cv2.dilate(((r.min(2) > 95) * 255).astype(np.uint8), np.ones((9, 9))); a = cv2.inpaint(a, m, 9, cv2.INPAINT_TELEA)
f = a.astype(np.float32) / 255; h = cv2.cvtColor(f, cv2.COLOR_BGR2HSV); hj = np.clip((h[..., 1] - .45) * 6, 0, 1) * ((h[..., 0] > 110) & (h[..., 0] < 175)); terang = np.clip((h[..., 2] - .72) * 6, 0, 1) * hj
v = h[..., 2]; baru = np.dstack([v * .50 + .02, v * .34 + .015, v * .25 + .012]); garis = np.dstack([np.full_like(v, .2), np.full_like(v, .62), np.full_like(v, .93)]) * (.6 + .4 * v[..., None])
o = f * (1 - hj[..., None]) + baru * hj[..., None]; o = o * (1 - terang[..., None]) + garis * terang[..., None]; cv2.imwrite(TX + '/pemain__jaket_d.png', np.clip(o * 255, 0, 255).astype(np.uint8))
n = glob.glob(TX + '/ojol_rider__body_main_n.*')[0]; cv2.imwrite(TX + '/pemain__jaket_n.png', cv2.imread(n))
