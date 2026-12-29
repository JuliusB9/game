import * as T from 'three';
import { ETAPE, AKHIR, CAT, LAGU } from './data.js';
import { xy, INDONESIA, TETANGGA } from './peta.js';
import { Dunia, LEBAR, LEBAT, modelEtape } from './dunia.js';
import { MAT, noda, berkas, uBerkas } from './model.js';
import { motorPemain, kendaraan, modelJenis, Armada, warga, WARGA } from './armada.js';
import { muatSemua } from './muat.js';
import { satwa } from './satwa.js';
import { Percik, dalamGenangan } from './percik.js';
import { potretPohon, muatRumput } from './kebun.js';
import { U, Cermin, Pasca, matLangit, muatLangit } from './efek.js';
import { muatTekstur } from './tekstur.js';
import { Cuaca } from './cuaca.js';
import { pasangHiasan, sulur, bunga, cincin } from './hiasan.js';
import { mulaiSuara, setBisu, bisu, diam, suaraMotor, bunyi, musik, suaraHujan, klaksonMulai, klaksonLepas, klaksonBunyi, putarLagu, hentiLagu, volumeLagu, radioGagal, statusRadio } from './suara.js';

const $ = i => document.getElementById(i), jepit = (x,a,b) => Math.max(a,Math.min(b,x)), dekati = (a,b,l) => a+jepit(b-a,-l,l);
const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
const simpanan = (() => { try { return JSON.parse(localStorage.getItem('sabang-merauke')||'{}'); } catch { return {}; } })();
const simpan = () => { try { localStorage.setItem('sabang-merauke',JSON.stringify(simpanan)); } catch {} };
simpanan.cap ??= {}; simpanan.cat ??= 0;

/* ---------- layar 3D ---------- */
let R; try { R = new T.WebGLRenderer({ canvas:$('layar'), antialias:true, powerPreference:'high-performance' }); } catch { $('muat').textContent = 'Browser ini belum mendukung grafis 3D (WebGL). Coba buka lewat Chrome, Edge, atau Safari terbaru.'; throw new Error('WebGL tidak tersedia'); }
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05; R.info.autoReset = false;
const sentuh = matchMedia('(pointer: coarse)').matches; let rasio = Math.min(devicePixelRatio||1, 2); R.setPixelRatio(rasio);
const S = new T.Scene(), K = new T.PerspectiveCamera(60,1,.08,1600);
const surya = new T.DirectionalLight(0xffffff,3), langit = new T.HemisphereLight(0xffffff,0x888866,.5); surya.castShadow = true; surya.shadow.mapSize.set(1536,1536); Object.assign(surya.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:20,far:200}); surya.shadow.bias=-.00016; surya.shadow.normalBias=.035; S.add(surya,surya.target,langit);
const armada = new Armada(S), percik = new Percik(S,sentuh?300:560), pmrem = new T.PMREMGenerator(R), cermin = new Cermin(R), pasca = new Pasca(R);
/* Tingkat grafis: 0 hemat, 1 sedang, 2 bagus. Mode otomatis menurunkannya sendiri kalau perangkat berat. */
const bisaHDR = !!R.getContext().getExtension('EXT_color_buffer_float'); const NAMA_G = { oto:'Otomatis', hemat:'Hemat', sedang:'Sedang', bagus:'Bagus' }; simpanan.grafis ??= 'oto'; const NAMA_C = { oto:'Berubah-ubah', hujan:'Hujan', gerimis:'Gerimis', cerah:'Cerah', kabut:'Berkabut' }; simpanan.cuaca = NAMA_C[simpanan.cuaca]?simpanan.cuaca:'oto';
let tingkat = 2, skalaCermin = .5;
const ukur = () => { const w=innerWidth,h=innerHeight; R.setPixelRatio(rasio); R.setSize(w,h,false); K.aspect=w/h; K.fovDasar=w<h?70:56; K.fov=K.fovDasar; K.updateProjectionMatrix(); const W=w*rasio,H=h*rasio; if (tingkat>0) { pasca.ukuran(W,H,tingkat>1?4:2); const m=Math.min(1,(tingkat>1?640:400)/Math.max(W,H)*1.0)||.5; cermin.ukuran(W*m,H*m); } }; addEventListener('resize',ukur);
function aturGrafis(t, r) { tingkat=bisaHDR?t:0; rasio=r??Math.min(devicePixelRatio||1,[1.25,1.5,2][tingkat]); const p=[1024,1536,2048][tingkat]; if (surya.shadow.mapSize.x!==p) { surya.shadow.mapSize.set(p,p); surya.shadow.map?.dispose(); surya.shadow.map=null; } surya.castShadow=true; const ts=tingkat>0?T.PCFSoftShadowMap:T.PCFShadowMap; if (R.shadowMap.type!==ts) { R.shadowMap.type=ts; S.traverse(o=>{ if (o.material) for (const m of [o.material].flat()) m.needsUpdate=true; }); } U.uMutu.value=tingkat; LEBAT.value=[.3,.55,1][tingkat]; U.uLebat.value=[26,42,64][tingkat]; armada.batas=[14,22,34][tingkat]; if (D) D.jarakPohon=[16,28,46][tingkat]; { const m=MAT.armada, c=tingkat>0?1:0; if (m.clearcoat!==c) { m.clearcoat=c; m.needsUpdate=true; } } document.body.dataset.grafis=['hemat','sedang','bagus'][tingkat]; ukur(); }
function pakaiGrafis() { const g=simpanan.grafis; langkahTurun=0; hentiTurun=g!=='oto'; aturGrafis(g==='oto'?(sentuh?1:2):{hemat:0,sedang:1,bagus:2}[g]); const b=$('grafis'); if (b) b.textContent=`Grafis: ${NAMA_G[g]}`; }
let langkahTurun=0, hentiTurun=false;

/* ---------- keadaan ---------- */
const KAM1=[-.1,1.6,-.5]; let mode='menu', no=0, D, M, t=0, npc=[], jalan=[], kepingan=[], asap=[], W, kam=0, sapaan=0;
const P = {}; // pemain
const tekan = { ki:false, ka:false, rem:false };
const mulaiP = () => Object.assign(P,{ s:4, d:-2, v:0, arah:0, setir:0, miring:0, sein:0, seinSejak:0, seinMati:0, sisi:-1, tertib:100, salip:0, seinBenar:0, seinLalai:0, kebal:0, goyang:0, lawan:0, bengkel:0, sudahServis:false, mogok:0, lampu:{}, hewan:{}, tempat:{}, tabrak:0 });

function pasangMotor() { if (M) { S.remove(M.grup); M.buang(); } M = motorPemain(CAT[simpanan.cat][1]); { const b=berkas(0,.92,-.9); M.grup.add(b); } S.add(M.grup); M.kondisi(P.kondisi??100); }
// Cahaya lingkungan (IBL) diambil dari langit HDRI etape ini
let envRT; const lepasBentuk = g => g.traverse(o => { if (o.isMesh&&o.geometry.attributes.color&&!o.geometry.userData.tetap) o.geometry.dispose(); });
function lingkungan(e) { const c=e.cuaca, es=new T.Scene(), ml=matLangit(e,false); ml.toneMapped=false; es.add(new T.Mesh(new T.SphereGeometry(10,32,20),ml)); const lt=new T.Mesh(new T.CircleGeometry(9.5,24),new T.MeshBasicMaterial({color:new T.Color(c.tanah).multiplyScalar(.6)})); lt.rotation.x=-Math.PI/2; lt.position.y=-.35; es.add(lt); if (e.megah) for (let k=0;k<14;k++) { const m=new T.Mesh(new T.BoxGeometry(.5,1.2+k%3,.5),new T.MeshBasicMaterial({color:new T.Color([0xff4f9a,0x49e2ff,0xffc23d][k%3]).multiplyScalar(1.6)})); m.position.set(Math.sin(k*.45*2)*7,.6,Math.cos(k*.45*2)*7); es.add(m); }
  envRT?.dispose(); envRT=pmrem.fromScene(es,.02); S.environment=envRT.texture; es.traverse(o=>{ o.geometry?.dispose(); o.material?.dispose(); }); }
