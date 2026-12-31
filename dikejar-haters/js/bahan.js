// Bahan kota: tekstur yang digambar sendiri, material, dan alat buat nyusun benda dari bentuk sederhana
import * as T from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';

export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) };

// Jalan melengkung turun di kejauhan, jadi kota muncul pelan-pelan dari balik cakrawala
const straight = T.ShaderChunk.project_vertex;
T.ShaderChunk.project_vertex = straight.replace('gl_Position = projectionMatrix * mvPosition;', `
#ifndef LURUS
 { float jauh = max(0., -mvPosition.z - 8.); mvPosition.y -= jauh * jauh * .00072; }
#endif
 gl_Position = projectionMatrix * mvPosition;`);
for (const k of ['depth', 'distanceRGBA']) T.ShaderLib[k].vertexShader = T.ShaderLib[k].vertexShader.replace('#include <project_vertex>', straight);

// Color grading beda tiap waktu, ditanam di rumus tone mapping. Nggak nambah lintasan gambar, jadi HP juga kebagian.
// Isi: angkat bayangan (rgb), kuat terang (rgb), lalu jenuh, kontras, cadangan
export const GRAD = new Float32Array([0, 0, 0, 1, 1, 1, 1, 0, 0]);
{ const k = 'tonemapping_pars_fragment', a = T.ShaderChunk[k], i = a.indexOf('ACESFilmicToneMapping'), j = a.indexOf('return saturate( color );', i);
  T.ShaderChunk[k] = a.slice(0, j) + `color = saturate(color); color = color * grad[1] + grad[0] * (1. - color); color = max(mix(vec3(dot(color, vec3(.2126, .7152, .0722))), color, grad[2].x), 0.); color = mix(color, color * color * (3. - 2. * color), grad[2].y);
  ` + a.slice(j); T.ShaderChunk[k] = T.ShaderChunk[k].replace('uniform float toneMappingExposure;', 'uniform float toneMappingExposure; uniform vec3 grad[3];');
  for (const n of ['basic', 'lambert', 'phong', 'standard', 'physical', 'toon', 'points', 'sprite']) T.ShaderLib[n].uniforms.grad = { value: GRAD } }

// Kabut kena matahari: makin searah matahari makin keemasan. Arahnya dihitung dari kamera
export const SURYA = { arah: new T.Vector3(0, 1, 0), warna: new T.Color(), sinar: 0 }, SILAU = new Float32Array(3), ARAH = new Float32Array([0, 0, 1]);
{ const C = T.ShaderChunk; C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vPandang;'); C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z; vPandang = mvPosition.xyz;');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth; varying vec3 vPandang; uniform vec3 silauKabut, arahKabut;'); C.fog_fragment = C.fog_fragment.replace('fogColor, fogFactor', 'fogColor + silauKabut * pow(max(dot(normalize(vPandang), arahKabut), 0.), 5.), fogFactor');
  for (const n of ['basic', 'lambert', 'phong', 'standard', 'physical', 'toon', 'points', 'sprite']) Object.assign(T.ShaderLib[n].uniforms, { silauKabut: { value: SILAU }, arahKabut: { value: ARAH } }) }

// Foto asli dari Poly Haven: d = warna, n = arah permukaan, a = celah dan kekasaran. HP dapat ukuran yang lebih kecil
export const KARTU = {"palemA": [0.0, 0.50830078125, 0.141357421875, 0.49169921875, 5.456, 9.489, 0.005], "palemB": [0.142822265625, 0.50830078125, 0.1337890625, 0.49169921875, 5.231, 9.613, 0.086], "it2": [0.278076171875, 0.6015625, 0.24609375, 0.3984375, 4.225, 3.42, 0.0], "it1": [0.525634765625, 0.50830078125, 0.2333984375, 0.49169921875, 4.787, 5.043, 0.0], "it3": [0.0, 0.07275390625, 0.246337890625, 0.4326171875, 2.987, 2.623, -0.001], "ts2": [0.247802734375, 0.013671875, 0.158447265625, 0.49169921875, 2.946, 4.571, 0.002], "shrub": [0.40771484375, 0.31982421875, 0.24658203125, 0.185546875, 0.587, 0.221, 0.0]};  // letak tiap tanaman di gambar pohon: x, y, lebar, tinggi, ukuran asli (m), geser
export async function muatFoto(FINE, aniso) {
  const hd = FINE > .6, L = new T.TextureLoader(), o = {}, muat = async (n, { warna = true, ulang = true, mip = true, lebar } = {}) => { const t = await L.loadAsync(`foto/${n}.webp`), i = t.image; if (!hd && lebar && i.width > lebar) { const c = document.createElement('canvas'); c.width = lebar; c.height = Math.round(i.height * lebar / i.width); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); t.image = c } if (warna) t.colorSpace = T.SRGBColorSpace; t.wrapS = ulang ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.wrapT = ulang === true ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.anisotropy = mip ? aniso : 1; t.generateMipmaps = mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.needsUpdate = true; o[n.replace('_kecil', '')] = t };
  const tanah = ['conblock', 'aspal', 'batu', 'trotoar'];
  await Promise.all([...[...tanah, 'tembok', 'genteng', 'rolling', 'seng', 'papan'].flatMap(n => [muat(n + '_d', { lebar: tanah.includes(n) ? 1024 : 512 }), muat(n + '_n', { warna: false, lebar: 512 })]), ...(hd ? tanah.map(n => muat(n + '_a', { warna: false })) : []), ...['pagi', 'siang', 'sore', 'malam'].map(n => muat('langit_' + n, { ulang: 'x', mip: false, lebar: 2048 })), muat(hd ? 'pohon_d' : 'pohon_kecil_d', { ulang: false }), muat('pohon_n', { warna: false, ulang: false, lebar: 1024 })]);
  return o;
}

