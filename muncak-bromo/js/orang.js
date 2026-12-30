// Pendaki, kuda, dan jip: animasi mocap yang dicampur menurut laju, pijakan IK, dan gerak prosedural.
import * as T from 'three';
import { clone } from '../vendor/SkeletonUtils.js';
import { campur, halus } from './medan.js';

const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);
const v = () => new T.Vector3(), q = () => new T.Quaternion();
const a = v(), b = v(), c = v(), t = v(), e1 = v(), e2 = v(), ax = v(), q1 = q(), q2 = q(), q3 = q(), q4 = q();
const TULANG = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'L_Clavicle', 'R_Clavicle', 'L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm', 'L_Hand', 'R_Hand', 'L_Thigh', 'R_Thigh', 'L_Calf', 'R_Calf', 'L_Foot', 'R_Foot', 'L_Toe0', 'R_Toe0'];

export let klip = {};
const LAJU = { jalan: [1.5, 1.595], lari: [3.07, 2.357], sprint: [5.84, 3.504], capek: [.82, 2.04], jalan2: [1.4, 1.496], jalanf: [1.29, 1.597] };
export function siapkanKlip(g) {
  for (const k of g.animations) klip[k.name] = k;
  // samakan fase: cari saat kaki kiri paling depan
  const r = clone(g.scene), m = new T.AnimationMixer(r), L = r.getObjectByName('L_Foot'), R = r.getObjectByName('R_Foot');
  for (const n in LAJU) { const k = klip[n]; if (!k) continue; const ac = m.clipAction(k); ac.play(); let best = -9, f = 0; for (let i = 0; i < 40; i++) { ac.time = k.duration * i / 40; m.update(0); r.updateMatrixWorld(true); const d = L.getWorldPosition(a).z - R.getWorldPosition(b).z; if (d > best) { best = d; f = i / 40; } } k.fase = f; ac.stop(); m.uncacheAction(k); }
}
const siapMesh = (o, bayang = true) => o.traverse(m => { if (m.isMesh) { m.castShadow = bayang; m.receiveShadow = true; m.frustumCulled = false; if (m.material.map) m.material.map.anisotropy = 4; if (m.material.transparent) { m.material.transparent = false; m.material.alphaTest = .45; m.material.side = T.DoubleSide; } m.material.envMapIntensity = 1; } });

