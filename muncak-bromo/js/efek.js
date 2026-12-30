// Pascaproses: AO, bloom, berkas sinar, buram gerak, tone mapping dan gradasi warna film.
import * as T from 'three';
import { G } from './suasana.js';

const VS = `varying vec2 u; void main(){ u = uv; gl_Position = vec4( position.xy, 0., 1. ); }`;
const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), geo = new T.PlaneGeometry(2, 2);
const lulus = (fs, uni, def = {}) => {
  const m = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;\n' + fs, uniforms: uni, depthTest: false, depthWrite: false, defines: def, fog: false, toneMapped: false });
  const s = new T.Scene(), q = new T.Mesh(geo, m); q.frustumCulled = false; s.add(q); return { m, s, u: uni };
};
const v = x => ({ value: x });
const SEHAT = `vec3 sehat( vec3 c ){ return vec3( isnan( c.r ) || isinf( c.r ) ? 0. : c.r, isnan( c.g ) || isinf( c.g ) ? 0. : c.g, isnan( c.b ) || isinf( c.b ) ? 0. : c.b ); }\n`;
const DUNIA = `uniform sampler2D tK; uniform mat4 iVP; vec3 dunia( vec2 q, float z ){ vec4 p = iVP*vec4( vec3( q, z )*2. - 1., 1. ); return p.xyz/p.w; }`;

