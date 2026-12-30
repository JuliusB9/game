// Muncak Bromo: alur permainan, gerak pemain, kamera, dan HUD.
import * as T from 'three';
import { aturLapor, json, b64, tekstur, lapisan, model } from './muat.js';
import { G, buatSuasana } from './suasana.js';
import { buatEfek } from './efek.js';
import { buatMedan, campur, halus, RETAK } from './medan.js';
import { buatTumbuhan } from './tumbuhan.js';
import { buatPartikel } from './partikel.js';
import { Orang, siapkanKlip } from './orang.js';
import { buatRintangan } from './rintangan.js';
import { buatHiasan } from './hiasan.js';
import { suara } from './suara.js';
import { buatBareng, bisaOnline, kodeBaru, bacaKode, rapikanNama } from './bareng.js';

const $ = i => document.getElementById(i), jepit = (x, a, b) => Math.min(b, Math.max(a, x)), R = (a, b) => a + (b - a) * Math.random();
const simpan = { baca() { try { return JSON.parse(localStorage.getItem('muncak-bromo:v1')) || {}; } catch { return {}; } }, tulis(o) { try { localStorage.setItem('muncak-bromo:v1', JSON.stringify({ ...this.baca(), ...o })); } catch { } } };
const angka = n => Math.round(n).toLocaleString('id-ID'), jam = t => { const m = Math.floor(t / 60), s = t - m * 60; return m ? `${m}:${String(Math.floor(s)).padStart(2, '0')},${Math.floor(s * 10 % 10)}` : s.toFixed(1).replace('.', ','); };
const RIVAL = 'Bayu', sentuh = matchMedia('(pointer:coarse)').matches;

// ---------- mutu gambar
const MUTU = {
  tinggi: { nama: 'tinggi', tanah: 2, msaa: 4, ao: true, bayang: 2048, tekstur: 1024, rumput: 30000, pohonJauh: 900, batu: 3600, jauh: 2, pandang: 1, dpr: 1.5, partikel: 420 },
  sedang: { nama: 'sedang', tanah: 1, msaa: 2, ao: false, bayang: 1536, tekstur: 512, rumput: 15000, pohonJauh: 500, batu: 2000, jauh: 3, pandang: .8, dpr: 1.35, partikel: 300 },
  ringan: { nama: 'ringan', tanah: 0, msaa: 0, ao: false, bayang: 1024, tekstur: 512, rumput: 7000, pohonJauh: 260, batu: 1100, jauh: 4, pandang: .62, dpr: 1, partikel: 200 },
};
const pilih = simpan.baca().grafis || 'otomatis', mutu = { ...MUTU[pilih === 'otomatis' ? (sentuh ? 'sedang' : 'tinggi') : pilih] };