const hujan=(() => { const p=[]; for (let k=0;k<1700;k++) { const x=(Math.random()-.5)*34,y=Math.random()*16,z=(Math.random()-.5)*34; p.push(x,y,z,x+.05,y+.6,z); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); const m=new T.LineSegments(g,new T.LineBasicMaterial({color:0xc4d2d6,transparent:true,opacity:.3,depthWrite:false})); m.frustumCulled=false; m.visible=false; S.add(m); return m; })();
const kosongkan = () => { npc.forEach(n=>S.remove(n.g)); jalan.forEach(o=>{ S.remove(o.g); o.buang?.(); lepasBentuk(o.g); }); npc=[]; jalan=[]; percik.kosong(); };
// Unduh semua model dan foto langit yang dipakai satu etape
const siapkan = (i, lapor) => { const e=ETAPE[i]; return Promise.all([muatSemua([...modelEtape(e),...e.jenis.flatMap(modelJenis),...WARGA,...e.hewan.map(h=>h[1]),'pengendara','p-badan','p-setang','p-depan','p-belakang','tas'],lapor),muatLangit(e.cuaca.hdri.f,sentuh).catch(()=>{}),muatLangit('mendung',true).catch(()=>{})]); };
function muatEtape(i) {
  no = i; const e = ETAPE[i]; kosongkan(); D?.buang(); armada.buang(); D = new Dunia(S,e,i+1); D.jarakPohon=[16,28,46][tingkat];
  W=new Cuaca(e,{S,surya,langit,jauh:()=>[.72,.86,1][tingkat]}); W.paksa(simpanan.cuaca); U.uHdrA.value.y=0; W.pasang(); lingkungan(e);
  const ini=D, h=e.cuaca.hdri, a=U.uArah.value, rad=Math.PI/180; Promise.all([muatLangit(h.f,sentuh),muatLangit('mendung',true)]).then(([tx,t2]) => { if (D!==ini) return; U.uHdr.value=tx; U.uHdr2.value=t2; U.uHdrA.value.set(h.u-Math.atan2(a.z,a.x)/(Math.PI*2),1,h.k,h.el*rad); U.uHdrB.value.set(e.cuaca.tinggi*rad,e.cuaca.kuat<2&&!e.hujan?.45:.95,0,0); lingkungan(e); }).catch(()=>{});
  mulaiP(); isiLalin(true); tempatkan(); }

/* ---------- lalu lintas ---------- */
const semuaBebas = (s,arah,j) => npc.every(n => n.arah!==arah||Math.abs(n.s-s)>j);
function tambahNpc(s, arah) { const e=ETAPE[no], j=e.jenis[Math.random()*e.jenis.length|0], o=kendaraan(j); if (s<30||s>D.L-(arah>0?40:20)||!semuaBebas(s,arah,(o.p)*2+12)) return; const tepi=j==='motor'?2.7:j==='becak'?2.9:1.98;
  Object.assign(o,{ s, arah, d0:arah*-tepi, d:arah*-tepi, v0:o.v*(.88+Math.random()*.24), henti:0, macet:0, diam:Math.random()*12+5, lewat:arah>0&&s>P.s?0:1, fase:Math.random()*6, penyok:0 }); o.v=o.v0; o.rem.visible=o.ki.visible=o.ka.visible=false; npc.push(o); S.add(o.g); }
function isiLalin(awal) { const e=ETAPE[no], n=Math.round(9*e.lalin); let a=npc.filter(q=>q.arah>0).length, b=npc.length-a; if (awal) { for (let i=0;i<n;i++) { tambahNpc(P.s+45+Math.random()*250,1); tambahNpc(P.s+70+Math.random()*250,-1); } return; } if (a<n*.52&&Math.random()<.04) tambahNpc(P.s+(P.v<6&&Math.random()<.4?-90:225+Math.random()*90),1); if (b<n*.55&&Math.random()<.05) tambahNpc(P.s+230+Math.random()*110,-1); }
const merah = i => P.lampu[i]?.st==='merah'||P.lampu[i]?.st==='kuning';
function gerakNpc(dt) {
  for (const n of npc) { let vt=n.v0; if (n.arah<0&&D.kota(n.s)||n.arah>0&&D.kota(n.s)) vt*=.85; const depan=(s,j)=>(s-n.s)*n.arah-j; let ngalah=0;
    for (const m of npc) if (m!==n&&m.arah===n.arah&&Math.abs(m.d-n.d)<(m.l+n.l)/2+.15) { const g=depan(m.s,(m.p+n.p)/2); if (g>-1&&g<40) vt=Math.min(vt,Math.max(0,m.v+(g-3.5)*.55)); }
    { const g=depan(P.s,n.p/2+1), dekat=Math.abs(P.d-n.d)<n.l/2+.75; if (g>-.5&&g<34&&dekat) { vt=Math.min(vt,Math.max(0,(n.arah>0?P.v:0)+(g-4)*.5)); if (n.arah<0) { ngalah=1; if (!n.klak&&g<30) { n.klak=1; bunyi.klaksonLain(); } } }
      if (n.arah>0&&P.sein===1&&P.s<n.s&&n.s-P.s<26&&n.henti<=0) ngalah=.8; } // yang di depan minggir kalau kamu sein kanan
    D.lampu.forEach((l,i) => { if (merah(i)) { const g=depan(n.arah>0?l-2:l+7.5,n.p/2); if (g>-1.5&&g<42) vt=Math.min(vt,Math.max(0,g*.55)); } });
    for (const o of jalan) if (Math.abs(o.d-n.d)<n.l/2+1.3) { const g=depan(o.s,n.p/2+.8); if (g>-1&&g<32) vt=Math.min(vt,Math.max(0,(g-3)*.5)); }
    if (n.jenis==='angkot'&&n.arah>0&&n.penyok<=0) { n.diam-=dt; if (n.diam<0&&n.diam>-1.6) { n.kiri=1; } else if (n.diam<=-1.6&&n.diam>-5) { vt=0; n.kiri=1; } else if (n.diam<=-5) { n.diam=9+Math.random()*12; n.kiri=0; } if (n.kiri) ngalah=1; }
    if (n.henti>0) { n.henti-=dt; vt=0; } if (n.penyok>0) { n.penyok-=dt; ngalah=1.2; }
    const vl=n.v; n.v=jepit(vt,n.v-10*dt,n.v+3.2*dt); n.direm=n.v<vl-.02||n.v<.4; n.s+=n.v*n.arah*dt; n.putar+=n.v*dt/n.r; const batas=D.kota(n.s)?3.9-n.l/2:4.4-n.l/2; const dt0=n.arah>0?Math.max(n.d0-ngalah,-batas):Math.min(n.d0+ngalah,batas); n.d=dekati(n.d,ngalah?dt0:n.d0,1.1*dt);
    const q=D.titik(n.s,n.d); n.g.position.set(q.x,q.y+(n.v>1?Math.sin(t*17+n.fase)*.012:0),q.z); n.g.rotation.set(0,0,0); n.g.rotation.order='YXZ'; n.g.rotation.y=-q.a+(n.arah<0?Math.PI:0); n.g.rotation.x=q.miring*n.arah; n.oleng=(n.oleng||0)+(((n.d-(n.dl??n.d))/Math.max(dt,.001)*(n.jenis==='motor'?-.16:.05)*n.arah)-(n.oleng||0))*Math.min(1,dt*4); n.dl=n.d; n.g.rotation.z=n.oleng+(n.rusak?.02:0); n.g.rotation.x+=n.direm&&n.v>1?-.012:0;
    const kd=(t*3.2+n.fase)%2<1; n.rem.visible=n.direm; n.ki.visible=kd&&(n.penyok>0||!!n.kiri); n.ka.visible=kd&&n.penyok>0;
    if (n.arah>0&&!n.lewat&&P.s>n.s+n.p/2+1.5&&P.s<n.s+40) { n.lewat=1; if (P.d>n.d) { P.salip++; if (P.seinPakai) { nilai(2); kabar('Salip mulus!','bagus'); bunyi.bagus(); } } } if (n.lewat&&n.arah>0&&P.s<n.s-12) n.lewat=0; }
  npc=npc.filter(n => { const ok=n.s>P.s-110&&n.s<P.s+380&&n.s>6&&n.s<D.L-6; if (!ok) S.remove(n.g); return ok; }); }

