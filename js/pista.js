'use strict';
// ===== PISTA: medidas en metros nuestros (pies del juego × PIE). Porterías en x = ±L, bandas en z = ±W. Sin DOM ni three: la usan el motor y la pantalla =====
// Largo, ancho y pared: localizadores «net_locator», «pitch_locator» y «wall_collision_locator» de los estadios del disco (en cm).
// Es la medida de la mayoría de pistas grandes de 5 contra 5 (1010, 1016, 1046, 1047, 1051, 1129: ±1 %), con la línea de gol pegada a la pared. En la 1003 y la 1022 la portería queda 1 m por delante.
const PIE = .2945, PISTA = {
  L: 1920 / 30.48 * PIE, W: 1230 / 30.48 * PIE, // media longitud (63 pies) y media anchura (40,4 pies). DEL JUEGO
  pared: 364 / 30.48 * PIE, // altura de la pared: 12 pies en París, Ámsterdam y Z5 (en otras, de 4 a 13). DEL JUEGO
  porW: 7.5 * PIE, porH: 5 * PIE, porD: 3 * PIE, // portería 15 × 5 pies, fondo 3 (streetdefault.ini)
  areaW: 22.5 * PIE, areaL: 18 * PIE, penalti: 18 * PIE, circulo: 15 * PIE, // streetdefault.ini
  balon: .365 * PIE, g: 32.2 * PIE / 3600, // radio (m) y gravedad (m por tic²)
};
// Cada pista del disco tiene su medida: PISTA.pon({ L, W, X, pared }) la cambia; sin nada, la de 5 contra 5. X = pared del fondo; en varias queda 1,2 m por detrás de la portería. Quien copia las medidas lo hace con PISTA.usa
PISTA.X = PISTA.L; PISTA.oyen = []; { const { L, W, X, pared, porW, porH } = PISTA; PISTA.base = { L, W, X, pared, porW, porH }; PISTA.pon = m => { Object.assign(PISTA, PISTA.base, m); for (const f of PISTA.oyen) f(); }; }
// las del rey de la pista se juegan a su tamaño y con su miniportería; las demás, con la medida de la copia del núcleo. → lo que se le da a PISTA.pon
PISTA.suya = (id, D) => /^(1316|1322|1323)_/.test(id) && D.med ? { ...D.med, porW: D.por[0], porH: D.por[1] } : undefined;
PISTA.usa = f => { PISTA.oyen.push(f); f(); };
