'use strict';
// ===== MUESTRA: posturas y recorridos ya convertidos (lo usan motor, regate normal y cuerpo) =====
// Un búfer de 58: 0-51 trece giros xyzw en el marco del jugador · 52-54 pelvis (altura, x, z, en metros) · 55-57 recorrido desde la salida (x, z, giro)
Math.hypot = (x, y, z = 0, w = 0) => Math.sqrt(x * x + y * y + z * z + w * w); // la del navegador es muy lenta y aquí se llama miles de veces por tic
const ROCE = .0008; // APROX: frenada constante del balón al rodar, m/tic² (motor y regate normal usan la misma)
const MIR = [0, 1, 2, 5, 6, 3, 4, 10, 11, 12, 7, 8, 9], ESC = [8192, 8192, 8192, 1024, 1024, 2048];
// da a cada jugada sus datos: j.A
function prepara(jugadas, b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const A = new Int16Array(u.buffer); for (const k in jugadas) jugadas[k].A = A; }
// jugada j en el tic t (con decimales); esp = reflejada. La muestra k está en el tic min(2k, L)
function muestra(out, j, t, esp) {
  t = Math.max(0, Math.min(j.L, t)); const k = Math.min(t >> 1, Math.max(0, j.n - 2)), t0 = 2 * k, t1 = Math.min(t0 + 2, j.L), u = t1 > t0 ? (t - t0) / (t1 - t0) : 0, A = j.A, a = (j.i + k) * 58, b = j.n > 1 ? a + 58 : a;
  for (let i = 0; i < 13; i++) { const s = (esp ? MIR[i] : i) * 4, p = a + s, q = b + s, g = esp ? -1 : 1, w = A[p] * A[q] + A[p + 1] * A[q + 1] + A[p + 2] * A[q + 2] + A[p + 3] * A[q + 3] < 0 ? -u : u, x = A[p] * (1 - u) + A[q] * w, y = g * (A[p + 1] * (1 - u) + A[q + 1] * w), z = g * (A[p + 2] * (1 - u) + A[q + 2] * w), r = A[p + 3] * (1 - u) + A[q + 3] * w, l = 1 / (Math.hypot(x, y, z, r) || 1), o = i * 4; out[o] = x * l; out[o + 1] = y * l; out[o + 2] = z * l; out[o + 3] = r * l; }
  for (let i = 0; i < 6; i++) out[52 + i] = (A[a + 52 + i] * (1 - u) + A[b + 52 + i] * u) / ESC[i] * (esp && (i === 1 || i === 3 || i === 5) ? -1 : 1);
  return out;
}
// a ← mezcla de las posturas a y b (0-54; el recorrido no se toca)
function mezcla(a, b, w) {
  if (w <= 0) return a; for (let o = 0; o < 52; o += 4) { const v = a[o] * b[o] + a[o + 1] * b[o + 1] + a[o + 2] * b[o + 2] + a[o + 3] * b[o + 3] < 0 ? -w : w, x = a[o] * (1 - w) + b[o] * v, y = a[o + 1] * (1 - w) + b[o + 1] * v, z = a[o + 2] * (1 - w) + b[o + 2] * v, r = a[o + 3] * (1 - w) + b[o + 3] * v, l = 1 / (Math.hypot(x, y, z, r) || 1); a[o] = x * l; a[o + 1] = y * l; a[o + 2] = z * l; a[o + 3] = r * l; }
  for (let o = 52; o < 55; o++) a[o] += (b[o] - a[o]) * w; return a;
}
// vector (x, z) del marco de un jugador con rumbo a → mundo. Rumbo 0 = +Z, positivo = hacia +X (su izquierda)
const alMundo = (a, x, z) => [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)];
// gira una postura entera r radianes sobre la vertical (para mezclar dos jugadas con rumbos distintos)
function gira(a, r) { const s = Math.sin(r / 2), c = Math.cos(r / 2); for (let o = 0; o < 52; o += 4) { const x = a[o], y = a[o + 1], z = a[o + 2], q = a[o + 3]; a[o] = c * x + s * z; a[o + 1] = c * y + s * q; a[o + 2] = c * z - s * x; a[o + 3] = c * q - s * y; } [a[53], a[54]] = alMundo(r, a[53], a[54]); return a; }
// Copia de la jugada j lista para reproducir SIN espejo (ya va reflejada si esp): empieza en su tic «desde» (se baja al par anterior, que es donde hay muestra), y el toque del tic t queda en (x, z) del marco de salida con el cuerpo girado «giro» de más. El desvío entra poco a poco hasta el toque y se mantiene. La usan los golpeos y los controles, para que el pie vaya al balón y no al revés. En la copia, el toque cae en el tic «tc»
function hornea(j, { esp = false, desde = 0, t = desde, giro = 0, x, z } = {}) {
  desde &= ~1; const L = j.L - desde, n = Math.ceil(L / 2) + 1, A = new Int16Array(n * 58), o = new Float32Array(58), s = esp ? -1 : 1, tc = Math.max(1, t - desde), par = Math.max(2, tc & ~1), peso = k => { const u = Math.min(1, k / par); return u * u * (3 - 2 * u); }; // completo en la última muestra (par) antes del toque
  muestra(o, j, desde, esp); const [x0, z0, r0] = o.slice(55), P = [], marco = (a, b) => alMundo(-r0, a - x0, b - z0); // recorrido desde el corte
  for (let k = 0; k < n; k++) { muestra(o, j, desde + Math.min(2 * k, L), esp); for (let i = 0; i < 55; i++) A[k * 58 + i] = Math.round(o[i] * (i < 52 ? 32767 : 8192)); P.push([...marco(o[55], o[56]), o[57] - r0]); }
  const Q = [[0, 0]]; for (let k = 1; k < n; k++) { const v = alMundo(giro * peso(2 * k - 1), P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); Q.push([Q[k - 1][0] + v[0], Q[k - 1][1] + v[1]]); }
  const en = (C, q) => { q = Math.max(0, Math.min(L, q)); const k = Math.min(q >> 1, Math.max(0, n - 2)), b = C[Math.min(k + 1, n - 1)], u = (q - 2 * k) / (Math.min(2 * k + 2, L) - 2 * k || 1); return [C[k][0] + (b[0] - C[k][0]) * u, C[k][1] + (b[1] - C[k][1]) * u]; };
  const lleva = (tx, tz, q) => { const m = marco(s * tx, tz), p = en(P, q), c = en(Q, q), v = alMundo(giro * peso(q), m[0] - p[0], m[1] - p[1]); return [c[0] + v[0], c[1] + v[1]]; }; // un punto del marco original, visto desde el cuerpo ya desviado
  const T = j.toques.find(q => q[0] === t), c = T && x !== undefined ? lleva(T[1], T[3], tc) : null, ex = c ? x - c[0] : 0, ez = c ? z - c[1] : 0;
  for (let k = 0; k < n; k++) { const q = Math.min(2 * k, L), w = peso(q); A[k * 58 + 55] = Math.round((Q[k][0] + ex * w) * 1024); A[k * 58 + 56] = Math.round((Q[k][1] + ez * w) * 1024); A[k * 58 + 57] = Math.round((P[k][2] + giro * w) * 2048); }
  return { L, i: 0, n, mz: j.mz, A, tc, hab: null, toques: j.toques.filter(q => q[0] >= desde).map(q => { const k = q[0] - desde, v = lleva(q[1], q[3], k), w = peso(k); return [k, v[0] + ex * w, q[2], v[1] + ez * w, ...q.slice(4)]; }), ven: j.ven.filter(v => v[0] + v[1] >= desde).map(v => [v[0] - desde, v[1], v[2], v[3], s * v[4] - r0 + giro, s * v[5] - r0 + giro, v[6]]), marcas: j.marcas.map(m => [m[0] - desde, ...m.slice(1)]) };
}
