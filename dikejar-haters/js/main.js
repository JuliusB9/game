// Dikejar Haters. Game by JuliusB9
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { buatBahan, muatFoto, kolong, panggangAO, G, rnd, pick, clamp, lerp, smooth } from './bahan.js';
import { buatKota, JALUR, POTONG } from './kota.js';
import { buatLensa } from './lensa.js';
import { buatLangit, SEHARI, sebutan } from './langit.js';
import { buatSuara } from './suara.js';

const $ = i => document.getElementById(i);

// ================================================================ Aturan main. Semua angka kesulitan ada di sini
const RULES = {
  lari: m => Math.min(23, 11 + m * .0052),                  // kecepatan (meter per detik) menurut jarak
  jarak: (m, v) => v * (1.32 - Math.min(.3, m / 9000)) + 3, // jarak antar baris rintangan
  gravitasi: 31, lompat: 10.4, guling: .74,
  jauh: 9, dekat: 1.25, sabar: 7,                            // jarak haters: normal, pas kesandung, dan berapa detik mereka nempel
  lempar: () => rnd(9, 15), lemparMulai: 260,
  item: () => rnd(190, 300), magnet: 9, payung: 7, ojol: 10,
  kali: m => Math.min(6, 1 + Math.floor(m / 600)), hati: 5,
  isi: { gerobak: 5, bajaj: 5, angkot: 4, bus: 3, motor: 3, portal: 4, jemuran: 4, spanduk: 3, galian: 4, lapak: 4, kursi: 3, polisitidur: 3, genangan: 2 },
};
const URUTAN = [['kampung', 'Kampung Melayu'], ['sudirman', 'Jalan Sudirman'], ['kotatua', 'Kota Tua']], PER_WILAYAH = 6;
const OMEL = ['Woi, jangan lari!', 'Caption lo kepanjangan!', 'Kok ganteng sih, sebel!', 'Follback gw mana?!', 'Utang gw bayar dulu!', 'Story lo kebanyakan!', 'Ngakunya OTW, mana?!', 'Fotonya filter semua!', 'Unfollow massal!', 'Rambut lo kebagusan!', 'Balikin kuota gw!', 'Chat gw dibaca doang!', 'Kontennya itu mulu!', 'Mantan gw suka sama lo!'];
const KALAH = ['Haters berhasil ngumpul. Kolom komentar lo penuh.', 'Lo dikepung. Sekarang harus dengerin komentar mereka satu-satu.', 'Ketangkep! Mereka cuma mau follback, katanya.', 'Kaki lo kalah cepat sama jempol netizen.'];