let renderer;
try { renderer = new T.WebGLRenderer({ canvas: $('layar'), antialias: false, powerPreference: 'high-performance' }); } catch (e) { $('muat').textContent = 'Perangkat ini belum mendukung WebGL 2, jadi gamenya nggak bisa jalan.'; throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = mutu.tanah === 2 ? T.PCFSoftShadowMap : T.PCFShadowMap; renderer.setPixelRatio(1); renderer.info.autoReset = false;
const scene = new T.Scene(), kam = new T.PerspectiveCamera(58, 1, .12, 14000), efek = buatEfek(renderer);
let skala = 1, lebar = 0, tinggiL = 0;
function ukur() { const w = innerWidth, h = innerHeight, r = Math.min(devicePixelRatio || 1, mutu.dpr) * skala; lebar = w; tinggiL = h; renderer.setSize(Math.max(2, Math.round(w * r)), Math.max(2, Math.round(h * r)), false); kam.aspect = w / h; efek.ukur(renderer.domElement.width, renderer.domElement.height, mutu); }
let gantiUkuran = false; addEventListener('resize', () => { gantiUkuran = true; }); // ukuran kanvas cuma boleh berubah tepat sebelum digambar, kalau tidak layarnya hitam sekejap

// ---------- muat
aturLapor(p => { $('muat').firstElementChild.style.setProperty('--p', (p * 100).toFixed(1) + '%'); }, mutu.tekstur === 1024 ? 19283625 : 16604417);
const A = 'aset/', X = A + 'tekstur/', nT = [0, 1, 2, 3, 4], tk = {}, aset = {};
const daftarModel = 'anim pemain rival org1 org2 org3 org4 kuda1 kuda2 jip gapura tembok meru padma warung batu1 batu3 batu4 kerikil kayu'.split(' ');
let data, langit, med, sua, tumbuh, asap, rint, hias, kita, lawan;
async function muat() {
  const dn = { balik: false };
  const semua = [json(A + 'medan.json').then(x => data = x), json(A + 'langit.json').then(x => langit = x), tekstur(X + (mutu.tekstur === 1024 ? 'langit.webp' : 'langit_k.webp'), { mip: false }).then(x => { x.wrapS = T.RepeatWrapping; tk.langit = x; }),
    ...['cahaya', 'topeng', 'normal', 'jauh'].map(n => tekstur(X + n + '.webp', dn).then(x => tk[n] = x)), ...['beton', 'rumput', 'rumput2', 'semak', 'pinus', 'pinus2'].map(n => tekstur(X + n + '.webp', { srgb: true, ulang: n === 'beton' }).then(x => tk[n] = x)), tekstur(X + 'beton_n.webp', { ulang: true }).then(x => tk.betonN = x), tekstur(X + 'asap.webp', { mip: true }).then(x => tk.asap = x),
    lapisan(nT.map(i => `${X}t${i}d_${mutu.tekstur}.webp`), mutu.tekstur, true).then(x => tk.tD = x), lapisan(nT.map(i => `${X}t${i}n_${mutu.tekstur}.webp`), mutu.tekstur, false).then(x => tk.tN = x),
    ...daftarModel.map(n => model(A + '3d/' + n + '.json').then(x => aset[n] = x))];
  await Promise.all(semua); const napas = () => new Promise(r => setTimeout(r, 0)); $('muat').lastElementChild.textContent = 'Nyusun jalur pendakian'; await napas();
  G.uCahaya.value = tk.cahaya; sua = buatSuasana(scene, renderer, langit, tk.langit, data.surya, b64); sua.cahaya.shadow.mapSize.set(mutu.bayang, mutu.bayang); med = buatMedan(scene, data, tk, mutu, b64); M = med.M; await napas();
  tumbuh = buatTumbuhan(scene, med, tk, aset, mutu); asap = buatPartikel(scene, tk.asap, mutu.partikel); siapkanKlip(aset.anim); await napas();
  kita = new Orang(aset.pemain, { ik: true }); lawan = new Orang(aset.rival); scene.add(kita.akar, lawan.akar); papanNama = buatPapan(); hias = buatHiasan(scene, med, aset, data, med.beton);
  rint = buatRintangan({ scene, med, aset, tumbuhan: tumbuh, asap, suara, acara }); ukur(); petaHud(); semburAwal(); mulaiUlang(); keadaan = 'menu'; atur(.016); efek.render(scene, kam, 0);
  $('muat').hidden = true; $('siap').hidden = false; requestAnimationFrame(putar);
}

// ---------- keadaan
let keadaan = 'muat', waktu = 0, poin = 0, jatuhN = 0, tahap = -1, guncang = 0, hitam = 1, akhirT = 0, buka = 1, adu = 0;
const p = { s: 4, d: 0, pos: new T.Vector3(), y: 0, vy: 0, tanah: 0, diTanah: true, vs: 0, vd: 0, v: 0, hadap: 0, napas: 1, ngos: false, jatuhT: 0, kebalT: 0, kebal: false, nunduk: false, kenaAngin: false, dorong: 0 };
const rv = { s: 10, d: 1, y: 0, vy: 0, v: 0, tanah: 0, jatuhT: 0, selesai: 0 }, F = {}, F2 = {}, Pp = {};
const kv = { yaw: 0, pit: 0, arah: 0, jrk: 3.4, pos: new T.Vector3(), lihat: new T.Vector3(), siap: false, geser: 0 };
const TAHAP = [[0, 'Cemoro Lawang', 'Awas jip dari depan, jalan di kiri aja'], [318, 'Lautan Pasir', 'Lompati retakan lahar, awas jip dan kuda melintas'], [592, 'Badai Pasir', 'Nunduk tiap angin kencang'], [752, 'Lereng Abu', 'Batu guling dari atas'], [1046, 'Tangga Bromo', '250 anak tangga'], [1146, 'Bibir Kawah', 'Jalannya sempit, puncak udah kelihatan']];
const mdpl = y => 2100 + (y - 1) * 1.9;

function letup(b, s) { const e = document.createElement('div'), x = document.createElement('b'), y = document.createElement('span'); x.textContent = b; y.textContent = s; e.append(x, y); $('letup').replaceChildren(e); setTimeout(() => e.remove(), 1400); }
let awasT = 0; const acara = {
  kena(jenis, sisi) { if (p.kebal || keadaan !== 'main') return; p.jatuhT = 1.45; p.kebal = true; p.kebalT = jenis === 'angin' ? 9 : 3.4; p.dorong = sisi * (jenis === 'jip' ? 5 : 2.6); p.vs *= -.15; p.napas = Math.max(.15, p.napas - .22); jatuhN++; guncang = Math.max(guncang, .8); suara.jatuh(); efek.akhir.sakit.value = 1; debuKaki(10, 1.5);
    const kata = { jip: 'Ketabrak jip', kuda: 'Keseruduk kuda', batu: 'Kena batu', kayu: 'Kesandung kayu', bom: 'Kena lontaran kawah', orang: 'Nabrak pendaki', retak: 'Kejeblos retakan', angin: 'Kedorong angin' }[jenis]; letup(kata, 'Bangun lagi, puncaknya masih nunggu'); navigator.vibrate?.(60); },
  nyaris(n) { poin += n; letup('+' + n, 'Nyaris!'); suara.poin(0); }, bonus(n, s) { poin += n; letup('+' + n, s); suara.poin(1); }, selamat() { if (p.nunduk) this.bonus(120, 'Tahan angin'); },
  awas(s) { $('awas').textContent = s; $('awas').classList.add('ada'); awasT = 1.7; }, guncang(k) { guncang = Math.max(guncang, k); },
};
function debuKaki(n, k) { for (let i = 0; i < n; i++) asap.sembur({ x: p.pos.x + R(-.25, .25), y: p.pos.y + .1, z: p.pos.z + R(-.25, .25), vx: R(-.7, .7), vy: R(.15, .6), vz: R(-.7, .7), u: R(.7, 1.5), s0: .16 * k, s1: 1.0 * k, a: .26, c: [.52, .48, .44], seret: 1.6 }); }

function mulaiUlang() {
  Object.assign(p, { s: 4, d: bareng.aktif ? R(-1.8, 1.8) : 0, vy: 0, diTanah: true, vs: 0, vd: 0, v: 0, napas: 1, ngos: false, jatuhT: 0, kebalT: 0, kebal: false, dorong: 0, kenaAngin: false }); med.kerangka(p.s, F); p.hadap = Math.atan2(F.tx, F.tz); p.y = p.tanah = med.pijak(p.s, p.d, true); Object.assign(rv, { s: 9.5, d: 1.5, y: 0, vy: 0, v: 0, jatuhT: 0, selesai: 0 });
  waktu = 0; poin = 0; jatuhN = 0; hasilKu = 0; hitung = 0; bareng.profil(); tahap = -1; akhirT = 0; adu = 0; kv.yaw = kv.pit = 0; kv.siap = false; rint.ulang(); rint.resetLewat(); efek.potong(); $('hasil').hidden = true;
}
function main() { keadaan = 'main'; tutup(false); $('menu').hidden = $('ruang').hidden = $('hasil').hidden = $('jeda').hidden = true; $('hud').hidden = $('kendali').hidden = $('tJeda').hidden = false; $('layar').focus?.(); }
function mulai() { document.activeElement?.blur?.(); suara.mulai(); if (keadaan === 'menu' || keadaan === 'hasil') { if (keadaan === 'hasil') mulaiUlang(); main(); hitam = .8; efek.potong(); } }
const tutup = x => document.body.classList.toggle('tutup', x);
function jeda(x) { if (x && keadaan === 'main') { kirimKeadaan(0, true); keadaan = 'jeda'; tutup(true); $('jeda').hidden = false; $('kendali').hidden = true; lepas(); } else if (!x && keadaan === 'jeda') main(); }
function selesai() {
  keadaan = 'puncak'; akhirT = 0; const solo = sendirian(); hasilKu = waktu; $('kendali').hidden = $('tJeda').hidden = true; suara.menang(); const lama = simpan.baca(), menang = !rv.selesai, tR = rv.selesai || waktu + (med.N - 3.8 - rv.s) / 2.6; adu = Math.abs(tR - waktu); if (solo && menang) poin += 500; poin += Math.max(0, Math.round((420 - waktu) * 10)); const rW = !lama.waktu || waktu < lama.waktu, rP = !lama.poin || poin > lama.poin; simpan.tulis({ waktu: rW ? waktu : lama.waktu, poin: rP ? poin : lama.poin });
  $('hasil').querySelector('h2').textContent = !solo ? 'Sampai puncak!' : menang ? `Lu ngalahin ${RIVAL}` : `${RIVAL} duluan sampai`; $('selisih').textContent = `selisih ${jam(adu)} detik di puncak Bromo`.replace(/(\d+:\d+,\d) detik/, '$1'); $('hWaktu').textContent = jam(waktu); $('lWaktu').textContent = rW ? 'waktu terbaik lu' : 'waktu, terbaik ' + jam(lama.waktu); $('lWaktu').className = rW ? 'rekor' : ''; $('hPoin').textContent = angka(poin); $('lPoin').textContent = rP ? 'poin, paling tinggi' : 'poin'; $('lPoin').className = rP ? 'rekor' : ''; $('hJatuh').textContent = jatuhN + '×'; bareng.profil(); papanWaktu();
}

// ---------- masukan
const tombol = {}, sentuhan = { x: 0, y: 0, lari: false, nunduk: false }; let mauLoncat = 0;
const PETA = { KeyW: 'maju', ArrowUp: 'maju', KeyS: 'mundur', ArrowDown: 'mundur', KeyA: 'kiri', ArrowLeft: 'kiri', KeyD: 'kanan', ArrowRight: 'kanan', ShiftLeft: 'lari', ShiftRight: 'lari', KeyC: 'nunduk', KeyX: 'nunduk', Space: 'loncat' };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'BUTTON' && e.code === 'Space') return; if (e.code === 'Space' && (keadaan === 'menu' && $('ruang').hidden || keadaan === 'hasil') && !e.repeat) { e.preventDefault(); (keadaan === 'menu' ? $('bMulai') : $('bLagi')).click(); return; } if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) jeda(keadaan === 'main'); if (e.code === 'KeyM' && !e.repeat) $('tSuara').click(); const k = PETA[e.code]; if (!k) return; if (keadaan === 'main') { e.preventDefault(); $('kendali').classList.add('redup'); } if (k === 'loncat' && !e.repeat) mauLoncat = .16; tombol[k] = true; });
addEventListener('keyup', e => { const k = PETA[e.code]; if (k) tombol[k] = false; }); function lepas() { for (const k in tombol) tombol[k] = false; Object.assign(sentuhan, { x: 0, y: 0, lari: false, nunduk: false }); document.querySelectorAll('#kendali .on').forEach(e => e.classList.remove('on')); }
addEventListener('blur', () => { lepas(); jeda(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) jeda(true); }); addEventListener('contextmenu', e => e.preventDefault());
{ // bantalan arah: 4 tombol, bisa digeser antartombol dan miring
  const b = $('arah'), sp = [...b.querySelectorAll('span')]; let id = null; const baca = e => { const r = b.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2; const l = Math.hypot(x, y); if (l < .16) { x = y = 0; } else { const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)) * Math.PI / 4; x = Math.round(Math.cos(a) * 1e3) / 1e3; y = Math.round(Math.sin(a) * 1e3) / 1e3; } sentuhan.x = x; sentuhan.y = y; for (const s of sp) s.classList.toggle('on', { maju: y > .3, mundur: y < -.3, kiri: x < -.3, kanan: x > .3 }[s.dataset.a]); };
  b.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; b.setPointerCapture(id); $('kendali').classList.remove('redup'); baca(e); }); b.addEventListener('pointermove', e => { if (e.pointerId === id) baca(e); }); const up = e => { if (e.pointerId === id) { id = null; sentuhan.x = sentuhan.y = 0; sp.forEach(s => s.classList.remove('on')); } }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  const tahan = (el, k) => { el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('on'); $('kendali').classList.remove('redup'); if (k === 'loncat') mauLoncat = .16; else sentuhan[k] = true; }); const u = () => { el.classList.remove('on'); if (k !== 'loncat') sentuhan[k] = false; }; el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u); el.addEventListener('lostpointercapture', u); }; tahan($('bLari'), 'lari'); tahan($('bNunduk'), 'nunduk'); tahan($('bLoncat'), 'loncat');
  const c = $('layar'); let g = null; c.addEventListener('pointerdown', e => { g = { id: e.pointerId, x: e.clientX, y: e.clientY }; c.setPointerCapture(e.pointerId); }); c.addEventListener('pointermove', e => { if (g && e.pointerId === g.id) { kv.yaw = jepit(kv.yaw + (e.clientX - g.x) * .0055, -2.6, 2.6); kv.pit = jepit(kv.pit + (e.clientY - g.y) * .003, -.35, .5); g.x = e.clientX; g.y = e.clientY; kv.geser = 1.6; } }); const l = () => { g = null; }; c.addEventListener('pointerup', l); c.addEventListener('pointercancel', l);
}
$('bLagi').onclick = mulai; $('tJeda').onclick = () => jeda(true); $('bLanjut').onclick = () => jeda(false); $('bUlang').onclick = () => { mulaiUlang(); main(); hitam = 1; }; $('tSuara').onclick = () => { const x = suara.hidup; suara.bisu(x); $('tSuara').classList.toggle('bisu', x); };
{ const n = ['otomatis', 'tinggi', 'sedang', 'ringan'], b = $('bGrafis'); let i = Math.max(0, n.indexOf(pilih)); b.textContent = 'Grafis: ' + n[i]; b.onclick = () => { i = (i + 1) % n.length; simpan.tulis({ grafis: n[i] }); b.textContent = `Grafis: ${n[i]} (muat ulang halaman)`; }; }