// Bayangan kolong: siluet benda dilihat dari atas, makin dekat ke tanah makin gelap, lalu diburamkan
export function kolong(group, tepi = .7) {
  const box = new T.Box3().setFromObject(group), x0 = box.min.x - tepi, z0 = box.min.z - tepi, w = box.max.x - x0 + tepi, d = box.max.z - z0 + tepi, N = 56, H = Math.min(224, Math.round(N * d / w)), a = new Float32Array(N * H), v = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  group.updateMatrixWorld(true); group.traverse(m => { if (!m.isMesh || !m.castShadow) return; const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count;
    for (let i = 0; i < n; i += 3) { for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld); const y = Math.max(0, Math.min(v[0].y, v[1].y, v[2].y)), g = Math.max(0, 1 - y / 1.5); if (!g) continue;
      const X = v.map(q => (q.x - x0) / w * N), Z = v.map(q => (q.z - z0) / d * H), ar = (X[1] - X[0]) * (Z[2] - Z[0]) - (X[2] - X[0]) * (Z[1] - Z[0]);
      for (let z = Math.max(0, Math.floor(Math.min(...Z))); z <= Math.min(H - 1, Math.max(...Z)); z++) for (let x = Math.max(0, Math.floor(Math.min(...X))); x <= Math.min(N - 1, Math.max(...X)); x++) { if (Math.abs(ar) > .5) { const px = x + .5, pz = z + .5, s = ((X[1] - px) * (Z[2] - pz) - (X[2] - px) * (Z[1] - pz)) / ar, t = ((X[2] - px) * (Z[0] - pz) - (X[0] - px) * (Z[2] - pz)) / ar; if (s < -.15 || t < -.15 || s + t > 1.15) continue } a[z * N + x] = Math.max(a[z * N + x], g) } } });
  const blur = (r, sx, sz) => { const b = a.slice(); for (let z = 0; z < H; z++) for (let x = 0; x < N; x++) { let t = 0; for (let k = -r; k <= r; k++) { const X = x + k * sx, Z = z + k * sz; if (X >= 0 && X < N && Z >= 0 && Z < H) t += b[Z * N + X] } a[z * N + x] = t / (r * 2 + 1) } }; const r = Math.max(2, Math.round(.2 / w * N)); for (let i = 0; i < 2; i++) { blur(r, 1, 0); blur(r, 0, 1) }
  const data = new Uint8Array(N * H * 4); for (let i = 0; i < a.length; i++) { const x = i % N, z = i / N | 0, e = Math.min(1, x / 4, (N - 1 - x) / 4, z / 4, (H - 1 - z) / 4); data[i * 4 + 3] = Math.min(1, a[i] * 1.7) * e * 205 }
  const t = new T.DataTexture(data, N, H); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true;
  const g = new T.PlaneGeometry(w, d, 1, Math.ceil(d / 3)); g.rotateX(-Math.PI / 2); g.translate(x0 + w / 2, .022, z0 + d / 2); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  const o = new T.Mesh(g, new T.MeshBasicMaterial({ map: t, color: 0x0a0c14, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); o.renderOrder = 1; return o;
}

// Nilai bersama buat semua material: waktu (angin), meter (biar noda nempel di jalan), basah, dan gambar cermin
export const G = { waktu: { value: 0 }, meter: { value: 0 }, basah: { value: 0 }, cermin: { value: null }, cerminAda: { value: 0 }, layar: { value: new T.Vector2(1, 1) }, udara: { value: new T.Color() }, kotor: { value: null }, seratD: { value: null }, seratN: { value: null }, tembus: { value: new T.Color() } };
// goyang: 'daun' | 'kain' (angin). debu: kadar debu dan karat. basah: 'jalan' | 'trotoar' | 'air' (pantulan)
let FINE_ = true, RINGAN = false;                                             // HP: baca gambar lebih sedikit per titik
function tempel(mat, { goyang, debu, basah, serat, garis, tipis }) {
  mat.customProgramCacheKey = () => 'dh' + goyang + debu + basah + serat + garis + tipis;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, G); const V = 'varying vec3 vD; varying vec3 vNo; varying vec2 vUa; uniform float waktu, meter;\n';
    const ayun = { daun: 'float kt = smoothstep(1.2, 6., w0.y), fs = w0.x * .35 + (w0.z - meter) * .22; transformed.x += (sin(waktu * 1.3 + fs) * .16 + sin(waktu * 3.7 + fs * 5. + uv.x * 4.) * .05) * kt; transformed.y += sin(waktu * 2.9 + fs * 4. + uv.y * 5.) * .04 * kt;',
      kain: '{ float kt = 1. - uv.y, fs = w0.x * 2.3; transformed.z += (sin(waktu * 2.2 + fs - uv.y * 2.) * .13 + sin(waktu * 5.1 + fs * 2. + uv.y * 5.) * .035 - .08) * kt; transformed.x += sin(waktu * 1.7 + fs) * .03 * kt; } { float kt = uv.x, fs = w0.z - meter; transformed.z += sin(waktu * 6. + fs - uv.x * 6.) * .13 * kt; transformed.y += sin(waktu * 4.3 + fs - uv.x * 4.) * .05 * kt; }' }[goyang] || '';
    s.vertexShader = V + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 w0 = modelMatrix * vec4(position, 1.); ${ayun}
      vD = vec3(position.x, w0.y, position.z); ${basah ? 'vD = vec3(w0.x, w0.y, meter - w0.z);' : ''} vNo = abs(normal); vUa = uv;`);
    let f = V + 'uniform sampler2D kotor, cermin; uniform float basah, cerminAda; uniform vec2 layar; uniform vec3 udara; float dekil = 0., genang = 0., lembab = 0.;\n' + s.fragmentShader;
    if (serat) f = f.replace('void main() {', `uniform sampler2D seratD, seratN; ${mat.isMeshStandardMaterial && FINE_ ? 'uniform mat3 normalMatrix;' : ''} vec2 qSerat; float muka;\nvoid main() { muka = vNo.y > .75 ? 0. : vNo.x > vNo.z ? 1. : 2.; qSerat = (muka < .5 ? vD.xz : muka < 1.5 ? vD.zy : vD.xy) * ${serat.toFixed(3)};`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n { float s = texture2D(seratD, qSerat).g, b = texture2D(seratD, qSerat * .23 + .4).g; diffuseColor.rgb *= clamp(.12 + s * .72 + b * .55, .3, 1.25); }')
      .replace('#include <normal_fragment_maps>', FINE_ ? '#include <normal_fragment_maps>\n { vec2 t = (texture2D(seratN, qSerat).xy - .5) * 1.5; vec3 e = muka < .5 ? vec3(t.x, 0., t.y) : muka < 1.5 ? vec3(0., t.y, t.x) : vec3(t.x, t.y, 0.); normal = normalize(normal + normalMatrix * e); }' : '#include <normal_fragment_maps>');
    if (garis) f = f.replace('#include <color_fragment>', `#include <color_fragment>
      { float aus = smoothstep(.34, .52, texture2D(kotor, vec2(vD.x * .9, vD.z * .8)).g * .55 + texture2D(kotor, vec2(vD.x, vD.z) * .13).r * .5), lum = dot(diffuseColor.rgb, vec3(.33)) / .13, px = fwidth(vD.x) * .7 + .004;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.26, .055, .042) * mix(.6, 1.25, lum * .6), smoothstep(-1.27 + px, -1.27 - px, vD.x) * mix(.55, .92, aus));
        float pj = mod(vD.z, 7.6), pz = fwidth(vD.z) + .01, g1 = smoothstep(.06 + px, .06 - px, abs(abs(vD.x) - 1.2)) * smoothstep(0., pz, pj) * smoothstep(3.2 + pz, 3.2, pj), g2 = smoothstep(.05 + px, .05 - px, abs(abs(vD.x) - 3.62));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .6, .54) * mix(.75, 1.1, clamp(lum, 0., 1.4)), max(g1, g2) * mix(.3, .95, aus)); }`);
    if (basah === 'trotoar') f = f.replace('#include <color_fragment>', `#include <color_fragment>
      { float a = abs(vD.x), k = smoothstep(.012, 0., abs(a - 4.94) - .19), alur = .72 + .28 * smoothstep(-.4, .5, sin(a * 100.)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .34, .045) * alur * (.5 + diffuseColor.g * 1.5), k * .92); }`);
    if (basah) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= .68 + .64 * texture2D(kotor, vec2(vD.x * .06, vD.z * .037)).r;');
    if (tipis) f = f.replace('void main() {', 'uniform vec3 tembus;\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * diffuseColor.rgb * tembus * smoothstep(1.6, 3., vD.y);');
    if (debu) f = f.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = vNo.y > .75 ? vD.xz : vNo.x > vNo.z ? vD.zy : vD.xy; vec4 k = texture2D(kotor, q * .31), k2 = ${RINGAN ? 'k.grba' : 'texture2D(kotor, q * vec2(1.7, .23))'}; float rendah = smoothstep(1.1, .1, vD.y);
        dekil = clamp(rendah * (.25 + k.r * .7) + smoothstep(.52, .8, k.r) * .3 + smoothstep(.55, .8, k2.r) * .22, 0., 1.) * ${debu.toFixed(2)};
        float karat = smoothstep(.6, .7, k.g) * (.35 + rendah) * ${debu.toFixed(2)};
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .45 + vec3(.075, .058, .04), dekil * .75); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .06, .02), clamp(karat, 0., .8));
        diffuseColor.rgb *= mix(.5, 1., smoothstep(-.05, .75, vD.y)); dekil = max(dekil, karat); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .95, dekil);').replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
      #ifdef USE_CLEARCOAT
        material.clearcoat *= 1. - dekil;
      #endif`);
    if (basah) f = f.replace('#include <color_fragment>', `#include <color_fragment>
      { float g = texture2D(kotor, vec2(vD.x * .085, vD.z * .043)).r, d = texture2D(kotor, vec2(vD.x * .5, vD.z * .4)).r;
        ${basah === 'air' ? 'genang = 1.; lembab = 1.;' : `lembab = basah * (.62 + .38 * smoothstep(.35, .6, d)); ${basah === 'jalan' ? 'float t = mix(.8, .53, basah) - smoothstep(2.3, 3.7, abs(vD.x)) * .1 * basah; genang = smoothstep(t, t + .035, g + (d - .5) * .1 + (texture2D(kotor, vD.xz * .11).g - .5) * .2) * smoothstep(.05, .3, basah) * smoothstep(2.75, 3.25, abs(vD.x) + (d - .5) * 1.2);' : ''}`}
        diffuseColor.rgb *= mix(1., .42, max(lembab * .75, genang)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(mix(roughnessFactor, .34, lembab * .75), .05, genang);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 rp = vec2(sin(vD.x * 9. + waktu * 2.) + sin(vD.z * 7. - waktu * 2.6), cos(vD.z * 8. + waktu * 1.9) + sin(vD.x * 6. - waktu)) * .006; normal = normalize(mix(normal, nonPerturbedNormal + vec3(rp, 0.), genang * .97)); }`)
      .replace('#include <opaque_fragment>', `if (max(genang, lembab) > .15) { float c = max(dot(nonPerturbedNormal, normalize(vViewPosition)), 0.), fr = mix(.16, 1., pow(1. - c, 1.9)); vec2 q = gl_FragCoord.xy / layar; q.x = 1. - q.x; q += (normal.xy - nonPerturbedNormal.xy) * mix(.05, .5, genang);
        vec3 pt = udara; if (cerminAda < .5) { float sisi = smoothstep(.4, 4., abs(vD.x)), garis = texture2D(kotor, vec2(vD.x * .11 + .3, vD.z * .021)).r; pt = udara * (.75 + 1.6 * basah) + mix(vec3(1., .5, .16), vec3(.25, .55, 1.), smoothstep(.45, .6, garis)) * smoothstep(.38, .62, texture2D(kotor, vec2(vD.x * .06, vD.z * .09)).g) * (.12 + sisi) * smoothstep(.45, .85, basah) * .55;${basah === 'air' ? ' pt += vec3(.05, .08, .15) * basah;' : ''} } else { float lod = mix(3.4, .4, genang); pt = vec3(0.); for (int i = -2; i < 3; i++) pt += min(textureLod(cermin, q + vec2(0., float(i) * .017 * (1. - genang)), lod).rgb, vec3(4.)); pt *= .2 + .16 * basah; }
        outgoingLight = mix(outgoingLight, pt, clamp(fr * max(genang * .92, lembab * .8), 0., .94)); }
      #include <opaque_fragment>`);
    s.fragmentShader = f;
  };
  return mat;
}

