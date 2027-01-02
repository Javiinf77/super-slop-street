'use strict';
// ===== CAMPO: dibuja el partido a los fotogramas que dé la pantalla y recoge los mandos. No calcula nada: las fotos llegan del núcleo (hilo aparte) o, si se juega en la sala de otro, de la red =====
// opciones de Campo.juega: { eqs, nom, sig, pista, tipo (tiempo, goles, sala o rey), tope, balon (0 normal, 1 blando, 2 ligero), dibujo (uno de BALONES o ''), gente: [{ n, eq }], yo: [personas de este ordenador], red: null | 'anfitrion' | 'invitado' }
const Campo = {
  COL: ['#ffe23d', '#ff4fa8'], esc: null, C: [], o: null, jugando: false, datos: { fps: 0, ms: 0, p95: 0 }, alFoto: null, alMando: null, alMarcador: null, alFallo: null, turno: 0, P: false, cerca: 1, L: [], idos: new Set(), s: new Float32Array(58),
  // detrás del menú de inicio: un personaje al azar, en una pista al azar, dando toques y regateando. Los movimientos son tomas del motor anterior (assets/toques.js); nada de esto es del partido. ids: entre quiénes se sortea
  async portada(pistas, ids) {
    if (this.por || this.o) return; const yo = this.por = {}, esc = this.esc ??= new Escena(document.getElementById('c')), uno = L => L[Math.random() * L.length | 0]; let pista = this.sitio === this.casa && this.casa || uno(pistas), id, D;
    for (let i = 0; ; i++) { id = uno(ids); try { [D] = await Promise.all([Carga.js('pistas', pista, PISTAS), Carga.model(id)]); break; } catch (e) { console.warn('portada', e); if (i > 2) { Slop.listo(); return; } pista = uno(pistas); } if (this.por !== yo) return; }
    if (this.por !== yo) return; if (this.sitio !== pista) { PISTA.pon(PISTA.suya(pista, D)); esc.ponPista(pista, D); this.sitio = pista; } this.casa = pista;
    const N = 61, B = yo.B = new Cuerpo(id), k = Math.min(1, B.talla || 1), s = this.s, b = { x: 0, y: 0, z: 0 }, p = { x: 0, z: 0 }, foco = { x: 0, z: 0 }, orden = TOQUES.map((_, i) => i).sort(() => Math.random() - .5); let T, A, n = 0, t0 = 0, antes = 0, giro = 0, va = 0;
    const toma = t => { T = TOQUES[orden[n++ % orden.length]]; A = T.A ??= new Int16Array(Uint8Array.from(atob(T.d), c => c.charCodeAt(0)).buffer); t0 = t; giro = Math.random() * 1.8 - .9 + Math.PI / 2; va = Math.random() < .5 ? -1 : 1; foco.x = foco.z = 0; };
    esc.s.add(B.g); esc.aros([]); esc.balon.visible = esc.sombra.visible = true; toma(performance.now()); let bx = A[58] / 1024, bz = A[60] / 1024;
    esc.r.setAnimationLoop(t => {
      if (this.por !== yo) return; const dt = Math.min(.1, (t - antes) / 1000); antes = t; let q = (t - t0) * .03; if (q >= T.n - 1) { toma(t); q = 0; } const i = Math.max(0, q | 0) * N, w = Math.max(0, q - i / N), v = j => A[i + j] + (A[i + N + j] - A[i + j]) * w;
      for (let h = 0; h < 52; h += 4) { const u = A[i + h] * A[i + N + h] + A[i + h + 1] * A[i + N + h + 1] + A[i + h + 2] * A[i + N + h + 2] + A[i + h + 3] * A[i + N + h + 3] < 0 ? -1 : 1; let l = 0; for (let j = h; j < h + 4; j++) { s[j] = A[i + j] * (1 - w) + A[i + N + j] * u * w; l += s[j] * s[j]; } l = Math.sqrt(l); for (let j = h; j < h + 4; j++) s[j] /= l; }
      for (let j = 52; j < 55; j++) s[j] = v(j) / 8192; const x = v(55) / 1024 * k, z = v(56) / 1024 * k, vel = dt ? Math.hypot(x - p.x, z - p.z) / dt / 60 : 0; p.x = x; p.z = z; B.g.position.set(x, 0, z); B.g.rotation.y = v(57) / 2048; B.pinta(s, vel, dt);
      b.x = v(58) / 1024 * k; b.z = v(60) / 1024 * k; b.y = PISTA.balon + (v(59) / 1024 - PISTA.balon) * k; // los bajitos dan los toques a su altura
      const f = Math.min(1, dt * 2.5), W = innerWidth, H = innerHeight, d = W > H ? 6.6 : 8.4, g = giro + va * (t - t0) * .000025; foco.x += (x - foco.x) * f; foco.z += (z - foco.z) * f; esc.cam.setViewOffset(W, H, W > H ? -W * .2 : 0, W > H ? 0 : H * .1, W, H);
      esc.plano = [foco.x + Math.sin(g) * d, 1.25, foco.z + Math.cos(g) * d]; esc.mira = foco; esc.pinta(b, p, false, b.x - bx, b.z - bz, dt); bx = b.x; bz = b.z; if (!yo.ya) { yo.ya = true; Slop.listo(); }
    });
  },
  finPortada() { const P = this.por; if (!P) return; this.por = null; P.B?.fuera(); const e = this.esc; if (!e) return; e.r.setAnimationLoop(null); e.plano = e.mira = null; e.cam.clearViewOffset(); },
  async juega(o) {
    this.finPortada(); this.para(); const yo = this.turno, QUIEN = o.eqs.flatMap(e => [e[4], ...e.slice(0, 4)]), fuera = o.red === 'invitado', sitio = o.pista, esc = this.esc ??= new Escena(document.getElementById('c')); // el núcleo cuenta primero al portero
    if (!this.oido) this.oye();
    const [D, , pel] = await Promise.all([Carga.js('pistas', sitio, PISTAS), !fuera && Nucleo.abre(), o.dibujo ? Carga.balon(o.dibujo).catch(() => null) : null, ...[...new Set(QUIEN)].map(q => Carga.model(q))]); if (yo !== this.turno) return;
    const KIT = QUIEN.map((_, i) => o.equ?.[+(i > 4)] | 0); await Promise.all(QUIEN.map((q, i) => EQUIPACIONES.trae(q, KIT[i]).catch(e => console.warn('sin equipación', q, e)))); if (yo !== this.turno) return; // o.equ: 0 local o 1 visitante, por equipo
    if (this.sitio !== sitio) { PISTA.pon(PISTA.suya(sitio, D)); esc.ponPista(sitio, D); this.sitio = sitio; }
    esc.ponBalon(pel); this.C = QUIEN.map((q, i) => MODELS[q].orig ? new Original(q, KIT[i]) : new Cuerpo(q)); this.orig = this.C.reduce((s, B, i) => s | !!B.k?.boneMatrices << i, 0); /* futbolistas del juego, un bit cada uno: para la red */ for (const B of this.C) { B.g.visible = false; esc.s.add(B.g); } esc.aros(this.C.map((_, i) => this.COL[+(i > 4)])); esc.A.forEach(a => { a.visible = false; });
    this.o = o; this.quien = QUIEN; this.F = new Flujo(fuera ? 1.3 : .8); this.bx = null; this.e = 12; this.antes = this.tM = 0; this.ac = null; this.nom(o); Mandos.suelta(); Mandos.calla = true; this.S = []; this.H = []; this.rep = this.heroe = null; this.goles = 0; esc.corta(null, null); { const c = sitio.slice(0, 4); Son.calle = { 1129: '1046', 1301: '1048', 1016: '1010', 1325: '1010', 1028: '1034', 1003: '1034', 1040: '1034', 1022: '1051', 1049: '1051', 1055: '1000', 1316: '1051', 1322: '1000', 1323: '1051' }[c] || c; } /* las que no llevan su ambiente, el de una parecida (APROX) */
    if (!fuera) { Nucleo.foto = f => { this.llega(f); this.alFoto?.(f); }; Nucleo.mal = m => { this.para(); this.alFallo?.(m); }; }
    this.jugando = true; this.reloj = setInterval(() => this.manda(), fuera ? 1000 / 30 : 1000 / 60); esc.r.setAnimationLoop(t => this.pinta(t)); if (!o.red) this.arranca();
  },
  arranca() { const o = this.o; if (o && o.red !== 'invitado') Nucleo.di({ t: 'juega', cfg: { tipo: o.tipo === 'rey' ? 'goles' : o.tipo === 'sala' ? 'tiempo' : o.tipo, modo: o.tipo, tope: o.tope, balon: o.balon | 0, med: PISTA.L === PISTA.base.L ? null : [PISTA.L, PISTA.W, PISTA.porW, PISTA.porH].map(v => v / PIE) }, q: this.quien.map(q => FICHAS[q]), k: this.C.map(B => B.talla || 1), eq: o.gente.map((g, k) => this.idos.has(k) ? -1 : g.eq) }); },
  para() { this.turno++; Son.fondo(-1); Rotulo.quita(); this.lleva([]); this.jugando = this.P = false; clearInterval(this.reloj); if (typeof Nucleo !== 'undefined') { Nucleo.di({ t: 'para' }); Nucleo.foto = Nucleo.mal = null; } this.esc?.r.setAnimationLoop(null); this.C.forEach(B => B.fuera()); this.C = []; this.L?.forEach(e => e?.remove()); this.L = []; this.idos = new Set(); this.o = null; },
  pausa(si) { if (!this.jugando || this.o.red || si === this.P) return; this.P = si; Mandos.suelta(); Mandos.calla = true; Nucleo.di({ t: 'anda', si: !si }); if (si) { Son.fondo(-1); Rotulo.quita(); } },
  foto(f) { if (this.jugando) this.llega(f); }, llega(f) { this.F.pon(f); this.H.push(f); if (this.H.length > 250) this.H.shift(); if (f.s?.length) this.S.push(f); },
  // repetición del gol, con las fotos guardadas: 2,5 s antes y medio después, a la mitad de velocidad. → como Flujo.lee
  repite(dt, viva) {
    let R = this.rep; const m = f => f.m[0] + f.m[1];
    if (!R) {
      const H = [...new Map(this.H.map(f => [f.n, f])).values()].sort((a, b) => a.n - b.n), g = H.find(f => m(f) === m(viva)); if (!g) return null; const F = H.filter(f => f.n > g.n - 75 && f.n <= g.n + 15); if (F.length < 10) return null;
      R = this.rep = { F, c: F[0].n, i: 0 }; this.goles = m(F[0]); const s = Math.sign(g.b[0]); this.esc.corta([s * (PISTA.L - 5), 2.4, PISTA.W - 2.5], null, { x: F[0].b[0], z: F[0].b[2] }); this.bx = null;
    }
    R.c += dt * 15; while (R.i < R.F.length - 2 && R.F[R.i + 1].n <= R.c) R.i++; const a = R.F[R.i], b = R.F[R.i + 1]; return [a, b, Math.min(1, (R.c - a.n) / (b.n - a.n))];
  },
  // lo que ha pasado en una foto, cuando le toca salir en pantalla: suena y, si es de alguien de este ordenador, sale en el rótulo
  pasa(f) {
    for (const [q, j, x] of f.s) {
      const k = x / 255, mio = this.o.yo.some(p => f.ll[p] === j), r = x >> 13; if (q === 14) this.heroe = j; else if (q === 12) { if (mio) Rotulo.filigrana(x); } else if (q === 13) { Son.pasa('regate', +(r > 1)); if (mio) Rotulo.regate(r, x & 8191); }
      else if (q === 5) Son.pasa(this.o.tipo !== 'sala' && (Math.abs(f.b[0]) > PISTA.L - .7 || Math.abs(f.b[2]) > PISTA.W - .7) ? 'pared' : 'cuerpo', k); else { const s = ['', 'toque', 'pase', 'tiro', 'bote', '', 'parada', 'entrada', 'robo', 'poste', 'cuerpo', 'fuera'][q]; if (s) Son.pasa(s, k); }
    }
  },
  mando(k, m) { Nucleo.di({ t: 'm', k, m, cola: true }); },
  fuera(k) { this.idos.add(k); Nucleo.di({ t: 'eq', k, eq: -1 }); this.L[k]?.remove(); this.L[k] = null; }, // también vale antes de arrancar
  // --- mandos. El menú puede callarlos con Campo.sordo mientras está abierto en una sala ---
  sordo: false,
  oye() {
    this.oido = true;
    addEventListener('keydown', e => { if (!this.jugando || this.P || this.sordo || e.ctrlKey || e.metaKey || e.altKey || !TECLAS[e.code]) return; e.preventDefault(); if (e.repeat) return; Mandos.tec.add(e.code); Mandos.min[e.code] = 3; });
    addEventListener('keyup', e => Mandos.tec.delete(e.code)); addEventListener('blur', () => Mandos.suelta());
  },
  manda() {
    if (this.P || !this.jugando) return; const o = this.o, Z = { lx: 0, ly: 0, rx: 0, ry: 0, LT: 0, RT: 0 }, M = this.sordo || !document.hasFocus() ? [Z, Z] : o.yo.length > 1 ? Mandos.dos() : [Mandos.lee()];
    if (o.red === 'invitado') this.alMando?.(M[0]); else o.yo.forEach((k, i) => Nucleo.di({ t: 'm', k, m: { ...Z, ...M[i] } }));
  },
  // --- dibujo ---
  nom(o) { this.L = o.gente.map(g => { if (!o.red || o.gente.length < 2) return null; const e = document.createElement('div'); e.className = 'nombre'; e.style.cssText = `position:fixed;left:0;top:0;pointer-events:none;white-space:nowrap;font-weight:600;font-size:13px;color:${this.COL[g.eq]};text-shadow:0 1px 3px #000,0 0 2px #000;visibility:hidden`; e.textContent = g.n; document.body.append(e); return e; }); },
  // arriba a la izquierda, el nombre del que lleva cada persona de este ordenador. J: sus puestos (0-9)
  lleva(J) {
    const v = J.join(); if (v === this.vLleva) return; this.vLleva = v; this.nombres ??= Object.fromEntries(PLANTEL);
    document.getElementById('lleva').replaceChildren(...J.filter(j => this.quien[j]).map(j => { const e = document.createElement('b'); e.style.setProperty('--c', this.COL[+(j > 4)]); e.textContent = this.nombres[this.quien[j]] || ''; return e; }));
  },
  pinta(ahora) {
    const real = this.antes ? (ahora - this.antes) / 1000 : 0, dt = Math.min(.1, real), { esc, C, o, s } = this; this.antes = ahora; this.mira(real); const V = this.F.lee(this.P ? 0 : dt); if (!V) { if (this.F.F.length === 0) esc.r.render(esc.s, esc.cam); return; }
    while (this.S.length && this.S[0].n <= V[0].n) this.pasa(this.S.shift()); const viva = V[1], rep = viva.e === 13 && this.repite(this.P ? 0 : dt, viva); if (viva.e !== 13 && this.rep || viva.e !== 11 && viva.e && this.heroe !== null) { if (viva.e !== 13) esc.corta(null, null, this.rep && { x: viva.b[0], z: viva.b[2] }); this.rep = this.heroe = null; } const cine = !!rep || this.heroe !== null, [a, b, u] = rep || V, paso = Math.max(1, b.n - a.n), de = (x, y, w) => x + (y - x) * w, mias = new Map(o.yo.map((k, i) => [b.ll[k], i])); this.lleva(o.yo.map(k => viva.ll[k])); esc.flecha.visible = esc.flecha2.visible = false;
    esc.cerca = this.cerca; C.forEach((B, i) => {
      const p = a.J[i], c = b.J[i], salta = Math.hypot(p.x - c.x, p.z - c.z) > 1.5 * paso, w = salta ? 1 : u, g = B.g, x = de(p.x, c.x, w), z = de(p.z, c.z, w), v = dt ? Math.min(9, Math.hypot(x - g.position.x, z - g.position.z) / dt) : 0, q = esc.A[i], n = mias.get(i);
      s.set(salta ? c.s : p.s); if (!salta && u) mezcla(s, c.s, u); g.visible = true; q.visible = !cine && (o.tipo !== 'rey' || Math.abs(z) < PISTA.W); B.pie = v < 9 ? (B.pie || 0) + v * dt : 0; if (B.pie > .55 + v * .27) { B.pie = 0; const y = this.bx; if (y) Son.da('paso', .2 * (1 - Math.hypot(x - y.x, z - y.z) / 9)); } /* pasos, por lo recorrido (APROX) */ g.position.set(x, 0, z); g.rotation.y = p.a + Math.atan2(Math.sin(c.a - p.a), Math.cos(c.a - p.a)) * w; if (B.k?.boneMatrices) B.pinta(salta ? c.h : p.h, c.h, salta ? 0 : u); else B.pinta(s, v, dt); q.position.x = x; q.position.z = z; q.material.uniforms.me.value = +(n !== undefined);
      if (n !== undefined) { const f = n ? esc.flecha2 : esc.flecha; f.material.color.set(o.yo.length > 1 ? this.COL[o.gente[o.yo[n]].eq] : '#fff'); f.visible = !cine; f.position.set(x, B.alto + .45, z); }
    });
    const w = Math.hypot(a.b[0] - b.b[0], a.b[2] - b.b[2]) > 3 * paso ? 1 : u, P = { x: de(a.b[0], b.b[0], w), y: de(a.b[1], b.b[1], w), z: de(a.b[2], b.b[2], w) }, d = this.bx ?? P; const tot = b.m[0] + b.m[1]; if (tot > this.goles) { esc.gol(P.x); if (!rep) Son.pasa('gol'); } this.goles = tot; /* en la sala, el 11 es también balón fuera */ if (viva.e > 1 && viva.e < 6 && this.e !== viva.e) Son.pasa('pita'); this.e = viva.e;
    if (this.heroe !== null) { // la cámara va delante de la cara del goleador, girando con él y sin salirse de la pista
      const g = C[this.heroe].g, p = g.position, en = w => [p.x + Math.sin(w) * 6, p.z + Math.cos(w) * 6], w = g.rotation.y + ([0, .4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6, 2, -2, 3].find(d => { const [x, z] = en(g.rotation.y + d); return Math.abs(x) < PISTA.L - .8 && Math.abs(z) < PISTA.W - .8; }) || 0);
      if (esc.mira !== p) this.giro = w; else this.giro += Math.atan2(Math.sin(w - this.giro), Math.cos(w - this.giro)) * (1 - Math.exp(-3 * dt));
      const [x, z] = en(this.giro), m = (v, t) => Math.max(-t, Math.min(t, v)); esc.corta([m(x, PISTA.L - .8), 1.6, m(z, PISTA.W - .8)], p);
    }
    esc.pinta(P, C[Math.max(0, b.ll[o.yo[0]])].g.position, false, P.x - d.x, P.z - d.z, dt); this.bx = P; if (!this.sordo) Slop.listo();
    const v = this.v3 ??= new THREE.Vector3(); this.L.forEach((e, k) => { if (!e) return; const B = C[b.ll[k]]; if (!B || cine || o.yo.includes(k)) { e.style.visibility = 'hidden'; return; } v.set(B.g.position.x, B.alto + .35, B.g.position.z).project(esc.cam); e.style.visibility = 'visible'; e.style.transform = `translate(-50%,-100%) translate(${(v.x + 1) * innerWidth / 2 | 0}px,${(1 - v.y) * innerHeight / 2 | 0}px)`; });
    if (ahora - this.tM > 100 || viva.fin && !this.finOk) { this.tM = ahora; if (viva.fin && !this.finOk) Son.pasa('final'); this.finOk = viva.fin; if (!this.P) Son.fondo(Math.max(0, Math.min(1, Math.abs(P.x) / PISTA.L * 2 - 1))); this.alMarcador?.({ m: viva.m, t: viva.t, e: viva.e, fin: viva.fin, saco: viva.e > 1 && viva.e < 5 && o.yo.some(k => { const j = viva.J[viva.ll[k]]; return j && Math.hypot(j.x - viva.b[0], j.z - viva.b[2]) < 1.8; }) }); }
  },
  // fps y, si no llega, algo menos de resolución
  mira(real) {
    if (!real || real > .2 || document.hidden) return; this.qn = (this.qn || 0) + 1; this.qt = (this.qt || 0) + real; if (this.qt < 1.5) return; const f = this.datos.fps = Math.round(this.qn / this.qt); this.qn = this.qt = 0; if (typeof Nucleo !== 'undefined' && Nucleo.ms) { this.datos.ms = Nucleo.ms.med; this.datos.p95 = Nucleo.ms.p95; }
    if (f < 55 && this.esc.px > .6) { this.esc.px = Math.max(.6, this.esc.px * .85); this.esc.mide(); }
  },
};
