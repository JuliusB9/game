// Hewan yang menyeberang. Langkah kaki dihitung tiap bingkai: telapak menempel di tanah lalu mengayun, jadi tidak meluncur.
import * as T from 'three';
import { Tubuh } from './armada.js';
import { noda } from './model.js';
import { ik2, posisi } from './tulang.js';
const BAYANG={ sapi:[.55,1.25], kambing:[.28,.6], ayam:[.17,.22], komodo:[.42,1.35], kasuari:[.42,.6] }, UKURAN={ sapi:[.92,1.06], kambing:[.88,1.08], ayam:[.9,1.12], komodo:[.95,1.1], kasuari:[.92,1.04] };
export const SATWA=Object.keys(BAYANG);
const halus=x=>x*x*(3-2*x), v=new T.Vector3(), k=new T.Vector3(), qa=new T.Quaternion(), qb=new T.Quaternion(), qx=new T.Quaternion(), X=new T.Vector3(1,0,0);
export function satwa(jenis) { const o=new Tubuh(jenis,undefined,0), n=o.n, D=o.m.satwa, sk=UKURAN[jenis][0]+Math.random()*(UKURAN[jenis][1]-UKURAN[jenis][0]), dalam=o.akar; dalam.scale.setScalar(sk); o.g.add(noda(...BAYANG[jenis])); o.g.updateMatrixWorld(true);
  const dp=D.kaki.length===2?.6:.64, kaki=D.kaki.map(q=>({ ...q, asal:posisi(n[q.c]).divideScalar(sk), s:Math.sign(posisi(n[q.c]).x) })), bd=n.badan.position.clone(), sd=Math.random()*9; let f=Math.random(), w=0, tl=0, lihat=0, tuju=0, ganti=0;
  return { g:o.g, buang:()=>o.buang(), gerak(dt, laju, t, lompat) { dt=Math.min(dt,.05); w+=(laju-w)*Math.min(1,dt*5); const L=D.langkah*(.75+.25*Math.min(1.6,w/1.2)), amp=Math.min(1,w/.45), P=Math.PI*2; f+=dt*w/(L*sk); tl=lompat>0?Math.sin(Math.min(1,lompat)*Math.PI):0; ganti-=dt; if (ganti<0) { ganti=1+Math.random()*2.5; tuju=(Math.random()-.5)*(w>.3?.35:1.1); } lihat+=(tuju-lihat)*Math.min(1,dt*2.2);
      const dua=kaki.length===2, bob=Math.cos(f*P*2)*amp, napas=Math.sin(t*1.8+sd);
      n.badan.position.copy(bd); n.badan.position.y+=-(.014+.01*bob)*amp*bd.y+napas*.0016; n.badan.rotation.set(tl*-.12+.012*Math.sin(f*P*2+.7)*amp,D.liuk?-.16*Math.sin(f*P)*amp:.02*Math.sin(f*P)*amp,.022*Math.sin(f*P)*amp); if (dua) n.badan.position.x+=Math.sin(f*P)*.012*amp;
      if (n.dada) n.dada.rotation.set(napas*.004,D.liuk?.3*Math.sin(f*P)*amp:-.025*Math.sin(f*P)*amp,0);
      const makan=w<.12?halus(Math.max(0,Math.min(1,Math.sin(t*.45+sd)*2.2-.6))):0;
      if (D.patuk) { const p=(f*2)%1, m=(p<.62?p/.62:1-(p-.62)/.38)*amp; n.leher.rotation.set(-.22*D.patuk*(m-.4)-makan*.9*(D.patuk>.9?1:.4)+tl*.2,lihat*.3,0); n.kepala.rotation.set(.22*D.patuk*(m-.4)+makan*.2,lihat*.7,0); }
      else { const a=(D.angguk||.02)*Math.sin(f*P*2+.4)*amp; n.leher.rotation.set(a-.02-makan*.55+tl*.18,lihat*.3+(D.liuk?-.22*Math.sin(f*P+.5)*amp:0),0); n.kepala.rotation.set(-a*.6-makan*.35,lihat*.45,.03*Math.sin(t*.7+sd)); }
      if (n.ekor1) { const a=D.liuk?.34*Math.sin(f*P-1.1)*amp:.16*Math.sin(t*1.5+sd)+(Math.sin(t*.6+sd)>.75?.4*Math.sin(t*6):0); if (jenis==='ayam') n.ekor1.rotation.set(.05*bob,0,0); else if (D.liuk) { n.ekor1.rotation.set(0,a,0); n.ekor2.rotation.set(0,.42*Math.sin(f*P-2.3)*amp+.05*Math.sin(t),0); } else { n.ekor1.rotation.set(.05*amp,0,a); n.ekor2.rotation.set(0,0,a*1.3+.08*Math.sin(t*2.1)); } }
      o.g.updateMatrixWorld(true); const M=dalam.matrixWorld; dalam.getWorldQuaternion(qa);
      for (const q of kaki) { const p=(f+q.fase)%1, jr=L*dp; let z,y=0,lk=0; if (p<dp) { z=(p/dp-.5)*jr; lk=p>dp*.8?-(p/dp-.8)*1.6:0; } else { const u=(p-dp)/(1-dp); z=(.5-halus(u))*jr; y=Math.sin(u*Math.PI)**1.1*D.angkat; lk=-Math.sin(Math.min(1,u*1.25)*Math.PI)*(dua?.75:.95)+.22*u*u; } // lk = lekuk telapak
        v.copy(q.asal); v.z+=z*amp; v.y+=y*amp+(lk<0?-lk*.02:0)+tl*.16*q.asal.y*3; if (D.liuk) v.x+=q.s*y*.6; k.set(q.samping?q.s*.7:0,q.samping?.9:.05,q.samping?(q.a.endsWith('d')?.4:-.4):q.kutub||-1); v.applyMatrix4(M); k.applyQuaternion(qa); ik2(n[q.a],n[q.b],n[q.c],v,k);
        const c=n[q.c]; c.parent.getWorldQuaternion(qb); c.quaternion.copy(qb.invert()).multiply(qa).multiply(qx.setFromAxisAngle(X,lk*amp-tl*.5)); c.updateMatrixWorld(true); } } }; }
