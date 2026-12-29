// Kendaraan, pengendara, orang, dan motor pemain. Modelnya dimuat dari aset/3d lewat muat.js.
import * as T from 'three';
import { MAT, noda, papan, Rakit } from './model.js';
import { U } from './efek.js';
import { model } from './muat.js';
import { ik2, arahkan, putarDunia, posisi } from './tulang.js';

const C = l => l.map(x=>new T.Color(x)), PUTIH=C([0xe9e7e0,0xe9e7e0,0x9aa0a3,0x15171a,0x15171a,0x6d1f1c,0x2b3a4a,0x7c7368]);
// p = panjang, l = lebar, v = laju wajar, r = jari-jari roda, m = pilihan model, c = pilihan cat
const V = {
  mobil : { p:4.5, l:1.8, v:11.5, r:.33, m:['mobil','mobil','suv'], c:PUTIH },
  angkot: { p:4.0, l:1.72, v:9.5, r:.29, m:['angkot'], c:C([0x1f5f9e,0x2c7a45,0xb8471b,0xc98a12,0x3b8f8a]) },
  bus   : { p:11, l:2.45, v:12, r:.45, m:['bus'], c:C([0x9c1f1a,0x1c4f8f,0x1e6b50,0xc07a16,0x4b2f6b]) },
  buskota:{ p:10.6, l:2.4, v:10, r:.43, m:['buskota'], c:C([0x1c5f9c,0xb04a1a,0x9c1f1a]) },
  truk  : { p:7.1, l:2.3, v:8.8, r:.38, m:['truk'], c:C([0xc98a12,0x2c7a45,0xa8321f,0x24639e]) },
  pikap : { p:4.5, l:1.85, v:10, r:.31, m:['pikap'], c:C([0xc98a12,0x24639e,0xa8321f,0x2f6f5a]) },
  becak : { p:2.6, l:1.3, v:3.6, r:.3, m:['becak'], c:C([0xffffff]) },
  motor : { p:1.95, l:.72, v:12.5, r:.27, m:['motorA','motorB','motorC'], c:C([0x8f1a16,0x15171a,0xe4e2da,0x1c4f8f,0x15171a,0x6f7478]) },
};
export const modelJenis = j => V[j]?.m || [];
const pilih = a => a[Math.random()*a.length|0];
export function kendaraan(j) { const d=V[j], g=new T.Group(), n=noda(d.l*.72,d.p*.56); n.renderOrder=1; g.add(n); return { g, rem:{visible:false}, ki:{visible:false}, ka:{visible:false}, jenis:j, p:d.p, l:d.l, v:d.v, r:d.r, model:pilih(d.m), cat:pilih(d.c), acak:Math.random(), putar:0 }; }

const sisip = (g, n) => { if (!g) return null; const q=new T.BufferGeometry(); for (const a in g.attributes) q.setAttribute(a,g.attributes[a]); q.setIndex(g.index); const A=(k,l)=>{ const b=new T.InstancedBufferAttribute(new Float32Array(n*l),l); b.setUsage(T.DynamicDrawUsage); q.setAttribute(k,b); }; A('iCat',3); A('iLampu',4); A('iLain',4); q.boundingSphere=g.boundingSphere; q.userData.tetap=true; return q; };
const matBayang = new T.MeshBasicMaterial({ colorWrite:false, depthWrite:false });
const tengahkan = m => { if (m.tengah) return; m.tengah=1; const c=(m.min[2]+m.max[2])/2; if (Math.abs(c)<.12) return; const P=m.dekat.attributes.position, R=m.dekat.attributes.aPoros; for (let i=0;i<P.count;i++) { P.setZ(i,P.getZ(i)-c); if (R&&R.getX(i)>.01) R.setY(i,R.getY(i)-c); } for (const k of ['dekat','jauh','kaca']) m[k]?.computeBoundingSphere(); };
/* Armada: semua kendaraan sejenis digambar sekaligus (instancing). Dekat = model rinci, jauh = model ringkas */
export class Armada { constructor(S) { this.S=S; this.k=new Map(); this.batas=34; }
  kelompok(n) { let k=this.k.get(n); if (k) return k; const m=model(n); if (!m) return null; tengahkan(m); const buat=(g,mt,by)=>{ if (!g) return null; const q=new T.InstancedMesh(sisip(g,14),mt,14); q.count=0; q.frustumCulled=false; q.castShadow=by; q.receiveShadow=!by; q.instanceMatrix.setUsage(T.DynamicDrawUsage); this.S.add(q); return q; }; k={ dekat:buat(m.dekat,MAT.armada,false), jauh:buat(m.jauh||m.dekat,MAT.armada,false), kaca:buat(m.kaca,MAT.kaca,false), bayang:buat(m.jauh||m.dekat,matBayang,true) }; if (k.kaca) k.kaca.renderOrder=3; this.k.set(n,k); return k; }
  gambar(npc, pos) { for (const k of this.k.values()) for (const q in k) if (k[q]) k[q].count=0; for (const n of npc) { const k=this.kelompok(n.model); if (!k) continue; n.g.updateMatrixWorld(); const j=n.g.position.distanceTo(pos), dekat=j<this.batas; for (const m of dekat?[k.dekat,k.kaca,j<60?k.bayang:null]:[k.jauh,j<60?k.bayang:null]) { if (!m||m.count>=14) continue; const i=m.count++, a=m.geometry.attributes; m.setMatrixAt(i,n.g.matrixWorld); a.iCat.setXYZ(i,n.cat.r,n.cat.g,n.cat.b); a.iLampu.setXYZW(i,n.rem.visible?1:0,n.ki.visible?1:0,n.ka.visible?1:0,0); a.iLain.setXYZW(i,-n.putar,n.rusak?.7:0,n.acak,0); } }
    for (const k of this.k.values()) for (const q in k) { const m=k[q]; if (!m) continue; m.visible=m.count>0; if (m.count) { m.instanceMatrix.needsUpdate=true; for (const s of ['iCat','iLampu','iLain']) m.geometry.attributes[s].needsUpdate=true; } } }
  buang() { for (const k of this.k.values()) for (const q in k) if (k[q]) { this.S.remove(k[q]); k[q].geometry.dispose(); k[q].dispose(); } this.k.clear(); } }
