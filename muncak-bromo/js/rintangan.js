// Semua rintangan sepanjang pendakian. Posisi memakai koordinat jalur: s = maju, d = samping.
import * as T from 'three';
import { Orang, Kuda, Jip } from './orang.js';
import { campur, halus } from './medan.js';

const R = (a, b) => a + (b - a) * Math.random(), P = {}, Q = {}, jepit = (x, a, b) => Math.min(b, Math.max(a, x));

export function buatRintangan({ scene, med, aset, tumbuhan, asap, suara, acara }) {
  const { M } = med, semua = [], tetap = [];
  const tambah = o => { scene.add(o.akar || o); return o; };
  const debu = (x, y, z, k, vx = 0, vz = 0) => asap.sembur({ x: x + R(-.3, .3), y: y + .15 * k, z: z + R(-.3, .3), vx: vx + R(-.4, .4), vy: R(.2, .7), vz: vz + R(-.4, .4), u: R(.9, 2), s0: .35 * k, s1: 1.9 * k, a: .34, c: [.50, .46, .42], seret: 1.2 });

  // benda bergerak: bentuk kotak (pj, lb setengah ukuran) menghadap 'hadap'
  class Benda {
    constructor(isi, pj, lb, tg, jenis) { this.i = isi; this.akar = isi.akar; this.pj = pj; this.lb = lb; this.tg = tg; this.jenis = jenis; this.hidup = false; this.akar.visible = false; tambah(isi); semua.push(this); }
    mulai(o) { Object.assign(this, { laju: 0, mode: 'jalur', arah: 1, m: 0, kena: false, dapat: false, min: 9, goyang: 0, sasar: null }, o); this.hidup = true; this.akar.visible = true; this.taruh(0); }
    mati() { this.hidup = false; this.akar.visible = false; }
    taruh(dt) {
      const e = .1, k = this.mode === 'silang'; const ps = k ? this.s + this.m * this.d : this.s; med.titik(ps, this.d, P); const x = P.x, z = P.z;
      if (k) med.titik(this.s + this.m * (this.d + this.arah), this.d + this.arah, Q); else med.titik(this.s + this.arah, this.d, Q); let hx = Q.x - x, hz = Q.z - z; const l = Math.hypot(hx, hz) || 1; hx /= l; hz /= l;
      const h = this.pj * .7, y1 = med.tinggi(x + hx * h, z + hz * h), y2 = med.tinggi(x - hx * h, z - hz * h); const tangga = !k && ps > M.kakiTangga - 1 && ps < M.puncakTangga + 2; const y = tangga ? med.pijak(ps, this.d, false) : (y1 + y2) / 2;
      this.akar.position.set(x, y + (this.lompat || 0), z); this.akar.rotation.y = Math.atan2(hx, hz); this.akar.rotation.x = this.jenis === 'orang' ? 0 : -Math.atan2(y1 - y2, 2 * h); this.hx = hx; this.hz = hz;
    }
    perbarui(dt, p) {
      if (this.mode === 'silang') this.d += this.arah * this.laju * dt; else this.s += this.arah * this.laju * dt;
      const dekat = this.akar.position.distanceToSquared(p.pos) < 170 * 170; this.taruh(dt); if (dekat) this.i.gerak(dt, this.laju);
      if (this.jenis === 'jip' && dekat && Math.random() < dt * 16) debu(this.akar.position.x - this.hx * 1.9, this.akar.position.y, this.akar.position.z - this.hz * 1.9, this.s < M.lantai - 40 ? .8 : 2, -this.hx * 1.5, -this.hz * 1.5);
      if (this.jenis === 'kuda' && dekat && this.laju > 3 && Math.random() < dt * 9) debu(this.akar.position.x, this.akar.position.y, this.akar.position.z, 1.1);
    }
  }
  const jarakKotak = (b, p) => { const dx = p.pos.x - b.akar.position.x, dz = p.pos.z - b.akar.position.z, f = Math.abs(dx * b.hx + dz * b.hz) - b.pj, r = Math.abs(dx * b.hz - dz * b.hx) - b.lb; return f > 0 && r > 0 ? Math.hypot(f, r) : Math.max(f, r); };

  const jipG = aset.jip, OR = [aset.org1, aset.org2, aset.org3, aset.org4, aset.rival];
  const jipJ = Array.from({ length: 5 }, () => new Benda(new Jip(jipG), 1.85, .86, 2, 'jip'));
  const kudaJ = Array.from({ length: 5 }, (_, i) => new Benda(new Kuda(i % 2 ? aset.kuda1 : aset.kuda2, OR[[0, 3, 0, 2, 4][i]]), 1.15, .38, 2.2, 'kuda'));
  const bikinOrang = i => new Orang(OR[i % 5], { langkah: i % 5 === 1 || i % 5 === 2 ? 'jalanf' : 'jalan2' });
  const jalanJ = Array.from({ length: 11 }, (_, i) => new Benda(bikinOrang(i), .26, .28, 1.75, 'orang'));

  // ---- penyeberang lautan pasir
  const LINTAS = [
    { s: 398, jenis: 'jip', arah: 1, n: 2, sela: 26, laju: 10.5, m: .12 }, { s: 478, jenis: 'kuda', arah: -1, n: 3, sela: 7.5, laju: 6.2, m: -.1 },
    { s: 566, jenis: 'jip', arah: -1, n: 3, sela: 21, laju: 11, m: .05 }, { s: 612, jenis: 'kuda', arah: 1, n: 2, sela: 6, laju: 6.5, m: .1 }, { s: 702, jenis: 'jip', arah: 1, n: 2, sela: 18, laju: 11.5, m: -.12 },
  ];
  const ambil = j => (j === 'jip' ? jipJ : kudaJ).find(b => !b.hidup);
  // ---- batu guling
  const batuJ = Array.from({ length: 4 }, (_, i) => { const [g, m] = tumbuhan.batu[[0, 2, 0, 2][i]]; const c = g.clone().center(); const e = new T.Mesh(c, m); e.castShadow = e.receiveShadow = true; e.visible = false; scene.add(e); return { e, hidup: false }; });
  // ---- bom kawah
  const lingkar = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(0,0,0,.85)'); q.addColorStop(.7, 'rgba(0,0,0,.5)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const bomJ = Array.from({ length: 4 }, () => { const [g, m0] = tumbuhan.batu[0], m = m0.clone(); m.emissive = new T.Color(1, .20, .03); m.emissiveMap = m.map; m.emissiveIntensity = 3; const e = new T.Mesh(g.clone().center(), m), b = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: lingkar, transparent: true, depthWrite: false, fog: false })); e.visible = b.visible = false; e.castShadow = true; scene.add(e, b); return { e, b, hidup: false }; });

  // ---- kayu tumbang & longsoran (diam)
  const kayuG = (() => { let m; aset.kayu.scene.traverse(o => { if (o.isMesh) m = o; }); m.updateWorldMatrix(true, false); const g = m.geometry.clone().applyMatrix4(m.matrixWorld).center(); m.material.metalness = 0; m.material.metalnessMap = null; m.material.aoMap = null; return [g, m.material]; })();
  for (const [s, d, pj, m] of [[97, .1, 5.6, .06], [186, -1.7, 4.6, -.14], [274, 1.3, 5.0, .12]]) {
    const e = new T.Mesh(kayuG[0], kayuG[1]); med.titik(s, d, P); med.titik(s + m * pj / 2, d + pj / 2, Q); const y = med.tinggiSD(s, d); e.scale.set(pj / 4.05, .56, .56); e.position.set(P.x, y + .22, P.z); e.rotation.y = Math.atan2(-(Q.z - P.z), Q.x - P.x); e.castShadow = e.receiveShadow = true; scene.add(e);
    tetap.push({ jenis: 'kayu', s, d, m, lb: pj / 2 - .15, tinggi: .42, e });
  }
  const batuTetap = [[139, -2.0, .9], [141.5, .4, .7], [144, 2.4, .95], [146.5, -.6, .55], [231, 2.1, .9], [233.5, -.9, .8], [236, 1.0, .6], [238.5, -2.6, .95], [318, .8, .8], [321, -1.9, .9], [620, 2, 1.1], [623, -1.4, .9], [768, 1.6, 1], [771, -1.5, .9], [872, 0, .9], [943, 1.6, .8], [945, -1.0, .9], [1010, -1.7, .8], [1012, 1.1, .9], [1166, .9, .5], [1188, -.9, .5], [1246, .8, .55]];
  batuTetap.forEach(([s, d, k], i) => { const [g, m] = tumbuhan.batu[[0, 2, 1][i % 3]], e = new T.Mesh(g, m); med.titik(s, d, P); e.position.set(P.x, med.tinggiSD(s, d) - .08 * k, P.z); e.scale.setScalar(k); e.rotation.y = i * 2.3; e.castShadow = e.receiveShadow = true; scene.add(e); tetap.push({ jenis: 'batu', s, d, r: k * .36, tinggi: k * .42 }); });

  // ---- orang yang berhenti (duduk istirahat / foto)
  const diam = [[8, 5.4, 2.4, 0], [10, 6.2, -1.9, 1], [1118, 1.72, 2.8, 2], [1086, -1.78, .4, 3], [1150, 1.5, 1.4, 1], [1152, -1.45, -1.2, 0], [1206, -1.55, -1.5, 2], [1262, 1.35, 1.6, 3], [N0() - 7.2, -1.8, -.9, 1], [N0() - 5.6, -2.0, -1.6, 0]];
  function N0() { return med.N; }
  const penonton = diam.map(([s, d, r, i]) => { const o = new Orang(OR[i], {}); med.titik(s, d, P); o.akar.position.set(P.x, med.pijak(s, d, true), P.z); o.akar.rotation.y = Math.atan2(P.tx, P.tz) + r; scene.add(o.akar); o.s = s; o.d = d; o.i = i; tetap.push({ jenis: 'orang', s, d, r: .24, tinggi: 1.7 }); return o; });

  let jj = 5, jb = 3, jbom = 2, gilir = 1, lt = LINTAS.map(() => 0), angin = { t: 0, fase: 'tenang', arah: 1 }, isiJalur = false;
  function ulang() { for (const b of semua) b.mati(); for (const b of batuJ) { b.hidup = b.e.visible = false; } for (const b of bomJ) { b.hidup = b.e.visible = b.b.visible = false; } jj = 5; jb = 3; jbom = 2; lt = LINTAS.map(() => 0); angin = { t: 0, fase: 'tenang', arah: 1 }; isiJalur = false; }

  // arus pendaki turun & kuda di lereng
  function isiArus() {
    isiJalur = true; let k = 0; for (const [s, d, l] of [[812, 1.5, 1.1], [880, -1.4, 1.2], [935, 1.7, 1.05], [990, -1.6, 1.15], [1066, 1.1, .72], [1079, -1.2, .66], [1094, .8, .7], [1103, -1.5, .62], [1115, 1.5, .7], [1128, -.8, .68], [1138, 1.2, .7]]) jalanJ[k++].mulai({ s, s0: s, d, d0: d, laju: l, arah: -1, batas: s > 1050 ? 1056 : 770, ulang: s > 1050 ? 1140 : 1040 });
  }
  const G_ = { x: 0, badai: 0, tiup: 0, siaga: 0 };
  function perbarui(dt, p, main) {
    const ps = p.s; if (!isiJalur && ps > 640) isiArus();
    if (main) {
      // jip di jalan desa
      if (ps > 22 && ps < M.lantai - 45) { jj -= dt; if (jj < 0) { const b = ambil('jip'); if (b) { const depan = Math.random() < .62; b.mulai({ s: depan ? ps + 92 : ps - 40, d: depan ? 1.35 : -1.35, laju: depan ? 9 : 10.5, arah: depan ? -1 : 1, akhir: depan ? ps - 30 : ps + 130 }); if (!depan) suara.klakson(.5); b.klak = depan; } jj = R(5.5, 8); } }
      LINTAS.forEach((L, i) => { lt[i] -= dt; if (ps > L.s - 44 && ps < L.s + 1 && lt[i] <= 0) { let ada = 0; for (let k = 0; k < L.n; k++) { const b = ambil(L.jenis); if (!b) break; ada++; b.mulai({ mode: 'silang', s: L.s + k * .8, m: L.m, d: -L.arah * (46 + k * L.sela), arah: L.arah, laju: L.laju * R(.95, 1.05) }); } if (ada) lt[i] = L.jenis === 'jip' ? 13 : 12; } });
      // kuda menuruni lereng
      if (ps > 752 && ps < 985) { lt.k = (lt.k ?? 1) - dt; if (lt.k < 0) { const b = ambil('kuda'); if (b) { b.mulai({ s: Math.min(1040, ps + 62), d: gilir * 1.45, arah: -1, laju: 3.4, akhir: ps - 25 }); gilir *= -1; } lt.k = R(6, 8.5); } }
      // batu guling
      const lereng = ps > 782 && ps < 1022, tg = ps > M.kakiTangga + 6 && ps < M.puncakTangga - 26;
      if (lereng || tg) { jb -= dt; if (jb < 0) { const b = batuJ.find(x => !x.hidup); if (b) { const k = tg ? .62 : R(.85, 1.25); Object.assign(b, { hidup: true, s: ps + (tg ? 30 : 44), d: jepit(p.d + R(-.6, .6), -2.9, 2.9), vd: R(-.35, .35), k, y: 0, vy: 0, laju: tg ? 6.2 : R(7, 8.6), kena: false, min: 9, tg }); if (tg) { b.d = Math.sign(p.d || 1) * jepit(Math.abs(p.d) + R(-.3, .3), .7, 1.6); b.vd = 0; } b.e.visible = true; b.e.scale.setScalar(k); suara.gemuruh(.35); acara.awas(tg ? 'Batu dari atas!' : 'Batu guling!'); } jb = tg ? 8.5 : R(4.6, 6.6); } }
      // bom kawah
      if (ps > M.puncakTangga + 14 && ps < med.N - 14) { jbom -= dt; if (jbom < 0) { let n = 0; for (const b of bomJ) if (!b.hidup && n < 2) { const s = ps + (n ? R(6, 11) : R(2.5, 6)) * (p.vs > .5 ? 1 : .45); if (s > med.N - 9) break; const d = n ? R(-1.5, 1.5) : jepit(p.d + R(-.4, .4), -1.5, 1.5); med.titik(s, d, P); const y = med.tinggiSD(s, d); Object.assign(b, { hidup: true, t: 0, s, d, x: P.x, y, z: P.z, meledak: false }); b.b.position.set(P.x, y + .07, P.z); b.b.visible = true; b.e.scale.setScalar(R(.5, .75)); n++; } suara.gemuruh(1); acara.guncang(.5); letus = 1.4; acara.awas('Kawah batuk, awas batu!'); jbom = R(5, 6.6); } }
    }
    // badai pasir + tiupan angin
    const inti = halus(580, 612, ps) * (1 - halus(722, 750, ps)), bibir = halus(M.puncakTangga + 6, M.puncakTangga + 22, ps) * (1 - halus(med.N - 26, med.N - 12, ps)); G_.badai += (inti - G_.badai) * Math.min(1, dt * .8);
    const kuat = Math.max(inti, bibir * .6); angin.t += dt; if (kuat < .3) { angin.t = 0; angin.fase = 'tenang'; }
    if (angin.fase === 'tenang' && angin.t > 2.6) { angin.fase = 'siaga'; angin.t = 0; if (main) acara.awas('Angin kencang, nunduk!'); suara.deru(1); } else if (angin.fase === 'siaga' && angin.t > 1.1) { angin.fase = 'tiup'; angin.t = 0; } else if (angin.fase === 'tiup' && angin.t > 2.3) { angin.fase = 'tenang'; angin.t = 0; if (main && !p.kenaAngin) acara.selamat(); p.kenaAngin = false; }
    G_.siaga = angin.fase === 'siaga' ? 1 : 0; const tj = angin.fase === 'tiup' ? kuat : angin.fase === 'siaga' ? kuat * .2 : 0; G_.tiup += (tj - G_.tiup) * Math.min(1, dt * 5);

    for (const b of semua) {
      if (!b.hidup) continue; b.perbarui(dt, p);
      if (b.mode === 'silang' ? b.d * b.arah > 62 : b.akhir !== undefined && (b.arah < 0 ? b.s < b.akhir : b.s > b.akhir) || b.s < -4) { b.akhir = undefined; b.mati(); continue; }
      if (b.batas && b.s < b.batas) { if (Math.abs(b.ulang - ps) > 40) b.s = b.ulang; else b.s = b.batas; }
      if (b.jenis === 'orang' && !b.kena && b.d0 !== undefined) { const dk = b.s - ps; if (dk > 0 && dk < 5 && Math.abs(b.d - p.d) < .5) b.d = jepit(b.d + (b.d0 > 0 ? 1 : -1) * dt * .35, -1.9, 1.9); }
      if (b.klak && b.s - ps < 34) { b.klak = false; suara.klakson(.35); }
      if (b.jenis === 'kuda' && b.laju > 3 && b.akar.position.distanceToSquared(p.pos) < 500 && Math.random() < dt * 7) suara.tapak(.5);
      if (!main) continue; const j = jarakKotak(b, p); const tinggi = p.pos.y - b.akar.position.y;
      if (j < .24 && tinggi < b.tg - .3 && !p.kebal) { const berat = b.jenis !== 'orang'; if (berat || p.v > 2.6) { b.kena = true; const dx = p.pos.x - b.akar.position.x, dz = p.pos.z - b.akar.position.z; acara.kena(b.jenis, Math.sign(-(dx * b.hz) + dz * b.hx) || 1, b); } if (b.jenis === 'orang') { p.d += Math.sign(p.d - b.d || 1) * dt * 3; } }
      else if (!b.kena && b.laju > 2) { if (j < b.min) b.min = j; else if (!b.dapat && b.min < .85 && j > b.min + .4) { b.dapat = true; acara.nyaris(b.jenis === 'jip' ? 160 : 120); } }
    }
    for (const b of batuJ) if (b.hidup) {
      b.s -= b.laju * dt; b.d += b.vd * dt; if (Math.abs(b.d) > 3.3) b.vd *= -1; b.vy -= 13 * dt; b.y += b.vy * dt; if (b.y < 0) { b.y = 0; b.vy = b.tg ? 2.6 : R(1.6, 3.6); med.titik(b.s, b.d, P); if (p.pos.distanceToSquared(b.e.position) < 1500) { debu(P.x, b.e.position.y, P.z, b.k); if (Math.abs(b.s - ps) < 14) suara.tapak(.9); } }
      med.titik(b.s, b.d, P); const r = b.k * .30, y = med.pijak(b.s, b.d, false); b.e.position.set(P.x, y + r + b.y, P.z); b.e.rotation.x += b.laju / r * dt * .7; b.e.rotation.z += b.vd * dt * 2;
      const j = Math.hypot(b.e.position.x - p.pos.x, b.e.position.z - p.pos.z) - r * 1.15; const dy = p.pos.y - (y + b.y);
      if (main && !b.kena && !p.kebal && j < .24 && dy < r * 1.7 && dy > -1.7) { b.kena = true; acara.kena('batu', Math.sign(p.d - b.d) || 1, b); } else if (main && !b.kena) { if (j < b.min) b.min = j; else if (b.min < .7 && j > b.min + .5) { b.kena = true; acara.nyaris(140); } }
      if (b.s < ps - 14 || b.s < 750) b.hidup = b.e.visible = false;
    }
    for (const b of bomJ) if (b.hidup) {
      b.t += dt; const f = b.t / 1.75; b.e.material.emissiveIntensity = 3 * Math.max(0, 1 - Math.max(0, b.t - 1.75) / 1.6); if (f < 1) { b.b.scale.setScalar(.5 + f * 1.9); b.b.material.opacity = .25 + f * .75; b.e.visible = true; const u = 1 - f; b.e.position.set(b.x + u * 34, b.y + .2 + u * 62 - u * u * 8, b.z + u * 6); b.e.rotation.x += dt * 5; if (Math.random() < dt * 30) asap.sembur({ x: b.e.position.x, y: b.e.position.y, z: b.e.position.z, u: 1.1, s0: .3, s1: 1.5, a: .4, c: [.3, .28, .27] }); }
      else if (!b.meledak) { b.meledak = true; b.b.visible = false; b.e.position.set(b.x, b.y + .1, b.z); for (let i = 0; i < 12; i++) debu(b.x, b.y, b.z, R(1, 1.9), R(-3, 3), R(-3, 3)); suara.dentum(); acara.guncang(.6); const j = Math.hypot(b.x - p.pos.x, b.z - p.pos.z); if (main && j < 1.15 && !p.kebal) acara.kena('bom', Math.sign(p.d - b.d) || 1, b); else if (main && j < 2.3) acara.nyaris(150); }
      else if (b.t > 5) { b.hidup = b.e.visible = false; } else if (Math.random() < dt * 5) asap.sembur({ x: b.x, y: b.y + .3, z: b.z, vy: .8, u: 1.6, s0: .3, s1: 1.2, a: .25, c: [.55, .53, .5] });
    }
    // benda diam
    if (main) for (const o of tetap) {
      if (Math.abs(o.s - ps) > 2.2) continue; const y = p.pos.y - p.tanah;
      if (o.jenis === 'kayu') { const ds = ps - (o.s + o.m * (p.d - o.d)); if (Math.abs(p.d - o.d) < o.lb + .15 && Math.abs(ds) < .42 && y < o.tinggi) { if (!p.kebal && p.v > 2.6) { acara.kena('kayu', 1, o); p.s -= .5; } else p.s += (ds < 0 ? -1 : 1) * (.43 - Math.abs(ds)); } else if (Math.abs(ds) < .3 && y >= o.tinggi && !o.lewat && Math.abs(p.d - o.d) < o.lb) { o.lewat = true; acara.bonus(80, 'Lompat bersih'); } }
      else { const dx = ps - o.s, dz = p.d - o.d, l = Math.hypot(dx, dz) || .01, r = o.r + .25; if (l < r && y < o.tinggi) { if (!p.kebal && p.v > 4.4) { acara.kena(o.jenis, Math.sign(dz) || 1, o); } p.s += dx / l * (r - l); p.d += dz / l * (r - l); } }
    }
    for (const o of penonton) if (Math.abs(o.s - ps) < 70) { o.akar.visible = true; o.gerak(dt, 0, { sorak: main === false && o.i !== 1 && ps > med.N - 12 ? 1 : 0 }); } else o.akar.visible = false;
    return G_;
  }
  let letus = 0; return { perbarui, ulang, tetap, semua, penonton, letus: () => { const l = letus; letus = 0; return l; }, resetLewat() { for (const o of tetap) o.lewat = false; } };
}