/* ---------- penyeberang ---------- */
function tambahJalan(jenis, s, d, tuju, laju) { const q=jenis==='orang'?warga():satwa(jenis), g=q.g; S.add(g); jalan.push({ g, gerak:q.gerak, buang:q.buang,jenis,s,d,tuju,laju,lompat:0,f:Math.random()*6 }); }
const NAMA = { ayam:'Awas, ada ayam!', sapi:'Awas, ada sapi!', kambing:'Awas, ada anak sapi!', komodo:'Awas, ada komodo!', kasuari:'Awas, ada kasuari!' };
let cipratAkhir=0; function kejadian(dt) {
  D.lampu.forEach((l,i) => { const j=l-P.s; let q=P.lampu[i]; if (!q&&j<96) q=P.lampu[i]={ st:(i===0||Math.random()<.65)?'kuning':'lolos', w:0 }; const m=D.tiangLampu[i], st=q?.st; m.merah.visible=st==='merah'; m.kuning.visible=st==='kuning'; m.hijau.visible=!merah(i); if (!q||j<-60) return; q.w+=dt;
    if (q.st==='kuning'&&q.w>1.5) { q.st='merah'; q.w=0; for (let k=0;k<3;k++) tambahJalan('orang',l+1.7+k*.9,(k%2?1:-1)*(6.5+k),(k%2?-1:1)*9,1.5+Math.random()*.4); }
    if (q.st==='merah'&&(q.w>7||q.w>4.2&&j<14&&P.v<1.2)) { q.st='hijau'; }
    if (!q.langgar&&P.s>l-.6&&P.sLama<=l-.6) { q.langgar=1; if (q.st==='merah') { nilai(-15); P.terobos=(P.terobos||0)+1; kabar('Lampu merah diterobos','salah'); bunyi.salah(); } else if (q.berhenti) { nilai(4); kabar('Tertib di lampu merah','bagus'); } } if (q.st==='merah'&&j>0&&j<16&&P.v<1.5) q.berhenti=1; });
  ETAPE[no].hewan.forEach(([f,j],i) => { const s=f*D.L; if (!P.hewan[i]&&s-P.s<78) { P.hewan[i]=1; const k=Math.random()<.6?-1:1; tambahJalan(j,s,k*6.4,-k*10,{ayam:.75,sapi:1.1,komodo:.95,kambing:1.3,kasuari:1.5}[j]); kabar(NAMA[j],'awas'); } });
  for (const o of jalan) { const j=o.s-P.s; if (o.lompat<=0&&j<P.v*.2+1.5&&j>-1.2&&Math.abs(o.d-P.d)<1.05&&P.v>2.5) { o.lompat=1; o.kab=P.d>o.d?-1:1; nilai(-8); P.v*=.55; kabar(o.jenis==='orang'?'Nyaris! Kasih jalan dulu':'Nyaris! Untung sempat lompat','salah'); bunyi.salah(); }
    if (o.lompat>0) { o.lompat-=dt*1.25; o.d+=o.kab*3.6*dt; } else { const diam=j>0&&j<6&&P.v>5&&Math.abs(o.d-P.d)>1&&Math.abs(o.d-P.d)<2.4; o.lj=dekati(o.lj??o.laju,diam?0:o.laju,dt*4); o.d+=Math.sign(o.tuju-o.d)*o.lj*dt; }
    const q=D.titik(o.s,o.d); const h=Math.abs(o.d)<7?q.y:D.tinggiTanah(o.s,o.d), n=Math.max(0,o.lompat); o.g.position.set(q.x,h+Math.sin(n*Math.PI)*(o.jenis==='orang'?.42:.3),q.z); o.g.rotation.y=-q.a+(o.tuju>o.d?-Math.PI/2:Math.PI/2); o.gerak(dt,o.lompat>0?3.4:o.lj,t,o.lompat); }
  jalan=jalan.filter(o => { const ok=Math.abs(o.d)<9.5&&o.s>P.s-40; if (!ok) { S.remove(o.g); o.buang?.(); } return ok; });
  ETAPE[no].tempat.forEach((q,i) => { if (!P.tempat[i]&&q.f*D.L-P.s<85) { P.tempat[i]=1; const c=$('kartu'); $('kartu-j').textContent=q.judul; $('kartu-t').textContent=q.teks; c.classList.add('tampil'); clearTimeout(c.w); c.w=setTimeout(()=>c.classList.remove('tampil'),6500); } }); }

/* ---------- pemain ---------- */
const nilai = n => { P.tertib=jepit(P.tertib+n,0,100); };
function kabar(teks, jenis='') { const k=$('kabar'); k.textContent=teks; k.className='tampil '+jenis; clearTimeout(k.w); k.w=setTimeout(()=>k.className='',2100); }
function setSein(k) { P.sein=P.sein===k?0:k; P.seinSejak=t; P.seinMati=0; bunyi.tik(true); }
function rusak(n, dampak) { P.kondisi=Math.max(0,P.kondisi-n); P.goyang=Math.min(1.2,.35+n*.05); M.kondisi(P.kondisi); bunyi.tabrak(jepit(n/25,.1,1)); navigator.vibrate?.(60+n*5); if (dampak) for (let i=0;i<7+n*.4;i++) { const m=new T.Mesh(kpGeo,kpMat[i%3]); m.position.copy(M.grup.position).add(new T.Vector3((Math.random()-.5)*.5,.6,-.3)); m.scale.set(.015+Math.random()*.05,.008+Math.random()*.014,.02+Math.random()*.07); S.add(m); kepingan.push({ m,v:new T.Vector3((Math.random()-.5)*6,2+Math.random()*4,(Math.random()-.5)*6),u:1.3 }); }
  if (P.kondisi<=0&&!P.mogok) { P.mogok=3.4; kabar('Motor mogok, didorong ke bengkel','salah'); $('tirai').classList.add('tutup'); setTimeout(()=>{ P.kondisi=55; M.kondisi(55); nilai(-10); P.v=0; P.d=-2; P.arah=0; P.kebal=3; },1700); setTimeout(()=>$('tirai').classList.remove('tutup'),2500); } }
