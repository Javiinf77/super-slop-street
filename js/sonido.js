'use strict';
// ===== SONIDO: las muestras del juego (assets/sonidos.js), con lo que pasa en el partido =====
// DEL JUEGO: las muestras y cuándo pasa casi todo (js/nucleo.js lee los sucesos que apunta el propio juego). APROX: qué muestra toca en cada suceso, los volúmenes, los pasos y el silbato
const Son = {
  c: null, B: {}, U: {}, A: {}, si: true, calle: '',
  init() { // el navegador solo deja sonar después de una pulsación
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; }
    const c = this.c = new AudioContext(), e = document.createElement('script'); this.sale = c.createGain(); this.sale.gain.value = +this.si; this.sale.connect(this.out = c.createDynamicsCompressor()); this.out.connect(c.destination);
    e.src = 'assets/sonidos.js'; e.onload = () => { e.remove(); for (const k in SONIDOS) SONIDOS[k].forEach((s, i) => { SONIDOS[k][i] = null; c.decodeAudioData(Uint8Array.from(atob(s), x => x.charCodeAt(0)).buffer).then(b => { (this.B[k] ??= [])[i] = b; }).catch(() => {}); }); }; e.onerror = () => e.remove(); document.head.append(e);
  },
  pon(si) { this.si = !!si; if (this.c) this.sale.gain.setTargetAtTime(+this.si, this.c.currentTime, .03); },
  da(k, v, gente) { // una muestra al azar, sin repetir la última. El público no se pisa a sí mismo
    const c = this.c, L = this.B[k]?.filter(Boolean), U = this.U; if (!L?.length || !this.si || v < .02 || c.state !== 'running') return; if (gente && c.currentTime < (U[k + 't'] || 0)) return; let i = Math.random() * L.length | 0; if (i === U[k]) i = (i + 1) % L.length; U[k] = i;
    const s = c.createBufferSource(), g = c.createGain(); s.buffer = L[i]; if (gente) U[k + 't'] = c.currentTime + 2; else s.playbackRate.value = .95 + Math.random() * .1; g.gain.value = v; s.connect(g).connect(this.sale); s.start();
  },
  fondo(p) { // bucles: la calle de la pista y el murmullo, que crece con el peligro (0 a 1); -1 = callados
    const c = this.c; if (!c) return; const calle = 'calle' + this.calle, Q = p < 0 ? {} : { [calle]: { 1046: 1, 1047: 1, 1010: .7 }[this.calle] || .3, gente: .14 + .3 * p };
    for (const k in Q) if (!this.A[k] && this.B[k]?.[0]) { const s = c.createBufferSource(), g = this.A[k] = c.createGain(); g.gain.value = 0; s.buffer = this.B[k][0]; s.loop = true; s.connect(g).connect(this.sale); s.start(); }
    for (const k in this.A) this.A[k].gain.setTargetAtTime(Q[k] || 0, c.currentTime, p < 0 ? .15 : .8);
  },
  // k: fuerza de 0 a 1. El público, según la tabla del juego (crowdevents.xml): poste = uy y aplauso, parada = uy y aplauso, jugada vistosa = vítores…
  Q: {
    toque: k => [['toque', .3 + .4 * k]], pase: k => [['pase', .4 + .5 * k]], tiro: k => [['tiro', .55 + .45 * k]], bote: k => [['bote', .15 + .6 * k]], pared: k => [[PISTA.pared > 1.5 ? 'pared' : 'valla', .25 + .7 * k]], cuerpo: k => [['cuerpo', .2 + .5 * k]], entrada: () => [['roce', .4]], robo: () => [['robo', .5], ['vitor', .35, 1]],
    poste: () => [['poste', .8], ['uyAlto', .7, 1], ['aplausoAlto', .35, 1]], parada: () => [['cuerpo', .8], ['uy', .7, 1], ['aplausoAlto', .5, 1]], fuera: () => [['uy', .6, 1]], regate: k => k ? [['vitorAlto', .7, 1], ['aplauso', .7, 1]] : [['vitor', .5, 1]], gol: () => [['red', .8], ['vitorAlto', .9, 1], ['aplausoAlto', .8, 1]], pita: () => [['pita', .4]], final: () => [['final', .45], ['vitorAlto', .9, 1], ['aplausoAlto', .8, 1]],
  },
  pasa(q, k = 0) { for (const a of this.Q[q](k)) this.da(...a); },
};
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => Son.init(), true);
addEventListener('gamepadconnected', () => Son.init());
