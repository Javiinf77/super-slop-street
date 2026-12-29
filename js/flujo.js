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

// ===== FOTO ↔ BYTES para la red: 720 bytes, y 4 más por cada suceso. Cada giro, en 32 bits (sus tres componentes menores, a 10 bits) =====
const Foto = {
  B: 720,
  a(f, g) {
    const v = new DataView(new ArrayBuffer(this.B + 4 * (f.s?.length || 0))), i16 = (p, x) => v.setInt16(p, Math.max(-32767, Math.min(32767, Math.round(x)))); v.setUint8(0, 1); v.setUint8(1, g); v.setUint32(2, f.n); v.setUint8(6, f.m[0]); v.setUint8(7, f.m[1]); v.setUint8(8, f.e); v.setUint8(9, +!!f.fin); v.setUint32(10, f.t);
    f.b.forEach((x, i) => i16(14 + 2 * i, x * 1000)); for (let i = 0; i < 4; i++) v.setInt8(20 + i, f.ll[i] ?? -1);
    f.J.forEach((j, k) => { const p = 24 + 64 * k; i16(p, j.x * 1000); i16(p + 2, j.z * 1000); i16(p + 4, Math.atan2(Math.sin(j.a), Math.cos(j.a)) * 10000); for (let i = 0; i < 3; i++) i16(p + 6 + 2 * i, j.s[52 + i] * 8192);
      for (let q = 0; q < 13; q++) { let m = 0; for (let i = 1; i < 4; i++) if (Math.abs(j.s[4 * q + i]) > Math.abs(j.s[4 * q + m])) m = i; const sg = j.s[4 * q + m] < 0 ? -1 : 1; let b = m; for (let i = 0; i < 4; i++) if (i !== m) b = b * 1024 + Math.max(0, Math.min(1023, Math.round((j.s[4 * q + i] * sg * Math.SQRT2 + 1) * 511.5))); v.setUint32(p + 12 + 4 * q, b); } });
    f.s?.forEach(([q, j, x], i) => { const p = this.B + 4 * i; v.setUint8(p, q); v.setInt8(p + 1, j); v.setUint16(p + 2, x); }); return v.buffer;
  },
  de(buf) {
    const mas = (buf?.byteLength - this.B) / 4; if (!(Number.isInteger(mas) && mas >= 0 && mas <= 8)) return null; const v = new DataView(buf), f = { g: v.getUint8(1), n: v.getUint32(2), m: [v.getUint8(6), v.getUint8(7)], e: v.getUint8(8), fin: !!v.getUint8(9), t: v.getUint32(10), b: [0, 1, 2].map(i => v.getInt16(14 + 2 * i) / 1000), ll: [0, 1, 2, 3].map(i => v.getInt8(20 + i)), s: Array.from({ length: mas }, (_, i) => { const p = this.B + 4 * i; return [v.getUint8(p), v.getInt8(p + 1), v.getUint16(p + 2)]; }), J: [] };
    for (let k = 0; k < 10; k++) { const p = 24 + 64 * k, s = new Float32Array(58); for (let i = 0; i < 3; i++) s[52 + i] = v.getInt16(p + 6 + 2 * i) / 8192; for (let q = 0; q < 13; q++) { const b = v.getUint32(p + 12 + 4 * q), m = b >>> 30; let c = 20, r = 1; for (let i = 0; i < 4; i++) if (i !== m) { const x = ((b >>> c & 1023) / 511.5 - 1) / Math.SQRT2; s[4 * q + i] = x; r -= x * x; c -= 10; } s[4 * q + m] = Math.sqrt(Math.max(0, r)); } f.J.push({ x: v.getInt16(p) / 1000, z: v.getInt16(p + 2) / 1000, a: v.getInt16(p + 4) / 10000, s }); }
    return f;
  },
};
if (typeof module !== 'undefined') module.exports = { Flujo, Foto };
