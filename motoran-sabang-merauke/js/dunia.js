// Dunia satu etape: jalan, tanah, pemandangan, langit.
// Semua posisi memakai koordinat jalan: s = meter dari awal, d = geser ke samping (kiri negatif), h = tinggi.
import * as T from 'three';
import { Rakit, MAT, BENDA, RUMAH, tempat, papan, kapal, matriks, matNoda } from './model.js';
import { U, matLangit, matAir, matBuih, pakaiU, bahan } from './efek.js';
import { model } from './muat.js';
import { Kebun, POHON, TERANG, geoKartu } from './kebun.js';

// Bayangan sentuh di kaki benda: [setengah lebar, setengah panjang, kuat]
const NODA = { trembesi:[3.2,3.2,.4], mangga:[2.2,2.2,.42], kelapa:[1.1,1.1,.4], sawit:[1.8,1.8,.45], pisang:[1.2,1.2,.4], bambu:[1.8,1.8,.45], batu:[1.6,1.2,.45], rumah:[6,5.4,.5], joglo:[7,7,.45], klaster:[7.4,4.4,.45], ruko:[7,2.6,.4], warung:[2.4,2.4,.45], kios:[2,2.8,.45], gubuk:[1.9,1.9,.45], pasar:[1.6,1.9,.4], minimarket:[5.6,7,.45], masjid:[7.2,6.6,.45], kolonial:[10,14,.4], kongsi:[7.4,13,.4] };
// Benda yang digambar lewat instancing: satu bentuk, puluhan salinan, satu kali perintah gambar
// Gapura terbelah: dua sisi model digeser ke tepi jalan
const gapura = g => { const h=g.clone(), p=h.attributes.position, q=new Float32Array(p.count*3); for (let i=0;i<p.count;i++) { const x=p.getX(i); q[i*3]=Math.sign(x)*(5.5+(Math.abs(x)-.95)*1.25); q[i*3+1]=p.getY(i)*1.5; q[i*3+2]=p.getZ(i)*1.4; } h.setAttribute('position',new T.BufferAttribute(q,3)); h.computeBoundingSphere(); h.userData={}; return h; };
const BAN = new T.TorusGeometry(.25,.06,8,22).toNonIndexed(); BAN.userData.tetap=true; const SALIN = new Map(); const ULANG = new Set([BENDA.teh,BENDA.teh2,BENDA.musamus]);
const bentuk = b => { if (typeof b==='string') return model(b)?.dekat; let g=SALIN.get(b); if (!g) { g=new Rakit().tempel(b,matriks(),undefined,true).geo(); g.userData.tetap=true; g.computeBoundingSphere(); SALIN.set(b,g); } return g; };
// Model 3D yang dibutuhkan satu etape
const UMUM = ['trembesi','mangga','kelapa','sawit','pisang','bambu','batu','rumah','warung','kios','ruko','gubuk','pasar','masjid','minimarket','tianglistrik','lampumerah'];
export const modelEtape = e => [...UMUM, ...(e.rumah==='joglo'?['joglo']:[]), ...(e.megah?['menaraA','menaraB','menaraC','monas']:[]), ...(e.rumah==='bali'?['candibentar']:[]), ...(e.tempat.some(t=>t.j==='borobudur')?['borobudur']:[]), ...(e.ruas.some(q=>q.includes('kota'))&&!e.megah?['kolonial']:[]), ...(['Medan','Jakarta','Surabaya'].includes(e.dari)?['kongsi']:[]), ...(e.megah||e.rumah==='kampung'||e.rumah==='joglo'?['klaster']:[])];
export const LEBAT = { value:1 };
export const LEBAR = 4.1, UJUNG = 150, AWAL = -90;
const C2 = Math.PI*2, jepit = (x,a,b) => Math.max(a,Math.min(b,x)), halus = (a,b,x) => { const t = jepit((x-a)/(b-a),0,1); return t*t*(3-2*t); };
const benih = n => () => (n = (n*48271)%2147483647)/2147483647;

const LINGKAR=new T.CircleGeometry(.13,18); LINGKAR.userData.tetap=true; const MAT_LAMPU={}, bahanLampu=w=>{ const m=bahan(new T.MeshBasicMaterial({ color:new T.Color(w).multiplyScalar(2.4) }),'nyala'); m.userData.tetap=true; return m; };
const TITIK_LAMPU=[[[0,3.62,.45],[4.9,5.92,.45]],[[0,3.26,.45],[4.9,5.56,.45]],[[0,2.9,.45],[4.9,5.2,.45]]];
export class Dunia {
  constructor(scene, e, no) {
    this.e = e; this.no = no; this.scene = scene; this.akar = new T.Group(); scene.add(this.akar); this.r = benih(no*911+77); this.L = e.panjang; this.potong = [];
    const f = no*1.7; this.f = f;
    // Jalan: arah berkelok halus, tinggi bergelombang. Dihitung sekali tiap 2 meter.
    const n = Math.ceil((this.L+UJUNG-AWAL)/2)+2; this.J = { x:new Float32Array(n), z:new Float32Array(n), y:new Float32Array(n), a:new Float32Array(n), n }; let x=0, z=0;
    for (let i=0;i<n;i++) { const s=AWAL+i*2, a=this.arahMentah(s); this.J.a[i]=a; this.J.x[i]=x; this.J.z[i]=z; this.J.y[i]=this.tinggiMentah(s); x+=Math.sin(a)*2; z-=Math.cos(a)*2; }
    const batas = q => q*this.L;
    this.apron = batas(e.bengkel); this.lampu = e.lampu.map(batas); this.adaLaut = e.ruas.some(q => q[1]==='laut'||q[2]==='laut')||!!e.seberang;
    this.basah = e.basah||0; this.jembatan = e.tempat.filter(t => ['ampera','jembatan','merahputih'].includes(t.j)).map(t => batas(t.f));
    this.lubang = []; for (let s=170;s<this.L-120;s+=130+this.r()*170) if (!this.dekatLampu(s,25) && !this.diJembatan(s)) this.lubang.push({ s, d:(this.r()<.75?-1:1)*(1+this.r()*2), r:.34+this.r()*.16 });
    this.bangun(); this.langit();
  }
  arahMentah(s) { const m = halus(-10,160,s)*halus(this.L+60,this.L-120,s), k = this.e.liku, f = this.f; let j = 1; for (const t of this.e.tempat) if (['ampera','jembatan','merahputih'].includes(t.j)) j = Math.min(j, halus(90,190,Math.abs(s-t.f*this.L))); return this._m = m*j*k*(.42*Math.sin(s/310*C2+f)+.3*Math.sin(s/197*C2+f*2)) - 0; }
  tinggiMentah(s) { const e = this.e, m = halus(0,120,s)*halus(this.L,this.L-150,s); let j=1; for (const t of e.tempat) if (['ampera','jembatan','merahputih'].includes(t.j)) j = Math.min(j, halus(110,220,Math.abs(s-t.f*this.L))); return 3.2+e.naik*m*j*(1+.6*Math.sin(s/390*C2+this.f)+.4*Math.sin(s/230*C2+this.f*3)); }
  titik(s, d=0, h=0, o={}) { const J=this.J, u=jepit((s-AWAL)/2,0,J.n-1.001), i=u|0, t=u-i, a=J.a[i]+(J.a[i+1]-J.a[i])*t; o.a=a; o.x=J.x[i]+(J.x[i+1]-J.x[i])*t+Math.cos(a)*d; o.z=J.z[i]+(J.z[i+1]-J.z[i])*t+Math.sin(a)*d; o.y=J.y[i]+(J.y[i+1]-J.y[i])*t+h; o.miring=(J.y[i+1]-J.y[i])/2; return o; }
  lengkung(s) { return (this.arahMentah(s+3)-this.arahMentah(s-3))/6; }
  sisi(s, k) { const f = s/this.L, R = this.e.ruas; for (const q of R) if (f<=q[0]) return q[k<0?1:2]; return R[R.length-1][k<0?1:2]; }
  dekatLampu(s, j) { return this.lampu.some(l => Math.abs(l-s)<j); }
  diJembatan(s) { return this.jembatan.some(b => Math.abs(b-s)<118); }
  kota(s) { return this.sisi(s,-1)==='kota'||this.sisi(s,1)==='kota'; }

