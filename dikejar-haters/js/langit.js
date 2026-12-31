// Langit, matahari, dan putaran waktu: pagi, siang, sore, malam, balik ke pagi lagi
import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { clamp, lerp, smooth, rnd, G, GRAD, SURYA, SILAU, ARAH } from './bahan.js';

export const SEHARI = 180;                       // detik asli buat satu hari penuh di game
//        jam  langit atas  tengah     bawah/kabut  matahari   kuat hemi atas   hemi bawah  kuat env  malam cahaya
const JAM = [
  [0,    '#050b1e', '#0c1735', '#1b2647', '#9db8ff', .75, '#4c64a8', '#3a2f38', .85, .22, 1,   1.12],
  [4.6,  '#0a1430', '#27305e', '#5a4a72', '#9db8ff', .5,  '#5c6cae', '#40343c', .9,  .26, 1,   1.1],
  [5.9,  '#3a64a8', '#e79a86', '#ffc793', '#ffb27a', 1.3, '#a9b6de', '#80695a', 1.3, .5,  .35, 1.03],
  [7.2,  '#3f86d2', '#a9cfee', '#ffe3bd', '#ffdcae', 3.0, '#bcd6f4', '#94846c', 1.35, .72, 0,   1],
  [11.5, '#2f7fd6', '#8cc4f2', '#dcecf4', '#fff4e0', 3.7, '#c3def8', '#a09682', 1.45, .85, 0,   .95],
  [15.2, '#3b80c8', '#a7c9e4', '#f4e2c4', '#ffe6bd', 3.4, '#c0d4ea', '#a08c70', 1.35, .78, 0,   .97],
  [17.2, '#3f5f9e', '#e0a988', '#eec7a0', '#ffc58c', 3.3, '#a9b6d6', '#7d6a60', 1.15, .62,  .15, 1],
  [18.1, '#2b3266', '#c06a78', '#ee9a76', '#ff9058', 1.9, '#8c86b6', '#5e4c50', 1.1, .42, .6,  1.05],
  [18.9, '#141c42', '#453a72', '#7a4c70', '#9db8ff', .3,  '#6668a8', '#4a3a44', 1.0, .3,  1,   1.1],
  [20.5, '#050b1e', '#0c1735', '#1b2647', '#9db8ff', .75, '#4c64a8', '#3a2f38', .85, .22, 1,   1.12],
  [24,   '#050b1e', '#0c1735', '#1b2647', '#9db8ff', .75, '#4c64a8', '#3a2f38', .85, .22, 1,   1.12],
].map(r => r.map(v => typeof v === 'string' ? new T.Color(v) : v));
// Color grading per jam: angkat bayangan (rgb), kuat terang (rgb), jenuh, kontras, dan seberapa basah jalannya
const WARNA = [
  [0, 0.0019, 0.0038, 0.0099, .93, .99, 1.1, 1.12, .32, .85],
  [4.8, 0.0035, 0.0038, 0.0099, .95, .97, 1.08, 1.06, .24, .8],
  [6.2, 0.0072, 0.0042, 0.008, 1.05, .98, .96, 1.1, .16, .62],
  [8.5, 0.0032, 0.0042, 0.0045, 1.03, 1.01, .97, 1.13, .22, .3],
  [12, 0.0006, 0.0022, 0.0042, 1.01, 1.02, 1.0, 1.16, .28, .12],
  [15.5, 0.0029, 0.0026, 0.0032, 1.05, 1.01, .93, 1.15, .27, .12],
  [17.4, 0.0067, 0.0019, 0.0077, 1.06, .99, .92, 1.2, .3, .22],
  [18.6, 0.0064, 0.0019, 0.012, 1.04, .94, 1.0, 1.2, .3, .55],
  [20, 0.0019, 0.0038, 0.0099, .93, .99, 1.1, 1.14, .32, .85],
  [24, 0.0019, 0.0038, 0.0099, .93, .99, 1.1, 1.12, .32, .85],
];
export const sebutan = h => h < 4 ? 'Malam' : h < 6 ? 'Subuh' : h < 10.5 ? 'Pagi' : h < 15 ? 'Siang' : h < 18.4 ? 'Sore' : 'Malam';

// Langit foto per jam dan seterang apa. Dua yang berdekatan dicampur
const FOTO = [[0, 'malam'], [4.7, 'malam'], [5.9, 'sore'], [7.6, 'pagi'], [9.6, 'pagi'], [11, 'siang'], [15, 'siang'], [16.7, 'sore'], [18.4, 'sore'], [19.3, 'malam'], [24, 'malam']], KUAT = { pagi: 1.5, siang: 1.35, sore: 1.25, malam: .085 };
const GLSL = `float azimut(vec3 v){ return atan(v.x, v.z); }
  vec3 potret(sampler2D t, vec3 v, float az){ float el = asin(clamp(v.y, 0., 1.)) * 57.29578; return texture2D(t, vec2(.5 - (azimut(v) - az) / 6.2831853, clamp((el - 1.23) / 88.77, .003, .997))).rgb; }`;