// ---------- gerak pemain
const V0 = { x: 0, z: 0 }; let siklus = 0;
function gerakPemain(dt, ang) {
  let ix = sentuhan.x + (tombol.kanan ? 1 : 0) - (tombol.kiri ? 1 : 0), iy = sentuhan.y + (tombol.maju ? 1 : 0) - (tombol.mundur ? 1 : 0); const l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; } if (keadaan !== 'main' || hitung > 0) { ix = iy = 0; mauLoncat = 0; }
  const lari = (sentuhan.lari || tombol.lari) && l > .1, nd = sentuhan.nunduk || !!tombol.nunduk; p.nunduk = nd && p.diTanah;
  mauLoncat -= dt; p.jatuhT = Math.max(0, p.jatuhT - dt); if (p.kebal) { p.kebalT -= dt; if (p.kebalT <= 0) p.kebal = false; } const jatuh = p.jatuhT > 0; const gerakan = l > .1 && !jatuh;
  // napas
  const g = (med.pijak(p.s + .6, p.d, false) - med.pijak(p.s - .6, p.d, false)) / 1.2, naik = g * Math.sign(p.vs || 1); if (gerakan && lari && !p.ngos && !p.nunduk) p.napas -= dt * (.095 + Math.max(0, naik) * .16); else p.napas += dt * (gerakan ? (naik > .3 ? .055 : .10) : .24); p.napas = jepit(p.napas, 0, 1); if (p.napas <= 0) { p.ngos = true; acara.awas('Kehabisan napas, pelan dulu'); } if (p.ngos && p.napas > .34) p.ngos = false;
  for (const s of [M.lantai - 10, M.kakiTangga - 16]) if (Math.abs(p.s - s) < 4 && p.d > 1.5 && p.napas < .8 && keadaan === 'main') { p.napas = 1; p.ngos = false; acara.bonus(50, 'Wedang jahe, napas penuh'); }
  let maks = p.nunduk ? 1.5 : p.ngos ? 1.7 : lari ? 6.0 : 3.45; maks *= naik > 0 ? 1 - jepit(naik, 0, .7) * .58 : 1 + jepit(-naik, 0, .4) * .25;
  const cy = Math.cos(kv.yaw), sy = Math.sin(kv.yaw); let ts = (iy * cy - ix * sy) * maks, td = (iy * sy + ix * cy) * maks; if (jatuh) { ts = 0; td = 0; } const k = Math.min(1, dt * (p.diTanah ? (gerakan ? 9 : 11) : 1.8)); p.vs += (ts - p.vs) * k; p.vd += (td - p.vd) * k;
  // angin
  let dor = p.dorong; p.dorong *= Math.exp(-dt * 3.2); if (ang.tiup > .05 && keadaan === 'main') { dor += ang.tiup * (p.nunduk ? .35 : 4.6) * (p.diTanah ? 1 : 1.3); if (!p.nunduk && ang.tiup > .3) p.kenaAngin = true; }
  med.kerangka(p.s, F); p.s += p.vs * dt / Math.max(.4, 1 - F.k * p.d); p.d += (p.vd + dor) * dt; p.s = jepit(p.s, 1, med.N - 2.6);
  let hw = med.setengah(p.s); if (Math.abs(p.d) > hw) { if (p.s > M.puncakTangga && ang.tiup > .3 && !p.nunduk && !p.kebal && p.d > 0) acara.kena('angin', -1); p.d = Math.sign(p.d) * campur(Math.abs(p.d), hw, Math.min(1, dt * 14)); } const tg = p.s > M.kakiTangga && p.s < M.puncakTangga; if (tg) { p.sisi = p.sisi || Math.sign(p.d) || 1; if (p.d * p.sisi < .34) p.d = p.sisi * .34; } else p.sisi = 0;
  // lompat + gravitasi
  p.tanah = med.pijak(p.s, p.d, false); if (p.diTanah && mauLoncat > 0 && !jatuh) { p.vy = 5.0; p.diTanah = false; mauLoncat = 0; suara.lompat(); debuKaki(4, .9); }
  if (!p.diTanah) { p.vy -= 11.5 * dt; p.y += p.vy * dt; if (p.y <= p.tanah && p.vy < 0) { const jeblos = p.tanah < tepiTanah() - .55; p.y = p.tanah; p.diTanah = true; suara.langkah(bahan(), 1.6); debuKaki(6, 1.1); guncang = Math.max(guncang, .12); if (!jeblos) for (const r of RETAK) if (r.siap && Math.abs(p.s - r.s) < 3.2) { r.siap = false; acara.bonus(120, 'Lompat retakan'); } } } else p.y = campur(p.y, p.tanah, Math.min(1, dt * 22));
  for (const r of RETAK) { const e = p.s - r.s - r.m * p.d; if (!p.diTanah && Math.abs(e) < .5) r.siap = true; if (p.diTanah && Math.abs(e) < r.l * .42 && p.tanah < tepiTanah() - .6 && keadaan === 'main') { p.kebal = false; acara.kena('retak', 0); p.s = r.s + r.m * p.d + r.l * .5 + 1.0; p.y = med.pijak(p.s, p.d, false); p.vs = 0; r.siap = false; } }
  med.titik(p.s, p.d, Pp); const px = p.pos.x, pz = p.pos.z; p.pos.set(Pp.x, p.y, Pp.z); const wx = (Pp.x - px) / dt, wz = (Pp.z - pz) / dt; p.v = Math.min(8, Math.hypot(p.vs, p.vd));
  if (gerakan && p.v > .25) { const a = Math.atan2(F.tx * p.vs + F.nx * p.vd, F.tz * p.vs + F.nz * p.vd); let da = ((a - p.hadap + Math.PI * 3) % (Math.PI * 2)) - Math.PI; const pt = da * Math.min(1, dt * 10); p.hadap += pt; kita.miring += (jepit(pt / dt * .055, -.24, .24) * Math.min(1, p.v / 4) - kita.miring) * Math.min(1, dt * 7); } else kita.miring *= Math.exp(-dt * 6);
  kita.condong += ((naik > 0 ? naik * .55 : naik * .2) * Math.min(1, p.v) + (lari && gerakan ? .09 : 0) - kita.condong) * Math.min(1, dt * 5);
  kita.akar.position.copy(p.pos); kita.akar.rotation.y = p.hadap; const kd = p.jatuhT;
  kita.gerak(dt, jatuh ? 0 : p.v, { nunduk: p.nunduk || (jatuh && kd < .62) ? 1 : 0, udara: p.diTanah ? 0 : 1, jatuh: kd > .55 ? 1 : 0, sorak: keadaan === 'puncak' && akhirT > .6 ? 1 : 0, capek: p.ngos ? 1 : jepit((.35 - p.napas) * 2, 0, .8) });
  kita.pijak((x, z) => { const dx = x - Pp.x, dz = z - Pp.z; return med.pijak(p.s + dx * F.tx + dz * F.tz, p.d + dx * F.nx + dz * F.nz, true); }, dt);
  // langkah kaki
  const f = Math.floor(kita.fase * 2); if (f !== siklus) { siklus = f; if (p.diTanah && p.v > .6 && !jatuh) { suara.langkah(bahan(), jepit(p.v / 5, .35, 1)); if (p.s > M.lantai - 50 || Math.abs(p.d) > 2.4) debuKaki(p.v > 4 ? 3 : 1, p.v > 4 ? 1 : .7); if (p.v > 4.5 || p.napas < .4) suara.napas(1.2 - p.napas); } }
}
const tepiTanah = () => Math.max(med.pijak(p.s - 2.6, p.d, false), med.pijak(p.s + 2.6, p.d, false)), bahan = () => p.s < M.lantai - 50 && Math.abs(p.d) < 2.4 || p.s > M.kakiTangga && p.s < M.puncakTangga ? 'batu' : 'pasir'; let M = {};

