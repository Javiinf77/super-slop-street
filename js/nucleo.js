'use strict';
// ===== NÚCLEO: el partido lo calcula el código original del juego, en un hilo aparte (un Worker hecho con un Blob: funciona con doble clic) =====
// La página solo dibuja lo que llega: 30 fotos por segundo { n, J: [{ x, z, a, s, h }] ×10 (h: los 150 huesos del juego, para js/original.js), b: [x, y, z], ll: [jugador que lleva cada persona], m: [goles, goles], e: estado, t: tics jugados, fin, s: [[suceso, jugador, valor]] }
// El código y la memoria del juego están en herramientas/original; la página pública los lleva con permiso del usuario (29-12-2026).

// --- lo que corre dentro del hilo (se copia como texto: nada de fuera salvo lo que añade Nucleo.abre) ---
function hiloNucleo() {
  const M = [], TIC = 1000 / 30, U = 0x14c0, BOT = ['LB', 'RB', 'A', 'B', 'X', 'Y', 'R3'], CERO = { lx: 0, ly: 0, rx: 0, ry: 0, LT: 0, RT: 0 };
  let E, I, N, corre = false, turno = 0, sig = 0, pe, n = 0, base, ini, t, parado, saque, fin, Q = [], cfg = null, P = [], ms = [], K = [], cuerpos = [];
  const junta = (a, b) => { if (!a) return b; const o = { ...b }; for (const k of BOT) o[k] = a[k] || b[k]; return o; }; // un toque entre dos tics no se pierde
  const crudo = p => { const h = new Float32Array(1200); for (let i = 0; i < 150; i++) { for (let c = 0; c < 7; c++) h[i * 8 + c] = E.dv.getFloat32(p + 48 * i + 16 + 4 * c); h[i * 8 + 7] = E.dv.getFloat32(p + 48 * i); } return h; }; // giro, posición y escala de cada hueso respecto a su padre
  const usu = k => I.mandos[0].usuario + k * U, goles = () => I.marcador.map(m => E.w(m.dir)), todos = () => I.jugadores.map(j => ({ ...esqueleto150(E, j.pose150), h: crudo(j.pose150) }));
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
  const cero = () => { E.vuelve(); tallas(); pelota(); Q.forEach((v, i) => { if (v) ficha(I.jugadores[i].objeto, v); }); E.dv.setFloat32(I.reloj.dir + 0x3c, 1000); for (let i = Math.random() * 400 | 0; i--;) E.llama(0x82d646b8, 0xac2ca050); sienta(); ini = goles(); pozos(); pe = todos(); parado = saque = 0; }; // 1000 = minutos por parte del reloj del juego (eran 3): sin esto llega su descanso y el partido se queda parado; el final lo ponemos nosotros. Y el azar del juego, en otro punto cada vez
  // lo que pasa: el juego apunta cada suceso en un pozo por tipo; si se ha movido el puntero de escritura (+12), hay uno nuevo. Los puntos de los regates, en el objeto de estilo de cada equipo
  const POZ = { 5: 3, 8: 2, 19: 6, 20: 11, 23: 1, 33: 7, 50: 9, 51: 9, 55: 10, 57: 8, 61: 12 }, EST = [0xabf0a180, 0xabf0a440]; let pz, bola, vel, toco, golpe, filig;
  const pozos = () => { pz = Object.entries(POZ).map(([i, s]) => { const q = E.w(0xabd3bca0 + 28 + 8 * i); return { s, q, p: E.w(q + 12) }; }); for (const S of EST) E.w(S + 80, 0xffffffff); bola = vel = null; toco = golpe = 0; filig = [-999, -999]; };
  const sucesos = e => { // 1 toque, 2 pase, 3 tiro, 4 bote, 5 golpe con algo que no es un jugador, 6 parada, 7 entrada, 8 robo, 9 poste, 10 bloqueo, 11 tiro fuera, 12 filigrana (valor: su número), 13 regate (valor: tipo × 8192 + puntos). En los demás, valor = fuerza, de 0 a 255
    const s = [], hay = new Set(), b = [0, 4, 8].map(d => E.dv.getFloat32(I.balon.pos + d)), v = bola && b.map((x, i) => x - bola[i]), r = L => L ? Math.hypot(...L) : 0, f = x => Math.max(0, Math.min(255, Math.round(x * 255))) || 0, k = f(Math.max(r(v), r(vel)) / 3);
    for (const x of pz) { const p = E.w(x.q + 12); if (p === x.p) continue; if (x.s === 12) { const j = E.w(x.p + 52), q = E.w(x.p + 56); if (j < 10 && q < 77) { s.push([12, j, q]); filig[+(j > 4)] = n; } } else hay.add(x.s); x.p = p; }
    EST.forEach((S, l) => { const T = E.w(S + 80); if (T === 0xffffffff) return; E.w(S + 80, 0xffffffff); if (T !== 0 && T !== 2 && T !== 3) return; const p = E.w(S + 84), c = T || +(n - filig[l] <= 150); s.push([13, E.w(S + 88), ((c === 1 || c === 3) && p > 500 ? 4 : c) * 8192 + Math.min(8191, p)]); }); // las mismas reglas del juego: con filigrana si hay una en los últimos 5 s; más de 500 puntos, estilo libre
    const pie = [3, 2, 1].find(x => hay.has(x)); if (pie) s.push([pie, -1, k]); for (const x of [6, 7, 8, 9, 10, 11]) if (hay.has(x)) s.push([x, -1, k]);
    if (golpe && !pie && !hay.has(10)) s.push([5, -1, golpe]); golpe = 0; if (e === 12 && v && vel && r(v) < 6 && r(vel) < 6) { const h = Math.hypot(v[0] - vel[0], v[2] - vel[2]); if (h > .5 && !pie && !toco) golpe = f(h / 3) || 1; if (vel[1] < -.09 && v[1] > 0 && !pie) s.push([4, -1, f(-vel[1] / .9)]); } // botes y paredes, por cómo cambia el balón (APROX): el juego no los apunta. El toque puede llegar un tic después, así que el golpe espera uno
    toco = !!pie; bola = b; vel = v; return s.slice(0, 8);
  };
  const foto = s => {
    const p = pe, F = d => E.dv.getFloat32(d) * PIE, o = usuario => { const q = E.w(usuario + 0x1c); return I.jugadores.findIndex(j => j.objeto === q); }; pe = todos(); // el esqueleto va un tic por delante del balón: se enseña el anterior. Todo girado media vuelta, como mira nuestra cámara
    return { n, J: p.map(q => ({ x: -q.x, z: -q.z, a: q.a + Math.PI, s: q.s, h: q.h })), s, b: [-F(I.balon.pos), F(I.balon.pos + 4), -F(I.balon.pos + 8)], ll: P.map((p, k) => p.eq < 0 ? -1 : o(usu(k))), m: goles().map((g, i) => base[i] + g - ini[i]), e: E.w(I.estado.dir), t, fin };
  };
  const tic = () => {
    const e = E.w(I.estado.dir); let L = P.map(p => { while (p.cola.length > 4) p.cola.splice(0, 2, junta(p.cola[0], p.cola[1])); const m = p.pend || p.cola.shift() || p.ult; p.pend = null; return p.eq < 0 ? CERO : m; });
    if (!e) { if (++parado === 6) E.reanuda(); else if (parado > 40) { base = goles().map((g, i) => base[i] + g - ini[i]); cero(); } } else parado = 0; // balón muerto: se sigue con el código del juego; si no quiere (descanso), saque nuevo con los mismos goles
    if (e === 2) { if (++saque > 300 && saque % 60 < 4) L = L.map(m => ({ ...m, A: true })); } else saque = 0; // 10 s sin sacar: saca solo
    for (const [a, v] of cuerpos) E.dv.setFloat32(a, v); E.paso(L); if (e === 12) t++; n++; const f = foto(sucesos(e));
    if (!fin && (cfg.tipo === 'goles' ? Math.max(...f.m) >= cfg.tope : t >= cfg.tope * 1800)) { fin = f.fin = true; setTimeout(() => { corre = false; }, 2500); }
    postMessage({ t: 'f', f });
  };
  const bucle = yo => { if (yo !== turno || !corre) return; const a = performance.now(); if (a >= sig) { if (a - sig > 200) sig = a; sig += TIC; try { tic(); } catch (e) { corre = false; return postMessage({ t: 'mal', m: String(e.stack || e) }); } ms.push(performance.now() - a); if (ms.length === 90) { ms.sort((x, y) => x - y); postMessage({ t: 'ms', med: ms[45], p95: ms[85] }); ms = []; } } setTimeout(bucle, Math.max(0, sig - performance.now()), yo); };
  const anda = si => { corre = si; turno++; if (si) { sig = performance.now(); bucle(turno); } };
  onmessage = async ({ data: d }) => {
    if (d.t === 'N') N = d.N; else if (d.t === 'M') M[d.i] = d.M;
    else if (d.t === 'arranca') { try { E = await arrancaVivo(N, M, d.calienta); I = E.inf; N = null; postMessage({ t: 'listo' }); } catch (e) { postMessage({ t: 'mal', m: String(e.stack || e) }); } }
    else if (d.t === 'juega') { cfg = d.cfg; Q = d.q || []; K = d.k || []; P = d.eq.map(eq => ({ eq, pend: null, cola: [], ult: CERO })); base = [0, 0]; t = n = 0; fin = false; cero(); anda(true); }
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
