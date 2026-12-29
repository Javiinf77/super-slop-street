'use strict';
// ===== FLUJO: cola de fotos con un pequeño margen, para dibujar a 60 o más por segundo entre dos de ellas. Vale igual para el hilo de al lado y para la red =====
class Flujo {
  constructor(min) { this.min = min; this.F = []; this.c = this.off = null; this.dev = .3; }
  pon(f) {
    const F = this.F, u = F.at(-1); if (F.some(g => g.n === f.n) || u && f.n < u.n - 30) return; F.push(f); if (u && f.n < u.n) F.sort((a, b) => a.n - b.n); if (F.length > 60) F.shift();
    const o = performance.now() * .03 - f.n; if (this.off === null || Math.abs(o - this.off) > 15) this.off = o; else { this.dev += (Math.abs(o - this.off) - this.dev) * .05; this.off += (o - this.off) * .05; } // off: a qué hora llega cada foto, de media; dev: cuánto baila
  }
  get margen() { return this.min + Math.min(5, this.dev * 2.2); }
  // → [foto, foto siguiente, fracción]
  lee(dt) {
    const F = this.F; if (!F.length) return null; const q = performance.now() * .03 - this.off - this.margen, e = q - this.c; if (this.c === null || Math.abs(e) > 12) this.c = q; else this.c += dt * 30 * Math.max(.8, Math.min(1.2, 1 + e * .15));
    this.c = Math.max(F[0].n, Math.min(F.at(-1).n, this.c)); let i = F.length - 1; while (i > 0 && F[i].n > this.c) i--; if (i > 2) { F.splice(0, i - 2); i = 2; } const a = F[i], b = F[i + 1] || a; return [a, b, b === a ? 0 : (this.c - a.n) / (b.n - a.n)];
  }
}