  // Bentuk tanah tiap jenis sisi: kembalikan tinggi dunia
  tanah(jenis, s, t, y) { const g = Math.sin(s*.031+t*.06+this.f)+Math.sin(s*.017-t*.045+2), r = Math.max(0,t-11);
    const bn=jenis==='kota'||jenis==='sawah'?0:halus(7.5,15,t)*(.22*Math.sin(s*.21+t*.33)*Math.sin(s*.13-t*.19)+.16*Math.sin(s*.47-t*.41)); y+=bn; switch (jenis) {
      case 'laut': return y+(-2.4-y)*halus(this.diJembatan(s)?5.4:12, this.diJembatan(s)?12:34, t);
      case 'bukit': return y+halus(10,95,t)*(26+g*9)+Math.min(r*.05,1);
      case 'teh': return y+halus(9,100,t)*(17+g*6);
      case 'sawah': { const p = Math.floor(r/11); return y+(t<11?-.35*halus(7,10,t):-.35+p*.55*(this.f%2>1?1:.6)); }
      case 'hutan': return y+halus(12,80,t)*(3+g*2);
      case 'savana': return y+halus(14,100,t)*(3+g*3.2);
      default: return y; } }
  tinggiTanah(s, d) { const k = Math.sign(d)||1, t = Math.abs(d), y = this.titik(s).y; let a = 0, w = 0; for (const o of [-16,0,16]) { a += this.tanah(this.sisi(s+o,k),s,t,y); w++; } return a/w; }
  // Campuran lapisan tanah hasil scan: [rumput, kering, tanah, merah, pasir, hutan, paving, air] dan rona warnanya
  lapisan(jenis, t, s, o) { const v=Math.sin(s*.9+t*3.7)*.5+.5, merahKah=['Kalimantan','Papua','Sulawesi'].includes(this.e.pulau), W=o||(o=new Float32Array(11)); W.fill(0); let c=[1,1,1];
    switch (jenis) { case 'laut': { const a=halus(26,12,t); W[0]=.8*a; W[2]=.2*a; W[4]=(1-a)*1.2; break; }
      case 'bukit': W[0]=.85; W[5]=.2*halus(14,40,t); W[1]=.12*v; break; case 'teh': W[0]=.45; W[2]=.55; break;
      case 'sawah': W[0]=t<11?.6:.75; W[2]=t<11?.5:.35; if (t>=11) c=[[1.05,1.15,.6],[.75,1,.5],[1.35,1.2,.55],[.9,1,.8]][(Math.floor((t-11)/11)+Math.floor(s/34))&3]; if (t>11&&((Math.floor((t-11)/11)+Math.floor(s/34))&3)===3) W[7]=1; break;
      case 'hutan': W[5]=.9; W[0]=.3; break; case 'sawit': W[merahKah?3:2]=.5; W[1]=.3; W[0]=.3; break; case 'savana': W[1]=.95; W[3]=.12*v; W[2]=.1; break; case 'kampung': W[0]=.5; W[2]=.55; break; default: W[6]=t<13?1:.75; W[2]=t<13?0:.35; }
    if (t<9&&jenis!=='kota') { const k=halus(7.2,4.3,t)*.78; for (let i=0;i<8;i++) W[i]*=1-k; W[merahKah?3:2]+=k; } W[8]=c[0]; W[9]=c[1]; W[10]=c[2]; return W; }