export function buatEfek(r) {
  const hf = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
  let utama, ao1, ao2, sinar, rantai = [], W = 0, H = 0, mutu = null;
  const pAO = lulus(DUNIA + `uniform mat4 VP; uniform vec3 mata; uniform vec2 px;
    float h( vec2 p ){ return fract( 52.9829189*fract( dot( p, vec2( .06711056, .00583715 ) ) ) ); }
    void main(){ float z = texture2D( tK, u ).r; if( z > .99999 ){ gl_FragColor = vec4( 1. ); return; }
      vec3 p = dunia( u, z ); vec2 e = px*1.; vec3 a = dunia( u + vec2( e.x, 0. ), texture2D( tK, u + vec2( e.x, 0. ) ).r ) - p, b = dunia( u + vec2( 0., e.y ), texture2D( tK, u + vec2( 0., e.y ) ).r ) - p;
      vec3 a2 = p - dunia( u - vec2( e.x, 0. ), texture2D( tK, u - vec2( e.x, 0. ) ).r ), b2 = p - dunia( u - vec2( 0., e.y ), texture2D( tK, u - vec2( 0., e.y ) ).r );
      if( dot( a2, a2 ) < dot( a, a ) ) a = a2; if( dot( b2, b2 ) < dot( b, b ) ) b = b2;
      vec3 n = normalize( cross( a, b ) ); float d = distance( p, mata ); if( dot( n, mata - p ) < 0. ) n = -n;
      float R = clamp( d*.09, .28, 1.6 ), o = 0., r0 = h( gl_FragCoord.xy )*6.283;
      for( int i = 0; i < 10; i++ ){ float f = ( float( i ) + .5 )/10., t = r0 + float( i )*2.39996, y = 1. - f*.9; float q = sqrt( 1. - y*y );
        vec3 s = vec3( cos( t )*q, y, sin( t )*q ); vec3 tx = normalize( abs( n.y ) < .9 ? cross( n, vec3( 0., 1., 0. ) ) : cross( n, vec3( 1., 0., 0. ) ) ), ty = cross( n, tx );
        vec3 w = p + n*.02*d*.2 + ( tx*s.x + n*s.y + ty*s.z )*R*( .15 + .85*f ); vec4 c = VP*vec4( w, 1. ); vec2 k = c.xy/c.w*.5 + .5;
        float zs = texture2D( tK, k ).r; vec3 ps = dunia( k, zs ); float ds = distance( ps, mata ), dw = distance( w, mata );
        o += step( ds, dw - .01*d*.3 )*smoothstep( R*2.2, R*.4, dw - ds ); }
      float ha = pow( max( 1. - o/10., 0. ), 1.7 ); if( isnan( ha ) || isnan( d ) || isinf( d ) ){ ha = 1.; d = 1.; } gl_FragColor = vec4( ha, d*.001, 0., 1. ); }`, { tK: v(null), iVP: v(null), VP: v(null), mata: G.uMata, px: v(new T.Vector2()) });
  const pAOb = lulus(`uniform sampler2D t; uniform vec2 px; void main(){ vec2 c = texture2D( t, u ).rg; float s = 0., w = 0.;
      for( int x = -2; x <= 1; x++ ) for( int y = -2; y <= 1; y++ ){ vec2 q = texture2D( t, u + ( vec2( x, y ) + .5 )*px ).rg; float k = exp( -abs( q.g - c.g )/( c.g*.04 + .00002 ) ) + .0001; s += q.r*k; w += k; }
      gl_FragColor = vec4( s/w, c.g, 0., 1. ); }`, { t: v(null), px: v(new T.Vector2()) });
  const pTurun = lulus(SEHAT + `uniform sampler2D t; uniform vec2 px; uniform float awal; vec3 s( vec2 o ){ vec3 c = texture2D( t, u + o*px ).rgb; if( awal > .5 ){ c = clamp( sehat( c ), 0., 24. ); float l = max( c.r, max( c.g, c.b ) ); c *= smoothstep( .75, 2.2, l ); c /= 1. + l*.05; } return c; }
      void main(){ vec3 c = s( vec2( 0. ) )*4. + s( vec2( -1., -1. ) ) + s( vec2( 1., -1. ) ) + s( vec2( -1., 1. ) ) + s( vec2( 1., 1. ) ); gl_FragColor = vec4( c/8., 1. ); }`, { t: v(null), px: v(new T.Vector2()), awal: v(0) });
  const pNaik = lulus(`uniform sampler2D t, b; uniform vec2 px; void main(){ vec3 c = vec3( 0. ); for( int i = 0; i < 8; i++ ){ float a = float( i )*.7854; c += texture2D( t, u + vec2( cos( a ), sin( a ) )*px*1.6 ).rgb; } gl_FragColor = vec4( texture2D( b, u ).rgb + c/8.*.92, 1. ); }`, { t: v(null), b: v(null), px: v(new T.Vector2()) });
  const pSinar = lulus(SEHAT + `uniform sampler2D tK, tC; uniform vec2 pusat; uniform float kuat; float h( vec2 p ){ return fract( 52.9829189*fract( dot( p, vec2( .06711056, .00583715 ) ) ) ); }
      void main(){ if( kuat < .001 ){ gl_FragColor = vec4( 0. ); return; } vec2 d = ( pusat - u )/22.; vec2 q = u + d*h( gl_FragCoord.xy ); float w = 1.; vec3 s = vec3( 0. );
      for( int i = 0; i < 22; i++ ){ float z = step( .99999, texture2D( tK, q ).r ); s += z*clamp( sehat( texture2D( tC, q ).rgb ), 0., 6. )*w*smoothstep( .75, .0, distance( q, pusat ) ); w *= .955; q += d; } gl_FragColor = vec4( s/22.*kuat, 1. ); }`, { tK: v(null), tC: v(null), pusat: v(new T.Vector2()), kuat: v(0) });
  const pAkhir = lulus(SEHAT + DUNIA + `uniform sampler2D tC, tA, tB, tS; uniform mat4 VPl; uniform vec3 mata, pemain; uniform vec2 px; uniform float waktu, gerak, laju, sakit, gelap, adaAO, buka;
      float h( vec2 p ){ p = fract( p*vec2( 123.34, 456.21 ) ); p += dot( p, p + 45.32 ); return fract( p.x*p.y ); }
      vec3 film( vec3 x ){ // kurva film lembut (Hable-ACES campuran) + tahan jenuh
        const mat3 A = mat3( .59719, .07600, .02840, .35458, .90834, .13383, .04823, .01566, .83777 ), B = mat3( 1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602 );
        x = A*x; x = ( x*( x + .0245786 ) - .000090537 )/( x*( .983729*x + .4329510 ) + .238081 ); return clamp( B*x, 0., 1. ); }
      void main(){ float z = texture2D( tK, u ).r; vec3 w = dunia( u, z ); vec4 l = VPl*vec4( w, 1. ); vec2 vel = ( u - ( l.xy/l.w*.5 + .5 ) )*gerak; float lp = length( vel ); vel *= min( 1., .045/max( lp, 1e-5 ) );
        vec2 rd = ( u - .5 )*laju*dot( u - .5, u - .5 ); vel += rd;
        vec3 q = w - pemain; float orang = 1. - smoothstep( .75, 1.25, length( q.xz ) + max( abs( q.y - .95 ) - 1., 0. ) ); orang *= smoothstep( .01, .10, q.y ); vel *= 1. - orang;
        vec3 c = vec3( 0. ); float j = h( u*917. + waktu ), n = 0.;
        for( int i = 0; i < 7; i++ ){ vec2 k = u + vel*( ( float( i ) + j )/7. - .5 ); vec3 s = texture2D( tC, k ).rgb; c += clamp( sehat( s ), 0., 40. ); n += 1.; } c /= n;
        if( adaAO > .5 ){ float d = distance( w, mata ), a = texture2D( tA, u ).r; c *= mix( vec3( 1. ), vec3( a ) + ( 1. - a )*vec3( .10, .07, .05 ), ( 1. - smoothstep( 25., 90., d ) )*step( z, .99999 ) ); }
        c += texture2D( tB, u ).rgb*.052 + texture2D( tS, u ).rgb;
        vec2 e = ( u - .5 )*vec2( 1., .82 ); float vg = 1. - smoothstep( .28, .95, length( e )*1.25 )*.62; c *= vg;
        c *= buka; c = film( c*1.0 );
        float y = dot( c, vec3( .2126, .7152, .0722 ) ); c = mix( vec3( y ), c, 1.10 );
        c = mix( c, c*vec3( .90, .98, 1.10 ), ( 1. - smoothstep( 0., .45, y ) )*.55 ); c = mix( c, c*vec3( 1.05, 1.0, .92 ), smoothstep( .35, .95, y )*.6 );
        c = pow( clamp( c, 0., 1. ), vec3( 1./2.2 ) ); c = mix( c, c*c*( 3. - 2.*c ), .20 );
        c = mix( c, vec3( dot( c, vec3( .33 ) ) )*vec3( 1.05, .92, .86 ), sakit*.75 ); c *= 1. - sakit*.5*smoothstep( .2, .75, length( e ) );
        c += ( h( u*311. + waktu*1.7 ) - .5 )*.028; gl_FragColor = vec4( c*( 1. - gelap ), 1. ); }`,
    { tC: v(null), tA: v(null), tB: v(null), tS: v(null), tK: v(null), iVP: v(null), VPl: v(new T.Matrix4()), mata: G.uMata, pemain: G.uPemain, px: v(new T.Vector2()), waktu: v(0), gerak: v(.5), laju: v(0), sakit: v(0), gelap: v(0), adaAO: v(1), buka: v(1.0) });

  const VP = new T.Matrix4(), iVP = new T.Matrix4(), lalu = new T.Matrix4(), p = new T.Vector3(); let pertama = true;
  function ukur(w, h, m) {
    if (w === W && h === H && m === mutu) return; W = w; H = h; mutu = m;
    for (const t of [utama, ao1, ao2, sinar, ...rantai]) t?.dispose();
    utama = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: m.msaa, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    utama.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType);
    const a = m.ao ? 2 : 8; ao1 = new T.WebGLRenderTarget(w / a | 0, h / a | 0, hf); ao2 = ao1.clone(); sinar = new T.WebGLRenderTarget(w / 4 | 0, h / 4 | 0, hf);
    rantai = []; let x = w >> 1, y = h >> 1; for (let i = 0; i < 6 && x > 8 && y > 8; i++) { rantai.push(new T.WebGLRenderTarget(x, y, hf)); x >>= 1; y >>= 1; }
    rantai.naik = rantai.map(t => t.clone()); pertama = true;
  }
  const gambar = (l, t) => { r.setRenderTarget(t); r.render(l.s, cam); };
  return {
    ukur, akhir: pAkhir.u,
    render(scene, kam, waktu) {
      r.setRenderTarget(utama); r.render(scene, kam);
      VP.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse); iVP.copy(VP).invert(); if (pertama) { lalu.copy(VP); pertama = false; }
      const K = utama.depthTexture, C = utama.texture;
      if (mutu.ao) {
        pAO.u.tK.value = K; pAO.u.iVP.value = iVP; pAO.u.VP.value = VP; pAO.u.px.value.set(1 / W, 1 / H); gambar(pAO, ao1);
        pAOb.u.t.value = ao1.texture; pAOb.u.px.value.set(1 / ao1.width, 1 / ao1.height); gambar(pAOb, ao2);
      }
      let src = C, sw = W, sh = H;
      rantai.forEach((t, i) => { pTurun.u.t.value = src; pTurun.u.px.value.set(1 / sw, 1 / sh); pTurun.u.awal.value = i ? 0 : 1; gambar(pTurun, t); src = t.texture; sw = t.width; sh = t.height; });
      let at = rantai[rantai.length - 1];
      for (let i = rantai.length - 2; i >= 0; i--) { pNaik.u.t.value = at.texture; pNaik.u.b.value = rantai[i].texture; pNaik.u.px.value.set(1 / at.width, 1 / at.height); gambar(pNaik, rantai.naik[i]); at = rantai.naik[i]; }
      p.copy(kam.position).addScaledVector(G.uSurya.value, 1000).project(kam); const lihat = kam.getWorldDirection(new T.Vector3()).dot(G.uSurya.value);
      const tepi = Math.max(Math.abs(p.x), Math.abs(p.y));
      pSinar.u.pusat.value.set(p.x * .5 + .5, p.y * .5 + .5); pSinar.u.kuat.value = lihat > 0 ? .13 * Math.max(0, 1 - Math.max(0, tepi - .8) * 1.6) * (1 - Math.min(1, G.uDebu.value.w * 40)) : 0; pSinar.u.tK.value = K; pSinar.u.tC.value = C; gambar(pSinar, sinar);
      const U = pAkhir.u; U.tC.value = C; U.tK.value = K; U.iVP.value = iVP; U.VPl.value.copy(lalu); U.tA.value = ao2.texture; U.tB.value = at.texture; U.tS.value = sinar.texture; U.adaAO.value = mutu.ao ? 1 : 0; U.waktu.value = waktu % 10; U.px.value.set(1 / W, 1 / H);
      gambar(pAkhir, null); lalu.copy(VP);
    },
    potong() { pertama = true; }, lupa() { mutu = null; },
  };
}
