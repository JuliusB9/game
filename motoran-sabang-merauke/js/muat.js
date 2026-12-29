// Memuat model 3D hasil alat/panggang.mjs (aset/3d/*.json) jadi geometri siap gambar.
import * as T from 'three';
const kas = new Map(), jadi = new Map();
const biner = s => { const b=atob(s), u=new Uint8Array(b.length); for (let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return u.buffer; };
function urai(o) { const n=o.n, p=new Uint16Array(biner(o.p)), P=new Float32Array(n*3), u=new Int16Array(biner(o.u)), l=new Uint8Array(biner(o.l)), uv=new Float32Array(n*3); for (let i=0;i<n*3;i++) { const k=i%3; P[i]=o.min[k]+p[i]/65535*(o.max[k]-o.min[k]); } for (let i=0;i<n;i++) { uv[i*3]=u[i*2]*o.us; uv[i*3+1]=u[i*2+1]*o.us; uv[i*3+2]=l[i]; }
  const at={ position:new T.BufferAttribute(P,3), normal:new T.BufferAttribute(new Int8Array(biner(o.nr)),3,true), color:new T.BufferAttribute(new Uint8Array(biner(o.c)),3,true), uvb:new T.BufferAttribute(uv,3) }; const s=new Uint8Array(biner(o.s)), S=new Float32Array(n*4); for (let i=0;i<n*4;i++) S[i]=i%4===2?s[i]:s[i]/255; at.sifat=new T.BufferAttribute(S,4);
  if (o.r) { const r=new Int16Array(biner(o.r)); at.aPoros=new T.BufferAttribute(Float32Array.from(r,x=>x/8000),2); } if (o.a) at.angin=new T.BufferAttribute(new Uint8Array(biner(o.a)),1,true); if (o.j) { at.skinIndex=new T.BufferAttribute(new Uint8Array(biner(o.j)),4); at.skinWeight=new T.BufferAttribute(new Uint8Array(biner(o.w)),4,true); }
  const I=n<65536?Uint16Array:Uint32Array, g=k=>{ if (!o[k]) return null; const q=new T.BufferGeometry(); for (const a in at) q.setAttribute(a,at[a]); q.setIndex(new T.BufferAttribute(new I(biner(o[k])),1)); q.computeBoundingSphere(); q.computeBoundingBox(); q.userData.tetap=true; return q; };
  const klip={}; for (const k in o.klip||{}) { const c=o.klip[k]; klip[k]={ d:c.d, f:c.f, q:new Int16Array(biner(c.q)), p:new Float32Array(biner(c.p)) }; }
  return { dekat:g('i'), kaca:g('k'), jauh:g('f'), min:o.min, max:o.max, tulang:o.tulang, klip, satwa:o.satwa }; }
const coba = async (n,k=0) => { try { const r=await fetch(`aset/3d/${n}.json`); if (!r.ok) throw new Error(r.status); return urai(await r.json()); } catch (e) { if (k<2) { await new Promise(r=>setTimeout(r,500*(k+1))); return coba(n,k+1); } console.warn('model gagal dimuat',n,e); return null; } };
export const muat = n => { if (!kas.has(n)) kas.set(n,coba(n).then(m=>{ if (m) jadi.set(n,m); else kas.delete(n); return m; })); return kas.get(n); };
export const model = n => jadi.get(n);
export async function muatSemua(l, lapor) { let k=0; await Promise.all([...new Set(l)].map(n=>muat(n).then(()=>lapor?.(++k,l.length)))); }