function gerakRival(dt) {
  if (rv.s >= med.N - 3.8) { if (!rv.selesai) rv.selesai = waktu; } const beda = p.s - rv.s, dasar = rv.s < 330 ? 3.95 : rv.s < 750 ? 4.0 : rv.s < M.kakiTangga ? 3.2 : rv.s < M.puncakTangga ? 2.15 : 3.1; let v = keadaan === 'main' && hitung <= 0 ? dasar * (1 + jepit(beda * .007, -.26, .16)) : 0; if (rv.selesai || waktu < .4 && keadaan !== 'main') v = 0; rv.jatuhT -= dt;
  rv.v += (v - rv.v) * Math.min(1, dt * 3); rv.s = Math.min(med.N - 3.6, rv.s + rv.v * dt); const hw = med.setengah(rv.s) * .7; let td = Math.sin(rv.s * .045 + 1) * hw * .6; if (rv.s > M.kakiTangga - 6 && rv.s < M.puncakTangga + 2) td = 1.1; for (const o of rint.tetap) { const e = o.s - rv.s; if (e > -.5 && e < 7 && o.jenis !== 'kayu' && Math.abs(o.d - td) < .9) td = o.d + (td > o.d ? 1 : -1) * 1.0; } if (Math.abs(beda) < 1.2 && Math.abs(td - p.d) < .8) td = p.d + (rv.d > p.d ? .9 : -.9); if (rv.s > med.N - 12) td = p.d > 0 ? -.9 : 1.2;
  rv.d += jepit(td - rv.d, -1.6 * dt, 1.6 * dt); rv.tanah = med.pijak(rv.s, rv.d, false); const lompat = rv.vy !== 0; if (!lompat) { for (const r of RETAK) { const e = r.s + r.m * rv.d - rv.s; if (e > .9 && e < 1.5) rv.vy = 4.7; } for (const o of rint.tetap) if (o.jenis === 'kayu' && Math.abs(rv.d - o.d) < o.lb) { const e = o.s - rv.s; if (e > .6 && e < 1.2) rv.vy = 4.2; } rv.y = rv.tanah; }
  if (rv.vy !== 0) { rv.y += rv.vy * dt; rv.vy -= 11.5 * dt; if (rv.y <= rv.tanah && rv.vy < 0) { rv.y = rv.tanah; rv.vy = 0; } }
  med.titik(rv.s, rv.d, F2); lawan.akar.position.set(F2.x, rv.y, F2.z); const a = Math.atan2(F2.tx, F2.tz) + (rv.selesai ? Math.PI * .8 : 0); lawan.akar.rotation.y = a; lawan.condong = rv.s > 760 && rv.s < M.puncakTangga ? .22 : 0; lawan.gerak(dt, rv.v, { udara: rv.vy !== 0 ? 1 : 0, sorak: rv.selesai && keadaan !== 'main' ? 1 : 0 });
  if (keadaan === 'main') { if (sendirian() && rv.depan && beda > 1.4) { rv.depan = false; acara.bonus(300, 'Nyalip ' + RIVAL); } else if (beda < -1.4) rv.depan = true; }
}