// ===== FOTO ↔ BYTES para la red. Cada giro, en 32 bits (sus tres componentes menores, a 10 bits) =====
// Cabecera de 26 bytes, 4 por cada suceso y lo de cada jugador: 64 bytes si es de los nuestros (la postura) y 120 si es un futbolista del juego (los huesos del cuerpo). De un futbolista, los dedos, la cara y las proporciones (392 bytes más) van en una de cada tres fotos, repartidos; entre medias se quedan como estaban
// Los huesos que faltan no se mueven nunca (medido en tres muestras de juego, 28 a 30 s cada una): se quedan en el reposo del esqueleto del disco
const Foto = {
  CU: [1, 2, 3, 4, 5, 6, 9, 10, 11, 12, 15, 16, 17, 18, 19, 20, 21, 24, 50, 51, 52, 55, 81, 82, 83], // cuerpo, hasta las manos (24 y 55)
  DE: [22, 23, 25, 26, 27, 29, 30, 31, 32, 34, 35, 36, 37, 39, 40, 41, 42, 44, 45, 46, 47, 49, 53, 54, 56, 57, 58, 60, 61, 62, 63, 65, 66, 67, 68, 70, 71, 72, 73, 75, 76, 77, 78, 80, 84, 86, 88, 90, 92, 94, 100, 102, 104, 106, 108, 110, 112, 116, 120, 122, 124, 126, 128, 130, 132, 134, 136, 138, 140],
  PO: [3, 9, 81, ...Array.from({ length: 30 }, (_, i) => 86 + 2 * i)], ES: [15, 18, 20, 24, 51, 55, 81, 88, 90, 92, 104, 106, 114, 116, 118, 126, 128], H: [],
  // al empezar un partido: se olvida lo guardado del anterior
  nuevo() { this.H = []; },
  reposo() { const H = MODELS.huesos, h = new Float32Array(1200); for (let i = 0; i < 150; i++) h[i * 8 + 3] = h[i * 8 + 7] = 1; H.de.forEach((d, i) => { if (d < 0) return; for (let c = 0; c < 4; c++) h[d * 8 + c] = H.q[i * 4 + c]; for (let c = 0; c < 3; c++) h[d * 8 + 4 + c] = H.t[i * 3 + c]; }); return h; },
  giro(v, p, s, o) { let m = 0; for (let i = 1; i < 4; i++) if (Math.abs(s[o + i]) > Math.abs(s[o + m])) m = i; const sg = s[o + m] < 0 ? -1 : 1; let b = m; for (let i = 0; i < 4; i++) if (i !== m) b = b * 1024 + Math.max(0, Math.min(1023, Math.round((s[o + i] * sg * Math.SQRT2 + 1) * 511.5))); v.setUint32(p, b); },
  leeGiro(v, p, s, o) { const b = v.getUint32(p), m = b >>> 30; let c = 20, r = 1; for (let i = 0; i < 4; i++) if (i !== m) { const x = ((b >>> c & 1023) / 511.5 - 1) / Math.SQRT2; s[o + i] = x; r -= x * x; c -= 10; } s[o + m] = Math.sqrt(Math.max(0, r)); },
  mide(mas, n) { let t = 26; for (let k = 0; k < 10; k++) t += mas >> k & 1 ? 120 + (k % 3 === n % 3 ? this.EX : 0) : 64; return t; },
  // mas: qué jugadores son futbolistas del juego (un bit cada uno)
  a(f, g, mas = 0) {
    const B = this.mide(mas, f.n), v = new DataView(new ArrayBuffer(B + 4 * (f.s?.length || 0))), i16 = (p, x) => v.setInt16(p, Math.max(-32767, Math.min(32767, Math.round(x)))), i8 = (p, x) => v.setInt8(p, Math.max(-127, Math.min(127, Math.round(x)))), R = mas ? this.R ??= this.reposo() : null; v.setUint8(0, 2); v.setUint8(1, g); v.setUint32(2, f.n); v.setUint8(6, f.m[0]); v.setUint8(7, f.m[1]); v.setUint8(8, f.e); v.setUint8(9, +!!f.fin); v.setUint32(10, f.t);
    f.b.forEach((x, i) => i16(14 + 2 * i, x * 1000)); for (let i = 0; i < 4; i++) v.setInt8(20 + i, f.ll[i] ?? -1); v.setUint16(24, mas); let p = 26;
    f.J.forEach((j, k) => {
      i16(p, j.x * 1000); i16(p + 2, j.z * 1000); i16(p + 4, Math.atan2(Math.sin(j.a), Math.cos(j.a)) * 10000); p += 6;
      if (!(mas >> k & 1)) { for (let i = 0; i < 3; i++) i16(p + 2 * i, j.s[52 + i] * 8192); p += 6; for (let q = 0; q < 13; q++, p += 4) this.giro(v, p, j.s, 4 * q); return; }
      const h = j.h; for (let c = 0; c < 3; c++) { i16(p + 2 * c, h[12 + c] * 250); i16(p + 6 + 2 * c, h[20 + c] * 8000); } v.setUint16(p + 12, Math.round(h[15] * 30000)); p += 14; for (const i of this.CU) { this.giro(v, p, h, 8 * i); p += 4; }
      if (k % 3 !== f.n % 3) return; for (const i of this.DE) { this.giro(v, p, h, 8 * i); p += 4; } for (const i of this.PO) for (let c = 4; c < 7; c++) i8(p++, (h[8 * i + c] - R[8 * i + c]) * 2000); for (const i of this.ES) v.setUint8(p++, Math.max(0, Math.min(255, Math.round((h[8 * i + 7] - .5) * 255))));
    });
    f.s?.forEach(([q, j, x], i) => { const p = B + 4 * i; v.setUint8(p, q); v.setInt8(p + 1, j); v.setUint16(p + 2, x); }); return v.buffer;
  },
  de(buf) {
    if (!(buf?.byteLength >= 26)) return null; const v = new DataView(buf), n = v.getUint32(2), mas = v.getUint16(24); if (v.getUint8(0) !== 2 || mas > 1023) return null; const B = this.mide(mas, n), S = (buf.byteLength - B) / 4; if (!(Number.isInteger(S) && S >= 0 && S <= 8)) return null;
    const f = { g: v.getUint8(1), n, mas, m: [v.getUint8(6), v.getUint8(7)], e: v.getUint8(8), fin: !!v.getUint8(9), t: v.getUint32(10), b: [0, 1, 2].map(i => v.getInt16(14 + 2 * i) / 1000), ll: [0, 1, 2, 3].map(i => v.getInt8(20 + i)), s: Array.from({ length: S }, (_, i) => { const p = B + 4 * i; return [v.getUint8(p), v.getInt8(p + 1), v.getUint16(p + 2)]; }), J: [] }; let p = 26;
    for (let k = 0; k < 10; k++) {
      const s = new Float32Array(58), j = { x: v.getInt16(p) / 1000, z: v.getInt16(p + 2) / 1000, a: v.getInt16(p + 4) / 10000, s }; f.J.push(j); p += 6;
      if (!(mas >> k & 1)) { for (let i = 0; i < 3; i++) s[52 + i] = v.getInt16(p + 2 * i) / 8192; p += 6; for (let q = 0; q < 13; q++, p += 4) this.leeGiro(v, p, s, 4 * q); continue; }
      const R = this.R ??= this.reposo(), G = this.H[k] ??= R.slice(), h = j.h = new Float32Array(1200), q = p; p += 14 + 4 * this.CU.length; // G: lo último que ha llegado de dedos, cara y proporciones
      if (k % 3 === n % 3) { for (const i of this.DE) { this.leeGiro(v, p, G, 8 * i); p += 4; } for (const i of this.PO) for (let c = 4; c < 7; c++) G[8 * i + c] = R[8 * i + c] + v.getInt8(p++) / 2000; for (const i of this.ES) G[8 * i + 7] = v.getUint8(p++) / 255 + .5; }
      h.set(G); for (let c = 0; c < 3; c++) { h[12 + c] = v.getInt16(q + 2 * c) / 250; h[20 + c] = v.getInt16(q + 6 + 2 * c) / 8000; } h[15] = v.getUint16(q + 12) / 30000; this.CU.forEach((i, m) => this.leeGiro(v, q + 14 + 4 * m, h, 8 * i));
    }
    return f;
  },
};
Foto.EX = 4 * Foto.DE.length + 3 * Foto.PO.length + Foto.ES.length;
if (typeof module !== 'undefined') module.exports = { Flujo, Foto };
