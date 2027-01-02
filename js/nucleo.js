'use strict';
// ===== NÚCLEO: el partido lo calcula el código original del juego, en un hilo aparte (un Worker hecho con un Blob: funciona con doble clic) =====
// La página solo dibuja lo que llega: 30 fotos por segundo { n, J: [{ x, z, a, s, h }] ×10 (h: los 150 huesos del juego, para js/original.js), b: [x, y, z], ll: [jugador que lleva cada persona], m: [goles, goles], e: estado, t: tics jugados, fin, s: [[suceso, jugador, valor]] }
// El código y la memoria del juego están en herramientas/original; la página pública los lleva con permiso del usuario (29-12-2026).

// --- lo que corre dentro del hilo (se copia como texto: nada de fuera salvo lo que añade Nucleo.abre) ---
function hiloNucleo() {
  const M = [], TIC = 1000 / 30, U = 0x14c0, BOT = ['LB', 'RB', 'A', 'B', 'X', 'Y', 'R3'], CERO = { lx: 0, ly: 0, rx: 0, ry: 0, LT: 0, RT: 0 };
  let E, I, N, corre = false, turno = 0, sig = 0, pe, n = 0, base, ini, t, parado, saque, gesto = 0, pide = 0, fin, fes = 0, rep = 0, gan = 0, ant = false, cel = false, quien = -1, del = 0, mar = [], marc = [0, 0], Q = [], cfg = null, P = [], ms = [], K = [], cuerpos = [];
  const junta = (a, b) => { if (!a) return b; const o = { ...b }; for (const k of BOT) o[k] = a[k] || b[k]; return o; }; // un toque entre dos tics no se pierde
  const crudo = p => { const h = new Float32Array(1200); for (let i = 0; i < 150; i++) { for (let c = 0; c < 7; c++) h[i * 8 + c] = E.dv.getFloat32(p + 48 * i + 16 + 4 * c); h[i * 8 + 7] = E.dv.getFloat32(p + 48 * i); } return h; }; // giro, posición y escala de cada hueso respecto a su padre
  const usu = k => I.mandos[0].usuario + k * U, todos = () => I.jugadores.map(j => ({ ...esqueleto150(E, j.pose150), h: crudo(j.pose150) }));
  // cada persona es un «usuario» del juego: se le sienta en un equipo y el juego le da jugador y se lo cambia solo
  // el alta va por el buzón del juego (+24 equipo, +28 mando, +2c sin esperar, +30 hay aviso): así retira él a la máquina que llevaba ese equipo. Con solo escribir el equipo quedaban las dos y la máquina se llevaba al que recibía el pase
  const mando = k => { let s = 0; while (s < 22 && E.w(0x823be898 + 4 * s) !== k) s++; return s; };
  const sienta = () => P.forEach((p, k) => { if (!k) return; const u = usu(k); E.w(u + 0x24, p.eq < 0 ? 0xffffffff : p.eq); E.w(u + 0x28, mando(k)); E.u8[u + 0x2c] = E.u8[u + 0x30] = 1; });
  // cada futbolista, con sus datos del juego (js/fichas.js): se escriben en la ficha de su puesto y el propio juego rehace al jugador con sus funciones. Altura y peso (v[27] en cm, v[28] en kg), solo los de la NBA; en los demás siguen siendo los de la copia (APROX), como el tipo de cuerpo en todos
  const ATR = 'VVAAAAAAADSPRPRSSSPPDASDDSSSGGGGG', COL = [0x1d0, 0x1d4, 0x1d8, 0x1dc, 0x1e0, 0x1e4, 0x1e8, 0x244, 0x248, 0x24c, 0x250, 0x26c, 0x270, 0x27c, 0x280];
  const ficha = (o, v) => {
    const A = o + 0x918, f = E.w(A + 36), b = (d, x) => E.dv.setUint8(f + d, x), algo = E.w(o + 0x97c); if (v[27]) { E.w(f + 0xc8, v[27]); E.w(f + 0xc4, v[28]); } [...ATR].forEach((c, i) => E.w(f + 0x124 + 4 * i, v['VADSPRG'.indexOf(c)])); for (let i = 0; i < 39; i++) b(0x1a8 + i, i < 30 ? v[7] >>> i & 1 : v[8] >>> i - 30 & 1);
    b(0xd4, 1); b(0x268, v[9]); E.w(f + 0x120, v[10]); E.w(f + 0xc0, v[11]); COL.forEach((d, i) => E.w(f + d, v[12 + i]));
    E.llama(0x82dca938, A + 84, f); E.llama(0x82e02af8, A, E.w(A + 24)); E.llama(0x82e11a68, A); E.w(o + 0x97c, algo); E.llama(0x82dfd510, o + 0x900); E.llama(0x82e029c8, o + 0xb84, A); // o + 0x97c va cambiando durante el partido: se queda como estaba
  };
  // talla: el juego guarda la escala de cada jugador en la raíz de su esqueleto (la siguen los huesos y el choque con el balón) y aparte 15 cápsulas de choque: centro (palabras 3-5), eje, y tamaño, radio y media longitud (15-17). Se encogen las dos cosas, y en cada tic, porque el juego repone la escala tras un gol. Los de la NBA, con su altura real: la escala es la del juego (altura / 182,88 cm) y el grosor de las cápsulas sale de comparar su peso y su altura con los del jugador de la copia (APROX)
  const tallas = () => { cuerpos = []; K.forEach((k, i) => { const v = Q[i], r = I.jugadores[i].pose150 + 48, c = 0xb145c280 + 0x41e0 * i; let g = k; if (v?.[27]) { const f = E.w(I.jugadores[i].objeto + 0x918 + 36); k = v[27] / 182.88 / E.dv.getFloat32(r); g = Math.sqrt(v[28] / v[27] * E.w(f + 0xc8) / E.w(f + 0xc4)); } else if (k >= 1) return; const pon = (a, x) => cuerpos.push([a, E.dv.getFloat32(a) * x]); for (let j = 0; j < 4; j++) pon(r + 4 * j, k); for (let b = 0; b < 15; b++) for (const [j, x] of [[3, k], [4, k], [5, k], [15, Math.max(k, g)], [16, g], [17, k]]) pon(c + 0x78 * b + 4 * j, x); }); };
  const pelota = () => { const b = cfg?.balon | 0; E.w(0xabe725d0 + 44, b); for (const o of [0xac257020, 0xac257180, 0xac2572e0, 0xac257440, 0xac2575a0, 0xac257700, 0xac260a70, 0xac260bd0, 0xac260d30, 0xac260e90, 0xac2c62e0, 0xac2c6440]) E.llama(0x82f66368, o, b); }; // el tipo de balón del juego (0 normal, 1 blando, 2 ligero): en sus ajustes y, con su propia función, en los balones ya creados
  // goles de cada jugador en las estadísticas del juego (+88; en propia, +92). El marcador sale de aquí: los de un equipo más los que el otro se mete en propia. La copia ya traía alguno
  const gj = i => { const q = I.marcador[+(i > 4)].dir - 208; return E.w(E.w(q + 32) + 4 * (E.w(I.jugadores[i].objeto + 44) - E.w(q + 52))) + 88; };
  const suyos = d => I.jugadores.map((j, i) => E.w(gj(i) + d)), goles = () => { const a = suyos(0), b = suyos(4), s = (L, l) => L.slice(5 * l, 5 * l + 5).reduce((x, y) => x + y); return [0, 1].map(l => s(a, l) + s(b, 1 - l)); };
  // rey de la pista: el bit 0x100 de los ajustes del partido; con él, el propio juego (82e89ac0) retira a la banda en cada saque a los que ya han marcado, y por cada gol en propia del rival, al primero que quede. Reglas de su menú: cuatro por equipo, sin porteros (aquí, porteros que empiezan con un gol y por eso fuera), sin reloj, y gana el primero que se queda sin nadie: el que llega a 4
  const rey = () => {
    E.w(0xabd1cc7c, E.w(0xabd1cc7c) | 0x100); for (const l of [0, 1]) E.w(gj(5 * l), 1); const a = suyos(0), b = suyos(4);
    for (const l of [0, 1]) { let p = b.slice(5 - 5 * l, 10 - 5 * l).reduce((x, y) => x + y), n = 0; for (let i = 5 * l; i < 5 * l + 5; i++) { const o = I.jugadores[i].objeto, f = a[i] > 0 || p-- > 0; E.u8[o + 2246] = +f; E.u8[E.w(o + 32) + 42] = +!f; n += !f; } E.llama(0x82f29650, E.w(E.w(0xabe72604 + 4 * l) + 76), n, 0); }
  };
  // fútbol sala: el octeto «hay paredes» de los ajustes, a 0. El juego solo lo mira al montar el partido, así que aquí se hace lo mismo que haría él: sus reglas de saque de meta, córner y banda (creadas con sus propias funciones) en el sitio de las de la calle, y fuera los triángulos de la valla en las tres mallas de choque
  const sala = () => {
    E.u8[0xabd1caa9] = 0; [[0xac2c9110, 0x82f469d0, 0xac2bc2c0, 5], [0xac2c9114, 0x82f467c0, 0xac2bc320, 6, 1], [0xac2c9118, 0x82f46d20, 0xac2bc380, 7, -1]].forEach(([d, f, ...a], i) => { const o = 0x2f0f1000 + 64 * i; E.llama(f, o, ...a); E.w(d, o); });
    for (const [a, n] of [[0xac0f4de0, 28], [0xac10cac0, 34], [0xac1247a0, 34]]) for (let i = 0; i < 3 * n; i++) { const d = a + 64 * (i / 3 | 0) + 16 * (i % 3) + 4; E.dv.setFloat32(d, E.dv.getFloat32(d) - 500); }
  };
  // los defensas (1 y 6) vuelven a su sitio (APROX: el original reparte los puestos por cercanía, y al que se queda arriba lo toma por delantero). Se cambian los datos que lee cada comportamiento de su IA, solo mientras los lee; quien lleva una persona no pasa por aquí.
  // 45 formación: su puesto (+20 del encargo) es el 0, el cierre; el que lo cubría se queda con el del defensa cuando este ya está por detrás. 46 marca: su hombre es el rival más metido en nuestro campo. 48 y 49 carreras de ataque: solo si está en su sitio y otro cubre; si no, en su lugar se hace la de formación, con un encargo nuestro
  const MAPA_ = 0x10000000 - 0x82000000, solo = Array(10).fill(0), rol = Array(10).fill(null); let puestos;
  const rota = () => {
    const F = a => E.dv.getFloat32(a), quien = new Map(), sub = (i, k) => E.w(E.w(E.w(I.jugadores[i].objeto + 0x160) + 116) + 4 * k); I.jugadores.forEach((_, i) => { for (const k of [45, 46, 48, 49]) quien.set(sub(i, k), i); }); puestos = E.w(sub(1, 45) + 128) + 6896;
    const hondo = i => F(I.jugadores[i].pos) * (i < 5 ? 1 : -1), // cuánto está hacia su portería, en pies
      falta = i => { const q = puestos + 528 * (i / 5 | 0), p = I.jugadores[i].pos; return [F(q) - F(p), F(q + 8) - F(p + 8)]; }, // lo que le queda hasta el puesto de cierre
      libre = i => i % 5 === 1 && solo[i] > 30, engancha = (d, f) => { if (!E.hechos.has(d)) E.traduce([d]); const o = E.T.ord(d), suya = () => E.tabla.get(o)(); E.sust.set(d, () => { const i = quien.get(E.r(3)); if (i === undefined) suya(); else f(i, E.r(4), E.r(5), suya); }); E.dv.setUint32(MAPA_ + d, 0, true); return suya; },
      prisa = (i, g) => { const l = Math.hypot(...falta(i)); if (l > 12) { E.w(g + 248, l > 25 ? 3 : 2); E.dv.setFloat32(g + 252, Math.max(F(g + 252), l > 25 ? 1 : .85)); } }, ENCARGO = 0x2f0f2000;
    const forma = engancha(0x8316a7c8, (i, c, g, suya) => {
      const r = E.w(c + 20), d = i < 5 ? 1 : 6, v = rol[d]; rol[i] = [n, r]; let x = r; if (libre(i)) x = 0; else if (i !== d && r === 0 && libre(d) && v && n - v[0] < 3 && v[1] > 0 && v[1] < 4 && hondo(d) > hondo(i)) x = v[1];
      if (x === r) return suya(); E.w(c + 20, x); suya(); E.w(c + 20, r); if (i === d) prisa(i, g);
    });
    engancha(0x83187548, (i, c, g, suya) => {
      const r = E.w(c + 20); if (!libre(i) || r > 9) return suya(); const a = i < 5 ? 1 : -1, x = [1, 2, 3, 4].map(k => (i < 5 ? 5 : 0) + k).reduce((p, q) => a * F(I.jugadores[q].pos) > a * F(I.jugadores[p].pos) + (p === r ? 10 : 0) ? q : p, r);
      E.w(c + 20, x); suya(); E.w(c + 20, r);
    });
    for (const d of [0x831a0588, 0x83171130]) engancha(d, (i, c, g, suya) => {
      suya(); if (!libre(i)) return; const b = i - 1; if (Math.hypot(...falta(i)) < 25 && [1, 2, 3, 4].some(k => b + k !== i && hondo(b + k) > hondo(i) + 3)) return;
      E.w(ENCARGO + 20, 0); E.w(ENCARGO + 24, 2); E.u8[ENCARGO + 28] = 0; E.r(3, sub(i, 45)); E.r(4, ENCARGO); E.r(5, g); forma(); prisa(i, g);
    });
  };
  // otra medida de pista (las del rey): la copia de la memoria solo trae la grande, así que se cambian todas las casillas que llevan su largo, su ancho, la boca o el alto de la portería: ajustes, reglas, IA, rejillas, mallas de choque y la tela de las redes. Las listas se sacan una vez, con la memoria recién puesta. m: [media longitud, media anchura, media boca, alto], en pies
  let CAS = null;
  const mide = m => {
    const F = a => E.dv.getFloat32(a), G = [62.992126, 40.487534, 8.055118, 3.976378];
    if (!CAS) {
      const [L, W, B, H] = G, R = [], J = [], MAL = [[0xac0f4de0, 28], [0xac10cac0, 34], [0xac1247a0, 34]], V = [[L, 0, 1], [2 * L, 0, 2], [L / 2, 0, .5], [43.307, 0, 1], [30.184, 0, 1], [63.258, 0, 1], [62.736, 0, 1], [63.1218, 0, 1], [W, 1, 1], [2 * W, 1, 2], [W / 2, 1, .5], [40.365, 1, 1], [40.285, 1, 1], [40.3977, 1, 1], [B, 2, 1], [2 * B, 2, 2], [H, 3, 1]];
      for (const [d, f] of [[0xabc3c000, 0xabc3e000], [0xabd00000, 0xac0f0000], [0xac0f4000, 0xac2d0000]]) for (let a = d; a < f; a += 4) { const v = F(a), x = Math.abs(v); if (!(x > 3.9 && x < 130) || MAL.some(([d, n]) => a >= d && a < d + 64 * n)) continue; for (const [t, c, k] of V) if (Math.abs(x / t - 1) < 2e-5) { R.push([a, v, c, k]); break; } }
      for (const [d, n] of MAL) for (let i = 0; i < 3 * n; i++) { const a = d + 64 * (i / 3 | 0) + 16 * (i % 3), x = F(a), y = F(a + 4), z = F(a + 8); if (Math.abs(x) > 50) R.push([a, x, 0, 1]); if (Math.abs(z) > 30) R.push([a + 8, z, 1, 1]); else if (Math.abs(z) > 7) R.push([a + 8, z, 2, 1]); if (y > 4 && y < 4.5) R.push([a + 4, y, 3, 1]); }
      const ya = new Set(R.map(r => r[0])); // redes: telas de 149 nudos. La x se corre con la línea de gol; y y z se encogen con la boca
      for (const [d, f] of [[0xabed5300, 0xabed8600], [0xabedc7f0, 0xabedd400], [0xabee2e80, 0xabee3e00], [0xabee8530, 0xabee9100]]) for (let a = d; a < f; a += 4) { const x = F(a), y = F(a + 4), z = F(a + 8); if (!(Math.abs(x) > 62.9 && Math.abs(x) < 65.6)) continue; if (!ya.has(a)) R.push([a, x, 0, 1]); if (!(y >= 0 && y < 4.1 && Math.abs(z) < 8.1)) continue; if (y > .01 && !ya.has(a + 4)) R.push([a + 4, y, 5, 1]); if (Math.abs(z) > .01 && !ya.has(a + 8)) R.push([a + 8, z, 4, 1]); }
      for (let a = 0xac2be000; a < 0xac2c2400; a += 4) for (const [c, n] of [[1, 17], [0, 27], [1, 11], [0, 17]]) { const v = F(a), t = 2 * G[c]; if (Math.abs(v * n / t - 1) < 2e-5) { J.push([a, c, 1 / n]); break; } if (Math.abs(v * t / n - 1) < 2e-5) { J.push([a, c, -n]); break; } } // tamaño de celda y su inversa
      CAS = { R, J };
    }
    for (const [a, v, c, k] of CAS.R) E.dv.setFloat32(a, c > 3 ? v * m[c - 2] / G[c - 2] : v + Math.sign(v) * (m[c] - G[c]) * k); for (const [a, c, f] of CAS.J) E.dv.setFloat32(a, f > 0 ? 2 * m[c] * f : -f / (2 * m[c]));
  };
  // límites de los jugadores, aparte de las mallas del balón: +x, −x, +z y −z de 0xabe361fc y las ocho esquinas de 0xabe36300. Paran por los dos lados, así que quien acaba fuera (por la boca de la portería, o al sacar en sala) no podía volver. En sala se apartan de las líneas; con paredes se abre solo el lado por el que alguien está fuera, hasta que entra
  let lim = [], abre = [0, 0, 0, 0];
  const limites = () => { lim = [[], [], [], []]; abre = [0, 0, 0, 0]; const ve = (a, c) => { const v = E.dv.getFloat32(a); lim[2 * c + +(v < 0)].push([a, v]); }; ve(0xabe361fc, 0); ve(0xabe36200, 0); ve(0xabe36204, 1); ve(0xabe36208, 1); for (let i = 0; i < 8; i++) { ve(0xabe36300 + 16 * i, 0); ve(0xabe36308 + 16 * i, 1); } if (cfg?.modo === 'sala') for (let l = 0; l < 4; l++) aparta(l, 8); };
  const aparta = (l, d) => { abre[l] = d; for (const [a, v] of lim[l]) E.dv.setFloat32(a, v + Math.sign(v) * d); };
  const vigila = () => {
    if (cfg.modo === 'sala') return; const d = [0, 0, 0, 0]; for (const j of I.jugadores) { if (cfg.modo === 'rey' && E.u8[j.objeto + 2246]) continue; for (let l = 0; l < 4; l++) { const v = E.dv.getFloat32(j.pos + (l > 1 ? 8 : 0)) * (l % 2 ? -1 : 1) - Math.abs(lim[l][0][1]); if (v > (abre[l] ? -1.3 : .2)) d[l] = Math.max(d[l], v > abre[l] ? v + 2 : abre[l]); // no crece mientras no lo pase: así no se aleja
    } }
    for (let l = 0; l < 4; l++) if (d[l] || abre[l]) aparta(l, d[l]);
  };
  const cero = (g = [], q = []) => { E.vuelve(); if (cfg?.med) mide(cfg.med); I.jugadores.forEach((j, i) => { E.w(gj(i), g[i] | 0); E.w(gj(i) + 4, q[i] | 0); }); if (cfg?.modo === 'rey') rey(); if (cfg?.modo === 'sala') sala(); limites(); tallas(); pelota(); Q.forEach((v, i) => { if (v) ficha(I.jugadores[i].objeto, v); }); E.dv.setFloat32(I.reloj.dir + 0x3c, 1000); for (let i = Math.random() * 400 | 0; i--;) E.llama(0x82d646b8, 0xac2ca050); sienta(); ini = goles(); pozos(); pe = todos(); parado = saque = 0; }; // 1000 = minutos por parte del reloj del juego (eran 3): sin esto llega su descanso y el partido se queda parado; el final lo ponemos nosotros. Y el azar del juego, en otro punto cada vez
  // lo que pasa: el juego apunta cada suceso en un pozo por tipo; si se ha movido el puntero de escritura (+12), hay uno nuevo. Los puntos de los regates, en el objeto de estilo de cada equipo
  const POZ = { 5: 3, 8: 2, 19: 6, 20: 11, 23: 1, 33: 7, 50: 9, 51: 9, 55: 10, 57: 8, 61: 12 }, EST = [0xabf0a180, 0xabf0a440]; let pz, bola, vel, toco, golpe, filig;
  const pozos = () => { pz = Object.entries(POZ).map(([i, s]) => { const q = E.w(0xabd3bca0 + 28 + 8 * i); return { s, q, p: E.w(q + 12) }; }); for (const S of EST) E.w(S + 80, 0xffffffff); bola = vel = null; toco = golpe = 0; filig = [-999, -999]; };
  const sucesos = e => { // 1 toque, 2 pase, 3 tiro, 4 bote, 5 golpe con algo que no es un jugador, 6 parada, 7 entrada, 8 robo, 9 poste, 10 bloqueo, 11 tiro fuera, 12 filigrana (valor: su número), 13 regate (valor: tipo × 8192 + puntos), 14 empieza a celebrar un gol (lo pone tic). En los demás, valor = fuerza, de 0 a 255
    const s = [], hay = new Set(), b = [0, 4, 8].map(d => E.dv.getFloat32(I.balon.pos + d)), v = bola && b.map((x, i) => x - bola[i]), r = L => L ? Math.hypot(...L) : 0, f = x => Math.max(0, Math.min(255, Math.round(x * 255))) || 0, k = f(Math.max(r(v), r(vel)) / 3);
    for (const x of pz) { const p = E.w(x.q + 12); if (p === x.p) continue; if (x.s === 12) { const j = E.w(x.p + 52), q = E.w(x.p + 56); if (j < 10 && q < 77) { s.push([12, j, q]); filig[+(j > 4)] = n; } } else hay.add(x.s); x.p = p; }
    EST.forEach((S, l) => { const T = E.w(S + 80); if (T === 0xffffffff) return; E.w(S + 80, 0xffffffff); if (T !== 0 && T !== 2 && T !== 3) return; const p = E.w(S + 84), c = T || +(n - filig[l] <= 150); s.push([13, E.w(S + 88), ((c === 1 || c === 3) && p > 500 ? 4 : c) * 8192 + Math.min(8191, p)]); }); // las mismas reglas del juego: con filigrana si hay una en los últimos 5 s; más de 500 puntos, estilo libre
    const pie = [3, 2, 1].find(x => hay.has(x)); if (pie) s.push([pie, -1, k]); for (const x of [6, 7, 8, 9, 10, 11]) if (hay.has(x)) s.push([x, -1, k]);
    if (golpe && !pie && !hay.has(10)) s.push([5, -1, golpe]); golpe = 0; if (e === 12 && v && vel && r(v) < 6 && r(vel) < 6) { const h = Math.hypot(v[0] - vel[0], v[2] - vel[2]); if (h > .5 && !pie && !toco) golpe = f(h / 3) || 1; if (vel[1] < -.09 && v[1] > 0 && !pie) s.push([4, -1, f(-vel[1] / .9)]); } // botes y paredes, por cómo cambia el balón (APROX): el juego no los apunta. El toque puede llegar un tic después, así que el golpe espera uno
    toco = !!pie; bola = b; vel = v; return s.slice(0, 8);
  };
  const foto = s => {
    const p = pe, F = d => E.dv.getFloat32(d) * PIE, o = usuario => { const q = E.w(usuario + 0x1c); return I.jugadores.findIndex(j => j.objeto === q); }; pe = todos(); // el esqueleto va un tic por delante del balón: se enseña el anterior. Todo girado media vuelta, como mira nuestra cámara
    const banda = z => { const t = cfg?.med && cfg.med[1] * PIE, h = Math.abs(z) - t; return t && h > 0 ? Math.sign(z) * (t + h * .25) : z; }; // los retirados del rey esperan donde la pista grande: en la chica se arriman a la banda (APROX)
    return { n, J: p.map(q => ({ x: -q.x, z: banda(-q.z), a: q.a + Math.PI, s: q.s, h: q.h })), s, b: [-F(I.balon.pos), F(I.balon.pos + 4), -F(I.balon.pos + 8)], ll: P.map((p, k) => p.eq < 0 ? -1 : o(usu(k))), m: goles().map((g, i) => base[i] + g - ini[i]), e: E.w(I.estado.dir), t, fin };
  };
  const accion = i => E.w(E.w(E.w(I.jugadores[i].objeto + 32) + 28) + 32); // lo que está haciendo un jugador: 42 celebra un gol, 46 saca de banda o de esquina
  // saque de banda (3) y córner (4): el gesto es del juego, pero su golpeo no llega a contar en esta copia de la memoria. Al octavo tic del gesto (que lo pide el botón o el plazo del juego) empujamos nosotros el balón y mandamos su mismo aviso de «saque hecho» (APROX: a quién y con qué fuerza)
  const sacaSala = (e, m) => {
    const F = a => E.dv.getFloat32(a), pos = a => [F(a), F(a + 8)], B = pos(I.balon.pos), p = I.jugadores.map(j => pos(j.pos)), lejos = q => Math.hypot(q[0] - B[0], q[1] - B[1]), k = p.reduce((a, q, i) => i % 5 && lejos(q) < lejos(p[a]) ? i : a, 1), eq = k / 5 | 0;
    const suyo = m.filter((_, i) => P[i].eq === eq), b = suyo.find(x => x.A || x.B); gesto = accion(k) === 46 ? gesto + 1 : 0;
    if (++saque > 5 && b) pide ||= [saque, -b.lx, -b.ly]; if (!(gesto > 7 || saque > 700)) return; // nunca a medio gesto: el que saca se quedaba esperando para siempre (acción 43)
    const u = pide && Math.hypot(pide[1], pide[2]) > .3 ? pide.slice(1) : null, nota = i => { const d = lejos(p[i]), c = u ? (u[0] * (p[i][0] - B[0]) + u[1] * (p[i][1] - B[1])) / (d || 1) : 0; return Math.abs(d - 26) / 26 - 3 * c; };
    const c = [1, 2, 3, 4].map(i => eq * 5 + i).filter(i => i !== k).sort((a, b) => nota(a) - nota(b))[0], d = lejos(p[c]) || 1, v = Math.min(2, .55 + d * .02);
    [(p[c][0] - B[0]) / d * v, .1, (p[c][1] - B[1]) / d * v].forEach((x, i) => E.dv.setFloat32(I.balon.vel + 4 * i, x));
    const o = 0x2f0f0000, [crea, tipo] = e === 3 ? [0x829e2480, 0x8293e548] : [0x829e2700, 0x8293e5f8]; E.llama(crea, o, k, eq); E.llama(0x82e75588, E.w(I.estado.dir - 12), E.llama(0x82610c70), E.llama(tipo), o, 64); saque = gesto = pide = 0;
  };
  // el gol: el goleador lo celebra solo (es del juego) y después se deja el balón muerto mientras se ve la repetición, que la monta Campo con las fotos (estado 13, nuestro). Un A o B nuevo de cualquiera salta una cosa y luego la otra. APROX: los tiempos
  const CELEBRA = 130, REPITE = 190;
  const tic = () => {
    const e = E.w(I.estado.dir); let L = P.map(p => { while (p.cola.length > 4) p.cola.splice(0, 2, junta(p.cola[0], p.cola[1])); const m = p.pend || p.cola.shift() || p.ult; p.pend = null; return p.eq < 0 ? CERO : m; });
    const pulsa = L.some(m => m.A || m.B), salta = pulsa && !ant; ant = pulsa;
    if (fes) { fes++; if (salta && fes > 20) { if (rep) rep = REPITE; else fes = CELEBRA; } if (e === 11 && fes >= CELEBRA) for (let i = 0; i < 5 && E.w(I.estado.dir) === 11; i++) E.paso(L); if (!e && fes >= CELEBRA && ++rep > REPITE) fes = rep = 0; }
    if (!e && !fes && !fin) { if (++parado === 6) E.reanuda(); else if (parado > 40) { base = goles().map((g, i) => base[i] + g - ini[i]); cero(suyos(0), suyos(4)); } } else parado = 0; // balón muerto: se sigue con el código del juego; si no quiere (descanso), saque nuevo con los mismos goles
    if (e === 2) { if (++saque > 300 && saque % 60 < 4) L = L.map(m => ({ ...m, A: true })); } else if (cfg.modo === 'sala' && (e === 3 || e === 4)) { sacaSala(e, L); if (!gesto && (pide && saque > pide[0] + 6 || saque > 270)) L = L.map(m => ({ ...m, A: saque % 12 < 2, B: false })); } // pidió sacar y el gesto no arranca, o 9 s sin pedirlo: se vuelve a pulsar por él else saque = gesto = pide = 0; // 10 s sin sacar: saca solo
    for (const [a, v] of cuerpos) E.dv.setFloat32(a, v); { const u = P.map((p, k) => p.eq < 0 ? 0 : E.w(usu(k) + 0x1c)); I.jugadores.forEach((j, i) => { solo[i] = u.includes(j.objeto) ? 0 : solo[i] + 1; }); } vigila(); E.paso(L); if (e === 12) t++; n++; const f = foto(sucesos(e)), g = f.m[0] + f.m[1]; if (g > gan) { const a = suyos(0); fes = 1; cel = false; quien = a.findIndex((v, i) => v > (mar[i] || 0)); del = +(f.m[1] > marc[1]); } if (g !== gan || n < 2) { mar = suyos(0); marc = [...f.m]; } gan = g; if (rep && !f.e) f.e = 13;
    if (fes && !cel) { const j = quien >= 0 ? (accion(quien) === 42 || fes > 15 ? quien : -1) : I.jugadores.findIndex((_, i) => i / 5 >> 0 === del && accion(i) === 42); if (j >= 0) { cel = true; f.s = [[14, j, 0], ...f.s].slice(0, 8); } }
    if (!fin && !fes && (cfg.tipo === 'goles' ? Math.max(...f.m) >= cfg.tope : t >= cfg.tope * 1800)) { fin = f.fin = true; setTimeout(() => { corre = false; }, 2500); }
    postMessage({ t: 'f', f });
  };
  const bucle = yo => { if (yo !== turno || !corre) return; const a = performance.now(); if (a >= sig) { if (a - sig > 200) sig = a; sig += TIC; try { tic(); } catch (e) { corre = false; return postMessage({ t: 'mal', m: String(e.stack || e) }); } ms.push(performance.now() - a); if (ms.length === 90) { ms.sort((x, y) => x - y); postMessage({ t: 'ms', med: ms[45], p95: ms[85] }); ms = []; } } setTimeout(bucle, Math.max(0, sig - performance.now()), yo); };
  const anda = si => { corre = si; turno++; if (si) { sig = performance.now(); bucle(turno); } };
  onmessage = async ({ data: d }) => {
    if (d.t === 'N') N = d.N; else if (d.t === 'M') M[d.i] = d.M;
    else if (d.t === 'arranca') { try { E = await arrancaVivo(N, M, d.calienta); I = E.inf; N = null; rota(); postMessage({ t: 'listo' }); } catch (e) { postMessage({ t: 'mal', m: String(e.stack || e) }); } }
    else if (d.t === 'juega') { cfg = d.cfg; Q = d.q || []; K = d.k || []; P = d.eq.map(eq => ({ eq, pend: null, cola: [], ult: CERO })); base = [0, 0]; t = n = fes = rep = gan = 0; fin = ant = false; cero(); anda(true); }
    else if (d.t === 'm') { const p = P[d.k]; if (!p) return; if (d.cola) p.cola.push(d.m); else p.pend = junta(p.pend, d.m); p.ult = d.m; } // cola: los de fuera llegan a tandas y se gasta uno por tic
    else if (d.t === 'eq') { if (P[d.k]) { P[d.k].eq = d.eq; sienta(); } } else if (d.t === 'anda') { if (!fin) anda(d.si); } else if (d.t === 'para') corre = false;
  };
}

