// Pemuat aset: menghitung byte untuk bilah muat, lalu mengubahnya jadi tekstur / model.
import * as T from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

const gltf = new GLTFLoader();
let total = 0, sudah = 0, lapor = () => {};
export const aturLapor = (f, perkiraan) => { lapor = f; total = perkiraan; };

async function ambil(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('Gagal memuat ' + url);
  if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); sudah += b.length; lapor(Math.min(1, sudah / total)); return b; }
  const rd = r.body.getReader(), pot = []; let n = 0;
  for (;;) {
    const { done, value } = await rd.read(); if (done) break;
    pot.push(value); n += value.length; sudah += value.length; lapor(Math.min(1, sudah / total));
  }
  const b = new Uint8Array(n); let o = 0; for (const p of pot) { b.set(p, o); o += p.length; }
  return b;
}
export const json = async u => JSON.parse(new TextDecoder().decode(await ambil(u)));
export function b64(s) { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b.buffer; }

async function gambar(url) {
  const b = new Blob([await ambil(url)], { type: 'image/webp' }), u = URL.createObjectURL(b), im = new Image();
  im.src = u; await im.decode(); URL.revokeObjectURL(u); return im;
}
export async function tekstur(url, { srgb = false, ulang = false, aniso = 4, mip = true, balik = true } = {}) {
  const t = new T.Texture(await gambar(url));
  t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  if (ulang) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = aniso; t.generateMipmaps = mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter;
  t.flipY = balik; t.needsUpdate = true; return t;
}
export async function lapisan(urls, n, srgb) {
  const im = await Promise.all(urls.map(gambar)), c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(n * n * 4 * im.length);
  im.forEach((m, i) => { g.drawImage(m, 0, 0, n, n); d.set(g.getImageData(0, 0, n, n).data, i * n * n * 4); });
  const t = new T.DataArrayTexture(d, n, n, im.length);
  t.format = T.RGBAFormat; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
export async function model(url) {
  const j = await json(url);
  return new Promise((a, b) => gltf.parse(b64(j.glb), '', a, b));
}