const kpGeo=new T.BoxGeometry(1,.4,1.6), kpMat=[0xe9e5da,0x2a2e33,0xd8322a].map(c=>new T.MeshLambertMaterial({color:c})), asGeo=new T.IcosahedronGeometry(1,1);
function tabrakan() { if (P.kebal>0) return;
  for (const n of npc) { const ds=n.s-P.s, dd=n.d-P.d, hs=n.p/2+.95, hd=n.l/2+.3; if (Math.abs(ds)>hs||Math.abs(dd)>hd) continue; const rel=P.v-n.v*n.arah, tembus=hs-Math.abs(ds), samping=hd-Math.abs(dd); P.tabrak++;
    if (samping<.32&&tembus>.5) { rusak(5,1); P.d-=Math.sign(dd||1)*(samping+.25); P.arah=-Math.sign(dd||1)*.12; P.v*=.75; kabar('Senggolan!','salah'); n.penyok=2.5; }
    else if (ds>0&&rel<3&&n.arah>0) { P.s=n.s-hs-.05; P.v=Math.min(P.v,n.v*.96); P.tabrak--; return; } // cuma nempel, tidak rusak
    else if (ds>0) { const g=jepit(3+rel*(n.arah<0?.75:1.15),4,26); rusak(g,1); P.s=n.s-hs-(n.arah<0?1.6:.1); P.v=n.arah<0?0:Math.max(0,n.v*.35); kabar(n.arah<0?'Adu depan! Balik ke kiri':'Nabrak dari belakang!','salah'); n.henti=n.arah<0?1.6:0; n.penyok=n.arah<0?2:7; n.rusak=true; if (n.arah>0) n.kiri=0; }
    else { P.s=n.s+hs+.05; rusak(4,1); n.v*=.4; } nilai(-5); P.kebal=1.5; return; } }
function gerakPemain(dt) { P.sLama=P.s; const kota=D.kota(P.s), ap=D.apron, diAp=Math.abs(P.s-ap)<19&&P.d<-3.9, tanah=!diAp&&Math.abs(P.d)>LEBAR+.5; let vm=kota?14.2:19.5; if (P.kondisi<28) vm*=.82; if (tanah) vm=7; if (diAp) vm=5.5; if (P.mogok>0) { P.mogok-=dt; vm=0; }
  P.setir=dekati(P.setir,(tekan.ka?1:0)-(tekan.ki?1:0)||(tekan.geser||0),dt*5.5); const servis=P.bengkel>0;
  if (tekan.rem||servis||P.mogok>0) P.v=Math.max(0,P.v-(servis?30:12.5)*dt); else P.v=P.v<vm?Math.min(vm,P.v+(4.6-P.v*.1)*dt):Math.max(vm,P.v-9*dt);
  const k=D.lengkung(P.s), tuju=P.setir*(.36-.004*P.v)-k*P.v*.34; P.arah+=(tuju-P.arah)*Math.min(1,dt*6); const vv=Math.max(P.v,P.v>.3?3:0); P.s+=P.v*Math.cos(P.arah)*dt/Math.max(.7,1-P.d*k)*1; P.d+=vv*Math.sin(P.arah)*dt;
  const jbt=D.diJembatan(P.s), bl=Math.abs(P.s-ap)<17?9.4:jbt||kota?4.2:7, br=jbt||kota?4.2:7; if (P.d<-bl) { P.d=-bl; P.arah=Math.max(0,P.arah); if (kota&&P.v>9&&P.kebal<=0) { P.v*=.97; } } if (P.d>br) { P.d=br; P.arah=Math.min(0,P.arah); }
  if (tanah&&P.v>3) { P.goyang=Math.max(P.goyang,.14); if (!P.debu) { P.debu=1; kabar('Balik ke aspal'); } } else if (!tanah) P.debu=0;
  // sein dan pindah jalur
  const sis=P.d>.35?1:P.d<-.35?-1:P.sisi; if (sis!==P.sisi) { const benar=P.sein===sis; P.sisi=sis; if (benar) { P.seinBenar++; P.seinPakai=true; nilai(1); } else { P.seinLalai++; if (sis>0) P.seinPakai=false; nilai(-6); kabar(sis>0?'Lupa sein kanan!':'Lupa sein kiri!','salah'); bunyi.klaksonLain(); } P.seinMati=t+1.1; }
  if (P.seinMati&&t>P.seinMati&&P.sein) { P.sein=0; P.seinMati=0; } if (P.sein&&!P.seinMati&&t-P.seinSejak>9) { P.sein=0; }
  if (P.sisi>0) { if (P.v>3) P.lawan+=dt; if (P.lawan>6.5) { P.lawan=0; nilai(-4); kabar('Kelamaan di jalur lawan','salah'); } } else P.lawan=0;
  for (const q of D.lubang) if (!q.kena&&Math.abs(q.s-P.s)<.6&&Math.abs(q.d-P.d)<q.r+.1) { q.kena=1; bunyi.lubang(); P.kondisi=Math.max(1,P.kondisi-3); P.goyang=.5; P.lompat=.24; M.kondisi(P.kondisi); kabar('Kena lubang','salah'); }
  // berhenti berhadapan dengan mobil dari depan: motor dituntun balik ke kiri
  if (P.d>-1.9&&P.v<1.5) { const hadap=npc.some(n=>n.arah<0&&n.s>P.s&&n.s-P.s<n.p/2+15&&Math.abs(n.d-P.d)<n.l/2+1.1), isi=npc.some(n=>n.arah>0&&Math.abs(n.s-P.s)<n.p/2+1.2&&n.d<P.d); if (hadap) { P.macet=(P.macet||0)+dt; if (P.macet>.8&&!isi) { if (P.macet<.85) kabar('Balik ke kiri dulu','info'); P.d-=2.1*dt; P.sein=-1; P.seinSejak=t; } } else P.macet=0; }
  // bengkel
  const zona=Math.abs(P.s-ap)<15&&P.d<-4.9; if (zona&&P.v<1.6&&!P.sudahServis&&!servis) { P.bengkel=1.9; bunyi.kunci(); kabar('Motor lagi diservis...'); } if (servis) { P.bengkel-=dt; if (P.bengkel<=0) { P.sudahServis=true; P.kondisi=100; M.kondisi(100); kabar('Motor sehat lagi. Gas!','bagus'); bunyi.bagus(); } }
  P.kebal-=dt; P.goyang=Math.max(0,P.goyang-dt*1.6); P.lompat=Math.max(0,(P.lompat||0)-dt); P.miring+=((-P.arah*.55-k*P.v*P.v*.055-P.setir*.2*Math.min(1,P.v/8))-P.miring)*Math.min(1,dt*7);
  if (P.s>=D.L-(ETAPE[no].seberang?2:0)) selesai(); }