// iLain dibaca shader sebagai (sudut roda, lecet, acak, -)

/* Tubuh bertulang: geometri dipakai bersama, tulang sendiri-sendiri */
export class Tubuh { constructor(n, mat=MAT.kulit, balik=Math.PI) { const m=model(n); this.m=m; this.g=new T.Group(); const akar=new T.Group(); akar.rotation.y=balik; this.g.add(akar); this.akar=akar; this.b=m.tulang.map(t=>{ const b=new T.Bone(); b.name=t.n; b.position.fromArray(t.p); b.quaternion.fromArray(t.q); return b; }); m.tulang.forEach((t,i)=>(t.i<0?akar:this.b[t.i]).add(this.b[i])); this.n=Object.fromEntries(this.b.map(b=>[b.name,b])); this.g.updateMatrixWorld(true);
    const s=new T.Skeleton(this.b,m.tulang.map(t=>new T.Matrix4().fromArray(t.v))), q=new T.SkinnedMesh(m.dekat,mat); q.frustumCulled=false; q.castShadow=q.receiveShadow=true; akar.add(q); q.bind(s,new T.Matrix4()); q.userData.kulit=true; this.mesh=q; this.f=Math.random()*3; }
  pose(k, t) { const c=this.m.klip[k]; if (!c) return; const u=((t/c.d)%1+1)%1*c.f, i=u|0, j=(i+1)%c.f, w=c.f>1?u-i:0, n=this.b.length; for (let b=0;b<n;b++) { _a.fromArray(c.q,(i*n+b)*4).normalize(); _b.fromArray(c.q,(j*n+b)*4).normalize(); this.b[b].quaternion.slerpQuaternions(_a,_b,w); } this.n.pelvis?.position.set(...[0,1,2].map(q=>c.p[i*3+q]+(c.p[j*3+q]-c.p[i*3+q])*w)); }
  buang() { this.mesh.skeleton.dispose(); } }
const _a=new T.Quaternion(), _b=new T.Quaternion();
export const WARGA = ['warga1','warga2','warga3','warga4','warga5'];
let giliran=0;
/* Penyeberang: langkah kakinya mengikuti jarak tempuh, jadi tidak meluncur */
export function warga() { const o=new Tubuh(WARGA[giliran++%WARGA.length]), n=noda(.42,.5); o.g.add(n); let f=Math.random(), v=0; return { g:o.g, gerak(dt, laju, t, lompat) { v+=(laju-v)*Math.min(1,dt*6); f+=dt*Math.max(v,.0)/1.24; if (v>.15) o.pose('walk',f); else o.pose('idle',t+o.f*3); if (lompat>0) { const q=Math.sin(Math.min(1,lompat)*Math.PI); putar(o.n.spine_01,.35*q); for (const s of ['l','r']) { o.n['upperarm_'+s].rotateZ((s==='l'?1:-1)*.5*q); o.n['thigh_'+s].rotateX(-.25*q); } } }, buang:()=>o.buang() }; }
const putar=(b,x)=>b?.rotateX(x);

