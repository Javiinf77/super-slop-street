'use strict';
// ===== MANDOS: teclado y mando (distribución Xbox) → el objeto «mando» del motor. Se lee una vez por tic =====
// La cámara siempre mira hacia −Z con +X a la derecha: derecha del joystick = +X del mundo y abajo = +Z, sin girar nada
const TECLAS = {
  KeyW: 'lu', KeyS: 'ld', KeyA: 'll', KeyD: 'lr', ArrowUp: 'ru', ArrowDown: 'rd', ArrowLeft: 'rl', ArrowRight: 'rr',
  ShiftLeft: 'RT', KeyQ: 'LT', IntlBackslash: 'LT', Space: 'RB', KeyE: 'LB', KeyC: 'A', KeyV: 'B', KeyF: 'X', KeyR: 'Y', Enter: 'R3',
};
const Mandos = {
  tec: new Set(), min: {}, // min: tics que aún cuenta una tecla ya soltada; así un toque muy corto no se pierde
  init() {
    addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (Juego.menu) { if (Juego.tecla(e.code)) e.preventDefault(); return; } if (TECLAS[e.code] || e.code === 'Tab') e.preventDefault(); if (e.repeat) return; if (['Escape', 'KeyP', 'Tab'].includes(e.code)) return Juego.abre('pausa'); if (e.code === 'KeyM') return Juego.abre(Juego.P ? 'pausa' : 'elige'); this.tec.add(e.code); this.min[e.code] = 3; });
    addEventListener('keyup', e => this.tec.delete(e.code)); addEventListener('blur', () => { this.suelta(); Juego.abre('pausa'); });
    addEventListener('gamepaddisconnected', () => Juego.abre('pausa'));
  },
  suelta() { this.tec.clear(); this.min = {}; },
  pads() { return [...navigator.getGamepads()].filter(g => g && g.connected && g.axes.length > 3 && g.buttons.length > 15); },
  tipo() { const g = this.pads()[0]; return !g ? '' : /054c|sony|dual(sense|shock)|playstation/i.test(g.id) ? 'ps' : 'xbox'; },
  // zona muerta radial: dentro, nada; fuera, de 0 a 1 sin salto
  palo(x, y) { const m = Math.hypot(x, y), k = m < .2 ? 0 : Math.min(1, (m - .2) / .72) / m; return [x * k, y * k]; },
  // con dos personas: dos mandos, o el mando para la primera y el teclado para la segunda
  dos() { const L = this.pads(); if (L.length > 1) return [this.lee(L[0], false), this.lee(L[1], false)]; return L.length ? [this.lee(L[0], false), this.lee(null)] : [this.lee(null), {}]; },
  lee(g = this.pads()[0], teclas = true) {
    const o = { lx: 0, ly: 0, rx: 0, ry: 0, LT: 0, RT: 0, LB: false, RB: false, A: false, B: false, X: false, Y: false, R3: false }, k = {};
    if (teclas) for (const c in TECLAS) { if (this.tec.has(c) || this.min[c] > 0) k[TECLAS[c]] = true; if (this.min[c] > 0) this.min[c]--; }
    for (const p of ['l', 'r']) { const x = !!k[p + 'r'] - !!k[p + 'l'], y = !!k[p + 'd'] - !!k[p + 'u'], m = Math.hypot(x, y) || 1; o[p + 'x'] = x / m; o[p + 'y'] = y / m; }
    for (const b of ['LB', 'RB', 'A', 'B', 'X', 'Y', 'R3']) o[b] = !!k[b]; o.LT = +!!k.LT; o.RT = +!!k.RT;
    if (g) {
      const [lx, ly] = this.palo(g.axes[0], g.axes[1]), [rx, ry] = this.palo(g.axes[2], g.axes[3]), b = i => g.buttons[i].pressed; if (lx || ly) { o.lx = lx; o.ly = ly; } if (rx || ry) { o.rx = rx; o.ry = ry; }
      o.LT = Math.max(o.LT, g.buttons[6].value); o.RT = Math.max(o.RT, g.buttons[7].value); [['A', 0], ['B', 1], ['X', 2], ['Y', 3], ['LB', 4], ['RB', 5], ['R3', 11]].forEach(([n, i]) => { o[n] ||= b(i); });
    }
    if (this.calla) { if (o.A || o.B || o.X || o.Y || o.R3) o.A = o.B = o.X = o.Y = o.R3 = false; else if (teclas || this.pads().length > 1) this.calla = false; } // el botón que cerró el menú no cuenta hasta que se suelta
    return o;
  },
  // menús y pausa con el mando: se llama una vez por fotograma
  menus(ahora) {
    const g = this.pads()[0]; if (!g) return; const b = g.buttons.map(x => x.pressed), w = this.antes || b, ya = i => b[i] && !w[i]; this.antes = b;
    if (!Juego.menu) { if (ya(9)) Juego.abre('pausa'); else if (ya(8)) Juego.abre(Juego.P ? 'pausa' : 'elige'); return; }
    if (ya(0)) document.activeElement?.click(); else if (ya(1) || ya(9)) Juego.tecla('Escape');
    const [x, y] = this.palo(g.axes[0], g.axes[1]), d = b[15] || x > .6 ? 'ArrowRight' : b[14] || x < -.6 ? 'ArrowLeft' : b[13] || y > .6 ? 'ArrowDown' : b[12] || y < -.6 ? 'ArrowUp' : ''; if (d && (d !== this.dir || ahora > this.rep)) { this.rep = ahora + (d !== this.dir ? 380 : 110); Juego.tecla(d); } this.dir = d;
  },
};