const vA=new T.Vector3(), vB=new T.Vector3();
function tempatkan() { const q=D.titik(P.s,P.d,.02+Math.sin((P.lompat||0)/.24*Math.PI)*.16); M.grup.position.set(q.x,q.y,q.z); M.grup.rotation.order='YXZ'; M.grup.rotation.set(q.miring+(tekan.rem&&P.v>2?-.03:0),-(q.a+P.arah*.9),P.miring+Math.sin(t*31)*P.goyang*.09); return q; }
let gx=0, gy=0, tx=0, ty=0; addEventListener('pointermove',e=>{ if (e.pointerType==='touch'&&mode==='main') return; tx=e.clientX/innerWidth*2-1; ty=e.clientY/innerHeight*2-1; },{passive:true});
function kamera(dt) { const w=innerWidth<innerHeight, h=innerHeight, k=1-Math.exp(-dt*5); gx+=(tx-gx)*k; gy+=(ty-gy)*k; if (mode==='menu') { const a=(tenang?0:Math.sin(t*.13)*.5+gx*.16)+2.15, q=D.titik(P.s,P.d), r=w?6.9:4.9; K.fov=w?62:46; K.updateProjectionMatrix(); K.position.set(q.x+Math.sin(a)*r,q.y+.95-gy*.14,q.z+Math.cos(a)*r); K.lookAt(q.x,q.y+(w?-.42:.02),q.z); if (!w) K.position.addScaledVector(vA.set(1,0,0).applyQuaternion(K.quaternion),-.95); K.updateMatrixWorld(); return; }
  const g=tenang?0:P.goyang*.1, oy=tenang?0:P.v/19, sx=Math.sin(t*1.1)*.05*oy, sy=Math.sin(t*1.9)*.022*oy, fv=K.fovDasar+(tenang?0:Math.max(0,P.v-8)*.75); if (Math.abs(fv-K.fov)>.05) { K.fov+=(fv-K.fov)*Math.min(1,dt*2.5); K.updateProjectionMatrix(); } const q=D.titik(P.s-(w?4.9:3.9),P.d*.9+sx,(w?2.25:1.72)+sy), l=D.titik(P.s+9,P.d*.76,w?.75:.92); if (kam) { const e=D.titik(P.s+KAM1[0],P.d-Math.sin(P.miring)*1.5,KAM1[1]+sy*.5), l2=D.titik(P.s+8,P.d+Math.sin(P.arah)*3.4,KAM1[2]); K.position.set(e.x,e.y,e.z); K.up.set(0,1,0); K.lookAt(l2.x,l2.y,l2.z); K.rotateZ(P.miring*.55); }
  else { vA.set(q.x+(Math.random()-.5)*g,q.y+(Math.random()-.5)*g,q.z); if (P.kamBaru) { K.position.copy(vA); P.kamBaru=0; } else K.position.lerp(vA,1-Math.exp(-dt*11)); vB.set(l.x,l.y,l.z); K.lookAt(vB); K.rotateZ(P.miring*.14+Math.sin(t*.7)*.004*oy); }  M.Tubuh.n.neck_01.scale.setScalar(kam?.001:1); K.updateMatrixWorld(); }

/* ---------- tampilan ---------- */
const cap = i => (simpanan.cap[i]||0), titikE = i => i<ETAPE.length?xy(...ETAPE[i].titik):xy(...AKHIR);
function peta(el, aktif, dari=-1) { const garis=(a,b) => { const p=titikE(a),q=titikE(b),mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2-Math.hypot(q[0]-p[0],q[1]-p[1])*.12; return `M${p}Q${mx},${my} ${q}`; };
  el.innerHTML=`<svg viewBox="0 0 1000 384" role="group" aria-label="Peta rute Sabang sampai Merauke"><path class="lain" d="${TETANGGA}"/><path class="nkri" d="${INDONESIA}"/>${ETAPE.map((e,i)=>`<path class="rute ${cap(i)?'sudah':''} ${i===dari?'baru':''}" pathLength="1" d="${garis(i,i+1)}"/>`).join('')}${ETAPE.map((e,i)=>{ const [x,y]=titikE(i); return `<g class="pin ${i===aktif?'aktif':''} ${cap(i)?'sudah':''}" data-i="${i}"><circle class="kena" cx="${x}" cy="${y}" r="24"/><circle cx="${x}" cy="${y}" r="${i===aktif?14:8}"/></g>`; }).join('')}<circle class="ujung" cx="${titikE(13)[0]}" cy="${titikE(13)[1]}" r="8"/></svg>`; }
const bintang = n => [0,1,2].map(i=>bunga(i<n)).join('');
function menu() { mode='menu'; document.body.dataset.mode='menu'; diam(); gambarMenu(); }
function gambarMenu() { peta($('peta'),no); const e=ETAPE[no]; $('rute-n').textContent=`${e.dari} ke ${e.ke}`; $('rute-k').textContent=`${e.pulau}, sekitar ${e.km} km`; const n=Object.values(simpanan.cap).filter(Boolean).length; $('kemajuan').textContent=n?`${n} dari ${ETAPE.length} etape selesai`:`${ETAPE.length} etape, dari ujung barat ke ujung timur`; 
  $('daftar').innerHTML=ETAPE.map((q,i)=>`<button type="button" id="etape-${i}" data-i="${i}" aria-pressed="${i===no}"><b>${q.dari}</b><span class="bt" aria-label="${cap(i)} bintang">${bintang(cap(i))}</span></button>`).join(''); $('cat').innerHTML=CAT.map(([n,c],i)=>`<button type="button" id="cat-${i}" data-i="${i}" aria-pressed="${i===simpanan.cat}" aria-label="Motor ${n.toLowerCase()}" style="--c:#${c.toString(16).padStart(6,'0')}"></button>`).join(''); }
let tungguPilih=0; function pilih(i, gulir=true) { if (i===no&&D) return; const giliran=++tungguPilih; $('muat').classList.add('kecil'); siapkan(i).then(()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,20)))).then(()=>{ if (giliran!==tungguPilih||mode!=='menu') return; muatEtape(i); gambarMenu(); $('muat').classList.remove('kecil'); if (gulir) $('etape-'+i).scrollIntoView({block:'nearest',inline:'center',behavior:tenang?'auto':'smooth'}); }); }
function mulai(lanjut) { mulaiSuara(); P.kondisi=Math.max(lanjut?P.kondisi:100,45); const kd=P.kondisi; if (P.s>5||npc.length===0) { kosongkan(); D.lubang.forEach(q=>q.kena=0); mulaiP(); isiLalin(true); } P.kondisi=kd; M.kondisi(kd); P.kamBaru=1; mode='main'; if (no<12) setTimeout(()=>siapkan(no+1),9000); if (simpanan.lagu>=0) radio(simpanan.lagu); document.body.dataset.mode='main'; $('hud').classList.add('jalan'); const e=ETAPE[no]; $('h-dari').textContent=e.dari; $('h-ke').textContent=e.ke; $('hasil').hidden=true; $('jeda').hidden=true;
  sapaan=simpanan.tahu?99:0; petunjuk=sentuh?['Gas jalan sendiri. Tekan panah buat belok','Tahan REM kalau ada yang berhenti','Mau nyalip? Sein kanan dulu, baru geser']:['Gas jalan sendiri. Belok pakai A dan D','Tahan Spasi buat ngerem','Mau nyalip? Tekan E buat sein kanan, baru geser']; $('layar').focus?.(); }
