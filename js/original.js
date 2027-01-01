'use strict';
// ===== ORIGINAL: los futbolistas con la malla, el esqueleto (252 huesos) y los movimientos del juego, sin pasar por la postura de 13 giros de js/muestra.js =====
// El núcleo da 150 huesos por tic (escala, giro y posición respecto al padre). Los otros 102 son auxiliares que el juego calcula al dibujar: aquí se quedan en su reposo, salvo las torsiones de brazos y piernas (APROX)
// El tamaño lo pone el cuerpo que calcula el núcleo, así que lo que se ve es con lo que choca
{
  const unb64 = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), N = 252, C0 = 166, C1 = 226; // C0-C1: huesos de la cara; cada cabeza trae su propio reposo
  // [hueso, el que manda, parte de su giro sobre el eje, el giro se mide en el padre]: según dónde está cada uno a lo largo del brazo o la pierna
  const TW = [[93, 62, -.69], [96, 62, -.34], [99, 62, -.24], [135, 104, -.69], [138, 104, -.34], [141, 104, -.24], [65, 68, .36, 1], [66, 68, .66, 1], [107, 110, .36, 1], [108, 110, .66, 1], [38, 30, -.65], [53, 30, -.3], [11, 3, -.65], [26, 3, -.3], [35, 32, .5, 1], [8, 5, .5, 1]];
  // a × b, giros xyzw, en o[k…]
  const por = (o, k, ax, ay, az, aw, bx, by, bz, bw) => { o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; };
  const L = new Float32Array(N * 8), G = new Float32Array(N * 8), t4 = new Float32Array(4); // por hueso: giro, posición y escala; respecto al padre y en el campo
  const huesos = () => { const H = MODELS.huesos; if (!H.f) { H.f = { q: Float32Array.from(H.q), t: Float32Array.from(H.t), ib: unb64(H.ib, Float32Array) }; } return H; };
  // reposo de la cara de este modelo respecto al común: [giro que se antepone, posición que se suma] por hueso
  const cara = (H, ib) => {
    const D = new Float32Array((C1 - C0) * 7), A = new THREE.Matrix4(), B = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Vector3(), r = new THREE.Quaternion();
    for (let i = C0; i < C1; i++) { A.fromArray(ib, H.par[i] * 16); B.fromArray(ib, i * 16); A.elements[15] = B.elements[15] = 1; /* en el archivo vienen a 0 */ B.invert().premultiply(A).decompose(p, q, e); r.fromArray(H.f.q, i * 4).invert(); q.multiply(r); const o = (i - C0) * 7; q.toArray(D, o); for (let c = 0; c < 3; c++) D[o + 4 + c] = p.getComponent(c) / 30.48 - H.f.t[i * 3 + c]; } return D;
  };
  // otra equipación (js/equipaciones.js → M.ropa[k]): la malla del futbolista con otra camiseta, si cambia el cuello, y sus dos texturas. El resto se comparte. Los trozos acaban siempre en camiseta, pantalón y medias, piel, botas
  const viste = (M, R) => { const c = M.map.length - 4; R.map = M.map.slice(); R.map[c] = Cuerpo.textura(R.img[0]); R.map[c + 1] = Cuerpo.textura(R.img[1]); R.geo = M.geo; if (!R.malla) return;
    const V = M.geo, g = R.geo = new THREE.BufferGeometry(), une = (a, b) => { const o = new a.constructor(a.length + b.length); o.set(a); o.set(b, a.length); return o; }, n = V.attributes.position.count, I = V.index.array, J = unb64(R.malla.idx, Uint16Array).map(i => i + n);
    for (const k in V.attributes) { const a = V.attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(une(a.array, unb64(R.malla[k], a.array.constructor)), a.itemSize, a.normalized)); } g.setIndex(new THREE.BufferAttribute(une(I, J), 1)); V.groups.forEach((G, i) => i === c ? g.addGroup(I.length, J.length, i) : g.addGroup(G.start, G.count, i)); };
  globalThis.Original = class {
    // eq: equipación (0 = la de siempre). Las demás, solo si antes se ha pedido EQUIPACIONES.trae(id, eq)
    constructor(id, eq = 0) {
      const M = MODELS[id], H = huesos(); if (!M.geo) {
        const g = M.geo = new THREE.BufferGeometry(), set = (n, s, T, c, z) => g.setAttribute(n, new THREE.BufferAttribute(unb64(s, T), c, z)); set('position', M.pos, Float32Array, 3); set('normal', M.nor, Int8Array, 3, true); set('uv', M.uv, Float32Array, 2); set('skinIndex', M.ji, Uint8Array, 4); set('skinWeight', M.jw, Uint8Array, 4, true);
        g.setIndex(new THREE.BufferAttribute(unb64(M.idx, Uint16Array), 1)); M.groups.forEach(([s, c], i) => g.addGroup(s, c, i)); M.map = M.img.map(Cuerpo.textura); M.pos = M.nor = M.uv = M.ji = M.jw = M.idx = null;
        const ib = M.inv = H.f.ib.slice(); ib.set(unb64(M.ib, Float32Array), C0 * 16); M.cara = cara(H, ib);
      }
      const R = eq && M.ropa?.[eq] || M; if (!R.map) viste(M, R);
      this.M = M; this.alto = 1.8; this.giro = { value: .5 }; this.g = new THREE.Group(); const m = this.mesh = new THREE.SkinnedMesh(R.geo, R.map.map((t, i, { length: n }) => Luz.mat({ map: t, alphaTest: .4, side: 2 }, ['cara', 'ojo'][i] || ['camiseta', 'pantalon', 'piel', 'botas'][i - n + 4] || 'pelo', this.giro))); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
      const B = Array.from({ length: N }, () => new THREE.Bone()), k = this.k = new THREE.Skeleton(B, B.map(() => new THREE.Matrix4())); k.update = () => { if (k.boneTexture) k.boneTexture.needsUpdate = true; }; m.bind(k, new THREE.Matrix4()); this.g.add(m); // las matrices las escribe pinta, ya en el campo
    }
    // a, b: los 150 huesos del núcleo en dos tics seguidos (8 números: giro, posición y escala) · u: fracción entre los dos
    pinta(a, b, u) {
      const H = MODELS.huesos, { q: Q, t: T } = H.f, D = this.M.cara, ib = this.M.inv, S = this.k.boneMatrices;
      for (let i = 0; i < N; i++) { const o = i * 8, d = H.de[i] * 8; if (d < 0) { for (let c = 0; c < 4; c++) L[o + c] = Q[i * 4 + c]; for (let c = 0; c < 3; c++) L[o + 4 + c] = T[i * 3 + c]; L[o + 7] = 1; continue; }
        const w = a[d] * b[d] + a[d + 1] * b[d + 1] + a[d + 2] * b[d + 2] + a[d + 3] * b[d + 3] < 0 ? -u : u; let l = 0; for (let c = 0; c < 4; c++) { const x = L[o + c] = a[d + c] * (1 - u) + b[d + c] * w; l += x * x; } l = 1 / Math.sqrt(l || 1); for (let c = 0; c < 4; c++) L[o + c] *= l; for (let c = 4; c < 8; c++) L[o + c] = a[d + c] + (b[d + c] - a[d + c]) * u;
        if (i >= C0 && i < C1) { const k = (i - C0) * 7; por(L, o, D[k], D[k + 1], D[k + 2], D[k + 3], L[o], L[o + 1], L[o + 2], L[o + 3]); for (let c = 0; c < 3; c++) L[o + 4 + c] += D[k + 4 + c]; } }
      for (const [i, j, f, enPadre] of TW) { const o = j * 8, r = j * 4, x = -Q[r], y = -Q[r + 1], z = -Q[r + 2], w = Q[r + 3]; if (enPadre) por(t4, 0, L[o], L[o + 1], L[o + 2], L[o + 3], x, y, z, w); else por(t4, 0, x, y, z, w, L[o], L[o + 1], L[o + 2], L[o + 3]); let g = 2 * Math.atan2(t4[0], t4[3]); if (g > Math.PI) g -= 2 * Math.PI; else if (g < -Math.PI) g += 2 * Math.PI; g *= f / 2; const n = i * 8; por(L, n, Math.sin(g), 0, 0, Math.cos(g), L[n], L[n + 1], L[n + 2], L[n + 3]); }
      for (let i = 0; i < N; i++) {
        const o = i * 8, p = H.par[i] * 8; if (p < 0) { por(G, o, 0, 1, 0, 0, L[o], L[o + 1], L[o + 2], L[o + 3]); G[o + 4] = -L[o + 4]; G[o + 5] = L[o + 5]; G[o + 6] = -L[o + 6]; G[o + 7] = L[o + 7]; } // media vuelta, como mira nuestra cámara
        else { const x = G[p], y = G[p + 1], z = G[p + 2], w = G[p + 3], s = G[p + 7], X = L[o + 4] * s, Y = L[o + 5] * s, Z = L[o + 6] * s, t = 2 * (y * Z - z * Y), v = 2 * (z * X - x * Z), n = 2 * (x * Y - y * X); por(G, o, x, y, z, w, L[o], L[o + 1], L[o + 2], L[o + 3]); G[o + 4] = G[p + 4] + X + w * t + y * n - z * v; G[o + 5] = G[p + 5] + Y + w * v + z * t - x * n; G[o + 6] = G[p + 6] + Z + w * n + x * v - y * t; G[o + 7] = s * L[o + 7]; }
        const x = G[o], y = G[o + 1], z = G[o + 2], w = G[o + 3], k = G[o + 7] * PIE / 30.48, m = i * 16, a0 = (1 - 2 * (y * y + z * z)) * k, a1 = 2 * (x * y + z * w) * k, a2 = 2 * (x * z - y * w) * k, b0 = 2 * (x * y - z * w) * k, b1 = (1 - 2 * (x * x + z * z)) * k, b2 = 2 * (y * z + x * w) * k, c0 = 2 * (x * z + y * w) * k, c1 = 2 * (y * z - x * w) * k, c2 = (1 - 2 * (x * x + y * y)) * k;
        for (let c = 0; c < 16; c += 4) { const e = ib[m + c], f = ib[m + c + 1], g = ib[m + c + 2], h = c === 12 ? PIE : 0; S[m + c] = a0 * e + b0 * f + c0 * g + G[o + 4] * h; S[m + c + 1] = a1 * e + b1 * f + c1 * g + G[o + 5] * h; S[m + c + 2] = a2 * e + b2 * f + c2 * g + G[o + 6] * h; S[m + c + 3] = c === 12 ? 1 : 0; }
      }
      const rumbo = (i, j) => Math.atan2(G[i * 8 + 4] - G[j * 8 + 4], G[i * 8 + 6] - G[j * 8 + 6]), d = rumbo(62, 104) - rumbo(3, 30); this.giro.value = Math.max(0, Math.min(1, .5 - (d - Math.PI * Math.round(d / Math.PI)) / 1.2)); // giro de los hombros sobre la cadera, para las arrugas (APROX: 0,6 rad = del todo)
      this.alto = 1.86 * G[2 * 8 + 7]; // de pie
    }
    fuera() { this.mesh.material.forEach(m => m.dispose()); this.k.dispose(); this.g.removeFromParent(); }
  };
}
