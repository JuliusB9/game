// Langit, matahari, kabut berlapis, dan pencahayaan global. Semua material berbagi seragam (uniform) G.
import * as T from 'three';

export const G = {
  uInv: { value: new T.Matrix4() }, uMata: { value: new T.Vector3() }, uSurya: { value: new T.Vector3() },
  uWaktu: { value: 0 }, uKabut: { value: new T.Vector4(.0010, .00016, 10, 0) }, // rapat bawah, rapat umum, tinggi skala, dasar
  uDebu: { value: new T.Vector4(.60, .47, .34, 0) },                              // warna badai + kepekatan
  uCahaya: { value: null }, uAngin: { value: new T.Vector2(1, 0) }, uPemain: { value: new T.Vector3() },
  uHangat: { value: new T.Color(1.55, 1.02, .58) }, uDingin: { value: new T.Color(.40, .50, .66) },
};
export const pasang = s => Object.assign(s.uniforms, G);
T.Material.prototype.onBeforeCompile = function (s) { pasang(s); };

const C = T.ShaderChunk;
C.fog_pars_vertex = `varying vec3 vDunia; uniform mat4 uInv;`;
C.fog_vertex = `vDunia = ( uInv * mvPosition ).xyz;`;
export const FUNGSI_KABUT = `
uniform vec3 uMata, uSurya, uHangat, uDingin; uniform vec4 uKabut, uDebu; uniform float uWaktu;
vec3 warnaKabut( vec3 v ){
  float m = max( dot( v, uSurya ), 0. ), h = max( dot( normalize( v.xz ), normalize( uSurya.xz ) ), 0. );
  return mix( uDingin, uHangat*.62, .16 + .66*pow( h, 3. ) ) + uHangat*( .30*pow( m, 10. ) + .8*pow( m, 90. ) );
}
vec3 kabut( vec3 c, vec3 w ){
  vec3 r = w - uMata; float d = length( r ); vec3 v = r / max( d, .001 );
  float a = ( uMata.y - uKabut.w ) / uKabut.z, b = ( w.y - uKabut.w ) / uKabut.z, k = b - a;
  float t = abs( k ) < .001 ? exp( -a ) : ( exp( -a ) - exp( -b ) ) / k;
  float od = d * ( uKabut.x * min( t, 60. ) + uKabut.y );
  float f = 1. - exp( -od );
  c = mix( c, warnaKabut( v ), f );
  float bd = 1. - exp( -max( d - 1.5, 0. ) * uDebu.w );
  return mix( c, uDebu.rgb * ( .55 + .75*pow( max( dot( v, uSurya ), 0. ), 4. ) ), bd );
}`;
C.fog_pars_fragment = `varying vec3 vDunia; uniform sampler2D uCahaya;` + FUNGSI_KABUT + `
vec3 cahayaMedan(){ vec2 u = ( vDunia.xz - vec2( -1024., -1174. ) ) / 2048.; vec3 t = texture2D( uCahaya, u ).rgb; vec2 e = step( abs( u - .5 ), vec2( .498 ) );
  return mix( vec3( 0., 1., 0. ), t, e.x*e.y ); }
float suryaMedan(){ float h = cahayaMedan().r*.6; return smoothstep( -.02, .035, uSurya.y/length( uSurya.xz ) - h ); }`;
C.fog_fragment = `gl_FragColor.rgb = kabut( gl_FragColor.rgb, vDunia );`;
C.lights_fragment_begin = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',
  'getDirectionalLightInfo( directionalLight, directLight );\n#ifdef USE_FOG\n directLight.color *= suryaMedan();\n#endif\n');
// kabut harus dideklarasi sebelum cahaya memakainya
for (const n of ['standard', 'physical', 'lambert', 'phong']) {
  const S = T.ShaderLib[n]; if (!S) continue;
  S.fragmentShader = S.fragmentShader.replace('#include <fog_pars_fragment>', '').replace('#include <common>', '#include <common>\n#ifdef USE_FOG\n#include <fog_pars_fragment>\n#endif\n');
  S.vertexShader = S.vertexShader.replace('#include <fog_pars_vertex>', '#ifdef USE_FOG\n#include <fog_pars_vertex>\n#endif').replace('#include <fog_vertex>', '#ifdef USE_FOG\n#include <fog_vertex>\n#endif');
  S.fragmentShader = S.fragmentShader.replace('#include <fog_fragment>', '#ifdef USE_FOG\n#include <fog_fragment>\n#endif');
}

