'use strict';
// ===== CUERPO: el esqueleto de cada modelo movido por la postura del motor (58 números, ver js/muestra.js; aquí se usan 0-54) =====
// Huesos (node_N): 2 pelvis · 16-17 tronco · 46-47 cuello y cabeza · 18-21 / 32-35 clavícula, brazo, codo y muñeca derechos / izquierdos · 9-11 / 13-15 muslo, rodilla y tobillo
{
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Qt = () => new THREE.Quaternion(), unb64 = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
  const PIERNA = .86, ESCALA = .86 / 8.92, HOMBRO = 1.4, TALLA = {}, RX = V3(-1, 0, 0), LX = V3(1, 0, 0), DN = V3(0, -1, 0), v1 = V3(), v2 = V3(), v3 = V3(); // ESCALA: la de Goku (pierna de 0,86 m), común a todos · HOMBRO: altura de hombros del cuerpo adulto del núcleo; quien no llega juega con un cuerpo de choque más pequeño (talla) · TALLA: retoque por personaje, p. ej. { krillin: 1.1 }. Futbolistas: 0,939, su altura real en la escala de la pista (0,9662 = 0,2945 / 0,3048 m por pie). NBA: su altura real en esa misma escala (1,088 = coronilla / hueso de la cabeza en los modelos de 2K)
  // luz suave con contorno claro para que el personaje destaque del suelo
  function mat(o, borde = .55) {
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, ...o });
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float rimV = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 2.6); outgoingLight += rimV * ${borde} * (diffuseColor.rgb * .5 + .5);\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'rim' + borde; return m;
  }
  const textura = im => { const t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; };
  // NBA: altura y peso reales (FICHAS[id][27] en cm y [28] en kg). El modelo de 2K ya trae la talla de cada uno en el esqueleto (cabeza a 0,857 de su altura); el peso ensancha tronco, brazos y piernas alrededor de sus huesos, sin tocar cabeza, manos ni pies (APROX: 0,5 kg por cm = como viene)
  const medidas = id => { const F = typeof FICHAS === 'undefined' ? null : FICHAS[id]; return F?.[27] ? { cm: F[27], g: id.startsWith('wwe_') ? 0 : /* los de la WWE ya traen su anchura */ Math.max(.95, Math.min(1.15, Math.sqrt(F[28] / F[27] / .5))) - 1 } : null; };
  const ensancha = (M, g) => {
    const at = {}, B = M.bones; B.forEach(([n, , x, y, z]) => { at[n] = [x, y, z]; }); const lado = n => n >= 19 && n <= 31 ? 19 : n >= 33 && n <= 45 ? 33 : n >= 9 && n <= 11 ? 9 : n >= 13 && n <= 15 ? 13 : 0, mueve = n => g * (lado(n) ? at[lado(n)][0] : n === 18 || n === 32 ? at[n][0] : 0);
    const H = B.map(([n]) => { const s = mueve(n), sig = [19, 20, 33, 34, 9, 10, 13, 14].includes(n) ? at[n + 1] : null; if (sig) { const o = at[n], d = sig.map((v, i) => v - o[i]), L = Math.hypot(...d); return { s, o, d: d.map(v => v / L) }; } return { s, t: !lado(n) && n >= 2 && n <= 32, o: at[n] }; });
    const P = unb64(M.pos, Float32Array).slice(), J = unb64(M.ji, Uint8Array), W = unb64(M.jw, Float32Array);
    for (let v = 0; v < P.length / 3; v++) { const p = [P[3 * v], P[3 * v + 1], P[3 * v + 2]], m = [0, 0, 0]; for (let q = 4 * v; q < 4 * v + 4; q++) { const w = W[q], h = H[J[q]]; if (!w || !h) continue; if (h.d) { const e = p.map((x, i) => x - h.o[i]), l = e[0] * h.d[0] + e[1] * h.d[1] + e[2] * h.d[2]; for (let i = 0; i < 3; i++) m[i] += w * g * (e[i] - l * h.d[i]); m[0] += w * h.s; } else if (h.t) { m[0] += w * g * p[0]; m[2] += w * g * (p[2] - at[2][2]); } else m[0] += w * h.s; } for (let i = 0; i < 3; i++) P[3 * v + i] += m[i]; }
    M.pos = P; M.bones = B.map(b => { const c = [...b]; c[2] += mueve(b[0]); return c; });
  };
  globalThis.Cuerpo = class {
    static mat = mat; static textura = textura; // también las usa js/original.js
    constructor(id) {
      const M = this.M = MODELS[id], at = this.at = {}, R = medidas(id); if (R && !M.geo) ensancha(M, R.g); M.bones.forEach(([n, , x, y, z, , , , , mx, my, mz]) => { at[n] = mx === undefined ? V3(x, y, z) : V3(mx, my, mz); }); // Naruto: la malla viene con los brazos caídos y el hueso trae aparte su giro y su sitio en ella (mx, my, mz)
      if (!M.geo) {
        const g = M.geo = new THREE.BufferGeometry(), set = (n, s, T, c) => g.setAttribute(n, new THREE.BufferAttribute(unb64(s, T), c)); g.setAttribute('position', new THREE.BufferAttribute(M.pos.buffer ? M.pos : unb64(M.pos, Float32Array), 3)); set('normal', M.nor, Float32Array, 3); set('uv', M.uv, Float32Array, 2); set('skinIndex', M.ji, Uint8Array, 4); set('skinWeight', M.jw, Float32Array, 4);
        g.setIndex(new THREE.BufferAttribute(unb64(M.idx, Uint16Array), 1)); M.groups.forEach(([s, c], i) => g.addGroup(s, c, i)); g.computeBoundingBox();
        M.map = M.img.map(textura);
      }
      const k = this.k = R ? R.cm * .01 * .9662 / (1.088 * at[47].y) : ESCALA * (TALLA[id] || (FUTBOL[id.split('_').pop()] ? .939 : 1)); this.talla = R || FUTBOL[id.split('_').pop()] ? 1 : Math.min(1, at[19].y * k / HOMBRO); this.pz = k * (at[9].distanceTo(at[10]) + at[10].distanceTo(at[11])) / PIERNA; // pz: lo que la cadera sube, baja y se desplaza, según la pierna · talla: lo que encogen en el núcleo su esqueleto y sus cápsulas de choque (js/nucleo.js)
      this.alto = M.geo.boundingBox.max.y * k;
      const B = this.b = M.bones.map(() => new THREE.Bone()); this.q = B.map(Qt); B.forEach((b, i) => { const [n, p] = M.bones[i]; b.position.copy(at[n]); if (p >= 0) { b.position.sub(at[M.bones[p][0]]); B[p].add(b); } });
      const m = this.mesh = new THREE.SkinnedMesh(M.geo, M.map.map(t => mat({ map: t, alphaTest: .4, side: 2 }))); m.castShadow = true; m.frustumCulled = false; M.bones.forEach(([, p], i) => { if (p < 0) m.add(B[i]); });
      m.bind(new THREE.Skeleton(B, M.bones.map(([n]) => new THREE.Matrix4().makeTranslation(-at[n].x, -at[n].y, -at[n].z))), new THREE.Matrix4()); m.scale.setScalar(k); this.g = new THREE.Group(); this.g.add(m);
      // lo que falta en cada hueso para estar recto como los de la postura
      const fix = (a, b, d) => Qt().setFromUnitVectors(at[b].clone().sub(at[a]).normalize(), d); this.fix = { 19: fix(19, 20, RX), 20: fix(20, 21, RX), 33: fix(33, 34, LX), 34: fix(34, 35, LX), 9: fix(9, 10, DN), 10: fix(10, 11, DN), 13: fix(13, 14, DN), 14: fix(14, 15, DN) };
      this.Q = {}; for (const n of [2, 3, 8, 12, 16, 17, 18, 32, 46, 47, 19, 20, 21, 33, 34, 35, 9, 10, 11, 13, 14, 15]) this.Q[n] = Qt();
      // 1 postura · 2 ropa, pelo y cola que ondean · 3-4 dedos · 0 siguen al hueso padre
      this.tipo = M.bones.map(([n]) => this.Q[n] ? 1 : n >= 4 && n <= 7 || n >= 71 && n <= 74 || n >= 80 && n <= 90 || n >= 100 && n < 150 && id.startsWith('nar_') ? 2 : n >= 23 && n <= 30 ? 3 : n >= 37 && n <= 44 ? 4 : 0); this.dedos = [Qt().setFromAxisAngle(V3(0, 0, 1), .5), Qt().setFromAxisAngle(V3(0, 0, 1), -.5)]; this.onda = Qt(); this.on = 0;
    }
    // s: postura · vel: metros por segundo (solo para que ondee la ropa) · dt en segundos
    pinta(s, vel = 0, dt = 0) {
      const Q = this.Q, at = this.at, k = this.k, G = (n, j) => Q[n].fromArray(s, j * 4); G(2, 0); Q[3].copy(Q[2]); Q[8].copy(Q[2]); Q[12].copy(Q[2]); G(17, 1); Q[16].copy(Q[2]).slerp(Q[17], .5); Q[18].copy(Q[17]); Q[32].copy(Q[17]); G(47, 2); Q[46].copy(Q[17]).slerp(Q[47], .5);
      for (const [n, j] of [[19, 3], [20, 4], [33, 5], [34, 6], [9, 7], [10, 8], [13, 10], [14, 11]]) G(n, j).multiply(this.fix[n]); Q[21].copy(Q[20]); Q[35].copy(Q[34]); G(11, 9); G(15, 12);
      const piv = v1.set(s[53] * this.pz, at[2].y * k + s[52] * this.pz, s[54] * this.pz), D = (x, y, q) => v2.addScaledVector(v3.copy(at[y]).sub(at[x]).applyQuaternion(q), k), pie = n => { v2.copy(piv); D(2, n, Q[2]); D(n, n + 1, Q[n]); D(n + 1, n + 2, Q[n + 1]); return v2.y - at[n + 2].y * k; };
      piv.y -= Math.min(0, pie(9), pie(13)); // los pies nunca bajan del suelo; si están en el aire, ahí se quedan
      this.on += (Math.min(.95, vel * .13) - this.on) * Math.min(1, dt * 8); this.onda.setFromAxisAngle(LX, this.on);
      const M = this.M.bones; for (let i = 0; i < M.length; i++) { const [n, pr] = M[i], P = pr < 0 ? null : this.q[pr], q = this.q[i], t = this.tipo[i]; if (t === 1) q.copy(Q[n]); else if (!P) q.identity(); else if (t === 2) q.copy(P).slerp(this.onda, .4); else if (t > 2) q.copy(P).multiply(this.dedos[t - 3]); else q.copy(P); const b = this.b[i]; if (P) b.quaternion.copy(P).invert().multiply(q); else b.quaternion.copy(q); if (n === 2) { b.position.copy(piv).divideScalar(k); if (pr >= 0) b.position.sub(at[M[pr][0]]); } }
    }
    fuera() { this.mesh.material.forEach(m => m.dispose()); this.mesh.skeleton.dispose(); this.g.removeFromParent(); }
  };
}
