// Rumput emas, cemara gunung, semak, dan batu vulkanik. Semuanya instansi per petak supaya mudah dipangkas.
import * as T from 'three';
import { pasang } from './suasana.js';
import { derau, halus, RETAK } from './medan.js';

let bibit = 9; const acak = () => { bibit = (bibit * 16807) % 2147483647; return bibit / 2147483647; }, R = (a, b) => a + (b - a) * acak();
const O = new T.Object3D(), W = new T.Color();

function matDaun(tex, { tembus = .5, angin = .1, tinggi = 1, kunci, potong = .42 }) {
  const m = new T.MeshStandardMaterial({ map: tex, alphaTest: potong, side: T.DoubleSide, roughness: .85, envMapIntensity: .9 });
  m.alphaToCoverage = true;
  m.onBeforeCompile = s => {
    pasang(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWaktu; uniform vec2 uAngin; uniform vec3 uPemain;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize( mix( normal, vec3( 0., 1., 0. ), .82 ) );')
      .replace('#include <project_vertex>', `vec4 mvPosition = vec4( transformed, 1. );
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix*mvPosition;
        #endif
        vec4 wq = modelMatrix*mvPosition; float hh = max( position.y/${tinggi.toFixed(2)}, 0. ); hh *= hh;
        float g = sin( uWaktu*2.1 + wq.x*.35 + wq.z*.27 )*.5 + sin( uWaktu*5.3 + wq.x*1.7 + wq.z*1.1 )*.22 + .45; wq.xz += uAngin*g*hh*${angin.toFixed(3)};
        ${kunci === 'rumput' ? 'vec2 pd = wq.xz - uPemain.xz; float pl = length( pd ); wq.xz += pd/max( pl, .05 )*hh*.38*( 1. - smoothstep( .1, .75, pl ) );' : ''}
        mvPosition = viewMatrix*wq; gl_Position = projectionMatrix*mvPosition;`);
    if (kunci) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float tg = vMapUv.y; diffuseColor.a *= .50 + .50*smoothstep( .02, .42, tg ); diffuseColor.rgb = mix( vec3( dot( diffuseColor.rgb, vec3( .33 ) ) )*vec3( 1.06, .98, .84 ), diffuseColor.rgb, .62 )*mix( .30, 1.02, smoothstep( .0, .55, tg ) );`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { vec3 vd = normalize( vDunia - uMata ); float bk = pow( max( dot( vd, uSurya ), 0. ), 2.5 ); reflectedLight.directDiffuse += directionalLights[0].color*suryaMedan()*diffuseColor.rgb*( ${(tembus * .16).toFixed(3)} + ${(tembus * .5).toFixed(3)}*bk )*mix( .45, 1., shadowTembus ); }
        #endif`)
      .replace('#include <lights_fragment_begin>', 'float shadowTembus = 1.;\n#include <lights_fragment_begin>\n#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0\n shadowTembus = receiveShadow ? getShadow( directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, directionalLightShadows[0].shadowIntensity, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0] ) : 1.;\n#endif');
  };
  m.customProgramCacheKey = () => 'daun' + (kunci || '') + angin + tembus + tinggi;
  return m;
}
const gabung = gs => { let v = 0, i = 0; for (const g of gs) { v += g.attributes.position.count; i += g.index.count; } const o = new T.BufferGeometry(), idx = new Uint32Array(i); const nama = ['position', 'normal', 'uv'], uk = [3, 3, 2], ar = uk.map(k => new Float32Array(v * k)); let a = 0, b = 0;
  for (const g of gs) { nama.forEach((n, k) => ar[k].set(g.attributes[n].array, a * uk[k])); for (let k = 0; k < g.index.count; k++) idx[b++] = g.index.array[k] + a; a += g.attributes.position.count; } nama.forEach((n, k) => o.setAttribute(n, new T.BufferAttribute(ar[k], uk[k]))); o.setIndex(new T.BufferAttribute(idx, 1)); return o; };
const silang = (w, h, n = 2, bengkok = 0) => gabung(Array.from({ length: n }, (_, i) => { const g = new T.PlaneGeometry(w, h, 1, 2).translate(0, h / 2, 0); if (bengkok) { const p = g.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, bengkok * (p.getY(k) / h) ** 2); } return g.rotateY(i * Math.PI / n + .2); }));