export function buatLangit(scene, renderer, { M, canvas, tex, foto }, tajam) {
  const col = () => ({ value: new T.Color() }), U = { atas: col(), tengah: col(), bawah: col(), surya: col(), arah: { value: new T.Vector3(0, 1, 0) }, malam: { value: 0 }, waktu: { value: 0 }, bulan: { value: 0 }, grad: { value: GRAD }, f0: { value: foto.langit_malam }, f1: { value: foto.langit_malam }, k0: { value: 1 }, k1: { value: 1 }, campur: { value: 0 }, az: { value: 0 } };
  const sky = new T.Mesh(new T.SphereGeometry(420, 32, 20), new T.ShaderMaterial({
    uniforms: U, side: T.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 atas, tengah, bawah, surya, arah; uniform float malam, waktu, bulan, k0, k1, campur, az; uniform sampler2D f0, f1; varying vec3 d; ${GLSL}
      float h(vec2 p){ p = fract(p * vec2(127.1, 311.7)); p += dot(p, p + 34.5); return fract(p.x * p.y); }
      void main(){ vec3 v = normalize(d); float y = v.y;
        vec3 c = mix(potret(f0, v, az) * k0, potret(f1, v, az) * k1, campur); c = mix(vec3(dot(c, vec3(.3, .55, .15))), c, 1.22) * mix(vec3(1.), vec3(.55, .8, 1.5), malam) + atas * .16;
        c = mix(bawah, c, smoothstep(.0, .2, y)); float s = max(dot(v, arah), 0.); c += surya * (pow(s, 7.) * .14 + pow(s, 60.) * .4 + pow(s, 900.) * 3.) * (1. - bulan * .85);
        c += vec3(1.5, 1.55, 1.7) * bulan * smoothstep(.9992, .9994, s);
        if (malam > .2 && y > .02) { vec2 g = v.xz / (y + .3) * 90.; float t = h(floor(g)); vec2 f = fract(g) - .5; c += step(.985, t) * smoothstep(.22, .0, length(f)) * (.5 + .5 * sin(waktu * 2. + t * 900.)) * malam * .9; }
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

  // Siluet Jakarta di cakrawala: Monas dan gedung-gedung. Merah = bentuk, hijau = lampu jendela
  const siluet = canvas(4096, 512, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'lighter';
    const base = 200, B = (x, bw, bh, v = 1) => { c.fillStyle = `rgb(${v * 255 | 0},0,0)`; c.globalCompositeOperation = 'source-over'; c.fillRect(x, h - base - bh, bw, bh + base); for (let i = 5; i < bw - 5; i += 8) for (let j = 8; j < bh; j += 9) if (Math.random() < .3) { c.fillStyle = `rgb(${v * 255 | 0},${rnd(90, 255) | 0},0)`; c.fillRect(x + i, h - base - bh + j, 4, 4) } };
    for (let i = 0; i < 230; i++) { const x = rnd(w), m = Math.abs(((x - 2048) / w)); if (Math.abs(x - 1950) < 70) continue; B(x, rnd(24, 74), rnd(14, 60) + (Math.random() < .3 ? rnd(110) : 0) * (.4 + m), rnd(.45, .95)) }
    for (const [x, q] of [[2320, 200], [2440, 168], [2560, 226], [1650, 190], [1560, 150], [1430, 214]]) { B(x, 58, q); c.fillStyle = 'rgb(255,0,0)'; c.beginPath(); c.moveTo(x, h - base - q); c.lineTo(x + 58, h - base - q); c.lineTo(x + 46, h - base - q - 34); c.lineTo(x + 40, h - base - q - 60); c.fill() }
    const x = 1950, y = h - base; c.fillStyle = 'rgb(255,0,0)'; c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x - 4.5, y - 208); c.lineTo(x + 4.5, y - 208); c.lineTo(x + 9, y); c.fill(); c.beginPath(); c.moveTo(x - 42, y - 34); c.lineTo(x + 42, y - 34); c.lineTo(x + 15, y - 8); c.lineTo(x + 15, y + 4); c.lineTo(x - 15, y + 4); c.lineTo(x - 15, y - 8); c.fill(); c.fillRect(x - 12, y - 214, 24, 7);
    c.fillStyle = 'rgb(255,0,255)'; c.beginPath(); c.moveTo(x - 9, y - 214); c.quadraticCurveTo(x - 13, y - 232, x + 2, y - 248); c.quadraticCurveTo(x + 14, y - 230, x + 9, y - 214); c.fill();
    c.fillStyle = 'rgb(255,0,0)'; c.fillRect(0, h - base - 6, w, base + 6);
  }, tajam > .6 ? 1 : .5);
  const kaki = new T.Mesh(new T.CylinderGeometry(330, 330, 150, 72, 1, true, Math.PI * .5, Math.PI * 2), new T.ShaderMaterial({
    uniforms: { t: { value: Object.assign(tex(siluet, { data: true, clamp: true })) }, kabut: U.bawah, tengah: U.tengah, malam: U.malam, surya: U.surya, grad: U.grad }, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false,
    vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D t; uniform vec3 kabut, tengah, surya; uniform float malam; varying vec2 q; void main(){ vec4 s = texture2D(t, vec2(1. - fract(q.x * 2.), q.y)); float a = smoothstep(.2, .45, s.r);
      vec3 jauh = mix(kabut, tengah * .62, .42 * s.r); vec3 c = mix(kabut, jauh, smoothstep(.36, .5, q.y)); c += vec3(1., .78, .45) * s.g * malam * .8 * (1. - s.b) * smoothstep(.38, .46, q.y); if (s.b > .4) c = mix(vec3(.95, .66, .2), vec3(1.6, 1., .35), malam);
      gl_FragColor = vec4(c, a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  kaki.position.y = 12; kaki.renderOrder = -9; kaki.frustumCulled = false; scene.add(kaki);

  const surya = new T.DirectionalLight(0xffffff, 3), hemi = new T.HemisphereLight(0xffffff, 0x888888, 1), lampu = new T.PointLight(0xffc988, 0, 16, 1.4); surya.castShadow = true;
  const sc = surya.shadow.camera; Object.assign(sc, { left: -11, right: 11, top: 17, bottom: -17, near: 1, far: 90 }); surya.shadow.normalBias = .035; surya.shadow.bias = -.0004; surya.shadow.intensity = .92; lampu.position.set(0, 4.6, 1.5);
  scene.add(surya, surya.target, hemi, lampu); scene.fog = new T.FogExp2(0xffffff, .0082);

  // Pantulan di cat, kaca, dan air: langit foto plus deretan gedung. Tiap waktu dipanggang sekali di awal, lalu dicampur
  const env = {}, KU = { value: null }, KK = { value: 1 }; let campuran;
  { const sc = new T.Scene(), m = new T.ShaderMaterial({ uniforms: { t: KU, k: KK, malam: { value: 0 } }, side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform sampler2D t; uniform float k, malam; varying vec3 d; ${GLSL}
      void main(){ vec3 v = normalize(d), b = potret(t, vec3(v.x, abs(v.y), v.z), 1.1) * k; b = pow(b, vec3(1.35)) * 1.5; vec3 c = v.y > 0. ? b : mix(b * .5, vec3(.17, .16, .15) * (1. - malam * .85), min(1., -v.y * 4.));
        float a = atan(v.x, v.z) * 5.1, q = fract(sin(floor(a) * 91.7) * 437.5), tinggi = .08 + q * .4 * smoothstep(.15, .7, abs(v.x)); if (v.y > -.02 && v.y < tinggi) { float jd = step(.35, fract(v.y * 26.)) * step(.3, fract(a * 4.)); c = mix(vec3(.2, .21, .24), vec3(.62, .57, .5), fract(q * 7.3)) * (.6 + .5 * jd) * (1. - malam * .93) + vec3(1.6, 1.1, .6) * malam * jd * step(.55, fract(sin(dot(floor(vec2(a * 4., v.y * 26.)), vec2(12.9, 78.2))) * 43758.5)); }
        gl_FragColor = vec4(c, 1.); }` });
    sc.add(new T.Mesh(new T.SphereGeometry(50, 32, 20), m)); const p = new T.PMREMGenerator(renderer); for (const n of ['pagi', 'siang', 'sore', 'malam']) { KU.value = foto['langit_' + n]; KK.value = KUAT[n]; m.uniforms.malam.value = n === 'malam' ? 1 : 0; env[n] = p.fromScene(sc, .01) }
    const e = env.siang; campuran = new T.WebGLRenderTarget(e.width, e.height, { type: T.HalfFloatType, depthBuffer: false }); Object.assign(campuran.texture, { mapping: T.CubeUVReflectionMapping, generateMipmaps: false }); scene.environment = campuran.texture }
  const aduk = new FullScreenQuad(new T.ShaderMaterial({ uniforms: { a: { value: null }, b: { value: null }, u: { value: 0 } }, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'uniform sampler2D a, b; uniform float u; varying vec2 q; void main(){ gl_FragColor = mix(texture2D(a, q), texture2D(b, q), u); }' })); let kini = '';
  const pos = new T.Vector3(), vw = new T.Vector3();
  let malam = 0;
  function atur(jam, waktu, cam, tinggi) {
    const kamera = cam.position;
    let i = 0; while (jam >= JAM[i + 1][0]) i++; const a = JAM[i], b = JAM[i + 1], u = smooth(0, 1, (jam - a[0]) / (b[0] - a[0])), mix = (c, n) => c.copy(a[n]).lerp(b[n], u), num = n => lerp(a[n], b[n], u);
    mix(U.atas.value, 1); mix(U.tengah.value, 2); mix(U.bawah.value, 3); mix(U.surya.value, 4); malam = num(10); U.malam.value = malam; U.waktu.value = waktu;
    const siang = jam > 5.2 && jam < 18.55; U.bulan.value = siang ? 0 : 1; let el, az;
    if (siang) { const k = clamp((jam - 5.6) / 12.8, 0, 1); el = (2 + Math.sin(k * Math.PI) * 44) * Math.PI / 180; az = lerp(38, 190, k) * Math.PI / 180 } else { el = .72; az = 3.75 }
    U.arah.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const el2 = siang ? Math.max(el, .3) : .95, az2 = siang ? az : .8; pos.set(Math.sin(az2) * Math.cos(el2), Math.sin(el2), Math.cos(az2) * Math.cos(el2));
    const redup = Math.min(smooth(0, .35, Math.abs(jam - 5.2)), smooth(0, .3, Math.abs(jam - 18.55)));
    surya.color.copy(U.surya.value); surya.intensity = num(5) * redup * (siang ? 1.3 : 1.15); surya.target.position.set(0, 0, -9); surya.position.copy(pos).multiplyScalar(42).add(surya.target.position);
    mix(hemi.color, 6); mix(hemi.groundColor, 7); hemi.intensity = num(8) * .95; scene.environmentIntensity = num(9); renderer.toneMappingExposure = num(11) * .86; scene.fog.color.copy(U.bawah.value); lampu.intensity = malam * 30;
    for (const m of Object.values(M.dinding)) m.emissiveIntensity = malam * 1.25; M.papan.emissiveIntensity = malam * .95; M.cahaya.opacity = smooth(.3, 1, malam) * .8; M.cahaya.visible = malam > .3; M.nyala.color.setScalar(lerp(.8, 2.1, malam));
    sky.position.copy(kamera); kaki.position.x = kamera.x * .6; kaki.position.z = kamera.z; lampu.position.y = 4.8 + tinggi;
    { let j = 0; while (jam >= FOTO[j + 1][0]) j++; const [h0, a] = FOTO[j], [h1, b] = FOTO[j + 1], u = a === b ? 0 : smooth(0, 1, (jam - h0) / (h1 - h0)); U.f0.value = foto['langit_' + a]; U.f1.value = foto['langit_' + b]; U.k0.value = KUAT[a]; U.k1.value = KUAT[b]; U.campur.value = u; U.az.value = az;
      const kunci = a + b + Math.round(u * 24); if (kunci !== kini) { kini = kunci; const q = aduk.material.uniforms; q.a.value = env[a].texture; q.b.value = env[b].texture; q.u.value = u; const l = renderer.getRenderTarget(); renderer.setRenderTarget(campuran); aduk.render(renderer); renderer.setRenderTarget(l) } }
    { let j = 0; while (jam >= WARNA[j + 1][0]) j++; const a = WARNA[j], b = WARNA[j + 1], u = smooth(0, 1, (jam - a[0]) / (b[0] - a[0])); for (let k = 0; k < 8; k++) GRAD[k] = lerp(a[k + 1], b[k + 1], u); G.basah.value = lerp(a[9], b[9], u) }
    vw.copy(U.arah.value).transformDirection(cam.matrixWorldInverse); ARAH[0] = vw.x; ARAH[1] = vw.y; ARAH[2] = vw.z;
    { const kuat = surya.intensity * smooth(.25, -.75, vw.z) * .5; G.tembus.value.copy(U.surya.value).multiplyScalar(kuat) }
    G.udara.value.copy(U.tengah.value).lerp(U.bawah.value, .5);
    SURYA.arah.copy(U.arah.value); SURYA.warna.copy(U.surya.value); SURYA.sinar = siang ? .16 + .3 * smooth(.85, .15, el) : 0; const sk = siang ? .26 * smooth(1.05, .2, el) : .03; SILAU[0] = U.surya.value.r * sk; SILAU[1] = U.surya.value.g * sk; SILAU[2] = U.surya.value.b * sk;
    return malam;
  }
  return { atur, surya, get malam() { return malam } };
}
