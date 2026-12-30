// Asap kawah, debu, badai pasir: papan menghadap kamera dengan puf yang sudah dihitung cahayanya dari 3 arah.
import * as T from 'three';
import { G, pasang } from './suasana.js';

export function buatPartikel(scene, tex, maks) {
  const g = new T.InstancedBufferGeometry(); const p = new T.PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position); g.setAttribute('uv', p.attributes.uv);
  const A = new Float32Array(maks * 4), B = new Float32Array(maks * 4), C = new Float32Array(maks * 4); const at = (n, a) => { const x = new T.InstancedBufferAttribute(a, 4); x.setUsage(T.DynamicDrawUsage); g.setAttribute(n, x); return x; }; const aA = at('aA', A), aB = at('aB', B), aC = at('aC', C);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...G, t: { value: tex }, uKK: { value: new T.Vector3() }, uAA: { value: new T.Vector3() }, uSC: { value: new T.Vector3() } }, vertexShader: `attribute vec4 aA, aB, aC; varying vec2 u; varying vec4 c; varying vec3 vDunia; varying float vr; varying float vp; varying vec2 vq; uniform vec3 uKK, uAA, uMata;
    void main(){ float r = aB.x, s = aA.w; vec2 q = position.xy; vec2 z = vec2( q.x*cos( r ) - q.y*sin( r ), q.x*sin( r ) + q.y*cos( r ) )*s; vDunia = aA.xyz + uKK*z.x + uAA*z.y; float n = aB.z; u = ( uv*.96 + .02 + vec2( mod( n, 2. ), floor( n*.5 ) ) )*.5; c = vec4( aC.rgb, aB.y ); vr = r; vp = aC.a; vq = position.xy; float d = distance( aA.xyz, uMata ); c.a *= smoothstep( .25, 1., d/max( s*.55, .3 ) ); gl_Position = projectionMatrix*viewMatrix*vec4( vDunia, 1. ); }`,
    fragmentShader: `varying vec2 u; varying vec4 c; varying vec3 vDunia; varying float vr, vp; varying vec2 vq; uniform sampler2D t; uniform vec3 uSC, uSurya, uMata, uHangat; uniform vec4 uKabut, uDebu; uniform float uWaktu; uniform vec3 uDingin;
      vec3 wk( vec3 v ){ float m = max( dot( v, uSurya ), 0. ), h = max( dot( normalize( v.xz ), normalize( uSurya.xz ) ), 0. ); return mix( uDingin, uHangat*.62, .16 + .66*pow( h, 3. ) ) + uHangat*( .55*pow( m, 10. ) + 1.5*pow( m, 90. ) ); }
      void main(){ vec4 q = texture2D( t, u ); float al = q.a*c.a*( 1. - smoothstep( .30, .49, length( vq ) ) ); if( al < .004 ) discard; vec2 l = uSC.xy; l = vec2( l.x*cos( vr ) + l.y*sin( vr ), -l.x*sin( vr ) + l.y*cos( vr ) ); float k = max( l.x, 0. )*q.g + max( -l.x, 0. )*q.r + max( l.y, 0. )*q.b + max( -l.y, 0. )*( 1. - q.b )*.5; k += max( uSC.z, 0. )*pow( 1. - q.a, 1.5 )*1.6 + max( -uSC.z, 0. )*.8;
        vec3 v = normalize( vDunia - uMata ); vec3 col = c.rgb*( vec3( 1., .72, .44 )*2.5*k*vp + vec3( .40, .47, .60 )*( .55 + .45*q.b ) );
        float d = distance( vDunia, uMata ); float f = 1. - exp( -d*uKabut.y*1.3 ); col = mix( col, wk( v ), f ); gl_FragColor = vec4( col, al ); }` });
  const e = new T.Mesh(g, m); e.frustumCulled = false; e.renderOrder = 10; scene.add(e);
  const L = [], bebas = []; for (let i = 0; i < maks; i++) bebas.push({ p: new T.Vector3(), v: new T.Vector3() });
  const kk = new T.Vector3(), aa = new T.Vector3(), dp = new T.Vector3();
  return {
    // o: {x,y,z, vx,vy,vz, u:umur, s0,s1, a:alfa, c:[r,g,b], pr:putar, seret, naik, sinar}
    sembur(o) { const n = bebas.pop(); if (!n) return; n.p.set(o.x, o.y, o.z); n.v.set(o.vx || 0, o.vy || 0, o.vz || 0); n.t = o.t || 0; n.u = o.u; n.s0 = o.s0; n.s1 = o.s1; n.a = o.a; n.c = o.c; n.r = Math.random() * 6.28; n.w = (Math.random() - .5) * (o.pr ?? .4); n.k = Math.random() * 4 | 0; n.f = o.seret || 0; n.n = o.sinar ?? 1; n.m = o.masuk || .12; L.push(n); },
    perbarui(dt, kam) {
      kk.setFromMatrixColumn(kam.matrixWorld, 0); aa.setFromMatrixColumn(kam.matrixWorld, 1); dp.setFromMatrixColumn(kam.matrixWorld, 2); m.uniforms.uKK.value.copy(kk); m.uniforms.uAA.value.copy(aa); m.uniforms.uSC.value.set(kk.dot(G.uSurya.value), aa.dot(G.uSurya.value), dp.dot(G.uSurya.value));
      for (let i = L.length - 1; i >= 0; i--) { const n = L[i]; n.t += dt; if (n.t > n.u) { L[i] = L[L.length - 1]; L.pop(); bebas.push(n); continue; } n.p.addScaledVector(n.v, dt); if (n.f) n.v.multiplyScalar(Math.exp(-n.f * dt)); n.r += n.w * dt; n.j = n.p.distanceToSquared(kam.position); }
      L.sort((x, y) => y.j - x.j);
      L.forEach((n, i) => { const f = n.t / n.u, j = i * 4; A[j] = n.p.x; A[j + 1] = n.p.y; A[j + 2] = n.p.z; A[j + 3] = n.s0 + (n.s1 - n.s0) * (1 - (1 - f) ** 1.6); B[j] = n.r; B[j + 1] = n.a * Math.min(1, f / n.m) * (1 - f) ** .8; B[j + 2] = n.k; C[j] = n.c[0]; C[j + 1] = n.c[1]; C[j + 2] = n.c[2]; C[j + 3] = n.n; });
      aA.needsUpdate = aB.needsUpdate = aC.needsUpdate = true; g.instanceCount = L.length;
    },
    get jumlah() { return L.length; },
  };
}
