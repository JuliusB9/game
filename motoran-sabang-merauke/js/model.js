// Pembuat model 3D: semua bentuk dirakit dari kode, tanpa file model luar.
import * as T from 'three';
import { bahan } from './efek.js';
import { tebak, B as BHN } from './tekstur.js';

const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _c = new T.Color(), _n = new T.Matrix3(), _v = new T.Vector3();
export const matriks = (p=[0,0,0], s=[1,1,1], r=[0,0,0], m=new T.Matrix4()) => m.compose(_p.set(...(p||[0,0,0])), _q.setFromEuler(_e.set(...(r||[0,0,0]))), _s.set(...(s||[1,1,1])));

const datar = g => { const h = g.index ? g.toNonIndexed() : g; h.computeVertexNormals(); return h; };
const polos = g => g.index ? g.toNonIndexed() : g;
const beri = (g, f) => { g.userData.goyang = f; return g; };
// Haluskan normal di titik yang berhimpit kalau sudut antar bidang kecil
export function haluskan(g, sudut=1.05) { g = g.index ? g.toNonIndexed() : g; const P=g.attributes.position, n=P.count/3, F=new Float32Array(P.count), peta=new Map(), a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(), N=new Float32Array(P.count*3), ck=Math.cos(sudut), kunci=i=>`${Math.round(P.getX(i)*2e3)},${Math.round(P.getY(i)*2e3)},${Math.round(P.getZ(i)*2e3)}`;
  for (let i=0;i<n;i++) { a.fromBufferAttribute(P,i*3); b.fromBufferAttribute(P,i*3+1).sub(a); c.fromBufferAttribute(P,i*3+2).sub(a); b.cross(c); F.set([b.x,b.y,b.z],i*3); for (let k=0;k<3;k++) { const q=kunci(i*3+k); (peta.get(q)||peta.set(q,[]).get(q)).push(i); } }
  for (let i=0;i<P.count;i++) { const f=(i/3|0)*3; a.set(F[f],F[f+1],F[f+2]); const la=a.length()||1; b.set(0,0,0); for (const j of peta.get(kunci(i))) { c.set(F[j*3],F[j*3+1],F[j*3+2]); if (c.dot(a)>=ck*la*c.length()) b.add(c); } b.normalize(); N.set([b.x,b.y,b.z],i*3); }
  g.setAttribute('normal',new T.BufferAttribute(N,3)); return g; }
const simpan = {};
const ambil = (k, f) => simpan[k] ??= f();
const daun = () => { // pelepah melengkung, terlipat di tengah, menjulur ke -z
  const p=[], L=t=>.5*Math.sin(Math.PI*Math.min(1,t*.86+.1)), Y=t=>.2*t-.52*t*t, n=4; for (let i=0;i<n;i++) { const t=i/n,u=(i+1)/n; for (const e of [-1,1]) { const A=[0,Y(t),-t],B=[0,Y(u),-u],C=[e*L(u),Y(u)-.16*L(u)*2,-u+.04],D=[e*L(t),Y(t)-.16*L(t)*2,-t+.04]; e>0?p.push(...A,...D,...C,...A,...C,...B):p.push(...A,...B,...C,...A,...C,...D); } }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); haluskan(g,.9); const N=g.attributes.normal; for (let i=0;i<N.count;i++) if (N.getY(i)<0) N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i)); return beri(g,v=>-v.z*1.1); };
export const PRIM = {
  box: () => ambil('box', () => polos(new T.BoxGeometry(1,1,1))),
  sil: (n=8, a=.5) => ambil('sil'+n+a, () => { const g=polos(new T.CylinderGeometry(a,.5,1,Math.max(n,n>4?9:n))); g.userData.batang=true; return g; }),
  ker: (n=6) => ambil('ker'+n, () => beri(n===4 ? datar(new T.ConeGeometry(.5,1,4)) : polos(new T.ConeGeometry(.5,1,n+2)), v=>v.y+.5)),
  bola: (d=1) => ambil('bola'+d, () => { const g=polos(d?new T.SphereGeometry(.5,11,8):new T.SphereGeometry(.5,8,6)); g.userData.rimbun=true; return beri(g,v=>.32+v.y*.3); }),
  bulat: () => ambil('bulat', () => polos(new T.SphereGeometry(.5,18,12))),
  visor: () => ambil('visor', () => polos(new T.SphereGeometry(.5,14,6,Math.PI*1.5-1.05,2.1,1.12,.72))),
  kubah: () => ambil('kubah', () => polos(new T.SphereGeometry(.5,14,8,0,Math.PI*2,0,Math.PI/2))),
  daun: () => ambil('daun', daun),
  torus: (t=.1) => ambil('torus'+t, () => polos(new T.TorusGeometry(.5,t,10,28))),
  ban: () => ambil('ban', () => polos(new T.TorusGeometry(.37,.13,7,16))),
  kapsul: () => ambil('kapsul', () => polos(new T.CapsuleGeometry(.5,1,5,12))),
  bidang: () => ambil('bidang', () => polos(new T.PlaneGeometry(1,1))),
};
// Kotak bersudut tumpul: 44 segitiga dengan normal halus, jadi tepinya memantulkan cahaya
function tumpul(x, y, z, r) { return ambil(`t${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)},${r.toFixed(3)}`, () => { const H=[x/2,y/2,z/2], P=[], N=[];
  const V=(c,ax)=>({ p:c.map((s,i)=>s*(H[i]-(i===ax?0:r))), n:c.map((s,i)=>i===ax?s:0) }), tri=(a,b,c)=>{ const u=b.p.map((q,i)=>q-a.p[i]),w=c.p.map((q,i)=>q-a.p[i]),k=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]], m=a.n.map((q,i)=>q+b.n[i]+c.n[i]); const T3=k[0]*m[0]+k[1]*m[1]+k[2]*m[2]<0?[a,c,b]:[a,b,c]; for (const q of T3) { P.push(...q.p); N.push(...q.n); } }, quad=(a,b,c,d)=>{ tri(a,b,c); tri(a,c,d); };
  for (let ax=0;ax<3;ax++) for (const s of [-1,1]) { const k=(a,b)=>{ const c=[0,0,0]; c[ax]=s; c[(ax+1)%3]=a; c[(ax+2)%3]=b; return V(c,ax); }; quad(k(-1,-1),k(1,-1),k(1,1),k(-1,1)); }
  for (let ax=0;ax<3;ax++) for (const a of [-1,1]) for (const b of [-1,1]) { const u=(ax+1)%3,w=(ax+2)%3,k=(e,f)=>{ const c=[0,0,0]; c[ax]=e; c[u]=a; c[w]=b; return V(c,f); }; quad(k(-1,u),k(1,u),k(1,w),k(-1,w)); }
  for (const a of [-1,1]) for (const b of [-1,1]) for (const d of [-1,1]) { const c=[a,b,d]; tri(V(c,0),V(c,1),V(c,2)); }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('normal',new T.Float32BufferAttribute(N,3)); return g; }); }