export function buatSuasana(scene, renderer, data, texLangit, surya2, b64) {
  const el = 12.5 * Math.PI / 180, S = new T.Vector3(surya2[0] * Math.cos(el), Math.sin(el), surya2[1] * Math.cos(el));
  G.uSurya.value.copy(S); scene.fog = new T.Fog(0xffffff, 1, 9e4);
  // putar langit supaya matahari HDRI jatuh di arah matahari dunia
  const azH = (data.mx) * Math.PI * 2, az = Math.atan2(S.z, S.x), putar = azH - az;
  const m = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, depthTest: true, fog: false,
    uniforms: { ...G, t: { value: texLangit }, p: { value: putar }, elH: { value: data.el * Math.PI / 180 }, el: { value: el } },
    vertexShader: `varying vec3 v; void main(){ v = position; vec4 q = projectionMatrix * mat4( mat3( modelViewMatrix ) ) * vec4( position, 1. ); gl_Position = q.xyww; }`,
    fragmentShader: `varying vec3 v; uniform sampler2D t; uniform float p, elH, el;` + FUNGSI_KABUT + `
    void main(){ vec3 d = normalize( v ); float e = asin( clamp( d.y, -1., 1. ) );
      float es = e < el ? e*elH/el : elH + ( e - el )*( 1.5708 - elH )/( 1.5708 - el );
      float a = atan( d.z, d.x ) + p; vec2 u = vec2( fract( a/6.28318 ), 1. - ( 1.5708 - max( es, .012 ) )/( 95.*.0174533 ) );
      vec3 q = textureLod( t, u, 0. ).rgb; q *= q; vec3 c = 2.*q/max( 1. - q, .012 );
      float m = max( dot( d, uSurya ), 0. );
      c = mix( vec3( dot( c, vec3( .3, .55, .15 ) ) ), c, 1.12 ) * vec3( 1.03, 1., .97 );
      c += uHangat*( 26.*smoothstep( .99965, .99985, m ) + 1.3*pow( m, 700. ) + .16*pow( m, 36. ) );
      float f = exp( -max( d.y, 0. )*11. )*.86; c = mix( c, warnaKabut( d ), f*step( 0., d.y ) + step( d.y, 0. ) );
      float bd = clamp( uDebu.w*70., 0., .97 ); c = mix( c, uDebu.rgb*( .55 + .75*pow( m, 4. ) ), bd );
      gl_FragColor = vec4( c, 1. ); }`,
  });
  const kubah = new T.Mesh(new T.SphereGeometry(10, 48, 32), m); kubah.frustumCulled = false; kubah.renderOrder = 5; scene.add(kubah);
  // pencahayaan sekitar dari HDRI
  const src = new Float32Array(b64(data.d)), w = data.w, h = data.h, d = new Float32Array(w * h * 4), geser = Math.round((putar / (2 * Math.PI)) * w);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // three: u = atan2(z,x)/2pi + .5
    const sx = ((x + geser + w / 2) % w + w) % w, i = (y * w + sx) * 3, o = ((h - 1 - y) * w + x) * 4;
    d[o] = src[i]; d[o + 1] = src[i + 1]; d[o + 2] = src[i + 2]; d[o + 3] = 1;
  }
  const et = new T.DataTexture(d, w, h, T.RGBAFormat, T.FloatType); et.mapping = T.EquirectangularReflectionMapping; et.minFilter = et.magFilter = T.LinearFilter; et.needsUpdate = true;
  const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(et).texture; scene.environmentIntensity = 1.0; pm.dispose();
  const L = new T.DirectionalLight(new T.Color(1, .70, .42), 15); scene.add(L, L.target);
  L.castShadow = true; const c = L.shadow.camera; c.near = 1; c.far = 260; L.shadow.bias = -.0004; L.shadow.normalBias = .045; L.shadow.radius = 2.2;
  const px = new T.Vector3(), rt = new T.Vector3(), up = new T.Vector3();
  return {
    cahaya: L, S, kubah,
    ikut(p, R) { // jepret ke texel supaya bayangan tidak bergetar
      if (c.right !== R) { c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.updateProjectionMatrix(); }
      const t = 2 * R / L.shadow.mapSize.x; rt.set(0, 1, 0).cross(S).normalize(); up.copy(S).cross(rt).normalize();
      const a = Math.round(p.dot(rt) / t) * t, b = Math.round(p.dot(up) / t) * t, e = p.dot(S);
      px.copy(rt).multiplyScalar(a).addScaledVector(up, b).addScaledVector(S, e);
      L.target.position.copy(px); L.position.copy(px).addScaledVector(S, 130); L.target.updateMatrixWorld();
    },
  };
}
