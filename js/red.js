'use strict';
// ===== RED: salas con código (el sistema de Super Slop Tenis) =====
// El anfitrión ejecuta el partido y reparte 30 fotos por segundo; los invitados solo dibujan y mandan sus mandos.
// Los navegadores hablan directamente entre ellos (WebRTC); el servidor público de PeerJS solo los presenta a partir del código.
// El canal puede perder o desordenar mensajes: cada lado repite su estado entero dos veces por segundo, así que da igual cuál se pierda.
const RED_V = 8, RED_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', RED_BOT = ['LB', 'RB', 'A', 'B', 'X', 'Y', 'R3'];
const Red = {
  WEB: 'https://javiinf77.github.io/super-slop-street/', // donde lo sube publicar.bat; con #CÓDIGO detrás se entra directo a esa sala
  rol: null, codigo: '', id: 0, P: [], R: null, ms: 0, con: new Set(), G: null, g: 0, q: 0,
  partido: false, // hay un partido en marcha en la sala (quien entra ahora espera a que acabe)
  alCambiar: null, alEmpezar: null, alJugar: null, alVolver: null, alFallo: null,

  // --- limpieza de lo que llega de fuera ---
  limpia(s, n = 14, d = 'Jugador') { return [...String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, n).join('').trim() || d; },
  SIN: null, // personajes que no valen en las salas por no estar en la web (p. ej. /^nar_/ si se deja de publicar Naruto: NARUTO en herramientas/publica.js)
  vale(id) { return !this.SIN?.test(id) && PLANTEL.some(p => p[0] === id); },
  reglas(r, a) { // las de la sala, con lo que valga de r encima de las que había
    const R = { ...a }, dos = (L, f) => Array.isArray(L) && L.length === 2 && L.every(f);
    if (dos(r?.eqs, e => Array.isArray(e) && e.length === 5 && e.every(id => this.vale(id)))) R.eqs = r.eqs.map(e => [...e]);
    if (dos(r?.nom, n => typeof n === 'string')) R.nom = r.nom.map(n => this.limpia(n, 24, 'Equipo')); if (dos(r?.sig, n => typeof n === 'string')) R.sig = r.sig.map(n => this.limpia(n, 4, 'EQ'));
    if (r?.pista === null || /^\d{4}_\d$/.test(r?.pista)) R.pista = r.pista; if (['tiempo', 'goles', 'sala', 'rey'].includes(r?.tipo)) R.tipo = r.tipo; if (r?.tope >= 1 && r.tope <= 99) R.tope = Math.round(r.tope); if ([0, 1, 2].includes(r?.balon)) R.balon = r.balon; if (r?.dibujo === '' || BALONES.some(b => b[0] === r?.dibujo)) R.dibujo = r.dibujo; if (dos(r?.equ, k => k === 0 || k === 1)) R.equ = [...r.equ]; return R;
  },
  ini() { const [a, b] = [EQUIPOS[0], EQUIPOS[5]]; return { eqs: [[...a[2]], [...b[2]]], nom: [a[0], b[0]], sig: [a[1], b[1]], pista: '1010_3', tipo: 'tiempo', tope: 3, balon: 0, dibujo: '', equ: [0, 0] }; },
  ver() { let h = 0; for (const [id] of PLANTEL) if (this.vale(id)) for (const c of id + FICHAS[id][10]) h = h * 31 + c.charCodeAt() | 0; return RED_V + ':' + h; }, // las dos copias del juego tienen que ser iguales, también en las medias
  lee(s) { try { const d = typeof s === 'string' && s.length < 9000 && JSON.parse(s); return d && typeof d === 'object' ? d : null; } catch { return null; } },
  pon(c, s, lim = 6e4) { try { if (c?.open && !(c.dataChannel?.bufferedAmount > lim)) c.send(typeof s === 'string' || s instanceof ArrayBuffer ? s : JSON.stringify(s)); } catch { } }, // si la red se atasca, mejor saltárselo que encolarlo

  // --- entrar y salir ---
  abre(id, ok) { // conecta con el servidor que presenta a los jugadores
    const p = this.peer = new Peer(id, { secure: true, debug: 0 }), mal = 'No se puede conectar con el servidor de salas. Comprueba tu conexión a internet y vuelve a intentarlo.'; let up = false;
    this.lim = setTimeout(() => this.falla(mal), 15000); p.on('open', () => { if (!up && this.peer === p) { up = true; clearTimeout(this.lim); ok(p); } });
    p.on('disconnected', () => setTimeout(() => { if (this.peer === p && !p.destroyed && p.disconnected) p.reconnect(); }, 2000)); // la sala sigue: solo haría falta para que entre alguien más
    p.on('error', e => { if (this.peer !== p) return; if (e.type === 'unavailable-id') { clearTimeout(this.lim); p.destroy(); return this.nueva(); } if (e.type === 'peer-unavailable') return this.falla('No hay ninguna sala con ese código. Pide que te lo repitan o que no la hayan cerrado.'); if (!up || !this.rol) this.falla(mal); });
    clearInterval(this.pulso); this.pulso = setInterval(() => this.late(), 500);
  },
  crea(nombre) { this.sal(); this.nombre = this.limpia(nombre); this.R = this.ini(); this.nueva(); },
  nueva() {
    const cod = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => RED_ABC[b % 32]).join('');
    this.abre('sst1-' + cod, p => { this.codigo = cod; this.rol = 'anfitrion'; this.id = 0; this.sig = 1; this.P = [{ id: 0, n: this.nombre, eq: 0, ms: 0 }]; p.on('connection', c => this.llega(c)); this.sala(); });
  },
  entra(codigo, nombre) {
    this.sal(); this.nombre = this.limpia(nombre); const cod = String(codigo ?? '').trim().toUpperCase(); if (!/^[A-HJ-NP-Z2-9]{5}$/.test(cod)) return this.falla('Ese código no es válido: son cinco letras o números.');
    this.abre(undefined, p => {
      const c = this.c = p.connect('sst1-' + cod, { reliable: false, serialization: 'raw' }); this.codigo = cod; this.oido = performance.now(); this.quiero = null;
      this.lim = setTimeout(() => this.falla('La sala existe, pero no se ha podido llegar a ella. Suele pasar con redes de empresa o datos móviles: probad con otra red.'), 15000);
      c.on('open', () => this.late()); c.on('data', d => this.peer === p && this.delAnfitrion(d)); c.on('close', () => this.peer === p && this.falla('El anfitrión ha cerrado la sala.'));
    });
  },
  sal() {
    if (this.rol === 'anfitrion') for (const g of this.con) this.pon(g.c, { t: 'fin' }); else if (this.c) this.pon(this.c, { t: 'adios' });
    const p = this.peer; clearInterval(this.pulso); clearTimeout(this.lim); if (p) setTimeout(() => p.destroy(), 300); this.quita();
    Object.assign(this, { peer: null, c: null, rol: null, codigo: '', id: 0, P: [], con: new Set(), g: 0, q: 0, ms: 0, partido: false });
  },
  falla(m) { this.sal(); this.alFallo?.(m); },
  quita() { if (!this.G) return; this.G = null; Campo.alFoto = Campo.alMando = null; Campo.alFallo = this.otro; Campo.para(); },

  // --- los dos ---
  yo() { return this.P.find(p => p.id === this.id); },
  equipo(eq) { eq = eq ? 1 : 0; const p = this.yo(); if (!p) return; if (this.rol === 'anfitrion') { p.eq = eq; this.sala(); } else { this.quiero = eq; this.late(); } },
  late() { // dos veces por segundo, y en cuanto cambia algo
    const now = performance.now(), lim = this.G?.va ? 12000 : 30000; // en la sala hay más margen: desde el móvil se sale un momento a pasar el enlace
    if (this.rol === 'anfitrion') { for (const g of [...this.con]) if (now - g.t > lim) this.fuera(g); else if (g.ok) this.pon(g.c, this.estado(g)); return this.listos(); }
    if (!this.c) return; if (!this.rol) return this.pon(this.c, { t: 'hola', v: this.ver(), n: this.nombre });
    if (now - this.oido > lim) return this.falla('Se ha perdido la conexión con la sala.'); this.pon(this.c, { t: 'p', x: now, ms: Math.round(this.ms), eq: this.quiero, ya: this.G?.listo ? this.G.g : 0 });
  },
  async lanza(g, o, ids) { // carga el partido; quien vuelve a la sala mientras tanto cambia this.G y lo de aquí se descarta
    const G = this.G = { g, o, ids, listo: false, va: false, t: performance.now(), n: 0, F: [] }, soy = () => this.G === G; this.alEmpezar?.(o);
    this.otro = Campo.alFallo; Campo.alFallo = m => this.falla(m); // si el núcleo se cae, se cierra la sala: sin él no hay partido para nadie
    if (o.red === 'anfitrion') Campo.alFoto = f => { if (f.fin) G.fin = true; const b = Foto.a(f, g, Campo.orig); for (const c of this.con) if (c.ya === g) this.pon(c.c, b, 9 * b.byteLength); }; // un tercio de segundo de fotos
    else Campo.alMando = m => { G.F.push([...['lx', 'ly', 'rx', 'ry', 'LT', 'RT'].map(k => Math.round((m[k] || 0) * 1000) / 1000), RED_BOT.reduce((s, b, i) => s | !!m[b] << i, 0)]); if (G.F.length > 8) G.F.shift(); this.pon(this.c, { t: 'm', g, n: G.n++, f: G.F }, 6000); };
    Foto.nuevo(); try { await Campo.juega(o); } catch (e) { console.error(e); if (soy()) this.falla('No se ha podido cargar el partido.'); return; }
    if (!soy()) return; G.listo = true; if (o.red === 'invitado') { this.late(); return this.vaya(); }
    for (const [k, id] of G.ids.entries()) if (!this.P.some(p => p.id === id)) Campo.fuera(k); this.listos(); // los que se fueron mientras cargaba
  },
  vaya() { const G = this.G; if (G?.va && G.listo && !G.visto) { G.visto = true; this.alJugar?.(); } },

  // --- anfitrión ---
  llega(c) { const g = { c, ok: false, id: -1, t: performance.now(), n: -1, ya: 0 }; this.con.add(g); c.on('data', d => this.con.has(g) && this.delInvitado(g, this.lee(d))); c.on('close', () => this.fuera(g)); c.on('error', () => this.fuera(g)); },
  estado(g) { const G = this.G, k = G ? G.ids.indexOf(g.id) : -1; return { t: 's', q: this.q, me: g.id, P: this.P, R: this.R, g: G ? G.g : 0, va: !!G?.va, k, o: k > 0 ? G.o : null }; },
  sala() { if (this.rol !== 'anfitrion') return; this.q++; this.partido = !!this.G; for (const g of this.con) if (g.ok) this.pon(g.c, this.estado(g)); this.alCambiar?.(); },
  delInvitado(g, d) {
    if (!d) return; g.t = performance.now(); const p = g.ok && this.P.find(p => p.id === g.id);
    if (d.t === 'hola' && !g.ok) {
      const no = d.v !== this.ver() ? 'v' : this.P.length >= 4 ? 'llena' : ''; if (no) { this.pon(g.c, { t: 'no', c: no }); setTimeout(() => this.fuera(g), 800); return; }
      g.ok = true; g.id = this.sig++; const en = e => this.P.filter(p => p.eq === e).length; this.P.push({ id: g.id, n: this.limpia(d.n), eq: en(1) < en(0) ? 1 : 0, ms: 0 }); return this.sala();
    }
    if (!p) return; if (d.t === 'm') return this.mandos(g, d); if (d.t === 'adios') return this.fuera(g); if (d.t !== 'p') return;
    this.pon(g.c, { t: 'p', x: d.x }); if (this.G && d.ya === this.G.g && g.ya !== d.ya) { g.ya = d.ya; this.listos(); }
    const ms = Math.max(0, Math.min(999, d.ms | 0)), eq = d.eq === 0 || d.eq === 1 ? d.eq : p.eq; if (eq !== p.eq || !this.G && Math.abs(ms - p.ms) > 15) { p.eq = eq; p.ms = ms; this.sala(); }
  },
  mandos(g, d) { // llegan los ocho últimos: solo valen los nuevos, en orden (al empezar, solo el último)
    const G = this.G, k = G ? G.ids.indexOf(g.id) : -1; if (k < 1 || !G.va || d.g !== G.g || !Number.isInteger(d.n) || !Array.isArray(d.f)) return; if (g.de !== G.g) { g.de = G.g; g.n = -1; }
    const f = d.f.slice(g.n < 0 ? -1 : -8), v = (x, a) => Number.isFinite(x) ? Math.max(a, Math.min(1, x)) : 0;
    f.forEach((a, i) => { const n = d.n - f.length + 1 + i; if (n <= g.n || !Array.isArray(a)) return; g.n = n; const m = { lx: v(a[0], -1), ly: v(a[1], -1), rx: v(a[2], -1), ry: v(a[3], -1), LT: v(a[4], 0), RT: v(a[5], 0) }; RED_BOT.forEach((b, j) => { m[b] = !!(a[6] >> j & 1); }); Campo.mando(k, m); });
  },
  fuera(g) { // se ha ido o no se sabe de él: en el partido sigue la máquina
    if (!this.con.delete(g)) return; try { g.c.close(); } catch { } if (!g.ok) return; this.P = this.P.filter(p => p.id !== g.id); const k = this.G ? this.G.ids.indexOf(g.id) : -1; if (k > 0 && this.G.listo) Campo.fuera(k); this.sala(); this.listos();
  },
  cambia(r) { if (this.rol === 'invitado' || !this.R) return; const R = this.reglas(r, this.R); if (JSON.stringify(R) === JSON.stringify(this.R)) return; this.R = R; this.sala(); }, // sin cambios no avisa: el menú llama aquí desde alCambiar,
  empieza() { // también la revancha, con el partido anterior ya terminado
    if (this.rol !== 'anfitrion' || this.G && !this.G.fin) return; this.quita(); const R = this.R, v = this.P[0].eq, da = L => v ? [L[1], L[0]] : [...L]; // la persona 0 es el anfitrión y siempre va con el equipo 0
    const o = { eqs: da(R.eqs), nom: da(R.nom), sig: da(R.sig), pista: R.pista, tipo: R.tipo, tope: R.tope, balon: R.balon, dibujo: R.dibujo, equ: da(R.equ), gente: this.P.map(p => ({ n: p.n, eq: p.eq ^ v })) }, ids = this.P.map(p => p.id);
    this.g = this.g % 255 + 1; this.lanza(this.g, { ...o, yo: [0], red: 'anfitrion' }, ids); this.sala();
  },
  listos() { // arranca cuando están todos, o a los 15 s sin esperar a nadie más
    const G = this.G; if (!G?.listo || G.va) return; if (performance.now() - G.t < 15000 && [...this.con].some(c => G.ids.includes(c.id) && c.ya !== G.g)) return;
    G.va = true; Campo.arranca(); this.sala(); this.vaya();
  },
  ala() { if (this.rol !== 'anfitrion' || !this.G) return; this.quita(); this.sala(); this.alVolver?.(); },

  // --- invitado ---
  delAnfitrion(s) {
    this.oido = performance.now(); const G = this.G;
    if (s instanceof ArrayBuffer) { const f = G?.listo ? Foto.de(s) : null; if (f && f.g === G.g && f.mas === Campo.orig) { if (!G.va) { G.va = true; this.vaya(); } Campo.foto(f); } return; }
    const d = this.lee(s); if (!d) return; if (d.t === 'p') { const t = this.oido - d.x; if (t >= 0) this.ms = this.ms ? this.ms * .7 + t * .3 : t; return; }
    if (d.t === 'fin') return this.falla('El anfitrión ha cerrado la sala.'); if (d.t === 'no') return this.falla(d.c === 'llena' ? 'La sala ya está llena: caben cuatro.' : 'Vuestras copias del juego no son iguales. Recargad la página, y que quien ha creado la sala use la última versión.');
    if (d.t !== 's' || !(d.q > this.q) || !Array.isArray(d.P)) return; clearTimeout(this.lim); this.q = d.q; this.rol = 'invitado'; this.id = d.me; this.partido = !!d.g;
    this.P = d.P.slice(0, 4).map(p => ({ id: p?.id | 0, n: this.limpia(p?.n), eq: p?.eq ? 1 : 0, ms: p?.ms | 0 })); this.R = this.reglas(d.R, this.ini()); this.alCambiar?.(); if (!this.rol) return;
    if (!d.o) { if (G) { this.quita(); this.alVolver?.(); } return; }
    if (G?.g !== d.g) { this.quita(); const k = d.k | 0, L = Array.isArray(d.o.gente) ? d.o.gente.slice(0, 4) : [], o = this.reglas(d.o, this.R); if (!L[k]) return; this.lanza(d.g, { ...o, gente: L.map(p => ({ n: this.limpia(p?.n), eq: p?.eq ? 1 : 0 })), yo: [k], red: 'invitado' }); }
    if (d.va && this.G) { this.G.va = true; this.vaya(); }
  },
};
addEventListener('pagehide', () => { if (Red.peer) Red.sal(); });
