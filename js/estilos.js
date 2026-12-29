'use strict';
// ===== ESTILO de cada jugador, como en «Config. partido» del original =====
// La regla es la función 82cd45e8 de fifa.bin; herramientas/futbolistas/estilos.js la compara con la original ejecutada y saca los iconos del disco.
// Manda la característica más alta (si empatan, la primera de ORDEN). Si no es la de portero y entre ella y la más baja hay menos de 10 puntos: equilibrado. Si la más baja es el pase, el original mira la penúltima (4, el pase; quizá quisieron decir 3, el portero), así que casi nadie de campo sale equilibrado.
globalThis.Estilos = (() => {
  // clave y nombre de la lista PLAYER_STYLES del juego, en el orden de sus iconos (los textos del disco mezclan mayúsculas; aquí, igualadas)
  const E = [['equilibrado', 'Equilibrado'], ['regateador', 'Regateador'], ['rematador', 'Rematador'], ['artista', 'Artista del balón'], ['portero', 'Portero'], ['jugon', 'Jugón'], ['energico', 'Rematador enérgico'], ['destructor', 'El destructor'], ['esprinter', 'Esprínter'], ['central', 'Central']]
    .map(([clave, nombre], i) => ({ clave, nombre, img: `assets/estilos/${i}.png` }));
  const ORDEN = [1, 2, 5, 6, 4, 3, 0]; // físico, defensa, regate, portero, pase, tiro y velocidad, en su sitio de FICHAS
  const TRUCOS = [18, 28, 37, 42, 47]; // trucos de serie según la habilidad (FICHAS[24]). El artista del balón pide más de 75: en el original solo llega quien los desbloquea jugando
  const num = F => {
    const V = ORDEN.map((k, i) => [i, F[k]]).sort((a, b) => b[1] - a[1]), [k, v] = V[0]; if (!V.some(x => x[1])) return 0;
    if (k !== 3 && v - V[V[6][0] === 4 ? 5 : 6][1] < 10) return 0;
    return [7, 9, TRUCOS[F[24]] > 75 ? 3 : 1, 4, 5, F[1] > 85 ? 6 : 2, 8][k];
  };
  return { de: id => { const F = FICHAS[id]; return F ? E[num(F)] : null; }, num, E };
})();
