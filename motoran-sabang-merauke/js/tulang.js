// Kerangka: mengarahkan tulang dan IK dua ruas. Dipakai pengendara, pejalan kaki, hewan, dan alat pembuat model.
import * as T from 'three';
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),d=new T.Vector3(),e=new T.Vector3(),q=new T.Quaternion(),r=new T.Quaternion(),p=new T.Quaternion();
export const posisi = (o,v=new T.Vector3()) => v.setFromMatrixPosition(o.matrixWorld);
// Putar tulang sebesar q di ruang dunia
export function putarDunia(o, dq) { o.parent.getWorldQuaternion(p); o.getWorldQuaternion(r).premultiply(dq); o.quaternion.copy(p.invert()).multiply(r); o.updateMatrixWorld(true); }
export function arahkan(o, anak, arah) { b.copy(arah).normalize(); a.copy(posisi(anak,c)).sub(posisi(o,d)).normalize(); putarDunia(o,q.setFromUnitVectors(a,b)); }
// atas-bawah-ujung menuju titik tuju; siku/lutut condong ke arah "kutub"
export function ik2(o1, o2, o3, tuju, kutub) { const A=posisi(o1,new T.Vector3()),B=posisi(o2,new T.Vector3()),C=posisi(o3,new T.Vector3()), l1=A.distanceTo(B), l2=B.distanceTo(C), D=new T.Vector3().subVectors(tuju,A); let L=D.length(); D.divideScalar(L||1); L=Math.min(L,(l1+l2)*.9995); L=Math.max(L,Math.abs(l1-l2)*1.001);
  const x=(l1*l1-l2*l2+L*L)/(2*L), h=Math.sqrt(Math.max(0,l1*l1-x*x)), N=new T.Vector3().copy(kutub).addScaledVector(D,-kutub.dot(D)).normalize(), S=new T.Vector3().copy(D).multiplyScalar(x).addScaledVector(N,h); arahkan(o1,o2,S); e.copy(D).multiplyScalar(L).add(A).sub(posisi(o2,new T.Vector3())); arahkan(o2,o3,e.clone()); }
