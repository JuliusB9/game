// Lensa: jalan ngeblur pas ngebut, sinar matahari nembus, dan cahaya bocor. Semua di satu lintasan layar, jadi HP masih kuat
import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GRAD, SURYA } from './bahan.js';

const vert = 'varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const frag = `
  #include <common>
  uniform sampler2D gambar, dalam, silau; uniform mat4 proyeksi, kamera; uniform vec3 laju, surya, suryaLayar; uniform vec2 dekatJauh, tokoh; uniform float waktu, sinar, kilau, rasio; varying vec2 q;
  float mundur(vec2 p){ float d = texture2D(dalam, p).r; return dekatJauh.x * dekatJauh.y / ((dekatJauh.y - dekatJauh.x) * d - dekatJauh.y); }
  vec3 lihat(vec2 p, float z){ vec3 v = vec3((p * 2. - 1. + vec2(proyeksi[2][0], proyeksi[2][1])) / vec2(proyeksi[0][0], proyeksi[1][1]) * -z, z); float j = max(0., -z - 8.); v.y += j * j * .00072; return v; }
  // Tokoh dan rombongan lari bareng kamera, jadi mereka tetap tajam
  bool diam(vec3 v){ vec3 w = (kamera * vec4(v, 1.)).xyz; return w.z > -1.1 && w.y > tokoh.y * step(w.z, 1.) + .035 && abs(w.x) < 3.7 && w.z < 12.; }
  float acak(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  #ifdef AKHIR
    uniform vec3 grad[3];
    uniform float toneMappingExposure;
  #endif
  void main(){
    float z = mundur(q), u = acak(gl_FragCoord.xy + mod(waktu * 60., 64.) * 5.588); vec3 v = lihat(q, z), c = texture2D(gambar, q).rgb;
    if (laju.x + laju.y + laju.z != 0. && z > -300. && !diam(v)) {
      vec3 b = v + laju; float j = max(0., -b.z - 8.); b.y -= j * j * .00072; b.z = min(b.z, -.2);
      vec2 p = (vec2(proyeksi[0][0], proyeksi[1][1]) * b.xy / -b.z - vec2(proyeksi[2][0], proyeksi[2][1])) * .5 + .5, g = (p - q); float l = length(g * vec2(rasio, 1.)); g *= min(1., .085 / max(l, 1e-5));
      if (l > .0012) { vec3 s = c; float n = 1.; for (int i = 0; i < KETUK; i++) { vec2 t = q + g * ((float(i) + u) / float(KETUK) - .5) * 1.; float zt = mundur(t); if (zt > z + .3 && diam(lihat(t, zt))) continue; s += texture2D(gambar, clamp(t, .001, .999)).rgb; n += 1.; } c = s / n; } }
    if (sinar > .01) { vec2 a = suryaLayar.xy - q; float n = 0.; vec2 h = a * min(1., .75 / length(a * vec2(rasio, 1.))); for (int i = 0; i < SINAR; i++) { vec2 t = q + h * (float(i) + u) / float(SINAR); vec2 e = step(vec2(0.), t) * step(t, vec2(1.)); n += (1. - (float(i) + .5) / float(SINAR) * .55) * step(.99995, texture2D(dalam, clamp(t, 0., 1.)).r) * mix(1., e.x * e.y, .4); }
      float d = length(a * vec2(rasio, 1.)); c += surya * sinar * (n / float(SINAR)) * (.55 * exp(-d * 2.6) + .5 * exp(-d * 9.)); }
    #ifdef KILAU
      c += texture2D(silau, q).rgb * kilau;
    #endif
    #ifdef AKHIR
      vec2 r = (q - .5) * vec2(min(rasio, 1.), 1.); c *= 1. - dot(r, r) * .55;
      gl_FragColor = vec4(ACESFilmicToneMapping(c), 1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb += (acak(gl_FragCoord.xy + 7. + fract(waktu) * 97.) - .5) * .022;
    #else
      gl_FragColor = vec4(c, 1.);
    #endif
  }`;

export function buatLensa(renderer, scene, cam, langit, calm) {
  const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, ...o }), A = rt({ samples: 4 }), B = rt(); A.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
  const U = { gambar: { value: A.texture }, dalam: { value: A.depthTexture }, silau: { value: null }, proyeksi: { value: cam.projectionMatrix }, kamera: { value: cam.matrixWorld }, laju: { value: new T.Vector3() }, surya: { value: new T.Color() }, suryaLayar: { value: new T.Vector3() }, dekatJauh: { value: new T.Vector2(cam.near, cam.far) }, tokoh: { value: new T.Vector2() }, waktu: { value: 0 }, sinar: { value: 0 }, kilau: { value: 0 }, rasio: { value: 1 }, grad: { value: GRAD }, toneMappingExposure: { value: 1 } };
  const aces = T.ShaderChunk.tonemapping_pars_fragment.replace(/#ifndef saturate[\s\S]*?#endif/, '').replace(/uniform float toneMappingExposure;|uniform vec3 grad\[3\];/g, '');
  const mat = d => new T.ShaderMaterial({ uniforms: U, defines: d, vertexShader: vert, fragmentShader: d.AKHIR !== undefined ? frag.replace('  void main(){', aces + '\n  void main(){') : frag, depthTest: false, depthWrite: false, toneMapped: false });
  const berat = new FullScreenQuad(mat({ KETUK: 10, SINAR: 18 })), ringan = new FullScreenQuad(mat({ KETUK: 6, SINAR: 8, AKHIR: '' })), tutup = new FullScreenQuad(new T.ShaderMaterial({ uniforms: { ...U, gambar: { value: B.texture } }, vertexShader: vert, depthTest: false, depthWrite: false, toneMapped: false, fragmentShader: frag.replace('  void main(){', aces + '\n  void main(){'), defines: { KETUK: 1, SINAR: 1, AKHIR: '', AKHIRSAJA: '' } }));
  tutup.material.fragmentShader = `#include <common>\nuniform sampler2D gambar; uniform float waktu, rasio, toneMappingExposure; uniform vec3 grad[3]; varying vec2 q; ${aces}
    float acak(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
    void main(){ vec2 r = (q - .5) * vec2(min(rasio, 1.), 1.); vec3 c = texture2D(gambar, q).rgb * (1. - dot(r, r) * .6); gl_FragColor = vec4(ACESFilmicToneMapping(c), 1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb += (acak(gl_FragCoord.xy + 7. + fract(waktu) * 97.) - .5) * .025; }`;
  const bloom = new UnrealBloomPass(new T.Vector2(256, 256), .2, .55, .95), v = new T.Vector3(), m3 = new T.Matrix3();
  return {
    ukur(w, h, tinggi) { A.setSize(w, h); A.samples = tinggi ? 4 : 2; A.dispose(); B.setSize(tinggi ? w : 4, tinggi ? h : 4); if (tinggi) bloom.setSize(w, h); U.rasio.value = w / h },
    // kencang: seberapa jauh kota bergeser selama rana kebuka (meter)
    gambar(tinggi, waktu, kencang, x, y) {
      U.waktu.value = waktu; U.tokoh.value.set(x, y); cam.updateMatrixWorld(); m3.setFromMatrix4(cam.matrixWorldInverse); U.laju.value.set(0, 0, calm ? 0 : -kencang).applyMatrix3(m3); U.toneMappingExposure.value = renderer.toneMappingExposure;
      v.copy(SURYA.arah).transformDirection(cam.matrixWorldInverse); const depan = -v.z; v.multiplyScalar(800).applyMatrix4(cam.projectionMatrix); U.suryaLayar.value.set(v.x * .5 + .5, v.y * .5 + .5, 0); U.surya.value.copy(SURYA.warna); U.sinar.value = SURYA.sinar * T.MathUtils.smoothstep(depan, .05, .6);
      renderer.setRenderTarget(A); renderer.render(scene, cam);
      if (!tinggi) { renderer.setRenderTarget(null); ringan.render(renderer); return }
      renderer.setRenderTarget(B); berat.render(renderer); bloom.strength = .12 + langit.malam * .4; bloom.render(renderer, null, B, 0, false); renderer.setRenderTarget(null); tutup.render(renderer);
    },
  };
}