// Normal halus berbobot luas: bidang besar tetap rata, cuma pinggirannya yang melengkung (weighted normals)
function halusin(g, sudut = .75) {
  if (g.index) g = g.toNonIndexed(); const p = g.attributes.position, n = p.count, H = new Map(), F = new Float32Array(n), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), key = i => `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`, N = [];
  for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c); const l = b.length(); N.push(b.clone().divideScalar(l || 1)); F[i / 3] = l; for (let k = 0; k < 3; k++) { const q = key(i + k); H.has(q) ? H.get(q).push(i / 3) : H.set(q, [i / 3]) } }
  const o = new Float32Array(n * 3), cos = Math.cos(sudut); for (let i = 0; i < n; i++) { const f = i / 3 | 0; a.set(0, 0, 0); for (const j of H.get(key(i))) if (N[j].dot(N[f]) > cos) a.addScaledVector(N[j], F[j]); a.normalize(); o[i * 3] = a.x; o[i * 3 + 1] = a.y; o[i * 3 + 2] = a.z }
  g.setAttribute('normal', new T.BufferAttribute(o, 3)); return g;
}
// Kotak berpinggiran serong. Normal di bidangnya lurus, di seronganya nyambung mulus
function kotakSerong([w, h, d], r) {
  const S = [w / 2, h / 2, d / 2], P = [], N = [], P3 = (c, a) => [0, 1, 2].map(k => c[k] * (k === a ? S[k] : S[k] - r)), nrm = (c, a) => [0, 1, 2].map(k => k === a ? c[k] : 0);
  const tri = (v, luar) => { const [A, B, C] = v.map(q => q[0]), u = B.map((x, i) => x - A[i]), t = C.map((x, i) => x - A[i]), x = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]]; if (x[0] * luar[0] + x[1] * luar[1] + x[2] * luar[2] < 0) v = [v[0], v[2], v[1]]; for (const q of v) { P.push(...q[0]); N.push(...q[1]) } }, V = (c, a) => [P3(c, a), nrm(c, a)], quad = (a, b, c, d, l) => { tri([a, b, c], l); tri([a, c, d], l) };
  for (let a = 0; a < 3; a++) { const b = (a + 1) % 3, c = (a + 2) % 3, mk = (x, y, z) => { const q = []; q[a] = x; q[b] = y; q[c] = z; return q }; for (const s of [-1, 1]) quad(V(mk(s, -1, -1), a), V(mk(s, 1, -1), a), V(mk(s, 1, 1), a), V(mk(s, -1, 1), a), nrm(mk(s, 0, 0), a)); for (const s of [-1, 1]) for (const t of [-1, 1]) quad(V(mk(s, t, -1), a), V(mk(s, t, 1), a), V(mk(s, t, 1), b), V(mk(s, t, -1), b), mk(s, t, 0)) }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) tri([V([x, y, z], 0), V([x, y, z], 1), V([x, y, z], 2)], [x, y, z]);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g;
}
// Sudut profil dibikin membulat
const bulatin = (pts, tahap, r = .07) => { const o = [], n = pts.length; for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), ra = Math.min(r, la * .45) / la, rc = Math.min(r, lc * .45) / lc, A = [b[0] + (a[0] - b[0]) * ra, b[1] + (a[1] - b[1]) * ra], C = [b[0] + (c[0] - b[0]) * rc, b[1] + (c[1] - b[1]) * rc]; for (const t of tahap) o.push([0, 1].map(k => (1 - t) ** 2 * A[k] + 2 * t * (1 - t) * b[k] + t * t * C[k])) } return o };