/* ---------- motor pemain ---------- */
const satu = (n, bagian='dekat') => { const m=model(n), g=m?.[bagian]; if (!g) return null; const q=new T.InstancedMesh(sisip(g,1),bagian==='kaca'?MAT.kaca:MAT.armada,1); q.setMatrixAt(0,new T.Matrix4()); q.castShadow=bagian!=='kaca'; q.receiveShadow=true; q.frustumCulled=false; if (bagian==='kaca') q.renderOrder=3; return q; };
const X = new T.Vector3(1,0,0);
export function motorPemain(cat) { const grup=new T.Group(), badan=new T.Group(), warna=new T.Color(cat).multiplyScalar(.8), semua=[]; grup.add(badan); const tambah=(n,induk,p)=>{ for (const b of ['dekat','kaca']) { const q=satu(n,b); if (!q) continue; if (p) q.position.set(-p[0],-p[1],-p[2]); const a=q.geometry.attributes.iCat; a.setXYZ(0,warna.r,warna.g,warna.b); induk.add(q); semua.push(q); } };
  tambah('p-badan',badan); const depan=new T.Group(), DP=[0,.62,-.49], dalam=new T.Group(); depan.position.set(...DP); depan.rotation.x=-.44; dalam.rotation.x=.44; const kemudi=new T.Group(); depan.add(kemudi); kemudi.add(dalam); badan.add(depan); tambah('p-setang',dalam,DP); // sumbu kemudi miring
  const rd=new T.Group(), rb=new T.Group(); rd.position.set(0,.24-DP[1],-.67-DP[2]); dalam.add(rd); rb.position.set(0,.26,.67); badan.add(rb); tambah('p-depan',rd,[0,.24,-.67]); tambah('p-belakang',rb,[0,.26,.67]);
  U.uCatP.value.copy(warna); const P=new Tubuh('pengendara'), orang=P.g; badan.add(orang); const n=P.n;
  // dasbor kecil yang menyala
  const dc=document.createElement('canvas'); dc.width=160; dc.height=80; const dx=dc.getContext('2d'), dt=new T.CanvasTexture(dc); dt.colorSpace=T.SRGBColorSpace; const dasbor=new T.Mesh(new T.PlaneGeometry(.13,.065),new T.MeshBasicMaterial({map:dt})); dasbor.position.set(0,1.135-DP[1],-.395-DP[2]); dasbor.rotation.x=-.85; dalam.add(dasbor);
  const plat=papan(['BL 17 SM'],.27,.106,{latar:'#e9e7de',tinta:'#111',bingkai:'#111',ukuran:.62}); plat.position.set(0,.601,.991); plat.rotation.x=-.38; badan.add(plat);
  // tas kulit di jok belakang dan bendera kecil
  const tas=new T.Group(); tas.position.set(0,.9,.62); badan.add(tas); { const m=model('tas'); if (m) { const q=satu('tas'); tas.add(q); semua.push(q); } }
  const tb=new Rakit(); tb.sil(0x8d9499,[-.17,1.28,.86],[.01,.8,.01],0,6); badan.add(tb.mesh()); const bg=new T.PlaneGeometry(.4,.26,10,2); bg.translate(.2,0,0); const bn=bg.toNonIndexed(), x0=bn.attributes.position.array.slice(); bn.setAttribute('color',new T.Float32BufferAttribute(Array.from({length:bn.attributes.position.count},(_,i)=>{ const a=Math.floor(i/3)*3; let y=0; for (let k=0;k<3;k++) y+=x0[(a+k)*3+1]; return y>0?[.5,.012,.012]:[.8,.78,.74]; }).flat(),3)); const bendera=new T.Mesh(bn,new T.MeshLambertMaterial({ vertexColors:true, side:T.DoubleSide })); bendera.position.set(-.17,1.55,.86); bendera.rotation.y=-Math.PI/2+.2; badan.add(bendera);
  grup.add(noda(.5,1.2,.012));
  const rem={visible:false}, ki=[{visible:false}], ka=[{visible:false}], titik={ setang:[.315,1.035,-.335], kaki:[.17,.31,-.2] }, v1=new T.Vector3(), v2=new T.Vector3(), q1=new T.Quaternion(), ax=new T.Vector3(); let rusak=0, putaran=0, tk=0, cn=0, tol=0, lh=0;
  // Pose pengendara dihitung tiap bingkai: tangan memegang setang, kaki di pijakan, kiri turun kalau berhenti
  function pose(dt, v, setir, miring, rem, t) { P.pose('sit',0); const L=1-Math.exp(-dt*6); tk+=((v<.7?1:0)-tk)*(1-Math.exp(-dt*(v<.7?4:7))); cn+=((rem&&v>1?-.05:Math.min(.16,.05+v*.006))-cn)*L; tol+=(setir*.28-tol)*L; lh+=(miring-lh)*L; const goyang=Math.sin(t*9.3)*.004*Math.min(1,v/6), napas=Math.sin(t*1.7)*.006;
    n.pelvis.position.set(-lh*.03,.865+goyang,-.27); orang.updateMatrixWorld(true); const putarL=(b,s,a)=>{ ax.copy(s).transformDirection(orang.matrixWorld); putarDunia(b,q1.setFromAxisAngle(ax,a)); }; const x=v2.set(-1,0,0).clone(), z=new T.Vector3(0,0,1), y=new T.Vector3(0,1,0);
    putarL(n.spine_01,x,cn*.6); putarL(n.spine_02,x,cn*.5+napas); putarL(n.spine_01,z,-lh*.35); putarL(n.neck_01,x,-cn*.9); putarL(n.head,z,lh*.55); putarL(n.head,y,-tol+Math.sin(t*.37)*.05+Math.sin(t*.83)*.03);
    for (const s of [1,-1]) { const S=s>0?'l':'r', k=-s; v1.set(titik.setang[0]*k,titik.setang[1]-DP[1]+.03,titik.setang[2]-DP[2]+.075); const tuju=dalam.localToWorld(v1.clone()), kt=new T.Vector3(k*.9,-1,.25).transformDirection(badan.matrixWorld); ik2(n['upperarm_'+S],n['lowerarm_'+S],n['hand_'+S],tuju,kt); { const h=n['hand_'+S]; arahkanTangan(h,new T.Vector3(-k*.12,-.28,-1).transformDirection(dalam.matrixWorld),s); }
      const turun=S==='l'?tk:0; v1.set((titik.kaki[0]+turun*.17)*k,(titik.kaki[1]+.09)*(1-turun)+turun*.1,titik.kaki[2]+.1+turun*.02); if (S==='l') v1.y-=turun*grup.position.y*0; const tj=badan.localToWorld(v1.clone()), kl=new T.Vector3(k*(.35+turun*.3),.6-turun*.3,-1).transformDirection(badan.matrixWorld); ik2(n['thigh_'+S],n['calf_'+S],n['foot_'+S],tj,kl); arahkan(n['foot_'+S],n['ball_'+S],new T.Vector3(k*.22,-.62-turun*.12,-1).transformDirection(badan.matrixWorld)); } }
  // tangan: arah jari diambil dari letak jari di pose asal
  const jari={}; for (const S of ['l','r']) { const h=n['hand_'+S], e=n['lowerarm_'+S]; jari[S]=posisi(h).sub(posisi(e)).normalize().transformDirection(new T.Matrix4().copy(h.matrixWorld).invert()); } const arahkanTangan=(h,arah,s)=>{ const j=jari[s>0?'l':'r'].clone().transformDirection(h.matrixWorld); putarDunia(h,q1.setFromUnitVectors(j,arah.normalize())); };
  grup.updateMatrixWorld(true);
  return { grup, badan, depan, orang, rem, ki, ka, Tubuh:P, buang() { P.buang(); semua.forEach(q=>q.geometry.dispose()); dt.dispose(); },
    layar(v,sein,kd) { dx.fillStyle='#07100f'; dx.fillRect(0,0,160,80); dx.fillStyle='#e9f4ee'; dx.font='800 52px Overpass,Arial'; dx.textAlign='center'; dx.textBaseline='middle'; dx.fillText(v,80,36); dx.font='700 14px Overpass,Arial'; dx.fillText('km/jam',80,69); dx.fillStyle='#ffa414'; dx.font='800 32px Arial'; if (kd&&sein<0) dx.fillText('\u25C0',18,40); if (kd&&sein>0) dx.fillText('\u25B6',142,40); dt.needsUpdate=true; },
    gerak(dt, v, setir, t, miring=0) { putaran-=v*dt/.255; rb.rotation.x=rd.rotation.x=putaran; kemudi.rotation.y=-setir*.24*(1-Math.min(.6,v/32)); for (const q of semua) { const a=q.geometry.attributes; a.iLampu.setXYZW(0,rem.visible?1:0,ki[0].visible?1:0,ka[0].visible?1:0,0); a.iLain.setXYZW(0,0,rusak,.6,0); a.iLampu.needsUpdate=a.iLain.needsUpdate=true; } grup.updateMatrixWorld(true); if (orang.visible) pose(Math.min(dt,.05),v,setir,miring,rem.visible,t); const p=bn.attributes.position; for (let i=0;i<p.count;i++) { const x=x0[i*3]; p.setZ(i,Math.sin(x*13-t*(5+v*.7))*.06*x*2.4); p.setY(i,x0[i*3+1]-x*(.4-Math.min(v,18)*.02)); } p.needsUpdate=true; bn.computeVertexNormals(); },
    kondisi(k) { rusak=k>85?0:(92-k)/92; tas.rotation.z=k<42?.3:0; tas.position.x=k<42?.06:0; tas.visible=k>18; } }; }
