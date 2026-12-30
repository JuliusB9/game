// Main bareng: pemain nyambung langsung antar browser (WebRTC). Relay publik cuma dipakai buat saling menemukan.
const APP = 'juliusb9.github.io/game/muncak-bromo/v1', MAKS = 8, JEDA_KIRIM = .125, TUNDA = 260;
const bulat = (x, n) => Math.round(x * n) / n, jepit = (x, a, b) => Math.min(b, Math.max(a, x));
export const rapikanNama = n => String(n ?? '').replace(/[\p{C}<>]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
export const bisaOnline = typeof RTCPeerConnection === 'function' && !/claude|anthropic/i.test(location.hostname);
export const kodeBaru = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
const angkaSah = (x, a, b) => typeof x === 'number' && isFinite(x) ? jepit(x, a, b) : null;

export function buatBareng(acara) { // acara: { profil(), masuk(t), keluar(t), profilBaru(t), mulai(), ubah() }
  const teman = new Map(); let ruang = null, kirimS, kirimK, kirimM, jam = 0, giliran = 0, status = 'mati', kode = null, nomor = 0, ambil = null, sayaId = '';
  const atur = s => { status = s; acara.ubah(); };

  async function buka(k, n) {
    const g = ++giliran; await tutup(); if (g !== giliran) return; kode = k; nomor = n; atur('nyambung');
    try { ambil ??= import('../vendor/trystero.min.js'); const { joinRoom } = await ambil; if (g !== giliran) return;
      const uji = window.__relay, r = ruang = joinRoom({ appId: APP, identity: 'none', maxUsers: MAKS, ...(k ? { password: 'bromo-' + k } : {}), relayConfig: uji ? { urls: uji } : { redundancy: 8, warnOnRelayFailure: false } }, k ? 'ruang-' + k : 'umum-' + n);
      kirimS = r.makeAction('s'); kirimK = r.makeAction('k'); kirimM = r.makeAction('m');
      const sah = () => ruang === r;
      r.onPeerJoin(({ peerId }) => { if (!sah() || teman.has(peerId)) return; const t = { id: peerId, nama: 'Pendaki', hasil: 0, data: [], kini: null }; teman.set(peerId, t); atur('nyambung-ok'); profil(peerId); acara.masuk(t); });
      r.onPeerLeave(({ peerId }) => { const t = sah() && teman.get(peerId); if (!t) return; teman.delete(peerId); acara.keluar(t); acara.ubah(); });
      r.onError(e => { if (!sah()) return; if (e.code === 'room-full' && !teman.size) { if (k) { tutup().then(() => atur('penuh')); } else if (nomor < 40) buka(null, nomor + 1); } else if (e.code === 'relay-failed') atur('gagal'); else if (e.code === 'peer-connect-failed' && !teman.size) atur('terhalang'); });
      kirimK.onMessage((m, { peerId }) => { const t = teman.get(peerId); if (!sah() || !t || !m || typeof m !== 'object') return; const lama = t.hasil; t.nama = rapikanNama(m.nama) || 'Pendaki'; t.hasil = angkaSah(m.hasil, 0, 36000) || 0; acara.profilBaru(t, t.hasil && !lama); });
      kirimS.onMessage((m, { peerId }) => { const t = teman.get(peerId); if (!sah() || !t || !Array.isArray(m) || m.length !== 7) return; const [s, d, y, v, a, f, w] = [angkaSah(m[0], 0, 2000), angkaSah(m[1], -15, 15), angkaSah(m[2], -60, 400), angkaSah(m[3], 0, 9), angkaSah(m[4], -100, 100), angkaSah(m[5], 0, 31), angkaSah(m[6], 0, 36000)]; if ([s, d, y, v, a, f, w].includes(null)) return; t.waktu = w; t.data.push({ t: performance.now(), s, d, y, v, a, f }); if (t.data.length > 12) t.data.shift(); });
      kirimM.onMessage((m, { peerId }) => { const t = teman.get(peerId); if (sah() && k && t) acara.mulai(t); });
      const diri = await r.getSelf(); if (!sah()) return; sayaId = diri.peerId; setTimeout(() => { if (sah() && status === 'nyambung') atur('sepi'); }, 9000);
    } catch (e) { console.warn('online:', e); if (g === giliran) { ruang = null; ambil = null; atur('gagal'); } }
  }
  const aman = p => Promise.resolve(p).catch(() => { });
  const profil = target => { if (ruang) aman(kirimK.send(acara.profil(), target ? { target } : undefined)); };
  async function tutup() { const r = ruang; ruang = null; for (const t of [...teman.values()]) acara.keluar(t, true); teman.clear(); status = 'mati'; if (r) await aman(r.leave()); }
  return {
    teman, profil, get status() { return status; }, get kode() { return kode; }, get id() { return sayaId; }, get aktif() { return !!ruang; }, maks: MAKS,
    umum() { return buka(null, 1); }, privat(k) { return buka(k, 0); }, async keluar() { giliran++; await tutup(); kode = null; atur('mati'); },
    ajakMulai() { if (ruang && kode) aman(kirimM.send(1)); },
    // k: { s, d, y, v, hadap, bendera, waktu }
    kirim(dt, k, paksa) { if (!ruang || !teman.size) return; jam += dt; if (jam < JEDA_KIRIM && !paksa) return; jam = 0; aman(kirimS.send([bulat(k.s, 100), bulat(k.d, 100), bulat(k.y, 100), bulat(k.v, 10), bulat(k.hadap % 6.2832, 100), k.bendera, bulat(k.waktu, 10)])); },
    // posisi halus: tampil sedikit di belakang data terakhir supaya geraknya tidak patah-patah
    posisi(t) { const D = t.data; if (!D.length) return null; const w = performance.now() - TUNDA; if (w - D[D.length - 1].t > 9000) { t.kini = null; return null; } let i = D.length - 1; while (i > 0 && D[i].t > w) i--; const a = D[i], b = D[i + 1]; const o = t.kini ??= {}; if (!b || w <= a.t || Math.abs(b.s - a.s) > 12) { const diam = w - a.t > 700; Object.assign(o, a); if (diam) o.v = 0; return o; } const f = jepit((w - a.t) / Math.max(1, b.t - a.t), 0, 1), l = (x, y) => x + (y - x) * f; o.s = l(a.s, b.s); o.d = l(a.d, b.d); o.y = l(a.y, b.y); o.v = l(a.v, b.v); let q = (b.a - a.a) % 6.2832; if (q > 3.1416) q -= 6.2832; if (q < -3.1416) q += 6.2832; o.a = a.a + q * f; o.f = b.f; return o; },
  };
}
