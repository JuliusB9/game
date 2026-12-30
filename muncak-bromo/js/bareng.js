// Main bareng lewat Firebase Realtime Database. Tiap pemain cuma bisa nulis datanya sendiri (lihat aturan-database.json).
// r/<ruang>/o/<id> = { n: nama, h: waktu sampai puncak, j: jam masuk }, g/<id> = posisi, m = tanda start bareng
import { FIREBASE } from './konfig-firebase.js';
const MAKS = 8, JEDA_KIRIM = .2, RUANG_UMUM = 12, HURUF = 'abcdefghjkmnpqrstuvwxyz23456789';
const jepit = (x, a, b) => Math.min(b, Math.max(a, x)), uji = window.__fbUji;
export const rapikanNama = n => String(n ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
export const bisaOnline = !!(FIREBASE.databaseURL || uji) && !/claude|anthropic/i.test(location.hostname);
const acak = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => HURUF[b % 31]).join('');
export const kodeBaru = () => acak(5);
export const bacaKode = s => { const t = String(s ?? '').trim().toLowerCase(), m = /ruang=([a-z0-9]{4,12})/.exec(t) || /^([a-z0-9]{4,12})$/.exec(t.replace(/[\s-]/g, '')); return m ? m[1] : null; };
// urutan isi teks posisi: s, d, y, v, hadap, bendera, waktu, jam pengirim (ms)
const BATAS = [[0, 2000], [-15, 15], [-60, 400], [0, 9], [-100, 100], [0, 31], [0, 36000], [0, 1e6]];
const uraikan = v => { if (typeof v !== 'string' || v.length > 70) return null; const a = v.split(',').map(Number); return (a.length === 8 || a.length === 7) && a.every(isFinite) ? a.map((x, i) => jepit(x, ...BATAS[i])) : null; };

let siap = null; // SDK dan akun anonim cukup disiapkan sekali
function sambung() {
  return siap ??= (async () => {
    const F = await import('../vendor/firebase.min.js'), app = F.initializeApp(uji ? { apiKey: 'uji', projectId: 'demo-bromo', databaseURL: 'http://localhost:9000?ns=demo-bromo' } : FIREBASE);
    const auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence, F.inMemoryPersistence] }); if (uji) F.connectAuthEmulator(auth, uji.auth, { disableWarnings: true });
    const db = F.getDatabase(app); if (uji) F.connectDatabaseEmulator(db, 'localhost', uji.db); const { user } = await F.signInAnonymously(auth); return { F, db, uid: user.uid };
  })().catch(e => { siap = null; throw e; });
}