// AO dipanggang ke warna titik: tiap titik nembak sinar pendek ke segala arah, makin banyak kehalang makin gelap
export function panggangAO(group, kuat = .85) {
  const box = new T.Box3().setFromObject(group), u = box.getSize(new T.Vector3()), c = Math.max(.065, Math.max(u.x, u.y, u.z) / 110), nx = Math.ceil(u.x / c) + 2, ny = Math.ceil(u.y / c) + 2, nz = Math.ceil(u.z / c) + 2, isi = new Uint8Array(nx * ny * nz), ox = box.min.x - c, oy = box.min.y - c, oz = box.min.z - c;
  const M = group.children.filter(m => m.castShadow), a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3();
  for (const m of M) { const p = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : p.count; for (let i = 0; i < n; i += 3) { const I = k => ix ? ix.getX(i + k) : i + k; a.fromBufferAttribute(p, I(0)); b.fromBufferAttribute(p, I(1)).sub(a); d.fromBufferAttribute(p, I(2)).sub(a); const q = Math.min(60, Math.ceil(Math.max(b.length(), d.length()) / (c * .8))); for (let s = 0; s <= q; s++) for (let t = 0; t <= q - s; t++) { const x = a.x + (b.x * s + d.x * t) / q, y = a.y + (b.y * s + d.y * t) / q, z = a.z + (b.z * s + d.z * t) / q; isi[((z - oz) / c | 0) * nx * ny + ((y - oy) / c | 0) * nx + ((x - ox) / c | 0)] = 1 } } }
  const A = []; for (let i = 0; i < 26; i++) { const y = 1 - (i + .5) / 13, q = Math.sqrt(1 - y * y), f = i * 2.39996; A.push([Math.cos(f) * q, y, Math.sin(f) * q]) }
  for (const m of M) { const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, w = m.geometry.attributes.color; if (!w) continue; for (let i = 0; i < p.count; i++) { const X = n.getX(i), Y = n.getY(i), Z = n.getZ(i), px = p.getX(i) + X * c * 1.7, py = p.getY(i) + Y * c * 1.7, pz = p.getZ(i) + Z * c * 1.7; let h = 0, t = 0; for (const r of A) { const k = r[0] * X + r[1] * Y + r[2] * Z; if (k < .15) continue; t += k; for (let s = 1; s < 7; s++) { const e = s * c * 1.3, y = py + r[1] * e, gx = (px + r[0] * e - ox) / c | 0, gy = (y - oy) / c | 0, gz = (pz + r[2] * e - oz) / c | 0; if (y < 0 || (gx >= 0 && gy >= 0 && gz >= 0 && gx < nx && gy < ny && gz < nz && isi[gz * nx * ny + gy * nx + gx])) { h += k * (1 - (s - 1) / 7); break } } } const v = 1 - kuat * Math.min(1, h / t); w.setXYZ(i, w.getX(i) * v, w.getY(i) * v, w.getZ(i) * v) } }
  return group;
}

