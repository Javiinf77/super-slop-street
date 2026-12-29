'use strict';
// ===== EQUIPACIONES: las de cada equipo real, del disco. Los datos los escribe herramientas\futbolistas\equipaciones.js; cada una está en assets/equipaciones y se trae la primera vez que hace falta =====
// EQUIPACIONES[equipo][k] = { clave, nombre, foto }: k es el número que se manda por la red; 0 = la de siempre · DORSALES[modelo] = [dorsal, nombre]. Los porteros no están: el juego les da una sola
// <datos>
const EQUIPACIONES = {
  bar: [{"clave":"local","nombre":"Local","foto":"assets/equipaciones/bar_0.webp"},{"clave":"visitante","nombre":"Visitante","foto":"assets/equipaciones/bar_1.webp"}],
  rma: [{"clave":"local","nombre":"Local","foto":"assets/equipaciones/rma_0.webp"},{"clave":"visitante","nombre":"Visitante","foto":"assets/equipaciones/rma_1.webp"}],
  mci: [{"clave":"local","nombre":"Local","foto":"assets/equipaciones/mci_0.webp"},{"clave":"visitante","nombre":"Visitante","foto":"assets/equipaciones/mci_1.webp"}],
  bay: [{"clave":"local","nombre":"Local","foto":"assets/equipaciones/bay_0.webp"},{"clave":"visitante","nombre":"Visitante","foto":"assets/equipaciones/bay_1.webp"}],
  che: [{"clave":"local","nombre":"Local","foto":"assets/equipaciones/che_0.webp"},{"clave":"visitante","nombre":"Visitante","foto":"assets/equipaciones/che_1.webp"}],
  liv: [{"clave":"local","nombre":"Local","foto":"assets/equipaciones/liv_0.webp"},{"clave":"visitante","nombre":"Visitante","foto":"assets/equipaciones/liv_1.webp"}],
  mil: [{"clave":"local","nombre":"Local","foto":"assets/equipaciones/mil_0.webp"},{"clave":"visitante","nombre":"Visitante","foto":"assets/equipaciones/mil_1.webp"}],
  int: [{"clave":"local","nombre":"Local","foto":"assets/equipaciones/int_0.webp"},{"clave":"visitante","nombre":"Visitante","foto":"assets/equipaciones/int_1.webp"}],
  juv: [{"clave":"local","nombre":"Local","foto":"assets/equipaciones/juv_0.webp"},{"clave":"visitante","nombre":"Visitante","foto":"assets/equipaciones/juv_1.webp"}],
  esp: [{"clave":"local","nombre":"Local","foto":"assets/equipaciones/esp_0.webp"},{"clave":"visitante","nombre":"Visitante","foto":"assets/equipaciones/esp_1.webp"}],
  bra: [{"clave":"local","nombre":"Local","foto":"assets/equipaciones/bra_0.webp"},{"clave":"visitante","nombre":"Visitante","foto":"assets/equipaciones/bra_1.webp"}],
  ley: [{"clave":"local","nombre":"Local","foto":"assets/equipaciones/ley_0.webp"},{"clave":"visitante","nombre":"Visitante","foto":"assets/equipaciones/ley_1.webp"}],
};
const DORSALES = {"puyol_bar":[5,"PUYOL"],"iniesta_bar":[8,"INIESTA"],"xavi_bar":[6,"XAVI"],"messi_bar":[10,"MESSI"],"pique_bar":[3,"PIQUÉ"],"villa_bar":[7,"VILLA"],"alves_bar":[2,"DANI ALVES"],"cesc_bar":[4,"FÀBREGAS"],"ramos_rma":[4,"RAMOS"],"ozil_rma":[10,"ÖZIL"],"cristiano_rma":[7,"RONALDO"],"benzema_rma":[9,"BENZEMA"],"pepe_rma":[3,"PEPE"],"kaka_rma":[8,"KAKÁ"],"xabialonso_rma":[14,"XABI ALONSO"],"higuain_rma":[20,"HIGUAÍN"],"kompany_mci":[4,"KOMPANY"],"silva_mci":[21,"SILVA"],"yayatoure_mci":[42,"YAYA TOURÉ"],"aguero_mci":[16,"AGÜERO"],"balotelli_mci":[45,"BALOTELLI"],"dzeko_mci":[10,"DŽEKO"],"nasri_mci":[19,"NASRI"],"boateng_bay":[17,"BOATENG"],"robben_bay":[10,"ROBBEN"],"ribery_bay":[7,"RIBÉRY"],"mariogomez_bay":[33,"GOMEZ"],"lahm_bay":[21,"LAHM"],"schweinsteiger_bay":[31,"SCHWEINSTEIGER"],"muller_bay":[25,"MÜLLER"],"terry_che":[26,"TERRY"],"lampard_che":[8,"LAMPARD"],"essien_che":[5,"ESSIEN"],"drogba_che":[11,"DROGBA"],"torres_che":[9,"TORRES"],"ashleycole_che":[3,"A. COLE"],"agger_liv":[5,"AGGER"],"gerrard_liv":[8,"GERRARD"],"downing_liv":[19,"DOWNING"],"kuyt_liv":[18,"KUYT"],"joseenrique_liv":[3,"JOSÉ ENRIQUE"],"thiagosilva_mil":[33,"SILVA"],"robinho_mil":[70,"ROBINHO"],"seedorf_mil":[10,"SEEDORF"],"ibrahimovic_mil":[11,"IBRAHIMOVIĆ"],"nesta_mil":[13,"NESTA"],"pato_mil":[7,"PATO"],"zanetti_int":[4,"ZANETTI"],"sneijder_int":[10,"SNEIJDER"],"cambiasso_int":[19,"CAMBIASSO"],"forlan_int":[9,"FORLÁN"],"maicon_int":[13,"MAICON"],"chiellini_juv":[3,"CHIELLINI"],"pirlo_juv":[21,"PIRLO"],"marchisio_juv":[8,"MARCHISIO"],"delpiero_juv":[10,"DEL PIERO"],"pique_esp":[3,"PIQUÉ"],"iniesta_esp":[6,"INIESTA"],"xavi_esp":[8,"XAVI"],"torres_esp":[9,"TORRES"],"villa_esp":[7,"VILLA"],"ramos_esp":[15,"RAMOS"],"silva_esp":[21,"SILVA"],"thiagosilva_bra":[4,"SILVA"],"kaka_bra":[30,"KAKÁ"],"robinho_bra":[7,"ROBINHO"],"pato_bra":[9,"PATO"],"alves_bra":[2,"DANI ALVES"],"hierro_ley":[4,"HIERRO"],"zico_ley":[10,"ZICO"],"cantona_ley":[7,"CANTONA"],"butragueno_ley":[9,"BUTRAGUEÑO"],"matthaus_ley":[6,"MATTHÄUS"],"rivelino_ley":[8,"RIVELINO"],"milla_ley":[13,"MILLA"]};
// </datos>
globalThis.EQUIPACIONES = EQUIPACIONES;
{
  // no salen al recorrer la lista: D, lo que ya se ha traído · trae(modelo, k): se llama tras Carga.model(modelo) y antes de new Original(modelo, k). Si no hay tal equipación, no hace nada
  const D = {}, foto = async u => { const i = new Image(); i.src = u; await i.decode(); return i; }, una = id => Carga.once('eq/' + id, async () => { const E = await Carga.js('equipaciones', id, D); if (E.tex) E.img = await Promise.all(E.tex.map(foto)); return E; });
  const camiseta = (E, [num, nom]) => { // la del equipo con el dorsal y el nombre, en los sitios que dice el archivo (van del revés: la espalda está boca abajo)
    const c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = E.img[0].width, H = c.height = E.img[0].height, en = ([a, b, d, e], f) => { x.save(); x.translate((a + d) / 2 * W, (b + e) / 2 * H); x.rotate(Math.PI); f(Math.abs(a - d) * W, Math.abs(b - e) * H); x.restore(); }; x.drawImage(E.img[0], 0, 0);
    en(E.num, (w, h) => { const L = [...String(num)], l = E.img[2].width / 10, a = w / 2; L.forEach((n, i) => x.drawImage(E.img[2], n * l, 0, l, E.img[2].height, i * a - a * L.length / 2, -h / 2, a, h)); });
    en(E.nom, (w, h) => { x.font = 'bold 60px Arial, sans-serif'; x.fillStyle = `rgb(${E.col})`; const m = x.measureText(nom), iz = m.actualBoundingBoxLeft, an = iz + m.actualBoundingBoxRight, al = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = h * .8 / al; x.scale(Math.min(k, w / an), k); x.fillText(nom, iz - an / 2, m.actualBoundingBoxAscent - al / 2); }); return c;
  };
  Object.defineProperties(EQUIPACIONES, {
    D: { value: D },
    trae: { value: async (id, k) => { const M = MODELS[id], q = DORSALES[id], c = id.split('_').pop(); if (!k || !q || !M?.orig || !EQUIPACIONES[c]?.[k]) return; const E = await una(c + '_' + k), malla = E.cuello && await una(E.cuello); (M.ropa ??= {})[k] ??= { malla, img: [camiseta(E, q), E.img[1]] }; } },
  });
}
