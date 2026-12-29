'use strict';
// Del esqueleto que calcula el núcleo (25 huesos en el campo: escala, giro y posición, 48 bytes cada uno) a la postura de js/muestra.js que dibuja js/cuerpo.js.
// Ejes: el campo del juego y el nuestro son iguales (x a lo largo, y arriba, z a lo ancho); cambia la escala, PIE. T: postura en T del juego, sacada con rig.js como en extrae.js.
const ESQ = 0xb12a74c0, ESQ_T = {"aj":[[0,-0.707107,-0.707107,-0.000001],[0,-0.734561,-0.678542,-0.000001],[0,-0.699738,-0.714399,-0.000001],[0.509489,-0.490327,-0.509489,-0.490327],[0.515831,-0.48393,-0.515582,-0.483638],[-0.509489,-0.490327,-0.509489,0.490327],[-0.515831,-0.48393,-0.515582,0.483638],[-0.00007,0.707107,-0.707107,0.00007],[0.000067,0.705858,-0.708353,-0.000067],[0.001179,0.231303,-0.972864,0.005806],[0.000069,0.707107,-0.707107,-0.000069],[-0.000068,0.705858,-0.708353,0.000068],[-0.00118,0.231303,-0.972864,-0.005806]],"y":3.30361}, ESQ_SEG = [1, 13, 24, 19, 20, 15, 16, 2, 3, 4, 6, 7, 8];
function esqueleto(E, base = ESQ) {
  const F = (i, k) => E.dv.getFloat32(base + 48 * i + 4 * k), q = i => [F(i, 4), F(i, 5), F(i, 6), F(i, 7)], p = i => [F(i, 8), F(i, 9), F(i, 10)], qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const r = q(0), o = p(0), h = p(1), k = F(1, 0), inv = [-r[0], -r[1], -r[2], r[3]], giro = 2 * Math.atan2(r[1], r[3]), c = Math.cos(giro), n = Math.sin(giro), dx = h[0] - o[0], dz = h[2] - o[2], s = new Float32Array(58); // giro sobre la vertical: adelante = (cos, −sin)
  ESQ_SEG.forEach((b, j) => { const w = qm(inv, q(b)); s.set(qm([-w[2], w[1], w[0], w[3]], ESQ_T.aj[j]), 4 * j); });
  s[52] = (h[1] / k - ESQ_T.y) * PIE; const ax = c * dx - n * dz, az = n * dx + c * dz; s[53] = -az / k * PIE; s[54] = ax / k * PIE;
  return { x: o[0] * PIE, z: o[2] * PIE, a: Math.atan2(c, -n), s };
}

// los 25 huesos en el campo a partir de los 150 que calcula el juego relativos a su padre (pose150 de busca.js), para el partido: huesos y padres, del esqueleto del disco (rig.js)
const ESQ_P = [-1,0,1,2,3,4,5,6,3,2,9,10,11,12,9,2,15,16,17,18,19,20,21,21,21,24,25,26,27,24,29,30,31,32,24,34,35,36,37,24,39,40,41,42,24,44,45,46,47,20,18,50,51,52,52,52,55,56,57,58,55,60,61,62,63,55,65,66,67,68,55,70,71,72,73,55,75,76,77,78,51,18,81,82], ESQ_H = [1,2,3,4,5,6,9,10,11,12,15,16,17,18,19,20,21,24,50,51,52,55,81,82,83];
function esqueleto150(E, pose) {
  const W = [], B = esqueleto150.B ||= new DataView(new ArrayBuffer(1200)), f = (i, k) => E.dv.getFloat32(pose + 48 * i + 4 * k);
  const de = i => { if (W[i]) return W[i]; const w = ESQ_P[i] < 0 ? { q: [0, 0, 0, 1], p: [0, 0, 0], s: 1 } : de(ESQ_P[i]), [a, b, c, d] = w.q, x = f(i, 4), y = f(i, 5), z = f(i, 6), u = f(i, 7), X = f(i, 8) * w.s, Y = f(i, 9) * w.s, Z = f(i, 10) * w.s, t = 2 * (b * Z - c * Y), v = 2 * (c * X - a * Z), n = 2 * (a * Y - b * X);
    return W[i] = { s: w.s * f(i, 0), q: [d * x + a * u + b * z - c * y, d * y - a * z + b * u + c * x, d * z + a * y - b * x + c * u, d * u - a * x - b * y - c * z], p: [w.p[0] + X + d * t + b * n - c * v, w.p[1] + Y + d * v + c * t - a * n, w.p[2] + Z + d * n + a * v - b * t] }; };
  ESQ_H.forEach((h, i) => { const w = de(h); [w.s, w.s, w.s, 0, ...w.q, ...w.p, 0].forEach((v, k) => B.setFloat32(48 * i + 4 * k, v)); }); return esqueleto({ dv: B }, 0);
}