// Profil samping (titik [z,y]) ditarik selebar w. r = kebulatan sudut profil
export const profil = (pts, w, bevel=.05, r=.12, seg=3) => {
  let q=pts.map(([z,y])=>[-z,y]); if (r>0) { const o=[], n=q.length; q.forEach((p,i)=>{ const a=q[(i+n-1)%n],b=q[(i+1)%n],da=Math.hypot(a[0]-p[0],a[1]-p[1]),db=Math.hypot(b[0]-p[0],b[1]-p[1]),k=Math.min(r,da*.46,db*.46),A=[p[0]+(a[0]-p[0])/da*k,p[1]+(a[1]-p[1])/da*k],B=[p[0]+(b[0]-p[0])/db*k,p[1]+(b[1]-p[1])/db*k]; for (let j=0;j<=seg;j++) { const t=j/seg,u=1-t; o.push([u*u*A[0]+2*u*t*p[0]+t*t*B[0],u*u*A[1]+2*u*t*p[1]+t*t*B[1]]); } }); q=o; }
  const sh=new T.Shape(); q.forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y)); bevel=Math.min(bevel,w*.48);
  const g=new T.ExtrudeGeometry(sh,{ depth:w-bevel*2, bevelEnabled:bevel>0, bevelSize:bevel, bevelOffset:-bevel, bevelThickness:bevel, bevelSegments:bevel>.04?3:1, curveSegments:6 }); g.translate(0,0,-(w-bevel*2)/2); g.rotateY(Math.PI/2); return haluskan(g,1.0); };
export const pipa = (pts, r, n=10) => polos(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, 8));

export class Rakit { // penampung segitiga: warna biasa + bagian menyala
  constructor() { this.a = { p:[], n:[], c:[], w:[], u:[] }; this.g = { p:[], n:[], c:[], w:[], u:[] }; this.ayun = 0; this.tek = null; }
  bhn(k) { this.tek = k===undefined?null:BHN[k]; return this; } // paksa bahan tertentu
  // UV kotak per segitiga, dalam meter: u mendatar, v menaiki bidang
  uv(o, k) { const p=o.p, i=p.length-9, ax=p[i+3]-p[i],ay=p[i+4]-p[i+1],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],by=p[i+7]-p[i+1],bz=p[i+8]-p[i+2]; let x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx; const l=Math.hypot(x,y,z)||1; x/=l; y/=l; z/=l; let tx=1,tz=0; const h=Math.hypot(x,z); if (h>.12) { tx=z/h; tz=-x/h; } const vx=y*tz, vy=z*tx-x*tz, vz=-y*tx; for (let j=i;j<i+9;j+=3) o.u.push(p[j]*tx+p[j+2]*tz, p[j]*vx+p[j+1]*vy+p[j+2]*vz, k+1); }
  angin(v) { this.ayun = v; return this; }
  tambah(geo, warna, p, s, r, nyala) { return this.pakai(geo, warna, matriks(p,s,r,_m), nyala); }
  pakai(geo, warna, m, nyala) {
    const o = nyala ? this.g : this.a, P = geo.attributes.position, N = geo.attributes.normal; _c.set(warna); _n.getNormalMatrix(m); const kb=nyala?-1:this.tek??(this.ayun>0?BHN.daun:tebak(warna,geo.userData.batang)); const gy=geo.userData.goyang, rb=geo.userData.rimbun&&this.ayun>0&&!nyala;
    for (let i=0;i<P.count;i++) {
      _v.fromBufferAttribute(P,i); o.w.push(this.ayun?this.ayun*(gy?Math.max(0,gy(_v)):1):0); _v.applyMatrix4(m); o.p.push(_v.x,_v.y,_v.z);
      _v.fromBufferAttribute(N,i).applyMatrix3(_n).normalize(); o.n.push(_v.x,_v.y,_v.z); if (rb) { const k=.72+.34*(_v.y*.5+.5); o.c.push(_c.r*k*(1+_v.y*.06),_c.g*k,_c.b*k*(1-_v.y*.08)); } else o.c.push(_c.r,_c.g,_c.b); if (i%3===2) this.uv(o,kb);
    } return this; }
  box(w,p,s,r,g) { const a=Math.min(...s), b=Math.max(...s); if (a>=.1&&b>=.3&&!this.kasar) return this.tambah(tumpul(...s,Math.min(a*.38,.05+b*.018,.5)),w,p,null,r,g); return this.tambah(PRIM.box(),w,p,s,r,g); }
  sil(w,p,s,r,n,a,g) { return this.tambah(PRIM.sil(n,a),w,p,s,r,g); }
  ker(w,p,s,r,n) { return this.tambah(PRIM.ker(n),w,p,s,r); }
  bola(w,p,s,r,d) { return this.tambah(PRIM.bola(d),w,p,s,r); }
  bulat(w,p,s,r,g) { return this.tambah(PRIM.bulat(),w,p,s,r,g); }
  tri(w, a, b, c, nyala) { // segitiga lepas
    const o = nyala ? this.g : this.a; _c.set(w); const n = new T.Vector3().subVectors(new T.Vector3(...b),new T.Vector3(...a)).cross(new T.Vector3().subVectors(new T.Vector3(...c),new T.Vector3(...a))).normalize();
    for (const q of [a,b,c]) { o.p.push(...q); o.n.push(n.x,n.y,n.z); o.c.push(_c.r,_c.g,_c.b); o.w.push(0); } this.uv(o,nyala?-1:this.tek??tebak(typeof w==='number'?w:null)); return this; }
  lekuk(f) { for (const o of [this.a,this.g]) for (let i=0;i<o.p.length;i+=3) { const q=f(o.p[i],o.p[i+1],o.p[i+2]); o.p[i]=q[0]; o.p[i+1]=q[1]; o.p[i+2]=q[2]; } return this; }
  quad(w,a,b,c,d,g) { return this.tri(w,a,b,c,g).tri(w,a,c,d,g); }
  tempel(lain, m, tint, dasar=false) { const sk=Math.hypot(m.elements[4],m.elements[5],m.elements[6]); // tempel rakitan lain
    _n.getNormalMatrix(m); const t = tint ? _c.set(tint).clone() : null;
    for (const k of ['a','g']) { const s = lain[k], o = this[k];
      for (let i=0;i<s.p.length;i+=3) {
        const sy=s.p[i+1], ao=dasar&&k==='a'?.66+.34*Math.min(1,Math.max(0,sy)/1.5):1; o.w.push(s.w[i/3]*sk); o.u.push(s.u[i]*sk,s.u[i+1]*sk,s.u[i+2]); _v.set(s.p[i],s.p[i+1],s.p[i+2]).applyMatrix4(m); o.p.push(_v.x,_v.y,_v.z);
        _v.set(s.n[i],s.n[i+1],s.n[i+2]).applyMatrix3(_n).normalize(); o.n.push(_v.x,_v.y,_v.z);
        if (t) o.c.push(s.c[i]*t.r,s.c[i+1]*t.g,s.c[i+2]*t.b); else o.c.push(s.c[i]*ao,s.c[i+1]*ao,s.c[i+2]*ao);
      } } return this; }
  geo(k='a') { const o = this[k]; if (!o.p.length) return null; const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(o.p,3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n,3)); g.setAttribute('color', new T.Float32BufferAttribute(o.c,3)); if (k==='a') { g.setAttribute('angin', new T.Float32BufferAttribute(o.w,1)); g.setAttribute('uvb', new T.Float32BufferAttribute(o.u,3)); } return g; }
  mesh(bayang=true, mat=MAT.biasa) { const grup = new T.Group(), a = this.geo('a'), g = this.geo('g');
    if (a) { const m = new T.Mesh(a,mat); m.castShadow = bayang; m.receiveShadow = true; grup.add(m); }
    if (g) grup.add(new T.Mesh(g,MAT.nyala)); return grup; }
}
export const MAT = {
  biasa: bahan(new T.MeshStandardMaterial({ vertexColors:true, side:T.DoubleSide, roughness:.85, metalness:0, envMapIntensity:.8 }),'biasa'),
  rumput: bahan(new T.MeshLambertMaterial({ side:T.DoubleSide, alphaToCoverage:true }),'rumput'),
  tanah: bahan(new T.MeshStandardMaterial({ vertexColors:true, side:T.DoubleSide, roughness:.95, metalness:0, envMapIntensity:.6 }),'tanah'),
  jalan: bahan(new T.MeshStandardMaterial({ vertexColors:true, side:T.DoubleSide, roughness:.95, metalness:0, envMapIntensity:.22 }),'jalan'),
  nyala: bahan(new T.MeshBasicMaterial({ vertexColors:true, side:T.DoubleSide }),'nyala'),
  bendera: new T.MeshBasicMaterial({ vertexColors:true, side:T.DoubleSide }),
  kaca: bahan(new T.MeshPhysicalMaterial({ vertexColors:true, transparent:true, depthWrite:false, roughness:.05, side:T.DoubleSide, envMapIntensity:1.3, blending:T.CustomBlending, blendSrc:T.SrcAlphaFactor, blendDst:T.OneMinusSrcAlphaFactor, blendSrcAlpha:T.ZeroFactor, blendDstAlpha:T.OneFactor }),'kaca'),
  armada: bahan(new T.MeshPhysicalMaterial({ vertexColors:true, clearcoat:1, clearcoatRoughness:.06, envMapIntensity:1.05, side:T.DoubleSide }),'armada'),
  kulit: bahan(new T.MeshStandardMaterial({ vertexColors:true, envMapIntensity:.9, side:T.DoubleSide }),'kulit'),
  gunung: bahan(new T.MeshLambertMaterial({ vertexColors:true, fog:true }),'gunung'),
};
// Bayangan sentuh yang lembut: kipas gelap dengan alfa memudar ke tepi
export const matNoda = new T.MeshBasicMaterial({ vertexColors:true, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 });
const kipas = (() => { const p=[],c=[],n=16; for (let i=0;i<n;i++) { const a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2, A=[Math.sin(a),Math.cos(a)],B=[Math.sin(b),Math.cos(b)], q=(v,k,al)=>{ p.push(v[0]*k,0,v[1]*k); c.push(.02,.02,.05,al); }; q([0,0],0,.62); q(A,.55,.5); q(B,.55,.5); q(A,.55,.5); q(A,1,0); q(B,1,0); q(A,.55,.5); q(B,1,0); q(B,.55,.5); } const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(p,3)); g.setAttribute('color',new T.Float32BufferAttribute(c,4)); g.userData.tetap=true; return g; })();
export function noda(lebar, panjang, y=.03) { const m=new T.Mesh(kipas,matNoda); m.scale.set(lebar,1,panjang); m.position.y=y; m.renderOrder=1; m.userData.noda=true; matNoda.side=T.DoubleSide; return m; }

