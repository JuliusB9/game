// Penghias tetap: papan nama, warung, pura, parkiran jip, kuda tambat, bendera puncak.
import * as T from 'three';
import { Jip, Kuda } from './orang.js';
import { pasang } from './suasana.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

// satukan benda diam per bahan supaya panggilan gambar sedikit
function gabungStatis(daftar) {
  const g = new T.Group(), per = new Map(); g.updateMatrixWorld(true);
  for (const o of daftar) { o.updateMatrixWorld(true); o.traverse(m => { if (!m.isMesh || !m.visible) return; let e = m.geometry.clone(); if (!e.index) e.setIndex([...Array(e.attributes.position.count).keys()]); for (const n in e.attributes) if (!['position', 'normal', 'uv', m.material.vertexColors ? 'color' : ''].includes(n)) e.deleteAttribute(n); if (!e.attributes.uv) e.setAttribute('uv', new T.BufferAttribute(new Float32Array(e.attributes.position.count * 2), 2)); for (const n in e.attributes) { const a = e.attributes[n]; if (a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array)) { const b = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) b[i * a.itemSize + k] = a.getComponent(i, k); e.setAttribute(n, new T.BufferAttribute(b, a.itemSize)); } } if (e.attributes.color?.itemSize === 4) { const a = e.attributes.color, b = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { b[i * 3] = a.getX(i); b[i * 3 + 1] = a.getY(i); b[i * 3 + 2] = a.getZ(i); } e.setAttribute('color', new T.BufferAttribute(b, 3)); } e.applyMatrix4(m.matrixWorld); const mt = m.material, kc = mt.name + (mt.color ? mt.color.getHexString() : '') + (mt.map ? mt.map.uuid : '') + (mt.emissiveIntensity || 0); (per.get(kc) || per.set(kc, { mt, e: [] }).get(kc)).e.push(e); }); }
  for (const { mt, e } of per.values()) { const x = new T.Mesh(mergeGeometries(e), mt); x.castShadow = x.receiveShadow = true; g.add(x); } return g;
}

