// Bahan PBR dari foto-scan. Dua susun tekstur dipakai bersama oleh semua benda:
//   ubin (berulang): tD = warna, tP = normal (RG) + kekasaran (B)
//   unik (atlas)   : tA = warna + alfa,  tN = normal
import * as T from 'three';
import { RERATA } from './rerata.js';

// Nomor bahan. 16 = kaca (tanpa tekstur), jadi lapisan setelahnya bergeser satu.
export const B = { aspal:0, rumput:1, tanah:2, pasir:3, bata:4, plester:5, kayu:6, genteng:7, beton:8, kulit:9, ijuk:10, batu:11, seng:12, daun:13, jok:14, plastik:15, kaca:16, ubin:17, kering:18, merah:19, hutan:20, tebing:21, paving:22, bambu:23, tua:24, karat:25, retak:26, palem:27, kusam:28 };
export const JML = 28, UNIK = 14;
// Lebar satu ulangan dalam meter, dan kuatnya relief
export const UKURAN = [3.4,2.6,3.2,4,1.6,3,2,2.2,3.4,1.3,1.4,2.6,1.1,1.3,.34,.5,2,2.6,2.6,3,5,2,1.6,2,1.1,3.4,1.2,2.4], RELIEF = [.9,1,1,1,1,.8,.9,1.1,.8,1.2,1,1.2,1,1,.6,.0,.7,1,1,1,1.2,1,1,1,1,1,1,.9];
export { RERATA };
export const uTek = { tP:{value:null}, tD:{value:null}, tA:{value:null}, tN:{value:null}, uTek:{value:0} };

const gambar = u => new Promise(ya => new T.TextureLoader().load(u, t => { t.colorSpace=T.NoColorSpace; t.flipY=false; t.generateMipmaps=true; t.minFilter=T.LinearMipmapLinearFilter; ya(t); }, undefined, () => ya(null)));
// Salin gambar ke lapisan-lapisan satu susun tekstur (jadi satu bahan bisa memakai semuanya)
async function susun(R, n, u, alamat, dasar, lapor) {
  const rt=new T.WebGLArrayRenderTarget(u,u,n,{ type:T.UnsignedByteType, format:T.RGBAFormat, colorSpace:T.NoColorSpace, depthBuffer:false, generateMipmaps:true, minFilter:T.LinearMipmapLinearFilter, magFilter:T.LinearFilter, wrapS:T.RepeatWrapping, wrapT:T.RepeatWrapping, anisotropy:Math.min(8,R.capabilities.getMaxAnisotropy()) });
  const isi=await Promise.all(Array.from({length:n},(_,i)=>alamat(i)?gambar(alamat(i)).then(t=>{ lapor?.(); return t; }):null)), polos=new T.DataTexture(new Uint8Array(dasar),1,1); polos.needsUpdate=true;
  const m=new T.ShaderMaterial({ vertexShader:'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader:'varying vec2 v; uniform sampler2D t; void main(){ gl_FragColor=texture2D(t,v); }', uniforms:{ t:{value:polos} }, depthTest:false, depthWrite:false, toneMapped:false, blending:T.NoBlending }), q=new T.Mesh(new T.PlaneGeometry(2,2),m), s=new T.Scene(), k=new T.OrthographicCamera(-1,1,1,-1,0,1); q.frustumCulled=false; s.add(q); const lama=R.getRenderTarget();
  for (let i=0;i<n;i++) { rt.texture.generateMipmaps=i===n-1; m.uniforms.t.value=isi[i]||polos; R.setRenderTarget(rt,i); R.render(s,k); isi[i]?.dispose(); } R.setRenderTarget(lama); m.dispose(); q.geometry.dispose(); polos.dispose(); return rt.texture; }
export async function muatTekstur(R, besar, lapor) { const u=besar?1024:512, info=await fetch('aset/unik/isi.json').then(r=>r.json());
  const [d,p,a,n]=await Promise.all([susun(R,JML,u,i=>`aset/ubin/${u}-${i}d.webp`,[190,190,190,255],lapor),susun(R,JML,512,i=>`aset/ubin/512-${i}p.webp`,[128,128,200,255],lapor),susun(R,info.lapis,u,i=>`aset/unik/${u}-${i}d.webp`,[128,128,128,255],lapor),susun(R,info.lapis,u/2,i=>info.normal[i]?`aset/unik/${u}-${i}n.webp`:null,[128,128,255,255],lapor)]);
  uTek.tD.value=d; uTek.tP.value=p; uTek.tA.value=a; uTek.tN.value=n; uTek.uTek.value=1; }

// Tebak bahan dari warna cat model, supaya semua bangunan ikut dapat tekstur
const KAYU=new Set([0x5e4630,0x6b4426,0x6b4a30,0x4d3626,0x7e5532,0x8e5630,0x6d4a30,0x9a6b3f,0x7b5b3b,0x9b7547,0x59371f,0x7a4d2e,0xa8713f,0x4f8f8b,0xc99a55,0x9c5a30,0x8e3b22,0x7b5a3a,0xf0e2c0,0x9c6a3c]), ATAP=new Set([0xb4532f,0x9c4427,0xa84f2c,0x8e3f22,0xb5552d,0x7b5a42,0x9c4226]), IJUK=new Set([0x3b332f,0x57402e,0xb08a4a,0xc8762f]), BATA=new Set([0xc96a3c,0xb5673f,0xb86138]), SENG=new Set([0x6f757a,0x888e92,0x3a4046]), KACA=new Set([0x8fc3cf,0x7fb2c4,0x9cc4d6,0x4d5d68]), BATU=new Set([0x8f8b82,0xa39e93,0x8f877b,0x6e685f]), TANAH=new Set([0xa8623a,0x96542f]);
export function tebak(w, batang) { if (typeof w!=='number') return B.plastik; if (KACA.has(w)) return B.kaca; if (SENG.has(w)) return B.seng; if (ATAP.has(w)) return B.genteng; if (IJUK.has(w)) return B.ijuk; if (BATA.has(w)) return B.bata; if (BATU.has(w)) return B.batu; if (TANAH.has(w)) return B.tanah;
  const r=(w>>16&255)/255,g=(w>>8&255)/255,b=(w&255)/255,a=Math.max(r,g,b),i=Math.min(r,g,b),s=a?(a-i)/a:0; if (KAYU.has(w)||(r>g&&g>b&&s>.35&&a<.72&&g>r*.55)) return batang?B.kulit:B.kayu; if (a>.72&&s<.42) return B.plester; if (s<.24) return B.beton; return B.plastik; }
