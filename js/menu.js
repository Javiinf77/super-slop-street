'use strict';
// ===== MENÚ del partido con el código original: inicio, equipos, salas, marcador, pausa y final. Es también el de la página pública =====
// Dibuja y juega Campo (js/campo.js); las salas son de Red (js/red.js). Aquí, nada sacado del disco: solo CSS y las caras de assets/caras
{
  const $ = s => document.querySelector(s), CLAVE = 'superslopstreet-partido', esc = t => String(t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const CALLES = { '1010_3': 'Bajo el puente', '1046_1': 'París', '1047_1': 'Venecia', '1051_1': 'Ámsterdam', '1048_4': 'Barcelona', '1121_3': 'Berlín', '1054_1': 'Río', '1000_3': 'Tokio', '1005_1': 'Dubái', '1034_1': 'El Hangar', '1129_1': 'EA Sports' }, ZOOM = [[.85, 'Lejos'], [1, 'Normal'], [1.2, 'Cerca'], [1.35, 'Muy cerca']], TIPOS = { tiempo: ['Por tiempo', [2, 4, 6, 10], n => n + ' min'], goles: ['Por goles', [1, 3, 5, 10], n => n === 1 ? '1 gol' : n + ' goles'] }, ROL = ['Cierre', 'Banda', 'Banda', 'Punta', 'Portero'];
  const COL = Campo.COL || ['#ffe23d', '#ff4fa8'], NOMBRE = Object.fromEntries(PLANTEL), CLUB = typeof NBA === 'undefined' ? {} : { ...NBA }; if (typeof FUTBOL !== 'undefined') for (const [n, , J] of Object.values(FUTBOL)) for (const id in J) CLUB[id] = n; // los futbolistas, fuera de las salas: habría que mandar sus huesos
  const PC = location.protocol === 'file:'; let hay = typeof Nucleo !== 'undefined', nucleo = null, va = 0; // PC: abierto con doble clic, no desde la web · va: cuánto se ha cargado, de 0 a 1

  // ---------- lo elegido: un ajuste para jugar aquí y otro para las salas ----------
  const ini = k => ({ k, p: [...EQUIPOS[k][2]] }), nuevo = () => ({ eq: [ini(0), ini(5)], pista: '1010_3', tipo: 'tiempo', tiempo: 4, goles: 3 }), CFG = { casa: nuevo(), sala: nuevo(), dos: 1, zoom: 1, nombre: '' };
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE)) || {}, vale = (c, sala) => c && c.eq?.length === 2 && c.eq.every(e => EQUIPOS[e.k] && !(sala && FUTBOL[EQUIPOS[e.k][3]]) && e.p?.length === 5 && new Set(e.p).size === 5 && e.p.every(id => NOMBRE[id] && !(sala && !Red.vale(id)))) && CALLES[c.pista] && TIPOS[c.tipo] && TIPOS.tiempo[1].includes(c.tiempo) && TIPOS.goles[1].includes(c.goles);
    for (const m of ['casa', 'sala']) if (vale(d[m], m === 'sala')) CFG[m] = d[m]; CFG.dos = d.dos === 0 ? 0 : 1; if (ZOOM.some(z => z[0] === d.zoom)) CFG.zoom = d.zoom; CFG.nombre = String(d.nombre || '').slice(0, 14);
  } catch {}
  Campo.cerca = CFG.zoom;
  const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(CFG)); } catch {} };
  const reglas = c => ({ eqs: c.eq.map(e => [...e.p]), nom: c.eq.map(e => EQUIPOS[e.k][0]), sig: c.eq.map(e => EQUIPOS[e.k][1]), pista: c.pista, tipo: c.tipo, tope: c[c.tipo] });

  // ---------- estado ----------
  let pan = null, modo = 'casa', dos = false, msg = '', codigo = '', hueco = null, de = '', carga = '', vez = 0; // pan: pantalla (null = jugando) · hueco: [equipo, puesto] que se cambia · de: a dónde vuelve «Controles» · vez: para olvidar lo que se cancela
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
  const mitad = (R, q, cab, toca) => `<div class="mitad q${q}" style="--c:${COL[q]}">${cab}<div class="suelo">${R.eqs[q].map((id, i) => `<${toca ? `button data-a="hueco:${q}:${i}"` : 'div'} class="j p${i}">${cara(id)}<b>${esc(NOMBRE[id] || '')}</b><small>${ROL[i]}</small></${toca ? 'button' : 'div'}>`).join('')}</div></div>`;
  const pistaEq = (R, gente) => `<section class="pista">${[0, 1].map(q => mitad(R, q, `<header>${manda() ? `<button data-a="eq:${q}:-1" aria-label="Equipo anterior">‹</button>` : ''}<h2>${esc(R.nom[q])}</h2>${manda() ? `<button data-a="eq:${q}:1" aria-label="Equipo siguiente">›</button>` : ''}<p>${gente(q)}</p></header>`, manda())).join('')}</section>`;
  const fila = (t, k, L, v, si = manda()) => `<div class="fila" role="group" aria-label="${t}"><span>${t}</span>${L.map(([x, n]) => `<button data-a="pon:${k}:${x}" aria-pressed="${x === v}"${si ? '' : ' disabled'}>${n}</button>`).join('')}</div>`;
  const camara = () => fila('Cámara', 'zoom', ZOOM, CFG.zoom, true); // de cada persona: también en la sala de otro
  const opciones = R => fila('Pista', 'pista', Object.entries(CALLES), R.pista) + fila('Partido', 'tipo', Object.entries(TIPOS).map(([k, t]) => [k, t[0]]), R.tipo) + fila(R.tipo === 'goles' ? 'Hasta' : 'Dura', R.tipo === 'goles' ? 'goles' : 'tiempo', (TIPOS[R.tipo] || TIPOS.tiempo)[1].map(n => [n, (TIPOS[R.tipo] || TIPOS.tiempo)[2](n)]), R.tope) + camara();
  const progreso = () => nucleo && va < 1 ? `Preparando el partido: ${Math.round(va * 100)} %` : '', avisoMsg = () => msg ? `<p class="mal" role="alert">${esc(msg)}</p>` : '';
  const campoNombre = '<label>Tu nombre<input id="nombre" maxlength="14" autocomplete="nickname" spellcheck="false"></label>';

  // ---------- pantallas ----------
  const H = {
    inicio: () => `<section class="inicio"><div class="lista"><h1>Super Slop <b>Street</b></h1>${avisoMsg()}${hay ? bot('casa', 'Jugar', 'si') + bot('dos', 'Dos personas en este PC') + bot('crear', 'Crear sala') : ''}${bot('unirse', 'Unirse a una sala', hay ? '' : 'si')}${bot('controles', 'Controles')}<p data-va>${progreso()}</p>${PC ? '<a href="index.html">Motor anterior</a>' : ''}</div>${mitad(reglas(CFG.casa), 0, '', false)}</section>`,
    crear: () => `<form class="caja"><h1>Crear sala</h1><p>Hasta cuatro personas. Los puestos libres los lleva la máquina.</p>${campoNombre}<footer>${bot('creaSala', 'Crear sala', 'si')}${bot('atras', 'Volver')}</footer></form>`,
    unirse: () => `<form class="caja"><h1>Unirse a una sala</h1>${avisoMsg()}<label>Código<input id="codigo" maxlength="80" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="5 letras"></label>${campoNombre}<footer>${bot('entra', 'Entrar', 'si')}${bot('atras', 'Volver')}</footer></form>`,
    partido: () => { const R = reglas(CFG.casa); return `<section class="monta"><nav>${bot('atras', 'Volver')}<h1>${dos ? 'Dos personas' : 'Partido'}</h1><p>${dos ? conQue() : 'Pulsa una cara para cambiar de jugador.'}</p></nav>${pistaEq(R, q => dos ? ['Primera persona', 'Segunda persona'].filter((_, i) => (i ? CFG.dos : 0) === q).join(' y ') || 'La máquina' : q ? 'La máquina' : 'Tu equipo')}<footer><div>${dos ? fila('Segunda persona', 'dos', [[1, 'Rival'], [0, 'Compañera']], CFG.dos) : ''}${opciones(R)}</div><button data-a="empieza" class="si">Empezar<small data-va>${progreso()}</small></button></footer></section>`; },
    sala: () => { const R = manda() ? reglas(CFG.sala) : Red.R, yo = Red.P.find(p => p.id === Red.id); return `<section class="monta"><nav>${bot('sal', 'Salir')}<h1>Sala <b class="codigo">${esc(Red.codigo)}</b></h1>${bot('copia', 'Copiar enlace')}<p>${Red.P.length} de 4 personas. El resto, la máquina.</p></nav>${pistaEq(R, q => Red.P.filter(p => p.eq === q).map(p => `<span${p === yo ? ' class="yo"' : ''}>${esc(p.n)}</span>`).join('') + (yo && yo.eq !== q ? `<button data-a="mio:${q}">Pasar a este equipo</button>` : ''))}<footer><div>${opciones(R)}</div>${manda() ? `<button data-a="empieza" class="si">Empezar<small data-va>${progreso()}</small></button>` : `<p>${Red.partido ? 'Hay un partido en marcha. Entras en el siguiente.' : 'Empieza quien ha creado la sala.'}</p>`}</footer></section>`; },
    elige: () => { const [q, i] = hueco, e = C().eq[q]; return `<section class="elige"><nav>${bot('atras', 'Volver')}<h1>${ROL[i]} de ${EQUIPOS[e.k][0]}</h1><input id="busca" type="search" placeholder="Buscar" aria-label="Buscar un jugador" autocomplete="off" spellcheck="false"></nav><div class="rejilla">${PLANTEL.filter(([id]) => modo === 'casa' || Red.vale(id)).map(([id, n]) => { const j = e.p.indexOf(id); return `<button data-a="pone:${id}" data-t="${esc(llano(n + ' ' + (CLUB[id] || '')))}"${j < 0 ? '' : ' class="ya"'}><img alt="" loading="lazy" src="${Carga.en(id)}/caras/${id}.webp"><b>${n}</b><small>${j < 0 ? CLUB[id] || '' : ROL[j]}</small></button>`; }).join('')}<p id="nadie" hidden>Nadie se llama así.</p></div></section>`; },
    carga: () => `<section class="caja"><h1>${carga === 'red' ? 'Conectando' : 'Cargando'}</h1><p>${carga === 'red' ? 'Buscando la sala…' : carga === 'nucleo' ? `<span data-va>${progreso()}</span>` : 'Trayendo la pista y los jugadores…'}</p><div class="barra"${carga === 'nucleo' ? '' : ' hidden'}><i style="width:${va * 100}%"></i></div><footer>${modo === 'sala' && carga === 'campo' ? bot('sal', 'Salir de la sala') : bot('atras', 'Cancelar')}</footer></section>`,
    pausa: () => `<section class="lado"><h1>${modo === 'sala' ? 'Menú' : 'Pausa'}</h1>${modo === 'sala' ? '<p>El partido sigue en marcha.</p>' : ''}${bot('atras', 'Seguir jugando', 'si')}${camara()}${bot('controles', 'Controles')}${bot('sal', modo === 'sala' ? 'Salir de la sala' : 'Salir')}</section>`,
    controles: () => `<section class="controles"><nav>${bot('atras', 'Volver')}<h1>Controles</h1></nav>${tabla()}</section>`,
    fin: () => { const [a, b] = M.m, mio = o.gente[o.yo[0]].eq, g = +(b > a); return `<section class="fin"><h1>${a === b ? 'Empate' : o.yo.length > 1 && o.gente[0].eq !== o.gente[1].eq ? 'Gana ' + esc(o.nom[g]) : g === mio ? (o.yo.length > 1 ? 'Habéis ganado' : 'Has ganado') : o.yo.length > 1 ? 'Habéis perdido' : 'Has perdido'}</h1><div class="res">${[0, 1].map(q => `<div style="--c:${COL[q]}"><strong>${M.m[q]}</strong><h2>${esc(o.nom[q])}</h2></div>`).join('')}</div><footer>${manda() ? bot('revancha', 'Revancha', 'si') + (modo === 'sala' ? bot('ala', 'Volver a la sala') : '') : '<p>Esperando a quien ha creado la sala…</p>'}${bot('sal', modo === 'sala' ? 'Salir de la sala' : 'Salir')}</footer></section>`; },
  };
  const pinta = foco => { // si no ha cambiado nada, no se toca; si ha cambiado, el foco se queda donde estaba
    const e = $('#menu'), h = H[pan](), a = document.activeElement?.dataset?.a; if (h === visto && !foco) return; const y = e.scrollTop; visto = h; e.innerHTML = h; e.className = pan; e.hidden = false; e.scrollTop = foco ? 0 : y; $('#marcador').hidden = pan !== 'pausa'; $('#gol').hidden = $('#saque').hidden = true;
    const n = $('#nombre'), c = $('#codigo'); if (n) n.value = CFG.nombre; if (c) c.value = codigo;
    const f = foco && foco !== true && e.querySelector(foco) || !foco && a && e.querySelector(`[data-a="${a}"]`) || (c && !codigo ? c : n && !CFG.nombre ? n : null) || e.querySelector('.si') || e.querySelector('[data-a="copia"]') || e.querySelector('button'); f?.focus({ preventScroll: true }); if (pan === 'elige') f?.scrollIntoView({ block: 'center' });
  };
  const abre = (p, foco = true) => { pan = p; if (o) { Campo.sordo = true; Mandos.suelta(); } if (p !== 'inicio' && p !== 'unirse') msg = ''; pinta(foco); };
  const cierra = () => { pan = null; visto = ''; const e = $('#menu'); e.hidden = true; e.innerHTML = ''; document.activeElement?.blur(); $('#marcador').hidden = false; Campo.sordo = false; Mandos.suelta(); Mandos.calla = true; };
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
    casa() { baja(); modo = 'casa'; dos = false; abre('partido'); }, dos() { baja(); modo = 'casa'; dos = true; abre('partido'); }, crear() { abre('crear'); }, unirse() { msg = ''; abre('unirse'); }, controles() { de = pan; abre('controles'); }, empieza, revancha: empieza,
    creaSala() { if (!quien()) return; baja(); codigo = ''; modo = 'sala'; carga = 'red'; abre('carga'); Red.crea(CFG.nombre); },
    entra() { const c = limpia($('#codigo').value); codigo = c; if (c.length !== 5) { msg = 'El código son 5 letras o números.'; CFG.nombre = $('#nombre').value.trim(); return pinta('#codigo'); } if (quien()) entra(c); },
    eq(q, d) { const E = C().eq, n = EQUIPOS.length; let k = E[q].k; do k = (k + +d + n) % n; while (k === E[1 - q].k || modo === 'sala' && FUTBOL[EQUIPOS[k][3]]); E[q] = ini(k); reparte(); pinta(); },
    pon(k, x) { if (k === 'zoom') { CFG.zoom = Campo.cerca = +x; guarda(); return pinta(); } if (k === 'dos') CFG.dos = +x; else C()[k] = k === 'tiempo' || k === 'goles' ? +x : x; reparte(); pinta(); },
    hueco(q, i) { hueco = [+q, +i]; abre('elige', `[data-a="pone:${C().eq[q].p[i]}"]`); },
    pone(id) { const [q, i] = hueco, p = C().eq[q].p, j = p.indexOf(id); if (j >= 0) p[j] = p[i]; p[i] = id; reparte(); vuelve(); }, // si ya estaba en el equipo, se cambian el puesto: nadie sale dos veces
    mio(q) { Red.equipo(+q); }, ala() { Red.ala(); },
    async copia() { const t = (Red.WEB || '') + '#' + Red.codigo, b = $('[data-a="copia"]'); try { await navigator.clipboard.writeText(t); } catch { const x = document.createElement('textarea'); x.value = t; document.body.append(x); x.select(); document.execCommand('copy'); x.remove(); b?.focus(); } if (b) { b.textContent = 'Enlace copiado'; setTimeout(() => { b.textContent = 'Copiar enlace'; }, 1600); } },
    sal() { if (modo === 'sala') { Red.sal(); sinHash(); return inicio(); } vez++; o = null; Campo.para(); abre('partido'); },
    atras() { atras(); },
  };
  const vuelve = () => abre(modo === 'sala' ? 'sala' : 'partido', hueco ? `[data-a="hueco:${hueco.join(':')}"]` : true);
  const atras = () => {
    if (pan === 'pausa') sigue(); else if (pan === 'elige') vuelve(); else if (pan === 'controles') abre(de, '[data-a="controles"]'); else if (pan === 'sala') $('[data-a="sal"]').focus(); else if (pan === 'fin') { if (modo === 'casa') A.sal(); }
    else if (pan === 'carga') { vez++; if (carga === 'red') { Red.sal(); inicio(); } else if (modo === 'casa') A.sal(); else if (carga === 'nucleo') abre('sala'); } else if (pan !== 'inicio') { sinHash(); inicio(); }
  };
  const pulsa = b => { if (!b || b.disabled) return; if (b.href) { location.href = b.href; return; } const [a, ...x] = (b.dataset.a || '').split(':'); A[a]?.(...x); };

  // ---------- teclado y mando ----------
  const ve = c => { // al botón más cercano en esa dirección
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[c], L = [...document.querySelectorAll('#menu :is(button, input, a)')].filter(e => !e.disabled && e.offsetParent), a = document.activeElement; if (!L.length) return; if (!L.includes(a)) return L[0].focus();
    const A = a.getBoundingClientRect(), hor = !!d[0], s = d[0] + d[1]; let mejor, bs = 1e9; for (const b of L) { const B = b.getBoundingClientRect(), dx = B.x + B.width / 2 - A.x - A.width / 2, dy = B.y + B.height / 2 - A.y - A.height / 2, m = (hor ? dx : dy) * s, sep = hor ? Math.max(0, B.top - A.bottom, A.top - B.bottom) : Math.max(0, B.left - A.right, A.left - B.right); if (b === a || m < 6) continue; const p = m + sep * 3 + Math.abs(hor ? dy : dx) * .3; if (p < bs) { bs = p; mejor = b; } }
    if (mejor) { mejor.focus({ preventScroll: true }); mejor.scrollIntoView({ block: 'nearest' }); }
  };
  addEventListener('keydown', e => { // va antes que el de Campo: con un menú abierto no le llega ninguna tecla
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (!pan) { if (o && (e.code === 'Escape' || e.code === 'KeyP')) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) pausa(); } return; }
    e.stopImmediatePropagation(); const a = document.activeElement, txt = a?.tagName === 'INPUT';
    if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) atras(); } else if (e.code === 'KeyP' && pan === 'pausa') { if (!e.repeat) sigue(); } else if (e.key.startsWith('Arrow') && !(txt && /Left|Right/.test(e.key))) { e.preventDefault(); ve(e.key); }
    else if (e.key === 'Enter' || e.key === ' ' && !txt) { e.preventDefault(); if (!e.repeat) pulsa(txt ? pan === 'elige' ? $('.rejilla button:not([hidden])') : $('#menu .si') : a?.closest?.('#menu') && a); } else if (pan === 'elige' && !txt && /^[\p{L}\d]$/u.test(e.key)) $('#busca').focus();
  }, true);
  const antes = {}, mira = t => { // el mando, una vez por fotograma
    requestAnimationFrame(mira); for (const g of Mandos.pads()) {
      const b = g.buttons.map(x => x.pressed), s = antes[g.index] ??= { b }, ya = i => b[i] && !s.b[i], start = ya(9), si = ya(0), no = ya(1); s.b = b; if (!document.hasFocus()) continue; if (!pan) { if (start) pausa(); continue; }
      if (si) { const a = document.activeElement; pulsa(a?.closest?.('#menu') && a.tagName !== 'INPUT' ? a : null); } else if (no || start && pan === 'pausa') atras(); if (!pan) continue;
      const [x, y] = Mandos.palo(g.axes[0], g.axes[1]), d = b[15] || x > .6 ? 'ArrowRight' : b[14] || x < -.6 ? 'ArrowLeft' : b[13] || y > .6 ? 'ArrowDown' : b[12] || y < -.6 ? 'ArrowUp' : ''; if (d && (d !== s.d || t > s.t)) { s.t = t + (d !== s.d ? 380 : 110); ve(d); } s.d = d;
    }
  };

  globalThis.Menu = {
    get pantalla() { return pan; },
    init() {
      const m = $('#menu'); m.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); pulsa(b); } }); m.addEventListener('submit', e => e.preventDefault());
      m.addEventListener('input', e => { if (e.target.id !== 'busca') return; const P = llano(e.target.value).split(/\s+/); let n = 0; for (const b of m.querySelectorAll('.rejilla button')) if (!(b.hidden = !P.every(p => b.dataset.t.includes(p)))) n++; $('#nadie').hidden = n > 0; $('.rejilla').scrollTop = 0; });
      for (const e of ['gamepadconnected', 'gamepaddisconnected']) addEventListener(e, () => { if (pan === 'controles' || pan === 'partido') pinta(); else if (e === 'gamepaddisconnected' && modo === 'casa') pausa(); });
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