export function buatHiasan(scene, med, aset, data, beton) {
  const P = {}, { M, N } = med;
  const batuan = o => o.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; if (m.material.name === 'batu') { m.material.map = null; m.material.normalMap = beton.normalMap; m.material.roughness = 1; const p = m.geometry.attributes.position, u = new Float32Array(p.count * 2), n = m.geometry.attributes.normal; for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)) > .6; u[i * 2] = (a ? p.getZ(i) : p.getX(i)) * .5; u[i * 2 + 1] = (Math.abs(n.getY(i)) > .6 ? p.getZ(i) : p.getY(i)) * .5; } m.geometry.setAttribute('uv', new T.BufferAttribute(u, 2)); m.material.map = beton.map; m.material.color.setRGB(.42, .40, .38); } if (m.material.name.startsWith('terpal')) m.material.side = T.DoubleSide; } });
  const taruh = (g, x, y, z, r = 0, k = 1) => { const o = g.scene.clone(true); batuan(o); o.position.set(x, y, z); o.rotation.y = r; o.scale.setScalar(k); (wadah || scene).add(o); return o; }; let wadah = null; const lompok = [], tutup = (x, z, j) => { const g = gabungStatis([wadah]); scene.add(g); lompok.push({ g, x, z, j }); wadah = null; };
  const dijalur = (g, s, d, putar, k) => { med.titik(s, d, P); return taruh(g, P.x, med.tinggi(P.x, P.z), P.z, Math.atan2(P.tx, P.tz) + putar, k); };
  // Pura Luhur Poten
  wadah = new T.Group();
  const [px, pz] = data.pura, dasar = (x, z) => med.tinggi(x, z) - .1; const gx = px - 26;
  taruh(aset.gapura, gx, dasar(gx, pz), pz, Math.PI / 2, 1.15);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { if (i < 4) taruh(aset.tembok, gx, dasar(gx, pz), pz + s * (7.2 + i * 6), Math.PI / 2 * (s > 0 ? 1 : -1)); taruh(aset.tembok, gx + 3 + i * 6, dasar(gx + 3 + i * 6, pz + s * 28), pz + s * 28, 0); }
  for (const [x, z, k] of [[6, -11, 1.5], [14, 6, 1.15], [3, 14, .95]]) taruh(aset.meru, px + x, dasar(px + x, pz + z), pz + z, 0, k);
  taruh(aset.padma, px + 18, dasar(px + 18, pz - 6), pz - 6, -Math.PI / 2, 2.2); taruh(aset.gapura, px - 6, dasar(px - 6, pz), pz, Math.PI / 2, .8);
  tutup(px, pz, 1e4);
  // warung
  dijalur(aset.warung, M.lantai - 12, 8.6, -Math.PI / 2); dijalur(aset.warung, M.lantai - 7, 9.2, -Math.PI / 2 - .1); dijalur(aset.warung, M.kakiTangga - 16, 7.2, -Math.PI / 2 + .1); dijalur(aset.warung, 10, 9.6, -Math.PI / 2 + .15);
  // parkiran
  const pk = []; let tm = new T.Group(); for (const [s, d, r] of [[356, -12, 1.35], [360, -12.3, 1.5], [364.5, -12, 1.42], [369, -12.8, 1.6], [357, -19, -1.5], [22, 6.8, .1], [27.5, 7, .05]]) { const j = new Jip(aset.jip); med.titik(s, d, P); j.akar.position.set(P.x, med.tinggi(P.x, P.z), P.z); j.akar.rotation.y = Math.atan2(P.tx, P.tz) + r; j.badan.traverse(o => { if (o.isMesh && o.material.name === 'lampu') o.material.emissiveIntensity = 0; }); tm.add(j.akar); if (s === 357 || s === 27.5) { wadah = tm; tutup(j.akar.position.x, j.akar.position.z, 230); tm = new T.Group(); } }
  for (const [s, d, r, i] of [[757, 9.5, 2.2, 0], [760, 10.5, 1.7, 1], [763.5, 9.6, 2.6, 0]]) { const k = new Kuda(i ? aset.kuda1 : aset.kuda2); med.titik(s, d, P); k.akar.position.set(P.x, med.tinggi(P.x, P.z), P.z); k.akar.rotation.y = Math.atan2(P.tx, P.tz) + r; scene.add(k.akar); k.sj = s; pk.push(k); }
  // papan nama
  const papan = (s, d, r, a, b, lebar = 2.6) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 400; const g = c.getContext('2d'); g.fillStyle = '#3f5a34'; g.fillRect(0, 0, 1024, 400); g.strokeStyle = '#e9dfb8'; g.lineWidth = 12; g.strokeRect(26, 26, 972, 348); g.fillStyle = '#f3ead0'; g.textAlign = 'center'; g.font = '700 92px Inter,Arial,sans-serif'; g.fillText(a, 512, 188, 900); g.font = '600 54px Inter,Arial,sans-serif'; g.fillText(b, 512, 290, 900);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${90 + Math.random() * 60},${80 + Math.random() * 50},60,${Math.random() * .18})`; g.fillRect(Math.random() * 1024, 400 - Math.random() ** 2 * 400, Math.random() * 26, 3); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const k = new T.MeshStandardMaterial({ color: 0x4d3a28, roughness: .9 }), G = new T.Group(); const h = lebar * .39;
    const bd = new T.Mesh(new T.BoxGeometry(lebar, h, .07), [k, k, k, k, new T.MeshStandardMaterial({ map: t, roughness: .7 }), k]); bd.position.y = 1.75; G.add(bd); for (const x of [-1, 1]) { const q = new T.Mesh(new T.CylinderGeometry(.06, .07, 2.5, 8), k); q.position.set(x * lebar * .42, 1.2, -.08); G.add(q); }
    G.traverse(o => { o.castShadow = o.receiveShadow = true; }); med.titik(s, d, P); G.position.set(P.x, med.tinggi(P.x, P.z) - .05, P.z); G.rotation.y = Math.atan2(P.tx, P.tz) + Math.PI + r; scene.add(G);
  };
  papan(17, 4.4, .35, 'Cemoro Lawang', 'Bromo Tengger Semeru, 2.217 mdpl'); papan(M.lantai - 28, 5.6, .3, 'Lautan Pasir', 'Hati-hati jip dan kuda melintas'); papan(M.kakiTangga - 7, 3.7, .3, 'Tangga Bromo', '250 anak tangga ke bibir kawah', 2.2);
  // puncak: bendera dan padma kecil
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const cg = cv.getContext('2d'); cg.fillStyle = '#c4141c'; cg.fillRect(0, 0, 64, 32); cg.fillStyle = '#f4f1ea'; cg.fillRect(0, 32, 64, 32); const ft = new T.CanvasTexture(cv); ft.colorSpace = T.SRGBColorSpace;
  const km = new T.MeshStandardMaterial({ map: ft, side: T.DoubleSide, roughness: .75 }); km.onBeforeCompile = s => { pasang(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWaktu;').replace('#include <begin_vertex>', 'vec3 transformed = position; float fx = position.x/1.8; transformed.z += ( sin( fx*7. - uWaktu*7.5 )*.17 + sin( fx*13. - uWaktu*11. + position.y*3. )*.05 )*fx; transformed.y -= fx*fx*.10;'); }; km.customProgramCacheKey = () => 'bendera';
  med.titik(N - 1.2, -1.55, P); const y = med.tinggiSD(N - 1.2, -1.55), tg = new T.Mesh(new T.CylinderGeometry(.025, .04, 4.6, 8).translate(0, 2.3, 0), new T.MeshStandardMaterial({ color: 0xa98b55, roughness: .7 })); tg.position.set(P.x, y - .2, P.z); tg.rotation.z = -.04; const kn = new T.Mesh(new T.PlaneGeometry(1.8, 1.2, 24, 8).translate(.9, 0, 0), km); kn.position.set(P.x + .12, y + 3.7, P.z); kn.castShadow = tg.castShadow = true; kn.frustumCulled = false; kn.rotation.y = .5; scene.add(tg, kn);
  dijalur(aset.padma, N + 1.8, .9, Math.PI, .85);
  return { perbarui(dt, s, p) { for (const l of lompok) l.g.visible = Math.hypot(l.x - p.x, l.z - p.z) < l.j; for (const k of pk) if (k.akar.visible = Math.abs(k.sj - s) < 90) k.gerak(dt, 0); } };
}