  bangun() {
    this.aspal=[]; this.kebun=new Kebun(this.akar,this); this.kartu=[]; const L=this.L, tiba=this.e.seberang?L+8:L+UJUNG-10, PJ=160, c=new T.Color(), c2=new T.Color();
    const X=[3.4,4.2,5,6,7.4,9,10.9,11.1,14,17.5,21.9,22.1,27,32.9,33.1,40,50,64,82,105,140];
    for (let s0=AWAL+4; s0<L+UJUNG-6; s0+=PJ) { const s1=Math.min(s0+PJ,L+UJUNG-6), R=new Rakit(), A=new Rakit(), p=(s,d,h)=>{ const q=this.titik(s,d,h); return [q.x,q.y,q.z]; };
      const g=new T.Group(); this.noda={p:[],c:[]}; this.salin=new Map(); { const t0=this.petakTanah(s0,Math.min(s1,tiba+4),X); if (t0) { const mt=new T.Mesh(t0,MAT.tanah); mt.receiveShadow=true; g.add(mt); } }
      for (let s=s0;s<s1;s+=4) { const e=Math.min(s+4,s1); if (s>tiba) break; const v=Math.sin(s*1.7)*.5+.5; c.set(0x575450).lerp(c2.set(0x605d58),v); { const n0=A.a.u.length, l=LEBAR+.06; A.quad(c,p(s,-l,0),p(s,l,0),p(e,l,0),p(e,-l,0)); const D=[-l,l,l,-l,l,-l]; for (let i=0;i<6;i++) { A.a.u[n0+i*3]=D[i]; A.a.u[n0+i*3+2]=this.kota(s)||this.diJembatan(s)?20:90; } } // aspal, tepinya rompal di luar kota
        for (const d of [-3.55,3.55]) A.quad(0xf3f0e4,p(s,d-.055,.012),p(s,d+.055,.012),p(e,d+.055,.012),p(e,d-.055,.012));
        if (Math.floor(s/4)%2 && !this.dekatLampu(s,9)) A.quad(0xf6f3e6,p(s,-.06,.012),p(s,.06,.012),p(e-.6,.06,.012),p(e-.6,-.06,.012));
        if (this.kota(s) && !this.diJembatan(s)) for (const k of [-1,1]) { if (k<0&&Math.abs(s-this.apron)<20) continue; for (let i=0;i<4;i+=2) for (const o of [0,1]) { const a=s+i+o*1, b=a+1, h=.2; const w=o?0xcfcabb:0x2b2c2e; const V=[[4.42,-.05],[4.46,.12],[4.54,h],[4.84,h]]; for (let m=0;m<3;m++) R.quad(w,p(a,k*V[m][0],V[m][1]),p(a,k*V[m+1][0],V[m+1][1]),p(b,k*V[m+1][0],V[m+1][1]),p(b,k*V[m][0],V[m][1])); } } }
      for (const q of this.lubang) if (q.s>=s0&&q.s<s1) { const n0=A.a.u.length, m=q.r*1.25+.16, o=this.titik(q.s,q.d), S=[[-m,-m],[-m,m],[m,m],[m,-m]].map(([a,b])=>p(q.s+a,q.d+b,.014)); A.quad(0x5b5855,...S); [0,1,2,0,2,3].forEach((k,i)=>{ A.a.u[n0+i*3]=S[k][0]-o.x; A.a.u[n0+i*3+1]=S[k][2]-o.z; A.a.u[n0+i*3+2]=70+q.r; }); }
      for (const l of this.lampu) if (l>=s0&&l<s1) { for (let i=-5;i<=5;i++) A.quad(0xf6f3e6,p(l+1,i*.72-.2,.025),p(l+1,i*.72+.2,.025),p(l+4.4,i*.72+.2,.025),p(l+4.4,i*.72-.2,.025)); A.quad(0xf6f3e6,p(l-1.2,-3.8,.025),p(l-1.2,-.1,.025),p(l-.8,-.1,.025),p(l-.8,-3.8,.025)); A.quad(0xf6f3e6,p(l+6.4,.1,.025),p(l+6.4,3.8,.025),p(l+6.8,3.8,.025),p(l+6.8,.1,.025)); }
      const ap=this.apron; if (ap>=s0&&ap<s1) for (let s=ap-20;s<ap+20;s+=4) { const m=q=>4.1+6*halus(20,11,Math.abs(q-ap)); A.quad(0x8b8982,p(s,-m(s),.03),p(s,-4.05,.03),p(s+4,-4.05,.03),p(s+4,-m(s+4),.03)); }
      this.hias(R,s0,s1);
      for (const [b,l] of this.salin) { const bt=bentuk(b); if (!bt) continue; const m=new T.InstancedMesh(bt,MAT.biasa,l.length); l.forEach((q,i)=>m.setMatrixAt(i,q)); m.castShadow=m.receiveShadow=true; m.computeBoundingSphere(); g.add(m); }
      const gr=R.mesh(true); [...gr.children].forEach(q=>g.add(q)); const gj=A.geo(); if (gj) { const N=gj.attributes.normal; for (let i=0;i<N.count;i++) if (N.getY(i)<0) N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i)); const mj=new T.Mesh(gj,MAT.jalan); mj.receiveShadow=true; mj.userData.aspal=true; g.add(mj); this.aspal.push(mj); }
      if (this.noda.p.length) { const q=new T.BufferGeometry(); q.setAttribute('position',new T.Float32BufferAttribute(this.noda.p,3)); q.setAttribute('color',new T.Float32BufferAttribute(this.noda.c,4)); const mn=new T.Mesh(q,matNoda); mn.renderOrder=1; g.add(mn); } const bh=this.buih(s0,s1); if (bh) g.add(bh);
      this.akar.add(g); this.potong.push({ g,s0,s1 }); }
    this.penanda(); this.rumputLebat(tiba); this.kebun.siap(); }
  // Kisi tanah satu potong: tinggi, normal, dan campuran lapisan dihitung per titik supaya mulus sampai ke sambungan
  petakTanah(s0, s1, X) { if (s1-s0<1) return null; const ns=Math.ceil((s1-s0)/4)+1, nx=X.length, P=[],N=[],C=[],A=[],B=[],I=[], w=new Float32Array(11), w2=new Float32Array(11), tg=(s,d)=>{ const t=Math.abs(d); return t<=7.4&&this.sisi(s,d)!=='laut'?this.titik(s).y-(t<3.9?.05:t<4.5?.035:.05+.02*Math.sin(s*1.3+d*2)):this.tinggiTanah(s,d)-.05; }, a=new T.Vector3(), b=new T.Vector3();
    for (const k of [-1,1]) { const o=P.length/3; for (let i=0;i<ns;i++) { const s=Math.min(s0+i*4,s1), q0=this.titik(s); for (let j=0;j<nx;j++) { const d=X[j]*k, q=this.titik(s,d), y=tg(s,d); P.push(q.x,y,q.z); const dz=(tg(s+1.2,d)-tg(s-1.2,d))/2.4, dx=(tg(s,d+.8)-tg(s,d-.8))/1.6, ca=Math.cos(q0.a), sa=Math.sin(q0.a); a.set(-dx*ca-dz*sa,1,-dx*sa+dz*ca).normalize(); N.push(a.x,a.y,a.z);
        const g=(Math.sin(s*1.7+j*2.3)+Math.sin(s*.6+j))*2.2; this.lapisan(this.sisi(s+g,k),X[j],s,w); this.lapisan(this.sisi(s+6+g,k),X[j],s,w2); for (let m=0;m<11;m++) w[m]=(w[m]+w2[m])/2; A.push(w[0],w[1],w[2],w[3]); B.push(w[4],w[5],w[6],w[7]); C.push(w[8],w[9],w[10]); if (w[7]>.6) this.adaSawah=true; if (i&&j&&!(this.diJembatan(s)&&Math.abs(d)<8.5)) { const v=o+i*nx+j; if (k>0) I.push(v-nx-1,v-nx,v-1,v-1,v-nx,v); else I.push(v-nx-1,v-1,v-nx,v-1,v,v-nx); } } } }
    void b; const g=new T.BufferGeometry(); for (const [n,v,l] of [['position',P,3],['normal',N,3],['color',C,3],['lapA',A,4],['lapB',B,4]]) g.setAttribute(n,new T.Float32BufferAttribute(v,l)); g.setIndex(I); return g; }
  // Rumput dan semak foto-scan ditebar prosedural. Tiap jenis kartu satu perintah gambar per potong
  rumputLebat(tiba) { const r=benih(this.no*77+5), c=new T.Color(), PJ=80; const pil=a=>a[r()*a.length|0], K={ laut:[0,1,1,0], bukit:[0,0,1,4], teh:[0,1], sawah:[0,1], hutan:[4,0,4,0], sawit:[1,0,2], savana:[2,2,3,3,1], kampung:[0,1,0] };
    for (let s0=AWAL+4;s0<tiba-4;s0+=PJ) { const M=Array.from({length:8},()=>[]), tebar=(sel,s,d,u,w)=>{ const q=this.titik(s,d), y=this.dasar(s,d); const g=TERANG[sel]; M[sel].push([matriks([q.x,y-.03,q.z],[u,u*(.75+r()*.5),u],[0,r()*6.3,0],new T.Matrix4()),[w[0]*g[0],w[1]*g[1],w[2]*g[2]]]); };
      for (let i=0;i<9000;i++) { const s=s0+r()*PJ,k=r()<.5?-1:1,d=4.55+r()**1.8*24,j=this.sisi(s,k); if (s>tiba-4||j==='kota'||this.diJembatan(s)||(j==='laut'&&d>16)||(j==='sawah'&&d>10.7)||(k<0&&Math.abs(s-this.apron)<24)||this.dekatLampu(s,5)) continue; const rum=Math.sin(s*.31+k*2+d*.4)*.5+Math.sin(s*.83-d*.9+k)*.3+Math.sin(s*2.1+d*2.3)*.2; if (rum<(d<6?.12:d<8?-.15:-.55)+(j==='kampung'?.35:0)) continue; const v=.72+r()*.5, dk=d<6.5?.55:1; tebar(pil(K[j]||[0]),s,k*d,(j==='savana'?.85:.68)*(.5+r()*.7)*dk,[v*(1+r()*.18),v,v*.95]); }
      for (let i=0;i<190;i++) { const s=s0+r()*PJ,k=r()<.5?-1:1,j=this.sisi(s,k),d=k*(7.2+r()**1.4*34); if (j==='kota'||j==='sawah'||j==='savana'&&r()<.8||j==='teh'||s>tiba-4||!this.kosong(s,d)||(j==='laut'&&Math.abs(d)>16)||(j==='kampung'&&(r()<.55||Math.abs(d)<9))) continue; const v=.7+r()*.5; tebar(j==='hutan'?pil([4,5,4,6]):pil([5,6,5]),s,d,.55+r()*.8,[v,v,v]); }
      for (let s=s0;s<Math.min(s0+PJ,tiba-4);s+=.55) for (const k of [-1,1]) if (this.sisi(s,k)==='teh') for (let i=0;i<7;i++) { const t=k*(9.5+i*3.1+(r()-.5)*.8); if (!this.kosong(s,t)) continue; const v=.75+r()*.4; tebar(6,s,t,.62+r()*.25,[v*1.05,v*1.12,v*.7]); }
      for (let s=s0;s<Math.min(s0+PJ,tiba-4);s+=.62) for (const k of [-1,1]) if (this.sisi(s,k)==='sawah'&&this.sisi(s+3,k)==='sawah') for (let i=0;i<26;i++) { const t=11.7+i*.78+r()*.2; if (((t-11)%11)<.6||(((Math.floor((t-11)/11)+Math.floor(s/34))&3)===3&&r()<.55)||Math.abs(s%34)<.8||!this.kosong(s,k*t)) continue; const f=(Math.floor((t-11)/11)+Math.floor(s/34))&3, v=.8+r()*.3; tebar(7,s,k*t,.78+r()*.2,[v*[.95,.7,1.35,.8][f],v*[1.1,1,1.15,1.05][f],v*.7]); }
      M.forEach((l,sel)=>{ if (!l.length) return; const m=new T.InstancedMesh(geoKartu(sel),MAT.rumput,l.length); for (let i=l.length-1;i>0;i--) { const j=r()*(i+1)|0; [l[i],l[j]]=[l[j],l[i]]; } l.forEach(([q,w],i)=>{ m.setMatrixAt(i,q); m.setColorAt(i,c.setRGB(...w)); }); m.receiveShadow=true; m.computeBoundingSphere(); m.userData.n=l.length; this.akar.add(m); this.kartu.push({ g:m,s0,s1:s0+PJ,sel }); }); } this.rumput=this.kartu; }
  dasar(s, d) { const t=Math.abs(d); return t<=7.4&&this.sisi(s,d)!=='laut'?this.titik(s).y-.05:this.tinggiTanah(s,d)-.05; }
  bercak(s, d, rx, rs, kuat=.5) { const n=8, h=(a,m)=>{ const S=s+Math.cos(a)*rs*m, D=d+Math.sin(a)*rx*m, q=this.titik(S,D); return [q.x,Math.max(this.tinggiTanah(S,D),Math.abs(D)<7.4?q.y-.05:-9)+.05,q.z]; }, o=this.titik(s,d), c=[o.x,this.tinggiTanah(s,d)+.05,o.z]; for (let i=0;i<n;i++) { this.noda.p.push(...c,...h(i/n*C2,1),...h((i+1)/n*C2,1)); this.noda.c.push(.03,.05,.03,kuat, .03,.05,.03,0, .03,.05,.03,0); } }
  buih(s0, s1) { if (!this.adaLaut) return null; const P=[],E=[]; for (const k of [-1,1]) { let l=null; for (let s=s0;s<=s1+.1;s+=4) { let ok=this.sisi(s,k)==='laut'&&!this.diJembatan(s)&&s<this.L+4, t=0; if (ok) { let a=10,b=70; if (this.tinggiTanah(s,k*b)>0||this.tinggiTanah(s,k*a)<0) ok=false; else { for (let i=0;i<9;i++) { const m=(a+b)/2; this.tinggiTanah(s,k*m)>0?a=m:b=m; } t=a; } } if (!ok) { l=null; continue; } const A=this.titik(s,k*(t-1.2)),B=this.titik(s,k*(t+9)), n=[[A.x,.09,A.z],[B.x,.05,B.z]]; if (l) { P.push(...l[0],...n[0],...n[1],...l[0],...n[1],...l[1]); E.push(0,0,1,0,1,1); } l=n; } }
    if (!P.length) return null; const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('tepi',new T.Float32BufferAttribute(E,1)); const m=new T.Mesh(g,this.mBuih??=matBuih()); m.material.side=T.DoubleSide; m.renderOrder=2; m.userData.air=true; return m; }
  taruh(R, b, s, d, k=1, putar=0, tint, dy=0, tegak=1) { const nd=NODA[b]; if (nd) this.bercak(s,d,nd[0]*k,nd[1]*k,nd[2]); const q=this.titik(s,d), y=this.tinggiTanah(s,d)+dy; if (POHON.includes(b)) { this.kebun.tanam(b,s,q.x,y-.12,q.z,k,-q.a+putar,tint??(.82+this.r()*.36),tegak); return; }
    const mt=matriks([q.x,y,q.z],[k,k*tegak,k],[0,-q.a+putar,0]); if (typeof b==='string'&&model(b)?.jauh) { this.kebun.bangunan(b,s,mt); return; } if (typeof b==='string'||ULANG.has(b)) { (this.salin.get(b)||this.salin.set(b,[]).get(b)).push(mt); return; } R.tempel(b, mt, tint, true); }
  kosong(s, d, m=0) { // jangan menimpa penanda, bengkel, lampu merah
    if (d<0 && Math.abs(s-this.apron)<26+m && d>-32) return false; for (const t of this.e.tempat) if (t.j && t.sisi && Math.sign(d)===t.sisi) { const l={borobudur:34,monas:24,baiturrahman:24,betang:28,tongkonan:30,meru:22,jamgadang:12,tugu:14,musamus:15}[t.j]||0; if (Math.abs(s-t.f*this.L)<l+m && Math.abs(d)<t.d+l+12) return false; if (l>20 && Math.abs(s-t.f*this.L)<l+30 && Math.abs(d)<t.d) return false; }
    if (Math.abs(d)<11 && this.dekatLampu(s,8)) return false; if (this.diJembatan(s)) return false; if (this.e.tempat.some(t => t.j==='bentar'&&Math.abs(s-t.f*this.L)<10&&Math.abs(d)<16)) return false; return s<this.L-(this.e.seberang?6:-UJUNG+30); }
  hias(R, s0, s1) { const r=this.r, e=this.e, K=[-1,1], pil=a=>a[r()*a.length|0], adat=RUMAH[e.rumah], RD=-Math.PI/2; // model bangunan menghadap -z, jadi diputar ke jalan
    const sebar=(jarak,k,jenis,f)=>{ for (let s=s0+r()*jarak;s<s1;s+=jarak*(.6+r()*.8)) if (this.sisi(s,k)===jenis) f(s); };
    const pt=(b,s,d,k=1,p=r()*6,tegak=1)=>{ if (this.kosong(s,d)) this.taruh(R,b,s,d,k,p,undefined,0,tegak); };
    const gd=(b,s,d,k=1,p=0)=>pt(b,s,d,k,RD+(d<0?0:Math.PI)+p), ad=(b,s,d,k=1)=>pt(b,s,d,k,d<0?0:Math.PI);
    const campur=(s,d,u)=>{ const a=r(); a<.5?pt('mangga',s,d,(.95+r()*.6)*u):a<.85?pt('trembesi',s,d,(.75+r()*.5)*u):pt('bambu',s,d,(.7+r()*.4)*u); };
    for (const k of K) {
      sebar(12,k,'laut',s => { if (r()<.8) pt('kelapa',s,k*(9+r()*9),.75+r()*.45); if (r()<.35) pt('batu',s,k*(18+r()*9),.6+r()*1.1,r()*6,.7+r()*.5); if (r()<.12) pt('mangga',s,k*(10+r()*4),.7+r()*.3); });
      sebar(46,k,'laut',s => { const d=k*(48+r()*70); if (!this.diJembatan(s)) { const q=this.titik(s,d); R.tempel(BENDA.perahu,matriks([q.x,.02,q.z],[1.4,1.4,1.4],[0,r()*6,0])); } });
      sebar(6.5,k,'bukit',s => { campur(s,k*(12.5+r()**1.4*70),1); if (r()<.6) campur(s+3,k*(40+r()*90),1.15); if (r()<.18) pt('pisang',s,k*(10+r()*6),.8+r()*.4); if (r()<.16) pt('batu',s,k*(8.5+r()*18),.5+r()*1.2,r()*6,.7+r()*.6); if (r()<.12) pt('kelapa',s,k*(11+r()*20),.9+r()*.3); });
      sebar(110,k,'bukit',s => r()<.5?gd('rumah',s,k*16.5):ad(pil(adat),s,k*16));
      sebar(4.6,k,'hutan',s => { const a=r(); a<.55?pt('trembesi',s,k*(12.5+r()*12),.8+r()*.5,r()*6,1.15+r()*.3):a<.85?pt('mangga',s,k*(11.5+r()*10),1.2+r()*.7,r()*6,1.25):pt('bambu',s,k*(11+r()*7),.8+r()*.4); pt(pil(['trembesi','mangga']),s+2,k*(24+r()*26),1+r()*.6,r()*6,1.3); if (r()<.55) pt('trembesi',s+1,k*(48+r()*40),1.2+r()*.6,r()*6,1.3); if (r()<.3) pt('pisang',s,k*(9+r()*5),.8+r()*.4); });
      for (let s=Math.ceil(s0/8.5)*8.5;s<s1;s+=8.5) if (this.sisi(s,k)==='sawit') for (let i=0;i<9;i++) pt('sawit',s+(i%2)*4,k*(11.5+i*8.6),.92+r()*.25);
      for (let s=Math.ceil(s0/11)*11;s<s1;s+=11) if (this.sisi(s,k)==='teh') for (let i=0;i<9;i++) { const d=k*(9.5+i*3.1); if (this.kosong(s,d)) this.taruh(R,i<2?BENDA.teh:BENDA.teh2,s,d,1.05,0); }
      sebar(30,k,'teh',s => pt('mangga',s,k*(14+r()*70),.7+r()*.5));
      sebar(40,k,'sawah',s => { r()<.45?gd('gubuk',s,k*(21.5+(r()*2|0)*11),1.05):pt('kelapa',s,k*(22+(r()*2|0)*11),.8+r()*.3); if (r()<.7) pt(pil(['pisang','kelapa','pisang']),s+9,k*(9+r()),.8+r()*.3); }); sebar(13,k,'sawah',s => campur(s,k*(52+r()*70),1));
      sebar(11,k,'savana',s => { if (r()<.36) pt('trembesi',s,k*(14+r()*70),.42+r()*.4,r()*6,.8); if (e.rumah==='panggung'&&r()<.14) pt('kelapa',s,k*(16+r()*50),.9+r()*.3); if (r()<.22) pt('batu',s,k*(9+r()*34),.5+r()*1.3,r()*6,.6+r()*.7); if (e.musamus&&r()<.34) pt(BENDA.musamus,s,k*(12+r()*40),.45+r()*.5); });
      for (let s=Math.ceil(s0/14.5)*14.5;s<s1;s+=14.5) { const j=this.sisi(s,k); if (j==='kampung') { const a=r(), ada=e.rumah!=='kampung'&&r()<.42; if (a<.66) { if (ada) e.rumah==='joglo'?gd('joglo',s,k*17,.9):ad(pil(adat),s,k*(16+r()*1.5),.95+r()*.1); else if (e.rumah==='kampung'&&r()<.3) gd('klaster',s,k*14.8,.9); else gd('rumah',s,k*(14.6+r()*1.6),.95+r()*.1); } else if (a<.8) gd(pil(['warung','kios']),s,k*8.8); else if (a<.88&&s-this.masjid>180) { this.masjid=s; gd('masjid',s,k*17); } else pt(pil(['mangga','pisang','kelapa']),s,k*(12+r()*3),1);
          if (r()<.4) ad(BENDA.bendera,s+6,k*7.6); if (r()<.8) pt(pil(['mangga','kelapa','trembesi','pisang']),s+7,k*(10.5+r()*4),.7+r()*.35); for (let i=0;i<2;i++) campur(s+r()*12,k*(26+r()*60),1); if (r()<.4) pt(BENDA.pagar,s,k*8.4,1,0); if (e.penjor) ad(BENDA.penjor,s+4,k*6.6); } }
      this.masjid??=-999; for (let s=Math.ceil(s0/4.62)*4.62, i=Math.round(s/4.62);s<s1;s+=4.62,i++) if (this.sisi(s,k)==='kota') { const blok=Math.floor(i/9)+k*31, m=((blok*7919)%13+13)%13, di=((i%9)+9)%9; if (di===8) { if (r()<.7) pt(pil(['mangga','trembesi']),s,k*(8+r()*4),.55+r()*.2); }
          else if (m===3) { if (di===3) gd('minimarket',s,k*13.4); else if (di===7) gd('kios',s,k*8.6); } else if (m===6&&!e.megah) { if (di===4) { if (this.masjid<s-160) { this.masjid=s; gd('masjid',s,k*17); } else gd('kolonial',s,k*17.6); } } else if (m===9&&['Medan','Jakarta','Surabaya'].includes(e.dari)) { if (di===3) gd('kongsi',s,k*14.4); } else if (m===11&&!e.megah) { if (di%2===0) gd('pasar',s,k*(7.4+(di%4)*.6),1,(r()-.5)*.2); } else gd('ruko',s,k*12.7,1);
          if (i%6===0) ad(BENDA.lampujalan,s,k*5.4); else if (i%6===3&&r()<.75) pt('mangga',s,k*(5.9),.42+r()*.12);
          if (e.megah&&i%5===0) gd(pil(['menaraA','menaraB','menaraC','menaraC']),s,k*(48+r()*50),.62+r()*.3,(r()*4|0)*Math.PI/2); else if (!e.megah&&i%4===0) campur(s,k*(27+r()*40),1); else if (i%3===0) gd('ruko',s,k*(27+r()*14),1.05,(r()*4|0)*Math.PI/2);
          if (e.megah&&i%8===0&&this.kosong(s,k*7)&&!this.dekatLampu(s,14)&&k>0) { const q=this.titik(s,0,0); R.tempel(BENDA.lampion,matriks([q.x,q.y+.6,q.z],[1,1,1],[0,-q.a+Math.PI/2,0])); } }
    }
    for (let s=Math.ceil(s0/36)*36;s<s1;s+=36) if (!this.kota(s)&&this.kosong(s,-6.6)&&s<this.L-30) { this.taruh(R,'tianglistrik',s,-6.4,.86,RD); if (!this.diJembatan(s+36)&&this.kosong(s+36,-6.6)&&!this.kota(s+36)) for (const [o,h] of [[.23,7.05],[.23,6.8],[.24,6.5],[.2,5.3]]) for (let i=0;i<6;i++) { const y=u=>h-1*4*u*(1-u), a=this.titik(s+i*6,-6.4+o,y(i/6)), b=this.titik(s+i*6+6,-6.4+o,y((i+1)/6)); R.quad(0x1b1b1c,[a.x,a.y,a.z],[b.x,b.y,b.z],[b.x,b.y+.03,b.z],[a.x,a.y+.03,a.z]); } }
  }
  pasang(obj, s, d, h=0, putar=0, alas=false) { const q=this.titik(s,d,h); obj.position.set(q.x,alas?this.tinggiTanah(s,d)+h:q.y,q.z); obj.rotation.y=-q.a+putar; this.akar.add(obj); this.potong.push({ g:obj,s0:s-40,s1:s+40 }); return obj; }
  rambu(baris, s, o={}) { const w=o.w||3.2,h=o.h||1.5,g=new T.Group(),p=papan(baris,w,h,o); p.position.y=o.t||3.6; g.add(p); const R=new Rakit(); for (const x of w>2.4?[-w*.36,w*.36]:[0]) R.sil(0x8d9498,[x,(o.t||3.6)/2,-.08],[.12,(o.t||3.6)+h*.8,.12],0,6); R.box(0x70777b,[0,o.t||3.6,-.05],[w,h,.05]); g.add(R.mesh()); return this.pasang(g,s,o.d||-7.4,0,o.putar||0); }
  penanda() { const e=this.e,L=this.L;
    for (const t of e.tempat) if (t.j) { const s=t.f*L, lebar=t.sisi===0, md={monas:'monas',borobudur:'borobudur',bentar:'candibentar'}[t.j]; let bm=md&&model(md)?.dekat; if (bm&&t.j==='bentar') bm=gapura(bm); let g; if (bm) { g=new T.Group(); const m=new T.Mesh(bm,MAT.biasa); m.castShadow=m.receiveShadow=true; g.add(m); } else g=tempat(t.j).mesh(!['samosir'].includes(t.j)); const sel=['tongkonan','betang','meru'].includes(t.j)&&t.sisi>0?Math.PI:0; this.pasang(g,s,t.sisi*t.d,0,sel,!lebar); if (['pinisi','samosir'].includes(t.j)) g.position.y=t.j==='samosir'?-4:0; const u=this.potong[this.potong.length-1]; u.s0=s-130; u.s1=s+130; if (t.j==='samosir'||t.j==='monas') { u.s0-=120; u.s1+=120; } }
    this.rambu([`${e.ke}`,`${e.km} km`],70); this.rambu([`${e.ke}`,`${Math.round(e.km*.5)} km`],L*.5+(this.dekatLampu(L*.5,20)?40:0),{w:3.2}); this.rambu(['Selamat datang di',e.ke],L-90,{w:4.2,h:1.7});
    this.rambu(['BENGKEL','150 m ke kiri'],this.apron-150,{latar:'#1456a0',w:2.8,h:1.3});
    // Bengkel terbuka: tembok plester, atap seng, rak ban dan oli di dalam
    const b=new Rakit(); b.kasar=true; const TB=0xd9d2c0, BW=0x2f5d50, BS=0x5d6266; b.bhn('beton').box(0x9a978e,[.2,.03,0],[10.4,.1,17]);
    b.bhn('plester'); for (const [c,p,s] of [[TB,[-5.4,2,0],[.18,4,15]],[TB,[-2.9,2,-7.4],[5,4,.18]],[TB,[-2.9,2,7.4],[5,4,.18]],[TB,[-2.9,2,2.4],[5,4,.16]],[TB,[-.42,3.62,0],[.18,.76,15]],[BW,[-5.28,.55,0],[.04,1.1,14.6]],[BW,[-2.9,.55,7.5],[5,1.1,.04]],[BW,[-2.9,.55,-7.5],[5,1.1,.04]]]) b.box(c,p,s); for (const z of [-7.35,-2.6,2.4,7.35]) b.box(TB,[-.42,1.8,z],[.3,3.6,.34]);
    b.bhn('seng'); b.box(0x8f9498,[-.7,4.32,0],[10,.07,16.2],[0,0,-.075]); b.box(BS,[-.46,1.65,4.9],[.06,3.2,4.7]); for (const z of [-4.95,-.1]) b.box(BS,[-.5,3.1,z],[.1,.36,4.4]);
    b.bhn('besi'); for (const z of [-7.6,-2.5,2.5,7.6]) { b.sil(0x4c5155,[3.7,1.98,z],[.11,3.96,.11],0,10); b.box(0x4c5155,[1.7,3.98,z],[4.2,.1,.08],[0,0,-.075]); } b.box(0x4c5155,[3.7,3.86,0],[.08,.12,15.4]);
    for (const z of [-5.2,-1.2]) { for (const y of [.9,1.6,2.3]) b.box(0x6b7074,[-5,y,z],[.5,.04,2.8]); for (const q of [-1.38,1.38]) b.box(0x6b7074,[-5,1.25,z+q],[.5,2.5,.05]); for (let i=0;i<21;i++) { const y=[.92,1.62,2.32][i/7|0], h=.2+(i*7%5)*.04; b.box([0xb23a2a,0x2a5f92,0xd3a63a,0x2d2f31,0x3f7d55,0xd8d6cf][(i*5+z*3|0)%6]??0x2d2f31,[-4.98,y+h/2,z-1.15+(i%7)*.38],[.24,h,.2]); } }
    const ban=(x,z,n)=>{ for (let i=0;i<n;i++) b.pakai(BAN,0x17181a,matriks([x+Math.sin(i*2.1)*.03,.13+i*.115,z],null,[Math.PI/2,0,0],new T.Matrix4())); }; b.bhn('jok'); ban(.5,-6.6,6); ban(.55,-5.9,4); ban(1.2,-6.7,3); b.bhn('besi').sil(0x2a5f92,[.6,.45,6.7],[.58,.9,.58],0,20); b.sil(0xa33427,[1.3,.45,6.8],[.58,.9,.58],0,20); b.box(0xa8322a,[-1.4,.5,-3.6],[.6,.9,.45]); b.box(0x33373a,[-1.4,.97,-3.6],[.66,.05,.5]);
    b.bhn('besi').sil(0x4c5155,[4.4,2.6,8.6],[.12,5.2,.12],0,10); const bg=b.mesh(); const pp=papan(['BENGKEL & TAMBAL BAN'],10,1.2,{latar:'#f2b01e',tinta:'#1d2226',bingkai:'#1d2226',ukuran:.5}); pp.rotation.y=Math.PI/2; pp.position.set(3.95,4.3,0); bg.add(pp); this.pasang(bg,this.apron,-14.6); const pl=papan(['BENGKEL'],2.6,.8,{latar:'#f2b01e',tinta:'#1d2226',bingkai:'#1d2226'}); pl.position.set(4.4,5.4,8.6); bg.add(pl);
    if (e.seberang) { const k=kapal().mesh(); this.kapal=this.pasang(k,L+39,0); this.kapal.position.y=this.titik(L).y-.1; const g=new Rakit(); for (const x of [-7,7]) g.box(0x1f5fa8,[x,3,0],[1.4,6,1.4]); g.box(0xf6f3ea,[0,6.4,0],[16,1.6,1.8]); const gm=g.mesh(), p=papan(['PELABUHAN'],9,1.2,{latar:'#1f5fa8',ukuran:.6}); p.position.set(0,6.4,.95); gm.add(p); this.pasang(gm,L-34,0); }
    else { const g=new Rakit(); for (const x of [-6.4,6.4]) { g.box(0xd8322a,[x,3.2,0],[1.2,6.4,1.2]); g.box(0xf6f3ea,[x,6.7,0],[1.7,.6,1.7]); } g.box(0xf6f3ea,[0,6,0],[12,1.5,.7]); const gm=g.mesh(), p=papan([e.tamat?'TITIK NOL TIMUR':e.ke.toUpperCase()],10,1.1,{latar:'#d8322a',ukuran:.62}); p.position.set(0,6,.4); gm.add(p); this.pasang(gm,L+4,0); }
    this.tiangLampu=this.lampu.map(l => { const g=new T.Group(), gm=model('lampumerah')?.dekat; if (gm) { const m=new T.Mesh(gm,MAT.biasa); m.castShadow=true; g.add(m); } const m={}; [['merah',0xff2a18],['kuning',0xffb020],['hijau',0x2fe07a]].forEach(([n,w],i) => { m[n]=new T.Group(); for (const [x,y,z] of TITIK_LAMPU[i]) { const b=new T.Mesh(LINGKAR,MAT_LAMPU[n]??=bahanLampu(w)); b.position.set(x,y,z); m[n].add(b); } g.add(m[n]); }); this.pasang(g,l+.6,-5.5); return m; });
  }

  langit() { const c=this.e.cuaca, S=this.scene; S.fog=new T.Fog(c.kabut,50,360); S.background=null;
    U.uAtas.value.set(c.atas); U.uBawah.value.set(c.bawah); U.uKabut.value.set(c.kabut); U.uWS.value.set(c.surya);
    const g=new T.Group(); this.kubah=g; this.akar.add(g); const kub=new T.Mesh(new T.SphereGeometry(1300,28,18),matLangit(this.e)); kub.renderOrder=-10; g.add(kub);
    const az=c.arah*Math.PI/180, el=c.tinggi*Math.PI/180; this.arahSurya=new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)); U.uArah.value.copy(this.arahSurya);
    const laut=k=>this.e.ruas.some(q=>q[k]==='laut'); this.pegunungan(g,laut(1),laut(2));
    if (this.adaLaut) { const m=new T.Mesh(new T.CircleGeometry(1100,48),pakaiU(matAir(this.e))); this.datar=m; m.userData.air=true; m.position.y=0; }
    else { const q=new T.CircleGeometry(1100,48), w=this.lapisan(this.e.ruas[2][1],60,3), n=q.attributes.position.count, isi=(a)=>new Float32Array(Array.from({length:n},()=>a).flat()); q.setAttribute('color',new T.BufferAttribute(isi([w[8],w[9],w[10]]),3)); q.setAttribute('lapA',new T.BufferAttribute(isi([w[0],w[1],w[2],w[3]]),4)); q.setAttribute('lapB',new T.BufferAttribute(isi([w[4],w[5],w[6],0]),4)); this.datar=new T.Mesh(q,MAT.tanah); this.datar.position.y=1.6; }
    this.datar.rotation.x=-Math.PI/2; this.akar.add(this.datar); }
  // Gunung dan perbukitan jauh: punggung bergerigi dari derau, bukan kerucut
  pegunungan(g, lautKi, lautKa) { const r=benih(this.no*331+9), a0=r()*50, h2=(x,y)=>{ const s=Math.sin(x*127.1+y*311.7+a0)*43758.5453; return s-Math.floor(s); }, nz=(x,y)=>{ const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v); return (h2(i,j)*(1-a)+h2(i+1,j)*a)*(1-b)+(h2(i,j+1)*(1-a)+h2(i+1,j+1)*a)*b; }, gerigi=(x,y)=>{ let s=0,k=.55,f=1,w=1; for (let i=0;i<5;i++) { const n=(1-Math.abs(nz(x*f,y*f)*2-1))**2*w; s+=n*k; w=Math.min(1,n*1.6); k*=.5; f*=2.1; } return s; };
    const buat=(nx,nz2,titik,kabut,batu)=>{ const P=[],C=[],V=[],I=[]; for (let j=0;j<=nz2;j++) for (let i=0;i<=nx;i++) { const [x,y,z,b]=titik(i/nx,j/nz2); P.push(x,y,z); const v=.8+.3*nz(x*.03,z*.03); C.push(.045*v+.05*b*batu,.062*v+.035*b*batu,.022*v+.035*b*batu); V.push(b*batu,kabut,0); if (i&&j) { const q=j*(nx+1)+i; I.push(q-nx-2,q-1,q-nx-1,q-nx-1,q-1,q); } } const q=new T.BufferGeometry(); q.setAttribute('position',new T.Float32BufferAttribute(P,3)); q.setAttribute('color',new T.Float32BufferAttribute(C,3)); q.setAttribute('uvb',new T.Float32BufferAttribute(V,3)); q.setIndex(I); q.computeVertexNormals(); const m=new T.Mesh(q,MAT.gunung); m.frustumCulled=false; m.renderOrder=-8; g.add(m); };
    for (const [arah,lebar,tinggi] of this.e.gunung) { const a=arah*Math.PI/180, cx=Math.sin(a)*900, cz=-Math.cos(a)*900; buat(84,48,(u,v)=>{ const x=(u-.5)*2.4,z=(v-.5)*2, q=Math.hypot(x,z), k=Math.max(0,1-q), puncak=k**1.7, y=tinggi*(puncak*(.78+.42*gerigi(x*2.2+arah,z*2.2))+.16*Math.min(1,k*4)*gerigi(x*3.1,z*3.1+7))*1.15-16; const X=x*lebar*1.05, Z=z*lebar*.8; return [cx+X*Math.cos(a)-Z*Math.sin(a),y,cz+X*Math.sin(a)+Z*Math.cos(a),Math.max(0,Math.min(1,(y/tinggi-.45)*2))]; },.5,1); }
    // cincin bukit rendah di sekeliling, dikosongkan ke arah laut
    buat(220,7,(u,v)=>{ const a=u*Math.PI*2, sd=Math.sin(a), kosong=(lautKi&&sd<-.12)||(lautKa&&sd>.12)?0:1, dp=Math.max(0,Math.cos(a)), b=(420+v*330), x=Math.sin(a)*b, z=-Math.cos(a)*b, k=Math.sin(Math.min(1,v*1.25)*Math.PI/1.25*.62); return [x,(16+34*gerigi(x*.0042+3,z*.0042))*k*kosong*(this.e.megah?.35:1)*(lautKi||lautKa?.55+.45*dp:1)-14+(kosong?0:-20),z,0]; },.36,0); }

  perbarui(s, pos, t) { const f=this.scene.fog.far, lb=LEBAT.value; for (const p of this.potong) p.g.visible = p.s1>s-90 && p.s0<s+f+12; for (const p of this.kartu) { const j=U.uLebat.value*(p.sel>=4?2.3:1); p.g.visible=p.s1>s-16&&p.s0<s+j; p.g.count=Math.ceil(p.g.userData.n*(p.sel>=4?Math.max(.55,lb):lb)); } this.kebun.perbarui(s,pos,this.jarakPohon??44,Math.min(f+30,430)); this.kubah.position.set(pos.x,pos.y*.6,pos.z); this.datar.position.x=pos.x; this.datar.position.z=pos.z; }
  buang() { this.scene.remove(this.akar); this.kebun.buang(); this.akar.traverse(o => { if (o.isMesh) { if (o.isInstancedMesh) o.dispose(); if (!o.geometry.userData.tetap) o.geometry.dispose(); const m=o.material; if (m!==matNoda&&!m.userData.tetap&&!Object.values(MAT).includes(m)) { m.map?.dispose(); m.dispose(); } } }); }
}
