// Semua suara dibuat langsung di browser (Web Audio), tanpa file rekaman.
let A, induk, mesin, mesin2, gMesin, saring, angin, gAngin, waktuNada = 0, indeks = 3; export let bisu = false;
export function mulaiSuara() {
  if (A) { A.resume?.(); return; } try { A = new (window.AudioContext||window.webkitAudioContext)(); } catch { return; }
  induk = A.createGain(); induk.gain.value = bisu?0:.8; induk.connect(A.destination);
  mesin = A.createOscillator(); mesin.type='sawtooth'; mesin2 = A.createOscillator(); mesin2.type='square'; saring = A.createBiquadFilter(); saring.type='lowpass'; saring.frequency.value=300; gMesin=A.createGain(); gMesin.gain.value=0; mesin.connect(saring); mesin2.connect(saring); saring.connect(gMesin).connect(induk); mesin.start(); mesin2.start();
  const b=A.createBuffer(1,A.sampleRate*2,A.sampleRate), d=b.getChannelData(0); let l=0; for (let i=0;i<d.length;i++) { l=l*.97+(Math.random()*2-1)*.03; d[i]=l*6; } derau=b;
  angin=A.createBufferSource(); angin.buffer=b; angin.loop=true; gAngin=A.createGain(); gAngin.gain.value=0; angin.connect(gAngin).connect(induk); angin.start();
  const h=A.createBufferSource(), q=A.createBiquadFilter(); h.buffer=b; h.loop=true; h.playbackRate.value=1.7; q.type='highpass'; q.frequency.value=1400; gHujan=A.createGain(); gHujan.gain.value=0; h.connect(q).connect(gHujan).connect(induk); h.start(); }