/* ---------- papan tulisan ---------- */
export function papan(baris, w, h, { latar='#0b6b3a', tinta='#fff', bingkai=tinta, ukuran=.5 }={}) {
  const c = document.createElement('canvas'), k = w<1?800:128; c.width = w*k; c.height = h*k; const x = c.getContext('2d');
  x.fillStyle = latar; x.fillRect(0,0,c.width,c.height); if (bingkai) { x.strokeStyle = bingkai; const g=Math.min(c.height,c.width)*.045; x.lineWidth = g; x.strokeRect(g*1.4,g*1.4,c.width-g*2.8,c.height-g*2.8); }
  x.fillStyle = tinta; x.textAlign = 'center'; x.textBaseline = 'middle';
  baris.forEach((t,i) => { let f = Math.min(c.height/baris.length*ukuran*1.45, c.height*.62); x.font = `800 ${f}px Overpass, "Arial Narrow", Arial, sans-serif`; const l = x.measureText(t).width; if (l > c.width*.86) x.font = `800 ${f*c.width*.86/l}px Overpass, "Arial Narrow", Arial, sans-serif`; x.fillText(t, c.width/2, c.height*(i+.54)/baris.length); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return new T.Mesh(new T.PlaneGeometry(w,h), new T.MeshLambertMaterial({ map:t, emissive:0xffffff, emissiveMap:t, emissiveIntensity:.28 }));
}

/* ---------- tanaman dan benda pinggir jalan ---------- */
const acak = s => () => (s = (s*16807)%2147483647)/2147483647;
const buat = f => { const r = new Rakit(); f(r); return r; };
export const BENDA = {};
const B = BENDA;
const DAUNAN = .5;
B.pohon = buat(r => { r.sil(0x7a5638,[0,1.3,0],[.42,2.6,.42],0,7,.34); r.angin(DAUNAN); r.bola(0x4f9a3f,[0,3.7,0],[3.3,2.8,3.3]); r.bola(0x6bb14e,[.95,4.6,.4],[2.2,1.9,2.2]); r.bola(0x458c3a,[-1,3.5,-.5],[2.3,2,2.2]); r.bola(0x5ba447,[-.3,4.9,-.5],[1.8,1.5,1.8]); });
B.trembesi = buat(r => { r.sil(0x6e5039,[0,1.8,0],[.8,3.6,.8],0,8,.3); r.sil(0x6e5039,[.9,3.7,0],[.3,2.4,.3],[0,0,-.95],6); r.sil(0x6e5039,[-.9,3.7,.3],[.3,2.4,.3],[0,.4,.95],6); r.angin(DAUNAN);
  r.bola(0x569a42,[0,5.2,0],[7.2,2.3,6.8]); r.bola(0x74b553,[1.3,6,.6],[4.8,1.8,4.4]); r.bola(0x62a549,[-2.2,5.6,-.8],[3.8,1.8,3.8]); });
B.kelapa = buat(r => { let x=0,y=0; for (let i=0;i<7;i++) { const a=.05+i*.04; r.sil(i%2?0xa58a63:0x967a55,[x,y+.56,0],[.34-.022*i,1.24,.34-.022*i],[0,0,-a],7,.44); x+=Math.sin(a)*1.12; y+=Math.cos(a)*1.12; }
  r.angin(1); for (let i=0;i<11;i++) r.tambah(PRIM.daun(),[0x5aa844,0x48963a,0x6fb84c][i%3],[x,y,0],[1.05,2+i%3*.55,3.3],[.55-i%3*.38,i*2.4,0]); r.angin(0);
  for (let i=0;i<4;i++) r.bulat(0x8a9c3c,[x+Math.sin(i*1.6)*.26,y-.22,Math.cos(i*1.6)*.26],[.34,.38,.34]); });
B.lontar = buat(r => { r.sil(0x67564a,[0,3,0],[.52,6,.52],0,8,.38); r.angin(.8); for (let i=0;i<16;i++) r.tambah(PRIM.daun(),i%2?0x7d9f45:0x688a3d,[0,6,0],[1.7,.9,1.9],[1.1-(i%4)*.55,i*.9,0]); });
B.sawit = buat(r => { r.sil(0x6a5239,[0,1.3,0],[1,2.6,1],0,8,.4); r.angin(.8); for (let i=0;i<14;i++) r.tambah(PRIM.daun(),i%2?0x4b913a:0x3b7d32,[0,2.6,0],[1.05,2.3,3.4],[.95-(i%3)*.5,i*.93,0]); r.angin(0); for (let i=0;i<3;i++) r.bulat(0xc9572a,[Math.sin(i*2.1)*.48,2.4,Math.cos(i*2.1)*.48],[.52,.58,.52]); });
B.pisang = buat(r => { r.sil(0xa8b45e,[0,.9,0],[.36,1.8,.36],0,7,.36); r.angin(.9); for (let i=0;i<8;i++) r.tambah(PRIM.daun(),i%2?0x8ccc52:0x74b646,[0,1.7,0],[.95,1.7,2.1],[1.05-(i%3)*.5,i*.9,0]); });
B.hutan = buat(r => { r.sil(0x7c6a54,[0,4,0],[.8,8,.8],0,8,.28); r.angin(DAUNAN); r.bola(0x35763a,[0,8.4,0],[5.8,4.4,5.8]); r.bola(0x4a8d43,[1.4,9.9,.7],[4.2,3.2,4]); r.bola(0x2d6932,[-1.7,7.4,-.9],[4,3,4]); r.bola(0x3d7f3c,[.4,4.2,1.4],[2.1,1.4,2.1]); });
B.semak = buat(r => { r.angin(.3); r.bola(0x5a9c46,[0,.42,0],[1.6,1.1,1.5]); r.bola(0x74b254,[.7,.38,.3],[1.1,.85,1.1]); r.bola(0x68a64d,[-.5,.35,.4],[.9,.7,.9],0,0); });
B.rumput = [0x93c45a,0xb2cf66,0x7db650,0xe3c46c].map((w,k) => buat(r => { r.angin(.5); for (let i=0;i<5;i++) { const a=i*1.3+k,d=.1+i*.05,x=Math.sin(a)*d,z=Math.cos(a)*d,h=.34+(i%3)*.13; const n0=r.a.p.length/3; r.tri(w,[x-.035,0,z],[x+.035,0,z+.02],[x+Math.sin(a)*.22,h,z+Math.cos(a)*.22]); r.a.w[n0+2]=.4; for (let q=n0*3;q<r.a.n.length;q+=3) { r.a.n[q]=0; r.a.n[q+1]=1; r.a.n[q+2]=0; } } }));
B.bunga = buat(r => { r.angin(.35); r.bola(0x5f9f48,[0,.4,0],[1.3,1,1.3]); const q=acak(5); for (let i=0;i<12;i++) { const a=q()*6.28,h=.35+q()*.5; r.bulat([0xf0567a,0xff8fae,0xf6d04d][i%3],[Math.sin(a)*(.62-h*.2),h,Math.cos(a)*(.62-h*.2)],[.17,.15,.17]); } });
B.kering = buat(r => { r.angin(.3); r.bola(0xc7a751,[0,.25,0],[1.5,.8,1.4]); r.bola(0xb0913f,[.6,.2,.4],[.9,.6,.9],[1,1,0]); });
B.akasia = buat(r => { r.sil(0x7a5b3e,[0,1.5,0],[.34,3.1,.34],[0,0,.08],7,.3); r.angin(DAUNAN); r.bola(0x7f9440,[-.2,3.5,0],[4.6,1.1,4.2]); r.bola(0x93a64c,[.6,4,.4],[3,.9,2.8],[0,1,0]); });
B.teh = buat(r => { r.bhn('daun'); for (let i=-3;i<=3;i++) r.bola(i%2?0x3f5a22:0x37501f,[0,.3,i*1.5],[1.5,1,1.75],[0,i,0],1); });
B.teh2 = buat(r => { r.bhn('daun'); for (let i=-3;i<=3;i++) r.bola(i%2?0x3f5a22:0x37501f,[0,.3,i*1.5],[1.5,1.1,1.9],[0,i,0],0); });
B.batu = buat(r => { r.bola(0x8f8b82,[0,.35,0],[1.6,1.1,1.3],[1,2,0],0); r.bola(0xa39e93,[.8,.2,.4],[.8,.6,.8],[0,1,2],0); });
B.padi = buat(r => { r.angin(.55); const q = acak(7); for (let i=0;i<26;i++) { const x=(q()-.5)*7,z=(q()-.5)*7; r.ker(i%2?0xa9c94a:0x8fba3f,[x,.3,z],[.5,.75,.5],[0,q()*3,0],4); } });
B.gubuk = buat(r => { for (const x of [-.9,.9]) for (const z of [-.8,.8]) r.box(0x7b5b3b,[x,1,z],[.12,2,.12]); r.box(0x9b7547,[0,.8,0],[2,.12,1.8]); r.tambah(PRIM.ker(4),0xb08a4a,[0,2.4,0],[3.9,1.1,3.6],[0,.785,0]); });
B.tiang = buat(r => { r.sil(0x8b8880,[0,3.6,0],[.22,7.2,.22],0,6,.36); r.box(0x5e5a55,[0,6.8,0],[1.5,.12,.12]); for (const x of [-.6,0,.6]) r.sil(0xe9e5da,[x,6.95,0],[.1,.2,.1],0,5); });
B.lampujalan = buat(r => { r.sil(0x59636b,[0,3.2,0],[.16,6.4,.16],0,6); r.box(0x59636b,[1,6.35,0],[2,.1,.1]); r.box(0xffe9b0,[1.8,6.26,0],[.7,.09,.22],0,true); });
B.penjor = buat(r => { const T0=[]; let x=0,y=0,a=.02; for (let i=0;i<=26;i++) { T0.push([x,y,0,a]); a+=.004+i*i*.00055; x+=Math.sin(a)*.4; y+=Math.cos(a)*.4; } // bambu melengkung dililit janur
  for (let i=0;i<26;i++) { const p=T0[i], q=T0[i+1], d=.055*(1-i/30); r.sil(i%3?0xc9b26a:0xb99e55,[(p[0]+q[0])/2,(p[1]+q[1])/2,0],[d*2,.43,d*2],[0,0,-Math.atan2(q[0]-p[0],q[1]-p[1])],7); if (i>3) for (let k=0;k<3;k++) r.tambah(PRIM.daun(),k%2?0xe6d68c:0xc7c96f,[p[0]+Math.sin(i*2.4+k*2.1)*.09,p[1]-.12,Math.cos(i*2.4+k*2.1)*.09],[.1,1,.34+.1*(k%2)],[1.25,i*2.4+k*2.1,0]); }
  const u=T0[26]; r.sil(0xd9c98a,[u[0],u[1]-.55,0],[.03,1.1,.03],0,4); for (let l=0;l<3;l++) for (let k=0;k<7;k++) r.tambah(PRIM.daun(),k%2?0xf0e3a2:0xd2c878,[u[0],u[1]-.8-l*.42,0],[.12,1,.5-l*.1],[.75+l*.25,k*.9+l*.4,0]); });
B.bendera = buat(r => { r.sil(0xdedbd2,[0,1.9,0],[.07,3.8,.07],0,5); r.box(0xd2231d,[.62,3.5,0],[1.15,.36,.03]); r.box(0xfdfbf5,[.62,3.14,0],[1.15,.36,.03]); });
B.pagar = buat(r => { for (let i=-3;i<=3;i++) r.box(0xf1ead8,[0,.4,i*.6],[.07,.8,.2]); r.box(0xe2d9c2,[0,.6,0],[.05,.09,4.1]); });
B.perahu = buat(r => { r.tambah(profil([[-2.6,.9],[-2.1,.2],[2.1,.2],[2.7,1],[2.2,.65],[-2,.6]],.8),0x2f7fb8); r.box(0xf4efe0,[0,.62,0],[.84,.1,3.6]); for (const x of [-1.5,1.5]) r.sil(0xf0d9a0,[x,.2,0],[.14,4,.14],[Math.PI/2,0,0],6); for (const z of [-1,1]) r.box(0xe8d7a5,[0,.75,z],[3,.08,.08]); r.sil(0xcaa468,[0,2,.2],[.08,2.8,.08],0,5); r.tri(0xf25c33,[0,3.3,.2],[0,1.1,.2],[0,1.3,2.1]); r.tri(0xffffff,[.01,3.3,.2],[.01,2.4,.2],[.01,2.5,1]); });
B.musamus = buat(r => { const q=acak(11); for (let i=0;i<9;i++) { const a=i*.7,d=i?.25+q()*.55:0,h=i?1.6+q()*2.4:4.8; r.ker(i%2?0xa8623a:0x96542f,[Math.sin(a)*d,h/2,Math.cos(a)*d],[1.1-d*.4,h,1.1-d*.4],[0,a,0],6); } });

// Atap pelana melengkung: lengkung>0 ujungnya naik (gadang, tongkonan)
function atap(r, warna, w, l, y, t, lengkung=0, lebih=0, tepi) {
  const n = lengkung?9:1, P = []; for (let i=0;i<=n;i++) { const u=i/n*2-1; P.push([u*(l/2+lebih*Math.abs(u)**2), y+t+lengkung*u*u, y+lengkung*u*u*.45]); }
  for (let i=0;i<n;i++) { const [z0,a0,b0]=P[i],[z1,a1,b1]=P[i+1]; r.quad(warna,[0,a0,z0],[0,a1,z1],[w/2,b1,z1*.96],[w/2,b0,z0*.96]); r.quad(warna,[0,a1,z1],[0,a0,z0],[-w/2,b0,z0*.96],[-w/2,b1,z1*.96]); }
  if (!lengkung) { r.sil(warna,[0,y+t,0],[.3,l+.1,.3],[Math.PI/2,0,0],8); for (const e of [-1,1]) r.sil(warna,[e*w/2,y+.02,0],[.2,l*.96,.2],[Math.PI/2,0,0],7); }
  else for (const e of [0,-1,1]) for (let i=0;i<n;i++) { const [z0,a0,b0]=P[i],[z1,a1,b1]=P[i+1],h0=e?b0:a0,h1=e?b1:a1,m=e?.96:1; r.sil(warna,[e*w/2,(h0+h1)/2,(z0+z1)/2*m],[e?.2:.34,Math.hypot(z1-z0,h1-h0)*1.06,e?.2:.34],[Math.PI/2-Math.atan2(h1-h0,(z1-z0)*m),0,0],7); }
  if (tepi) for (const i of [0,n]) { const [z,a,b]=P[i]; r.tri(tepi,[0,a,z*.93],[w/2,b,z*.9],[-w/2,b,z*.9]); } }
const piramida = (r,w,p,sx,h,sz) => { const g = ambil('pir', () => { const q = new T.ConeGeometry(Math.SQRT1_2,1,4); q.rotateY(Math.PI/4); return datar(q); }); r.tambah(g,w,[p[0],p[1]+h/2,p[2]],[sx,h,sz]); };
const jendela = (r, x, y, z, s=1) => { r.box(0x6d4a30,[x,y,z],[.1,1.1,1.1*s]); r.box(0x8fc3cf,[x+Math.sign(x)*.03,y,z],[.08,.85,.85*s]); };

// Semua rumah menghadap +x (ke jalan kalau di sisi kiri)
export const RUMAH = {
  kampung: [0xf2e3c6,0xb9dcd6,0xf5c9a8,0xd9e3b4].map((w,i) => buat(r => { r.box(0xb8ab96,[0,.15,0],[6.6,.3,7.4]); r.box(w,[-.4,1.7,0],[5,2.9,6.8]); atap(r,i%2?0xb4532f:0x9c4427,7.2,7.8,3,1.9,0,0,w); r.box(0x7a4d2e,[2.13,1.35,0],[.1,2.1,1]); jendela(r,2.12,1.8,-2.1); jendela(r,2.12,1.8,2.1); for (const z of [-3.1,3.1]) r.box(0xf7f1e2,[2.9,1.6,z],[.2,2.8,.2]); })),
  panggung: [0xa8713f,0x4f8f8b,0xc99a55].map(w => buat(r => { for (const x of [-2,2]) for (const z of [-2.8,0,2.8]) r.box(0x5e4630,[x,.7,z],[.22,1.4,.22]); r.box(w,[0,2.6,0],[4.8,2.4,6.6]); atap(r,0x7b5a42,6.6,7.8,3.7,2.1,0,0,w); r.box(0xf0e2c0,[2.43,2.4,0],[.08,1.9,.95]); jendela(r,2.42,2.8,-2); jendela(r,2.42,2.8,2); for (let i=0;i<5;i++) r.box(0x7b5a3a,[4-i*.3,.15+i*.28,0],[.35,.1,1.2]); })),
  joglo: [0xe9d7b3,0xd7e0cf].map(w => buat(r => { r.box(0xb9a98c,[0,.2,0],[8,.4,8]); r.box(w,[-.8,1.6,0],[5,2.6,6.6]); piramida(r,0xa84f2c,[0,2.8,0],9,1.6,9); piramida(r,0x8e3f22,[0,3.6,0],4.4,3,5); for (const z of [-3,-1,1,3]) r.box(0x6b4426,[3.3,1.5,z],[.2,2.6,.2]); r.box(0x6b4426,[1.73,1.4,0],[.08,2,1.6]); })),
  bali: [0xc96a3c].map(w => buat(r => { r.box(0x9b9287,[0,.35,0],[6,.7,6]); r.box(w,[-.5,1.9,0],[4,2.5,4.6]); for (const z of [-2.4,2.4]) r.box(0xd9c79a,[2.2,1.8,z],[.22,2.4,.22]); piramida(r,0xb5552d,[0,3,0],7.4,2.5,7.4); r.box(0xf0d27a,[0,5.5,0],[.3,.5,.3]); r.box(0x59371f,[1.53,1.7,0],[.08,1.9,1.1]); r.box(0xb5673f,[4.6,.7,0],[.4,1.4,7]); r.box(0x8f8a80,[4.6,1.5,0],[.6,.2,7.2]); })),
  gadang: [0x9c5a30].map(w => buat(r => { for (const x of [-2,2]) for (const z of [-4,-1.4,1.4,4]) r.box(0x5e4630,[x,.7,z],[.25,1.4,.25]); r.box(w,[0,2.7,0],[4.8,2.6,9.6]); for (let i=-4;i<=4;i+=2) { r.box(0xd9a13a,[2.43,2.8,i],[.06,1.5,.85]); r.box(0x3d2416,[2.46,2.8,i],[.06,1.15,.55]); } atap(r,0x3b332f,6.2,11,3.9,2.1,3.1,1.2,0xc8762f); r.box(0xc33a22,[2.43,1.65,0],[.06,.35,9.6]); })),
  tongkonan: [0x8e3b22].map(w => buat(r => { for (const x of [-1.4,1.4]) for (const z of [-3,-1,1,3]) r.box(0x4d3626,[x,1.1,z],[.28,2.2,.28]); r.box(w,[0,3.2,0],[3.5,2.2,7]); for (let i=-3;i<=3;i+=1.5) r.box(0xe5b23c,[1.77,3.2,i],[.05,1.6,.7]); atap(r,0x57402e,5.4,9.5,4.4,2,4,3,0x9c4226); r.sil(0x4d3626,[0,3.6,5.2],[.24,7.2,.24],0,6); r.sil(0x4d3626,[0,3.6,-5.2],[.24,7.2,.24],0,6); })),
};
const lapak = buat(r => { r.box(0x9a6b3f,[0,.55,0],[1.1,1.1,3.6]); r.box(0xf6efdc,[0,1.13,0],[1.3,.08,3.8]); r.box(0x7e5532,[-1.6,1.4,0],[.12,2.8,3.8]); for (const z of [-1.8,1.8]) r.box(0x7e5532,[.6,1.3,z],[.12,2.6,.12]);
  for (let i=0;i<6;i++) r.quad(i%2?0xfdf7e6:0xe2562f,[1.3,2.3,-2.1+i*.7],[1.3,2.3,-1.4+i*.7],[-1.8,3,-1.4+i*.7],[-1.8,3,-2.1+i*.7]);
  [0xf2b233,0xd8422c,0x4a9e58,0xf2b233,0x2b86c5].forEach((w,i) => r.sil(w,[0,1.32,-1.4+i*.7],[.2,.34,.2],0,6)); r.box(0x2d7dc1,[1.6,.25,-1],[.4,.5,.4]); r.box(0xd8422c,[1.6,.25,.6],[.4,.5,.4]); });
B.warung = lapak;
export const RUKO = [[0xf0b37e,0xc8442b],[0x9fcfd0,0xf2b233],[0xf4e2b8,0x2f7fb8],[0xe6a0a0,0x3d8f63],[0xd8d4c8,0xd8422c]].map(([w,s],i) => buat(r => { const h = 6.4+i%3*2.6; r.box(w,[0,h/2,0],[7,h,7.8]); r.box(0xe8e2d2,[0,h+.15,0],[7.2,.3,8]);
  for (let f=1;f*2.9<h-.8;f++) for (const z of [-2.4,0,2.4]) { r.box(0x4d5d68,[3.52,f*2.9+1.5,z],[.06,1.3,1.4]); r.box((f+z+i)%2?0xffe2a0:0x7fb2c4,[3.55,f*2.9+1.5,z],[.05,1.1,1.2],0,(f+z+i)%2!==0); }
  r.box(0x6f757a,[3.52,1.3,0],[.08,2.5,6.9]); for (let k=0;k<5;k++) r.box(0x888e92,[3.57,.4+k*.5,0],[.03,.05,6.9]); for (let z=0;z<9;z++) for (let j=0;j<4;j++) { const a=j/4*1.35,b=(j+1)/4*1.35,z0=-3.7+z*.822,z1=z0+.822,X=q=>3.5+Math.sin(q)*1.55,Y=q=>2.35+Math.cos(q)*.95; r.quad(z%2?0xfff6df:s,[X(b),Y(b),z0],[X(b),Y(b),z1],[X(a),Y(a),z1],[X(a),Y(a),z0]); }
  r.tambah(tumpul(.34,.86,5.6,.16),s,[3.66,4.0,0]); r.tambah(tumpul(.1,.42,4.2,.05),0xfff1cf,[3.84,4.0,0],null,null,i%2===0); for (let z=-3;z<=3;z+=1.5) r.sil(0xf4efe0,[0,h+.55,z],[.16,.6,.16],0,6); }));
B.neon = [[0xff4f9a,0x49e2ff],[0xffc23d,0xff5a3c],[0x59f0b4,0xffe16a],[0x6ea2ff,0xff7ad1]].map(([a,b],k) => buat(r => { r.tambah(tumpul(.36,4.2,1.25,.17),0x2a2238,[4.3,6.2,0]); for (const e of [-1,1]) { r.tambah(PRIM.kapsul(),a,[4.3+e*.2,6.2,-.42],[.09,1.75,.09],null,true); r.tambah(PRIM.kapsul(),a,[4.3+e*.2,6.2,.42],[.09,1.75,.09],null,true); for (let i=0;i<4;i++) (i+k)%2?r.tambah(PRIM.torus(.1),b,[4.3+e*.21,7.6-i*.92,0],[.42,.42,.42],[0,Math.PI/2,0],true):r.tambah(PRIM.bulat(),b,[4.3+e*.21,7.6-i*.92,0],[.1,.44,.44],null,true); } r.sil(0x55505f,[3.8,7.4,0],[.08,.9,.08],[0,0,1.57],6); }));
B.lampion = buat(r => { for (let i=0;i<9;i++) { const u=i/8,z=(u-.5)*1; r.bulat([0xffb347,0xff6b4a,0xffe08a][i%3],[z*14,6.4-1.1*4*u*(1-u),0],[.42,.5,.42],null,true); } });
export const GEDUNG = [[0x5d7f96,34,14],[0x8b98a4,48,12],[0x3f6076,26,18],[0xc9b79a,40,13]].map(([w,h,l],k) => buat(r => { r.tambah(tumpul(l,h,l,l*.07),w,[0,h/2,0]); r.box(0x39424c,[0,h+.8,0],[l*.6,1.6,l*.6]); r.sil(0xd8422c,[0,h+4,0],[.3,6,.3],0,5); const q=acak(3+k);
  for (let y=2.5;y<h-1;y+=2.6) for (let i=0;i<5;i++) { const z=(i-2)*l/5.4, on=q()<.42; for (const s of [-1,1]) { r.box(on?0xffdf94:0x9cc4d6,[s*(l/2+.03),y,z],[.05,1.5,l/7],0,on); const o2=q()<.4; r.box(o2?0xffdf94:0x9cc4d6,[z,y,s*(l/2+.03)],[l/7,1.5,.05],0,o2); } } }));

/* ---------- penanda tempat ---------- */
const tiangsilinder = (r,w,x,z,h,d) => r.sil(w,[x,h/2,z],[d,h,d],0,12);
export const TEMPAT = {
  tugu: r => { r.sil(0xe9e4d8,[0,.4,0],[9,.8,9],0,24); r.sil(0xd4cdbd,[0,1,0],[6.6,.6,6.6],0,24); for (let i=0;i<4;i++) { const a=i*Math.PI/2+.785; r.box(0xf8f5ec,[Math.cos(a)*1.7,6,Math.sin(a)*1.7],[.7,10.4,.7],[Math.sin(a)*.12,-a,-Math.cos(a)*-.12]); } r.tambah(PRIM.torus(.1),0xd8322a,[0,7,0],[5,5,5],[0,Math.PI/2,0]); r.bulat(0xf2b01e,[0,11.6,0],[2,2,2]); r.box(0xd8322a,[0,2,0],[1.4,1.6,1.4]); },
  baiturrahman: r => { r.box(0xe5ddca,[0,.5,0],[26,1,34]); r.box(0xfbf8f0,[0,4.5,0],[14,7,24]); for (let i=-5;i<=5;i++) { r.box(0x4d5a63,[-7.03,3.6,i*2.1],[.08,4.2,1.1]); r.tambah(PRIM.kubah(),0x4d5a63,[-7.03,5.6,i*2.1],[.1,1.1,1.1]); }
    const kb=(x,z,s,y)=>{ r.sil(0xf5f0e2,[x,y+.8*s,z],[3.4*s,1.8*s,3.4*s],0,16); r.tambah(PRIM.bulat(),0x23272c,[x,y+2.9*s,z],[4.4*s,4.2*s,4.4*s]); r.ker(0x23272c,[x,y+5.2*s,z],[1.1*s,1.6*s,1.1*s],0,12); r.sil(0xe3b542,[x,y+6.4*s,z],[.14,1.8,.14],0,5); };
    kb(0,0,1.7,8); kb(-3,-8.5,1,8); kb(-3,8.5,1,8); kb(4,-5,.9,8); kb(4,5,.9,8); for (const z of [-15,15]) { r.box(0xfbf8f0,[-9,9,z],[2.6,18,2.6]); r.box(0xe0d8c4,[-9,14,z],[3.4,.5,3.4]); r.box(0xe0d8c4,[-9,18,z],[3.4,.5,3.4]); r.tambah(PRIM.bulat(),0x23272c,[-9,19.4,z],[2.8,3,2.8]); } },
  samosir: r => { r.bhn('rumput'); r.bola(0x5f8f52,[0,0,0],[190,34,120],0,2); r.bola(0x517f48,[40,2,40],[120,46,90],[0,1,0],2); r.bola(0x74a05c,[-60,0,-50],[90,18,60],[0,2,0],1); },
  jamgadang: r => { r.box(0xd8d0bd,[0,.4,0],[9,.8,9]); r.box(0xf7f3e6,[0,3.2,0],[5.4,5,5.4]); r.box(0xf7f3e6,[0,9.5,0],[4.2,9,4.2]); r.box(0xe4dcc7,[0,5.8,0],[5.8,.4,5.8]); r.box(0xe4dcc7,[0,14.1,0],[5,.4,5]);
    for (const [x,z,a] of [[2.12,0,Math.PI/2],[-2.12,0,Math.PI/2],[0,2.12,0],[0,-2.12,0]]) { r.sil(0x4b382a,[x,11.7,z],[2.9,.08,2.9],[a?0:Math.PI/2,0,a?Math.PI/2:0],20); r.sil(0xfffdf4,[x*1.02,11.7,z*1.02],[2.5,.1,2.5],[a?0:Math.PI/2,0,a?Math.PI/2:0],20); r.box(0x1d1d1d,[x*1.05,12.1,z*1.05],[a?.05:.12,.9,a?.12:.05]); r.box(0x1d1d1d,[x*1.05,11.7,z*1.05],[a?.05:.7,.12,a?.7:.05]); }
    const q=new Rakit(); atap(q,0x3b332f,4.8,5.4,14.3,1.5,2.4,.9,0xc8762f); r.tempel(q,matriks()); r.tempel(q,matriks([0,.3,0],[1,1,1],[0,Math.PI/2,0])); },
  ampera: r => { for (const z of [-26,26]) { for (const x of [-6.6,6.6]) { r.box(0xd2362a,[x,13,z],[1.7,30,2.2]); r.box(0xb92c22,[x,28.6,z],[2.3,1.2,2.8]); } r.box(0xd2362a,[0,21,z],[12,1.6,1.8]); r.box(0xd2362a,[0,27,z],[12,1.6,1.8]); r.box(0xf5e9cf,[0,24,z],[11,.4,.5]); }
    for (const x of [-5.7,5.7]) { r.box(0xd2362a,[x,1.05,0],[.25,.25,240]); for (let z=-118;z<=118;z+=6) r.box(0xd2362a,[x,.55,z],[.2,1.1,.2]); for (const z of [-26,26]) for (const e of [-1,1]) r.box(0xc33a2c,[x*1.13,13.5,z+e*19],[.16,.16,45],[e*-.62,0,0]); r.box(0x9aa0a2,[x,-1,0],[.8,1.6,240]); } for (let z=-110;z<=110;z+=22) for (const x of [-4,4]) r.box(0x9aa0a2,[x,-5,z],[1.4,8,1.8]); },
  jembatan: r => { for (const x of [-5.6,5.6]) { r.box(0xe5b22c,[x,1,0],[.2,.2,220]); for (let z=-108;z<=108;z+=6) r.box(0xe5b22c,[x,.5,z],[.18,1,.18]); const N=14; for (let i=0;i<N;i++) { const a=i/N*Math.PI,b=(i+1)/N*Math.PI,z0=-Math.cos(a)*44,z1=-Math.cos(b)*44,y0=Math.sin(a)*13,y1=Math.sin(b)*13; r.box(0xf0bd33,[x*1.12,(y0+y1)/2,(z0+z1)/2],[.6,.7,Math.hypot(z1-z0,y1-y0)+.3],[-Math.atan2(y1-y0,z1-z0),0,0]); if(i) r.box(0xe5b22c,[x*1.12,y0/2,z0],[.16,y0,.16]); } r.box(0x9aa0a2,[x,-1,0],[.8,1.6,220]); } for (let i=-2;i<=2;i++) r.box(0xf0bd33,[0,12.6-Math.abs(i)*1.3,i*9],[12.6,.4,.4]); },
  merahputih: r => { for (const z of [-34,34]) { for (const e of [-1,1]) { r.box(0xf7f4ec,[e*5.6,12,z],[1.2,28,1.6],[0,0,e*.09]); r.box(0xd2231d,[e*4.2,27,z],[1.1,5,1.5],[0,0,e*.09]); for (const s of [-1,1]) for (let i=1;i<=6;i++) { const L=i*4.6,h=25-i*.9; r.box(0xf5f0e4,[e*5.4,h/2+.6,z+s*L/2],[.1,.1,Math.hypot(L,h)],[s*Math.atan2(h,L),0,0]); } } r.box(0xf7f4ec,[0,19,z],[9.6,1.1,1.2]); }
    for (const x of [-5.6,5.6]) { r.box(0xf7f4ec,[x,.95,0],[.2,.2,230]); for (let z=-112;z<=112;z+=6) r.box(z%12?0xf7f4ec:0xd2231d,[x,.5,z],[.18,1,.18]); r.box(0xaeb3b4,[x,-1,0],[.8,1.6,230]); } },
  monas: r => { r.box(0xd9d2c2,[0,.4,0],[34,.8,34]); r.box(0xefe9db,[0,1.2,0],[20,.8,20]); r.sil(0xf1ece0,[0,4.4,0],[8,6,8],[0,.785,0],4,.3); r.tambah(PRIM.sil(4,.5),0xf7f3ea,[0,8.4,0],[21,2,21],[0,.785,0]); r.tambah(PRIM.sil(4,.3),0xf4efe4,[0,33,0],[6.4,48,6.4],[0,.785,0]); r.box(0xe9e2d2,[0,57.6,0],[6.4,1.4,6.4]); r.box(0x7e8b92,[0,59,0],[4.6,1.8,4.6]); for (const [y,s] of [[61,3.4],[63,2.6],[64.8,1.6]]) r.tambah(PRIM.bola(1),0xffc23c,[0,y,0],[s*1.2,s*1.5,s*1.2],[0,y,0],true); r.ker(0xffc23c,[.3,67,0],[1.4,3.4,1.4],[0,0,-.12],8); },
  borobudur: r => { for (let i=0;i<6;i++) { const s=44-i*5.4,y=i*2; r.box(i%2?0x7c766c:0x8b8479,[0,y+1,0],[s,2,s]); if (i>0) for (let k=-4;k<=4;k++) for (const e of [-1,1]) { const o=k*s/9.4; r.ker(0x6e685f,[o,y+2.8,e*(s/2-.6)],[1.1,1.7,1.1],0,6); r.ker(0x6e685f,[e*(s/2-.6),y+2.8,o],[1.1,1.7,1.1],0,6); } } const st=(x,y,z,s)=>{ r.tambah(PRIM.kubah(),0x938c80,[x,y,z],[2.1*s,2.8*s,2.1*s]); r.ker(0x807a6f,[x,y+1.9*s,z],[.5*s,1.4*s,.5*s],0,6); };
    [[7.6,16,12],[5.4,12,13.2],[3.3,8,14.4]].forEach(([d,n,y]) => { r.sil(0x8b8479,[0,y-.1,0],[d*2+2.4,1.4,d*2+2.4],0,24); for (let i=0;i<n;i++) st(Math.cos(i/n*6.283)*d,y+.5,Math.sin(i/n*6.283)*d,.8); }); st(0,15,0,2.6); for (const e of [-1,1]) for (let i=0;i<14;i++) r.box(0x9b9488,[e*(22.5-i*.95),i*.85,0],[1.2,.85,3.4]); },
  betang: r => { for (let z=-18;z<=18;z+=4.5) for (const x of [-3.6,3.6]) r.sil(0x5a4431,[x,1.6,z],[.42,3.2,.42],0,7); r.box(0x8f5f36,[0,4.7,0],[8,3,40]); r.box(0x7a4f2c,[4.9,3.3,0],[2.6,.2,40]); atap(r,0x4f4238,11.4,43,6,3.6,0,0,0x9b683a); for (let z=-17;z<=17;z+=3.4) { r.box(0x3d2a1c,[4.03,4.7,z],[.08,1.8,1.1]); r.box(z%6.8?0xd8422c:0xf2b233,[4.05,6,z+1.7],[.08,.5,1.6]); } for (const z of [-21.6,21.6]) { r.box(0xd8322a,[0,10.4,z],[.25,1.8,.8],[z>0?.4:-.4,0,0]); } for (const z of [-6,6]) { r.sil(0x6b4a30,[9,3,z],[.7,6,.7],0,8); r.bola(0xd8a13a,[9,6.4,z],[1.2,1.3,1.2]); } for (let i=0;i<7;i++) r.box(0x7a5636,[8.8-i*.42,.2+i*.48,0],[.5,.14,2.2]); },
  bentar: r => { for (const e of [-1,1]) for (let i=0;i<8;i++) { const w=3.6-i*.4,h=1.5; r.box(i%2?0x8f877b:0xb86138,[e*(5.4+w/2),i*h+h/2,0],[w,h,2.8-i*.24]); r.box(0xa19a8d,[e*(5.4+w/2+.12),(i+1)*h-.1,0],[w+.4,.24,3.1-i*.24]); } for (const e of [-1,1]) { r.box(0xb86138,[e*11.2,1.2,0],[5,2.4,1]); r.box(0x8f877b,[e*11.2,2.5,0],[5.2,.3,1.4]); r.box(0x7b756b,[e*8,1,2.2],[1,2,1]); r.box(0xf4f1e6,[e*8,1.2,2.2],[1.06,.5,1.06]); r.box(0x23272c,[e*8,.7,2.2],[1.07,.5,1.07]); } },
  meru: r => { const m=(x,z,n)=>{ r.box(0x8f877b,[x,1,z],[4,2,4]); r.box(0xb86138,[x,2.8,z],[2.8,1.8,2.8]); for (let i=0;i<n;i++) { const s=5.6-i*.42; piramida(r,0x2f2a27,[x,3.6+i*1.5,z],s,1.5,s); r.box(0xd9b25c,[x,3.6+i*1.5+1.25,z],[s*.36,.7,s*.36]); } r.sil(0xe3b542,[x,3.8+n*1.5+.6,z],[.16,1.4,.16],0,5); }; m(0,0,11); m(2,-9,5); m(2,9,7); for (let z=-15;z<=15;z+=6) r.box(0xb86138,[-7,1,z],[.6,2,5.4]); r.box(0x8f877b,[-7,2.1,0],[.9,.25,36]); },
  pinisi: r => { const k=(x,z,s,a)=>{ const q=new Rakit(); q.tambah(profil([[-11,4.6],[-8.5,.2],[7,.2],[8.6,3.4],[5,2.6],[-6,2.6]],4),0x7b4526); q.box(0xf4efe0,[0,2.8,-.6],[4.1,.3,13]); q.box(0xf7f1e0,[0,4,4],[3,2.2,4.6]); q.box(0x9c5a30,[0,5.2,4],[3.4,.2,5]); q.box(0x7b4526,[0,5,-12.4],[.3,.3,6],[.3,0,0]); for (const [z,h] of [[-4,17],[3,14]]) { q.sil(0x6b4a30,[0,h/2+2,z],[.34,h,.34],0,7); q.quad(0xfdf8ea,[.05,4.6,z+.2],[.05,5.4,z+6],[.05,h-2,z+4.4],[.05,h+1.4,z+.2]); q.tri(0xf3ead2,[.05,h+1.6,z+.3],[.05,h-1.4,z+4.4],[.05,h+3.4,z+.3]); } for (let i=0;i<3;i++) q.tri(i%2?0xf3ead2:0xfdf8ea,[0,17-i*2,-4.2],[0,4.6,-6-i*2.6],[0,5,-8.6-i*2.6]); r.tempel(q,matriks([x,-.6,z],[s,s,s],[0,a,0])); }; k(0,0,1.25,.5); k(48,-46,1,-.7); k(20,62,.9,2.2); },
  tongkonan: r => { [-19,-6.5,6.5,19].forEach(z => r.tempel(RUMAH.tongkonan[0],matriks([0,0,z],[1.35,1.35,1.05],[0,Math.PI/2,0]))); [-12,0,12].forEach(z => r.tempel(RUMAH.tongkonan[0],matriks([-16,0,z],[.8,.8,.7],[0,Math.PI/2,0]))); },
  musamus: r => { [[0,0,1.5],[-4,7,1.1],[3,-8,1.25],[-7,-5,.9],[-9,12,1.3]].forEach(([x,z,s]) => r.tempel(BENDA.musamus,matriks([x,0,z],[s,s*1.15,s],[0,x,0]))); },
};
export function tempat(j) { const r = new Rakit(); TEMPAT[j](r); return r; }

export function kapal() { const r = new Rakit(); // feri dengan pintu buritan terbuka, jalan masuk dari +z
  r.tambah(profil([[-36,6],[-30,-2],[24,-2],[24,1.2],[-20,1.2],[-20,6]],17,.2),0x1f5fa8); for (const x of [-7.6,7.6]) r.box(0xf6f3ea,[x,4.6,2],[1.6,7,44]); r.box(0xf6f3ea,[0,8.6,2],[17,1.4,44]); r.box(0xf6f3ea,[0,11,-3],[14,3.6,30]); r.box(0xf6f3ea,[0,14,-9],[11,2.8,12]); r.box(0x33505f,[0,14.3,-9],[11.1,1.1,12.1]);
  for (let z=-15;z<=9;z+=3) for (const x of [-7.05,7.05]) r.box(0x33505f,[x,11.2,z],[.06,1.2,1.7]); for (const x of [-3,3]) { r.sil(0xd8322a,[x,15,6],[2.4,5.4,2.4],0,14); r.sil(0xf6f3ea,[x,16,6],[2.46,1,2.46],0,14); } r.box(0xf2b233,[0,8.7,24.1],[17,.7,.2]); r.box(0xd8322a,[0,.4,-6],[17.3,.6,60]); r.box(0x6f7a80,[0,.05,28],[10,.25,9]); r.box(0x59646b,[0,1,3],[13,.3,42]); for (const x of [-6.4,6.4]) for (let z=-12;z<=22;z+=6) r.box(0xffe6a8,[x,7.6,z],[.3,.15,1.6],0,true); return r; }

// Kerucut cahaya lampu depan: berkas tembus pandang yang memudar menjauh
export const uBerkas = { value:0 };
const matBerkas = new T.ShaderMaterial({ transparent:true, depthWrite:false, side:T.DoubleSide, blending:T.CustomBlending, blendSrc:T.OneFactor, blendDst:T.OneFactor, blendSrcAlpha:T.ZeroFactor, blendDstAlpha:T.OneFactor, uniforms:{ k:uBerkas }, vertexShader:'varying float v; varying vec3 n,p; void main(){ v=uv.y; vec4 q=modelViewMatrix*vec4(position,1.); p=q.xyz; n=normalMatrix*normal; gl_Position=projectionMatrix*q; }', fragmentShader:'varying float v; varying vec3 n,p; uniform float k; void main(){ float t=pow(abs(dot(normalize(n),normalize(p))),1.6); gl_FragColor=vec4(vec3(1.,.9,.68)*k*t*v*v*.2*smoothstep(1.,.93,v)*smoothstep(.3,2.5,-p.z),1.); }' });
const geoBerkas = (() => { const g=new T.CylinderGeometry(.06,1.5,9,18,1,true); g.translate(0,-4.5,0); g.rotateX(Math.PI/2+.07); g.userData.tetap=true; return g; })();
export function berkas(x, y, z, k=1) { const m=new T.Mesh(geoBerkas,matBerkas); m.position.set(x,y,z); m.scale.setScalar(k); m.renderOrder=4; m.userData.air=true; m.onBeforeRender=()=>{}; return m; }
