'use strict';
// ===== CUERPO: el esqueleto de cada modelo movido por la postura del motor (58 números, ver js/muestra.js; aquí se usan 0-54) =====
// Huesos (node_N): 2 pelvis · 16-17 tronco · 46-47 cuello y cabeza · 18-21 / 32-35 clavícula, brazo, codo y muñeca derechos / izquierdos · 9-11 / 13-15 muslo, rodilla y tobillo
{
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Qt = () => new THREE.Quaternion(), unb64 = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
  const PIERNA = .86, ESCALA = .86 / 8.92, HOMBRO = 1.4, TALLA = {}, RX = V3(-1, 0, 0), LX = V3(1, 0, 0), DN = V3(0, -1, 0), v1 = V3(), v2 = V3(), v3 = V3(), o1 = V3(), dir = V3(), rep = V3(), ac = V3(), p1 = V3(), p2 = V3(), u1 = V3(), u2 = V3(), ax = V3(), vp = V3(), inv = Qt(); // ESCALA: la de Goku (pierna de 0,86 m), común a todos · HOMBRO: altura de hombros del cuerpo adulto del núcleo; quien no llega juega con un cuerpo de choque más pequeño (talla) · TALLA: retoque por personaje, p. ej. { krillin: 1.1 }. Futbolistas: 0,939, su altura real en la escala de la pista (0,9662 = 0,2945 / 0,3048 m por pie). NBA: su altura real en esa misma escala (1,088 = coronilla / hueso de la cabeza en los modelos de 2K)
  // luz mate: sin contorno blanco ni la curva de color de la pantalla (la pista tampoco la lleva). lugar: { value } con la luz del trozo de suelo que pisa (Escena.lugar) · borde: cuánto cielo recoge el contorno, siempre del color de la propia tela
  function mat(o, borde = .22, lugar = { value: 1 }) {
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, toneMapped: false, ...o });
    m.onBeforeCompile = s => {
      s.uniforms.lugar = lugar; s.vertexShader = 'varying float vAlto;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvAlto = (modelMatrix * vec4(transformed, 1.)).y;');
      s.fragmentShader = 'uniform float lugar; varying float vAlto;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `float rimV = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.); outgoingLight *= (1. + rimV * ${borde}) * lugar * mix(.72, 1., smoothstep(0., .7, vAlto)); // cerca del suelo llega menos luz
        outgoingLight = mix(vec3(dot(outgoingLight, vec3(.3, .59, .11))), outgoingLight, .92); outgoingLight = min(outgoingLight, .75) + .25 * (1. - exp(-4. * max(outgoingLight - .75, 0.))); // los blancos no se queman
        #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'mate' + borde; return m;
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
  // ===== lo que cuelga: capas, colas, alas, faldones, pelo y barbas. Cada hueso es un péndulo ligero en el mundo: tira de él su sitio de reposo, pesa según lo que cuelgue, el aire lo frena (por eso se queda atrás al correr) y no atraviesa las piernas. NUESTRO =====
  // por hueso: i, p (padre), d (hacia dónde apunta en reposo), l (largo), cae (0-1, cuánto cuelga), tira (fuerza hacia su reposo), aire (freno, 1/s), tope (giro máximo), vaiven (las colas se mecen solas), r (hueco con muslos y piernas), t (hueso del tronco o la cabeza del que sale), s (-1 si va por detrás, 1 por delante: no cruza al otro lado)
  const suelto = (n, pn, id) => n >= 4 && n <= 7 || n >= 71 && n <= 74 || n >= 80 && n <= 90 || n >= 55 && n <= 57 && pn === 47 || n >= 100 && n < 150 && id.startsWith('nar_') || n < 0, SEG = [[9, 10], [10, 11], [13, 14], [14, 15]];
  const aSeg = (p, a, b, o) => { o.copy(b).sub(a); const t = Math.max(0, Math.min(1, v3.copy(p).sub(a).dot(o) / (o.lengthSq() || 1))); return o.multiplyScalar(t).add(a).sub(p).negate(); }; // de lo más cercano del segmento al punto
  const cose = (M, C) => { const J = unb64(M.ji, Uint8Array), W = unb64(M.jw, Float32Array), j = unb64(C.j, Uint8Array), w = unb64(C.w, Uint8Array); unb64(C.i, Uint16Array).forEach((v, n) => { for (let q = 0; q < 4; q++) { J[v * 4 + q] = j[n * 4 + q]; W[v * 4 + q] = w[n * 4 + q] / 255; } }); M.ji = J; M.jw = W; M.bones = [...M.bones, ...C.bones]; M.cosido = 1; }; // los huesos de assets/capas.js, para las capas que no traen
  // alas que baten, siempre abiertas: huesos de los que salen, tamaño y cuánto se abre cada articulación, desde la raíz (radianes). NUESTRO
  const ALAS = { wc_illidantempestira: [[-4, -5], .5, []], wc_lordkazzak: [[-2, -3], .5, []], wc_malganis: [[-3, -4], .5, [.25]], wc_varimathras: [[-2, -3], .5, [.25]], wc_reinadesangrelanathel: [[-1, -2], .5, [.1]], wc_teronsanguino: [[-1, -2], .6, [-.6, 0, 0, 1.1]] };
  const bate = (B, i, at, [R, z, abre]) => {
    let r = i, g = 0; while (r >= 0 && !R.includes(B[r][0])) { r = B[r][1]; g++; } if (r < 0) return;
    const o = at[B[r][0]], lado = Math.sign(o.x), d = V3(); B.forEach(([n], j) => { let a = j; while (a > r) a = B[a][1]; if (a === r && at[n].x * lado > .1) { v1.copy(at[n]).sub(o).setY(0); if (v1.length() > d.length()) d.copy(v1); } }); // d: hacia dónde va la punta más lejana, visto desde arriba
    const giro = Qt().setFromUnitVectors(d.normalize(), V3(lado * .94, 0, -.34)); return { i, p: B[i][1], g, lado, abre: abre[g] || 0, giro, eje: V3(0, 0, 1).applyQuaternion(giro.clone().invert()), z };
  };
  const telas = (M, at, id, k) => {
    const B = M.bones, S = B.map(([n, p]) => p >= 0 && suelto(n, B[p][0], id)); if (!S.includes(true)) return [];
    const P = M.pos.buffer ? M.pos : unb64(M.pos, Float32Array), J = M.ji.buffer ? M.ji : unb64(M.ji, Uint8Array), W = M.jw.buffer ? M.jw : unb64(M.jw, Float32Array), w = B.map(() => 0), c = B.map(() => V3()); for (let q = 0; q < J.length; q++) if (W[q] && S[J[q]]) { const v = (q >> 2) * 3; w[J[q]] += W[q]; c[J[q]].addScaledVector(v1.set(P[v], P[v + 1], P[v + 2]), W[q]); }
    const T = [...w]; for (let i = B.length; i--;) if (S[i] && S[B[i][1]]) T[B[i][1]] += T[i];
    return B.flatMap(([n, p], i) => {
      if (!S[i]) return []; if (T[i] < 1) return []; const ala2 = ALAS[id] && bate(B, i, at, ALAS[id]); if (ala2) return [ala2]; const h = B.reduce((m, b, j) => b[1] === i && S[j] && T[j] > (m < 0 ? 1 : T[m]) && at[b[0]].distanceTo(at[n]) * k > .015 ? j : m, -1), d = (h >= 0 ? at[B[h][0]].clone() : c[i].clone().divideScalar(w[i] || 1)).sub(at[n]); let l = d.length(); if (h < 0) l *= 1.6; if (!w[i] && h < 0 || l * k < .01) return [{ i, p }]; d.normalize();
      let r = i; while (S[r]) r = B[r][1]; const cab = B[r][0] >= 46 && B[r][0] <= 47, cae = Math.max(0, -d.y), ala = !cab && cae < .6 && (Math.abs(d.x) > .5 || d.y > .3), punta = d.clone().multiplyScalar(l).add(at[n]), z = punta.z - at[B[r][0]].z, coleta = cab && n >= 100 && d.z < -.6;
      return [{ i, p, d, l, cae: cae > .5 ? cae : cae * .3, ...(cae > .5 ? cab ? { tira: 7, aire: 1.1, tope: .8 } : { tira: 2.5, aire: 1.7, tope: 1.3 } : ala ? { tira: 60, aire: .8, tope: .14 } : coleta ? { tira: 9, cae: .45, aire: 1.1, tope: .8 } : cab ? { tira: 26, aire: 1, tope: .5 } : { tira: 5, cae: .12, aire: 1.3, tope: .9, vaiven: 1.1 }), f: i * 1.7, t: r, s: ala || Math.abs(z) * k < .02 ? 0 : Math.sign(z), r: cab || ala ? null : SEG.map(([a, b]) => Math.min(.1, aSeg(punta, at[a], at[b], v1).length() * k * .95)) }];
    });
  };
  globalThis.Cuerpo = class {
    static mat = mat; static textura = textura; // también las usa js/original.js
    constructor(id) {
      const M = this.M = MODELS[id], at = this.at = {}, R = medidas(id), C = typeof CAPAS !== 'undefined' && CAPAS[id]; if (R && !M.geo) ensancha(M, R.g); if (C && !M.cosido) cose(M, C); M.bones.forEach(([n, , x, y, z, , , , , mx, my, mz]) => { at[n] = mx === undefined ? V3(x, y, z) : V3(mx, my, mz); }); // Naruto: la malla viene con los brazos caídos y el hueso trae aparte su giro y su sitio en ella (mx, my, mz)
      if (!M.geo) {
        const g = M.geo = new THREE.BufferGeometry(), set = (n, s, T, c) => g.setAttribute(n, new THREE.BufferAttribute(s.buffer ? s : unb64(s, T), c)); g.setAttribute('position', new THREE.BufferAttribute(M.pos.buffer ? M.pos : unb64(M.pos, Float32Array), 3)); set('normal', M.nor, Float32Array, 3); set('uv', M.uv, Float32Array, 2); set('skinIndex', M.ji, Uint8Array, 4); set('skinWeight', M.jw, Float32Array, 4);
        g.setIndex(new THREE.BufferAttribute(unb64(M.idx, Uint16Array), 1)); M.groups.forEach(([s, c], i) => g.addGroup(s, c, i)); g.computeBoundingBox();
        M.map = M.img.map(textura);
      }
      const k = this.k = R ? R.cm * .01 * .9662 / (1.088 * at[47].y) : ESCALA * (TALLA[id] || (FUTBOL[id.split('_').pop()] ? .939 : 1)); this.talla = R || FUTBOL[id.split('_').pop()] ? 1 : Math.min(1, at[19].y * k / HOMBRO); this.pz = k * (at[9].distanceTo(at[10]) + at[10].distanceTo(at[11])) / PIERNA; // pz: lo que la cadera sube, baja y se desplaza, según la pierna · talla: lo que encogen en el núcleo su esqueleto y sus cápsulas de choque (js/nucleo.js)
      this.alto = M.geo.boundingBox.max.y * k;
      const B = this.b = M.bones.map(() => new THREE.Bone()); this.q = B.map(Qt); B.forEach((b, i) => { const [n, p] = M.bones[i]; b.position.copy(at[n]); if (p >= 0) { b.position.sub(at[M.bones[p][0]]); B[p].add(b); } });
      const m = this.mesh = new THREE.SkinnedMesh(M.geo, M.map.map(t => mat({ map: t, alphaTest: .4, side: 2 }, undefined, this.lugar = this.lugar || { value: 1 }))); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; M.bones.forEach(([, p], i) => { if (p < 0) m.add(B[i]); });
      m.bind(new THREE.Skeleton(B, M.bones.map(([n]) => new THREE.Matrix4().makeTranslation(-at[n].x, -at[n].y, -at[n].z))), new THREE.Matrix4()); m.scale.setScalar(k); this.g = new THREE.Group(); this.g.add(m);
      // lo que falta en cada hueso para estar recto como los de la postura
      const fix = (a, b, d) => Qt().setFromUnitVectors(at[b].clone().sub(at[a]).normalize(), d); this.fix = { 19: fix(19, 20, RX), 20: fix(20, 21, RX), 33: fix(33, 34, LX), 34: fix(34, 35, LX), 9: fix(9, 10, DN), 10: fix(10, 11, DN), 13: fix(13, 14, DN), 14: fix(14, 15, DN) };
      this.Q = {}; for (const n of [2, 3, 8, 12, 16, 17, 18, 32, 46, 47, 19, 20, 21, 33, 34, 35, 9, 10, 11, 13, 14, 15]) this.Q[n] = Qt();
      // 1 postura · 3-4 dedos · 0 siguen al hueso padre
      this.tipo = M.bones.map(([n]) => this.Q[n] ? 1 : n >= 23 && n <= 30 ? 3 : n >= 37 && n <= 44 ? 4 : 0); this.dedos = [Qt().setFromAxisAngle(V3(0, 0, 1), .5), Qt().setFromAxisAngle(V3(0, 0, 1), -.5)]; M.telas ||= telas(M, at, id, k); this.telas = M.telas.map(t => ({ ...t, x: V3(), v: V3(), o: V3(), w: V3() })); this.sitio = B.map(() => V3()); this.seg = 0;
    }
    // s: postura · dt en segundos, para lo que cuelga; this.g ya tiene que estar en su sitio
    pinta(s, vel = 0, dt = 0) {
      const Q = this.Q, at = this.at, k = this.k, G = (n, j) => Q[n].fromArray(s, j * 4); G(2, 0); Q[3].copy(Q[2]); Q[8].copy(Q[2]); Q[12].copy(Q[2]); G(17, 1); Q[16].copy(Q[2]).slerp(Q[17], .5); Q[18].copy(Q[17]); Q[32].copy(Q[17]); G(47, 2); Q[46].copy(Q[17]).slerp(Q[47], .5);
      for (const [n, j] of [[19, 3], [20, 4], [33, 5], [34, 6], [9, 7], [10, 8], [13, 10], [14, 11]]) G(n, j).multiply(this.fix[n]); Q[21].copy(Q[20]); Q[35].copy(Q[34]); G(11, 9); G(15, 12);
      const piv = v1.set(s[53] * this.pz, at[2].y * k + s[52] * this.pz, s[54] * this.pz), D = (x, y, q) => v2.addScaledVector(v3.copy(at[y]).sub(at[x]).applyQuaternion(q), k), pie = n => { v2.copy(piv); D(2, n, Q[2]); D(n, n + 1, Q[n]); D(n + 1, n + 2, Q[n + 1]); return v2.y - at[n + 2].y * k; };
      piv.y -= Math.min(0, pie(9), pie(13)); // los pies nunca bajan del suelo; si están en el aire, ahí se quedan
      const M = this.M.bones; for (let i = 0; i < M.length; i++) { const [n, pr] = M[i], P = pr < 0 ? null : this.q[pr], q = this.q[i], t = this.tipo[i]; if (t === 1) q.copy(Q[n]); else if (!P) q.identity(); else if (t > 2) q.copy(P).multiply(this.dedos[t - 3]); else q.copy(P); const b = this.b[i]; if (P) b.quaternion.copy(P).invert().multiply(q); else b.quaternion.copy(q); if (n === 2) { b.position.copy(piv).divideScalar(k); if (pr >= 0) b.position.sub(at[M[pr][0]]); } }
      if (this.telas.length) this.cuelga(dt, piv.divideScalar(k), vel);
    }
    cuelga(dt, cadera, vel) {
      const M = this.M.bones, at = this.at, k = this.k, G = this.g, S = this.sitio, q = this.q, pasos = Math.max(1, Math.min(8, Math.ceil(dt * 75))), h = Math.min(dt, .1) / pasos, coloca = i => { const [n, p] = M[i]; if (n === 2) S[i].copy(cadera); else if (p < 0) S[i].copy(at[n]); else S[i].copy(at[n]).sub(at[M[p][0]]).applyQuaternion(q[p]).add(S[p]); }, mundo = (v, o) => o.copy(v).multiplyScalar(k).applyQuaternion(G.quaternion).add(G.position);
      this.seg += dt; this.aleteo = (this.aleteo || 0) + dt * (5 + Math.min(4, Math.abs(vel) * .6)); for (let i = 0; i < M.length; i++) if (M[i][0] >= 0) coloca(i); this.iq ||= M.reduce((o, [n], i) => { o[n] = i; return o; }, {}); const L = this.piernas ||= SEG.map(() => [V3(), V3()]); SEG.forEach(([a, b], j) => { mundo(S[this.iq[a]], L[j][0]); mundo(S[this.iq[b]], L[j][1]); }); inv.copy(G.quaternion).invert();
      for (const t of this.telas) {
        if (t.giro) { const b = this.b[t.i], a = Math.sin(this.aleteo - t.g * .6) * (t.g ? .12 : .38) + t.abre; b.quaternion.setFromAxisAngle(t.eje, a * t.lado); if (!t.g) { b.quaternion.premultiply(t.giro); b.scale.setScalar(t.z); } continue; }
        coloca(t.i); if (!t.d) { q[t.i].copy(q[t.p]); this.b[t.i].quaternion.identity(); continue; }
        mundo(S[t.i], o1); const l = t.l * k, le = Math.max(.09, l); dir.copy(t.d).applyQuaternion(q[t.p]); rep.copy(dir).applyQuaternion(G.quaternion); const salto = !t.ya || o1.distanceTo(t.o) > 1.5;
        // x: dirección en el mundo · v: velocidad de la punta en el mundo · o: dónde estaba el hueso. Las muy cortas se calculan como de 9 cm, para que no tiemblen
        if (salto) { t.x.copy(rep); t.v.set(0, 0, 0); t.w.set(0, 0, 0); t.o.copy(o1); t.ya = 1; } else if (h > 0) { vp.copy(o1).sub(t.o).divideScalar(h * pasos); p1.copy(t.x).multiplyScalar(le).add(t.o); const roce = 1.1 * Math.sqrt((t.tira + 9.8 * t.cae) / le); u2.copy(vp).sub(t.w).multiplyScalar(.55 / (h * pasos)); t.w.copy(vp); // roce: que no rebote más de una vez · u2: parte del tirón que se perdona, para que pese poco
          for (let s = 1; s <= pasos; s++) {
            const br = Math.sin(this.seg * 1.9 + t.f) * (t.vaiven || .5 * t.cae); ac.copy(t.x).negate().add(rep).multiplyScalar(t.tira).addScaledVector(t.v, -t.aire).addScaledVector(p2.copy(t.v).sub(vp), -roce).add(u2); ac.x += br; ac.y -= 9.8 * t.cae; ac.z += br * .7; // su reposo, el aire, su propio roce, una brisa leve y el peso
            t.v.addScaledVector(ac, h); p2.copy(p1).addScaledVector(t.v, h); u1.copy(t.o).addScaledVector(vp, h * s); t.x.copy(p2).sub(u1).normalize();
            const co = t.x.dot(rep); if (co < Math.cos(t.tope)) t.x.addScaledVector(rep, -co).normalize().multiplyScalar(Math.sin(t.tope)).addScaledVector(rep, Math.cos(t.tope)).normalize();
            p2.copy(t.x).multiplyScalar(le).add(u1); t.v.copy(p2).sub(p1).divideScalar(h); p1.copy(p2);
          } }
        if (t.s) { ax.set(0, 0, t.s).applyQuaternion(q[t.t]).applyQuaternion(G.quaternion); const m = t.d.z * t.s - .12 - t.x.dot(ax); if (m > 0) t.x.addScaledVector(ax, m).normalize(); }
        if (t.r) for (let j = 0; j < 4; j++) { p1.copy(t.x).multiplyScalar(l).add(o1); aSeg(p1, L[j][0], L[j][1], p2); const e = p2.length(); if (e < t.r[j] && e > 1e-4) { p1.addScaledVector(p2, (t.r[j] - e) / e); t.x.copy(p1).sub(o1).normalize(); } }
        t.o.copy(o1); u1.copy(t.x).applyQuaternion(inv); const Q = q[t.i].setFromUnitVectors(dir, u1).multiply(q[t.p]); this.b[t.i].quaternion.copy(q[t.p]).invert().multiply(Q);
      }
    }
    fuera() { this.mesh.material.forEach(m => m.dispose()); this.mesh.skeleton.dispose(); this.g.removeFromParent(); }
  };
}