// ---------- main bareng
let hasilKu = 0, hitung = 0, papanNama = null, kabarT = 0, nama = rapikanNama(simpan.baca().nama);
const sendirian = () => ![...bareng.teman.values()].some(t => t.kini);
const kabar = s => { if (keadaan === 'menu') return; const e = $('kabar'); e.textContent = s; e.classList.add('ada'); clearTimeout(kabarT); kabarT = setTimeout(() => e.classList.remove('ada'), 3200); };
const cadangan = {}; // avatar dipakai ulang kalau pemainnya keluar
const bareng = buatBareng({
  profil: () => ({ nama, hasil: hasilKu }), ubah: gambarRuang,
  masuk(t) { let h = 0; for (const c of t.id) h = (h * 31 + c.charCodeAt(0)) >>> 0; t.jenis = ['rival', 'org1', 'org2', 'org3', 'org4'][h % 5]; t.o = cadangan[t.jenis]?.pop() || new Orang(aset[t.jenis], { langkah: t.jenis === 'org2' || t.jenis === 'org3' ? 'jalanf' : 'jalan2' }); t.papan = buatPapan(); t.o.akar.visible = t.papan.visible = false; scene.add(t.o.akar);
    t.titik = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); t.titik.setAttribute('r', 3); t.titik.setAttribute('class', 'titikTeman'); t.titik.style.display = 'none'; $('peta').insertBefore(t.titik, $('titikKita')); gambarRuang(); },
  profilBaru(t, sampai) { t.papan.tulis(t.nama); if (!t.disapa) { t.disapa = true; kabar(t.nama + ' gabung'); } if (sampai) kabar(`${t.nama} sampai puncak, ${jam(t.hasil)}`); gambarRuang(); papanWaktu(); },
  keluar(t, diam) { scene.remove(t.o.akar); t.papan.buang(); (cadangan[t.jenis] ??= []).push(t.o); t.titik.remove(); if (!diam && t.disapa) kabar(t.nama + ' keluar'); },
  mulai(t) { if ((keadaan === 'main' || keadaan === 'jeda') && waktu > 1) kabar(t.nama + ' start lagi dari bawah'); else startBareng(); }, // yang lagi nanjak tidak diulang paksa
});
function buatPapan() { // nama di atas kepala, ditulis sebagai teks halaman supaya selalu tajam dan kebaca
  const e = document.createElement('div'), v = new T.Vector3(); e.hidden = true; $('namaNama').append(e); return { set visible(x) { if (e.hidden === !!x) e.hidden = !x; }, get visible() { return !e.hidden; }, tulis(n) { e.textContent = n; }, buang() { e.remove(); },
    taruh(q, tinggi) { v.set(q.x, q.y + tinggi, q.z); const j = v.distanceTo(kam.position); v.project(kam); const ada = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; e.style.opacity = ada ? jepit(1.6 - j / 90, .45, 1) : 0; e.style.transform = `translate(${((v.x * .5 + .5) * lebar).toFixed(1)}px,${((.5 - v.y * .5) * tinggiL).toFixed(1)}px) translate(-50%,-100%) scale(${jepit(1.12 - j / 60, .74, 1).toFixed(2)})`; } };
}
const FT = {};
function gerakTeman(dt) {
  for (const t of bareng.teman.values()) { const q = bareng.posisi(t); if (!q) { t.o.akar.visible = t.papan.visible = false; t.titik.style.display = 'none'; continue; } med.titik(q.s, q.d, FT); const o = t.o, f = q.f; o.akar.position.set(FT.x, q.y, FT.z); let da = ((q.a - o.akar.rotation.y + 9.4248) % 6.2832) - 3.1416; if (da < -3.1416) da += 6.2832; o.akar.rotation.y += da * Math.min(1, dt * 12); if (o.akar.position.distanceToSquared(p.pos) < 160 * 160) o.gerak(dt, f & 4 ? 0 : q.v, { nunduk: f & 1 ? 1 : 0, udara: f & 2 ? 1 : 0, jatuh: f & 4 ? 1 : 0, sorak: f & 8 ? 1 : 0, capek: f & 16 ? 1 : 0 }); t.tinggi = f & 4 ? .9 : f & 1 ? 1.55 : 2.0; t.titik.style.display = ''; petaT(q.s, t.titik); }
  if (keadaan !== 'menu') kirimKeadaan(dt);
}
function taruhNama() { papanNama.visible = bareng.aktif && !!nama && (keadaan === 'main' || keadaan === 'puncak'); if (papanNama.visible) { if (papanNama.isi !== nama) papanNama.tulis(papanNama.isi = nama); papanNama.taruh(p.pos, p.jatuhT > .55 ? .9 : p.nunduk ? 1.55 : 2.02); } for (const t of bareng.teman.values()) if (t.papan.visible) t.papan.taruh(t.o.akar.position, t.tinggi || 2); }
setInterval(() => { if (!$('ruang').hidden) { for (const t of bareng.teman.values()) bareng.posisi(t); gambarRuang(); } if (bareng.aktif && (keadaan === 'jeda' || document.hidden) && keadaan !== 'menu') kirimKeadaan(0, true); }, 2500); // tetap kelihatan waktu jeda
const kirimKeadaan = (dt, paksa) => bareng.kirim(dt, { s: p.s, d: p.d, y: p.pos.y, v: paksa ? 0 : p.v, hadap: p.hadap, waktu, bendera: (p.nunduk ? 1 : 0) | (p.diTanah ? 0 : 2) | (p.jatuhT > .55 ? 4 : 0) | (keadaan === 'puncak' ? 8 : 0) | (p.ngos ? 16 : 0) }, paksa);
function hudRival() {
  const L = [...bareng.teman.values()].filter(t => t.kini), arah = j => Math.abs(j) < 1.5 ? 'di samping lu' : `${Math.abs(j).toFixed(0)} m di ${j > 0 ? 'depan' : 'belakang'}`; $('titikRival').style.display = L.length ? 'none' : ''; $('online').textContent = bareng.status !== 'mati' ? (L.length ? `${L.length + 1} pendaki online` : { nyambung: 'Nyambungin...', 'nyambung-ok': 'Online', sepi: 'Online, belum ada yang lain', gagal: 'Gagal online, main sendiri dulu', penuh: '' }[bareng.status] ?? 'Online') : '';
  if (!L.length) { $('rival').textContent = rv.selesai ? `${RIVAL} udah di puncak` : `${RIVAL} ${arah(rv.s - p.s)}`; return; }
  L.sort((a, b) => Math.abs(a.kini.s - p.s) - Math.abs(b.kini.s - p.s)); const pos = 1 + L.filter(t => t.kini.s > p.s + .3).length; $('rival').textContent = `${L[0].nama} ${arah(L[0].kini.s - p.s)}, posisi ${pos} dari ${L.length + 1}`;
}
function papanWaktu() { // urutan waktu semua yang sudah sampai puncak di ruang ini
  const o = $('papan'), D = [...bareng.teman.values()]; o.hidden = !D.length || !hasilKu; if (o.hidden) return; const L = [...D.filter(t => t.hasil).map(t => [t.nama, t.hasil]), [nama || 'Lu', hasilKu, true]].sort((a, b) => a[1] - b[1]); const u = L.findIndex(x => x[2]) + 1, sisa = D.length + 1 - L.length;
  $('selisih').textContent = `Waktu lu urutan ${u} dari ${L.length}` + (sisa ? `, ${sisa} masih nanjak` : ''); o.replaceChildren(...L.slice(0, 8).map(([n, w, aku]) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = n; b.textContent = jam(w); li.append(a, b); if (aku) li.className = 'aku'; return li; }));
}
const lagiNanjak = () => [...bareng.teman.values()].some(t => t.kini && !t.hasil && t.waktu > 1);
function startBareng() { if (!med) return; if (keadaan === 'jeda') $('jeda').hidden = true; suara.mulai(); mulaiUlang(); const id = [...bareng.teman.keys(), bareng.id].sort(); p.d = (id.indexOf(bareng.id) - (id.length - 1) / 2) * .85; p.sisi = 0; for (const t of bareng.teman.values()) { t.hasil = 0; t.data.length = 0; } main(); hitam = .8; hitung = 5; hitungMundur.n = 6; }
function hitungMundur(dt) { hitung -= dt; const n = Math.ceil(hitung); if (n === hitungMundur.n) return; hitungMundur.n = n; if (n > 0) { letup(String(n), 'Siap-siap'); suara.poin(-5); } else { letup('Gas!', 'Duluan ke puncak'); suara.poin(4); } }
function cekNama() { nama = rapikanNama($('nama').value); $('nama').value = nama; $('namaSalah').hidden = !!nama; if (!nama) { $('nama').focus(); return false; } simpan.tulis({ nama }); return true; }
const kodeURL = () => /ruang=/i.test(location.hash) ? bacaKode(location.hash) : null; let tamu = false;
const tautan = () => location.href.split('#')[0] + '#ruang=' + bareng.kode;
function gambarRuang() {
  if ($('ruang').hidden && keadaan === 'menu' && !bareng?.aktif) return; const L = [...bareng.teman.values()]; $('ruangTautan').textContent = bareng.kode ? tautan().replace(/^https?:\/\//, '') : ''; $('ruangKode').textContent = (bareng.kode || '').toUpperCase();
  $('ruangOrang').replaceChildren(...[(nama || 'Lu') + ' (lu)', ...L.map(t => t.nama)].map(n => { const li = document.createElement('li'); li.textContent = n; return li; }));
  $('ruangStatus').textContent = { nyambung: 'Lagi nyambungin...', penuh: `Ruang ini udah penuh, maksimal ${bareng.maks} orang.`, gagal: 'Nggak bisa nyambung. Cek internet lu, terus coba lagi.' }[bareng.status] || (lagiNanjak() ? 'Yang lain udah nanjak. Susul mereka!' : L.length ? `${L.length + 1} orang siap. Siapa aja bisa mulai.` : tamu ? 'Belum ada orang di room ini. Tunggu temen lu, atau cek lagi kodenya.' : 'Kirim kode atau link ini ke teman, terus tunggu mereka masuk.');
  $('bStart').disabled = !L.length; $('bStart').textContent = lagiNanjak() ? 'Susul' : 'Mulai bareng'; $('bStart2').hidden = !(bareng.kode && L.length);
}
function bukaRuang(k, ikut) { if (!cekNama()) return; tamu = !!ikut; suara.mulai(); $('menu').hidden = true; $('ruang').hidden = false; $('bSalin').textContent = 'Salin link'; bareng.privat(k); history.replaceState(null, '', '#ruang=' + k); gambarRuang(); }
{ const k = kodeURL(); $('nama').value = nama; if (!bisaOnline) { $('barengMenu').hidden = $('pilihan').hidden = true; $('barengLuar').hidden = false; $('bMulai').textContent = 'Mulai muncak'; $('bMulai').onclick = mulai; }
  else { $('bMulai').textContent = k ? 'Masuk ruang teman' : 'Main online'; $('bMulai').onclick = () => { const r = kodeURL(); if (r) return bukaRuang(r, true); if (!cekNama()) return; p.d = R(-1.8, 1.8); bareng.umum(); mulai(); }; $('bAjak').onclick = () => bukaRuang(kodeBaru()); $('bSendiri').onclick = () => { bareng.keluar(); mulai(); }; if (k) $('bAjak').hidden = $('bKode').hidden = true;
    const isiKode = x => { $('kodeMasuk').hidden = !x; $('bMulai').hidden = $('pilihan').hidden = x; $('kodeSalah').hidden = true; if (x) (rapikanNama($('nama').value) ? $('kode') : $('nama')).focus(); }; $('bKode').onclick = () => isiKode(true); $('bKodeBatal').onclick = () => isiKode(false);
    $('bMasuk').onclick = () => { if (!cekNama()) return; const r = bacaKode($('kode').value); $('kodeSalah').hidden = !!r; if (!r) return $('kode').focus(); isiKode(false); bukaRuang(r, true); }; $('kode').onkeydown = e => { if (e.key === 'Enter') $('bMasuk').click(); };
    setTimeout(() => bareng.sambung().catch(() => { }), k ? 0 : 2500); }
  const go = () => { if (!lagiNanjak()) bareng.ajakMulai(); startBareng(); }; $('bStart').onclick = $('bStart2').onclick = go; $('bBatal').onclick = () => { bareng.keluar(); history.replaceState(null, '', location.pathname + location.search); $('bMulai').textContent = 'Main online'; $('bAjak').hidden = $('bKode').hidden = false; $('ruang').hidden = true; $('menu').hidden = false; };
  $('bSalin').onclick = async () => { const u = tautan(); try { if (sentuh && navigator.share) await navigator.share({ title: 'Muncak Bromo', text: 'Muncak Bromo bareng yuk', url: u }); else { await navigator.clipboard.writeText(u); $('bSalin').textContent = 'Udah kesalin'; } } catch (e) { if (e?.name !== 'AbortError') $('bSalin').textContent = 'Tahan link di atas buat nyalin'; } };
  $('nama').onkeydown = e => { if (e.key === 'Enter') ($('kodeMasuk').hidden ? $('bMulai') : $('kode').value ? $('bMasuk') : $('kode'))[$('kodeMasuk').hidden || $('kode').value ? 'click' : 'focus'](); }; addEventListener('hashchange', () => { if (keadaan === 'menu' && $('ruang').hidden && bisaOnline) $('bMulai').textContent = kodeURL() ? 'Masuk ruang teman' : 'Main online'; }); }

// ---------- kamera
const ar = new T.Vector3(), tj = new T.Vector3(), tp = new T.Vector3(); let sudutHalus = null;
function kamera(dt, ang) {
  med.kerangka(p.s + 5, F2); const a0 = Math.atan2(F2.tx, F2.tz); if (sudutHalus === null || !kv.siap) sudutHalus = a0; let da = ((a0 - sudutHalus + Math.PI * 3) % (Math.PI * 2)) - Math.PI; sudutHalus += da * Math.min(1, dt * 2.4);
  kv.geser -= dt; if (kv.geser < 0 && p.v > .4 && keadaan === 'main') { kv.yaw *= Math.exp(-dt * 1.5); kv.pit *= Math.exp(-dt * 1.5); }
  const tegak = kam.aspect < .8, lj = jepit((p.v - 3) / 3, 0, 1); let jr = (tegak ? 4.1 : 3.25) + lj * .55, tinggi = 1.55, geserX = tegak ? .0 : .55, yaw = sudutHalus - kv.yaw, fov = (tegak ? 70 : 57) + lj * 7;
  const sl = (med.pijak(Math.min(med.N, p.s + 9), 0, false) - med.pijak(Math.max(0, p.s - 1.5), 0, false)) / 10.5; let pit = jepit(sl * .55, -.4, .30) - .03 - kv.pit;
  if (keadaan === 'menu') { yaw -= .30 + Math.sin(performance.now() * .00016) * .05; jr = tegak ? 4.6 : 3.5; geserX = tegak ? -.2 : -1.15; tinggi = 1.35; pit = tegak ? .10 : .07; fov = tegak ? 66 : 50; }
  if (keadaan === 'puncak') { const u = halus(0, 7, akhirT), as = Math.atan2(G.uSurya.value.x, G.uSurya.value.z); let d = ((as + .42 - sudutHalus + Math.PI * 3) % (Math.PI * 2)) - Math.PI; yaw = sudutHalus + d * u + Math.sin(akhirT * .1) * .05; jr = campur(jr, tegak ? 6 : 5.2, u); tinggi = campur(1.5, 1.7, u); pit = campur(pit, .03, u); geserX = campur(.55, tegak ? 0 : -1.5, u); fov = campur(fov, 52, u); }
  ar.set(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit)); const rx = -Math.cos(yaw), rz = Math.sin(yaw);
  tj.copy(p.pos); tj.y = campur(p.pos.y, p.tanah, .35) + tinggi - (p.nunduk ? .28 : 0); tp.copy(tj).addScaledVector(ar, -jr); tp.x += rx * geserX; tp.z += rz * geserX; tp.y += .12;
  const mn = Math.max(med.tinggi(tp.x, tp.z), p.s > M.kakiTangga - 4 && p.s < M.puncakTangga + 5 ? med.pijak(jepit(p.s - jr * Math.cos(kv.yaw), M.kakiTangga, M.puncakTangga), 0, false) + .3 : -99) + .55; if (tp.y < mn) tp.y = mn;
  if (!kv.siap) { kv.pos.copy(tp); kv.lihat.copy(tj); kv.siap = true; } const kh = 1 - Math.exp(-dt * 13), kvv = 1 - Math.exp(-dt * 7.5); kv.pos.x += (tp.x - kv.pos.x) * kh; kv.pos.z += (tp.z - kv.pos.z) * kh; kv.pos.y += (tp.y - kv.pos.y) * kvv; if (kv.pos.y < mn - .15) kv.pos.y = mn - .15;
  tp.copy(tj).addScaledVector(ar, 9); tp.x += rx * geserX * .75; tp.z += rz * geserX * .75; kv.lihat.x += (tp.x - kv.lihat.x) * kh; kv.lihat.z += (tp.z - kv.lihat.z) * kh; kv.lihat.y += (tp.y - kv.lihat.y) * kvv;
  guncang = Math.max(0, guncang - dt * 1.5); const t = performance.now() * .001, g = guncang * guncang * .22 + lj * .010 + ang.tiup * .03; const ay = Math.abs(Math.sin(kita.fase * 6.283)) * .022 * Math.min(1, p.v / 4);
  kam.position.copy(kv.pos); kam.position.y += ay; kam.lookAt(kv.lihat); kam.rotateZ(Math.sin(t * 23) * g * .35 - kita.miring * .10); kam.rotateX(Math.sin(t * 31 + 1) * g * .45); kam.rotateY(Math.sin(t * 27 + 2) * g * .4);
  kam.fov += (fov - kam.fov) * Math.min(1, dt * 4); kam.updateProjectionMatrix(); kam.updateMatrixWorld(); efek.akhir.laju.value = lj * .055 * (keadaan === 'main' ? 1 : 0); efek.akhir.gerak.value = jepit(.5 * .0166 / Math.max(dt, .004), .1, .7);
}