let petunjuk=[];
function selesai() { if (mode!=='main') return; mode='hasil'; document.body.dataset.mode='hasil'; diam(); bunyi.sampai(); $('hud').classList.remove('jalan'); simpanan.tahu=1; const e=ETAPE[no], a=P.tertib>=80, b=P.kondisi>=60, c=P.salip>=5, n=a+b+c; simpanan.cap[no]=Math.max(cap(no),Math.max(1,n)); simpan(); const akhir=no===ETAPE.length-1;
  $('hs-j').textContent=akhir?'Sampai di titik nol timur!':`Sampai di ${e.ke}!`; $('hs-n').textContent=akhir?'Kamu sudah motoran dari Sabang sampai Merauke.':e.seberang?`Berikutnya: ${e.seberang}`:`Berikutnya: ${ETAPE[no+1].dari} ke ${ETAPE[no+1].ke}`;
  $('hs-b').innerHTML=[[a,'Tertib',P.tertib,`${Math.round(P.tertib)}%`,'target 80%'],[b,'Motor',P.kondisi,`${Math.round(P.kondisi)}%`,'target 60%'],[c,'Nyalip',Math.min(100,P.salip*20),`${P.salip}`,'target 5']].map(([o,j,p,v,g])=>`<li class="${o?'ok':''}">${cincin(p)}<b>${v}</b><span>${j}<small>${g}</small></span></li>`).join(''); const tot=P.seinBenar+P.seinLalai; $('hs-s').textContent=tot?`Sein dipakai ${P.seinBenar} dari ${tot} kali pindah jalur.`:'Kamu belum pindah jalur sama sekali di etape ini.'; peta($('hs-p'),Math.min(no+1,13),no); $('lanjut').textContent=akhir?'Kembali ke peta':'Lanjut'; $('hasil').hidden=false; $('lanjut').focus(); }
function jeda(v) { if (v&&mode==='main') { mode='jeda'; lepasKlakson(); diam(); suaraHujan(0); volumeLagu(.26); $('jeda').hidden=false; $('terus').focus(); } else if (!v&&mode==='jeda') { mode='main'; volumeLagu(.62); $('jeda').hidden=true; } }
let hudW=0; function hud() { if (t-hudW<.08) return; hudW=t; const e=ETAPE[no], f=jepit(P.s/D.L,0,1); $('h-isi').style.transform=`scaleX(${f.toFixed(4)})`; $('h-motor').style.left=(f*100).toFixed(2)+'%'; $('hud').classList.toggle('lama',P.s>190); $('h-km').textContent=`${Math.max(0,Math.round(e.km*(1-f)))} km lagi`; $('h-v').textContent=Math.round(P.v*3.6); const k=$('h-kondisi'); k.style.transform=`scaleX(${(P.kondisi/100).toFixed(3)})`; $('meter').dataset.k=P.kondisi>60?'baik':P.kondisi>30?'sedang':'parah'; $('h-kt').textContent=`Motor ${Math.round(P.kondisi)}%`; $('h-tertib').textContent=Math.round(P.tertib); $('h-salip').textContent=P.salip; M.layar(Math.round(P.v*3.6),P.sein,(t*3)%2<1);
  let bahaya=false; for (const n of npc) { const g=n.s-P.s-n.p/2-1, rel=P.v-n.v*n.arah; if (g>0&&rel>1.5&&Math.abs(n.d-P.d)<n.l/2+.45&&g/rel<1.25) bahaya=true; } D.lampu.forEach((l,i)=>{ const j=l-P.s; if (merah(i)&&j>2&&j<34&&P.v>7) bahaya=true; }); $('awas').classList.toggle('tampil',bahaya&&!tekan.rem);
  if (sapaan<3&&P.s>[8,55,110][sapaan]) kabar(petunjuk[sapaan++],'info'), clearTimeout($('kabar').w), $('kabar').w=setTimeout(()=>$('kabar').className='',4200); }


/* ---------- putaran utama ---------- */
let bingkai=0;
function lukis() { R.info.reset(); bingkai++; const e=ETAPE[no], menuKah=mode==='menu', basah=W.basah>.12; if (tingkat===0) { U.uCA.value=0; U.uCJ.value=0; U.uMenu.value.w=0; U.uCS.value=0; R.render(S,K); return; }
  const m=M.grup.position; U.uMenu.value.set(m.x,m.z,3.4,menuKah?1:0); const airDekat=!menuKah&&!basah&&D.adaLaut&&[0,40,90,150,220].some(j=>D.sisi(P.s+j,-1)==='laut'||D.sisi(P.s+j,1)==='laut'||P.s+j>D.L-20); U.uCA.value=airDekat?1:0; U.uCJ.value=basah?1:0; const sawah=!menuKah&&!basah&&!airDekat&&D.adaSawah&&[0,30,60,100].some(j=>D.sisi(P.s+j,-1)==='sawah'||D.sisi(P.s+j,1)==='sawah'); U.uCS.value=sawah?1:0;
  if ((menuKah||basah||airDekat||sawah)&&(tingkat>1||bingkai%2)) { const h=menuKah?D.titik(P.s).y+.004:basah?D.titik(P.s+3).y+.004:sawah?D.titik(P.s+26).y-.1:0, hilang=[D.datar,...D.aspal]; D.akar.traverse(o=>{ if (o.userData.air&&o!==D.datar) hilang.push(o); }); hilang.push(hujan,percik.m,percik.mr); for (const p of D.rumput) if (p.sel<4) hilang.push(p.g); if (basah&&D.adaLaut) hilang.shift(); for (const p of D.potong) if (p.g.visible&&(p.s0>P.s+190||p.s1<P.s-20)) hilang.push(p.g); M.grup.traverse(o=>{ if (o.userData.noda) hilang.push(o); }); if (h>.5) hilang.push(...D.potong.filter(p=>p.g.visible).map(p=>p.g.children.find(c=>c.material===MAT.tanah)).filter(Boolean)); if (!R.shadowMap.siap) { R.shadowMap.siap=true; } cermin.gambar(S,K,h,hilang); }
  const maju=menuKah?.6:jepit(P.s/D.L,0,1); pasca.gambar(S,K,{ warna:W.warna(), emas:e.cuaca.warna.emas*(.7+.6*maju)*(1-W.gelap*.9), sinar:(tingkat>1||menuKah)&&W.gelap<.7, kuatSinar:(e.cuaca.tinggi<25?.46:.34)*(1-W.gelap), bloom:.42+W.lampu*.16, surya, langkah:tingkat>1?16:9, lensa:mode==='main'&&!tenang?Math.max(W.hujan,percik.lensa*.8):0, redup:e.cuaca.tinggi<25, udara:surya.castShadow?(e.cuaca.tinggi<25?.72:.7)*(1-W.gelap*.7)*(1+W.n[4]*1.2):0, fokus:menuKah?K.position.distanceTo(m):0, laju:mode==='main'&&!tenang?jepit((P.v-9)/10.5,0,1):0 }); }

