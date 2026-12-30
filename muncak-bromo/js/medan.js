// Medan: peta tinggi hasil erosi, pita jalur beresolusi tinggi, tangga, dan material tanah berlapis.
import * as T from 'three';
import { G, pasang } from './suasana.js';

// ---- derau murah untuk CPU
const P = new Uint8Array(512); { let s = 1234567; for (let i = 0; i < 256; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; P[i] = P[i + 256] = s >> 16 & 255; } }
export function derau(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const g = (a, b) => P[P[a & 255] + (b & 255)] / 255;
  return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v;
}
export const halus = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const campur = (a, b, t) => a + (b - a) * t;

// retakan lahar yang harus dilompati: s = posisi di jalur, l = lebar
export const RETAK = [
  { s: 436, l: 1.7, m: .10 }, { s: 527, l: 2.0, m: -.14 }, { s: 655, l: 2.2, m: .08 }, { s: 742, l: 1.9, m: -.10 },
  { s: 838, l: 1.8, m: .06 }, { s: 905, l: 2.1, m: -.05 }, { s: 978, l: 1.8, m: .05 },
];
const KOLOM = (() => { const a = [0, .35, .7, 1.05, 1.4, 1.8, 2.2, 2.7, 3.3, 4, 5, 6.2, 7.6, 9.5, 12, 15, 19, 24, 30]; return [...a.slice(1).reverse().map(x => -x), ...a]; })();
export const LANGKAH = 250;