// ---------- cuaca & asap
let tK = 0, tS = 0, tP = 0; const kawah = () => { const b = data.bromo; return { x: b[0], y: 34, z: b[1] }; };
const plum = (t = 0, k = 1) => { const c = kawah(); asap.sembur({ x: c.x + R(-16, 16), y: c.y + R(0, 14), z: c.z + R(-16, 16), vx: R(1.6, 3.4), vy: R(5.2, 7.4) * k, vz: R(-1.2, .4), u: R(24, 32), s0: 24, s1: R(95, 135), a: .52, c: [.86, .84, .84], t, pr: .10, masuk: .08 }); };
function semburAwal() { for (let i = 0; i < 74; i++) { const u = R(0, 27); const c = kawah(); asap.sembur({ x: c.x + R(-16, 16) + 2.5 * u, y: c.y + 6.3 * u, z: c.z + R(-16, 16) - .4 * u, vx: 2.5, vy: 6.3, vz: -.4, u: 30, s0: 24, s1: R(95, 135), a: .52, c: [.86, .84, .84], t: u, pr: .1, masuk: .08 }); }
  for (let i = 0; i < 9; i++) asap.sembur({ x: 960 + i * 62, y: 1290 + i * 52 + R(-20, 20), z: -5250 + R(-40, 40), vx: .8, vy: .5, u: 1e5, s0: 190 + i * 60, s1: 190 + i * 60, a: .62 - i * .045, c: [.9, .85, .85], pr: 0, masuk: 1e-6 });
  for (let i = 0; i < 16; i++) { const a = R(0, 6.28), r = R(180, 560); asap.sembur({ x: -40 + Math.cos(a) * r, y: R(3, 9), z: -60 + Math.sin(a) * r * .8, vx: .7, u: 1e5, s0: R(90, 170), s1: R(90, 170), a: .10, c: [.9, .88, .86], pr: 0, masuk: 1e-6 }); } }