let lalu=performance.now(), rata=16, cekT=0, tikLama=false;
function putar(kini) { requestAnimationFrame(putar); const ms=kini-lalu; lalu=kini; const dt=Math.min(ms/1000,.05); if (!D) return; langkah(dt); lukis();
  if (!document.hidden&&ms<250) { rata+=(ms-rata)*.03; if (kini>cekT&&!hentiTurun&&mode==='main') { cekT=kini+3200;
      if (putar.uji) { if (rata>putar.uji.rata*.94) { aturGrafis(putar.uji.t,putar.uji.r); hentiTurun=true; } putar.uji=null; } // tidak membantu (misalnya layar dibatasi 30 fps): kembalikan
      else if (rata>21) { putar.uji={rata,t:tingkat,r:rasio}; if (rasio>1.3) aturGrafis(tingkat,Math.max(1.2,rasio-.4)); else if (tingkat>0) aturGrafis(tingkat-1,Math.min(rasio,1.25)); else if (rasio>.8) aturGrafis(0,.8); else { surya.castShadow=false; hentiTurun=true; } } } } }
function langkah(dt) { if (mode==='jeda') return; t+=dt; U.uT.value=t; const main=mode==='main';
  if (main) { gerakPemain(dt); if (mode==='main') { kejadian(dt); gerakNpc(dt); tabrakan(); isiLalin(); suaraMotor(P.v,tekan.rem,P.kondisi<28); if (radioGagal&&simpanan.lagu>=0) musik(t); hud(); } }
  else if (mode==='hasil') { if (klaksonBunyi()) lepasKlakson(); P.v=Math.max(0,P.v-6*dt); if (ETAPE[no].seberang||P.v>0) P.s=Math.min(P.s+P.v*dt,D.L+10); gerakNpc(dt); } 
  const q=tempatkan(), kd=(t*3)%2<1; M.gerak(dt,P.v,P.setir,t,P.miring); M.rem.visible=tekan.rem||P.v<.3&&main; M.ki.forEach(m=>m.visible=P.sein===-1&&kd); M.ka.forEach(m=>m.visible=P.sein===1&&kd); if (main&&P.sein&&kd!==tikLama) bunyi.tik(kd); tikLama=kd; $('sein-ki').classList.toggle('nyala',P.sein===-1&&kd); $('sein-ka').classList.toggle('nyala',P.sein===1&&kd);
  kamera(dt); D.perbarui(P.s,M.grup.position,t); armada.gambar(npc,K.position); if (main) { const c=percik.jalan(dt,D,P,npc,K,tingkat); if (c>.05&&t-cipratAkhir>.22) { cipratAkhir=t; bunyi.cipratan(c); } } const o=D.titik(P.s+(mode==='menu'?0:16),0); surya.target.position.set(o.x,o.y,o.z); surya.position.copy(surya.target.position).addScaledVector(D.arahSurya,110);
  W.perbarui(dt,mode==='menu'?0:jepit(P.s/D.L,0,1),main,kabar,()=>bunyi.guntur(),tenang); uBerkas.value=W.lampu; suaraHujan(main?W.hujan:0); hujan.visible=W.hujan>.03; if (hujan.visible) { hujan.geometry.setDrawRange(0,(1700*W.hujan|0)*2); hujan.material.opacity=.09+.13*W.hujan; hujan.position.set(K.position.x,K.position.y-6-(t*21)%6,K.position.z); }
  for (const p of kepingan) { p.u-=dt; p.v.y-=14*dt; p.m.position.addScaledVector(p.v,dt); p.m.rotation.x+=dt*9; p.m.rotation.y+=dt*7; if (p.m.position.y<q.y) { p.v.y*=-.35; p.v.x*=.6; p.v.z*=.6; p.m.position.y=q.y+.02; } if (p.u<=0) S.remove(p.m); } kepingan=kepingan.filter(p=>p.u>0);
  if (P.kondisi<28&&main&&Math.random()<dt*9) { const m=new T.Mesh(asGeo,new T.MeshBasicMaterial({color:0x55585c,transparent:true,opacity:.4,depthWrite:false})); const b=D.titik(P.s-.1,P.d,.55); m.position.set(b.x,b.y,b.z); m.scale.setScalar(.1); S.add(m); asap.push({m,u:1.5}); } for (const a of asap) { a.u-=dt; a.m.position.y+=dt*1.1; a.m.scale.addScalar(dt*.42); a.m.material.opacity=a.u*.26; if (a.u<=0) { S.remove(a.m); a.m.material.dispose(); } } asap=asap.filter(a=>a.u>0); }

