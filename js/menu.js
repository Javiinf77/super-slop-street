'use strict';
// ===== MENÚ del partido con el código original: inicio, equipos, salas, marcador, pausa y final. Es también el de la página pública =====
// Dibuja y juega Campo (js/campo.js); las salas son de Red (js/red.js). Las pantallas son las del estilo común de los Slop (comun/slop.css, las del Tenis Spin). Del disco: caras, escudos y fotos de las pistas (assets/menu, assets/escudos)
{
  const $ = s => document.querySelector(s), CLAVE = 'superslopstreet-partido', esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const CALLES = { '1010_3': 'Bajo el puente', '1046_1': 'París', '1047_1': 'Venecia', '1051_1': 'Ámsterdam', '1048_4': 'Barcelona', '1121_3': 'Berlín', '1054_1': 'Río', '1000_3': 'Tokio', '1005_1': 'Dubái', '1034_1': 'El Hangar', '1129_1': 'EA Sports' }, ZOOM = [[.85, 'Lejos'], [1, 'Normal'], [1.2, 'Cerca'], [1.35, 'Muy cerca']], TIPOS = { tiempo: ['Por tiempo', [2, 4, 6, 10], n => n + ' min'], goles: ['Por goles', [1, 3, 5, 10], n => n === 1 ? '1 gol' : n + ' goles'], sala: ['Fútbol sala', [2, 4, 6, 10], n => n + ' min', 'Sin paredes: si el balón sale, saque de banda, de puerta o córner. Solo en pistas abiertas.'], rey: ['Rey de la pista', [4], () => 'Sin reloj', 'Cuatro contra cuatro, sin porteros. Quien marca se va: gana el primero que se queda sin jugadores.'] }, ABIERTAS = ['1034_1', '1048_4', '1121_3', '1054_1', '1000_3'] /* sin pared en el disco */, PELOTA = [[0, 'Normal', 'Para un fútbol normal, sin sorpresas.'], [1, 'Blando', 'Un poco desinflado: no bota ni rueda tanto.'], [2, 'Ligero', 'Vuela y bota más de lo normal.']], ROL = ['Cierre', 'Banda', 'Banda', 'Punta', 'Portero'];
  const COL = Campo.COL || ['#ffe23d', '#ff4fa8'], NOMBRE = Object.fromEntries(PLANTEL), CLUB = typeof NBA === 'undefined' ? {} : { ...NBA }; if (typeof FUTBOL !== 'undefined') for (const [n, , J] of Object.values(FUTBOL)) for (const id in J) CLUB[id] = n; // de qué club es cada futbolista
  const CLUB_DISCO = new Set(Object.values(FUTBOL).flatMap(e => Object.keys(e[2]))), PC = location.protocol === 'file:'; let hay = typeof Nucleo !== 'undefined', nucleo = null, va = 0; // PC: abierto con doble clic, no desde la web · va: cuánto se ha cargado, de 0 a 1

  // ---------- lo elegido: un ajuste para jugar aquí y otro para las salas ----------
  const kit = (id, q) => { const o = id.startsWith('nba_') ? id.slice(0, -1) + 'lv'[q] : id; return NOMBRE[o] ? o : id; }; // la NBA, de blanco si es local y de oscuro si es visitante
  const ini = (k, q) => ({ k, n: EQUIPOS[k][0], p: EQUIPOS[k][2].map(id => kit(id, q)) }), nuevo = () => ({ eq: [ini(0, 0), ini(5, 1)], pista: '1010_3', tipo: 'tiempo', tiempo: 4, goles: 3, balon: 0, dibujo: '' }), CFG = { casa: nuevo(), sala: nuevo(), dos: 1, zoom: 1, son: 1, nombre: '', mios: [] };
  // los equipos creados: nombre, siglas, cinco jugadores y escudo (forma y dos colores). Van al final de EQUIPOS
  const FIJOS = EQUIPOS.length, FORMA = ['M10 8H90V56Q90 82 50 95 10 82 10 56Z', 'M50 6A44 44 0 1 1 49.9 6Z', 'M50 5 91 27V73L50 95 9 73V27Z', 'M50 4 96 50 50 96 4 50Z'], TINTA = ['#dd3d18', '#f8760b', '#ffe23d', '#4f8a18', '#26a0ab', '#2a4fb5', '#7a3fa8', '#ff4fa8', '#1c1f1f', '#f2f2f2'];
  const escudo = t => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${FORMA[t.f]}" fill="${TINTA[t.a]}" stroke="${TINTA[t.b]}" stroke-width="7"/><text x="50" y="${t.g.length > 3 ? 58 : 61}" font-family="Arial Black, Arial" font-weight="900" font-size="${[44, 44, 38, 28, 22][t.g.length]}" text-anchor="middle" fill="${TINTA[t.b]}">${t.g}</text></svg>`);
  const sigla = t => String(t ?? '').toUpperCase().replace(/[^A-ZÑ0-9]/g, '').slice(0, 4), sano = t => t && Array.isArray(t.p) && t.p.length === 5 && new Set(t.p).size === 5 && t.p.every(id => NOMBRE[id] && FICHAS[id]) ? { n: String(t.n ?? '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20) || 'Mi equipo', g: sigla(t.g) || 'MIO', p: [...t.p], f: FORMA[t.f] ? +t.f : 0, a: TINTA[t.a] ? +t.a : 0, b: TINTA[t.b] ? +t.b : 2 } : null;
  const pon = () => { EQUIPOS.length = FIJOS; for (const t of CFG.mios) EQUIPOS.push([t.n, t.g, [...t.p], 'mio', escudo(t)]); };
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE)) || {}; CFG.mios = (Array.isArray(d.mios) ? d.mios : []).map(sano).filter(Boolean).slice(0, 24); pon();
    const vale = (c, sala) => c && c.eq?.length === 2 && c.eq.every(e => (e.k = EQUIPOS.findIndex(x => x[0] === e.n)) >= 0 && e.p?.length === 5 && new Set(e.p).size === 5 && e.p.every(id => NOMBRE[id] && !(sala && !Red.vale(id)))) && CALLES[c.pista] && TIPOS[c.tipo] && (c.tipo !== 'sala' || ABIERTAS.includes(c.pista)) && TIPOS.tiempo[1].includes(c.tiempo) && TIPOS.goles[1].includes(c.goles);
    for (const m of ['casa', 'sala']) if (vale(d[m], m === 'sala')) { CFG[m] = d[m]; if (!PELOTA[d[m].balon]) d[m].balon = 0; if (!BALONES.some(b => b[0] === d[m].dibujo)) d[m].dibujo = ''; } CFG.dos = d.dos === 0 ? 0 : 1; CFG.son = d.son === 0 ? 0 : 1; if (ZOOM.some(z => z[0] === d.zoom)) CFG.zoom = d.zoom; CFG.nombre = String(d.nombre || '').slice(0, 14);
  } catch {}
  Campo.cerca = CFG.zoom; Son.pon(CFG.son);
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(CFG)); } catch {} };
  const reglas = c => ({ eqs: c.eq.map(e => [...e.p]), nom: c.eq.map(e => EQUIPOS[e.k][0]), sig: c.eq.map(e => EQUIPOS[e.k][1]), pista: c.pista, tipo: c.tipo, tope: c.tipo === 'rey' ? 4 : c.tipo === 'goles' ? c.goles : c.tiempo, balon: c.balon, dibujo: c.dibujo, equ: c.eq.map(e => e.u === 1 ? 1 : 0) });
  const ropa = (p, u) => { const c = p.slice(0, 4).map(id => id.split('_').pop()).find(c => Object.hasOwn(EQUIPACIONES, c)); return c && EQUIPACIONES[c][u]; }; // la camiseta que se enseña: la del primer futbolista que tenga

  // ---------- estado ----------
  let pan = null, sub = null, S = null, modo = 'casa', dos = false, msg = '', codigo = '', hueco = null, de = {}, carga = '', vez = 0, filtro = '', T = null; // pan: pantalla (null = jugando) · sub: lo que se ve en el panel de la configuración · S: selección de equipos · hueco: [equipo, puesto] que se cambia (equipo 't': el que se está creando, T) · filtro: puesto que se enseña al elegir jugador · de: a dónde vuelven «Opciones» y «Controles» · vez: para olvidar lo que se cancela
  let o = null, M = null, acabado = false, visto = '', tGol = 0; // el partido: opciones, último marcador, si ya terminó
  const C = () => CFG[modo], manda = () => modo === 'casa' || Red.rol === 'anfitrion';

  // ---------- controles: solo los de lo que tienes en las manos (los textos, de js/juego.js) ----------
  const CONTROLES = [ // acción, teclado, mando. Una sola palabra: título
    ['Atacando'], ['Moverte: control de ritmo', 'WASD', 'Joystick izquierdo'], ['Correr', 'Mayús izq.', 'RT'], ['Regates', 'Flechas', 'Joystick derecho'], ['Pase (mantén: más fuerte)', 'C', 'A'], ['Pase manual o al hueco', 'R', 'Y'], ['Globo', 'F', 'X'], ['Tiro (mantén: más fuerte)', 'V', 'B'], ['Amago de tiro', 'Con V, pulsa C o Q', 'Con B, pulsa A o LT'], ['Control parado', 'Q o <', 'LT'], ['Malabares', 'Espacio', 'RB'], ['Con talento: rabona, cuchara…', 'E', 'LB'], ['Pisar el balón', 'Intro', 'R3'], ['Dejar pasar un pase', 'Mayús sin moverte', 'RT sin moverte'], ['Pared', 'C dos veces', 'A dos veces'],
    ['Defendiendo'], ['Presionar (mantén)', 'C', 'A'], ['Entrada', 'V o F', 'B o X'], ['Cerrar las piernas', 'Q o <', 'LT'], ['Cambiar de jugador', 'E', 'LB'], ['Sacar al portero (mantén)', 'R', 'Y'], ['Pausa', 'Esc', 'Start'],
  ], PS = { A: '✕', B: '○', X: '□', Y: '△', RT: 'R2', LT: 'L2', RB: 'R1', LB: 'L1', Start: 'Options' };
  const tabla = () => {
    const t = Mandos.tipo(), f = m => t === 'ps' ? m.replace(/\b(RT|LT|RB|LB|Start|[ABXY])\b/g, b => PS[b]) : m, G = []; for (const [a, k, m] of CONTROLES) if (!k) G.push([a, []]); else G.at(-1)[1].push(`<tr><th scope="row">${a}</th><td>${esc(t ? f(m) : k)}</td></tr>`);
    return `<p>${{ ps: 'Mando de PlayStation', xbox: 'Mando' }[t] || 'Teclado'}</p><div class="tablas">${G.map(([a, L]) => `<table><caption>${a}</caption><tbody>${L.join('')}</tbody></table>`).join('')}</div>`;
  };
  const conQue = () => { const n = Mandos.pads().length; return n > 1 ? 'Un mando para cada persona.' : n ? 'La primera persona juega con el mando y la segunda, con el teclado.' : 'Conecta un mando: la primera persona jugará con él y la segunda, con el teclado.'; };

  // ---------- piezas ----------
  const bot = (a, t, c = '', x = '') => `<button class="s-b${c && ' ' + c}${/\bsi\b/.test(c) ? ' s-pri' : ''}" data-a="${a}"${x}>${t}</button>`, cara = id => NOMBRE[id] ? `<img alt="" loading="lazy" class="${id.split('_')[0]}" src="${Carga.en(id)}/caras/${esc(id)}.webp">` : '<img alt="">', estilo = id => { const e = Estilos.de(id); return e ? `<img class="est" alt="${e.nombre}" title="${e.nombre}" src="${e.img}">` : ''; };
  const cab = (t, x = '', a = 'atras', at = 'Volver') => `<div class="s-cab"><h1 class="s-t">${t}</h1><div class="s-nav">${x}${a ? bot(a, at) : ''}</div></div>`, hoja = (c, t, d) => `<div class="s-hoja ${c}">${t}${d}</div>`, lado = (t, L) => `<div class="s-lado">${t}<div class="s-lista">${L}</div></div>`;
  const seg = (t, L, v, si = true) => `<div class="s-seg" role="group" aria-label="${t}">${L.map(([a, n]) => `<button data-a="${a}" aria-pressed="${a === v}"${si ? '' : ' disabled'}>${n}</button>`).join('')}</div>`;
  const fila = (t, k, L, v, si = manda()) => `<div class="op"><span>${t}</span>${seg(t, L.map(([x, n]) => [`pon:${k}:${x}`, n]), `pon:${k}:${v}`, si)}</div>`;
  const pistas = R => Object.entries(CALLES).filter(([id]) => R.tipo !== 'sala' || ABIERTAS.includes(id));
  const progreso = () => nucleo && va < 1 ? `Preparando el partido: ${Math.round(va * 100)} %` : '', avisoMsg = () => msg ? `<p class="mal" role="alert">${esc(msg)}</p>` : '';
  const carta = (id, rol, a) => `<${a ? `button data-a="${a}"` : 'div'} class="cara">${cara(id)}${estilo(id)}<b class="">${esc(NOMBRE[id] || '')}</b><small>${rol}</small></${a ? 'button' : 'div'}>`, cinco = (p, t) => `<div class="cinco">${[4, 0, 1, 2, 3].map(i => carta(p[i], ROL[i], t !== false && `hueco:${t}:${i}`)).join('')}</div>`; // el portero, primero

  // ---------- equipos ----------
  const LIGAS = [['futbol', 'Fútbol', ['mci', 'che', 'liv', 'bay', 'mil', 'int', 'juv', 'bar', 'rma', 'esp', 'bra', 'ley']], ['db', 'Dragon Ball', ['dbh', 'dbv']], ['nar', 'Naruto', ['nar']], ['nba', 'NBA', ['nba']], ['wwe', 'WWE', ['wwe']], ['ie', 'Inazuma', ['ie']], ['wow', 'WoW', ['wow']], ['mio', 'Tus equipos', ['mio']]].map(([id, n, K]) => [id, n, [], K]), arma = () => { for (const L of LIGAS) L[2] = L[3].flatMap(x => EQUIPOS.flatMap((e, k) => e[3] === x ? [k] : [])); }, ligaDe = k => LIGAS.findIndex(L => L[2].includes(k)); arma(); // las mismas pestañas que en el Tenis Spin
  const GRUPO = { ...Object.fromEntries(['mci', 'che', 'liv', 'bay', 'mil', 'int', 'juv', 'bar', 'rma'].map(k => [k, 'Clubes'])), esp: 'Selecciones y leyendas', bra: 'Selecciones y leyendas', ley: 'Selecciones y leyendas', dbh: 'Héroes', dbv: 'Villanos' }, muy = n => n.length > 20 || n.split(/[ -]/).some(x => x.length > 9) ? 'muy' : '';
  const cabe = k => modo !== 'sala' || EQUIPOS[k][2].every(id => Red.vale(id)), fuera = L => !L[2].some(cabe); // en una sala solo cabe lo que conoce el invitado
  // nota, ATA, DEF, HAB, VEL: salen de los cinco que juegan, con sus medias (js/medias.js)
  const SITIO = ['DEF', 'DEL', 'DEL', 'DEL', 'POR'], puesto = id => { const x = FICHAS[id][19]; return !x ? 'POR' : x < 12 ? 'DEF' : 'DEL'; }; // por su posición preferida
  const cuenta = p => { const F = p.map(id => FICHAS[id]), m = (L, f) => L.reduce((s, x) => s + f(x), 0) / L.length, c = F.slice(0, 4); return [m(F, f => f[10]), m(F.slice(1, 4), f => (f[3] + f[4]) / 2), (F[0][2] + F[4][6]) / 2, m(c, f => (f[1] + f[5]) / 2), m(c, f => f[0])]; }; // qué cuenta en cada una: tabla attribute_fs_team_mapping del juego
  const nota = ({ p }) => cuenta(p).map(x => Math.max(1, Math.min(99, Math.round(x)))), barras = L => `<dl>${L.map(([t, n]) => `<dt>${t}</dt><dd><i style="width:${n}%"></i></dd><dd>${n}</dd>`).join('')}</dl>`, NOTAS = ['Nota', 'Ataque', 'Defensa', 'Habilidad', 'Velocidad'];
  const emblema = (k, id) => EQUIPOS[k]?.[4] ? `<img class="esc" alt="" src="${EQUIPOS[k][4]}">` : FUTBOL[EQUIPOS[k]?.[3]] ? `<img class="esc" alt="" src="assets/escudos/${EQUIPOS[k][3]}.webp">` : cara(id ?? EQUIPOS[k]?.[2][3]); // sin escudo: la cara de su punta
  const elegido = q => { const e = C().eq[q], k = S.k[q]; return e.k === k ? e : ini(k, q); };
  const fichaEq = () => { const e = elegido(S.q); return `<div data-p="ficha"><h2 class="s-t">${esc(EQUIPOS[S.k[S.q]][0])}</h2><p>${[4, 0, 1, 2, 3].map(i => esc(NOMBRE[e.p[i]])).join(' · ')}</p>${barras(nota(e).map((n, i) => [NOTAS[i], n]))}</div>`; };
  const pelo = id => id ? `<img alt="" src="assets/balones/${id}.webp">` : '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#fff"/><path d="M16 9l6.700 4.900-2.600 7.900h-8.200l-2.600-7.900zM16 1l4 2-4 3-4-3zM1.500 14l3-3 1.500 5-3 3zM30.500 14l-3-3-1.500 5 3 3zM7 28l1-5 5 2-1 5zM25 28l-1-5-5 2 1 5z" fill="#e8451f"/></svg>';
  // montar el partido, solo o en una sala. gente(q): quién juega en cada equipo
  const config = (R, arriba, gente) => {
    const si = manda(), T = TIPOS[R.tipo] || TIPOS.tiempo, k = q => EQUIPOS.findIndex(e => e[0] === R.nom[q]), em = q => emblema(k(q), R.eqs[q][3]);
    const camisa = q => { const u = R.equ?.[q] | 0, r = ropa(R.eqs[q], u); return r ? si ? bot(`ropa:${q}`, `<img alt="" src="${r.foto}">${r.nombre}`, 'ropa', ` aria-label="Equipación: ${r.nombre}. Cambiar"`) : `<span class="ropa"><img alt="" src="${r.foto}">${r.nombre}</span>` : ''; };
    const bandos = `<div class="bandos">${[0, 1].map(q => `<section style="--c:${COL[q]}">${em(q)}<div><h2 class="s-t">${esc(R.nom[q])}</h2><p>${gente(q)}</p></div></section>`).join('')}</div>`;
    const dentro = sub === 'alineacion' ? `<div class="alins">${[0, 1].map(q => `<section style="--c:${COL[q]}"><div class="s-cab"><h2 class="s-t">${esc(R.nom[q])}</h2><div class="s-nav">${camisa(q)}</div></div>${cinco(R.eqs[q], si ? q : false)}</section>`).join('')}</div>`
      : sub === 'balon' ? `<div class="monta"><div class="ops">${fila('Bote', 'balon', PELOTA, R.balon)}<p class="nota">${PELOTA[R.balon][2]}</p></div><div class="balones">${[['', 'Super Slop'], ...BALONES].map(([id, n]) => `<button data-a="pon:dibujo:${id}" aria-pressed="${id === R.dibujo}" aria-label="${n}" title="${n}"${si ? '' : ' disabled'}>${pelo(id)}</button>`).join('')}</div></div>`
      : `<div class="monta"><div class="ops">${modo === 'sala' ? bandos : ''}${modo === 'casa' && dos ? fila('Segunda persona', 'dos', [[1, 'De rival'], [0, 'En tu equipo']], CFG.dos) + `<p class="nota">${conQue()}</p>` : ''}${fila('Partido', 'tipo', Object.entries(TIPOS).map(([k, t]) => [k, t[0]]), R.tipo)}${R.tipo === 'rey' ? '' : fila(R.tipo === 'goles' ? 'Hasta' : 'Duración', R.tipo === 'goles' ? 'goles' : 'tiempo', T[1].map(n => [n, T[2](n)]), R.tope)}${T[3] ? `<p class="nota">${T[3]}</p>` : ''}</div><div class="pistas">${pistas(R).map(([id, n]) => `<button class="pista" data-a="pon:pista:${id}" aria-pressed="${id === R.pista}"${si ? '' : ' disabled'}><img alt="" src="assets/menu/pista_${id}.webp"><b>${n}</b></button>`).join('')}</div></div>`;
    return hoja('config', arriba, `<div class="cuerpo">${seg('Qué se cambia', [['abre:', 'Partido'], ['abre:alineacion', 'Jugadores'], ['abre:balon', 'Balón']], `abre:${sub || ''}`)}${dentro}</div>`);
  };
  const jugador = id => { const F = FICHAS[id]; return `<div data-p="ficha">${cara(id)}<h2 class="s-t">${esc(NOMBRE[id])}</h2><p>${[CLUB[id]?.replace(/, (local|visitante)$/, ''), F[27] && `${(F[27] / 100).toFixed(2).replace('.', ',')} m · ${F[28]} kg`, Estilos.de(id).nombre].filter(Boolean).join(' · ')}</p>${barras([[`Nota (${puesto(id)})`, F[10]], ...['Velocidad', 'Físico', 'Defensa', 'Tiro', 'Pase', 'Regate', 'Portero'].map((n, i) => [n, F[i]])])}</div>`; };

  // ---------- pantallas ----------
  const H = {
    inicio: () => Slop.inicio('Street', '', { aviso: avisoMsg(), partido: hay }),
    jugar: () => Slop.jugar(),
    online: () => hoja('', cab('Jugar online'), `<form class="red"><label>Tu nombre<input id="nombre" maxlength="14" autocomplete="nickname" spellcheck="false"></label><div class="dos"><section><h2 class="s-t">Crear una sala</h2><p>Hasta cuatro personas. Te damos un código para tus amigos.</p>${bot('creaSala', 'Crear sala', 'si', hay ? '' : ' disabled')}</section><section><h2 class="s-t">Entrar en una sala</h2><label>Código<input id="codigo" maxlength="80" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>${bot('entra', 'Entrar')}</section></div>${avisoMsg()}</form>`),
    opciones: () => hoja('', cab('Opciones', de.opciones === 'inicio' ? Slop.ajustes(hay ? [['mios', 'Tus equipos']] : []) : ''), `<div class="ops">${fila('Cámara', 'zoom', ZOOM, CFG.zoom, true)}${fila('Sonido', 'son', [[1, 'Sí'], [0, 'No']], CFG.son, true)}</div>`), // de cada persona: también en la sala de otro
    partido: () => { const q = S.q, L = LIGAS[S.l[q]], K = L[2].filter(cabe); let g = ''; return hoja('', cab(dos && q && !CFG.dos ? 'Elige rival' : ['Elige tu equipo', 'Elige rival'][q], bot('azar', 'Al azar')), `<div class="elige"><div class="quienes">${seg('Saga', LIGAS.flatMap((x, i) => fuera(x) ? [] : [[`liga:${q}:${i}`, x[1]]]), `liga:${q}:${S.l[q]}`)}<div class="caras">${K.map(k => { const h = GRUPO[EQUIPOS[k][3]]; return `${h && h !== g ? `<h3>${g = h}</h3>` : ''}<button class="cara" data-a="equipo:${q}:${k}" aria-pressed="${k === C().eq[q].k}">${emblema(k)}<b class="${muy(EQUIPOS[k][0])}">${esc(EQUIPOS[k][0])}</b></button>`; }).join('')}</div></div><div class="ficha"><div class="fig"></div>${fichaEq()}</div></div>`); },
    config: () => { const R = reglas(CFG.casa); return config(R, cab(`${esc(R.nom[0])} <small>contra</small> ${esc(R.nom[1])}`, `<span data-va>${progreso()}</span>${bot('empieza', 'Empezar', 'si')}`), () => ''); },
    sala: () => { const yo = Red.P.find(p => p.id === Red.id), si = manda(); return config(si ? reglas(CFG.sala) : Red.R, cab(`<small>Sala</small> <span class="cod">${esc(Red.codigo)}</span>`, `<span data-va class="abajo">${progreso()}</span>${bot('copia', 'Copiar enlace')}${si ? bot('equipos', 'Cambiar equipos') + bot('empieza', 'Empezar', 'si') : `<span>${Red.partido ? 'Entras en el próximo partido' : 'Empieza el anfitrión'}</span>`}`, 'sal', 'Salir'), q => (Red.P.filter(p => p.eq === q).map(p => `<span class="s-tecla${p === yo ? ' yo' : ''}">${esc(p.n)}</span>`).join(' ') || 'La máquina') + (yo && yo.eq !== q ? ' ' + bot(`mio:${q}`, 'Pasar a este equipo') : '')); },
    elige: () => { const [q, i] = hueco, p = lista(); return hoja('', cab(`${ROL[i]} <small>de</small> ${esc(q === 't' ? T.n : EQUIPOS[C().eq[q].k][0])}`), `<div class="elige"><div class="quienes"><div class="s-nav">${seg('Puesto', ['', 'POR', 'DEF', 'DEL'].map(f => [`filtro:${f}`, { POR: 'Porteros', DEF: 'Defensas', DEL: 'Delanteros' }[f] || 'Todos']), `filtro:${filtro}`)}<input id="busca" type="search" placeholder="Buscar" aria-label="Buscar un jugador" autocomplete="off" spellcheck="false"></div><div class="caras otras rejilla">${PLANTEL.filter(([id]) => id === kit(id, +q || 0) && (modo === 'casa' || Red.vale(id))).sort((a, b) => FICHAS[b[0]][10] - FICHAS[a[0]][10]).map(([id, n]) => { const j = p.indexOf(id), u = puesto(id); return `<button class="cara" data-a="pone:${id}" data-u="${u}" data-t="${esc(llano(n + ' ' + (CLUB[id] || '')))}" aria-pressed="${j >= 0}"${!filtro || u === filtro || j === i ? '' : ' hidden'}><i>${FICHAS[id][10]}</i>${cara(id)}<b class="${muy(n)}">${n}</b></button>`; }).join('')}<p id="nadie" hidden>Nadie se llama así.</p></div></div><div class="ficha">${jugador(p[i])}</div></div>`); },
    mios: () => hoja('', cab('Tus equipos'), `<div class="caras">${CFG.mios.length < 24 ? '<button class="cara nuevo si" data-a="edita:-1"><strong>+</strong><b>Crear equipo</b></button>' : ''}${CFG.mios.map((t, i) => `<button class="cara" data-a="edita:${i}"><i>${nota({ p: t.p })[0]}</i><img class="esc" alt="" src="${escudo(t)}"><b>${esc(t.n)}</b></button>`).join('')}</div>`),
    creador: () => { const color = (k, t) => `<div class="op"><span>${t}</span><div class="tintas" role="group" aria-label="${t}">${TINTA.map((c, i) => `<button data-a="tinta:${k}:${i}" aria-label="Color ${i + 1}" aria-pressed="${T[k] === i}" style="background:${c}"></button>`).join('')}</div></div>`; return hoja('creador', cab(T.i < 0 ? 'Crear equipo' : 'Cambiar equipo', (T.i < 0 ? '' : bot('borraEq', T.b2 ? 'Pulsa otra vez para borrarlo' : 'Borrar')) + bot('guardaEq', 'Guardar', 'si')), `<div class="monta"><div class="marca"><img data-p="escudo" alt="" src="${escudo({ ...T, g: sigla(T.g) || 'MIO' })}"><div class="ops red"><div class="op"><span>Nombre</span><input id="tn" aria-label="Nombre" maxlength="20" autocomplete="off" spellcheck="false" value="${esc(T.n)}"></div><div class="op"><span>Siglas</span><input id="tg" aria-label="Siglas" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(T.g)}"></div>${fila('Escudo', 'forma', ['Clásico', 'Redondo', 'Hexágono', 'Rombo'].map((n, i) => [i, n]), T.f, true)}${color('a', 'Fondo')}${color('b', 'Borde')}</div><div class="ficha">${barras(nota({ p: T.p }).map((n, i) => [NOTAS[i], n]))}</div></div>${cinco(T.p, 't')}</div>`); },
    carga: () => carga === 'red' ? hoja('', cab('Conectando', '', 'atras', 'Cancelar'), '<div class="espera"><p>Buscando la sala</p></div>') : '<div class="s-hoja"></div>', // al cargar un partido, encima va la pantalla de carga común (tapa)
    pausa: () => lado(`<div><h1 class="s-t">${modo === 'sala' ? 'Partido online' : 'Pausa'}</h1>${modo === 'sala' ? '<p class="nota">El partido no se para.</p>' : ''}</div>`, `${bot('atras', 'Seguir', 'si')}${bot('opciones', 'Opciones')}${bot('controles', 'Controles')}${bot('sal', modo === 'sala' ? 'Salir de la sala' : 'Dejar el partido')}`),
    controles: () => hoja('', cab('Controles'), `<div class="cont">${tabla()}</div>`),
    fin: () => { const [a, b] = M.m, mio = o.gente[o.yo[0]].eq, g = +(b > a); return hoja('', cab(a === b ? 'Empate' : o.yo.length > 1 && o.gente[0].eq !== o.gente[1].eq ? 'Gana ' + esc(o.nom[g]) : g === mio ? (o.yo.length > 1 ? 'Habéis ganado' : 'Has ganado') : o.yo.length > 1 ? 'Habéis perdido' : 'Has perdido', manda() ? bot('revancha', 'Revancha', 'si') + (modo === 'sala' ? bot('ala', 'Volver a la sala') : '') : '<span>Esperando a quien ha creado la sala</span>', 'sal', modo === 'sala' ? 'Salir de la sala' : 'Salir'), `<div class="res">${[0, 1].map(q => `<section style="--c:${COL[q]}"><strong>${M.m[q]}</strong><h2 class="s-t">${esc(o.nom[q])}</h2></section>`).join('')}</div>`); },
  };
  const lista = () => hueco[0] === 't' ? T.p : C().eq[hueco[0]].p;
  const datos = b => { $('.ficha').innerHTML = jugador(b.dataset.a.slice(5)); };
  const figuras = () => { if (pan === 'partido') Figuras.pon($('.fig'), 0, elegido(S.q).p[3]); else Figuras.quita(); }; // el destacado del equipo, en 3D
  const pinta = foco => { // si no ha cambiado nada, no se toca; si ha cambiado, el foco se queda donde estaba
    const e = $('#menu'), h = H[pan](), a = document.activeElement?.dataset?.a; if (h === visto && !foco) return; const y = e.scrollTop; visto = h; e.innerHTML = h; e.className = pan; e.hidden = false; e.scrollTop = foco ? 0 : y; $('#marcador').hidden = pan !== 'pausa'; $('#gol').hidden = $('#saque').hidden = true;
    const n = $('#nombre'), c = $('#codigo'); if (n) n.value = CFG.nombre; if (c) c.value = codigo;
    const f = foco && foco !== true && e.querySelector(foco) || !foco && a && e.querySelector(`[data-a="${a}"]`) || (n && !CFG.nombre ? n : c && !codigo ? c : null) || e.querySelector('.si') || e.querySelector('[data-a="copia"]') || e.querySelector('[aria-pressed="true"]') || e.querySelector('button'); f?.focus({ preventScroll: true }); if (pan === 'elige' || pan === 'partido') f?.scrollIntoView({ block: pan === 'elige' ? 'center' : 'nearest' }); figuras(); fondo();
  };
  const parcha = () => { // al mover el foco: solo lo que lleva data-p, para no quitar de debajo la casilla que se está pulsando
    const h = H[pan](); if (h === visto) return; const t = document.createElement('template'); t.innerHTML = visto = h; for (const x of t.content.querySelectorAll('[data-p]')) { const y = $(`#menu [data-p="${x.dataset.p}"]`); if (y && y.outerHTML !== x.outerHTML) y.replaceWith(x); } figuras();
  };
  const tapa = () => { Slop.carga('street', () => { if (pan === 'carga' && !(modo === 'sala' && carga === 'campo')) atras(); else A.sal(); }, modo === 'sala' && carga === 'campo' ? 'Salir de la sala' : 'Cancelar'); if (carga === 'nucleo') Slop.avanza(va * .8); }; // la quita Campo.pinta con los jugadores ya en la pista
  const fondo = () => { if (pan === 'inicio' || pan === 'jugar') { if (Slop.partido) Slop.listo(); Campo.portada(Object.keys(CALLES), Object.keys(NOMBRE).filter(id => FICHAS[id] && !CLUB_DISCO.has(id))).catch(e => { console.warn('portada', e); Slop.listo(); }); } else { Campo.finPortada(); if (pan === 'carga' && carga !== 'red') tapa(); else if (pan) Slop.listo(); } }; // detrás del menú: pista y personaje al azar
  const focoEq = () => { const k = S.k[S.q], K = LIGAS[S.l[S.q]][2].filter(cabe); return `[data-a="equipo:${S.q}:${K.includes(k) ? k : K[0]}"]`; };
  const elegir = (q = 0) => { const E = C().eq; S = { q, l: E.map(e => ligaDe(e.k)), k: E.map(e => e.k) }; abre('partido', focoEq()); };
  const deLado = d => { if (pan === 'partido') { const V = LIGAS.flatMap((x, i) => fuera(x) ? [] : [i]), n = V[(V.indexOf(S.l[S.q]) + d + V.length) % V.length]; A.liga(S.q, n, true); } else if (pan === 'elige') { const F = ['', 'POR', 'DEF', 'DEL']; filtro = F[(F.indexOf(filtro) + d + 4) % 4]; pinta('.rejilla button:not([hidden])'); } else if (pan === 'config' || pan === 'sala') { const F = ['', 'alineacion', 'balon']; A.abre(F[(F.indexOf(sub || '') + d + 3) % 3]); } }; // L1 y R1, o Q y E
  const abre = (p, foco = true) => { if (p !== pan) sub = null; pan = p; if (o) { Campo.sordo = true; Mandos.suelta(); } if (p !== 'inicio' && p !== 'online') msg = ''; pinta(foco); };
  const cierra = () => { pan = null; visto = ''; figuras(); fondo(); const e = $('#menu'); e.hidden = true; e.className = ''; e.innerHTML = ''; document.activeElement?.blur(); $('#marcador').hidden = false; Campo.sordo = false; Mandos.suelta(); Mandos.calla = true; };
  const inicio = (m, foco) => { vez++; if (o) Campo.para(); o = M = null; modo = 'casa'; msg = m || ''; abre('inicio', foco); };
  const sinHash = () => { codigo = ''; if (location.hash) try { history.replaceState(null, '', location.pathname + location.search); } catch { location.hash = ''; } };

  // ---------- partido ----------
  const prepara = x => { o = x; M = null; acabado = false; carga = 'campo'; abre('carga'); };
  const juega = () => { cierra(); marca({ m: [0, 0], t: 0 }); if (modo === 'casa' && !document.hasFocus()) pausa(); };
  const baja = () => { if (!hay || nucleo) return; nucleo = Nucleo.abre(x => { va = Math.min(.99, x); Menu.va(); }).then(() => { va = 1; Menu.va(); }); nucleo.catch(e => { console.error(e); hay = false; nucleo = null; if (Red.rol) Red.sal(); inicio('El partido no se ha podido cargar. Recarga la página para volver a intentarlo.'); }); }; // el código y la memoria del juego, unos 160 MB
  const listo = async v => { baja(); if (va < 1) { carga = 'nucleo'; abre('carga'); } await nucleo; return v === vez; }; // espera al núcleo; false si se ha cancelado
  const empieza = async () => {
    const v = ++vez; guarda(); if (modo === 'sala') { if (await listo(v).catch(() => false) && Red.rol) Red.empieza(); return; }
    try { if (!await listo(v)) return; prepara({ ...reglas(CFG.casa), gente: dos ? [{ n: 'Primera persona', eq: 0 }, { n: 'Segunda persona', eq: CFG.dos }] : [{ n: CFG.nombre || 'Tú', eq: 0 }], yo: dos ? [0, 1] : [0], red: null }); Campo.alFallo = m => inicio('El partido se ha parado: ' + m); await Campo.juega(o); if (v === vez) juega(); } catch (e) { console.error(e); if (v === vez) inicio('No se ha podido empezar el partido. ' + (e?.message || '')); }
  };
  const pausa = () => { if (pan || !o || acabado) return; if (modo === 'casa') Campo.pausa(true); abre('pausa'); };
  const sigue = () => { cierra(); if (modo === 'casa') Campo.pausa(false); marca(M); };
  const apunta = (o, m) => { // partido acabado: a la cuenta de quien juega en este ordenador (con dos personas, la primera)
    if (!globalThis.Cuenta) return; const y = o.gente[o.yo[0]].eq, r = 1 - y, linea = modo === 'sala', N = L => L.map(id => NOMBRE[id] || id), otros = o.gente.filter(g => g.eq === r).map(g => g.n);
    Cuenta.partido({ juego: 'street', dep: 'Street', res: m[y] === m[r] ? 'e' : m[y] > m[r] ? 'g' : 'p', marcador: `${m[y]}-${m[r]}`, yo: N(o.eqs[y]), rival: [o.nom[r]], contra: !otros.length ? 'La máquina' : linea ? otros.join(' y ') : 'Otra persona', pista: CALLES[o.pista] || '', modo: linea && o.gente.length > 1 ? 'linea' : !linea && o.yo.length > 1 ? 'local' : 'maquina' });
  };
  let sm = '';
  const marca = v => { // unas 10 veces por segundo; solo toca la página si cambia algo
    if (!o || !v) return; if (M && v.m[0] + v.m[1] > M.m[0] + M.m[1] && !pan) { const g = $('#gol'); g.style.setProperty('--c', COL[+(v.m[1] > M.m[1])]); g.hidden = false; clearTimeout(tGol); tGol = setTimeout(() => { g.hidden = true; }, 1800); } M = v;
    const s = Math.max(0, Math.ceil(o.tope * 60 - v.t / 30)), h = [0, 1].map(q => `<div><i style="background:${COL[q]}"></i><b>${esc(o.nom[q])}</b><em>${+v.m[q]}</em></div>`).join('') + `<span>${o.tipo === 'goles' || o.tipo === 'rey' ? 'A ' + +o.tope : `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`}</span>`; if (h !== sm) $('#marcador').innerHTML = sm = h;
    const q = $('#saque'), si = (!!v.saco || v.e === 13) && !pan && !v.fin, x = !si ? '' : `${{ 2: 'Saque de centro: pulsa', 3: 'Saque de banda: apunta y pulsa', 4: 'Córner: apunta y pulsa' }[v.e] || 'Repetición: sáltala con'} ${Mandos.tipo() === 'ps' ? PS.A : 'A'} (C en el teclado)`; if (x && q.textContent !== x) q.textContent = x; if (q.hidden === si) q.hidden = !si;
    if (v.fin && !acabado) { acabado = true; apunta(o, v.m); const x = o; setTimeout(() => { if (o !== x) return; if (modo === 'casa') Campo.para(); abre('fin'); }, v.e === 13 || !v.e ? 700 : 2500); } // se deja ver la última jugada; si ha sido un gol, ya se ha repetido
  };

  // ---------- botones ----------
  const quien = () => { const n = $('#nombre'); if (n) CFG.nombre = n.value.replace(/\s+/g, ' ').trim(); guarda(); if (!CFG.nombre) n?.focus(); return CFG.nombre; };
  const entra = c => { codigo = c; modo = 'sala'; carga = 'red'; msg = ''; abre('carga'); Red.entra(c, CFG.nombre); }, limpia = t => t.split('#').pop().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const reparte = () => { guarda(); if (modo === 'sala' && Red.rol === 'anfitrion') Red.cambia(reglas(CFG.sala)); };
  const A = {
    jugar() { abre('jugar'); }, solo() { baja(); modo = 'casa'; dos = false; elegir(); }, dos() { baja(); modo = 'casa'; dos = true; elegir(); }, online() { msg = ''; abre('online'); }, controles() { de.controles = pan; abre('controles'); }, opciones() { de.opciones = pan; abre('opciones'); }, juegos() { Slop.volver(); }, cuenta() { Slop.cuenta(); }, empieza, revancha: empieza,
    creaSala() { if (!quien()) { msg = 'Escribe tu nombre.'; return pinta('#nombre'); } baja(); codigo = ''; modo = 'sala'; carga = 'red'; abre('carga'); Red.crea(CFG.nombre); },
    entra() { const c = limpia($('#codigo').value); codigo = c; if (c.length !== 5) { msg = 'El código son 5 letras o números.'; CFG.nombre = $('#nombre').value.trim(); return pinta('#codigo'); } if (quien()) entra(c); else { msg = 'Escribe tu nombre.'; pinta('#nombre'); } },
    liga(q, i, lado) { q = +q; const L = LIGAS[S.l[q] = +i][2].filter(cabe), k = C().eq[q].k; S.k[q] = L.includes(k) ? k : L[0]; pinta(lado ? focoEq() : `[data-a="liga:${q}:${i}"]`); },
    equipo(q, k) { q = +q; k = +k; const E = C().eq; if (E[q].k !== k) { E[q] = ini(k, q); if (q && E[0].k === k && !E[0].u) E[1].u = 1; } reparte(); S.k[q] = k; if (q) return vuelve(); S.q = 1; pinta(focoEq()); }, // el mismo equipo conserva los cambios de su alineación
    equipos() { elegir(); },
    azar() { const r = L => L[Math.random() * L.length | 0]; if (pan === 'partido') { const q = S.q, k = r(LIGAS.flatMap(L => L[2].filter(cabe))); S.k[q] = k; S.l[q] = ligaDe(k); pinta(focoEq()); } else { C().pista = r(pistas(C()).map(p => p[0]).filter(p => p !== C().pista)); reparte(); pinta(); } },
    abre(x) { sub = x || null; pinta(`[data-a="abre:${x}"]`); },
    pon(k, x) { if (k === 'forma') { T.f = +x; return pinta(); } if (k === 'zoom') { CFG.zoom = Campo.cerca = +x; guarda(); return pinta(); } if (k === 'son') { Son.pon(CFG.son = +x); guarda(); return pinta(); } if (k === 'dos') CFG.dos = +x; else C()[k] = k === 'tiempo' || k === 'goles' || k === 'balon' ? +x : x; if (x === 'sala' && !ABIERTAS.includes(C().pista)) C().pista = ABIERTAS[0]; reparte(); pinta(); },
    ropa(q) { const e = C().eq[q]; e.u = e.u ? 0 : 1; reparte(); pinta(`[data-a="ropa:${q}"]`); },
    hueco(q, i) { hueco = [q === 't' ? q : +q, +i]; filtro = SITIO[i]; abre('elige', `[data-a="pone:${lista()[i]}"]`); }, filtro(f) { filtro = f; pinta(); },
    mios() { modo = 'casa'; abre('mios'); }, edita(i) { const t = CFG.mios[i]; T = t ? { ...t, p: [...t.p], i: +i } : { n: 'Mi equipo', g: 'MIO', p: [...EQUIPOS[0][2]], f: 0, a: 5, b: 2, i: -1 }; abre('creador'); },
    tinta(k, i) { const o = k === 'a' ? 'b' : 'a'; if (T[o] === +i) T[o] = T[k]; T[k] = +i; pinta(); },
    guardaEq() { const t = sano(T), L = [...EQUIPOS.slice(0, FIJOS).map(e => e[0]), ...CFG.mios.filter((_, i) => i !== T.i).map(e => e.n)], n = t.n; for (let j = 2; L.includes(t.n); j++) t.n = `${n.slice(0, 17)} ${j}`; if (T.i < 0) CFG.mios.push(t); else CFG.mios[T.i] = t; rehaz(t.n); abre('mios', `[data-a="edita:${CFG.mios.indexOf(t)}"]`); },
    borraEq() { if (!T.b2) { T.b2 = 1; return pinta(); } CFG.mios.splice(T.i, 1); rehaz(); abre('mios'); },
    pone(id) { const [q, i] = hueco, p = lista(), j = p.indexOf(id); if (j >= 0) p[j] = p[i]; p[i] = id; if (q !== 't') reparte(); vuelve(); }, // si ya estaba en el equipo, se cambian el puesto: nadie sale dos veces
    mio(q) { Red.equipo(+q); }, ala() { Red.ala(); },
    async copia() { const t = (Red.WEB || '') + '#' + Red.codigo, b = $('[data-a="copia"]'); try { await navigator.clipboard.writeText(t); } catch { const x = document.createElement('textarea'); x.value = t; document.body.append(x); x.select(); document.execCommand('copy'); x.remove(); b?.focus(); } if (b) { b.textContent = 'Enlace copiado'; setTimeout(() => { b.textContent = 'Copiar enlace'; }, 1600); } },
    sal() { if (modo === 'sala') { Red.sal(); sinHash(); return inicio(); } vez++; o = null; Campo.para(); abre('config'); },
    atras() { atras(); },
  };
  const rehaz = n => { // al cambiar los equipos creados se mueven sus índices. n: el recién guardado, que pasa a ser el tuyo
    pon(); arma(); for (const m of ['casa', 'sala']) CFG[m].eq = CFG[m].eq.map((e, q) => { const k = EQUIPOS.findIndex(x => x[0] === e.n); return k < 0 || k >= FIJOS && m === 'sala' && !EQUIPOS[k][2].every(id => Red.vale(id)) ? ini(q * 5, q) : k >= FIJOS ? ini(k, q) : e; }); if (n) CFG.casa.eq[0] = ini(EQUIPOS.findIndex(e => e[0] === n), 0); guarda();
  };
  const vuelve = () => { const h = hueco; hueco = null; if (h?.[0] === 't') return abre('creador', `[data-a="hueco:${h.join(':')}"]`); abre(modo === 'sala' ? 'sala' : 'config'); if (h) { sub = 'alineacion'; pinta(`[data-a="hueco:${h.join(':')}"]`); } };
  const atras = () => {
    Son.da('atras', .5); tSon = performance.now();
    if ((pan === 'config' || pan === 'sala') && sub) { sub = null; return pinta('[data-a="abre:"]'); } if (pan === 'config') return elegir(1);
    if (pan === 'partido') { if (S.q) { S.q = 0; return pinta(focoEq()); } return modo === 'sala' ? vuelve() : abre('jugar', `[data-a="${dos ? 'dos' : 'solo'}"]`); }
    if (pan === 'pausa') sigue(); else if (pan === 'elige') vuelve(); else if (pan === 'creador') abre('mios', `[data-a="edita:${T.i}"]`); else if (pan === 'controles' || pan === 'opciones') abre(de[pan], `[data-a="${pan}"]`); else if (pan === 'mios') abre('opciones', '[data-a="mios"]'); else if (pan === 'sala') $('[data-a="sal"]').focus(); else if (pan === 'fin') { if (modo === 'casa') A.sal(); }
    else if (pan === 'carga') { vez++; if (carga === 'red') { Red.sal(); inicio(); } else if (modo === 'casa') A.sal(); else if (carga === 'nucleo') abre('sala'); } else if (pan !== 'inicio') { sinHash(); inicio('', `[data-a="${pan}"]`); }
  };
  let tSon = 0; // al pulsar cambia el foco: que no suenen las dos cosas
  const pulsa = b => { if (!b || b.disabled) return; if (b.dataset.a !== 'atras') Son.da(b.dataset.a === 'sal' ? 'atras' : 'acepta', .5); tSon = performance.now(); const [a, ...x] = (b.dataset.a || '').split(':'); A[a]?.(...x); };

  // ---------- teclado y mando ----------
  const ve = c => { // al botón más cercano en esa dirección
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[c], L = [...document.querySelectorAll('#menu :is(button, input, a)')].filter(e => !e.disabled && e.tabIndex >= 0 && e.offsetParent), a = document.activeElement; if (!L.length) return; if (!L.includes(a)) return L[0].focus();
    const A = a.getBoundingClientRect(), hor = !!d[0], s = d[0] + d[1]; let mejor, bs = 1e9; for (const b of L) { const B = b.getBoundingClientRect(), dx = B.x + B.width / 2 - A.x - A.width / 2, dy = B.y + B.height / 2 - A.y - A.height / 2, m = (hor ? dx : dy) * s, sep = hor ? Math.max(0, B.top - A.bottom, A.top - B.bottom) : Math.max(0, B.left - A.right, A.left - B.right); if (b === a || m < 6) continue; const p = m + sep * 3 + Math.abs(hor ? dy : dx) * .3; if (p < bs) { bs = p; mejor = b; } }
    if (mejor) { mejor.focus({ preventScroll: true }); mejor.scrollIntoView({ block: 'nearest' }); }
  };
  const conAzar = () => pan === 'partido' || pan === 'config' || pan === 'sala' && manda();
  addEventListener('keydown', e => { // va antes que el de Campo: con un menú abierto no le llega ninguna tecla
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (!pan) { if (o && (e.code === 'Escape' || e.code === 'KeyP')) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) pausa(); } return; }
    e.stopImmediatePropagation(); const a = document.activeElement, txt = a?.tagName === 'INPUT';
    if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) atras(); } else if (e.code === 'KeyX' && !txt && conAzar()) { if (!e.repeat) A.azar(); } else if (/^Key[QE]$/.test(e.code) && !txt && ['partido', 'config', 'sala'].includes(pan)) { if (!e.repeat) deLado(e.code === 'KeyQ' ? -1 : 1); } else if (e.code === 'KeyP' && pan === 'pausa') { if (!e.repeat) sigue(); } else if (e.key.startsWith('Arrow') && !(txt && /Left|Right/.test(e.key))) { e.preventDefault(); ve(e.key); }
    else if (e.key === 'Enter' || e.key === ' ' && !txt) { e.preventDefault(); if (!e.repeat) pulsa(txt ? pan === 'elige' ? $('.rejilla button:not([hidden])') : pan === 'online' && $('#codigo').value.trim() ? $('[data-a="entra"]') : $('#menu .si') : a?.closest?.('#menu') && a); } else if (pan === 'elige' && !txt && /^[\p{L}\d]$/u.test(e.key)) $('#busca').focus();
  }, true);
  const antes = {}, mira = t => { // el mando, una vez por fotograma
    requestAnimationFrame(mira); for (const g of Mandos.pads()) {
      const b = g.buttons.map(x => x.pressed), s = antes[g.index] ??= { b }, ya = i => b[i] && !s.b[i], start = ya(9), si = ya(0), no = ya(1); s.b = b; if (!document.hasFocus()) continue; if (!pan) { if (start) pausa(); continue; }
      if (si) { const a = document.activeElement; pulsa(a?.closest?.('#menu') && a.tagName !== 'INPUT' ? a : null); } else if (no || start && pan === 'pausa') atras(); else if (ya(2) && conAzar()) A.azar(); else if (ya(4) || ya(5)) deLado(ya(4) ? -1 : 1); if (!pan) continue;
      const [x, y] = Mandos.palo(g.axes[0], g.axes[1]), d = b[15] || x > .6 ? 'ArrowRight' : b[14] || x < -.6 ? 'ArrowLeft' : b[13] || y > .6 ? 'ArrowDown' : b[12] || y < -.6 ? 'ArrowUp' : ''; if (d && (d !== s.d || t > s.t)) { s.t = t + (d !== s.d ? 380 : 110); ve(d); } s.d = d;
    }
  };

  globalThis.Menu = {
    get pantalla() { return pan; },
    init() {
      const m = $('#menu'); m.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { e.preventDefault(); pulsa(b); } });
      m.addEventListener('mouseover', e => { const b = e.target.closest('button, a'); if (b && !b.disabled && b !== document.activeElement && document.activeElement?.tagName !== 'INPUT') b.focus({ preventScroll: true }); const r = pan === 'elige' && e.target.closest('.rejilla button'); if (r) datos(r); }); // como con el mando: lo señalado es lo elegido
      m.addEventListener('focusin', e => { if (performance.now() - tSon > 80) Son.da('mueve', .35); const [a, q, i] = (e.target.dataset.a || '').split(':'); if (a === 'pone') datos(e.target); if (pan !== 'partido' || !S || S.q !== +q) return; if (a !== 'equipo') return; S.k[q] = +i; parcha(); }); m.addEventListener('submit', e => e.preventDefault());
      m.addEventListener('input', e => { if (e.target.id === 'tn' || e.target.id === 'tg') { T[e.target.id === 'tn' ? 'n' : 'g'] = e.target.value; return parcha(); } if (e.target.id !== 'busca') return; const P = llano(e.target.value).split(/\s+/); let n = 0; for (const b of m.querySelectorAll('.rejilla button')) if (!(b.hidden = P[0] ? !P.every(p => b.dataset.t.includes(p)) : filtro && b.dataset.u !== filtro)) n++; $('#nadie').hidden = n > 0; $('.rejilla').scrollTop = 0; });
      for (const e of ['gamepadconnected', 'gamepaddisconnected']) addEventListener(e, () => { if (['controles', 'partido', 'config', 'sala'].includes(pan)) pinta(); else if (e === 'gamepaddisconnected' && modo === 'casa') pausa(); });
      addEventListener('blur', () => { if (modo === 'casa') pausa(); }); addEventListener('hashchange', () => { if (!Red.rol && !o) this.enlace(); });
      Campo.alMarcador = marca;
      Red.alCambiar = () => { if (!Red.codigo || !Red.rol) return; if (pan === 'carga' && carga === 'red') { modo = 'sala'; hueco = null; if (Red.rol === 'anfitrion') reparte(); abre('sala'); } else if (pan === 'sala') pinta(); };
      Red.alEmpezar = x => { vez++; modo = 'sala'; prepara(x); }; Red.alJugar = juega; Red.alVolver = () => { vez++; o = M = null; modo = 'sala'; hueco = null; abre('sala'); };
      Red.alFallo = t => { const entraba = pan === 'carga' && carga === 'red' && codigo; inicio(t); if (entraba) abre('online'); else sinHash(); };
      abre('inicio'); if (PC) baja(); /* en la web, solo cuando hace falta: quien se une a una sala no lo usa */ this.enlace(); requestAnimationFrame(mira);
    },
    va() { if (pan === 'opciones' && de.opciones === 'inicio' && globalThis.Cuenta?.lista && !$('[data-a="cuenta"]')) { visto = ''; return pinta(); } visto = ''; for (const e of document.querySelectorAll('[data-va]')) e.textContent = progreso(); if (pan === 'carga' && carga === 'nucleo') Slop.avanza(va * .8); },
    enlace() { const c = limpia(location.hash); if (!location.hash || c.length !== 5) return; if (CFG.nombre) entra(c); else { codigo = c; abre('online'); } }, // …partido.html#CÓDIGO: directo a esa sala
  };
}
Slop.cuentas(() => Menu.va()); // las cuentas (comun/cuenta.js): si no está, el juego va igual
addEventListener('load', () => Menu.init());