// Radio lofi: file lagu diputar mengalir lewat elemen audio, lalu disaring sedikit supaya hangat
let radio, gRadio, sumber=-1; export let radioGagal=false;
export function putarLagu(i, f, selesai) { if (!A) return; if (!radio) { radio=new Audio(); radio.preload='auto'; gRadio=A.createGain(); gRadio.gain.value=0; const q=A.createBiquadFilter(); q.type='lowpass'; q.frequency.value=9500; A.createMediaElementSource(radio).connect(q).connect(gRadio).connect(induk); } radio.onended=selesai; radio.onerror=()=>{ radioGagal=true; }; if (sumber!==i) { sumber=i; radio.src=`aset/lagu/${f}.mp3`; } radio.play()?.catch?.(()=>{}); gRadio.gain.setTargetAtTime(.62,A.currentTime,.6); }
export function hentiLagu() { if (radio) { gRadio.gain.setTargetAtTime(0,A.currentTime,.15); radio.pause(); } }
export function volumeLagu(v) { if (gRadio) gRadio.gain.setTargetAtTime(v,A.currentTime,.4); }
export const statusRadio = () => radio ? { main:!radio.paused, detik:radio.currentTime, src:radio.currentSrc } : null;
let gHujan; export function suaraHujan(k) { if (A) gHujan.gain.setTargetAtTime(k*1.1,A.currentTime,.5); }
let derau;
export function setBisu(v) { bisu=v; if (induk) induk.gain.setTargetAtTime(v?0:.8,A.currentTime,.05); }
export function diam() { if (A) { gMesin.gain.setTargetAtTime(0,A.currentTime,.1); gAngin.gain.setTargetAtTime(0,A.currentTime,.1); } }
const RPM=[0,4.5,9,13.5,30];
export function suaraMotor(v, rem, rusak) { if (!A) return; let g=1; while (v>RPM[g]) g++; const u=(v-RPM[g-1])/(Math.min(RPM[g],21)-RPM[g-1]), f=46+u*34+g*7+(rusak?Math.random()*9:0), t=A.currentTime; mesin.frequency.setTargetAtTime(f,t,.06); mesin2.frequency.setTargetAtTime(f*.5,t,.06); saring.frequency.setTargetAtTime(210+u*260+v*12,t,.08); gMesin.gain.setTargetAtTime(rem?.05:.085,t,.08); gAngin.gain.setTargetAtTime(v*v*.0007,t,.2); }
function nada(f, lama, vol, jenis='sine', geser=0, tunda=0) { if (!A) return; const o=A.createOscillator(), g=A.createGain(), t=A.currentTime+tunda; o.type=jenis; o.frequency.setValueAtTime(f,t); if (geser) o.frequency.exponentialRampToValueAtTime(geser,t+lama); g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.006); g.gain.exponentialRampToValueAtTime(.0005,t+lama); o.connect(g).connect(induk); o.start(t); o.stop(t+lama+.02); }
function desis(lama, vol, f) { if (!A) return; const s=A.createBufferSource(), q=A.createBiquadFilter(), g=A.createGain(), t=A.currentTime; s.buffer=derau; s.loop=true; q.type='bandpass'; q.frequency.value=f; q.Q.value=.7; g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+lama); s.connect(q).connect(g).connect(induk); s.start(t,Math.random()); s.stop(t+lama); }
// Klakson berbunyi selama tombol ditahan. Tap singkat tetap terdengar sebagai "tin" pendek
let klak=null;
export function klaksonMulai() { if (!A||klak) return; const t=A.currentTime, g=A.createGain(), q=A.createBiquadFilter(), o=[[415,.13],[523,.11],[418,.05]].map(([f,v]) => { const s=A.createOscillator(), k=A.createGain(); s.type='square'; s.frequency.setValueAtTime(f*.94,t); s.frequency.exponentialRampToValueAtTime(f,t+.05); k.gain.value=v; s.connect(k).connect(g); s.start(t); return s; }); q.type='lowpass'; q.frequency.value=3200; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(1,t+.012); g.connect(q).connect(induk); klak={ o,g,t }; }
export function klaksonLepas() { if (!klak) return; const { o,g,t }=klak, a=Math.max(A.currentTime,t+.13); klak=null; g.gain.setValueAtTime(1,a); g.gain.exponentialRampToValueAtTime(.0005,a+.09); o.forEach(s => s.stop(a+.1)); }
export const klaksonBunyi = () => !!klak;
export const bunyi = {
  tik: on => nada(on?1250:920,.04,.1,'square'), klaksonLain: () => { nada(330,.28,.05,'sawtooth'); nada(415,.28,.05,'sawtooth'); },
  tabrak: k => { desis(.4,.7*k+.3,420); desis(.22,.4,1800); nada(120,.25,.4,'triangle',45); }, lubang: () => { nada(95,.16,.4,'triangle',50); desis(.12,.3,300); }, bagus: () => { nada(784,.18,.09,'triangle'); nada(1046,.3,.09,'triangle',0,.09); }, salah: () => { nada(300,.16,.09,'triangle'); nada(225,.26,.09,'triangle',0,.12); },
  cipratan: k => { desis(.34+k*.2,.16+k*.26,1500-k*500); setTimeout(()=>desis(.42,.06+k*.12,3200),60); },
  guntur: () => { desis(3.2,.55,95); setTimeout(()=>desis(2.4,.35,70),500); }, kunci: () => { for (let i=0;i<4;i++) nada(1700+i*160,.05,.06,'square',0,i*.09); }, sampai: () => [523,659,784,1046].forEach((f,i) => nada(f,.5,.1,'triangle',0,i*.13)),
};
// Musik santai: petikan acak di tangga nada pelog
const PELOG=[196,208.5,233,277,294,313,370,392,417,466,554,588];
export function musik(t) { if (!A || bisu || t<waktuNada) return; indeks=Math.max(0,Math.min(11,indeks+[-2,-1,-1,1,1,2][Math.random()*6|0])); const f=PELOG[indeks]; nada(f,1.6,.055,'triangle'); nada(f*2,.8,.018,'sine'); if (Math.random()<.22) nada(PELOG[indeks%5]/2,2.6,.06,'sine'); waktuNada=t+[.42,.42,.84,.84,1.68][Math.random()*5|0]; }