/* ---------- kontrol ---------- */
const TOMBOL={ ArrowLeft:'ki',KeyA:'ki',ArrowRight:'ka',KeyD:'ka',Space:'rem',ArrowDown:'rem',KeyS:'rem' };
addEventListener('keydown',e => { if (e.ctrlKey||e.metaKey||e.altKey) return; if (mode==='main') { const k=TOMBOL[e.code]; if (k) { tekan[k]=true; e.preventDefault(); return; } if (e.repeat) return; if (e.code==='KeyQ') setSein(-1); else if (e.code==='KeyE') setSein(1); else if (e.code==='KeyH') klakson(); else if (e.code==='KeyC') { kam^=1; P.kamBaru=1; } else if (e.code==='KeyP'||e.code==='Escape') jeda(true); } else if (mode==='jeda'&&(e.code==='KeyP'||e.code==='Escape')) jeda(false); if (e.code==='KeyM'&&!e.repeat) ubahBisu(); });
addEventListener('keyup',e => { const k=TOMBOL[e.code]; if (k) tekan[k]=false; if (e.code==='KeyH') lepasKlakson(); });
const lepas=()=>{ lepasKlakson(); tekan.ki=tekan.ka=tekan.rem=false; document.querySelectorAll('.tekan').forEach(b=>b.classList.remove('tekan')); }; addEventListener('blur',()=>{ lepas(); jeda(true); }); document.addEventListener('visibilitychange',()=>{ if (document.hidden) { lepas(); jeda(true); hentiLagu(); } else if (statusRadio()&&simpanan.lagu>=0) { putarLagu(simpanan.lagu,LAGU[simpanan.lagu].f,()=>laguBerikut()); if (mode==='jeda') volumeLagu(.26); } });
for (const [id,k] of [['b-ki','ki'],['b-ka','ka'],['b-rem','rem']]) { const b=$(id); b.addEventListener('pointerdown',e=>{ e.preventDefault(); b.setPointerCapture(e.pointerId); tekan[k]=true; b.classList.add('tekan'); }); for (const n of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(n,()=>{ tekan[k]=false; b.classList.remove('tekan'); }); } document.addEventListener('contextmenu',e=>{ if (e.target.closest('#kontrol')) e.preventDefault(); });
function lepasKlakson() { klaksonLepas(); $('b-klakson').classList.remove('tekan'); }
function klakson() { if (mode!=='main') return; klaksonMulai(); $('b-klakson').classList.add('tekan'); for (const o of jalan) if (o.s-P.s>0&&o.s-P.s<30&&o.jenis!=='orang') o.laju=Math.min(3.2,o.laju*1.5); for (const n of npc) if (n.arah>0&&n.s>P.s&&n.s-P.s<22&&n.jenis==='angkot'&&n.diam<-1.6) n.diam=-5; }
/* ---------- radio dan pilihan cuaca ---------- */
simpanan.lagu ??= 0; if (!(simpanan.lagu<LAGU.length)) simpanan.lagu=0; let kartuLagu=0;
function radio(i, umum=true) { simpanan.lagu=i; simpan(); document.querySelectorAll('.lagu').forEach(b=>b.textContent=i<0?'Lagu: mati':`Lagu: ${LAGU[i].j}`); if (i<0) { hentiLagu(); return; } putarLagu(i,LAGU[i].f,()=>laguBerikut()); if (umum) { const q=$('radio'); $('radio-j').textContent=LAGU[i].j; $('radio-o').textContent=LAGU[i].o; q.classList.add('tampil'); clearTimeout(kartuLagu); kartuLagu=setTimeout(()=>q.classList.remove('tampil'),5200); } }
function laguBerikut() { const n=LAGU.length, a=simpanan.lagu, u=[...Array(n-1)].map((_,k)=>(a+1+k)%n); radio(W?.hujan>.3?u.find(k=>LAGU[k].hujan)??u[0]:u[0]); }
function gantiCuaca() { const u=Object.keys(NAMA_C); simpanan.cuaca=u[(u.indexOf(simpanan.cuaca)+1)%u.length]; simpan(); W.paksa(simpanan.cuaca,true); tulisCuaca(); if (mode==='jeda') { W.pasang(); hujan.visible=W.hujan>.03; hujan.geometry.setDrawRange(0,(1700*W.hujan|0)*2); lukis(); } }
const tulisCuaca = () => document.querySelectorAll('.cuaca').forEach(b=>b.textContent=`Cuaca: ${NAMA_C[simpanan.cuaca]}`);
function ubahBisu() { setBisu(!bisu); simpanan.bisu=bisu; simpan(); document.querySelectorAll('.suara').forEach(b=>{ b.setAttribute('aria-pressed',!bisu); b.textContent=bisu?'Suara mati':'Suara nyala'; }); }
const pd=(id,f)=>$(id).addEventListener('pointerdown',e=>{ e.preventDefault(); f(); }); pd('sein-ki',()=>setSein(-1)); pd('sein-ka',()=>setSein(1)); { const b=$('b-klakson'); b.addEventListener('pointerdown',e=>{ e.preventDefault(); b.setPointerCapture(e.pointerId); klakson(); }); for (const n of ['pointerup','pointercancel','lostpointercapture']) b.addEventListener(n,lepasKlakson); }
$('b-jeda').onclick=()=>jeda(true); $('terus').onclick=()=>jeda(false); $('ulang').onclick=()=>{ P.s=99; mulai(); }; $('ke-peta').onclick=()=>tirai(()=>{ $('jeda').hidden=true; P.s=99; keMenu(); },$('ke-peta')); $('kamera').onclick=()=>{ kam^=1; P.kamBaru=1; jeda(false); }; document.querySelectorAll('.suara').forEach(b=>b.onclick=ubahBisu);
function tirai(f, dari) { const el=$('tirai'), b=dari?.getBoundingClientRect(); if (tirai.jalan) return; tirai.jalan=1; if (b) { el.style.setProperty('--x',b.x+b.width/2+'px'); el.style.setProperty('--y',b.y+b.height/2+'px'); } el.classList.add('tutup'); setTimeout(async()=>{ await f(); lukis(); setTimeout(()=>{ el.style.setProperty('--x','50%'); el.style.setProperty('--y','60%'); el.classList.remove('tutup'); tirai.jalan=0; },180); },tenang?60:560); }
function keMenu() { $('hasil').hidden=true; kam=0; P.kondisi=100; muatEtape(no); P.kondisi=100; M.kondisi(100); menu(); }
$('gas').onclick=()=>{ mulaiSuara(); if (simpanan.lagu>=0) radio(simpanan.lagu,false); tirai(()=>mulai(),$('gas')); };
// Peramban HP hanya mengizinkan lagu mulai dari ketukan: kalau sempat ditolak, coba lagi di ketukan berikutnya
for (const n of ['pointerup','keyup']) addEventListener(n,()=>{ if (mode==='main'&&simpanan.lagu>=0&&statusRadio()?.main===false&&!radioGagal) radio(simpanan.lagu,false); });
 $('grafis').onclick=()=>{ const u=Object.keys(NAMA_G); simpanan.grafis=u[(u.indexOf(simpanan.grafis)+1)%4]; simpan(); pakaiGrafis(); R.shadowMap.needsUpdate=true; lukis(); }; $('lanjut').onclick=()=>{ const akhir=no===ETAPE.length-1; if (akhir) { tirai(keMenu,$('lanjut')); return; } const k=P.kondisi; tirai(async()=>{ await siapkan(no+1); muatEtape(no+1); P.kondisi=k; mulai(true); },$('lanjut')); }; $('hs-ulang').onclick=()=>{ P.s=99; mulai(); }; $('hs-peta').onclick=()=>tirai(keMenu,$('hs-peta'));
$('daftar').onclick=e=>{ const b=e.target.closest('button'); if (b) pilih(+b.dataset.i,false); }; $('peta').onclick=e=>{ const b=e.target.closest('.pin'); if (b) pilih(+b.dataset.i); }; $('cat').onclick=e=>{ const b=e.target.closest('button'); if (b) { simpanan.cat=+b.dataset.i; simpan(); pasangMotor(); gambarMenu(); $('cat-'+simpanan.cat).focus(); } };

/* ---------- mulai ---------- */
async function boot(data) { pasangHiasan(); pakaiGrafis(); const el=$('muat-p'), bagi=[0,0], tulis=()=>{ if (el) el.textContent=Math.round((bagi[0]*.45+bagi[1]*.55)*100)+'%'; }; const awal=data?.no??jepit(ETAPE.findIndex((_,i)=>!cap(i)),0,12); let nt=0; await Promise.all([muatTekstur(R,!sentuh,()=>{ bagi[1]=Math.min(1,++nt/82); tulis(); }),muatRumput(sentuh),siapkan(awal,(a,b)=>{ bagi[0]=a/b; tulis(); })]); potretPohon(R); tulisCuaca(); document.querySelectorAll('.cuaca').forEach(b=>b.onclick=gantiCuaca); document.querySelectorAll('.lagu').forEach(b=>{ b.textContent=simpanan.lagu<0?'Lagu: mati':`Lagu: ${LAGU[simpanan.lagu].j}`; b.onclick=()=>{ mulaiSuara(); radio(simpanan.lagu+1<LAGU.length?simpanan.lagu+1:-1,mode!=='jeda'); }; }); try { await Promise.race([Promise.all([document.fonts.load('800 40px Overpass'),document.fonts.load('700 40px "Oleo Script"')]),new Promise(r=>setTimeout(r,1800))]); } catch {} P.kondisi=100; pasangMotor(); muatEtape(awal); P.kondisi=100; if (simpanan.bisu) ubahBisu(); menu(); $('muat').classList.add('beres'); $('etape-'+no).scrollIntoView({block:'nearest',inline:'center'});
  if (data?.main) { mulai(); P.s=data.s; P.kondisi=data.kondisi; M.kondisi(P.kondisi); P.kamBaru=1; jeda(true); } requestAnimationFrame(putar); }
const hot=window.claude?.hot; hot?.snapshot?.(()=>({ no, main:mode==='main'||mode==='jeda', s:P.s, kondisi:P.kondisi })); hot?.ready?hot.ready(boot):boot(hot?.data);
window.permainan={ siapkan,percik,dalamGenangan,armada,get M(){return M},tambahNpc,tambahJalan,P,tekan,langkah,muatEtape,mulai,get D(){return D},get npc(){return npc},get jalan(){return jalan},get mode(){return mode},get W(){return W},klaksonBunyi,statusRadio,R,S,K,U,lukis,aturGrafis,KAM1,get tingkat(){return tingkat},get rata(){return rata},setKam(v){kam=v;} };