function cuaca(dt, ang) {
  tK += dt; tP += dt; tS += dt; if (tP > .40) { tP = 0; plum(); } if (rint.letus()) for (let i = 0; i < 16; i++) plum(0, R(1.3, 2.4));
  const d = G.uDebu.value; d.w += ((ang.badai * .020 + ang.tiup * ang.badai * .022) - d.w) * Math.min(1, dt * 1.6); const y = p.pos.y, k = G.uKabut.value; k.x += (campur(.0014, .020, halus(12, 52, y)) - k.x) * Math.min(1, dt * .8); k.z = 9;
  G.uAngin.value.set(1, .15).multiplyScalar(.7 + ang.tiup * 1.8 + ang.badai * .6);
  const laju = ang.badai * 26 + ang.tiup * 16 + (p.s > M.lantai && p.s < M.kakiTangga - 60 ? 2.2 : 0); if (tS * laju > 1) { tS = 0; med.kerangka(p.s + R(-3, 26), F2); const sd = R(-22, 6), b = ang.badai + ang.tiup; asap.sembur({ x: F2.x + F2.nx * sd, y: med.dasar(F2.x + F2.nx * sd, F2.z + F2.nz * sd) + R(.1, b > .3 ? 3.5 : .5), z: F2.z + F2.nz * sd, vx: F2.nx * (5 + b * 9), vy: R(-.1, .4), vz: F2.nz * (5 + b * 9), u: R(1.6, 2.8), s0: b > .3 ? 2.5 : 1.2, s1: b > .3 ? R(6, 10) : 3.4, a: b > .3 ? .20 : .10, c: [.60, .52, .44], pr: 1 }); }
  buka = campur(buka, 1 - ang.badai * .06, Math.min(1, dt)); efek.akhir.buka.value = buka;
}

// ---------- HUD
let petaT, hudT = 0;
function petaHud() { const n = 70, a = []; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i <= n; i++) { med.titik(i / n * med.N, 0, F); a.push([F.x, F.z]); x0 = Math.min(x0, F.x); x1 = Math.max(x1, F.x); z0 = Math.min(z0, F.z); z1 = Math.max(z1, F.z); } const k = Math.min(54 / (x1 - x0), 114 / (z1 - z0)), q = ([x, z]) => [30 + (x - (x0 + x1) / 2) * k, 60 + (z - (z0 + z1) / 2) * k]; const d = 'M' + a.map(e => q(e).map(v => v.toFixed(1)).join(' ')).join('L'); $('petaGaris').setAttribute('d', d); const g = $('petaLewat'); g.setAttribute('d', d); const pj = g.getTotalLength(); g.style.strokeDasharray = pj; petaT = (s, el) => { med.titik(s, 0, F); const [x, y] = q([F.x, F.z]); el.setAttribute('cx', x); el.setAttribute('cy', y); return pj * (1 - s / med.N); }; }
function hud(dt) {
  awasT -= dt; if (awasT < 0) $('awas').classList.remove('ada'); hudT -= dt; if (hudT > 0) return; hudT = .06; const b = simpan.terbaik ??= simpan.baca().waktu || 0;
  $('waktu').firstChild.textContent = jam(waktu); $('waktu').lastChild.textContent = b ? 'terbaik ' + jam(b) : ''; $('tinggi').firstChild.textContent = angka(mdpl(p.y)); $('poin').textContent = angka(poin); $('napas').firstChild.style.transform = `scaleX(${p.napas.toFixed(3)})`; $('napas').classList.toggle('habis', p.ngos || p.napas < .22);
  hudRival(); petaT(rv.s, $('titikRival')); $('petaLewat').style.strokeDashoffset = petaT(p.s, $('titikKita'));
  let t = 0; TAHAP.forEach((x, i) => { if (p.s >= x[0]) t = i; }); if (t > tahap && keadaan === 'main') { tahap = t; const e = $('tahap'); e.firstChild.textContent = TAHAP[t][1]; e.lastChild.textContent = TAHAP[t][2]; e.classList.add('ada'); clearTimeout(hud.t); hud.t = setTimeout(() => e.classList.remove('ada'), 4200); }
}