export function buatBareng(acara) { // acara: { profil(), masuk(t), keluar(t, diam), profilBaru(t, sampai), mulai(t), ubah() }
  const teman = new Map(); let ruang = null, kode = null, status = 'mati', giliran = 0, jam = 0, terakhir = '', kirimT = 0;
  const atur = s => { status = s; acara.ubah(); }, aman = p => Promise.resolve(p).catch(e => console.warn('online:', e?.code || e));

  async function buka(k) {
    const g = ++giliran; await tutup(); if (g !== giliran) return; kode = k; atur('nyambung'); const lambat = setTimeout(() => { if (g === giliran && status === 'nyambung') atur('gagal'); }, 15000);
    try { const { F, db, uid } = await sambung(); if (g !== giliran) return; const id = uid + '_' + acak(4);
      if (k) await masuk(F, db, id, 'ruang-' + k, g); else { let ada = false; for (let n = 1; n <= RUANG_UMUM && !ada && g === giliran; n++) ada = await masuk(F, db, id, 'umum-' + n, g); }
    } catch (e) { console.warn('online:', e?.code || e); if (g === giliran) { await tutup(); atur('gagal'); } } finally { clearTimeout(lambat); }
  }

  // false = ruangnya penuh
  async function masuk(F, db, id, nama, g) {
    const R = x => F.ref(db, `r/${nama}/${x}`), oKu = R('o/' + id), gKu = R('g/' + id), isi = () => { const p = acara.profil(); return { n: p.nama || 'Pendaki', h: p.hasil, j: F.serverTimestamp() }; };
    if (((await F.get(R('o'))).size || 0) >= MAKS) { if (kode && g === giliran) atur('penuh'); return false; } if (g !== giliran) return true;
    const pasang = async () => { await F.onDisconnect(oKu).remove(); await F.onDisconnect(gKu).remove(); await F.set(oKu, isi()); terakhir = ''; };
    await pasang(); const L = (await F.get(R('o'))).val() || {}, urut = Object.keys(L).sort((a, b) => L[a].j - L[b].j || (a < b ? -1 : 1)).indexOf(id); // dua orang rebutan kursi terakhir: yang belakangan mengalah
    if (urut >= MAKS || g !== giliran) { await aman(F.remove(oKu)); if (g === giliran && kode) atur('penuh'); return g !== giliran; }
    const lepas = [], r = ruang = { F, id, oKu, gKu, mKu: R('m'), lepas }, sah = () => ruang === r; atur('sepi');
    const profil = s => { const v = s.val(); if (!sah() || s.key === id || !v || typeof v !== 'object') return; let t = teman.get(s.key); const baru = !t; if (baru) { teman.set(s.key, t = { id: s.key, nama: 'Pendaki', hasil: 0, waktu: 0, data: [], kini: null }); status = 'nyambung-ok'; acara.masuk(t); } const lama = t.hasil; t.nama = rapikanNama(v.n) || 'Pendaki'; t.hasil = typeof v.h === 'number' ? jepit(v.h, 0, 36000) : 0; acara.profilBaru(t, !baru && t.hasil && !lama); };
    const posisi = s => { const t = teman.get(s.key), a = sah() && t && uraikan(s.val()); if (!a) return; const [q, d, y, v, h, f, w, jp] = a, kini = performance.now(); t.waktu = w;
      // disusun menurut jam pengirim, jadi sampainya yang tidak rata tidak bikin geraknya tersendat
      let k = kini; if (jp !== undefined) { if (t.jp !== undefined && jp < t.jp - 5e5) t.putaran = (t.putaran || 0) + 1e6; t.jp = jp; const kirim = jp + (t.putaran || 0), beda = kini - kirim; t.beda = t.beda === undefined || Math.abs(beda - t.beda) > 4000 ? beda : Math.min(beda, t.beda + 1.5); k = kirim + t.beda; const telat = kini - k; t.telat = Math.max(telat, (t.telat || 0) * .985); }
      const z = t.data[t.data.length - 1]; if (z && k <= z.t) return; if (z && k - z.t > JEDA_KIRIM * 2200) t.data.push({ ...z, v: 0, t: k - JEDA_KIRIM * 1000 }); // habis diam: baru bergerak di potongan terakhir
      t.data.push({ t: k, s: q, d, y, v, a: h, f }); while (t.data.length > 12) t.data.shift(); };
    lepas.push(F.onChildAdded(R('o'), profil), F.onChildChanged(R('o'), profil), F.onChildRemoved(R('o'), s => { const t = sah() && teman.get(s.key); if (!t) return; teman.delete(s.key); acara.keluar(t); if (!teman.size) status = 'sepi'; acara.ubah(); }));
    lepas.push(F.onChildAdded(R('g'), posisi), F.onChildChanged(R('g'), posisi));
    let tanda; lepas.push(F.onValue(R('m'), s => { const v = s.val(), lama = tanda; tanda = v?.t ?? tanda ?? 0; if (sah() && kode && lama !== undefined && v && v.t !== lama && v.i !== id && teman.has(v.i)) acara.mulai(teman.get(v.i)); }));
    // HP sering mutusin sambungan waktu pindah aplikasi: begitu nyambung lagi, daftar ulang di ruang yang sama
    let pernah = false; lepas.push(F.onValue(F.ref(db, '.info/connected'), s => { if (!sah()) return; if (!s.val()) { if (pernah) { status = 'nyambung'; acara.ubah(); } return; } if (pernah && status === 'nyambung') { status = teman.size ? 'nyambung-ok' : 'sepi'; aman(pasang()); acara.ubah(); } pernah = true; }));
    return true;
  }

  async function tutup() { const r = ruang; ruang = null; for (const t of [...teman.values()]) acara.keluar(t, true); teman.clear(); status = 'mati'; if (!r) return; r.lepas.forEach(f => f()); aman(r.F.remove(r.gKu)); aman(r.F.remove(r.oKu)); }
  addEventListener('pagehide', () => { if (ruang) siap?.then(({ F, db }) => F.goOffline(db)); }); addEventListener('pageshow', e => { if (e.persisted) siap?.then(({ F, db }) => F.goOnline(db)); });
  return {
    teman, get status() { return status; }, get kode() { return kode; }, get id() { return ruang?.id || ''; }, get aktif() { return !!ruang; }, maks: MAKS, sambung,
    umum() { return buka(null); }, privat(k) { return buka(k); }, async keluar() { giliran++; kode = null; await tutup(); atur('mati'); },
    profil() { if (!ruang) return; const p = acara.profil(); aman(ruang.F.update(ruang.oKu, { n: p.nama || 'Pendaki', h: p.hasil })); },
    ajakMulai() { if (!ruang || !kode) return; const { F, mKu, id } = ruang; aman(F.set(mKu, { i: id, t: F.serverTimestamp() })); aman(F.onDisconnect(mKu).remove()); },
    // k: { s, d, y, v, hadap, bendera, waktu }. Kalau diam, cukup kirim sesekali supaya hemat kuota.
    kirim(dt, k, paksa) { if (!ruang || !teman.size || status === 'nyambung') return; jam += dt; if (jam < JEDA_KIRIM && !paksa) return; jam = 0; const a = [k.s.toFixed(2), k.d.toFixed(2), k.y.toFixed(2), k.v.toFixed(1), (k.hadap % 6.2832).toFixed(2), k.bendera].join(','), w = performance.now(); if (a === terakhir && w - kirimT < 2000) return; terakhir = a; kirimT = w; aman(ruang.F.set(ruang.gKu, a + ',' + k.waktu.toFixed(1) + ',' + Math.round(w % 1e6))); },
    // posisi halus: tampil sedikit di belakang data terakhir supaya geraknya tidak patah-patah
    posisi(t) {
      const D = t.data; if (!D.length) return null; const kini = performance.now(), mau = jepit(JEDA_KIRIM * 1000 + 50 + (t.telat || 90), 260, 650); t.tunda = t.tunda === undefined ? mau : t.tunda + jepit(mau - t.tunda, -.4, 1.2); const w = kini - t.tunda, z = D[D.length - 1]; if (w - z.t > 9000) { t.kini = null; return null; }
      let i = D.length - 1; while (i > 0 && D[i].t > w) i--; const a = D[i], b = D[i + 1], o = t.kini ??= {};
      if (!b) { const y = D[i - 1], l = Math.min(w - a.t, 250), h = y && l > 0 && a.v > .1 && Math.abs(a.s - y.s) < 3 ? l / Math.max(60, a.t - y.t) : 0; Object.assign(o, a); if (h) { o.s += (a.s - y.s) * h; o.d = jepit(a.d + (a.d - y.d) * h, -15, 15); } if (w - a.t > 700) o.v = 0; return o; } // data telat: teruskan arah terakhir sebentar
      if (w <= a.t || Math.abs(b.s - a.s) > 12) return Object.assign(o, a);
      const f = jepit((w - a.t) / Math.max(1, b.t - a.t), 0, 1), l = (x, y) => x + (y - x) * f; o.s = l(a.s, b.s); o.d = l(a.d, b.d); o.y = l(a.y, b.y); o.v = l(a.v, b.v); let q = (b.a - a.a) % 6.2832; if (q > 3.1416) q -= 6.2832; if (q < -3.1416) q += 6.2832; o.a = a.a + q * f; o.f = b.f; return o;
    },
  };
}
