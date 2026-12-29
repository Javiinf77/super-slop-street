'use strict';
// ===== MENÚ del partido con el código original: inicio, equipos, salas, marcador, pausa y final. Es también el de la página pública =====
// Dibuja y juega Campo (js/campo.js); las salas son de Red (js/red.js). Del disco: caras, escudos, banderas, fotos de las pistas, fondo y letras (assets/menu, assets/escudos). La selección de equipos y la configuración copian las del juego; el resto es nuestro
{
  const $ = s => document.querySelector(s), CLAVE = 'superslopstreet-partido', esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const CALLES = { '1010_3': 'Bajo el puente', '1046_1': 'París', '1047_1': 'Venecia', '1051_1': 'Ámsterdam', '1048_4': 'Barcelona', '1121_3': 'Berlín', '1054_1': 'Río', '1000_3': 'Tokio', '1005_1': 'Dubái', '1034_1': 'El Hangar', '1129_1': 'EA Sports' }, ZOOM = [[.85, 'Lejos'], [1, 'Normal'], [1.2, 'Cerca'], [1.35, 'Muy cerca']], TIPOS = { tiempo: ['Por tiempo', [2, 4, 6, 10], n => n + ' min'], goles: ['Por goles', [1, 3, 5, 10], n => n === 1 ? '1 gol' : n + ' goles'] }, ROL = ['Cierre', 'Banda', 'Banda', 'Punta', 'Portero'];
  const COL = Campo.COL || ['#ffe23d', '#ff4fa8'], NOMBRE = Object.fromEntries(PLANTEL), CLUB = typeof NBA === 'undefined' ? {} : { ...NBA }; if (typeof FUTBOL !== 'undefined') for (const [n, , J] of Object.values(FUTBOL)) for (const id in J) CLUB[id] = n; // los futbolistas, fuera de las salas: habría que mandar sus huesos
  const PC = location.protocol === 'file:'; let hay = typeof Nucleo !== 'undefined', nucleo = null, va = 0; // PC: abierto con doble clic, no desde la web · va: cuánto se ha cargado, de 0 a 1

  // ---------- lo elegido: un ajuste para jugar aquí y otro para las salas ----------
  const kit = (id, q) => id.startsWith('nba_') ? id.slice(0, -1) + 'lv'[q] : id; // la NBA, de blanco si es local y de oscuro si es visitante
  const ini = (k, q) => ({ k, n: EQUIPOS[k][0], p: EQUIPOS[k][2].map(id => kit(id, q)) }), nuevo = () => ({ eq: [ini(0, 0), ini(5, 1)], pista: '1010_3', tipo: 'tiempo', tiempo: 4, goles: 3 }), CFG = { casa: nuevo(), sala: nuevo(), dos: 1, zoom: 1, son: 1, nombre: '', mios: [] };
  // los equipos creados: nombre, siglas, cinco jugadores y escudo (forma y dos colores). Van al final de EQUIPOS
  const FIJOS = EQUIPOS.length, FORMA = ['M10 8H90V56Q90 82 50 95 10 82 10 56Z', 'M50 6A44 44 0 1 1 49.9 6Z', 'M50 5 91 27V73L50 95 9 73V27Z', 'M50 4 96 50 50 96 4 50Z'], TINTA = ['#dd3d18', '#f8760b', '#ffe23d', '#4f8a18', '#26a0ab', '#2a4fb5', '#7a3fa8', '#ff4fa8', '#1c1f1f', '#f2f2f2'];
  const escudo = t => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${FORMA[t.f]}" fill="${TINTA[t.a]}" stroke="${TINTA[t.b]}" stroke-width="7"/><text x="50" y="${t.g.length > 3 ? 58 : 61}" font-family="Arial Black, Arial" font-weight="900" font-size="${[44, 44, 38, 28, 22][t.g.length]}" text-anchor="middle" fill="${TINTA[t.b]}">${t.g}</text></svg>`);
  const sigla = t => String(t ?? '').toUpperCase().replace(/[^A-ZÑ0-9]/g, '').slice(0, 4), sano = t => t && Array.isArray(t.p) && t.p.length === 5 && new Set(t.p).size === 5 && t.p.every(id => NOMBRE[id] && FICHAS[id]) ? { n: String(t.n ?? '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20) || 'Mi equipo', g: sigla(t.g) || 'MIO', p: [...t.p], f: FORMA[t.f] ? +t.f : 0, a: TINTA[t.a] ? +t.a : 0, b: TINTA[t.b] ? +t.b : 2 } : null;
  const pon = () => { EQUIPOS.length = FIJOS; for (const t of CFG.mios) EQUIPOS.push([t.n, t.g, [...t.p], 'mio', escudo(t)]); };
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE)) || {}; CFG.mios = (Array.isArray(d.mios) ? d.mios : []).map(sano).filter(Boolean).slice(0, 24); pon();
    const vale = (c, sala) => c && c.eq?.length === 2 && c.eq.every(e => (e.k = EQUIPOS.findIndex(x => x[0] === e.n)) >= 0 && e.p?.length === 5 && new Set(e.p).size === 5 && e.p.every(id => NOMBRE[id] && !(sala && !Red.vale(id)))) && CALLES[c.pista] && TIPOS[c.tipo] && TIPOS.tiempo[1].includes(c.tiempo) && TIPOS.goles[1].includes(c.goles);
    for (const m of ['casa', 'sala']) if (vale(d[m], m === 'sala')) CFG[m] = d[m]; CFG.dos = d.dos === 0 ? 0 : 1; CFG.son = d.son === 0 ? 0 : 1; if (ZOOM.some(z => z[0] === d.zoom)) CFG.zoom = d.zoom; CFG.nombre = String(d.nombre || '').slice(0, 14);
  } catch {}
  Campo.cerca = CFG.zoom; Son.pon(CFG.son);
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(CFG)); } catch {} };
  const reglas = c => ({ eqs: c.eq.map(e => [...e.p]), nom: c.eq.map(e => EQUIPOS[e.k][0]), sig: c.eq.map(e => EQUIPOS[e.k][1]), pista: c.pista, tipo: c.tipo, tope: c[c.tipo] });

  // ---------- estado ----------
  let pan = null, sub = null, S = null, modo = 'casa', dos = false, msg = '', codigo = '', hueco = null, de = '', carga = '', vez = 0, filtro = '', T = null; // pan: pantalla (null = jugando) · sub: lo que se ve en el panel de la configuración · S: selección de equipos · hueco: [equipo, puesto] que se cambia (equipo 't': el que se está creando, T) · filtro: puesto que se enseña al elegir jugador · de: a dónde vuelve «Controles» · vez: para olvidar lo que se cancela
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
  const bot = (a, t, c = '') => `<button data-a="${a}"${c && ` class="${c}"`}>${t}</button>`, cara = id => NOMBRE[id] ? `<img alt="" src="${Carga.en(id)}/caras/${esc(id)}.webp">` : '<img alt="">';
  const mitad = (R, q, cab, toca) => `<div class="mitad q${q}" style="--c:${COL[q]}">${cab}<div class="suelo">${R.eqs[q].map((id, i) => `<${toca ? `button data-a="hueco:${toca}:${i}"` : 'div'} class="j p${i}">${cara(id)}<b>${esc(NOMBRE[id] || '')}</b><small>${ROL[i]}</small></${toca ? 'button' : 'div'}>`).join('')}</div></div>`;
  const fila = (t, k, L, v, si = manda()) => `<div class="fila" role="group" aria-label="${t}"><span>${t}</span>${L.map(([x, n]) => `<button data-a="pon:${k}:${x}" aria-pressed="${x === v}"${si ? '' : ' disabled'}>${n}</button>`).join('')}</div>`;
  const camara = () => fila('Cámara', 'zoom', ZOOM, CFG.zoom, true) + fila('Sonido', 'son', [[1, 'Sí'], [0, 'No']], CFG.son, true); // de cada persona: también en la sala de otro
  const opciones = R => fila('Partido', 'tipo', Object.entries(TIPOS).map(([k, t]) => [k, t[0]]), R.tipo) + fila(R.tipo === 'goles' ? 'Hasta' : 'Dura', R.tipo === 'goles' ? 'goles' : 'tiempo', (TIPOS[R.tipo] || TIPOS.tiempo)[1].map(n => [n, (TIPOS[R.tipo] || TIPOS.tiempo)[2](n)]), R.tope) + camara();
  const progreso = () => nucleo && va < 1 ? `Preparando el partido: ${Math.round(va * 100)} %` : '', avisoMsg = () => msg ? `<p class="mal" role="alert">${esc(msg)}</p>` : '';
  const campoNombre = '<label>Tu nombre<input id="nombre" maxlength="14" autocomplete="nickname" spellcheck="false"></label>';

  // ---------- selección de equipos y configuración, copiadas de las del juego ----------
  const LIGAS = [[14, 'Barclays PL', ['mci', 'che', 'liv']], [21, 'Bundesliga', ['bay']], [27, 'Serie A', ['mil', 'int', 'juv']], [45, 'Liga BBVA', ['bar', 'rma']], [75, 'Internacional', ['esp', 'bra']], [216, 'Equipos esp.', ['ley']], ['dbh', 'Dragon Ball: héroes', ['dbh']], ['dbv', 'Dragon Ball: villanos', ['dbv']], ['nba', 'NBA', ['nba']], ['mio', 'Tus equipos', ['mio']]].map(([id, n, K]) => [id, n, [], K]), arma = () => { for (const L of LIGAS) L[2] = EQUIPOS.flatMap((e, k) => L[3].includes(e[3]) ? [k] : []); }, ligaDe = k => LIGAS.findIndex(L => L[2].includes(k)); arma(); // nombres y banderas del juego; las que no llevan número son nuestras
  const cabe = k => modo !== 'sala' || EQUIPOS[k][2].every(id => Red.vale(id)), fuera = L => !L[2].some(cabe); // en las salas no hay futbolistas
  // nota, ATA, DEF, HAB, VEL. La nota, leída en la pantalla del juego; los otros cuatro, medidos en su diana (APROX ±3)
  const NOTAS = { bar: [83, 83, 86, 81, 85], rma: [82, 78, 88, 79, 86], mci: [81, 81, 85, 79, 85], che: [80, 79, 86, 79, 79], liv: [80, 81, 85, 78, 81], mil: [82, 79, 85, 81, 86], bay: [82, 81, 88, 81, 83], int: [80, 79, 83, 79, 83], juv: [78, 75, 85, 76, 81], esp: [82, 83, 90, 79, 79], bra: [82, 76, 86, 79, 90], ley: [88, 85, 93, 86, 93] };
  const SITIO = ['DEF', 'DEL', 'DEL', 'DEL', 'POR'], puesto = id => { const x = FICHAS[id][19]; return !x ? 'POR' : x < 12 ? 'DEF' : 'DEL'; }; // por su posición preferida
  const cuenta = p => { const F = p.map(id => FICHAS[id]), m = (L, f) => L.reduce((s, x) => s + f(x), 0) / L.length, c = F.slice(0, 4); return [m(F, f => f[10]), m(F.slice(1, 4), f => (f[3] + f[4]) / 2), (F[0][2] + F[4][6]) / 2, m(c, f => (f[1] + f[5]) / 2), m(c, f => f[0])]; }; // qué cuenta en cada una: tabla attribute_fs_team_mapping del juego
  const nota = ({ k, p }) => { const a = cuenta(p), N = NOTAS[EQUIPOS[k]?.[3]], b = N && cuenta(EQUIPOS[k][2]); return a.map((x, i) => Math.max(1, Math.min(99, Math.round(N ? N[i] + x - b[i] : x)))); }; // APROX al cambiar jugadores: la del juego más lo que cambia la media
  const diana = E => { // E: las notas de cada lado, o null
    const xy = (g, r) => `${(r * Math.sin(g * Math.PI / 180)).toFixed(1)} ${(-r * Math.cos(g * Math.PI / 180)).toFixed(1)}`, V = [0, 1].filter(q => E[q]), an = 90 / V.length;
    return `<svg class="diana" data-p="diana" viewBox="-110 -62 220 124" role="img" aria-label="${V.map(q => (q ? 'Visitante ' : 'Local ') + E[q][0]).join(', ') || 'Valoraciones'}"><defs>${[['#b4e2dc', '#26a0ab'], ['#fdd0a0', '#f8760b']].map(([a, b], q) => `<radialGradient id="g${q}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="46"><stop offset=".2" stop-color="${a}"/><stop offset=".85" stop-color="${b}"/></radialGradient>`).join('')}</defs>${E[0] ? '<path d="M-92-25H-30V26H-112Z" fill="#fff"/><path d="M-88-18-30-18V22H-104Z" fill="#04393c"/><path d="M-80-20H-30V17H-97Z" fill="#26a0ab"/>' : ''}${E[1] ? '<path d="M98-25H30V26H78Z" fill="#fff"/><path d="M101-20H30V20H77Z" fill="#f8760b"/>' : ''}<circle r="53" fill="#fff"/><circle r="49" fill="#c6bfc0"/>${V.map((q, n) => [2, 4, 3, 1].map((i, j) => `<path d="M0 0 ${xy(j * 90 + n * an, E[q][i] * .49)}A${E[q][i] * .49} ${E[q][i] * .49} 0 0 1 ${xy(j * 90 + (n + 1) * an, E[q][i] * .49)}Z" fill="url(#g${q})"/>`).join('')).join('')}<g fill="none" stroke="#fff" stroke-opacity=".4" stroke-width=".7"><circle r="20"/><circle r="30"/><circle r="40"/></g><path d="M0-48V48M-48 0H48" stroke="#222" stroke-width="3" stroke-opacity=".8"/><circle r="11" fill="#4a4a4a" stroke="#fff" stroke-width="2"/>${[['ATA', -49, -51], ['DEF', 49, -51], ['HAB', -49, 59], ['VEL', 49, 59]].map(([t, x, y]) => `<text x="${x}" y="${y}">${t}</text>`).join('')}${V.map(q => `<text class="n" x="${q ? 69 : -69}" y="8">${E[q][0]}</text>`).join('')}</svg>`;
  };
  const emblema = (k, id) => EQUIPOS[k]?.[4] ? `<img alt="" src="${EQUIPOS[k][4]}">` : NOTAS[EQUIPOS[k]?.[3]] ? `<img alt="" src="assets/escudos/${EQUIPOS[k][3]}.webp">` : cara(id ?? EQUIPOS[k][2][3]).replace('<img', '<img class="cara"'); // los logos de la NBA, de NBA 2K14; los de Dragon Ball no tienen escudo: la cara de su punta
  const deLiga = (i, grande) => LIGAS[i][0] > 0 ? `<img alt="" src="assets/menu/${grande ? 'bandera' : 'liga'}_${LIGAS[i][0]}.png">` : LIGAS[i][0] === 'nba' && EQUIPOS[LIGAS[i][2][0]]?.[4] ? '<img alt="" src="assets/escudos/nba.png">' : LIGAS[i][2].slice(0, grande ? 3 : 1).map(k => emblema(k)).join('');
  const tecla = b => ({ ps: { A: PS.A, B: PS.B, X: PS.X }, xbox: { A: 'A', B: 'B', X: 'X' } }[Mandos.tipo()] || { A: 'Intro', B: 'Esc', X: 'X' })[b];
  const cabecera = (sobre, t, der) => `<header class="cab"><div><small>${sobre}</small><h1>${t}</h1></div>${der}</header>`, avance = () => `<p class="placa" data-va>${progreso()}</p>`;
  const pie = (a, t, x) => `<footer class="pie"><b>Super Slop Street</b><button data-a="${a}"${a === 'sal' ? '' : ' tabindex="-1"'}><i>${tecla('B')}</i>${t}</button>${x ? `<button data-a="azar" tabindex="-1"><i>${tecla('X')}</i>${x}</button>` : ''}<span><i>${tecla('A')}</i>Seleccionar</span></footer>`;
  const lado = q => { // S.p[q]: 0 elige liga, 1 elige equipo, 2 listo. Lo que lleva data-p cambia al mover el foco (parcha)
    const p = S.p[q], act = S.q === q, k = S.k[q], L = S.l[q], rot = (t, n, d) => `<div class="rot" data-p="${d}${q}"><small>${t}</small><b>${n}</b></div>`;
    return `<section class="eqp lado${q}${act || p === 2 ? '' : ' no'}" aria-label="${q ? 'Visitante' : 'Local'}"><div>${rot('Liga', LIGAS[L][1], 'l')}${p ? `<div class="tarjeta" data-a="aliga:${q}">${deLiga(L, true)}</div>` : `<div class="casillas">${LIGAS.map((x, i) => fuera(x) ? '' : `<button data-a="liga:${q}:${i}" aria-label="${x[1]}"${act ? '' : ' disabled'}>${deLiga(i)}</button>`).join('')}</div>`}</div><div>${rot('Equipo', p ? EQUIPOS[k][0] : '---', 'e')}${p === 2 ? `<div class="tarjeta listo" data-a="aequipo:${q}">${emblema(k)}<strong>Listo</strong></div>` : `<div class="casillas${p ? '' : ' no'}" data-p="g${q}">${LIGAS[L][2].filter(cabe).map(e => `<button data-a="equipo:${q}:${e}" aria-label="${EQUIPOS[e][0]}"${act && p ? '' : ' disabled'}>${emblema(e)}</button>`).join('')}</div>`}</div></section>`;
  };
  const config = (R, sobre, der, gente) => {
    const si = manda(), T = TIPOS[R.tipo] || TIPOS.tiempo, foto = id => CALLES[id] ? `<img alt="" src="assets/menu/pista_${id}.webp">` : '', em = q => emblema(EQUIPOS.findIndex(e => e[0] === R.nom[q]), R.eqs[q][3]), op = (a, t) => `<button data-a="${a}"${sub && a === 'abre:' + sub ? ' class="act"' : ''}>${t}</button>`;
    const alin = q => `<div class="alin a${q}">${[4, 0, 1, 2, 3].map(i => { const id = R.eqs[q][i], t = `<i class="u${i}">${i === 4 ? 'POR' : i ? 'DEL' : 'DEF'}</i>${cara(id)}<b>${esc(NOMBRE[id] || '')}</b>`; return si ? `<button data-a="hueco:${q}:${i}" aria-label="${ROL[i]}: ${esc(NOMBRE[id] || '')}. Cambiar">${t}</button>` : `<div>${t}</div>`; }).join('')}<p>${gente(q)}</p></div>`;
    const dentro = sub === 'recinto' ? `<div class="fotos">${Object.entries(CALLES).map(([id, n]) => `<button data-a="pon:pista:${id}" aria-pressed="${id === R.pista}">${foto(id)}<b>${n}</b></button>`).join('')}</div>` : sub === 'ajustes' ? `<div class="ajustes">${modo === 'casa' && dos ? fila('Segunda persona', 'dos', [[1, 'Rival'], [0, 'Compañera']], CFG.dos) + `<p>${conQue()}</p>` : ''}${opciones(R)}</div>` : `<div class="recinto">${foto(R.pista)}<p><b>${T[0]}</b><b>${T[2](+R.tope)}</b></p></div><div class="alins">${alin(0)}${alin(1)}</div>`;
    return `<div class="esc">${cabecera(sobre, 'Config. partido', der)}<div class="men">${si ? `<button data-a="empieza" class="si">${foto(R.pista)}<span>Saque${modo === 'sala' ? `<small data-va>${progreso()}</small>` : ''}</span></button>${op('abre:alineacion', 'Alineación')}${op('abre:recinto', 'Recinto')}${op('equipos', 'Equipos')}` : `<p>${Red.partido ? 'Hay un partido en marcha. Entras en el siguiente.' : 'Empieza quien ha creado la sala.'}</p>`}${op('abre:ajustes', 'Ajustes')}</div><section class="panel"><span class="v0">${esc(R.nom[0])}</span><span class="v1">${esc(R.nom[1])}</span><span class="m0">${em(0)}</span><span class="m1">${em(1)}</span><h2>${CALLES[R.pista] || ''}</h2><h3>${{ recinto: 'Elige la pista', ajustes: 'Ajustes' }[sub] || 'Partido de exhibición'}</h3>${dentro}</section>${pie(modo === 'sala' ? 'sal' : 'atras', modo === 'sala' ? 'Salir' : 'Volver', si && 'Recinto al azar')}</div>`;
  };

  // ---------- pantallas ----------
  const H = {
    inicio: () => `<section class="inicio"><div class="lista"><h1>Super Slop <b>Street</b></h1>${avisoMsg()}${hay ? bot('casa', 'Jugar', 'si') + bot('dos', 'Dos personas en este PC') + bot('crear', 'Crear sala') : ''}${bot('unirse', 'Unirse a una sala', hay ? '' : 'si')}${hay ? bot('mios', 'Tus equipos') : ''}${bot('controles', 'Controles')}<p data-va>${progreso()}</p>${PC ? '<a href="index.html">Motor anterior</a>' : ''}</div>${mitad(reglas(CFG.casa), 0, '', false)}</section>`,
    crear: () => `<form class="caja"><h1>Crear sala</h1><p>Hasta cuatro personas. Los puestos libres los lleva la máquina.</p>${campoNombre}<footer>${bot('creaSala', 'Crear sala', 'si')}${bot('atras', 'Volver')}</footer></form>`,
    unirse: () => `<form class="caja"><h1>Unirse a una sala</h1>${avisoMsg()}<label>Código<input id="codigo" maxlength="80" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="5 letras"></label>${campoNombre}<footer>${bot('entra', 'Entrar', 'si')}${bot('atras', 'Volver')}</footer></form>`,
    partido: () => `<div class="esc">${cabecera(modo === 'sala' ? 'Sala ' + esc(Red.codigo) : dos ? 'Dos personas' : 'Partido rápido', 'Seleccionar equipo', avance())}${lado(0)}${diana([0, 1].map(q => { const e = C().eq[q]; return S.p[q] ? nota(e.k === S.k[q] ? e : ini(S.k[q], q)) : null; }))}${lado(1)}${pie('atras', 'Atrás', 'Al azar')}</div>`,
    config: () => config(reglas(CFG.casa), dos ? 'Dos personas' : 'Partido rápido', avance(), q => dos ? ['Primera persona', 'Segunda persona'].filter((_, i) => (i ? CFG.dos : 0) === q).join(' y ') || 'La máquina' : q ? 'La máquina' : 'Tu equipo'),
    sala: () => { const yo = Red.P.find(p => p.id === Red.id); return config(manda() ? reglas(CFG.sala) : Red.R, `Sala · ${Red.P.length} de 4 personas`, `<div class="placa"><b class="codigo">${esc(Red.codigo)}</b>${bot('copia', 'Copiar enlace')}</div>`, q => Red.P.filter(p => p.eq === q).map(p => `<span${p === yo ? ' class="yo"' : ''}>${esc(p.n)}</span>`).join('') + (yo && yo.eq !== q ? `<button data-a="mio:${q}">Pasar a este equipo</button>` : '')); },
    elige: () => { const [q, i] = hueco, p = lista(); return `<section><nav>${bot('atras', 'Volver')}<h1>${ROL[i]} de ${esc(q === 't' ? T.n : EQUIPOS[C().eq[q].k][0])}</h1><div class="filtro" role="group" aria-label="Puesto">${['', 'POR', 'DEF', 'DEL'].map(f => `<button data-a="filtro:${f}" aria-pressed="${f === filtro}">${f || 'Todos'}</button>`).join('')}</div><input id="busca" type="search" placeholder="Buscar" aria-label="Buscar un jugador" autocomplete="off" spellcheck="false"></nav><div id="datos"></div><div class="rejilla">${PLANTEL.filter(([id]) => id === kit(id, +q || 0) && (modo === 'casa' || Red.vale(id))).sort((a, b) => FICHAS[b[0]][10] - FICHAS[a[0]][10]).map(([id, n]) => { const j = p.indexOf(id), u = puesto(id); return `<button data-a="pone:${id}" data-u="${u}" data-t="${esc(llano(n + ' ' + (CLUB[id] || '')))}"${j < 0 ? '' : ' class="ya"'}${!filtro || u === filtro || j === i ? '' : ' hidden'}><i>${u} ${FICHAS[id][10]}</i><img alt="" loading="lazy" src="${Carga.en(id)}/caras/${id}.webp"><b>${n}</b><small>${j < 0 ? (CLUB[id] || '').replace(/, (local|visitante)$/, '') : ROL[j]}</small></button>`; }).join('')}<p id="nadie" hidden>Nadie se llama así.</p></div></section>`; },
    mios: () => `<section class="mios"><nav>${bot('atras', 'Volver')}<h1>Tus equipos</h1></nav><div class="rejilla">${CFG.mios.map((t, i) => `<button data-a="edita:${i}"><i>${nota({ p: t.p })[0]}</i><img alt="" src="${escudo(t)}"><b>${esc(t.n)}</b><small>Cambiar</small></button>`).join('')}${CFG.mios.length < 24 ? '<button data-a="edita:-1" class="nuevo"><strong>+</strong><b>Crear equipo</b></button>' : ''}</div></section>`,
    creador: () => { const color = (k, t) => `<div class="fila tintas" role="group" aria-label="${t}"><span>${t}</span>${TINTA.map((c, i) => `<button data-a="tinta:${k}:${i}" aria-label="Color ${i + 1}" aria-pressed="${T[k] === i}" style="background:${c}"></button>`).join('')}</div>`, N = nota({ p: T.p }); return `<section class="creador"><div><h1>${T.i < 0 ? 'Crear equipo' : 'Cambiar equipo'}</h1><div class="marca"><img data-p="escudo" alt="" src="${escudo({ ...T, g: sigla(T.g) || 'MIO' })}"><div><label>Nombre<input id="tn" maxlength="20" autocomplete="off" spellcheck="false" value="${esc(T.n)}"></label><label>Siglas<input id="tg" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(T.g)}"></label></div></div>${fila('Escudo', 'forma', ['Clásico', 'Redondo', 'Hexágono', 'Rombo'].map((n, i) => [i, n]), T.f, true)}${color('a', 'Fondo')}${color('b', 'Borde')}<p class="notas">${['Nota', 'ATA', 'DEF', 'HAB', 'VEL'].map((n, i) => `<span>${n} <b>${N[i]}</b></span>`).join('')}</p><footer>${bot('guardaEq', 'Guardar', 'si')}${T.i < 0 ? '' : bot('borraEq', T.b2 ? 'Pulsa otra vez para borrarlo' : 'Borrar')}${bot('atras', 'Volver')}</footer></div>${mitad({ eqs: [T.p] }, 0, '', 't')}</section>`; },
    carga: () => `<section class="caja"><h1>${carga === 'red' ? 'Conectando' : 'Cargando'}</h1><p>${carga === 'red' ? 'Buscando la sala…' : carga === 'nucleo' ? `<span data-va>${progreso()}</span>` : 'Trayendo la pista y los jugadores…'}</p><div class="barra"${carga === 'nucleo' ? '' : ' hidden'}><i style="width:${va * 100}%"></i></div><footer>${modo === 'sala' && carga === 'campo' ? bot('sal', 'Salir de la sala') : bot('atras', 'Cancelar')}</footer></section>`,
    pausa: () => `<section class="lado"><h1>${modo === 'sala' ? 'Menú' : 'Pausa'}</h1>${modo === 'sala' ? '<p>El partido sigue en marcha.</p>' : ''}${bot('atras', 'Seguir jugando', 'si')}${camara()}${bot('controles', 'Controles')}${bot('sal', modo === 'sala' ? 'Salir de la sala' : 'Salir')}</section>`,
    controles: () => `<section class="controles"><nav>${bot('atras', 'Volver')}<h1>Controles</h1></nav>${tabla()}</section>`,
    fin: () => { const [a, b] = M.m, mio = o.gente[o.yo[0]].eq, g = +(b > a); return `<section class="fin"><h1>${a === b ? 'Empate' : o.yo.length > 1 && o.gente[0].eq !== o.gente[1].eq ? 'Gana ' + esc(o.nom[g]) : g === mio ? (o.yo.length > 1 ? 'Habéis ganado' : 'Has ganado') : o.yo.length > 1 ? 'Habéis perdido' : 'Has perdido'}</h1><div class="res">${[0, 1].map(q => `<div style="--c:${COL[q]}"><strong>${M.m[q]}</strong><h2>${esc(o.nom[q])}</h2></div>`).join('')}</div><footer>${manda() ? bot('revancha', 'Revancha', 'si') + (modo === 'sala' ? bot('ala', 'Volver a la sala') : '') : '<p>Esperando a quien ha creado la sala…</p>'}${bot('sal', modo === 'sala' ? 'Salir de la sala' : 'Salir')}</footer></section>`; },
  };
  const lista = () => hueco[0] === 't' ? T.p : C().eq[hueco[0]].p;
  const datos = b => { const id = b.dataset.a.slice(5), F = FICHAS[id]; $('#datos').innerHTML = `<b>${esc(NOMBRE[id])}${F[27] ? ` <small>${(F[27] / 100).toFixed(2).replace('.', ',')} m · ${F[28]} kg</small>` : ''}</b><em>${puesto(id)} ${F[10]}</em>${['VEL', 'FÍS', 'DEF', 'TIR', 'PAS', 'REG', 'POR'].map((n, i) => `<span>${n}<i style="--v:${F[i]}%"></i>${F[i]}</span>`).join('')}`; };
  const pinta = foco => { // si no ha cambiado nada, no se toca; si ha cambiado, el foco se queda donde estaba
    const e = $('#menu'), h = H[pan](), a = document.activeElement?.dataset?.a; if (h === visto && !foco) return; const y = e.scrollTop; visto = h; e.innerHTML = h; e.className = pan; e.hidden = false; e.scrollTop = foco ? 0 : y; $('#marcador').hidden = pan !== 'pausa'; $('#gol').hidden = $('#saque').hidden = true;
    const n = $('#nombre'), c = $('#codigo'); if (n) n.value = CFG.nombre; if (c) c.value = codigo;
    const f = foco && foco !== true && e.querySelector(foco) || !foco && a && e.querySelector(`[data-a="${a}"]`) || (c && !codigo ? c : n && !CFG.nombre ? n : null) || e.querySelector('.si') || e.querySelector('[data-a="copia"]') || e.querySelector('button'); f?.focus({ preventScroll: true }); if (pan === 'elige') f?.scrollIntoView({ block: 'center' });
  };
  const parcha = () => { // al mover el foco: solo lo que lleva data-p, para no quitar de debajo la casilla que se está pulsando
    const h = H[pan](); if (h === visto) return; const t = document.createElement('template'); t.innerHTML = visto = h; for (const x of t.content.querySelectorAll('[data-p]')) { const y = $(`#menu [data-p="${x.dataset.p}"]`); if (y && y.outerHTML !== x.outerHTML) y.replaceWith(x); }
  };
  const focoEq = () => `[data-a="${S.p[S.q] ? `equipo:${S.q}:${S.k[S.q]}` : `liga:${S.q}:${S.l[S.q]}`}"]`
  const elegir = (q = 0) => { const E = C().eq; S = { q, p: [q ? 2 : 0, q], l: E.map(e => ligaDe(e.k)), k: E.map(e => e.k) }; abre('partido', focoEq()); };
  const abre = (p, foco = true) => { if (p !== pan) sub = null; pan = p; if (o) { Campo.sordo = true; Mandos.suelta(); } if (p !== 'inicio' && p !== 'unirse') msg = ''; pinta(foco); };
  const cierra = () => { pan = null; visto = ''; const e = $('#menu'); e.hidden = true; e.className = ''; e.innerHTML = ''; document.activeElement?.blur(); $('#marcador').hidden = false; Campo.sordo = false; Mandos.suelta(); Mandos.calla = true; };
  const inicio = m => { vez++; if (o) Campo.para(); o = M = null; modo = 'casa'; msg = m || ''; abre('inicio'); };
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
  let sm = '';
  const marca = v => { // unas 10 veces por segundo; solo toca la página si cambia algo
    if (!o || !v) return; if (M && v.m[0] + v.m[1] > M.m[0] + M.m[1] && !pan) { const g = $('#gol'); g.style.color = COL[+(v.m[1] > M.m[1])]; g.hidden = false; clearTimeout(tGol); tGol = setTimeout(() => { g.hidden = true; }, 1800); } M = v;
    const s = Math.max(0, Math.ceil(o.tope * 60 - v.t / 30)), h = `<b style="--c:${COL[0]}">${esc(o.sig[0])}</b><strong>${+v.m[0]}</strong><span>${o.tipo === 'goles' ? 'a ' + +o.tope : `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`}</span><strong>${+v.m[1]}</strong><b style="--c:${COL[1]}">${esc(o.sig[1])}</b>`; if (h !== sm) $('#marcador').innerHTML = sm = h;
    const q = $('#saque'), si = !!v.saco && !pan && !v.fin; if (q.hidden === si) { if (si) q.textContent = `Saque de centro: pulsa ${Mandos.tipo() === 'ps' ? PS.A : 'A'} (C en el teclado)`; q.hidden = !si; }
    if (v.fin && !acabado) { acabado = true; const x = o; setTimeout(() => { if (o !== x) return; if (modo === 'casa') Campo.para(); abre('fin'); }, 2500); } // se deja ver la última jugada
  };

  // ---------- botones ----------
  const quien = () => { const n = $('#nombre'); if (n) CFG.nombre = n.value.replace(/\s+/g, ' ').trim(); guarda(); if (!CFG.nombre) n?.focus(); return CFG.nombre; };
  const entra = c => { codigo = c; modo = 'sala'; carga = 'red'; msg = ''; abre('carga'); Red.entra(c, CFG.nombre); }, limpia = t => t.split('#').pop().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const reparte = () => { guarda(); if (modo === 'sala' && Red.rol === 'anfitrion') Red.cambia(reglas(CFG.sala)); };
  const A = {
    casa() { baja(); modo = 'casa'; dos = false; elegir(); }, dos() { baja(); modo = 'casa'; dos = true; elegir(); }, crear() { abre('crear'); }, unirse() { msg = ''; abre('unirse'); }, controles() { de = pan; abre('controles'); }, empieza, revancha: empieza,
    creaSala() { if (!quien()) return; baja(); codigo = ''; modo = 'sala'; carga = 'red'; abre('carga'); Red.crea(CFG.nombre); },
    entra() { const c = limpia($('#codigo').value); codigo = c; if (c.length !== 5) { msg = 'El código son 5 letras o números.'; CFG.nombre = $('#nombre').value.trim(); return pinta('#codigo'); } if (quien()) entra(c); },
    liga(q, i) { q = +q; const L = LIGAS[S.l[q] = +i][2].filter(cabe), k = C().eq[q].k; S.p[q] = 1; S.k[q] = L.includes(k) ? k : L[0]; pinta(focoEq()); },
    equipo(q, k) { q = +q; k = +k; const E = C().eq; if (E[q].k !== k) E[q] = ini(k, q); reparte(); S.k[q] = k; S.p[q] = 2; if (q) return vuelve(); S.q = 1; pinta(focoEq()); }, // el mismo equipo conserva los cambios de su alineación
    aliga(q) { S.q = +q; S.p[q] = 0; if (!+q) S.p[1] = 0; pinta(focoEq()); }, aequipo(q) { S.q = +q; S.p[q] = 1; if (!+q) S.p[1] = 0; pinta(focoEq()); }, equipos() { elegir(); },
    azar() { const r = L => L[Math.random() * L.length | 0]; if (pan === 'partido') { const q = S.q, k = r(LIGAS.flatMap(L => L[2].filter(cabe))); S.k[q] = k; S.l[q] = ligaDe(k); S.p[q] = 1; pinta(focoEq()); } else { C().pista = r(Object.keys(CALLES).filter(p => p !== C().pista)); reparte(); pinta(); } },
    abre(x) { sub = x === 'alineacion' ? null : x; pinta(x === 'alineacion' ? '[data-a="hueco:0:4"]' : '.panel [aria-pressed="true"]:not(:disabled)'); },
    pon(k, x) { if (k === 'forma') { T.f = +x; return pinta(); } if (k === 'zoom') { CFG.zoom = Campo.cerca = +x; guarda(); return pinta(); } if (k === 'son') { Son.pon(CFG.son = +x); guarda(); return pinta(); } if (k === 'dos') CFG.dos = +x; else C()[k] = k === 'tiempo' || k === 'goles' ? +x : x; reparte(); if (k === 'pista') { sub = null; pinta('[data-a="abre:recinto"]'); } else pinta(); },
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
  const vuelve = () => { const h = hueco; hueco = null; if (h?.[0] === 't') return abre('creador', `[data-a="hueco:${h.join(':')}"]`); abre(modo === 'sala' ? 'sala' : 'config', h ? `[data-a="hueco:${h.join(':')}"]` : true); };
  const atras = () => {
    Son.da('atras', .5); tSon = performance.now();
    if ((pan === 'config' || pan === 'sala') && (sub || document.activeElement?.closest('.panel'))) { const x = sub || 'alineacion'; sub = null; return pinta(`[data-a="abre:${x}"]`); } if (pan === 'config') return elegir(1);
    if (pan === 'partido') { if (S.p[S.q]) S.p[S.q]--; else if (S.q) { S.q = 0; S.p = [1, 0]; } else if (modo === 'sala') return vuelve(); else return inicio(); return pinta(focoEq()); }
    if (pan === 'pausa') sigue(); else if (pan === 'elige') vuelve(); else if (pan === 'creador') abre('mios', `[data-a="edita:${T.i}"]`); else if (pan === 'controles') abre(de, '[data-a="controles"]'); else if (pan === 'sala') $('[data-a="sal"]').focus(); else if (pan === 'fin') { if (modo === 'casa') A.sal(); }
    else if (pan === 'carga') { vez++; if (carga === 'red') { Red.sal(); inicio(); } else if (modo === 'casa') A.sal(); else if (carga === 'nucleo') abre('sala'); } else if (pan !== 'inicio') { sinHash(); inicio(); }
  };
  let tSon = 0; // al pulsar cambia el foco: que no suenen las dos cosas
  const pulsa = b => { if (!b || b.disabled) return; if (b.dataset.a !== 'atras') Son.da(b.dataset.a === 'sal' ? 'atras' : 'acepta', .5); tSon = performance.now(); if (b.href) { location.href = b.href; return; } const [a, ...x] = (b.dataset.a || '').split(':'); A[a]?.(...x); };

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
    if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) atras(); } else if (e.code === 'KeyX' && conAzar()) { if (!e.repeat) A.azar(); } else if (e.code === 'KeyP' && pan === 'pausa') { if (!e.repeat) sigue(); } else if (e.key.startsWith('Arrow') && !(txt && /Left|Right/.test(e.key))) { e.preventDefault(); ve(e.key); }
    else if (e.key === 'Enter' || e.key === ' ' && !txt) { e.preventDefault(); if (!e.repeat) pulsa(txt ? pan === 'elige' ? $('.rejilla button:not([hidden])') : $('#menu .si') : a?.closest?.('#menu') && a); } else if (pan === 'elige' && !txt && /^[\p{L}\d]$/u.test(e.key)) $('#busca').focus();
  }, true);
  const antes = {}, mira = t => { // el mando, una vez por fotograma
    requestAnimationFrame(mira); for (const g of Mandos.pads()) {
      const b = g.buttons.map(x => x.pressed), s = antes[g.index] ??= { b }, ya = i => b[i] && !s.b[i], start = ya(9), si = ya(0), no = ya(1); s.b = b; if (!document.hasFocus()) continue; if (!pan) { if (start) pausa(); continue; }
      if (si) { const a = document.activeElement; pulsa(a?.closest?.('#menu') && a.tagName !== 'INPUT' ? a : null); } else if (no || start && pan === 'pausa') atras(); else if (ya(2) && conAzar()) A.azar(); if (!pan) continue;
      const [x, y] = Mandos.palo(g.axes[0], g.axes[1]), d = b[15] || x > .6 ? 'ArrowRight' : b[14] || x < -.6 ? 'ArrowLeft' : b[13] || y > .6 ? 'ArrowDown' : b[12] || y < -.6 ? 'ArrowUp' : ''; if (d && (d !== s.d || t > s.t)) { s.t = t + (d !== s.d ? 380 : 110); ve(d); } s.d = d;
    }
  };

  globalThis.Menu = {
    get pantalla() { return pan; },
    init() {
      const m = $('#menu'); m.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { e.preventDefault(); pulsa(b); } });
      m.addEventListener('mouseover', e => { const b = e.target.closest(':is(.casillas, .men) button'); if (b && !b.disabled && b !== document.activeElement) b.focus({ preventScroll: true }); const r = pan === 'elige' && e.target.closest('.rejilla button'); if (r) datos(r); }); // como con el mando: lo señalado es lo elegido
      m.addEventListener('focusin', e => { if (performance.now() - tSon > 80) Son.da('mueve', .35); const [a, q, i] = (e.target.dataset.a || '').split(':'); if (a === 'pone') datos(e.target); if (pan !== 'partido' || !S || S.q !== +q) return; if (a === 'liga') S.l[q] = +i; else if (a === 'equipo') S.k[q] = +i; else return; parcha(); }); m.addEventListener('submit', e => e.preventDefault());
      m.addEventListener('input', e => { if (e.target.id === 'tn' || e.target.id === 'tg') { T[e.target.id === 'tn' ? 'n' : 'g'] = e.target.value; return parcha(); } if (e.target.id !== 'busca') return; const P = llano(e.target.value).split(/\s+/); let n = 0; for (const b of m.querySelectorAll('.rejilla button')) if (!(b.hidden = P[0] ? !P.every(p => b.dataset.t.includes(p)) : filtro && b.dataset.u !== filtro)) n++; $('#nadie').hidden = n > 0; $('.rejilla').scrollTop = 0; });
      for (const e of ['gamepadconnected', 'gamepaddisconnected']) addEventListener(e, () => { if (['controles', 'partido', 'config', 'sala'].includes(pan)) pinta(); else if (e === 'gamepaddisconnected' && modo === 'casa') pausa(); });
      addEventListener('blur', () => { if (modo === 'casa') pausa(); }); addEventListener('hashchange', () => { if (!Red.rol && !o) this.enlace(); });
      Campo.alMarcador = marca;
      Red.alCambiar = () => { if (!Red.codigo || !Red.rol) return; if (pan === 'carga' && carga === 'red') { modo = 'sala'; hueco = null; if (Red.rol === 'anfitrion') reparte(); abre('sala'); } else if (pan === 'sala') pinta(); };
      Red.alEmpezar = x => { vez++; modo = 'sala'; prepara(x); }; Red.alJugar = juega; Red.alVolver = () => { vez++; o = M = null; modo = 'sala'; hueco = null; abre('sala'); };
      Red.alFallo = t => { const entraba = pan === 'carga' && carga === 'red' && codigo; inicio(t); if (entraba) abre('unirse'); else sinHash(); };
      abre('inicio'); if (PC) baja(); /* en la web, solo cuando hace falta: quien se une a una sala no lo usa */ this.enlace(); requestAnimationFrame(mira);
    },
    va() { visto = ''; for (const e of document.querySelectorAll('[data-va]')) e.textContent = progreso(); const b = $('.barra i'); if (b) b.style.width = va * 100 + '%'; },
    enlace() { const c = limpia(location.hash); if (!location.hash || c.length !== 5) return; if (CFG.nombre) entra(c); else { codigo = c; abre('unirse'); } }, // …partido.html#CÓDIGO: directo a esa sala
  };
}
addEventListener('load', () => Menu.init());