const Nucleo = {
  W: null, listo: null, estado: '', ms: null, foto: null, mal: null, va: 0, pasos: [], DIR: 'herramientas/original/',
  js(s) { return new Promise((ok, no) => { const e = document.createElement('script'); e.src = this.DIR + s; e.onload = () => { e.remove(); ok(); }; e.onerror = () => { e.remove(); no(new Error('falta ' + s)); }; document.head.append(e); }); },
  // carga por detrás, mientras se elige: resuelve cuando ya se puede jugar. Falla si esta copia no lleva el código del juego
  abre(paso) {
    if (paso) { this.pasos.push(paso); paso(this.va); } const da = x => { this.va = x; this.pasos.forEach(f => f(x)); };
    return this.listo ??= (async () => {
      this.estado = 'cargando';
      await this.js('esqueleto.js'); await this.js('nucleo_partido.js');
      const src = `'use strict';const PIE=${PIE},ESQ=${ESQ},ESQ_T=${JSON.stringify(ESQ_T)},ESQ_SEG=${JSON.stringify(ESQ_SEG)},ESQ_P=${JSON.stringify(ESQ_P)},ESQ_H=${JSON.stringify(ESQ_H)},NUCLEO=null,MEMORIA=null,NUCLEO_MODULOS={${Object.entries(NUCLEO_MODULOS).map(([k, f]) => JSON.stringify(k) + ':' + f).join(',')}};${esqueleto}\n${esqueleto150}\n${arrancaVivo}\n(${hiloNucleo})();`;
      const W = this.W = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); W.postMessage({ t: 'N', N: NUCLEO }); NUCLEO.wasm = NUCLEO.tablas = null;
      for (let i = 0; i < 12; i++) { await this.js(`memoria_partido/m${i}.js`); W.postMessage({ t: 'M', i, M: MEMORIA[i] }); MEMORIA[i] = null; da((i + 1) / 16); }
      await new Promise((ok, no) => { W.onmessage = ({ data: d }) => { if (d.t === 'f') this.foto?.(d.f); else if (d.t === 'ms') this.ms = d; else if (d.t === 'listo') ok(); else if (d.t === 'mal') { no(new Error(d.m)); this.mal?.(d.m); } }; W.onerror = e => no(new Error(e.message)); W.postMessage({ t: 'arranca', calienta: true }); }); this.estado = 'listo'; da(1);
    })().catch(e => { this.estado = 'mal'; throw e; });
  },
  di(d) { this.W?.postMessage(d); },
};