// sembunyikan makhluk & jip yang tak terlihat kamera (yang dekat tetap ada demi bayangannya)
const bingkai = new T.Frustum(), mPV = new T.Matrix4(), bola = new T.Sphere();
const hematOrang = o => { if (!o?.bayang) return; const j = o.akar.position.distanceToSquared(p.pos); o.bayang(j < 27 * 27); o.jarang = j < 24 * 24 ? 1 : j < 60 * 60 ? 2 : 4; };
function pangkas() { hematOrang(lawan); for (const o of rint.penonton) hematOrang(o); for (const b of rint.semua) if (b.hidup) hematOrang(b.i); for (const t of bareng.teman.values()) hematOrang(t.o); bingkai.setFromProjectionMatrix(mPV.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse.copy(kam.matrixWorld).invert())); const cek = (o, r) => { bola.center.copy(o.position); bola.center.y += 1.1; const d = bola.center.distanceTo(kam.position); bola.radius = r + 1; if (r < 2 && d < (o.mepet ? 2 : 1.6)) { o.mepet = true; return false; } o.mepet = false; return d < 16 || d < 260 * mutu.pandang && bingkai.intersectsSphere(bola); }; for (const b of rint.semua) if (b.hidup) b.akar.visible = cek(b.akar, 2.5); for (const o of rint.penonton) o.akar.visible = o.akar.visible && cek(o.akar, 1); lawan.akar.visible = sendirian() && cek(lawan.akar, 1); for (const t of bareng.teman.values()) if (t.o) { t.o.akar.visible = !!t.kini && cek(t.o.akar, 1); t.papan.visible = t.o.akar.visible; } taruhNama(); }

// ---------- putaran utama
let lalu = 0, rata = 16, cek = 0; const fok = new T.Vector3();
function atur(dt) {
  if (hitung > 0) hitungMundur(dt); else if (keadaan === 'main') waktu += dt; if (keadaan === 'puncak') { akhirT += dt; if (akhirT > 2.6 && $('hasil').hidden) { $('hasil').hidden = false; tutup(true); $('hud').hidden = true; keadaan = 'hasil'; simpan.terbaik = undefined; } } else if (keadaan === 'hasil') akhirT += dt;
  const sebelum = keadaan; if (sebelum === 'hasil') keadaan = 'puncak';
  const ang = uji.ang = rint.perbarui(dt, p, keadaan === 'main' && hitung <= 0); gerakPemain(dt, ang); gerakRival(dt); gerakTeman(dt); hias.perbarui(dt, p.s, p.pos); if (keadaan === 'main' && p.s >= med.N - 3.2) selesai(); kamera(dt, ang); if (sebelum === 'hasil') keadaan = 'hasil';
  cuaca(dt, ang); asap.perbarui(dt, kam); tumbuh.sembunyi(p.pos); med.lod(kam.position.x, kam.position.z); pangkas(); suara.perbarui(dt, ang.tiup + ang.badai * .4 + (p.s > M.puncakTangga ? .18 : 0), ang.badai > .3 || p.s > M.kakiTangga && p.s < med.N - 10);
  G.uWaktu.value += dt; G.uMata.value.copy(kam.position); G.uInv.value.copy(kam.matrixWorld); G.uPemain.value.copy(p.pos); const e = efek.akhir; e.sakit.value *= Math.exp(-dt * 1.7); hitam = Math.max(0, hitam - dt * 1.1); e.gelap.value = hitam * hitam;
  kam.getWorldDirection(ar); fok.copy(p.pos).addScaledVector(ar.setY(0).normalize(), 13); sua.ikut(fok, mutu.nama === 'tinggi' ? 24 : 20); hud(dt);
}
function putar(t) {
  requestAnimationFrame(putar); const mentah = t - lalu; lalu = t; const diam = keadaan === 'jeda'; if (uji.beku || diam && !gantiUkuran) return; renderer.info.reset(); if (gantiUkuran) { gantiUkuran = false; ukur(); }
  if (!diam) { atur(jepit(mentah / 1000, .001, .05)); if (mentah < 250) aturKetajaman(mentah); } efek.render(scene, kam, G.uWaktu.value);
}
// Ketajaman menyesuaikan kekuatan perangkat, lalu menetap: tidak naik lagi ke tingkat yang tadi terbukti berat.
const ingat = simpan.baca().tajam, kunciTajam = mutu.nama + Math.round(devicePixelRatio * 10); // mulai dari ketajaman yang cocok waktu main terakhir
let atap = 1, sejak = 0, awal = null, tetapkan = false; if (pilih === 'otomatis' && ingat?.k === kunciTajam) skala = jepit(ingat.s, .5, 1);
function aturKetajaman(ms) {
  rata += (ms - rata) * .05; cek += ms; sejak += ms; if (cek < 1500 || tetapkan) return; cek = 0; let baru = skala;
  if (rata > 24) {
    if (skala > .5) { awal ??= { skala, rata }; atap = Math.min(atap, skala * .95); baru = Math.max(.5, skala * .84); }
    else if (awal && rata > awal.rata * .9) { baru = Math.max(.75, awal.skala * .85); atap = baru; tetapkan = true; } // sudah paling ringan tapi sama saja (misalnya layar dibatasi 30 fps): pakai yang lebih tajam lalu diam
    else if (mutu.ao) { mutu.ao = false; mutu.msaa = 2; efek.lupa(); gantiUkuran = true; }
  } else { if (sejak > 9000) awal = null; if (rata < 17.6 && sejak > 9000 && skala < atap - .02) baru = Math.min(atap, skala * 1.08); }
  if (Math.abs(baru - skala) > .01) { skala = baru; sejak = 0; gantiUkuran = true; simpan.tulis({ tajam: { k: kunciTajam, s: +skala.toFixed(3) } }); }
}
const uji = window.muncak = { beku: false, renderer, mutu, RETAK, bareng, get hitung() { return hitung; }, get med() { return med; }, get p() { return p; }, get rv() { return rv; }, get keadaan() { return keadaan; }, tombol, atur, kv, potong: () => efek.potong(), scene, kam, gambar() { renderer.info.reset(); efek.render(scene, kam, G.uWaktu.value); }, get rint() { return rint; }, get info() { return { poin, jatuhN, waktu, skala, rata, segitiga: renderer.info.render.triangles, gambar: renderer.info.render.calls, asap: asap.jumlah }; }, mulai, acara };
muat().catch(e => { console.error(e); $('muat').lastElementChild.textContent = 'Gagal memuat. Coba muat ulang halamannya.'; });
Object.defineProperty(uji, 'siap', { get: () => !$('siap').hidden });