export function buatBahan(FINE, aniso, foto) {
  RINGAN = FINE < .6; FINE_ = !RINGAN; const hd = !RINGAN; G.seratD.value = foto.tembok_d; G.seratN.value = foto.tembok_n;
  const canvas = (w, h, draw, scale = FINE) => {
    const c = document.createElement('canvas'); c.width = Math.round(w * scale); c.height = Math.round(h * scale);
    const x = c.getContext('2d', { willReadFrequently: true }); x.scale(scale, scale); draw(x, w, h); return c;
  };
  const tex = (c, o = {}) => {
    const t = new T.CanvasTexture(c); t.colorSpace = o.data ? T.NoColorSpace : T.SRGBColorSpace; t.anisotropy = aniso;
    if (!o.clamp) t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  };
  // Normal map dari gambar ketinggian: terang menonjol, gelap masuk
  const normal = (src, k) => {
    const n = src.width, h = src.height, a = src.getContext('2d').getImageData(0, 0, n, h).data, c = document.createElement('canvas'); c.width = n; c.height = h;
    const x = c.getContext('2d'), out = x.createImageData(n, h), o = out.data, at = (i, j) => a[(((j + h) % h) * n + (i + n) % n) * 4]; k /= 64;
    for (let j = 0; j < h; j++) for (let i = 0; i < n; i++) {
      const dx = (at(i - 1, j) - at(i + 1, j)) * k, dy = (at(i, j + 1) - at(i, j - 1)) * k, l = 127.5 / Math.hypot(dx, dy, 1), q = (j * n + i) * 4;
      o[q] = 127.5 + dx * l; o[q + 1] = 127.5 + dy * l; o[q + 2] = 127.5 + l; o[q + 3] = 255;
    }
    x.putImageData(out, 0, 0); return tex(c, { data: true });
  };
  const speck = (c, w, h, n, a, dark = '0,0,0', light = '255,255,255', s = 3) => { for (let i = 0; i < n; i++) { c.fillStyle = `rgba(${Math.random() < .55 ? dark : light},${rnd(a)})`; const r = rnd(.6, s); c.fillRect(rnd(w), rnd(h), r, r) } };
  const stain = (c, w, h, n, a, col = '0,0,0') => { for (let i = 0; i < n; i++) { const x = rnd(w), y = rnd(h), r = rnd(20, 110), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${rnd(a)})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r) } };

  { // Noda bersama: merah = noda besar, hijau = karat. Nyambung di tiap sisi
    const N = 256, o = new Uint8Array(N * N * 4), kisi = (f, b) => { const v = Float32Array.from({ length: f * f }, Math.random); return (x, y) => { x *= f; y *= f; const i = Math.floor(x), j = Math.floor(y), s = t => t * t * (3 - 2 * t), a = s(x - i), c = s(y - j), at = (p, q) => v[(q % f) * f + p % f]; return ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - c) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * c) * b } };
    const A = [kisi(4, .42), kisi(9, .28), kisi(20, .18), kisi(48, .12)], B = [kisi(7, .35), kisi(24, .3), kisi(64, .35)]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = (j * N + i) * 4, f = L => L.reduce((t, k) => t + k(i / N, j / N), 0); o[q] = f(A) * 255; o[q + 1] = f(B) * 255; o[q + 3] = 255 }
    const t = new T.DataTexture(o, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; G.kotor.value = t }
  // ---------------------------------------------------------------- Jalan dan trotoar dari foto. Garis, jalur busway, dan ubin kuning digambar di shader biar tetap tajam
  const ground = (n, jenis = 'jalan', garis) => { const a = foto[n + '_a'] || null; return tempel(new T.MeshStandardMaterial({ map: foto[n + '_d'], normalMap: foto[n + '_n'], roughnessMap: a, aoMap: a, aoMapIntensity: 1.1, roughness: a ? 1 : .86, metalness: 0, envMapIntensity: .8, normalScale: new T.Vector2(1.25, 1.25) }), { basah: jenis, garis }) };
  const jalan = { kampung: ground('conblock'), sudirman: ground('aspal', 'jalan', true), kotatua: ground('batu') };

  // ---------------------------------------------------------------- Tampak depan bangunan: gambar siang + gambar lampu malam
  const facade = (w, h, draw) => {
    const day = canvas(w, h, c => draw(c, false)), lit = canvas(w, h, c => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); draw(c, true) }, FINE * .5);
    const semua = canvas(w, h, c => { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); draw(c, true, true) }, FINE * .5), x = semua.getContext('2d'), I = x.getImageData(0, 0, semua.width, semua.height); for (let i = 0; i < I.data.length; i += 4) { const k = I.data[i] > 90 ? 1 : 0; I.data[i] = 0; I.data[i + 1] = k ? 26 : 226; I.data[i + 2] = k ? 90 : 0 } x.putImageData(I, 0, 0); const kr = tex(semua, { data: true });
    const m = new T.MeshStandardMaterial({ map: tex(day), emissiveMap: tex(lit), emissive: 0xffffff, emissiveIntensity: 0, roughnessMap: kr, metalnessMap: kr, metalness: 1, roughness: 1, normalMap: FINE > .6 ? normal(day, 5) : null, vertexColors: true }); return tempel(m, { debu: RINGAN ? 0 : .6, serat: .42 });
  };
  const seed = Array.from({ length: 400 }, Math.random), warm = ['#ffdf9e', '#ffd07a', '#fff1cf', '#cfe6ff'];
  const F = {
    ruko: facade(1024, 1024, (c, night, all) => {       // 4 x 4 petak, satu petak 3 x 3 m
      if (!night) { c.fillStyle = '#e6e2da'; c.fillRect(0, 0, 1024, 1024); c.globalAlpha = .8; stain(c, 1024, 1024, 50, .1, '60,50,35'); c.globalAlpha = 1 }
      for (let i = 0; i < 16; i++) { const x = (i % 4) * 256, y = (i >> 2) * 256, s = seed[i], on = all || seed[i + 30] < .5;
        if (night) { if (on) { c.fillStyle = warm[i % 4]; c.fillRect(x + 44, y + 58, 168, 118) } if (on) { c.fillStyle = '#0008'; c.fillRect(x + 124, y + 58, 8, 118); if (s < .4) c.fillRect(x + 44, y + 58, 50, 118) } continue }
        c.fillStyle = '#0002'; c.fillRect(x, y + 244, 256, 12); c.fillStyle = '#c9c3b6'; c.fillRect(x, y + 238, 256, 8);
        c.fillStyle = '#0003'; c.fillRect(x + 38, y + 56, 184, 132); c.fillStyle = s < .5 ? '#f4f1ea' : '#6d5540'; c.fillRect(x + 36, y + 50, 184, 134);
        const g = c.createLinearGradient(0, y + 58, 0, y + 176); g.addColorStop(0, '#7f9bab'); g.addColorStop(.5, '#3c4b57'); g.addColorStop(1, '#25303a'); c.fillStyle = g; c.fillRect(x + 44, y + 58, 168, 118);
        if (s < .4) { c.fillStyle = '#d8cdb0'; c.fillRect(x + 44, y + 58, 50, 118) } c.fillStyle = s < .5 ? '#f4f1ea' : '#6d5540'; c.fillRect(x + 122, y + 56, 10, 122);
        if (s > .3) { c.strokeStyle = '#3a3a3acc'; c.lineWidth = 3; for (let k = 0; k < 9; k++) { c.beginPath(); c.moveTo(x + 50 + k * 20, y + 54); c.lineTo(x + 50 + k * 20, y + 180); c.stroke() } }
        if (s > .55) { c.fillStyle = '#0003'; c.fillRect(x + 74, y + 200, 84, 38); c.fillStyle = '#f2f2ee'; c.fillRect(x + 70, y + 194, 84, 40); c.fillStyle = '#9a9a96'; c.beginPath(); c.arc(x + 98, y + 214, 15, 0, 7); c.fill(); c.fillStyle = '#6b4a2c33'; c.fillRect(x + 80, y + 234, 5, 22) }
      }
    }),
    kaca: facade(1024, 1024, (c, night, all) => {       // gedung kaca: 16 x 16 panel, satu panel 1,5 x 1,9 m
      const g = c.createLinearGradient(0, 0, 1024, 1024); g.addColorStop(0, '#9fc3dc'); g.addColorStop(.5, '#6f97b5'); g.addColorStop(1, '#8fb4cc'); if (!night) { c.fillStyle = g; c.fillRect(0, 0, 1024, 1024) }
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { const s = seed[(j * 16 + i) % 397], f = seed[(j * 7 + 90) % 397]; if (night) { if (all || s < .2 + f * .4) { c.globalAlpha = .45 + s; c.fillStyle = f < .5 ? '#ffe6b4' : '#dcebff'; c.fillRect(i * 64 + 4, j * 64 + 14, 56, 40); c.globalAlpha = 1 } continue } c.fillStyle = `rgba(${s < .5 ? '20,40,60' : '235,248,255'},${s * .28})`; c.fillRect(i * 64, j * 64, 64, 64); c.fillStyle = '#2f4354aa'; c.fillRect(i * 64, j * 64 + 54, 64, 10); c.fillStyle = '#e4edf288'; c.fillRect(i * 64, j * 64, 3, 64) }
    }),
    beton: facade(1024, 1024, (c, night, all) => {      // apartemen dan kantor lama
      if (!night) { c.fillStyle = '#d9d6cf'; c.fillRect(0, 0, 1024, 1024); stain(c, 1024, 1024, 40, .09) }
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const s = seed[(j * 8 + i + 100) % 397], x = i * 128, y = j * 128; if (night) { if (all || s < .42) { c.fillStyle = warm[(i + j) % 4]; c.fillRect(x + 18, y + 26, 92, 60) } continue } c.fillStyle = '#0002'; c.fillRect(x, y + 112, 128, 10); c.fillStyle = '#4c5a64'; c.fillRect(x + 18, y + 26, 92, 60); c.fillStyle = '#8fa6b566'; c.fillRect(x + 18, y + 26, 92, 22); c.fillStyle = '#eceae4'; c.fillRect(x + 60, y + 26, 6, 60); c.fillRect(x + 10, y + 88, 108, 8) }
    }),
    kolonial: facade(1024, 1024, (c, night, all) => {   // Kota Tua: 4 x 2 petak, satu petak 3 x 5 m
      if (!night) { c.fillStyle = '#f1ebdc'; c.fillRect(0, 0, 1024, 1024); stain(c, 1024, 1024, 60, .1, '90,70,40') }
      const arch = (x, y, w, h) => { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); c.fill() };
      for (let i = 0; i < 8; i++) { const x = (i % 4) * 256, y = (i >> 2) * 512; if (night) { if (all || seed[i + 60] < .62) { c.fillStyle = '#ffcf82'; arch(x + 62, y + 96, 132, 304) } c.fillStyle = '#000'; c.fillRect(x + 122, y + 96, 12, 310); for (let k = 0; k < 4; k++) c.fillRect(x + 60, y + 180 + k * 60, 140, 7); continue }
        c.fillStyle = '#d6c9ad'; c.fillRect(x, y + 488, 256, 24); c.fillStyle = '#fffaf0'; c.fillRect(x, y + 478, 256, 12); c.fillStyle = '#e2d8c2'; c.fillRect(x, y, 22, 512); c.fillStyle = '#fffaf0'; arch(x + 48, y + 80, 160, 332); c.fillStyle = '#35424a'; arch(x + 62, y + 96, 132, 304);
        c.fillStyle = '#2f5d4a'; c.fillRect(x + 62, y + 166, 30, 234); c.fillRect(x + 164, y + 166, 30, 234); c.fillStyle = '#0003'; for (let k = 0; k < 18; k++) { c.fillRect(x + 64, y + 172 + k * 13, 26, 5); c.fillRect(x + 166, y + 172 + k * 13, 26, 5) } c.fillStyle = '#efe7d4'; c.fillRect(x + 122, y + 96, 12, 304); for (let k = 0; k < 4; k++) c.fillRect(x + 62, y + 180 + k * 60, 132, 7); c.fillStyle = '#fffaf0'; c.fillRect(x + 40, y + 402, 176, 16) }
    }),
  };
  Object.assign(F.kaca, { envMapIntensity: 1.35 });

  // ---------------------------------------------------------------- Papan nama dan spanduk, semua di satu gambar. Kotaknya 512 x 128
  const SIGN = [
    ['PECEL LELE', '#fff', '#e3202b', 'lele'], ['SOTO BETAWI', '#fff', '#0b7a3b', 'lele'], ['NASI GORENG GILA', '#fff', '#1c49c2', 'lele'], ['SEAFOOD 99', '#fff', '#e3202b', 'lele'],
    ['WARTEG BERKAH', '#1d6b3a', '#fff'], ['BAKSO', '#c9252d', '#ffe14d'], ['SIOMAY', '#1c5fb8', '#fff'], ['ES CENDOL', '#168a4a', '#fff'],
    ['NASI GORENG', '#d8541a', '#fff'], ['KERAK TELOR', '#8a1f1f', '#ffd84a'], ['TAMBAL BAN 24 JAM', '#f2c81e', '#1b1b1b'], ['JUAL PULSA', '#e8352c', '#fff'],
    ['LAUNDRY KILOAN', '#28a8d8', '#fff'], ['KOST PUTRA', '#fff', '#1d3f8f'], ['SEDOT WC 24 JAM', '#ffe23a', '#d11'], ['FOTOKOPI', '#174a9c', '#ffe14d'],
    ['WARKOP', '#3b2417', '#ffd27a'], ['SEBLAK JUMBO', '#e0218a', '#fff'], ['NASI PADANG', '#8c1b1b', '#ffd84a'], ['MARTABAK', '#f4a81c', '#7a1010'],
    ['HATI-HATI ADA GALIAN', '#f36a10', '#fff'], ['BUSWAY', '#0f3f8c', '#fff'], ['HALTE', '#0f3f8c', '#fff'], ['KP. MELAYU - TN. ABANG', '#17181a', '#ffd52e'],
    ['SELAMAT DATANG DI JAKARTA', '#c31d26', '#fff'], ['KOTA TUA', '#23412f', '#f3e3b5'], ['BLOK M - KOTA', '#101a14', '#ffb52e'], ['DIRGAHAYU RI', '#fff', '#d0141e'],
    ['BARBERSHOP', '#1b1b1b', '#fff'], ['ES TEH JUMBO', '#6b3d14', '#fff'], ['TOKO BANGUNAN', '#e9e4d5', '#a3201b'], ['HATERS DILARANG LEWAT', '#111', '#ff5a7a'],
  ];
  const at = {}; SIGN.forEach((s, i) => at[s[0]] = i);
  const signs = canvas(2048, 1024, c => SIGN.forEach(([t, bg, fg, style], i) => {
    const x = (i % 4) * 512, y = (i >> 2) * 128; c.save(); c.beginPath(); c.rect(x, y, 512, 128); c.clip(); c.fillStyle = bg; c.fillRect(x, y, 512, 128);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    let s = 84; const font = style ? 'Chango' : 'Rubik', w = style ? '400' : '800'; do { c.font = `${w} ${s -= 3}px ${font}, sans-serif` } while (c.measureText(t).width > 440);
    if (style) { c.fillStyle = '#ffd52e'; c.fillRect(x, y, 512, 11); c.fillStyle = '#189a4a'; c.fillRect(x, y + 117, 512, 11); c.lineWidth = 11; c.strokeStyle = '#ffd52e'; c.strokeText(t, x + 256, y + 66); c.lineWidth = 5; c.strokeStyle = '#111'; c.strokeText(t, x + 256, y + 66) } else { c.strokeStyle = fg; c.globalAlpha = .55; c.lineWidth = 4; c.strokeRect(x + 9, y + 9, 494, 110); c.globalAlpha = 1 }
    c.fillStyle = fg; c.fillText(t, x + 256, y + 67); c.globalAlpha = .5; c.translate(x, y); stain(c, 512, 128, 4, .14); c.restore();
  }));
  const signTex = tex(signs, { clamp: true }), papan = new T.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0, roughness: .6, side: T.DoubleSide });

  // ---------------------------------------------------------------- Tempelan (decal): stiker, poster, coretan, karat, daun kering, tutup got. 4 x 4 petak
  const TEMPEL = ['plat', 'selamat', 'doaibu', 'rem', 'konser', 'kost', 'sedot', 'dicari', 'jkt', 'coret', 'karat', 'kelupas', 'got', 'daunkering', 'oli', 'gelap'];
  const stk = canvas(1024, 1024, c => {
    const P = (n, f) => { const i = TEMPEL.indexOf(n); c.save(); c.translate(i % 4 * 256, (i >> 2) * 256); c.beginPath(); c.rect(2, 2, 252, 252); c.clip(); f(); c.restore() }, tulis = (t, y, s, col, font = '800 {}px Rubik', max = 224) => { c.textAlign = 'center'; c.textBaseline = 'middle'; do c.font = font.replace('{}', s--) + ', sans-serif'; while (c.measureText(t).width > max); c.fillStyle = col; c.fillText(t, 128, y) }, kertas = (col, x = 14, y = 8, w = 228, h = 240) => { c.fillStyle = col; c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y + 4); c.lineTo(x + w - 3, y + h - 22); c.lineTo(x + w - 26, y + h); c.lineTo(x + 4, y + h - 3); c.fill() }, tua = () => { c.globalCompositeOperation = 'source-atop'; stain(c, 256, 256, 9, .3, '70,50,30'); c.globalCompositeOperation = 'source-over' };
    P('plat', () => { c.fillStyle = '#f3f3ee'; c.beginPath(); c.roundRect(6, 6, 244, 244, 18); c.fill(); c.lineWidth = 8; c.strokeStyle = '#17181a'; c.strokeRect(14, 14, 228, 228); tulis('B 1922 KCG', 116, 60, '#141414'); c.save(); c.scale(1, .8); tulis('07 · 29', 262, 44, '#141414'); c.restore(); tua() });
    P('selamat', () => { c.fillStyle = '#ffd21f'; c.beginPath(); c.roundRect(4, 60, 248, 136, 22); c.fill(); tulis('UTAMAKAN', 104, 52, '#c11'); tulis('SELAMAT', 158, 56, '#111'); tua() });
    P('doaibu', () => { tulis('Doa Ibu', 128, 74, '#fff', '400 {}px Chango') }); P('rem', () => { c.fillStyle = '#d4181f'; c.fillRect(4, 74, 248, 108); tulis('JAGA JARAK', 112, 50, '#fff'); tulis('gw lagi dikejar', 156, 30, '#ffe14d'); tua() });
    P('konser', () => { kertas('#e0218a'); tulis('KONSER', 54, 54, '#ffe14d', '400 {}px Chango'); tulis('DANGDUT', 104, 50, '#fff', '400 {}px Chango'); c.fillStyle = '#ffd21f'; c.beginPath(); c.arc(128, 164, 34, 0, 7); c.fill(); tulis('GRATIS', 164, 20, '#111'); tulis('malam minggu', 222, 22, '#fff'); tua() });
    P('kost', () => { kertas('#fbfbf4'); tulis('KOST', 60, 74, '#1d3f8f'); tulis('KOSONG', 122, 58, '#d11'); tulis('bebas haters', 178, 28, '#222'); tulis('tanya warung', 214, 26, '#222'); tua() }); P('sedot', () => { kertas('#ffe23a', 14, 40, 228, 176); tulis('SEDOT WC', 100, 54, '#d11'); tulis('24 JAM', 154, 46, '#111'); tua() });
    P('dicari', () => { kertas('#efe3c4'); tulis('DICARI', 46, 54, '#3a2413', '400 {}px Chango'); c.fillStyle = '#6b5136'; c.fillRect(74, 78, 108, 98); c.fillStyle = '#efe3c4'; c.beginPath(); c.arc(128, 116, 22, 0, 7); c.fill(); c.beginPath(); c.arc(128, 184, 42, Math.PI, 0); c.fill(); tulis('cowok kelewat', 196, 25, '#3a2413'); tulis('ganteng', 222, 25, '#3a2413'); tua() });
    const semprot = (t, y, s, a, b) => { c.save(); c.translate(128, y); c.rotate(-.1); c.font = `400 ${s}px Chango, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.shadowColor = b; c.shadowBlur = 9; c.lineWidth = 13; c.strokeStyle = b; c.strokeText(t, 0, 0); c.shadowBlur = 0; c.fillStyle = a; c.fillText(t, 0, 0); c.fillStyle = b; for (let i = 0; i < 6; i++) c.fillRect(rnd(-90, 90), s * .3, 3, rnd(20, 62)); c.restore() }; P('jkt', () => semprot('JKT', 116, 100, '#38c6e8', '#152a6a')); P('coret', () => semprot('OYEN', 112, 78, '#ffb21f', '#7a1030'));
    P('karat', () => { for (let i = 0; i < 30; i++) { const x = rnd(16, 240), l = rnd(40, 230), w = rnd(4, 20), g = c.createLinearGradient(0, 10, 0, 10 + l); g.addColorStop(0, `rgba(${rnd(96, 140) | 0},${rnd(44, 66) | 0},18,${rnd(.3, .75)})`); g.addColorStop(1, 'rgba(90,40,14,0)'); c.fillStyle = g; c.fillRect(x - w / 2, 10, w, l) } });
    P('kelupas', () => { const L = (n, r0, col) => { c.fillStyle = col; for (const [x, y, r] of n) { c.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * 6.283, q = (r + r0) * (.72 + .28 * Math.sin(i * 2.7 + x) + rnd(.12)); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * .8) } c.fill() } }, n = [[118, 120, 72], [176, 176, 40], [70, 190, 28], [190, 72, 22]]; L(n, 9, '#efe9dc'); L(n, 0, '#8e8478'); c.globalCompositeOperation = 'source-atop'; for (let j = 0; j < 14; j++) for (let i = -1; i < 7; i++) if (Math.random() < .8 && (i - 2.6) ** 2 + (j - 6.5) ** 2 / 4 < 5) { c.fillStyle = `rgb(${rnd(140, 172) | 0},${rnd(72, 92) | 0},${rnd(50, 64) | 0})`; c.fillRect(i * 42 + (j % 2) * 21 + 2, j * 18 + 2, 38, 14) } c.globalCompositeOperation = 'source-over' });
    P('got', () => { const g = c.createRadialGradient(128, 128, 90, 128, 128, 126); g.addColorStop(0, '#0008'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.fillStyle = '#3d3b3a'; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.fill(); c.strokeStyle = '#7b7671'; c.lineWidth = 7; c.stroke(); c.fillStyle = '#66625d'; for (let i = -5; i < 6; i++) for (let j = -5; j < 6; j++) if (i * i + j * j < 26) c.fillRect(120 + i * 17, 120 + j * 17, 12, 12); tulis('DKI', 128, 34, '#c9c3ba') });
    P('daunkering', () => { for (let i = 0; i < 26; i++) { c.save(); c.translate(rnd(20, 236), rnd(20, 236)); c.rotate(rnd(6.28)); c.fillStyle = '#0005'; c.beginPath(); c.ellipse(2, 4, 13, 6, 0, 0, 7); c.fill(); c.fillStyle = pick(['#a8672a', '#c08a2e', '#7d5a24', '#8f9a35', '#b5491f']); c.beginPath(); c.ellipse(0, 0, rnd(9, 15), rnd(4, 7), 0, 0, 7); c.fill(); c.strokeStyle = '#0004'; c.beginPath(); c.moveTo(-13, 0); c.lineTo(13, 0); c.stroke(); c.restore() } });
    P('oli', () => { for (let i = 0; i < 16; i++) { const x = rnd(70, 186), y = rnd(60, 196), r = rnd(16, 58), g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(12,11,12,.42)'); g.addColorStop(1, 'rgba(12,11,12,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256) } });
    P('gelap', () => { const g = c.createLinearGradient(0, 0, 256, 0); g.addColorStop(.01, 'rgba(8,8,12,.72)'); g.addColorStop(.35, 'rgba(8,8,12,.3)'); g.addColorStop(1, 'rgba(8,8,12,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256) });
  }, Math.max(FINE, .75));

  const M = {
    jalan, dinding: F,
    trotoar: ground('trotoar', 'trotoar'), semen: tempel(new T.MeshStandardMaterial({ roughness: .92, vertexColors: true }), { serat: .42, debu: hd ? .6 : 0 }),
    tempelan: new T.MeshStandardMaterial({ map: tex(stk, { clamp: true }), transparent: true, depthWrite: false, roughness: .82, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 }),
    genteng: new T.MeshStandardMaterial({ map: foto.genteng_d, normalMap: foto.genteng_n, roughness: .85, vertexColors: true, side: T.DoubleSide }),
    rolling: new T.MeshStandardMaterial({ map: foto.rolling_d, normalMap: foto.rolling_n, roughness: .55, metalness: .25, vertexColors: true }), seng: new T.MeshStandardMaterial({ map: foto.seng_d, normalMap: foto.seng_n, roughness: .6, metalness: .3, vertexColors: true, side: T.DoubleSide }), kayu: new T.MeshStandardMaterial({ map: foto.papan_d, normalMap: foto.papan_n, roughness: .85, vertexColors: true }),
    cat: new T.MeshStandardMaterial({ roughness: .62, vertexColors: true }), kilap: new T.MeshPhysicalMaterial({ roughness: .3, metalness: .05, clearcoat: FINE > .6 ? 1 : 0, clearcoatRoughness: .05, vertexColors: true, envMapIntensity: 1.35 }),
    kain: new T.MeshStandardMaterial({ roughness: .95, vertexColors: true, side: T.DoubleSide }), logam: new T.MeshStandardMaterial({ roughness: .35, metalness: .8, vertexColors: true }),
    kaca: new T.MeshStandardMaterial({ color: 0x1d2a33, roughness: .05, metalness: .55, envMapIntensity: 1.9 }), nyala: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), papan,
kartu: new T.MeshStandardMaterial({ map: foto.pohon_d, normalMap: foto.pohon_n, alphaTest: .45, alphaToCoverage: true, color: new T.Color(1.55, 1.6, 1.35), roughness: .7, envMapIntensity: .8, side: T.DoubleSide, vertexColors: true }),
    kabel: new T.MeshBasicMaterial({ color: 0x17171a }), air: tempel(new T.MeshStandardMaterial({ color: 0x5a544c, roughness: .03, transparent: true, opacity: .93, envMapIntensity: .6, depthWrite: false }), { basah: 'air' }),
  };
  M.beling = new T.MeshStandardMaterial({ color: 0xcfe2ea, roughness: .05, metalness: .2, transparent: true, opacity: .22, envMapIntensity: 2.4, depthWrite: false });
  // Jemuran dan bendera nebeng material kain biar nggak nambah gambar. Yang goyang ditandain lewat uv, kain biasa uv-nya (0, 1) = diam
  M.jemur = { uv: a => { for (let i = 0; i < a.count; i++) a.setX(i, 0) } }; M.kibar = { uv: a => { for (let i = 0; i < a.count; i++) a.setY(i, 1) } }; tempel(M.kain, { goyang: 'kain' }); tempel(M.kartu, { goyang: 'daun', tipis: true });
  tempel(M.kilap, { debu: .6 }); tempel(M.cat, { debu: .7 });  tempel(M.logam, { debu: .7 });
  // Lingkaran cahaya lampu jalan di aspal, cuma keliatan malam
  const glow = canvas(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#ffd9a0'); g.addColorStop(.35, '#a8763a'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 128, 128) }, 1);
  M.cahaya = new T.MeshBasicMaterial({ map: tex(glow, { clamp: true }), blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false, polygonOffset: true, polygonOffsetFactor: -2 });

  // ---------------------------------------------------------------- Penyusun benda: bentuk digabung per material, jadi sekali gambar
  const C = new T.Color(), m4 = new T.Matrix4(), eu = new T.Euler(), qu = new T.Quaternion(), one = new T.Vector3(1, 1, 1);
  const potong = new TessellateModifier(5, 14), lentur = g => { g.computeBoundingBox(); const b = g.boundingBox; if (b.max.z - b.min.z < 6 || b.min.y > 1 || b.max.y - b.min.y > .7) return g; const h = potong.modify(g); return g.index ? mergeVertices(h) : h };
  class Susun {
    parts = new Map(); constructor(halus = false) { this.halus = halus }              // halus = pinggiran serong, buat benda yang dilihat dari dekat
    add(mat, g, p = [0, 0, 0], col = '#fff', r = [0, 0, 0]) {
      if (g.index) g = g.toNonIndexed(); g.applyMatrix4(m4.compose(new T.Vector3(...p), qu.setFromEuler(eu.set(...r)), one));
      const n = g.attributes.position.count; if (!g.attributes.color) { C.set(col); const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b } g.setAttribute('color', new T.BufferAttribute(a, 3)) }
      if (!g.attributes.uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2));
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
      g.morphAttributes = {}; if (mat.uv) { mat.uv(g.attributes.uv); mat = M.kain } else if (mat === M.kain) { const u = g.attributes.uv; for (let i = 0; i < n; i++) u.setXY(i, 0, 1) } if (!this.parts.has(mat)) this.parts.set(mat, []); this.parts.get(mat).push(g); return this;
    }
    box(mat, s, p, col, r) { const k = Math.min(...s); return this.add(mat, this.halus && FINE > .6 && k > .035 && mat !== M.nyala ? kotakSerong(s, Math.min(.04, k * .25)) : new T.BoxGeometry(...s), p, col, r) }
    decal(name, w, h, p, r = [0, 0, 0]) { const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv, i = TEMPEL.indexOf(name); for (let k = 0; k < 4; k++) uv.setXY(k, (i % 4 + .01 + uv.getX(k) * .98) / 4, 1 - ((i >> 2) + 1 - .01 - uv.getY(k) * .98) / 4); return this.add(M.tempelan, g, p, '#fff', r) }
    // Rampingin bagian atas: makin tinggi makin sempit, kayak bodi mobil asli
    ramping(y0, k, x0 = 0) { for (const l of this.parts.values()) for (const g of l) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > y0) p.setX(i, x0 + (p.getX(i) - x0) * (1 - (y - y0) * k)) } } return this }
    // Kotak yang gambarnya ngikutin ukuran asli: u meter dan v meter per satu gambar
    wall(mat, s, p, col, u, v = u, shift = 0) {
      const g = new T.BoxGeometry(...s), uv = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) { const w = Math.abs(n.getX(i)) > .5 ? s[2] : s[0], h = Math.abs(n.getY(i)) > .5 ? s[2] : s[1]; uv.setXY(i, uv.getX(i) * w / u + shift, Math.abs(n.getY(i)) > .5 ? .001 : uv.getY(i) * h / v) } return this.add(mat, g, p, col);
    }
    cyl(mat, a, b, h, p, col, r, seg = 12, open = false) { return this.add(mat, new T.CylinderGeometry(a, b, h, seg, 1, open), p, col, r) }
    ball(mat, a, p, col, s = [1, 1, 1], seg = 12) { const g = new T.SphereGeometry(a, seg, Math.ceil(seg * .7)); g.scale(...s); return this.add(mat, g, p, col) }
    sign(name, w, h, p, ry = 0, rx = 0) { const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv, i = at[name] ?? 0; for (let k = 0; k < 4; k++) uv.setXY(k, ((i % 4) + .004 + uv.getX(k) * .992) / 4, 1 - ((i >> 2) + 1 - .01 - uv.getY(k) * .98) / 8); return this.add(papan, g, p, '#fff', [rx, ry, 0]) }
    // Tanaman hasil foto: selembar gambar yang ngadep pemain. Setinggi h meter, balik = dicerminin
    kartu(n, x, y, z, h, balik = false, col = '#fff') { const [u, v, w, t, W, H, geser] = KARTU[n], q = h / H, g = new T.PlaneGeometry(W * q, h), a = g.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, u + (balik ? 1 - a.getX(i) : a.getX(i)) * w, v + a.getY(i) * t); return this.add(M.kartu, g, [x + geser * q * (balik ? -1 : 1), y + h / 2, z], col) }
    // Profil samping (z, y) yang ditebelin ke arah x
    slab(mat, pts, w, p, col, bevel = .04) { const s = new T.Shape((this.halus && bevel > .03 ? bulatin(pts, FINE > .6 ? [0, .33, .67, 1] : [0, .5, 1]) : pts).map(q => new T.Vector2(...q))); let g = new T.ExtrudeGeometry(s, { depth: w - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: this.halus && FINE > .6 ? 3 : 2, curveSegments: 6 }); if (this.halus) g = halusin(g); g.translate(0, 0, -(w - bevel * 2) / 2); g.rotateY(Math.PI / 2); return this.add(mat, g, p, col) }
    line(a, b, sag, r = .018) { const m = a.map((q, i) => (q + b[i]) / 2); m[1] -= sag * 2; return this.add(M.kabel, new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(...a), new T.Vector3(...m), new T.Vector3(...b)), 8, r, 3)) }
    // Bidang panjang dipotong-potong biar ikut melengkung bareng dunia. Kalau nggak, jalannya kaku dan benda di atasnya kelihatan ngambang
    build(shadow = true) { const g = new T.Group(); for (const [mat, list] of this.parts) { const q = mergeGeometries(list.map(lentur)), o = new T.Mesh(q, mat); q.computeBoundingSphere(); o.castShadow = shadow && ![M.nyala, M.cahaya, M.air, M.kabel, M.tempelan, M.beling].includes(mat) && !Object.values(jalan).includes(mat) && mat !== M.trotoar; o.receiveShadow = mat !== M.nyala && mat !== M.cahaya; g.add(o) } return g }
  }
  return { M, Susun, at, canvas, tex, foto };
}