export async function mulai(support) {
  const store = { get: k => { try { return localStorage.getItem('dikejar-haters-' + k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem('dikejar-haters-' + k, v) } catch {} } };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, hp = matchMedia('(pointer:coarse)').matches;
  let gfx = store.get('grafis'); if (gfx !== 'tinggi' && gfx !== 'hemat') gfx = 'otomatis';
  let level = gfx === 'otomatis' ? (hp ? 'sedang' : 'tinggi') : gfx; const FINE = level === 'tinggi' ? 1 : .5;

  await Promise.race([Promise.all([document.fonts.load('40px Chango', 'PECEL'), document.fonts.load('800 40px Rubik', 'WARTEG')]), new Promise(r => setTimeout(r, 3500))]).catch(() => {});
  const renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: level === 'hemat', powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, .1, 900);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()), bahan = buatBahan(FINE, aniso, await muatFoto(FINE, aniso)), { M, Susun } = bahan;
  const kota = buatKota(bahan), langit = buatLangit(scene, renderer, bahan, FINE), S = buatSuara(store);

  // ---------------------------------------------------------------- Karakter
  const loader = new GLTFLoader().register(p => { p.textureLoader = new T.TextureLoader(); return { name: 'gambar-biasa' } }), muat = n => loader.loadAsync(`model/${n}.glb`), [heroG, ...hatG] = await Promise.all(['hero', 1, 2, 3, 4, 5, 6].map(n => muat(n === 'hero' ? n : 'hater-' + n)));
  function orang(g, obj) {
    const o = { g: new T.Group(), mix: new T.AnimationMixer(obj), act: {}, now: null }; obj.rotation.y = Math.PI; o.g.add(obj); scene.add(o.g);
    obj.traverse(m => { if (m.material?.name === 'Kepala') { m.material.envMapIntensity = .55; m.material.roughness = 1.25; m.material.specularIntensity = .25 } });
    obj.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false } });
    for (const c of g.animations) { const a = o.act[c.name] = o.mix.clipAction(c); if (['lompat', 'mendarat', 'guling', 'oleng', 'jatuh', 'lempar'].includes(c.name)) { a.setLoop(T.LoopOnce); a.clampWhenFinished = true } }
    o.play = (n, fade = .14, speed = 1, dari = 0) => { const a = o.act[n]; if (!a) return; a.timeScale = speed; if (o.now === n) return; const b = o.act[o.akhir]; a.reset(); a.setEffectiveWeight(1); a.time = dari; a.play(); if (b && b !== a) a.crossFadeFrom(b, fade, false); o.now = o.akhir = n };
    return o;
  }
  const hero = orang(heroG, heroG.scene), kepala = heroG.scene.getObjectByName('head'), pinggul = heroG.scene.getObjectByName('pelvis');
  const bulat = new T.Group(); { const c = new T.Mesh(new T.CylinderGeometry(.24, .24, .2, 20)); c.position.set(0, .1, 0); c.castShadow = true; bulat.add(c) } const jejak = kolong(bulat, .5), tapak = [hero, ...Array(6)].map(() => { const j = jejak.clone(); scene.add(j); return j });
  const POS = [[-.72, 0], [.74, .3], [0, .95], [-1.45, 1.1], [1.5, 1.35], [.6, 2.0]];
  const haters = hatG.map((g, i) => { const o = orang(g, g.scene); o.dx = POS[i][0]; o.dz = POS[i][1]; o.x = o.dx; o.g.scale.setScalar(rnd(.96, 1.04)); o.play('lari'); o.mix.setTime(i * .13); return o });
  const helm = kota.helm(new Susun(), .62).build(), motor = panggangAO(kota.motor(undefined, -1, false, '#159a48').build()), payung = kota.payung(new Susun(), 0).build(); helm.visible = motor.visible = payung.visible = false; scene.add(helm, motor, payung);

  // ---------------------------------------------------------------- Rintangan dan potongan kota: dibuat sekali, dipakai ulang
  const kolam = {}, ambil = (k, buat) => { const p = (kolam[k] ??= []), o = p.pop() ?? buat(); o.visible = true; if (!o.parent) scene.add(o); return o }, balik = (k, o) => { o.visible = false; kolam[k].push(o) };
  const cetakan = {}; for (const [n, r] of Object.entries(kota.R)) cetakan[n] = r.bikin().map(k => { const o = panggangAO(k.build()); if (r.tipe !== 'licin') o.add(kolong(o)); return o });
  const tanah = {}; for (const [w, n] of Object.entries(kota.JENIS)) { tanah[w] = []; for (let i = 0; i < n; i++) { tanah[w].push(kota.W[w](i)); if (i % 2) await new Promise(r => setTimeout(r)) } }
  const gapura = kota.gapura(), kereta = kota.kereta(); scene.add(gapura, kereta);
  const petak = new Map();
  function aturPetak() {
    const a = Math.floor((g.m - 100) / POTONG), b = Math.floor((g.m + 200) / POTONG);
    for (const [i, p] of petak) if (i < a || i > b) { balik(p.k, p.o); petak.delete(i) }
    for (let i = a; i <= b; i++) if (!petak.has(i)) { const w = URUTAN[(((Math.floor(i / PER_WILAYAH) % 3) + 3) % 3)][0], v = ((i % kota.JENIS[w]) + kota.JENIS[w]) % kota.JENIS[w], k = 'p_' + w + v; petak.set(i, { k, o: ambil(k, () => tanah[w][v].clone()) }) }
    for (const [i, p] of petak) p.o.position.z = g.m - i * POTONG;
    const q = Math.round(g.m / POTONG / PER_WILAYAH + .1) * PER_WILAYAH * POTONG; gapura.position.z = g.m - q; gapura.visible = q > 40;
    kereta.position.set(16, 9.2, ((g.t * 16 + g.m) % 700) - 400); kereta.visible = Math.floor((g.m - kereta.position.z) / POTONG / PER_WILAYAH) % 3 === 1;
  }

  // ---------------------------------------------------------------- Hati dan partikel
  const hatiMat = new T.MeshStandardMaterial({ color: 0xff3d72, roughness: .25, metalness: .2, emissive: 0xff2a63, emissiveIntensity: .55 }), MAXH = 160, hatiMesh = new T.InstancedMesh(kota.hati, hatiMat, MAXH); hatiMesh.frustumCulled = false; hatiMesh.castShadow = true; scene.add(hatiMesh);
  const PN = 220, pm = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ roughness: .8, transparent: true, opacity: .9 }), PN); pm.frustumCulled = false; scene.add(pm); const part = Array.from({ length: PN }, () => ({ l: 0 })); let pi = 0; pm.setColorAt(0, new T.Color(1, 1, 1));
  const D = new T.Object3D(), Z0 = new T.Matrix4().makeScale(0, 0, 0), KOL = new T.Color();
  const semprot = (n, x, y, z, col, v = 3, s = .08, l = .6, up = 1) => { for (let i = 0; i < n; i++) { const p = part[pi = (pi + 1) % PN]; Object.assign(p, { x: x + rnd(-.25, .25), y: y + rnd(-.1, .1), z: z + rnd(-.2, .2), vx: rnd(-v, v), vy: rnd(.3, 1) * v * up, vz: rnd(-v, v) * .6 + v * .3, s: s * rnd(.3, .75), l: l * rnd(.6, 1.2), m: l }); pm.setColorAt(pi, KOL.set(Array.isArray(col) ? pick(col) : col)) } pm.instanceColor.needsUpdate = true };
  const itemMesh = { magnet: kota.magnet(), payung: kota.payung(new Susun(), -.45).build(), ojol: kota.helm().build() }; itemMesh.payung.children.forEach(c => c.geometry.scale(.55, .55, .55)); const cincin = new T.Mesh(new T.TorusGeometry(.62, .035, 8, 40), new T.MeshBasicMaterial({ color: 0xffe14d, toneMapped: false }));
  for (const o of Object.values(itemMesh)) { o.visible = false; scene.add(o) } scene.add(cincin); cincin.visible = false;
  const ITEM = { magnet: { nama: 'Magnet hati', c: '#ff4f7d' }, payung: { nama: 'Payung terbang', c: '#ffd52e' }, ojol: { nama: 'Ojol dadakan', c: '#35d07a' } };
  const sandal = kota.sandal(); sandal.visible = false; scene.add(sandal);
  const target = new T.Mesh(new T.RingGeometry(.52, .7, 40), new T.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: .9, toneMapped: false, depthWrite: false })); target.rotation.x = -Math.PI / 2; target.visible = false; scene.add(target);

  // ================================================================ Keadaan permainan
  const g = { mode: 'menu', m: 40, v: 7, t: 0, hari: SEHARI * .045, obs: [], hati: [], item: null };
  const X = l => (l - 1) * JALUR;
  function reset() {
    for (const o of g.obs) balik(o.k, o.mesh); hero.g.visible = true;
    Object.assign(g, { m: 40, asal: 40, v: 9, x: 0, y: 0, vy: 0, jalur: 1, dari: 1, udara: false, guling: 0, sempoyong: 0, kebal: 0, jarak: 1.9, kesandung: 0, obs: [], hati: [], item: null, itemNext: 40 + 150, baris: 40 + 46, aman: 1, sibuk: [0, 0, 0], lempar: RULES.lemparMulai / 14, tembak: null, nHati: 0, skor: 0, magnet: 0, payung: 0, ojol: 0, rekor: +store.get('rekor') || 0, pecah: false, mundur: 0, kaki: 0, langit: 0, usai: 0, goyang: 0, teriak: false, miring: 0, basah: 0 });
    itemMesh.magnet.visible = itemMesh.payung.visible = itemMesh.ojol.visible = cincin.visible = sandal.visible = target.visible = false;
  }

  // ---------------------------------------------------------------- Nyusun rintangan. Selalu ada satu jalur yang bisa dilewatin
  const timbang = n => { let s = 0; for (const k of n) s += RULES.isi[k]; let r = Math.random() * s; for (const k of n) if ((r -= RULES.isi[k]) < 0) return k; return n[0] };
  const PENUH = ['gerobak', 'bajaj', 'angkot', 'bus', 'motor'], RENDAH = ['galian', 'lapak', 'kursi'], TINGGI = ['portal', 'jemuran', 'spanduk'];
  function taruh(n, l, s) { const r = kota.R[n], i = Math.floor(rnd(cetakan[n].length)), k = 'r_' + n + i, o = { n, r, l, x: X(l), s, len: r.len, k, mesh: ambil(k, () => cetakan[n][i].clone()) }; o.mesh.rotation.set(0, 0, 0); o.mesh.position.y = 0; g.obs.push(o); return o }
  const deret = (l, s, n, y = 0, busur = 0) => { for (let i = 0; i < n; i++) if (g.hati.length < MAXH) g.hati.push({ x: X(l), s: s + i * 1.7, y: .95 + y + (busur ? Math.sin((i + .5) / n * Math.PI) * busur : 0) }) };
  function baris() {
    const s = g.baris, m = s - 40, v = RULES.lari(m), gap = RULES.jarak(m, v), lama = g.aman, bebas = l => g.sibuk[l] < s - 1.5;
    let pilih = [lama - 1, lama, lama + 1].filter(l => l >= 0 && l < 3 && bebas(l)); if (!pilih.length) pilih = [lama]; const aman = g.aman = pick(pilih), berat = Math.min(1, m / 1600);
    const naik = m > 120 && Math.random() < .13 && [0, 1, 2].filter(l => l !== aman && bebas(l));
    // Jalur tengah masih ketutup bus: kiri dan kanan jangan dibikin buntu, orang nggak bisa nyebrang
    const terjepit = g.sibuk[1] > s - v * .7; let isi = false;
    for (let l = 0; l < 3; l++) { if (!bebas(l)) { isi = true; continue }
      if (naik && naik.length && l === naik[0]) { taruh('tanjak', l, s); const n = 1 + Math.floor(rnd(1.4 + berat)); for (let i = 0; i < n; i++) taruh('bus', l, s + 6 + i * 11.7); deret(l, s + 2, 3, 1.3); deret(l, s + 8, n * 6, 3.02); g.sibuk[l] = s + 6 + n * 11.7 + 3; isi = true; continue }
      if (l === aman) { const r = Math.random(); if (r < .3 + berat * .28) { const n = timbang([...RENDAH, ...TINGGI, 'polisitidur']); taruh(n, l, s); isi = true; if (kota.R[n].tipe === 'lompat') deret(l, s - 3.8, 5, 0, 1.25); else deret(l, s - 2.4, 4, -.45) } else { if (r > .9) taruh('genangan', l, s); deret(l, s - 3, 5) } continue }
      if (Math.random() < .58 + berat * .22) { const n = timbang(!terjepit && Math.random() < .66 ? PENUH : [...RENDAH, ...TINGGI]), o = taruh(n, l, s); g.sibuk[l] = s + o.len + (n === 'motor' ? 24 : 1); isi = true } }
    if (!isi) taruh(pick(RENDAH), (aman + 1) % 3, s);
    if (m > 80 && Math.random() < .06) { for (let l = 0; l < 3; l++) if (g.sibuk[l] < s + gap * .5 - 3) taruh('polisitidur', l, s + gap * .5 + 2) }
    else if (Math.random() < .6) { const a = X(lama), b = X(aman); for (let i = 1; i < 5; i++) if (g.hati.length < MAXH && g.sibuk[aman] < s) g.hati.push({ x: lerp(a, b, smooth(.2, .8, i / 5)), s: s - gap + 3 + i * (gap - 7) / 5, y: .95 }) }
    if (s > g.itemNext && !g.item) { const h = Object.keys(ITEM).filter(k => !g[k]); g.item = { n: pick(h.length ? h : ['magnet']), x: X(aman), s: s + gap * .5 }; g.itemNext = s + RULES.item() }
    g.baris = s + gap;
  }

  // ---------------------------------------------------------------- Tulisan
  let seruT; const seru = (t, bahaya) => { const e = $('seru'); e.textContent = t; e.className = 'on' + (bahaya ? ' bahaya' : ''); clearTimeout(seruT); seruT = setTimeout(() => e.className = bahaya ? 'bahaya' : '', 1300) };
  const kata = Array.from({ length: 5 }, () => { const e = document.createElement('div'); e.className = 'kata'; $('kata').append(e); return { e, o: null, t: 0 } }), vv = new T.Vector3(); let omelNext = 2, omelan = [];
  const ngomel = (o, lama = 1.7) => { const k = kata.find(k => k.t <= 0); if (!k || kata.some(q => q.t > 0 && q.o === o)) return; if (!omelan.length) omelan = [...OMEL].sort(() => Math.random() - .5); k.o = o; k.t = lama; k.e.textContent = omelan.pop() };
  function gambarKata(dt) { const taken = []; for (const k of kata) { k.t -= dt; if (k.t <= 0 || !k.o.g.visible) { k.t = Math.min(k.t, 0); k.e.classList.remove('on'); continue } vv.set(k.o.g.position.x, k.o.g.position.y + 1.98, k.o.g.position.z).project(cam); if (vv.z > 1 || Math.abs(vv.x) > 1.3) { k.e.classList.remove('on'); continue } const w = k.e.offsetWidth, h = k.e.offsetHeight; let x = clamp((vv.x * .5 + .5) * W - w / 2, 8, W - w - 8), y = clamp((-vv.y * .5 + .5) * H - h - 8, g.mode === 'lari' ? H * .5 : 70, H - h - 10); for (const q of taken) if (Math.abs(q.x + q.w / 2 - x - w / 2) < (q.w + w) / 2 + 4 && Math.abs(q.y - y) < h + 8) y = q.y - h - 10; taken.push({ x, y, w }); k.e.style.transform = `translate(${x | 0}px,${Math.max(60, y) | 0}px)`; k.e.classList.add('on') } }

  // ================================================================ Gerakan pemain
  const bisa = () => g.mode === 'lari';
  function pindah(a) { if (!bisa()) return; const l = clamp(g.jalur + a, 0, 2); if (l === g.jalur) return; g.dari = g.jalur; g.jalur = l; S.fx('angin', .12, 1.7) }
  function lompat() { if (!bisa() || g.payung) return; if (g.udara) { g.antri = 'lompat'; g.antriT = .16; return } g.vy = RULES.lompat; g.udara = true; g.guling = 0; if (!g.ojol) hero.play('udara', .1, 1.3, .1); S.fx('angin', .3, 1.25) }
  function guling() { if (!bisa() || g.payung) return; if (g.udara) { g.vy = -17; g.antri = 'guling'; g.antriT = .5; return } g.guling = RULES.guling; if (!g.ojol) { hero.now = null; hero.play('guling', .05, hero.act.guling.getClip().duration / RULES.guling) } S.fx('angin', .25, .9) }
  function kesandung(teks) {
    if (g.kebal > 0) return; if (g.ojol) return rusakOjol(); g.goyang = 1; g.kebal = 1.1; S.fx('kayu', .9); semprot(9, g.x, .3 + g.y, 0, ['#cbbda4', '#a8977c'], 2.4, .09);
    if (g.kesandung > 0) return ketangkep(false); g.kesandung = RULES.sabar; S.rombongan(); g.sempoyong = .5; hero.now = null; hero.play('oleng', .05, 1.1); seru(teks, true); ngomel(haters[0]); ngomel(haters[1], 2.2);
  }
  function rusakOjol() { g.ojol = 0; g.kebal = 1.6; g.goyang = 1; S.fx('tabrak', .9); semprot(26, g.x, .7, 0, ['#18a04c', '#222', '#ddd', '#ff9d2e'], 5, .12, .9); seru('Ojolnya bubar!'); hero.play('lari', .1); for (const o of g.obs) if (o.s - g.m < 7 && o.s + o.len > g.m - 1 && Math.abs(o.x - g.x) < 1.6 && o.r.tipe !== 'tanjak' && !(o.r.atap && g.y > 1)) buang(o) }
  const buang = o => { o.mental = 1; o.mv = [rnd(-3, 3), rnd(6, 9), rnd(-14, -9)] };
  function ketangkep(keras) {
    g.mode = 'tangkap'; g.usai = 0; g.vAkhir = g.v; g.kali = RULES.kali(g.m - g.asal); S.fx('tabrak', 1); S.kalah(); S.main(false); g.goyang = 1.4; g.guling = 0; hero.now = null; hero.play('oleng', .05, .8); semprot(16, g.x, .9 + g.y, -.4, ['#fff', '#ffd52e', '#ff4f7d'], 4, .08, .7); $('seru').className = ''; g.mundur = keras ? 1.3 : 0;
    const baru = g.skor > g.rekor; if (baru) { g.rekor = Math.floor(g.skor); store.set('rekor', g.rekor) } g.baru = baru;
    haters.forEach((o, i) => { const a = [-2.35, 2.35, Math.PI * .84, -Math.PI * .84, 1.62, -1.62][i], r = i < 2 ? 1.5 : i < 4 ? 1.35 : 1.75; o.tx = Math.sin(a) * r; o.tz = -Math.cos(a) * r; o.tiba = false; o.gaya = ['Point', 'ngomel', 'Shake', 'ngomel', 'Point', 'Shake'][i] });
    haters[0].tx = -1.35; haters[0].tz = .35; haters[1].tx = 1.35; haters[1].tz = .35;
  }

  // ================================================================ Satu langkah simulasi
  function tanahDi(x, y) { let t = 0; for (const o of g.obs) { if (o.mental || Math.abs(x - o.x) > o.r.w / 2 + .12) continue; const d = g.m - o.s; if (o.r.tipe === 'tanjak' && d > -.1 && d < o.len + .4) t = Math.max(t, clamp(d / o.len, 0, 1) * o.r.top); else if (o.r.atap && d > -.35 && d < o.len + .35 && y >= o.r.top - .55) t = Math.max(t, o.r.top) } return t }
  function step(dt) {
    g.t += dt; if (g.mode !== 'jeda') g.hari = (g.hari + dt) % SEHARI;
    if (g.mode === 'menu') { g.m += g.v * dt; hero.play('lari', .2, 1.02); g.jarak = 2.3; if (g.m > 4000) g.m -= 48 * 18 * 3; }
    if (g.mode === 'lari') lari(dt);
    if (g.mode === 'tangkap') { g.usai += dt; g.v = Math.max(0, g.v - dt * 60); g.y = Math.max(0, g.y + (g.vy -= 26 * dt) * dt); if (g.mundur > 0) { const d = Math.min(g.mundur, dt * 5); g.mundur -= d; g.m -= d } if (g.usai > .55) hero.play('diam', .3); for (const o of g.obs) if (g.usai > .35 && o.s - g.m < 13 && o.s + o.len > g.m - 6) o.mesh.visible = false; if (g.usai > 1 && g.usai < 7 && (omelNext -= dt) < 0) { ngomel(pick(haters), 1.9); omelNext = .55 } if (g.usai > .7 && !g.teriak) { g.teriak = true; S.rombongan() } if (g.usai > 2.1 && !g.lapor) { g.lapor = true; tutup() } }
    // rintangan bergerak
    for (let i = g.obs.length - 1; i >= 0; i--) { const o = g.obs[i], d = o.s - g.m; if (o.mental) { o.mental += dt; o.mv[1] -= 20 * dt; o.ox = (o.ox || 0) + o.mv[0] * dt; o.oy = Math.max(-3, (o.oy || 0) + o.mv[1] * dt); o.s -= o.mv[2] * dt; o.mesh.rotation.x += dt * 6; o.mesh.rotation.z += dt * 4 } const maju = o.r.lawan && g.mode !== 'menu' ? clamp(d, -20, 46) * o.r.lawan : 0; o.mesh.position.set(o.x + (o.ox || 0), o.oy || 0, -(d + maju) + (o.r.geser || 0)); if (d + o.len < -16 || (o.mental > 2)) { balik(o.k, o.mesh); g.obs.splice(i, 1) } }
  }
  function lari(dt) {
    const m = g.m - g.asal, vt = RULES.lari(m) * (g.ojol ? 1.22 : 1) * (g.sempoyong > 0 ? .72 : 1) * (g.basah > 0 ? .84 : 1); g.v = lerp(g.v, vt, 1 - Math.exp(-dt * 3)); g.m += g.v * dt; g.basah = Math.max(0, (g.basah || 0) - dt);
    while (g.baris < g.m + 175) baris();
    for (const k of ['kebal', 'sempoyong', 'magnet', 'ojol', 'payung']) if (g[k] > 0) { g[k] = Math.max(0, g[k] - dt); if (!g[k]) { if (k === 'ojol') { seru('Turun ya, Kak'); hero.play('lari', .15); g.kebal = 1.2 } if (k === 'payung') { g.kebal = 2.2; g.udara = true; g.vy = -1 } } }
    // samping
    const lx = g.x, tx = X(g.jalur); g.x += (tx - g.x) * (1 - Math.exp(-dt * 13)); g.miring = lerp(g.miring || 0, clamp((tx - g.x) * .24, -.32, .32), 1 - Math.exp(-dt * 14));
    // atas bawah
    if (g.payung > 0) { g.y = lerp(g.y, 5.4 + Math.sin(g.t * 2) * .15, 1 - Math.exp(-dt * 2.6)); g.vy = 0; g.udara = true; hero.play('udara', .25, .6) }
    else { const t = tanahDi(g.x, g.y); if (g.udara) { g.vy -= RULES.gravitasi * dt; g.y += g.vy * dt; if (g.y <= t && g.vy <= 0) { g.y = t; g.vy = 0; g.udara = false; semprot(5, g.x, g.y + .05, 0, '#b9ad98', 1.4, .06, .4, .5); S.fx('langkah1', .5, .8); if (g.antriT > 0 && g.antri === 'guling') guling(); else if (g.antriT > 0 && g.antri === 'lompat') lompat() } } else if (t < g.y - .12) { g.udara = true; g.vy = 0; if (!g.ojol) hero.play('udara', .15) } else g.y = t }
    g.antriT = (g.antriT || 0) - dt; if (g.guling > 0) { g.guling -= dt; if (!g.udara && !g.ojol && g.guling > .18 && Math.random() < dt * 40) semprot(1, g.x, g.y + .06, -.5, '#c9bea9', 1.1, .09, .45, .8) }
    if (g.mode === 'lari' && !g.udara && g.guling <= 0 && g.sempoyong <= 0) { if (g.ojol) hero.play('naik', .12); else { hero.play('lari', .12, clamp(g.v / 10.5, 1, 1.7)); if ((g.kaki -= dt * clamp(g.v / 10.5, 1, 1.7)) < 0) { g.kaki = .333; S.fx(pick(['langkah1', 'langkah2']), .3) } } } else if (g.ojol) hero.play('naik', .12);
    // tabrakan
    if (g.y < 4) for (const o of g.obs) {
      if (o.mental || o.r.tipe === 'tanjak') { if (!o.mental && Math.abs(g.x - o.x) < o.r.w / 2 + .1) { const d = g.m - o.s; if (d > .8 && d < o.len && clamp(d / o.len, 0, 1) * o.r.top - g.y > .7) mentok(o) } continue }
      const d = g.m - o.s, dl = d - g.v * dt; if (d < -.28 || d > o.len + .28) continue; const w = o.r.w / 2 + (o.r.tipe === 'penuh' ? .24 : .1), kena = Math.abs(g.x - o.x) < w; if (!kena) continue;
      if (o.r.tipe === 'penuh') { if (g.y >= o.r.top - .55) continue; if (g.kebal > 0 && !g.ojol) { if (g.kebal < 1.0 && g.m - o.s < .4 && Math.abs(lx - o.x) < w) { ketangkep(true); return } continue } if (g.ojol) { rusakOjol(); return } if (dl > .15 || Math.abs(lx - o.x) >= w) { mentok(o); return } ketangkep(true); return }
      if (o.kena) continue;
      if (o.r.tipe === 'lompat' && g.y < o.r.top * .72) { o.kena = true; if (o.n !== 'polisitidur' && g.kebal <= 0) buang(o); kesandung(o.n === 'polisitidur' ? 'Polisi tidur!' : pick(['Kesandung!', 'Gubrak!'])) }
      if (o.r.tipe === 'guling' && !(g.guling > 0) && g.y < o.r.top - .12) { o.kena = true; if (g.kebal <= 0) buang(o); kesandung(o.n === 'jemuran' ? 'Nyangkut jemuran!' : 'Kejedot!') }
      if (o.r.tipe === 'licin' && g.y < .2) { o.kena = true; g.basah = 1; S.fx('cipratan', .8); semprot(22, g.x, .1, -.2, ['#8fa6b5', '#c9d8e0', '#6f7f88'], 3.6, .06, .6, 1.3) }
      if (g.mode !== 'lari') return;
    }
    // hati
    for (let i = g.hati.length - 1; i >= 0; i--) { const h = g.hati[i], d = h.s - g.m; if (g.magnet > 0 && d < 11 && d > -1.5) { const k = 1 - Math.exp(-dt * 9); h.x += (g.x - h.x) * k; h.y += (g.y + 1 - h.y) * k; h.s += (g.m - h.s) * k } if (Math.abs(d) < .75 && Math.abs(h.x - g.x) < .75 && h.y > g.y - .2 && h.y < g.y + (g.guling > 0 ? 1.2 : 2.1)) { g.nHati++; g.skor += RULES.hati * RULES.kali(m); g.hati.splice(i, 1); S.hati(); semprot(4, h.x, h.y, -d, ['#ff4f7d', '#ffb3c8'], 2, .05, .35) } else if (d < -6) g.hati.splice(i, 1) }
    if (g.payung > 1.6) { g.langit -= g.v * dt; if (g.langit <= 0 && g.hati.length < MAXH - 12) { const l = Math.floor(rnd(3)), a = g.m + 24; for (let i = 0; i < 8; i++) g.hati.push({ x: X(l), s: a + i * 1.7, y: 6.3 }); g.langit = 17 } }
    // item
    if (g.item) { const d = g.item.s - g.m; if (d < .7 && d > -1 && Math.abs(g.item.x - g.x) < 1 && g.y < 2.2) { const n = g.item.n; S.item(); semprot(18, g.x, 1.2, 0, [ITEM[n].c, '#fff'], 4, .07, .7); seru(ITEM[n].nama + '!'); g.item = null; g[n] = RULES[n]; if (n === 'payung') { g.guling = 0; g.langit = 0; g.ojol = 0 } if (n === 'ojol') { g.guling = 0; hero.play('naik', .1) } } else if (d < -8) g.item = null }
    // sandal terbang
    if (m > RULES.lemparMulai && !g.payung && !g.ojol && !g.tembak && (g.lempar -= dt) < 0) { g.tembak = { x: X(g.jalur), t: 0, dari: pick([-1.6, 1.6]) }; g.lempar = RULES.lempar(); S.awas(); S.lempar(); seru('Awas sandal!', true) }
    if (g.tembak) { const q = g.tembak; q.t += dt / 1.25; if (q.t >= 1) { if (Math.abs(q.x - g.x) < .8 && g.y < 1.9 && g.guling <= 0) { S.fx('sandal', 1); kesandung('Kena sandal!') } else S.fx('sandal', .35, 1.3); semprot(5, q.x, .2, 0, '#2a7fd0', 2, .06); g.tembak = null } }
    if (g.mode !== 'lari') return;
    // jarak haters
    if (g.kesandung > 0) g.kesandung -= dt; const ke = g.kesandung > 0 ? RULES.dekat : g.payung > 0 || g.ojol > 0 ? 14 : m < 30 ? 1.6 : RULES.jauh; g.jarak = lerp(g.jarak, ke, 1 - Math.exp(-dt * (g.kesandung > 0 ? 3.2 : .9))); if (g.jarak < 5 && (omelNext -= dt) < 0) { ngomel(pick(haters.slice(0, 4))); omelNext = rnd(1.1, 2.2) }
    g.skor += g.v * dt * RULES.kali(m); if (!g.pecah && g.rekor > 200 && g.skor > g.rekor) { g.pecah = true; seru('Rekor baru!'); S.rekor(); semprot(50, g.x, 2, -1, ['#ffd52e', '#ff4f7d', '#35d07a', '#4fb3df', '#fff'], 6, .08, 1.4) }
  }
  function mentok(o) { if (g.kebal > 0 && !g.ojol) { g.jalur = g.dari; return } const b = g.dari === g.jalur ? clamp(g.jalur + (g.x < o.x ? -1 : 1), 0, 2) : g.dari; g.jalur = b; g.x += Math.sign(X(b) - o.x) * .12; kesandung('Aduh, mepet!') }

  // ================================================================ Gambar
  const pandang = new T.Vector3(0, 1.2, -6), kp = new T.Vector3(0, 3, 6), a1 = new T.Vector3(), a2 = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), ATAS = new T.Vector3(.12, 1, -.12).normalize(), tulang = n => heroG.scene.getObjectByName(n), LENGAN = [[tulang('upperarm_r'), tulang('lowerarm_r')], [tulang('lowerarm_r'), tulang('hand_r')]]; let W = 1, H = 1, geser = 1;
  function kamera(dt) {
    const tegak = H > W; let f, k = 1 - Math.exp(-dt * 5);
    if (g.mode === 'menu') { const s = calm ? 0 : Math.sin(g.t * .35); a1.set(tegak ? .55 + s * .25 : 1.0 + s * .3, 1.62, tegak ? -3.5 : -3.4); a2.set(tegak ? 0 : 1.55, tegak ? .4 : 1.15, .6); f = tegak ? 46 : 40; k = 1 }
    else if (g.mode === 'tangkap' && g.usai > .4) { const s = calm ? 0 : Math.sin(g.usai * .4) * .35; a1.set(g.x * .6 + s + (tegak ? 0 : .3), 1.95, tegak ? -5.1 : -4.2); a2.set(g.x * .85 + (tegak ? 0 : 1.2), tegak ? .62 : 1.0, 0); f = tegak ? 50 : 42; k = 1 - Math.exp(-dt * 3.4) }
    else { const c = smooth(7, 1.8, g.jarak), n = g.y * .82; a1.set(g.x * .74, 3.05 + n + c * 1.15, 4.7 + c * (tegak ? 3.1 : 1.9) + (g.ojol ? 1.1 : 0)); a2.set(g.x * .8, 1.25 + n * .95, -5.2); f = tegak ? 66 : 54; f += clamp((g.v - 11) * .55, 0, 9); k = 1 - Math.exp(-dt * (g.usai ? 4 : g.awal > 0 ? 2.6 : 11)); g.awal = Math.max(0, (g.awal || 0) - dt) }
    kp.lerp(a1, k); pandang.lerp(a2, k); cam.position.copy(kp); if (g.goyang > 0) { g.goyang = Math.max(0, g.goyang - dt * 2.4); if (!calm) { cam.position.x += Math.sin(g.t * 71) * .09 * g.goyang; cam.position.y += Math.sin(g.t * 57) * .08 * g.goyang } } cam.lookAt(pandang);
    cam.fov = lerp(cam.fov, f, k); cam.updateProjectionMatrix();
  }
  const ALAT = {}; let hudT = 0, hudS = '';
  function hud(dt) {
    const m = g.m - g.asal, s = Math.floor(g.skor), kali = RULES.kali(m), t = s.toLocaleString('id-ID'), n = g.nHati + (kali > 1 ? '   skor x' + kali : ''); if (t !== hudS) { $('skor').firstElementChild.textContent = hudS = t; $('hati').textContent = n }
    for (const n in ITEM) { const on = g[n] > 0 && g.mode === 'lari'; if (on && !ALAT[n]) { const e = document.createElement('div'); e.textContent = ITEM[n].nama; e.append(document.createElement('i')); e.lastChild.style.setProperty('--c', ITEM[n].c); $('alat').append(e); ALAT[n] = e } if (!on && ALAT[n]) { ALAT[n].remove(); delete ALAT[n] } if (on) ALAT[n].lastChild.style.setProperty('--p', g[n] / RULES[n] * 100 + '%') }
    $('bahaya').style.opacity = g.mode === 'lari' ? smooth(5, 1.4, g.jarak) * .6 : 0;
    if ((hudT -= dt) < 0) { hudT = .25; const j = jam(), hh = Math.floor(j), mm = Math.floor((j - hh) * 6) * 10, e = $('jam'); e.firstElementChild.textContent = String(hh).padStart(2, '0') + '.' + String(mm).padStart(2, '0'); e.lastElementChild.textContent = sebutan(j) + ' di ' + URUTAN[Math.floor(g.m / POTONG / PER_WILAYAH) % 3][1] }
  }
  const jam = () => (6 + g.hari / SEHARI * 24) % 24;
  function draw(dt) {
    aturPetak(); langit.atur(jam(), g.t, cam, g.y || 0);
    // hero
    hero.g.position.set(g.x || 0, (g.y || 0) + (g.ojol ? .14 : 0), 0); hero.g.rotation.set(0, -(g.miring || 0) * 1.2, -(g.miring || 0) * (g.ojol ? 1.2 : .5)); hero.mix.update(dt); hero.g.visible = !(g.mode === 'lari' && g.kebal > 0 && !calm && Math.floor(g.t * 14) % 2 && g.payung <= 0);
    motor.visible = helm.visible = g.ojol > 0 && g.mode === 'lari'; hero.g.updateMatrixWorld(true);
    if (motor.visible) { motor.position.set(g.x, g.y, .12); motor.rotation.set(g.udara ? .18 : 0, -(g.miring || 0) * 1.2, -(g.miring || 0) * 1.2); kepala.getWorldPosition(helm.position); helm.position.y += .1; helm.position.z -= .01 }
    payung.visible = g.payung > 0; if (payung.visible) { for (const [b, k] of LENGAN) { b.getWorldPosition(vv); k.getWorldPosition(a1).sub(vv).normalize(); q1.setFromUnitVectors(a1, ATAS); b.parent.getWorldQuaternion(q2); q3.copy(q2).invert().multiply(q1).multiply(q2); b.quaternion.premultiply(q3); b.updateMatrixWorld(true) } LENGAN[1][1].getWorldPosition(payung.position); payung.position.y += .1; payung.rotation.z = Math.sin(g.t * 3) * .08; }
    // haters
    const lihat = g.mode !== 'lari' || g.jarak < 7; haters.forEach((o, i) => { o.g.visible = lihat; if (!lihat) return;
      if (g.mode === 'tangkap') { const p = o.g.position, dx = g.x + o.tx - p.x, dz = o.tz - p.z, d = Math.hypot(dx, dz); if (!o.tiba && d > .12) { const v = Math.min(d, dt * 7.5); p.x += dx / d * v; p.z += dz / d * v; p.y = 0; o.g.rotation.y = Math.atan2(-dx, -dz); o.play('lari', .1) } else { o.tiba = true; const a = Math.atan2(-(g.x - p.x), p.z); o.g.rotation.y += Math.atan2(Math.sin(a - o.g.rotation.y), Math.cos(a - o.g.rotation.y)) * (1 - Math.exp(-dt * 9)); o.play(o.gaya, .2) } }
      else { const tx = (g.x || 0) * (g.mode === 'menu' ? 0 : .85) + o.dx; o.x = lerp(o.x, tx, 1 - Math.exp(-dt * (3.4 + i % 3))); o.g.position.set(o.x, 0, g.jarak + o.dz + Math.sin(g.t * 1.3 + i * 2) * .14); o.g.rotation.set(0, 0, 0); o.play('lari', .1, clamp(g.v / 10.5, 1, 1.6) * (1 + (i % 3) * .035)) }
      o.mix.update(dt) });
    tapak.forEach((j, i) => { const o = i ? haters[i - 1].g : hero.g, y = i ? 0 : tanahDi(g.x || 0, g.y || 0), t = o.position.y - y; j.visible = o.visible && t < 3.5; j.position.set(o.position.x, y + .004, o.position.z); j.scale.setScalar(1 + t * .25); j.scale.y = 1; if (!i && g.guling > .15 && !g.ojol) j.scale.z = 2.1 });
    // hati
    let n = 0; for (const h of g.hati) { if (n >= MAXH) break; if (g.mode === 'tangkap' && g.usai > .35 && h.s - g.m < 13) continue;  D.position.set(h.x, h.y + Math.sin(g.t * 3 + h.s) * .05, g.m - h.s); D.rotation.set(0, g.t * 2.6 + h.s * .35, 0); D.scale.setScalar(Math.max(.001, smooth(-2.4, -.8, h.s - g.m))); D.updateMatrix(); hatiMesh.setMatrixAt(n++, D.matrix) } hatiMesh.count = n; hatiMesh.instanceMatrix.needsUpdate = true; hatiMat.emissiveIntensity = .4 + langit.malam * .6;
    if (g.item && !(g.mode === 'tangkap' && g.item.s - g.m < 13)) { const o = itemMesh[g.item.n]; for (const k in itemMesh) itemMesh[k].visible = itemMesh[k] === o; o.position.set(g.item.x, 1.15 + Math.sin(g.t * 3) * .1, g.m - g.item.s); o.rotation.y = g.t * 2; cincin.visible = true; cincin.position.copy(o.position); cincin.rotation.y = -g.t; cincin.material.color.set(ITEM[g.item.n].c) } else if (cincin.visible) { cincin.visible = false; for (const k in itemMesh) itemMesh[k].visible = false }
    const q = g.tembak; sandal.visible = target.visible = !!q && g.mode === 'lari'; if (sandal.visible) { sandal.position.set(lerp(q.dari, q.x, q.t), lerp(2.4, .3 + g.y, q.t) + Math.sin(q.t * Math.PI) * 1.9, lerp(6.5, 0, q.t)); sandal.rotation.set(g.t * 13, g.t * 5, 0); target.position.set(q.x, g.y + .05, 0); target.scale.setScalar(1.5 - q.t * .5) }
    for (let i = 0; i < PN; i++) { const p = part[i]; if (p.l > 0) { p.l -= dt; p.vy -= 12 * dt; p.x += p.vx * dt; p.y = Math.max(.02, p.y + p.vy * dt); p.z += (p.vz + g.v * .6) * dt; D.position.set(p.x, p.y, p.z); D.rotation.set(p.l * 9, p.l * 7, 0); D.scale.setScalar(p.s * clamp(p.l / p.m * 1.6, 0, 1)); D.updateMatrix(); pm.setMatrixAt(i, D.matrix) } else pm.setMatrixAt(i, Z0) } pm.instanceMatrix.needsUpdate = true;
    kamera(dt); S.dekat(g.mode === 'tangkap' ? clamp(g.usai, 0, 1) * .5 * (g.usai > 7 ? .3 : 1) : g.mode === 'lari' ? smooth(8, 1.4, g.jarak) * .55 : 0); if (!$('hud').hidden) hud(dt); gambarKata(g.mode === 'jeda' ? 0 : dt);
    G.waktu.value = calm ? g.t * .3 : g.t; G.meter.value = g.m; renderer.getDrawingBufferSize(G.layar.value); cermin();
    if (level === 'hemat') renderer.render(scene, cam); else { const jalan = g.mode === 'menu' || g.mode === 'lari' ? g.v : g.mode === 'tangkap' && g.usai < .4 ? g.v : 0; lensa.gambar(level === 'tinggi', g.t, jalan * .021, g.x || 0, g.y || 0) } renderer.shadowMap.autoUpdate = bayangLama;
  }

  // ---------------------------------------------------------------- Pantulan planar: kota digambar sekali lagi dari kamera yang dicerminin di bawah aspal. Cuma grafik tinggi
  const kaca = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), balikCam = new T.PerspectiveCamera(), ukuran = new T.Vector2();
  function cermin() {
    const perlu = level === 'tinggi' && (G.basah.value > .06 || g.obs.some(o => o.r.tipe === 'licin')); G.cerminAda.value = perlu ? 1 : 0; G.cermin.value = null; if (!perlu) return;
    ukuran.copy(G.layar.value).multiplyScalar(.5).floor(); if (kaca.width !== ukuran.x || kaca.height !== ukuran.y) kaca.setSize(ukuran.x, ukuran.y);
    cam.updateMatrixWorld(); a1.setFromMatrixPosition(cam.matrixWorld); a2.set(0, 0, -1).transformDirection(cam.matrixWorld).add(a1); vv.set(0, 1, 0).transformDirection(cam.matrixWorld); a1.y *= -1; a2.y *= -1; vv.y *= -1;
    balikCam.position.copy(a1); balikCam.up.copy(vv); balikCam.lookAt(a2); balikCam.updateMatrixWorld(); balikCam.projectionMatrix.copy(cam.projectionMatrix); balikCam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    const s = renderer.shadowMap.autoUpdate; renderer.setRenderTarget(kaca); renderer.render(scene, balikCam); renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(null); bayangLama = s; G.cermin.value = kaca.texture;
  }
  let bayangLama = true;
  // ---------------------------------------------------------------- Kualitas gambar
  const lensa = buatLensa(renderer, scene, cam, langit, calm);
  function ukur() {
    W = innerWidth; H = innerHeight; const d = Math.min(devicePixelRatio || 1, level === 'tinggi' ? 2 : level === 'sedang' ? 1.6 : 1) * geser; renderer.setPixelRatio(d); renderer.setSize(W, H, false); if (level !== 'hemat') lensa.ukur(renderer.domElement.width, renderer.domElement.height, level === 'tinggi'); cam.aspect = W / H; cam.updateProjectionMatrix();
    const s = langit.surya.shadow, z = level === 'tinggi' ? 2048 : 1024; if (s.mapSize.x !== z) { s.mapSize.set(z, z); s.map?.dispose(); s.map = null } langit.surya.castShadow = level !== 'hemat'; scene.fog.density = level === 'hemat' ? .0095 : .0064;
  }
  // Turunin grafik pelan-pelan kalau berat. Kalau udah diturunin tapi nggak jadi lebih cepat (misalnya HP lagi hemat daya, jadi memang dikunci 30 gambar per detik), balikin lagi dan berhenti
  let berat = 0, hitung = 0, coba = null, kunci = false; function pantau(raw) {
    if (gfx !== 'otomatis' || g.mode !== 'lari' || kunci) return; berat = lerp(berat || 16, raw * 1000, .04); if (++hitung < 150) return;
    if (coba && berat > coba.berat * .92) { level = coba.level; geser = coba.geser; kunci = berat < 40; coba = null; hitung = 0; if (kunci) return ukur(); level = 'hemat'; geser = .85; kunci = true; return ukur() } coba = null; if (berat < 24) return;
    const dulu = { berat, level, geser }; hitung = 0; berat = 0; if (geser > .75) geser -= .15; else if (level !== 'hemat') { level = level === 'tinggi' ? 'sedang' : 'hemat'; geser = 1 } else { kunci = true; return } coba = dulu; ukur() }

  // ================================================================ Tombol dan menu
  function ajak(f) { if (!support.hold(f)) f() }
  function main() { S.mulai(); reset(); g.mode = 'lari'; g.awal = 1.3; g.lapor = false; g.kali = 1; omelNext = .6; haters.forEach(o => { o.tiba = false }); $('panel').hidden = true; $('hud').hidden = false; $('jeda').textContent = 'Jeda'; hero.now = null; hero.play('lari', .1); S.main(true); S.fx('angin', .3); S.rombongan(); document.activeElement?.blur() }
  function tutup() {
    $('judul').textContent = g.baru ? 'Rekor baru!' : 'Ketangkep haters'; $('pesan').textContent = pick(KALAH); $('cara').hidden = true; $('kredit').hidden = true; const m = Math.floor(g.m - g.asal), a = $('angka'); a.hidden = false; a.replaceChildren(...[['Skor', g.skor], ['Rekor', g.rekor], ['Jarak', m, ' m'], ['Hati', g.nHati]].map(([n, v, u = '']) => { const d = document.createElement('div'), b = document.createElement('b'); b.textContent = Math.floor(v).toLocaleString('id-ID') + u; d.append(b, n); return d }));
    $('go').textContent = 'Lari lagi'; $('panel').hidden = false; $('hud').hidden = false; for (const n of ['alat', 'skor', 'jam', 'jeda']) $(n).hidden = true; $('go').focus({ preventScroll: true });
  }
  const buka = () => { for (const n of ['alat', 'skor', 'jam', 'jeda']) $(n).hidden = false; main() };
  $('go').onclick = () => { if (g.mode === 'jeda') return lanjut(); if (g.mode === 'menu' || (g.mode === 'tangkap' && g.lapor)) ajak(buka) };
  function jeda() { if (g.mode !== 'lari') return; g.mode = 'jeda'; S.diam(true); $('judul').textContent = 'Jeda dulu'; $('pesan').textContent = 'Haters juga lagi ngos-ngosan.'; $('cara').hidden = false; $('angka').hidden = true; $('kredit').hidden = false; $('go').textContent = 'Lanjut lari'; $('panel').hidden = false; $('jeda').textContent = 'Lanjut'; $('go').focus({ preventScroll: true }) }
  function lanjut() { g.mode = 'lari'; $('panel').hidden = true; $('jeda').textContent = 'Jeda'; S.diam(false); document.activeElement?.blur() }
  $('jeda').onclick = () => g.mode === 'jeda' ? lanjut() : jeda();
  const label = () => { $('suara').setAttribute('aria-pressed', S.nyala); $('musik').textContent = 'Musik: ' + (S.musik ? 'nyala' : 'mati'); $('grafis').textContent = 'Grafis: ' + gfx }; label();
  $('suara').onclick = () => { S.nyala = !S.nyala; label(); $('suara').blur() }; $('musik').onclick = () => { S.musik = !S.musik; label() };
  $('grafis').onclick = () => { gfx = { otomatis: 'tinggi', tinggi: 'hemat', hemat: 'otomatis' }[gfx]; store.set('grafis', gfx); level = gfx === 'otomatis' ? (hp ? 'sedang' : 'tinggi') : gfx; geser = 1; hitung = 0; berat = 0; coba = null; kunci = false; ukur(); label() };
  addEventListener('keydown', e => { if (support.box.open) return; const k = e.key.toLowerCase(), f = { arrowleft: () => pindah(-1), a: () => pindah(-1), arrowright: () => pindah(1), d: () => pindah(1), arrowup: lompat, w: lompat, ' ': lompat, arrowdown: guling, s: guling }[k]; if (k === 'escape' || k === 'p') { g.mode === 'jeda' ? lanjut() : jeda(); return } if (f && bisa()) { e.preventDefault(); if (!e.repeat) f() } });
  let jari = null; const view = $('view');
  view.addEventListener('pointerdown', e => { jari = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { view.setPointerCapture(e.pointerId) } catch {} });
  view.addEventListener('pointermove', e => { if (!jari || jari.id !== e.pointerId) return; const dx = e.clientX - jari.x, dy = e.clientY - jari.y, b = 26; if (Math.max(Math.abs(dx), Math.abs(dy)) < b) return; if (Math.abs(dx) > Math.abs(dy)) pindah(Math.sign(dx)); else dy < 0 ? lompat() : guling(); jari.x = 1e9; jari.id = null });
  for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, () => jari = null);
  addEventListener('resize', ukur); addEventListener('blur', jeda); document.addEventListener('visibilitychange', () => { if (document.hidden) { jeda(); S.diam(true) } else if (g.mode !== 'jeda') S.diam(false) });
  addEventListener('contextmenu', e => { if (e.target === view) e.preventDefault() });

  // ================================================================ Mulai
  reset(); g.mode = 'menu'; g.v = 7; g.m = 60; $('hud').hidden = true; ukur(); g.jarak = 2.3; let akhir = 0;
  renderer.compile(scene, cam);
  const frame = t => { const raw = (t - akhir) / 1000; akhir = t; const dt = clamp(raw, .001, .05); if (!g.manual) { if (g.mode !== 'jeda') step(dt); draw(g.mode === 'jeda' ? 0 : dt); if (raw < .5) pantau(raw) } requestAnimationFrame(frame) };
  requestAnimationFrame(t => { akhir = t; requestAnimationFrame(frame) });
  $('go').textContent = 'Lari!'; $('go').disabled = false;
  window.DH = { g, step, draw, main: buka, RULES, taruh, pindah, lompat, guling, renderer, haters, hero, scene, cam, baris, ITEM };
}