export function buatTumbuhan(scene, med, tek, model, mutu) {
  const { M, N } = med, P = {}, petak = [];
  const taruh = (geo, mat, isi, { bayang = false, terima = true, jarak = 150 } = {}) => { // kelompokkan per 45 m jalur
    const kel = new Map(); for (const q of isi) { const k = Math.floor(q.s / 45); (kel.get(k) || kel.set(k, []).get(k)).push(q); }
    for (const a of kel.values()) {
      const im = new T.InstancedMesh(geo, mat, a.length); let x = 0, z = 0;
      a.forEach((q, i) => { O.position.set(q.x, q.y, q.z); O.rotation.set(q.rx || 0, q.r, q.rz || 0); O.scale.set(q.k * (q.kx || 1), q.k * (q.ky || 1), q.k * (q.kx || 1)); O.updateMatrix(); im.setMatrixAt(i, O.matrix); im.setColorAt(i, W.setRGB(q.c * (q.cr || 1), q.c, q.c * (q.cb || 1))); x += q.x; z += q.z; });
      im.castShadow = bayang; im.receiveShadow = terima; im.computeBoundingSphere(); scene.add(im); petak.push({ im, x: x / a.length, z: z / a.length, jarak });
    }
  };
  const titik = (s, d, tenggelam = 0) => { med.titik(s, d, P); return { s, d, x: P.x, z: P.z, y: (Math.abs(d) < 30 ? med.tinggiSD(s, d) : med.tinggi(P.x, P.z)) - tenggelam }; };
  const jauhRetak = s => RETAK.every(r => Math.abs(s - r.s) > 2.5);

  // ---- rumput
  const a = [], b = [], nr = mutu.rumput;
  for (let i = 0; i < nr; i++) {
    const s = acak() < .72 ? R(-5, M.lantai + 10) : R(M.lantai, M.kakiTangga - 60), sisi = acak() < .5 ? -1 : 1, d = sisi * (2.7 + Math.pow(acak(), 1.7) * 30); med.titik(s, d, P); const w = med.topeng(P.x, P.z, 0), padat = derau(P.x * .13, P.z * .13);
    const pel = s < M.lantai - 20 ? .35 + .65 * w : w * .9; if (acak() > pel * halus(.25, .6, padat + .12) * (s > M.lantai - 20 ? .6 : 1) || !jauhRetak(s) || (Math.abs(d) < 3.6 && acak() < .5)) continue;
    const q = titik(s, d, .05); q.r = R(0, 6.28); q.k = R(.75, 1.5) * (.7 + padat * .6); q.c = R(.72, 1.08); q.cb = R(.75, 1.05); q.cr = R(.95, 1.06); (acak() < .62 ? a : b).push(q);
  }
  const o1 = { tembus: .75, angin: .16, tinggi: .6, kunci: 'rumput' }; taruh(silang(1.25, .62, 2, .06), matDaun(tek.rumput, o1), a, { jarak: 95 }); taruh(silang(1.25, .72, 2, .08), matDaun(tek.rumput2, o1), b, { jarak: 95 });
  // ---- semak
  const c = []; for (let i = 0; i < 420; i++) { const s = R(-4, M.lantai + 60), sisi = acak() < .5 ? -1 : 1, d = sisi * R(5, 34); med.titik(s, d, P); if (acak() > med.topeng(P.x, P.z, 0) * 1.1) continue; const q = titik(s, d, .08); q.r = R(0, 6.28); q.k = R(.7, 1.9); q.c = R(.6, 1); c.push(q); }
  taruh(silang(1.5, 1, 3), matDaun(tek.semak, { tembus: .4, angin: .05, tinggi: 1 }), c, { bayang: true, jarak: 130 });
  // ---- cemara: batang + dahan kartu
  const kulit = new T.MeshStandardMaterial({ color: 0x4a3f35, roughness: .95 }), daun = matDaun(tek.pinus, { tembus: .32, angin: .10, tinggi: 9, potong: .36 }), daun2 = matDaun(tek.pinus2, { tembus: .32, angin: .25, tinggi: 9, potong: .3 });
  const pohon = v => {
    const t = 9, bt = [], gb = []; const lk = x => Math.sin(x * .5 + v) * .22 * (x / t);
    for (let i = 0; i < 6; i++) { const y0 = t * i / 6, y1 = t * (i + 1) / 6, g = new T.CylinderGeometry(.19 * (1 - (i + 1) / 6.4), .19 * (1 - i / 6.4), y1 - y0 + .04, 7, 1, true).translate(lk((y0 + y1) / 2), (y0 + y1) / 2, 0); gb.push(g); }
    for (let i = 0; i < 54; i++) { const f = .20 + .80 * (i / 54), y = t * f, p = (1 - f) * 2.7 + .55, az = i * 2.4 + v; const g = new T.PlaneGeometry(p * .80, p * 1.15).translate(0, p * .50, 0); g.rotateY(R(-.5, .5)); g.rotateX(Math.PI / 2 - .35 - f * .75 + R(-.15, .15)); g.rotateY(az); g.translate(lk(y), y, 0); const n = g.attributes.normal, q = g.attributes.position; for (let k = 0; k < n.count; k++) { const x = q.getX(k), z = q.getZ(k), l = Math.hypot(x, .8, z); n.setXYZ(k, x / l, .8 / l, z / l); } bt.push(g); }
    return [gabung(gb), gabung(bt)];
  };
  const dekat = [[], [], []], jauh = [];
  const L = [[14, 6.5], [26, -9], [38, 8], [61, 7], [74, -8.5], [90, 10], [112, 7.5], [128, -10], [152, 8.5], [171, 12], [186, -9], [214, 9], [236, -11], [262, 9.5], [288, 13], [306, -12]];
  for (const [s, d] of L) { const n = 1 + (acak() * 3 | 0); for (let i = 0; i < n; i++) { const q = titik(s + R(-5, 5) * (i > 0), d + Math.sign(d) * R(0, 7) * (i > 0), .2); q.r = R(0, 6.28); q.k = R(.75, 1.25); q.c = R(.8, 1.05); dekat[i % 3].push(q); } }
  for (let i = 0; i < 46; i++) { const s = R(0, 330), d = (acak() < .5 ? -1 : 1) * R(16, 60), q = titik(s, d, .2); if (q.y < 5) continue; q.r = R(0, 6.28); q.k = R(.7, 1.3); q.c = R(.75, 1); dekat[i % 3].push(q); }
  dekat.forEach((q, v) => { const [g1, g2] = pohon(v * 2.1); taruh(g1, kulit, q, { bayang: true, jarak: 420 }); taruh(g2, daun, q, { bayang: true, jarak: 420 }); });
  for (let i = 0; i < 9000 && jauh.length < mutu.pohonJauh; i++) { const x = R(-900, 900), z = R(-1000, 860), y = med.dasar(x, z); if (y < 14 || y > 150) continue; const w = med.topeng(x, z, 0); if (acak() > w * w * halus(.42, .62, derau(x * .02 + 9, z * .02))) continue; const q = med.dekat(x, z); if (q && q.l < 40) continue; if (Math.hypot(x + 70, z + 500) < 330) continue; jauh.push({ s: 0, x, y: y - .5, z, r: R(0, 6.28), k: R(6, 10.5), c: R(.6, .95) }); }
  const kj = new Map(); for (const q of jauh) { q.s = (Math.floor(q.x / 300) * 40 + Math.floor(q.z / 300) + 2000) * 45; } taruh(silang(.72, 1.08, 2), daun2, jauh, { terima: false, jarak: 1500 });
  // ---- batu
  const kecil = [], sedang = [];
  for (let i = 0; i < mutu.batu; i++) { const s = R(-5, N + 8), d = (acak() < .5 ? -1 : 1) * (1.0 + Math.pow(acak(), 1.4) * 27); if (s > M.kakiTangga - 6 && s < M.puncakTangga + 4 && Math.abs(d) < 3.6) continue; if (s < M.lantai - 40 && Math.abs(d) < 2.4) continue; if (!jauhRetak(s)) continue; const q = titik(s, d); if (derau(q.x * .1, q.z * .1) < .42) continue; q.k = .05 + Math.pow(acak(), 4) * .30; if (Math.abs(d) < med.setengah(s)) q.k = Math.min(q.k, .10); q.y -= q.k * .12; q.r = R(0, 6.28); q.rx = R(-.4, .4); q.rz = R(-.4, .4); q.c = R(.8, 1.15); kecil.push(q); }
  for (let i = 0; i < 190; i++) { const s = R(0, N + 6), d = (acak() < .5 ? -1 : 1) * R(1, 1) * (med.setengah(s) + R(1.6, 22)); if (s > M.kakiTangga - 6 && s < M.puncakTangga + 4 && Math.abs(d) < 5) continue; if (s > M.puncakTangga && Math.abs(d) < 4) continue; const q = titik(s, d); q.k = R(.5, 1.0) * (acak() < .22 ? 2.8 : 1); q.y -= q.k * .24; q.r = R(0, 6.28); q.rx = R(-.2, .2); q.rz = R(-.2, .2); q.c = R(.75, 1.05); sedang.push(q); }
  const ambil = g => { let m; g.scene.traverse(o => { if (o.isMesh) m = o; }); m.updateWorldMatrix(true, false); const e = m.geometry.clone().applyMatrix4(m.matrixWorld); m.material.roughness = 1; m.material.color?.setRGB(.60, .62, .66); m.material.metalness = 0; m.material.metalnessMap = null; m.material.aoMap = null; return [e, m.material]; };
  const bt = [model.batu1, model.batu3, model.batu4].map(ambil);
  bt.forEach(([g, m], k) => { taruh(g, m, sedang.filter((_, i) => i % 3 === k), { bayang: true, jarak: 260 }); }); const kk = bt[0]; const gk = ambil(model.kerikil)[0]; taruh(gk, kk[1], kecil, { bayang: false, jarak: 55 });
  return { batu: bt, sembunyi(p) { for (const e of petak) e.im.visible = Math.hypot(e.x - p.x, e.z - p.z) < e.jarak * mutu.pandang + 30; } };
}