export class Orang {
  constructor(g, { ik = false, langkah = 'jalan' } = {}) {
    this.akar = new T.Group(); this.badan = clone(g.scene); this.akar.add(this.badan); siapMesh(this.badan);
    this.akar.rotation.order = 'YXZ'; this.t = {}; for (const n of TULANG) this.t[n] = this.badan.getObjectByName(n);
    this.badan.updateMatrixWorld(true); this.sumbu = {}; const inv = q().copy(this.badan.getWorldQuaternion(q1)).invert();
    for (const n of TULANG) { const w = this.t[n].getWorldQuaternion(q()).premultiply(inv).invert(); this.sumbu[n] = [X.clone().applyQuaternion(w), Y.clone().applyQuaternion(w), Z.clone().applyQuaternion(w)]; }
    this.m = new T.AnimationMixer(this.badan); this.ac = {}; for (const n of ['diam', langkah, 'lari', 'sprint', 'nunduk', 'sorak', 'capek']) { const x = this.m.clipAction(this.saring(klip[n])); x.play(); x.setEffectiveWeight(0); x.paused = true; this.ac[n] = x; }
    this.langkah = langkah; this.fase = Math.random(); this.jam = Math.random() * 2; this.ik = ik; this.v = 0; this.b = { nunduk: 0, udara: 0, sorak: 0, jatuh: 0, capek: 0 }; this.condong = 0; this.miring = 0; this.turun = 0; this.kL = 0; this.kR = 0;
  }
  // buang jalur jari untuk model yang jarinya disederhanakan
  saring(k) { const ada = k.tracks.filter(t => this.badan.getObjectByName(t.name.split('.')[0])); if (ada.length === k.tracks.length) return k; const kunci = '_' + ada.length; return k[kunci] ??= new T.AnimationClip(k.name + kunci, k.duration, ada); }
  // yang jauh: tanpa bayangan (tetap terhitung berat walau tak kelihatan) dan geraknya dihitung tiap beberapa frame
  bayang(ya) { if (this.adaBayang === ya) return; this.adaBayang = ya; this.badan.traverse(m => { if (m.isMesh) m.castShadow = ya; }); }
  putar(n, sb, sudut) { const o = this.t[n]; o.quaternion.multiply(q1.setFromAxisAngle(this.sumbu[n][sb], sudut)); }
  // v = laju (m/d), b = bobot keadaan 0..1
  gerak(dt, laju, B = {}) {
    if (this.jarang > 1) { this.tabung = (this.tabung || 0) + dt; if (++this.hitung < this.jarang) return; dt = Math.min(.15, this.tabung); this.tabung = 0; } this.hitung = 0;
    const S = this.b; for (const k in S) S[k] += ((B[k] || 0) - S[k]) * Math.min(1, dt * (k === 'jatuh' ? 14 : k === 'udara' ? 16 : 9));
    this.v += (laju - this.v) * Math.min(1, dt * 9); const v = this.v, A = this.ac, w = { diam: 0, jalan: 0, lari: 0, sprint: 0 };
    if (v < 1.5) { const f = halus(.05, 1.1, v); w.diam = 1 - f; w.jalan = f; } else if (v < 3.07) { const f = halus(1.6, 2.9, v); w.jalan = 1 - f; w.lari = f; } else { const f = halus(3.2, 5.8, v); w.lari = 1 - f; w.sprint = f; }
    const pj = w.jalan * 1.6 + w.lari * 2.357 + w.sprint * 3.504 + w.diam * 1.5; this.fase = (this.fase + v / pj * dt * (1 - S.udara * .75)) % 1; this.jam += dt;
    const bk = 1 - Math.min(1, S.sorak + S.nunduk * (1 - halus(.2, 1, v))); const set = (n, bobot, fase) => { const x = A[n]; x.setEffectiveWeight(bobot); if (bobot > .001) { const k = klip[n]; x.time = fase === undefined ? this.jam % k.duration : ((fase + (k.fase || 0)) % 1) * k.duration; } };
    const gn = this.langkah; const cp = S.capek * .7;
    set('diam', w.diam * bk); set(gn, w.jalan * bk * (1 - cp), this.fase); set('capek', w.jalan * bk * cp, this.fase); set('lari', w.lari * bk * (1 - S.udara), this.fase); set('sprint', bk * (w.sprint * (1 - S.udara) + S.udara * w.lari), S.udara > .4 ? .08 : this.fase); set('nunduk', S.nunduk * (1 - halus(.2, 1, v)) * (1 - S.sorak)); set('sorak', S.sorak);
    this.m.update(0);
    const nd = S.nunduk * halus(.2, 1, v) * (1 - S.sorak);
    if (nd > .01) { this.putar('Spine', 0, .42 * nd); this.putar('Spine1', 0, .22 * nd); this.putar('Neck', 0, -.35 * nd); }
    const lr = this.condong * (1 - S.nunduk) + S.capek * .25; if (Math.abs(lr) > .005) { this.putar('Spine', 0, lr * .55); this.putar('Spine1', 0, lr * .35); this.putar('Neck', 0, -lr * .5); }
    if (Math.abs(this.miring) > .005) { this.putar('Spine', 2, -this.miring * .6); this.putar('Spine1', 2, -this.miring * .3); }
    if (S.udara > .01) { const u = S.udara; this.putar('L_UpperArm', 2, .75 * u); this.putar('R_UpperArm', 2, -.75 * u); this.putar('L_Calf', 0, .35 * u); this.putar('R_Calf', 0, .35 * u); }
    this.nd = nd; this.badan.rotation.x = S.jatuh * 1.28; this.badan.position.y = S.jatuh * .16; this.badan.position.z = -S.jatuh * .55;
    if (S.jatuh > .02) { const j = S.jatuh; this.putar('L_UpperArm', 0, -1.5 * j); this.putar('R_UpperArm', 0, -1.35 * j); this.putar('L_Forearm', 0, -.5 * j); this.putar('R_Forearm', 0, -.6 * j); this.putar('Neck', 0, -.5 * j); this.putar('L_Calf', 0, .7 * j); this.putar('R_Thigh', 0, -.4 * j); }
  }
  // tanah(x, z) mengembalikan tinggi pijakan dunia
  pijak(tanah, dt) {
    const T_ = this.t, P = T_.Pelvis, y0 = this.akar.position.y; this.akar.updateMatrixWorld(true); if (this.b.jatuh > .3) return;
    const mati = 1 - this.b.udara, kaki = {}; let turun = 0;
    for (const s of ['L', 'R']) { T_[s + '_Foot'].getWorldPosition(a); const h = Math.max(-.42, Math.min(.42, tanah(a.x, a.z) - y0)), k = 'k' + s; this[k] += (h - this[k]) * Math.min(1, dt * 18); kaki[s] = a.clone(); turun = Math.min(turun, this[k]); }
    this.turun += ((turun * mati - this.nd * .30) - this.turun) * Math.min(1, dt * 14);
    P.parent.getWorldQuaternion(q1).invert(); a.set(0, this.turun / P.parent.getWorldScale(b).y, 0).applyQuaternion(q1); P.position.add(a); P.updateMatrixWorld(true);
    for (const s of ['L', 'R']) this.duaTulang(T_[s + '_Thigh'], T_[s + '_Calf'], T_[s + '_Foot'], t.copy(kaki[s]).setY(kaki[s].y + this['k' + s] * mati));
  }
  duaTulang(A, B, C, tujuan) {
    A.getWorldPosition(a); B.getWorldPosition(b); C.getWorldPosition(c); C.getWorldQuaternion(q4); const l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = Math.min(l1 + l2 - .002, Math.max(.12, a.distanceTo(tujuan)));
    e1.copy(b).sub(a).normalize(); e2.copy(c).sub(b).normalize(); ax.crossVectors(e1, e2); if (ax.lengthSq() < 1e-5) ax.copy(X).applyQuaternion(this.akar.quaternion); ax.normalize();
    const kini = Math.acos(T.MathUtils.clamp(e1.dot(e2), -1, 1)), mau = Math.PI - Math.acos(T.MathUtils.clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
    this.dunia(B, q2.setFromAxisAngle(ax, mau - kini)); B.updateMatrixWorld(true); C.getWorldPosition(c); e1.copy(c).sub(a).normalize(); e2.copy(tujuan).sub(a).normalize(); this.dunia(A, q2.setFromUnitVectors(e1, e2)); A.updateMatrixWorld(true);
    B.getWorldQuaternion(q3).invert(); C.quaternion.copy(q3.multiply(q4)); C.updateMatrixWorld(true);
  }
  dunia(o, r) { o.parent.getWorldQuaternion(q1); q3.copy(q1).invert().multiply(r).multiply(q1); o.quaternion.premultiply(q3); }
}

export class Kuda {
  constructor(g, orang) {
    this.akar = new T.Group(); this.akar.rotation.order = 'YXZ'; this.badan = clone(g.scene); this.akar.add(this.badan); siapMesh(this.badan); this.t = {}; this.r = {}; this.s = {}; this.badan.updateMatrixWorld(true);
    this.badan.traverse(o => { if (o.isBone) { this.t[o.name] = o; this.r[o.name] = o.quaternion.clone(); const w = o.getWorldQuaternion(q()).invert(); this.s[o.name] = [X.clone().applyQuaternion(w), Y.clone().applyQuaternion(w)]; } }); this.p0 = this.t.Pelvis.position.clone(); this.fase = Math.random();
    if (orang) { // penunggang
      const p = this.pn = new Orang(orang); p.gerak(.016, 0); for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1; p.putar(s + '_Thigh', 0, -1.12); p.putar(s + '_Thigh', 2, k * .42); p.putar(s + '_Calf', 0, 1.05); p.putar(s + '_UpperArm', 0, -.55); p.putar(s + '_Forearm', 0, -.75); } p.putar('Spine', 0, .10); this.akar.add(p.akar); p.akar.position.set(0, .52, -.02);
    }
  }
  putar(n, s, i = 0) { const o = this.t[n]; if (o) o.quaternion.multiply(q1.setFromAxisAngle(this.s[n][i], s)); }
  gerak(dt, laju) {
    const cepat = halus(2.2, 5, laju), pj = campur(1.9, 4.6, cepat); this.fase = (this.fase + laju / pj * dt) % 1; for (const n in this.r) this.t[n].quaternion.copy(this.r[n]);
    const k = Math.min(1, laju / 1.2), f = this.fase * 6.2832, A = campur(.36, .62, cepat) * k; const kk = (n, ph, depan) => { const x = f + ph, ay = Math.sin(x), ang = Math.max(0, Math.cos(x)); // cos>0 = fase ayun ke depan
      if (depan) { this.putar(n + '_UpperArm', -ay * A * .8); this.putar(n + '_Forearm', (-ay * .25 + ang * .35) * A); this.putar(n + '_Hand', ang * 1.7 * A); this.putar(n + '_Finger0', ang * .8 * A); } else { this.putar(n + '_Thigh', -ay * A * .85 - ang * .15 * A); this.putar(n + '_Calf', ang * .9 * A); this.putar(n + '_Foot', -ang * .9 * A); this.putar(n + '_Toe0', ang * .8 * A); } };
    const g = cepat; kk('L', campur(0, 3.6, g), false); kk('R', campur(3.14, 4.3, g), false); kk('L', campur(4.71, .6, g), true); kk('R', campur(1.57, 1.5, g), true);
    const nd = Math.sin(f + 1) * .10 * k; this.putar('Spine1', nd * .4 * g); this.putar('Neck', nd * .8 + .12 * g); this.putar('Neck1', nd * .5 + .08 * g); this.putar('Head', -nd * .6); this.putar('Tail', -.25 - .35 * g + Math.sin(f) * .08); this.putar('Tail1', .1 + Math.sin(f - .6) * .12); this.putar('Tail', Math.sin(this.fase * 6.28 * .5) * .15, 1);
    const y = Math.abs(Math.sin(f * (g > .5 ? .5 : 1))) * campur(.03, .11, g) * k; this.badan.position.y = y; this.badan.rotation.x = Math.sin(f + .4) * .045 * g; if (this.pn) { this.pn.akar.position.y = .52 + y + Math.sin(f + .8) * .03 * g; }
  }
}

