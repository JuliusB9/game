// Suara: efek dari berkas, sisanya (ambil hati, item, lempar) dibuat langsung oleh kode
import { rnd, pick, clamp } from './bahan.js';
const LAGU = ['funked-up', 'fast-cheerful', 'funky-disco'], FX = ['tabrak', 'sandal', 'kayu', 'langkah1', 'langkah2', 'angin', 'cipratan', 'kerumunan', 'taehyung'];
export function buatSuara(store) {
  let au, out, ramai, nyala = store.get('suara') !== 'mati', musik = store.get('musik') !== 'mati', no = Math.floor(rnd(3)), main = false, nada = 0, kapan = 0; const buf = {};
  const lagu = new Audio(); lagu.preload = 'none'; lagu.volume = .55; lagu.addEventListener('ended', () => { no++; lagu.src = `musik/${LAGU[no % 3]}.mp3`; putar() });
  const putar = () => { if (main && musik && nyala && !document.hidden) { if (!lagu.src) lagu.src = `musik/${LAGU[no % 3]}.mp3`; lagu.play().catch(() => {}) } else lagu.pause() };
  const mulai = () => {
    if (au) { if (au.state !== 'running') au.resume(); return } if (!window.AudioContext) return;
    au = new AudioContext(); out = au.createGain(); out.gain.value = nyala ? .9 : 0; const c = au.createDynamicsCompressor(); out.connect(c).connect(au.destination);
    for (const n of FX) fetch(`suara/${n}.mp3`).then(r => r.arrayBuffer()).then(b => au.decodeAudioData(b)).then(b => { buf[n] = b; if (n === 'kerumunan') { const s = au.createBufferSource(); s.buffer = b; s.loop = true; ramai = au.createGain(); ramai.gain.value = 0; s.connect(ramai).connect(out); s.start() } }).catch(() => {});
  };
  const fx = (n, v = 1, r = 1) => { if (!au || !buf[n]) return; const s = au.createBufferSource(), g = au.createGain(); s.buffer = buf[n]; s.playbackRate.value = r * rnd(.95, 1.05); g.gain.value = v; s.connect(g).connect(out); s.start() };
  let teriakT = -9; const rombongan = () => { if (!au) return; if (!buf.taehyung) { setTimeout(() => buf.taehyung && rombongan(), 500); return } if (au.currentTime - teriakT < 1.6) return; teriakT = au.currentTime; fx('taehyung', .95) }; // tiap rombongan datang
  const bunyi = (f, t, d, v, type = 'triangle', ke = f) => { if (!au) return; const o = au.createOscillator(), g = au.createGain(), a = au.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, a); o.frequency.exponentialRampToValueAtTime(ke, a + d); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + .008); g.gain.exponentialRampToValueAtTime(.0008, a + d); o.connect(g).connect(out); o.start(a); o.stop(a + d + .02) };
  const T = [523, 587, 659, 784, 880, 1047, 1175, 1319];
  return {
    mulai, fx, rombongan,
    hati() { const w = performance.now(); nada = w - kapan < 600 ? Math.min(nada + 1, 7) : 0; kapan = w; bunyi(T[nada], 0, .16, .13); bunyi(T[nada] * 2, .03, .12, .05, 'sine') },
    item() { [523, 659, 784, 1047].forEach((f, i) => bunyi(f, i * .07, .22, .15, 'square')) },
    lempar() { bunyi(900, 0, .5, .09, 'sine', 320) }, awas() { bunyi(740, 0, .1, .12, 'square'); bunyi(740, .15, .1, .12, 'square') },
    kalah() { [392, 370, 349, 262].forEach((f, i) => bunyi(f, i * .2, i === 3 ? .7 : .19, .16, 'sawtooth')) }, rekor() { [659, 784, 988, 1319].forEach((f, i) => bunyi(f, i * .09, .3, .15)) },
    dekat(v) { if (ramai) ramai.gain.setTargetAtTime(v, au.currentTime, .25) },
    main(v) { main = v; putar() }, laguBaru() { no++; lagu.src = `musik/${LAGU[no % 3]}.mp3` },
    diam(v) { if (au) v ? au.suspend() : au.resume(); if (v) lagu.pause(); else putar() },
    get nyala() { return nyala }, set nyala(v) { nyala = v; store.set('suara', v ? 'nyala' : 'mati'); if (out) out.gain.value = v ? .9 : 0; putar() },
    get musik() { return musik }, set musik(v) { musik = v; store.set('musik', v ? 'nyala' : 'mati'); putar() },
  };
}
