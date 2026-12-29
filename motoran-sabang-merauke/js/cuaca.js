// Cuaca dinamis: tiap etape punya rangkaian cuaca sendiri dan bergeser pelan selama jalan.
import * as T from 'three';
import { U } from './efek.js';
import { MAT } from './model.js';

//                 awan  gelap hujan basah kabut angin pelangi
const JENIS = {
  cerah:         [.36, 0,   0,   0,   0,   1,   0],
  berawan:       [.68, .2,  0,   0,   .08, 1.15,0],
  mendung:       [.95, .62, 0,   0,   .3,  1.5, 0],
  gerimis:       [.92, .55, .38, .7,  .35, 1.3, 0],
  hujan:         [1,   .8,  1,   1,   .6,  1.9, 0],
  reda:          [.62, .12, 0,   .8,  .14, 1,   1],
  kabut:         [.6,  .25, 0,   .25, 1,   .6,  0],
};
const POLA = {
  lewat: [[0,'cerah'],[.26,'berawan'],[.38,'mendung'],[.46,'hujan'],[.62,'gerimis'],[.7,'reda'],[.88,'cerah']],
  cerah: [[0,'cerah'],[.4,'berawan'],[.66,'cerah']],
  sore:  [[0,'cerah'],[.3,'berawan'],[.4,'gerimis'],[.48,'hujan'],[.6,'reda'],[.78,'cerah']],
  kabut: [[0,'kabut'],[.16,'cerah'],[.46,'mendung'],[.54,'hujan'],[.72,'reda'],[.88,'cerah']],
  kota:  [[0,'reda'],[.2,'berawan'],[.34,'gerimis'],[.5,'hujan'],[.66,'gerimis'],[.76,'reda']],
  tropis:[[0,'gerimis'],[.14,'hujan'],[.44,'gerimis'],[.52,'reda'],[.66,'mendung'],[.76,'hujan'],[.92,'gerimis']],
};
const TEKS = { hujan:'Hujan turun', gerimis:'Mulai gerimis', reda:'Hujannya reda' };
const ABU = { atas:new T.Color(0xa0aaba), bawah:new T.Color(0x9ba2ad), kabut:new T.Color(0x959aa2), surya:new T.Color(0xcfdcd9) }, _w=new T.Color(), lerp=(a,b,t)=>a+(b-a)*t;

export class Cuaca {
  constructor(e, dasar) { this.e=e; this.d=dasar; const c=e.cuaca; this.pola=POLA[e.pola||'cerah']; this.nama=this.pola[0][1]; this.n=[...JENIS[this.nama]]; this.asal={ atas:new T.Color(c.atas), bawah:new T.Color(c.bawah), kabut:new T.Color(c.kabut), surya:new T.Color(c.surya) }; this.kilat=0; this.tungguKilat=6; this.malam=c.kuat<2?1:c.tinggi<25?.45:0; }
  get hujan() { return this.n[2]; } get gelap() { return this.n[1]; } get basah() { return this.n[3]; }
  paksa(n, langsung=true) { this.kunci=n==='oto'?null:n; if (this.kunci&&langsung) { this.nama=n; this.n=[...JENIS[n]]; } }
  perbarui(dt, f, main, kabar, guntur, tenang) { let n=this.kunci||this.pola[0][1]; if (!this.kunci) for (const [a,j] of this.pola) if (f>=a) n=j; if (n!==this.nama) { if (main&&TEKS[n]&&!(n==='gerimis'&&this.nama==='hujan')) kabar(TEKS[n],'info'); this.nama=n; }
    const G=JENIS[n], N=this.n; for (let i=0;i<7;i++) { const naik=G[i]>N[i], laju=i===3?(naik?.16:.035):i===2?.3:.2; N[i]+=(G[i]-N[i])*(1-Math.exp(-dt*laju*1.6)); }
    this.kilat=Math.max(0,this.kilat-dt*3.2); if (N[2]>.75&&main&&(this.tungguKilat-=dt)<0) { this.tungguKilat=7+Math.random()*12; if (!tenang) this.kilat=.7; guntur(); }
    this.pasang(); }
  pasang() { const [awan,gelap,hujan,basah,kabut,angin,pelangi]=this.n, c=this.e.cuaca, a=this.asal, {S,surya,langit}=this.d, kl=this.kilat*this.kilat, senja=c.kuat<2, q=gelap*(senja?.6:.92);
    U.uAtas.value.copy(a.atas).lerp(ABU.atas,q); U.uBawah.value.copy(a.bawah).lerp(ABU.bawah,q); U.uKabut.value.copy(a.kabut).lerp(ABU.kabut,q*.9); if (senja) for (const k of ['uAtas','uBawah','uKabut']) U[k].value.multiplyScalar(1-gelap*.42); U.uWS.value.copy(a.surya).lerp(ABU.surya,q).multiplyScalar(1-gelap*.72);
    U.uAwan.value=awan; U.uHujan.value=hujan; U.uBasah.value=basah; U.uAngin.value=angin; U.uPelangi.value=pelangi*(1-gelap); U.uKilat.value=kl; U.uGelap.value=gelap; U.uRim.value=(c.tinggi<25?.75:.4)*(1-gelap*.7);
    S.fog.color.copy(U.uKabut.value); const tebal=Math.max(kabut,hujan*.6); S.fog.near=lerp(95,28,tebal); S.fog.far=lerp(370,225,tebal)*(this.d.jauh?.()??1);
    surya.color.copy(a.surya).lerp(ABU.surya,q*.8); surya.intensity=c.kuat*(1-gelap*.86)+kl*2; langit.color.set(c.langit).lerp(_w.set(0xbccfd2),q*.6); langit.intensity=(senja?1.5:.8)*(1+gelap*1.1)+kl*3; S.environmentIntensity=(this.e.megah?1.5:1.25)*(1-gelap*.1);
    this.lampu=Math.min(1,this.malam*.8+gelap*.75); MAT.nyala.color.setScalar(.95+this.lampu*.95); U.uLampu.value=this.lampu; }
  warna() { const w=this.e.cuaca.warna, g=this.n[1], m=(a,b)=>a.map((q,i)=>lerp(q,b[i],g*.8)); return { bayang:m(w.bayang,[.93,1,1.06]), terang:m(w.terang,[.99,1.01,1.01]), sat:lerp(w.sat,1.06,g), kon:w.kon }; }
}