const WARNA = [0x8a1c14, 0x1d4a34, 0x17365e, 0xb38a1f, 0x5c6063, 0x7a3410];
let nw = 0;
export class Jip {
  constructor(g) {
    this.akar = new T.Group(); this.akar.rotation.order = 'YXZ'; this.badan = new T.Group(); this.akar.add(this.badan); const m = g.scene.clone(true); this.roda = []; const w = WARNA[nw++ % WARNA.length];
    m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (o.material.name === 'cat') { o.material = o.material.clone(); o.material.color.setHex(w); } if (o.material.name === 'lampu') { o.material = o.material.clone(); o.material.emissive.setRGB(1, .82, .55); o.material.emissiveIntensity = 3.2; } } });
    for (const o of [...m.children]) if (o.name.startsWith('roda')) { this.roda.push(o); this.akar.add(o); } this.badan.add(m); this.jam = Math.random() * 9;
  }
  gerak(dt, laju) { this.jam += dt; const j = this.jam, k = Math.min(1, laju / 8); for (const r of this.roda) r.rotation.x += laju / .40 * dt; this.badan.position.y = (Math.sin(j * 9) * .018 + Math.sin(j * 15.3) * .012) * k; this.badan.rotation.z = Math.sin(j * 6.1) * .016 * k; this.badan.rotation.x = Math.sin(j * 7.7) * .012 * k; }
}
