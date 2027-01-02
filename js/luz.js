'use strict';
// ===== LUZ: cómo se iluminan los personajes y el balón. La fórmula es la del programa de la gráfica del original (body.fxo, jersey.fxo y hair.fxo) y sus números y mapas, los del disco (assets/luz.js, hecho por herramientas/luz/gen.js) =====
// Luz.mat(opciones, pieza, giro): material · pieza: cara, ojo, pelo, camiseta, pantalon, piel, botas, balon, u «otro» (los personajes que no son del juego) · giro: { value: 0..1 } cuánto se retuerce la ropa (.5 = recta)
// Luz.de(pista): la luz de esa pista → Luz.pon(luz) la deja puesta para lo que se dibuje después · Luz.menu: la del menú
// Sumandos: sol (envolvente, con sombra propia y la de los edificios) + ambiente de un cubo difuso + rebote del suelo + contorno; y de brillo, el del sol + el reflejo de otro cubo, más fuerte de canto. Todo por la oclusión. Las cuentas van con el color al cuadrado y la raíz al final, como allí
// APROX: los personajes de fuera no traen mapas de relieve ni de brillo; las botas, el pelo y el brillo de cada camiseta llevan valores medios; la capa de arrugas sale del giro de hombros y cadera; la sombra de los edificios, de la rejilla de js/luces.js; el giro hacia la luz del menú; y el hombro de los blancos (el original pasa además una exposición y una curva de color a toda la pantalla)
globalThis.Luz = (() => {
  const P = {}, G = Object.fromEntries(['envd', 'envs', 'cubre', 'rebota', 'sol', 'cubreDir', 'contra', 'campo', 'hombro'].map(k => [k, { value: null }])), tex = {}, unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), V3 = a => new THREE.Vector3(...a);
  const dato = (b, w, h, f = THREE.RGBAFormat, rep = true) => { const t = new THREE.DataTexture(b, w, h, f); t.magFilter = THREE.LinearFilter; t.minFilter = rep ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = rep; t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = rep ? 4 : 1; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const uno = v => dato(new Uint8Array(v), 1, 1), blanco = dato(new Uint8Array([255]), 1, 1, THREE.RedFormat, false), negro = uno([0, 0, 0, 255]);
  // mapas: planos grises uno debajo de otro → dos texturas de cuatro canales. Mientras llegan, valores medios
  const mapa = (n, A, B) => {
    const T = tex[n] = { a: { value: uno(A) }, b: { value: uno(B) } }, [w, h, k, u] = LUZ.mapas[n], i = new Image(); i.onload = () => {
      const c = document.createElement('canvas'); c.width = w; c.height = h * k; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, w, h * k).data, N = w * h, R = [0, 1].map(q => { const o = new Uint8Array(N * 4); for (let p = 0; p < 4 && q * 4 + p < k; p++) for (let j = 0, s = (q * 4 + p) * N * 4; j < N; j++) o[j * 4 + p] = d[s + j * 4]; return o; });
      T.a.value.dispose(); T.b.value.dispose(); T.a.value = dato(R[0], w, h); T.b.value = dato(R[1], w, h); }; i.src = u; return T;
  };
  const trama = { camiseta: { value: uno([190, 0, 0, 0]) }, pantalon: { value: uno([190, 0, 0, 0]) } }; // tejido: cuatro dibujos de 32 × 32 en fila; el de cada prenda lo elige su mapa de brillo (aquí, el más común)
  const prepara = () => {
    mapa('piel', [128, 128, 25, 25], [200, 15, 0, 0]); mapa('cara', [128, 128, 255, 60], [220, 15, 0, 0]); mapa('camiseta', [128, 128, 128, 128], [128, 128, 230, 0]); mapa('pantalon', [128, 128, 128, 128], [128, 128, 230, 0]);
    const [w, h, , u] = LUZ.mapas.trama, i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(i, 0, 0); for (const [n, k] of [['camiseta', 2], ['pantalon', 0]]) trama[n].value = dato(new Uint8Array(g.getImageData(k * 32, 0, 32, 32).data), 32, 32); }; i.src = u;
    for (const p of [...Object.keys(LUZ.P.dia), 'otro']) P[p] = { value: Array.from({ length: 10 }, () => new THREE.Vector4()) };
    for (const e of Object.values(LUZ.P)) { const o = e.otro = e.piel.map(v => v.slice()), r = e.camiseta; o[0] = [0, 0, 0, 0]; o[1] = [.92, 1, 0, 0]; o[2] = [30, .4, 1, 0]; o[6] = o[6].map((v, i) => (v + r[6][i]) / 2); o[7] = o[7].map((v, i) => (v + r[7][i]) / 2); }
  };
  const cubo = s => { const b = unb64(s), t = new THREE.CubeTexture(Array.from({ length: 6 }, (_, i) => dato(b.subarray(i * 1024, i * 1024 + 1024), 16, 16, undefined, false))); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
  const media = a => V3([-a[0], a[1], -a[2]]); // media vuelta: nuestra pista mira al revés que la del juego
  const monta = (estado, c) => { const L = LUZ.L[estado], d = media(L.c); return { P: LUZ.P[estado], envd: cubo(LUZ.cubos[c][0]), envs: cubo(LUZ.cubos[c][1]), cubre: blanco, rebota: negro, hombro: +(estado === 'menu'), sol: media(L.k).normalize(), cubreDir: new THREE.Vector2(d.x / d.y, d.z / d.y), contra: V3([L.r[0], L.r[1], -L.r[2]]).normalize(), campo: new THREE.Vector2(1, 1) }; };
  let hecho = {}, listo = false; const ini = () => { if (!listo) { listo = true; prepara(); } };

  // PIEZA: 0 ropa · 1 piel · 2 pelo · 3 sin mapas
  const CLASE = { camiseta: 0, pantalon: 0, piel: 1, cara: 1, pelo: 2 }, COEF = { camiseta: [1, .72, 1, 0], pantalon: [.6, .4, 1, 0], ojo: [1, 1, 1, 0], botas: [.6, .6, 1, 0], balon: [1, .5, 1, 0], pelo: [1, 1, 1, 0], otro: [.25, .2, 1, 0] };
  const VAR = `uniform vec4 Z[10]; uniform samplerCube envd, envs; uniform sampler2D cubre, rebota, mA, mB, mT; uniform vec3 sol, contra; uniform vec2 cubreDir, campo; uniform float hombro; uniform vec4 coef; uniform float giro; varying vec3 vMundo;
    const vec3 LU = vec3(.299, .587, .114); vec3 eje(vec3 v) { return vec3(-v.x, v.y, -v.z); } vec3 hdr(samplerCube m, vec3 v) { vec4 t = textureCube(m, eje(v)); return t.rgb / max(t.a, .004); }
    void ejes(vec3 N, vec2 u, out vec3 T, out vec3 B) { vec3 p = dFdx(vMundo), q = dFdy(vMundo), a = cross(q, N), b = cross(N, p); vec2 x = dFdx(u), y = dFdy(u); T = a * x.x + b * y.x; B = a * x.y + b * y.y; float m = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20)); T *= m; B *= m; }`;
  const FIN = `{
    vec3 alb = pow(diffuseColor.rgb, vec3(.909)), N = inverseTransformDirection(normal, viewMatrix), V = normalize(cameraPosition - vMundo), L = sol, T, B; vec4 c = coef; float ao, gl, sp; ejes(N, vMapUv, T, B);
    #if PIEZA == 0
      vec4 a = texture2D(mA, vMapUv), b = texture2D(mB, vMapUv); vec2 n = (mix(mix(a.xy, a.zw, saturate(giro * 2.)), b.xy, saturate(giro * 2. - 1.)) * 2. - 1.) * Z[1].y; float w = texture2D(mT, vec2(80. * vMapUv.y, 60. * vMapUv.x)).x;
      N = normalize(N + T * n.x - B * n.y); gl = Z[2].x * (.25 + 1.5 * c.x); sp = Z[2].y * c.y * w; ao = b.z * Z[2].z * saturate(.42 + w); c.z = 1.;
    #else
      #if PIEZA == 1
        vec4 a = texture2D(mA, vMapUv); c = vec4(a.zw, texture2D(mB, vMapUv).xy); vec2 n = (a.xy * 2. - 1.) * Z[1].y; N = normalize(N + T * n.x - B * n.y); // el verde mira hacia arriba de la imagen
      #endif
      gl = Z[2].x * (.25 + 1.5 * c.x); sp = c.y * Z[2].y; ao = saturate(c.z * Z[2].z); alb += Z[0].rgb * c.w * Z[2].w;
    #endif
    alb *= Z[1].x; float alto = vMundo.y * 103.5; // en centímetros, como el juego
    float sh = getShadowMask() * texture2D(cubre, (vMundo.xz - cubreDir * vMundo.y) * campo * .5 + .5).x;
    float dif = pow(max(dot(normalize(N + L * Z[5].x), L), 0.), Z[5].y), esp = dif > 0. ? pow(saturate(dot(N, normalize(L + V))), gl * Z[5].w) : 0., D = dif * sh; esp *= sh * D;
    vec3 eD = hdr(envd, N) + Z[7].y; eD = mix(eD, vec3(dot(eD, LU)), Z[7].x); float baja = saturate(-N.y) * saturate((alto - Z[7].w) / max(Z[7].w, .01)); float canto = 1. - dot(N, inverseTransformDirection(contra, viewMatrix));
    vec3 suelo = texture2D(rebota, vec2(vMundo.x, -vMundo.z) * campo * .5 + .5).rgb, luz = D * Z[3].rgb * Z[3].w + eD * Z[6].w * (1. - baja) + suelo * suelo * pow(saturate(Z[9].w - N.y) * saturate(1. - alto / Z[9].y), Z[9].z) * Z[9].x + Z[8].y * pow(saturate(canto), Z[8].x) * c.z;
    vec3 br;
    #if PIEZA == 2
      B = -B; float r = dot(alb, LU), t1 = dot(normalize(B + N * .15), normalize(L + V)), t2 = dot(normalize(B - N * .5 * r), normalize(L + V)), g = Z[2].x * Z[5].w; // los pelos van a lo largo de la textura
      br = mix(alb, vec3(r), .5) * sh * (smoothstep(-1., 0., t1) * pow(sqrt(max(0., 1. - t1 * t1)), g) * (Z[2].z + r) * Z[4].w + smoothstep(-1., 0., t2) * pow(sqrt(max(0., 1. - t2 * t2)), g * .1) * r * Z[2].y);
    #else
      vec3 eS = hdr(envs, reflect(-V, N)); float F = saturate((1. - abs(dot(N, V))) * (1. - Z[7].z) + Z[7].z);
      br = sp * (esp * Z[4].rgb * Z[4].w + eS * pow(max(dot(eS, LU), 1e-4), Z[6].z * .05 * gl) * mix(Z[6].y, 1., F) * Z[6].x + Z[8].w * pow(saturate(canto), Z[8].z) * c.x);
    #endif
    vec3 s = sqrt(max(ao * (alb * luz + br), 0.)); if (hombro > 0.) s = min(s, .8) + .2 * (1. - exp(-5. * max(s - .8, 0.))); gl_FragColor = vec4(s, diffuseColor.a); }`;
  return {
    get menu() { ini(); if (!hecho.menu) { hecho.menu = monta('menu', '0_0'); hecho.menu.sol.set(-.8, 1, .9).normalize(); } return hecho.menu; },
    de(id) { ini(); const t = id.split('_')[1]; if (['1034_1', '1003_1', '1040_1'].includes(id)) return monta('dia2', '1034_1'); /* interiores: «stad_day_2» */ return monta({ 3: 'noche', 4: 'tarde' }[t] || 'dia', LUZ.cubos[id] ? id : LUZ.cubos['0_' + t] ? '0_' + t : '0_1'); },
    // rejilla de 32 × 20 con lo que alumbra el suelo (js/luces.js) → cuánto sol llega a cada sitio
    sombra(l, g, X, W) { l.campo.set(1 / X, 1 / W); if (!g) return; const b = unb64(g), s = [...b].sort((x, y) => x - y)[b.length * .7 | 0] || 128; l.cubre = dato(b.map(v => Math.max(0, Math.min(1, (v / s - .15) / .75)) * 255), 32, 20, THREE.RedFormat, false); },
    pon(l) { for (const k in G) G[k].value = l[k]; for (const p in P) P[p].value.forEach((v, i) => v.set(...l.P[p][i])); },
    mat(o, pieza = 'otro', giro = { value: .5 }) {
      ini(); const m = new THREE.MeshLambertMaterial({ color: 0xffffff, toneMapped: false, ...o }), k = CLASE[pieza] ?? 3, T = tex[pieza]; m.defines = { PIEZA: k };
      m.onBeforeCompile = s => {
        Object.assign(s.uniforms, G, { Z: P[pieza], coef: { value: new THREE.Vector4(...(COEF[pieza] || COEF.otro)) }, giro }); if (T) Object.assign(s.uniforms, { mA: T.a, mB: T.b }); if (trama[pieza]) s.uniforms.mT = trama[pieza];
        s.vertexShader = 'varying vec3 vMundo;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('void main() {', `#include <shadowmask_pars_fragment>\n${VAR}\nvoid main() {`).replace('#include <opaque_fragment>', FIN).replace('#include <colorspace_fragment>', '');
      }; m.customProgramCacheKey = () => 'luz' + k; return m;
    },
    // al cerrar una ventana 3D: que no quede agarrada a las texturas comunes (las demás las vuelven a subir solas)
    suelta() { for (const t of [blanco, negro, ...Object.values(tex).flatMap(t => [t.a.value, t.b.value]), ...Object.values(trama).map(t => t.value), ...(hecho.menu ? [hecho.menu.envd, hecho.menu.envs] : [])]) t.dispose(); },
  };
})();