export function buatMedan(scene, d, tek, mutu, b64) {
  const urai = q => { const a = new Uint16Array(b64(q.h)), f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = a[i] / 32 - 60; return f; };
  const I = d.inti, n = I.n, sel = I.sel, H = urai(I), J = d.jalur, N = J.x.length - 1, M = d.tanda;
  const dasar = (x, z) => {
    const a = Math.min(n - 1.001, Math.max(0, (x - I.x0) / sel)), b = Math.min(n - 1.001, Math.max(0, (z - I.z0) / sel)), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * n + i;
    return (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + n] * (1 - u) + H[k + n + 1] * u) * v;
  };
  // ---- kerangka jalur
  const tx = new Float32Array(N + 1), tz = new Float32Array(N + 1), kr = new Float32Array(N + 1);
  for (let i = 0; i <= N; i++) { const a = Math.max(0, i - 3), b = Math.min(N, i + 3), x = J.x[b] - J.x[a], z = J.z[b] - J.z[a], l = Math.hypot(x, z); tx[i] = x / l; tz[i] = z / l; }
  for (let i = 1; i < N; i++) kr[i] = (tx[i - 1] * tz[i + 1] - tz[i - 1] * tx[i + 1]) / 2;
  const kerangka = (s, o = {}) => {
    const q = Math.min(N - .001, Math.max(0, s)), i = q | 0, f = q - i, e = s - q; let a = campur(tx[i], tx[i + 1], f), b = campur(tz[i], tz[i + 1], f); const l = Math.hypot(a, b); a /= l; b /= l;
    o.x = campur(J.x[i], J.x[i + 1], f) + a * e; o.z = campur(J.z[i], J.z[i + 1], f) + b * e; o.tx = a; o.tz = b; o.nx = -b; o.nz = a; o.k = campur(kr[i], kr[i + 1], f); return o;
  };
  const F = {}, titik = (s, dd, o = {}) => { kerangka(s, F); o.x = F.x + F.nx * dd; o.z = F.z + F.nz * dd; o.tx = F.tx; o.tz = F.tz; return o; };
  // peta jarak ke jalur
  const jr = new Float32Array(n * n).fill(999), js = new Uint16Array(n * n), Rr = 23;
  for (let q = 0; q <= N; q++) {
    const ci = Math.round((J.x[q] - I.x0) / sel), cj = Math.round((J.z[q] - I.z0) / sel);
    for (let b = -Rr; b <= Rr; b++) for (let a = -Rr; a <= Rr; a++) { const i = ci + a, j = cj + b; if (i < 0 || j < 0 || i >= n || j >= n) continue; const l = Math.hypot(I.x0 + i * sel - J.x[q], I.z0 + j * sel - J.z[q]), k = j * n + i; if (l < jr[k]) { jr[k] = l; js[k] = q; } }
  }
  // luruskan lereng di koridor tangga supaya anak tangga tidak tertimbun
  { const sa = Math.floor(M.kakiTangga), sb = Math.ceil(M.puncakTangga) + 3, ya = J.y[sa], yb = J.y[sb]; for (let k = 0; k < H.length; k++) { const q = js[k]; if (jr[k] < 24 && q > sa && q < sb) H[k] += (campur(ya, yb, (q - sa) / (sb - sa)) - J.y[q]) * (1 - halus(4.5, 23, jr[k])); } }
  const dekat = (x, z) => { const i = Math.round((x - I.x0) / sel), j = Math.round((z - I.z0) / sel); if (i < 0 || j < 0 || i >= n || j >= n) return null; const k = j * n + i; return jr[k] > 900 ? null : { l: jr[k], s: js[k], d: (x - J.x[js[k]]) * -tz[js[k]] + (z - J.z[js[k]]) * tx[js[k]] }; };

  // ---- detail kecil di sekitar jalur
  const retakDalam = (s, dd) => { let h = 0; for (const r of RETAK) { if (Math.abs(s - r.s) > 9) continue; const c = r.s + r.m * dd + (derau(dd * .6 + r.s, 3.3) - .5) * .8, e = Math.abs(s - c), w = r.l * .5 * (1 + .25 * (derau(dd * .9, r.s) - .5)); h -= 1.7 * (1 - halus(w * .72, w * 1.12, e)) - .10 * (1 - halus(w, w + 1.3, e)); } return h * (1 - halus(16, 28, Math.abs(dd))); };
  const detail = (s, dd) => {
    const a = Math.abs(dd), pasir = halus(M.lantai - 60, M.lantai - 20, s), tepi = 1 - halus(20, 30, a); let h = 0;
    const jalan = 1 - halus(M.lantai - 55, M.lantai - 25, s);
    h += jalan * ((1 - halus(2.3, 2.9, a)) * (.05 - .012 * a) - halus(2.3, 3.4, a) * .06 + halus(2.6, 6, a) * (derau(s * .7, dd * .7) - .5) * .35);
    const lp = pasir * (1 - halus(M.kakiTangga - 170, M.kakiTangga - 120, s));
    for (const g of [-.82, .82, -2.9, -4.5]) { const e = Math.abs(dd - g - (derau(s * .05, g * 9) - .5) * 1.1); h -= lp * .085 * (1 - halus(.14, .34, e)); h += lp * .035 * (1 - halus(.0, .16, Math.abs(e - .38))); }
    h += pasir * ((derau(s * .33, dd * .33) - .5) * .22 * halus(.8, 4, a) + (derau(s * 1.7, dd * 1.7) - .5) * .05 + (derau(s * .11 + 7, dd * .11) - .5) * .9 * halus(4, 16, a));
    const tg = halus(M.kakiTangga - 3, M.kakiTangga, s) * (1 - halus(M.puncakTangga, M.puncakTangga + 3, s)); h -= tg * .80 * (1 - halus(2.6, 3.6, a)); h += tg * .35 * halus(2.8, 5, a);
    return h * tepi + retakDalam(s, dd);
  };
  const tinggiSD = (s, dd) => { titik(s, dd, F2); return dasar(F2.x, F2.z) + (Math.abs(dd) < 30 ? detail(s, dd) : 0); }, F2 = {};
  // tinggi pijakan: di tangga mengikuti anak tangga
  const L = M.puncakTangga - M.kakiTangga, y0 = tinggiSD(M.kakiTangga - .5, 0), y1 = tinggiSD(M.puncakTangga + 3.2, 0);
  const pijak = (s, dd, undak) => {
    if (s < M.kakiTangga || s > M.puncakTangga + 3 || Math.abs(dd) > 2.45) return tinggiSD(s, dd);
    const q = Math.min(1, (s - M.kakiTangga) / L); return campur(y0, y1, undak ? Math.min(1, Math.ceil(q * LANGKAH) / LANGKAH) : q);
  };
  const tinggi = (x, z) => { const q = dekat(x, z); let h = dasar(x, z); if (q && Math.abs(q.d) < 29 && q.l < 30) h += detail(q.s, q.d); return h; };

  // ---- material tanah
  const acakT = new Uint8Array(65536); { let a = 7; for (let i = 0; i < 65536; i++) { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; acakT[i] = a >>> 24; } }
  const tDr = new T.DataTexture(acakT, 256, 256, T.RedFormat); tDr.wrapS = tDr.wrapT = T.RepeatWrapping; tDr.minFilter = tDr.magFilter = T.LinearFilter; tDr.needsUpdate = true;
  const hemat = mutu.tanah < 2, uT = { tDr: { value: tDr }, tD: { value: tek.tD }, tN: { value: tek.tN }, mTopeng: { value: tek.topeng }, mNormal: { value: tek.normal }, uLantai: { value: M.lantai }, uTangga: { value: new T.Vector2(M.kakiTangga, M.puncakTangga) } };
  const mat = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 1 });
  mat.onBeforeCompile = s => {
    pasang(s); Object.assign(s.uniforms, uT);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 pita; varying vec3 vPita; varying vec3 vNo;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = pita.z > .5 ? normal : vec3( 0., 1., 0. ); vNo = objectNormal; vPita = pita;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform mediump sampler2DArray tD, tN; uniform sampler2D mTopeng, mNormal; uniform float uLantai; uniform vec2 uTangga; varying vec3 vPita, vNo;
      uniform sampler2D tDr; float dr( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f *= f*( 3. - 2.*f ); return textureLod( tDr, ( i + f + .5 )/256., 0. ).r; }
      float fbm( vec2 p ){ return dr( p )*.53 + dr( p*2.13 + 7. )*.28 + dr( p*4.4 + 3. )*.19; }
      vec3 gN; float gR, gAO;
${hemat ? `      float gJd; void lap( float id, float w, vec2 uv, vec2 dx, vec2 dy, float k, inout vec3 c, inout vec3 nr, inout float W ){ if( w < ${mutu.tanah ? '.04' : '.08'} ) return;
        float lx = length( dx ), ly = length( dy ), lod = .5*log2( max( lx*ly, 1e-12 ) ) + ${Math.log2(mutu.tekstur).toFixed(1)} + .3, far = clamp( lx*14., 0., 1. ); vec3 a = textureLod( tD, vec3( uv, id ), lod ).rgb;
        vec3 b = textureLod( tD, vec3( uv.yx*.173 + .37, id ), lod - 2.53 ).rgb; float lb = dot( b, vec3( .333 ) );
        a = mix( a*( .55 + lb*3.0 ), b, far*.35 ); float ww = w*( .35 + dot( a, vec3( .333 ) )*4.*k );
        float nk = 1. - smoothstep( ${mutu.tanah ? '40., 75.' : '18., 36.'}, gJd ); vec3 q = vec3( 0., 0., .5 ); if( nk > .0 ){ q = textureLod( tN, vec3( uv, id ), lod ).rgb; q.xy = ( q.xy*2. - 1. )*k*nk; q.z = mix( .5, q.z, nk ); }
        c += a*ww; nr += q*ww; W += ww; }` : `      void lap( float id, float w, vec2 uv, vec2 dx, vec2 dy, float k, inout vec3 c, inout vec3 nr, inout float W ){ if( w < .015 ) return;
        vec3 a = textureGrad( tD, vec3( uv, id ), dx, dy ).rgb; float far = clamp( length( dx )*14., 0., 1. );
        vec2 u2 = uv.yx*.173 + .37; vec3 b = textureGrad( tD, vec3( u2, id ), dx.yx*.173, dy.yx*.173 ).rgb; float lb = dot( b, vec3( .333 ) );
        a = mix( a*( .55 + lb*3.0 ), b, far*.35 ); float l = dot( a, vec3( .333 ) ); float ww = w*( .35 + l*4.*k );
        c += a*ww; vec3 q = textureGrad( tN, vec3( uv, id ), dx, dy ).rgb; q.xy = ( q.xy*2. - 1. )*k; nr += q*ww; W += ww; }`}`)
      .replace('#include <map_fragment>', `
      { vec3 w = vDunia; vec2 mu = ( w.xz - vec2( -1024., -1174. ) )/2048.; vec3 tp = texture2D( mTopeng, mu ).rgb; vec3 bn = texture2D( mNormal, mu + .25/1024. ).rgb; vec3 nb = normalize( vec3( bn.x*2. - 1., bn.z, bn.y*2. - 1. ) );
        float pt = vPita.z; vec3 nv = normalize( vNo ); float jd = length( w - uMata ); ${hemat ? 'gJd = jd;' : ''}
        nb = normalize( mix( nb, nv, pt*( 1. - smoothstep( 22., 30., abs( vPita.y ) ) ) ) );
        float n1 = fbm( w.xz*.045 ), n2 = fbm( w.xz*.31 ), n3 = fbm( w.xz*1.7 ); float sl = 1. - nb.y; float s = vPita.x, d = vPita.y;
        float wR = smoothstep( .16, .34, sl + ( n2 - .5 )*.14 ); float wG = tp.r*smoothstep( .28, .62, n2*.55 + n1*.35 + tp.r*.35 )*( 1. - wR*.75 ); float wK = clamp( smoothstep( .05, .16, sl + ( n2 - .5 )*.16 ) + tp.b*.55*smoothstep( .4, .7, n2 ) + smoothstep( .60, .74, n1 )*.55, 0., 1. );
        float jl = 0.;
        if( pt > .5 ){ float a = abs( d ); jl = ( 1. - smoothstep( 2.15, 2.55, a + ( n3 - .5 )*.7 + ( n2 - .5 )*.5 ) )*( 1. - smoothstep( uLantai - 62., uLantai - 34., s + ( n2 - .5 )*26. ) );
          float jk = 1. - smoothstep( 1.6, 4.4, a + ( n2 - .5 )*2.4 ); wG *= 1. - jk; wK = mix( wK, max( wK*.6, .25 + .5*smoothstep( .5, .7, n3 ) ), jk*step( uLantai, s ) ); wR *= 1. - jk*.5; }
        float w0 = max( 0., 1. - max( max( wR, wG ), wK*.85 ) ) + .04; w0 *= 1. - jl; wR *= 1. - jl; wG *= 1. - jl; wK *= ( 1. - jl )*( 1. - wR )*( 1. - wG );
        vec2 uv = w.xz*.42; vec2 uS = abs( nb.x ) > abs( nb.z ) ? w.zy : w.xy; vec2 ur = sl > .30 ? uS*.17 : w.xz*.17;
        vec2 gx = dFdx( w.xz ), gy = dFdy( w.xz ), rx = dFdx( uS ), ry = dFdy( uS ); vec2 qx = sl > .30 ? rx : gx, qy = sl > .30 ? ry : gy;
        vec3 c = vec3( 0. ), nr = vec3( 0. ); float W = 0.;
        lap( 0., w0, uv, gx*.42, gy*.42, 1., c, nr, W ); lap( 1., wK, uv*.62, gx*.26, gy*.26, 1.1, c, nr, W ); lap( 2., wR, ur, qx*.17, qy*.17, 1.3, c, nr, W );
        lap( 3., wG, uv*1.1, gx*.462, gy*.462, .9, c, nr, W ); lap( 4., jl, uv*.9, gx*.378, gy*.378, .55, c, nr, W );
        c /= W; nr /= W; 
        c *= .74 + .52*n1; c *= mix( 1., .72, tp.b*( 1. - jl )*( 1. - wG ) ); c = mix( c, c*vec3( 1.10, 1., .86 ), smoothstep( .45, .7, fbm( w.xz*.012 + 4. ) )*.6 );
        if( pt > .5 ){ float a = abs( d ); float ab = smoothstep( .46, .72, fbm( vec2( s*.21, d*.8 ) ) ); vec3 deb = vec3( .20, .185, .165 )*( .8 + n3*.45 );
          c = mix( c, deb, jl*( smoothstep( 1.1, 2.3, a )*.75 + ab*.45*smoothstep( .0, .6, a ) ) ); c = mix( c, c*.55, jl*( smoothstep( .66, .72, dr( vec2( s*1.3, d*2.1 ) ) )*.35 ) );
          float jj = ( 1. - smoothstep( .1, .34, min( abs( a - .82 + ( dr( vec2( s*.05, sign( d )*3. ) ) - .5 )*1.0 ), 9. ) ) )*step( uLantai - 30., s )*( 1. - smoothstep( uTangga.x - 170., uTangga.x - 130., s ) ); c *= 1. - jj*.22; nr.xy *= 1. - jj*.5; }
        diffuseColor.rgb = c; 
        vec3 tg = normalize( vec3( 1., 0., 0. ) - nb*nb.x ), bt = cross( tg, nb ); float kk = mix( 1.35, .55, smoothstep( 30., 260., jd ) );
        gN = normalize( nb + ( tg*nr.x - bt*nr.y )*kk ); gR = mix( clamp( nr.z*.6 + .42, .6, 1. ), .46 + nr.z*.28, jl ); 
        gAO = cahayaMedan().g; gAO = mix( gAO, min( 1., gAO + .12 ), pt ); if( pt > .5 ) gAO *= 1. - .55*smoothstep( .15, 1.3, ( w.y < -90. ? 1. : 0. ) ); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize( ( viewMatrix*vec4( gN, 0. ) ).xyz ); vec3 geometryNormalX = normal;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gAO; reflectedLight.indirectSpecular *= gAO*.6;');
  };
  mat.customProgramCacheKey = () => 'tanah';

  const grup = new T.Group(); scene.add(grup);
  const jadi = (pos, idx, extra = {}) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); for (const k in extra) g.setAttribute(k, new T.BufferAttribute(extra[k], 3)); g.setIndex(new T.BufferAttribute(idx, 1)); return g; };
  // petak dasar. Tiap petak punya beberapa kerapatan (indeks beda, titik sama); lod() memilih menurut jarak kamera
  const petakLod = [], idxLod = new Map(), indeks = (m, t) => { const kunci = m + ':' + t; let g = idxLod.get(kunci); if (!g) { const w = m + 3, c = [0]; for (let i = 0; i <= m; i += t) c.push(1 + i); c.push(m + 2); const a = new Uint32Array((c.length - 1) ** 2 * 6); let k = 0; for (let y = 0; y < c.length - 1; y++) for (let x = 0; x < c.length - 1; x++) { const p = c[y] * w + c[x], q = c[y] * w + c[x + 1], r = c[y + 1] * w + c[x], u = c[y + 1] * w + c[x + 1]; a[k++] = p; a[k++] = r; a[k++] = q; a[k++] = q; a[k++] = r; a[k++] = u; } idxLod.set(kunci, g = new T.BufferAttribute(a, 1)); } return g; };
  const jauhG = new Map();
  const S = 64, petak = 16;
  for (let cj = 0; cj < petak; cj++) for (let ci = 0; ci < petak; ci++) {
    let dm = 999; const mx = I.x0 + (ci + .5) * S * sel, mz = I.z0 + (cj + .5) * S * sel; for (let q = 0; q <= N; q += 12) dm = Math.min(dm, Math.max(Math.abs(mx - J.x[q]), Math.abs(mz - J.z[q])) - 64);
    const st = dm < 90 ? 1 : dm < 420 ? 2 : 4, m = S / st, w = m + 3, pos = new Float32Array(w * w * 3); let k = 0;
    for (let b = -1; b <= m + 1; b++) for (let a = -1; a <= m + 1; a++) {
      const ka = Math.min(m, Math.max(0, a)), kb = Math.min(m, Math.max(0, b)), i = Math.min(n - 1, ci * S + ka * st), j = Math.min(n - 1, cj * S + kb * st), q = j * n + i;
      let y = H[q]; if (jr[q] < 29) y -= Math.min(5, (29 - jr[q]) * 1.2); if (ka !== a || kb !== b) y -= st * 3;
      pos[k++] = I.x0 + i * sel; pos[k++] = y; pos[k++] = I.z0 + j * sel;
    }
    if (st === 4) { const n4 = (cj >> 2) * 4 + (ci >> 2); (jauhG.get(n4) || jauhG.set(n4, []).get(n4)).push([pos, w]); continue; }
    const nol = new Float32Array(w * w * 3), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('pita', new T.BufferAttribute(nol, 3)); g.setAttribute('normal', new T.BufferAttribute(nol, 3)); g.setIndex(indeks(m, 1));
    const e = new T.Mesh(g, mat); e.receiveShadow = st === 1; e.castShadow = false; e.matrixAutoUpdate = false; grup.add(e); petakLod.push({ e, x: mx, z: mz, r: S * sel * .5, st, t: 1, pilih: t => indeks(m, t) });
  }
  for (const L of jauhG.values()) { let v = 0, n6 = 0; for (const [, w] of L) { v += w * w; n6 += (w - 1) * (w - 1) * 6; } const pos = new Float32Array(v * 3), nol = new Float32Array(v * 3), idx = new Uint32Array(n6); let o = 0, k = 0;
    for (const [p, w] of L) { pos.set(p, o * 3); for (let b = 0; b < w - 1; b++) for (let a = 0; a < w - 1; a++) { const q = o + b * w + a; idx[k++] = q; idx[k++] = q + w; idx[k++] = q + 1; idx[k++] = q + 1; idx[k++] = q + w; idx[k++] = q + w + 1; } o += w * w; }
    const e = new T.Mesh(jadi(pos, idx, { pita: nol, normal: nol }), mat); e.castShadow = e.receiveShadow = false; e.matrixAutoUpdate = false; grup.add(e); }
  // pita jalur
  const baris = []; for (let s = -6; s < N + 14;) { baris.push(s); let g = .6; for (const r of RETAK) if (Math.abs(s - r.s) < 2.6) g = .16; s += g; }
  const nk = KOLOM.length, blok = 72; const nor = (s, dd, o) => { const e = .12, a = tinggiSD(s + e, dd), b = tinggiSD(s - e, dd), c = tinggiSD(s, dd + e), f = tinggiSD(s, dd - e); kerangka(s, F); const gs = (a - b) / (2 * e), gd = (c - f) / (2 * e); o.x = -(F.tx * gs + F.nx * gd); o.y = 1; o.z = -(F.tz * gs + F.nz * gd); return o; }; const O = {}, NN = new T.Vector3();
  for (let b0 = 0; b0 < baris.length - 1; b0 += blok) {
    const b1 = Math.min(baris.length - 1, b0 + blok), nb = b1 - b0 + 1, pos = new Float32Array(nb * nk * 3), nr = new Float32Array(nb * nk * 3), pt = new Float32Array(nb * nk * 3), idx = new Uint32Array((nb - 1) * (nk - 1) * 6); let k = 0;
    for (let r = 0; r < nb; r++) for (let c = 0; c < nk; c++) { const s = baris[b0 + r], dd = KOLOM[c]; titik(s, dd, O); const y = dasar(O.x, O.z) + detail(s, dd) - (Math.abs(dd) > 29 ? 1.2 : 0); pos[k] = O.x; pos[k + 1] = y; pos[k + 2] = O.z; nor(s, dd, NN); NN.normalize(); nr[k] = NN.x; nr[k + 1] = NN.y; nr[k + 2] = NN.z; pt[k] = s; pt[k + 1] = dd; pt[k + 2] = 1; k += 3; }
    const barisLod = {}, susun = t => barisLod[t] ??= (() => { const R = []; for (let r = 0; r < nb - 1; r += t) R.push(r); R.push(nb - 1); const a = new Uint32Array((R.length - 1) * (nk - 1) * 6); let k = 0; for (let i = 0; i < R.length - 1; i++) for (let c = 0; c < nk - 1; c++) { const p = R[i] * nk + c, q = R[i + 1] * nk + c; a[k++] = p; a[k++] = p + 1; a[k++] = q; a[k++] = p + 1; a[k++] = q + 1; a[k++] = q; } return new T.BufferAttribute(a, 1); })(); idx.set(susun(1).array);
    const e = new T.Mesh(jadi(pos, idx, { pita: pt, normal: nr }), mat); e.receiveShadow = true; e.castShadow = true; e.matrixAutoUpdate = false; grup.add(e); const tg0 = (nk >> 1) * 3, p0 = tg0, p1 = (nb - 1) * nk * 3 + tg0; petakLod.push({ e, x: (pos[p0] + pos[p1]) / 2, z: (pos[p0 + 2] + pos[p1 + 2]) / 2, r: Math.hypot(pos[p0] - pos[p1], pos[p0 + 2] - pos[p1 + 2]) / 2 + 12, st: 1, t: 1, pilih: susun });
  }
  const lod = (x, z) => { const k = mutu.tanah === 2 ? 1.6 : mutu.tanah ? 1 : .75; for (const q of petakLod) { const j = Math.max(0, Math.hypot(q.x - x, q.z - z) - q.r) / k, b = q.t > 1 ? 8 : 0; let t = j < 70 - b ? 1 : j < 170 - b ? 2 : j < 420 - b ? 4 : 8; t = Math.max(1, t / q.st); if (t !== q.t) { q.t = t; q.e.geometry.setIndex(q.pilih(t)); } } };
  // ---- medan jauh (Semeru, Arjuno, dataran)
  const Q = d.jauh, HJ = urai(Q), qn = Q.n, st = mutu.jauh, m = Math.floor((qn - 1) / st) + 1, pos = new Float32Array(m * m * 3), idj = []; let k = 0;
  const dalam = (x, z) => x > I.x0 + 50 && x < I.x0 + 1996 && z > I.z0 + 50 && z < I.z0 + 1996;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const x = Q.x0 + i * st * Q.sel, z = Q.z0 + j * st * Q.sel; pos[k++] = x; pos[k++] = HJ[j * st * qn + i * st] - (dalam(x, z) ? 60 : 0) - 2; pos[k++] = z; }
  for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) { const q = j * m + i, x = pos[q * 3], z = pos[q * 3 + 2], e = st * Q.sel; if (dalam(x, z) && dalam(x + e, z + e)) continue; idj.push(q, q + m, q + 1, q + 1, q + m, q + m + 1); }
  const mj = new T.MeshStandardMaterial({ roughness: 1 }), uj = { tJ: { value: tek.jauh }, tD: { value: tek.tD } };
  mj.onBeforeCompile = s => { pasang(s); Object.assign(s.uniforms, uj);
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0., 1., 0. );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tJ; uniform mediump sampler2DArray tD; vec3 gN; float gH;')
      .replace('#include <map_fragment>', `{ vec2 u = ( vDunia.xz - vec2( ${Q.x0.toFixed(1)}, ${Q.z0.toFixed(1)} ) )/${(qn * Q.sel).toFixed(1)}; vec3 b = texture2D( tJ, u ).rgb; gN = normalize( vec3( b.x*2. - 1., .72, b.y*2. - 1. ) ); gH = b.z*.6; vec3 t = texture( tD, vec3( vDunia.xz*.004, 1. ) ).rgb; float l = t.g*4.;
        float t1 = smoothstep( 300., 720., vDunia.y ); vec3 hj = vec3( .050, .060, .026 )*( .5 + l ), ab = vec3( .150, .135, .120 )*( .5 + l*.7 ); diffuseColor.rgb = mix( hj, ab, clamp( t1 + smoothstep( .75, .5, gN.y )*.4, 0., 1. ) ); }`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize( ( viewMatrix*vec4( gN, 0. ) ).xyz );')
      .replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('directLight.color *= suryaMedan();', 'directLight.color *= smoothstep( -.02, .04, uSurya.y/length( uSurya.xz ) - gH );')); };
  mj.customProgramCacheKey = () => 'jauh';
  const jh = new T.Mesh(jadi(pos, new Uint32Array(idj)), mj); jh.frustumCulled = false; jh.matrixAutoUpdate = false; grup.add(jh);

  // ---- tangga beton
  const mb = new T.MeshStandardMaterial({ map: tek.beton, normalMap: tek.betonN, roughness: .92, color: 0xd8d2c8 });
  const petakUV = g => { const p = g.attributes.position, nn = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const a = Math.abs(nn.getX(i)), b = Math.abs(nn.getY(i)); u.setXY(i, (a > .5 ? p.getZ(i) : p.getX(i)) * .6, (b > .5 ? p.getZ(i) : p.getY(i)) * .6); } return g; };
  const lari = L / LANGKAH, naik = (y1 - y0) / LANGKAH, gb = petakUV(new T.BoxGeometry(4.7, naik + .5, lari + .10)), tg = new T.InstancedMesh(gb, mb, LANGKAH), O4 = new T.Object3D();
  for (let i = 0; i < LANGKAH; i++) { const s = M.kakiTangga + (i + .5) * lari; kerangka(s, F); O4.position.set(F.x, y0 + (i + 1) * naik - (naik + .5) / 2, F.z); O4.rotation.set(0, Math.atan2(F.tx, F.tz), 0); O4.updateMatrix(); tg.setMatrixAt(i, O4.matrix); const c = .82 + .3 * derau(i * 7.7, 1); tg.setColorAt(i, new T.Color(c, c, c * .98)); }
  tg.castShadow = tg.receiveShadow = true; tg.frustumCulled = false; grup.add(tg);
  // tembok samping miring + pagar tengah
  const pj = Math.hypot(L, y1 - y0);
  // ikuti lengkung jalur: tiap bagian dibentang antara dua titik
  const ruas = 30, bagian = (g, q, dy, mt) => { const im = new T.InstancedMesh(g, mt, ruas), a = {}, b = {}; for (let i = 0; i < ruas; i++) { const t0 = i / ruas, t1 = (i + 1) / ruas; titik(M.kakiTangga + t0 * L, q, a); titik(M.kakiTangga + t1 * L, q, b); const ya = campur(y0, y1, t0) + dy, yb = campur(y0, y1, t1) + dy, h = Math.hypot(b.x - a.x, b.z - a.z); O4.position.set((a.x + b.x) / 2, (ya + yb) / 2, (a.z + b.z) / 2); O4.rotation.order = 'YXZ'; O4.rotation.set(-Math.atan2(yb - ya, h), Math.atan2(b.x - a.x, b.z - a.z), 0); O4.scale.set(1, 1, Math.hypot(h, yb - ya) + .03); O4.updateMatrix(); im.setMatrixAt(i, O4.matrix); } O4.scale.set(1, 1, 1); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; grup.add(im); };
  const dinding = petakUV(new T.BoxGeometry(.32, 1.1, pj / ruas)).scale(1, 1, ruas / pj); for (const q of [-2.5, 2.5]) bagian(dinding, q, .02, mb);
  const cat = new T.MeshStandardMaterial({ color: 0x8c7a4e, roughness: .55, metalness: .3 }); const pipa = new T.CylinderGeometry(.03, .03, 1, 8).rotateX(Math.PI / 2);
  bagian(pipa, 0, 1.0, cat); bagian(pipa, 0, .58, cat); for (const q of [-2.5, 2.5]) bagian(pipa, q, 1.28, cat);
  // pelataran di ujung atas
  { const g = petakUV(new T.BoxGeometry(5.0, 3.2, 3.5)), e = new T.Mesh(g, mb); kerangka(M.puncakTangga + 1.7, F); e.position.set(F.x, y1 - 1.6, F.z); e.rotation.y = Math.atan2(F.tx, F.tz); e.castShadow = e.receiveShadow = true; grup.add(e); }
  const tiang = []; for (let i = 0; i <= 46; i++) for (const q of [-2.5, 0, 2.5]) tiang.push([i / 46, q]);
  const im = new T.InstancedMesh(new T.CylinderGeometry(.028, .028, 1, 7).translate(0, .5, 0), cat, tiang.length); tiang.forEach(([t, q], i) => { const s = M.kakiTangga + t * L; titik(s, q, O); O4.rotation.set(0, 0, 0); O4.position.set(O.x, campur(y0, y1, t) + (q ? .3 : 0), O.z); O4.updateMatrix(); im.setMatrixAt(i, O4.matrix); }); im.castShadow = true; im.frustumCulled = false; grup.add(im);

  const setengah = s => s < M.lantai - 40 ? campur(3.6, 4.2, halus(0, 200, s)) : s < M.kakiTangga - 90 ? campur(4.2, 8.5, halus(M.lantai - 40, M.lantai + 30, s)) * campur(1, .5, halus(M.kakiTangga - 260, M.kakiTangga - 160, s)) : s < M.kakiTangga - 4 ? 3.9 : s < M.puncakTangga + 2 ? 2.15 : campur(2.0, 1.75, halus(M.puncakTangga, M.puncakTangga + 30, s));
  // topeng rumput di CPU
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(tek.topeng.image, 0, 0, 512, 512); const px = cx.getImageData(0, 0, 512, 512).data;
  const topeng = (x, z, c) => { const i = Math.floor((x - I.x0) / 4), j = Math.floor((z - I.z0) / 4); return i < 0 || j < 0 || i > 511 || j > 511 ? 0 : px[(j * 512 + i) * 4 + c] / 255; };
  return { lod, N, M, kerangka, titik, tinggiSD, pijak, tinggi, dasar, dekat, setengah, topeng, grup, mat, beton: mb, y0, y1, lari };
}
