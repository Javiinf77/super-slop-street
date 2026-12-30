'use strict';
// ===== CAMPO: dibuja el partido a los fotogramas que dé la pantalla y recoge los mandos. No calcula nada: las fotos llegan del núcleo (hilo aparte) o, si se juega en la sala de otro, de la red =====
// opciones de Campo.juega: { eqs, nom, sig, pista, tipo, tope, balon (0 normal, 1 blando, 2 ligero), dibujo (uno de BALONES o ''), gente: [{ n, eq }], yo: [personas de este ordenador], red: null | 'anfitrion' | 'invitado' }
const Campo = {
  COL: ['#ffe23d', '#ff4fa8'], esc: null, C: [], o: null, jugando: false, datos: { fps: 0, ms: 0, p95: 0 }, alFoto: null, alMando: null, alMarcador: null, alFallo: null, turno: 0, P: false, cerca: 1, L: [], idos: new Set(), s: new Float32Array(58),
  async juega(o) {
    this.para(); const yo = this.turno, QUIEN = o.eqs.flatMap(e => [e[4], ...e.slice(0, 4)]), fuera = o.red === 'invitado', sitio = o.pista, nuevo = !this.esc, esc = this.esc ??= new Escena(document.getElementById('c')); // el núcleo cuenta primero al portero
    if (nuevo) this.oye();
    const [D, , pel] = await Promise.all([Carga.js('pistas', sitio, PISTAS), !fuera && Nucleo.abre(), o.dibujo ? Carga.balon(o.dibujo).catch(() => null) : null, ...[...new Set(QUIEN)].map(q => Carga.model(q))]); if (yo !== this.turno) return;
    const KIT = QUIEN.map((_, i) => o.equ?.[+(i > 4)] | 0); await Promise.all(QUIEN.map((q, i) => EQUIPACIONES.trae(q, KIT[i]).catch(e => console.warn('sin equipación', q, e)))); if (yo !== this.turno) return; // o.equ: 0 local o 1 visitante, por equipo
    if (this.sitio !== sitio) { PISTA.pon(D.med); esc.ponPista(sitio, D); this.sitio = sitio; }
    esc.ponBalon(pel); this.C = QUIEN.map((q, i) => MODELS[q].orig ? new Original(q, KIT[i]) : new Cuerpo(q)); this.orig = this.C.reduce((s, B, i) => s | !!B.k?.boneMatrices << i, 0); /* futbolistas del juego, un bit cada uno: para la red */ for (const B of this.C) { B.g.visible = false; esc.s.add(B.g); } esc.aros(this.C.map((_, i) => this.COL[+(i > 4)])); esc.A.forEach(a => { a.visible = false; });
    this.o = o; this.quien = QUIEN; this.F = new Flujo(fuera ? 1.3 : .8); this.bx = null; this.e = 12; this.antes = this.tM = 0; this.ac = null; this.nom(o); Mandos.suelta(); Mandos.calla = true; this.S = []; Son.calle = sitio.slice(0, 4).replace('1129', '1046'); /* el disco no trae ambiente para la 1129: el de París (APROX) */
    if (!fuera) { Nucleo.foto = f => { this.llega(f); this.alFoto?.(f); }; Nucleo.mal = m => { this.para(); this.alFallo?.(m); }; }
    this.jugando = true; this.reloj = setInterval(() => this.manda(), fuera ? 1000 / 30 : 1000 / 60); esc.r.setAnimationLoop(t => this.pinta(t)); if (!o.red) this.arranca();
  },
  arranca() { const o = this.o; if (o && o.red !== 'invitado') Nucleo.di({ t: 'juega', cfg: { tipo: o.tipo, tope: o.tope, balon: o.balon | 0 }, q: this.quien.map(q => FICHAS[q]), k: this.C.map(B => B.talla || 1), eq: o.gente.map((g, k) => this.idos.has(k) ? -1 : g.eq) }); },
  para() { this.turno++; Son.fondo(-1); Rotulo.quita(); this.lleva([]); this.jugando = this.P = false; clearInterval(this.reloj); if (typeof Nucleo !== 'undefined') { Nucleo.di({ t: 'para' }); Nucleo.foto = Nucleo.mal = null; } this.esc?.r.setAnimationLoop(null); this.C.forEach(B => B.fuera()); this.C = []; this.L?.forEach(e => e?.remove()); this.L = []; this.idos = new Set(); this.o = null; },
  pausa(si) { if (!this.jugando || this.o.red || si === this.P) return; this.P = si; Mandos.suelta(); Mandos.calla = true; Nucleo.di({ t: 'anda', si: !si }); if (si) { Son.fondo(-1); Rotulo.quita(); } },
  foto(f) { if (this.jugando) this.llega(f); }, llega(f) { this.F.pon(f); if (f.s?.length) this.S.push(f); },
  // lo que ha pasado en una foto, cuando le toca salir en pantalla: suena y, si es de alguien de este ordenador, sale en el rótulo
  pasa(f) {
    for (const [q, j, x] of f.s) {
      const k = x / 255, mio = this.o.yo.some(p => f.ll[p] === j), r = x >> 13; if (q === 12) { if (mio) Rotulo.filigrana(x); } else if (q === 13) { Son.pasa('regate', +(r > 1)); if (mio) Rotulo.regate(r, x & 8191); }
      else if (q === 5) Son.pasa(Math.abs(f.b[0]) > PISTA.L - .7 || Math.abs(f.b[2]) > PISTA.W - .7 ? 'pared' : 'cuerpo', k); else { const s = ['', 'toque', 'pase', 'tiro', 'bote', '', 'parada', 'entrada', 'robo', 'poste', 'cuerpo', 'fuera'][q]; if (s) Son.pasa(s, k); }
    }
  },
  mando(k, m) { Nucleo.di({ t: 'm', k, m, cola: true }); },
  fuera(k) { this.idos.add(k); Nucleo.di({ t: 'eq', k, eq: -1 }); this.L[k]?.remove(); this.L[k] = null; }, // también vale antes de arrancar
  // --- mandos. El menú puede callarlos con Campo.sordo mientras está abierto en una sala ---
  sordo: false,
  oye() {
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
    while (this.S.length && this.S[0].n <= V[0].n) this.pasa(this.S.shift()); const [a, b, u] = V, paso = Math.max(1, b.n - a.n), de = (x, y, w) => x + (y - x) * w, mias = new Map(o.yo.map((k, i) => [b.ll[k], i])); this.lleva(o.yo.map(k => b.ll[k])); esc.flecha.visible = esc.flecha2.visible = false;
    esc.cerca = this.cerca; C.forEach((B, i) => {
      const p = a.J[i], c = b.J[i], salta = Math.hypot(p.x - c.x, p.z - c.z) > 1.5 * paso, w = salta ? 1 : u, g = B.g, x = de(p.x, c.x, w), z = de(p.z, c.z, w), v = dt ? Math.min(9, Math.hypot(x - g.position.x, z - g.position.z) / dt) : 0, q = esc.A[i], n = mias.get(i);
      s.set(salta ? c.s : p.s); if (!salta && u) mezcla(s, c.s, u); g.visible = q.visible = true; B.pie = v < 9 ? (B.pie || 0) + v * dt : 0; if (B.pie > .55 + v * .27) { B.pie = 0; const y = this.bx; if (y) Son.da('paso', .2 * (1 - Math.hypot(x - y.x, z - y.z) / 9)); } /* pasos, por lo recorrido (APROX) */ g.position.set(x, 0, z); g.rotation.y = p.a + Math.atan2(Math.sin(c.a - p.a), Math.cos(c.a - p.a)) * w; if (B.k?.boneMatrices) B.pinta(salta ? c.h : p.h, c.h, salta ? 0 : u); else B.pinta(s, v, dt); q.position.x = x; q.position.z = z; q.material.uniforms.me.value = +(n !== undefined);
      if (n !== undefined) { const f = n ? esc.flecha2 : esc.flecha; f.material.color.set(o.yo.length > 1 ? this.COL[o.gente[o.yo[n]].eq] : '#fff'); f.visible = true; f.position.set(x, B.alto + .45, z); }
    });
    const w = Math.hypot(a.b[0] - b.b[0], a.b[2] - b.b[2]) > 3 * paso ? 1 : u, P = { x: de(a.b[0], b.b[0], w), y: de(a.b[1], b.b[1], w), z: de(a.b[2], b.b[2], w) }, d = this.bx ?? P; if (b.e === 11 && this.e !== 11) { esc.gol(P.x); Son.pasa('gol'); } if (b.e === 2 && this.e !== 2) Son.pasa('pita'); this.e = b.e;
    esc.pinta(P, C[Math.max(0, b.ll[o.yo[0]])].g.position, false, P.x - d.x, P.z - d.z, dt); this.bx = P;
    const v = this.v3 ??= new THREE.Vector3(); this.L.forEach((e, k) => { if (!e) return; const B = C[b.ll[k]]; if (!B || o.yo.includes(k)) { e.style.visibility = 'hidden'; return; } v.set(B.g.position.x, B.alto + .35, B.g.position.z).project(esc.cam); e.style.visibility = 'visible'; e.style.transform = `translate(-50%,-100%) translate(${(v.x + 1) * innerWidth / 2 | 0}px,${(1 - v.y) * innerHeight / 2 | 0}px)`; });
    if (ahora - this.tM > 100 || b.fin && !this.finOk) { this.tM = ahora; if (b.fin && !this.finOk) Son.pasa('final'); this.finOk = b.fin; if (!this.P) Son.fondo(Math.max(0, Math.min(1, Math.abs(P.x) / PISTA.L * 2 - 1))); this.alMarcador?.({ m: b.m, t: b.t, e: b.e, fin: b.fin, saco: b.e === 2 && o.yo.some(k => { const j = b.J[b.ll[k]]; return j && Math.hypot(j.x - b.b[0], j.z - b.b[2]) < 1.5; }) }); }
  },
  // fps y, si no llega, algo menos de resolución
  mira(real) {
    if (!real || real > .2 || document.hidden) return; this.qn = (this.qn || 0) + 1; this.qt = (this.qt || 0) + real; if (this.qt < 1.5) return; const f = this.datos.fps = Math.round(this.qn / this.qt); this.qn = this.qt = 0; if (typeof Nucleo !== 'undefined' && Nucleo.ms) { this.datos.ms = Nucleo.ms.med; this.datos.p95 = Nucleo.ms.p95; }
    if (f < 55 && this.esc.px > .6) { this.esc.px = Math.max(.6, this.esc.px * .85); this.esc.mide(); }
  },
};
