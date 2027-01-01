'use strict';
// ===== ACABADO: lo último que se le hace a la imagen entera. Es el postfx.fxo del original con los números de cada pista (assets/acabado.js, hecho por herramientas/acabado/gen.js) =====
// new Acabado(renderer) → .mide(ancho, alto), .pista(id), .pinta(escena, cámara, dt, foco) · foco: distancia a la que se enfoca; 0 = cámara del partido
// Como allí: exposición automática → color (tono, tinte, contraste y tabla de la hora, todo junto en una tabla 3D) → viñeta. El resplandor y el desenfoque solo los enciende en repeticiones y celebraciones, nunca jugando
// La escena se pinta con los valores de pantalla del juego (raíz del color lineal), sin pasar por los espacios de color de three
// APROX: el brillo de la imagen se mide en 144 puntos; los cuatro tamaños de resplandor se juntan en dos; y la abertura de la cámara del desenfoque
{
  const LUZES = 'const vec3 LU = vec3(.299, .587, .184);', VS = 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  const rt = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o }), val = o => Object.fromEntries(Object.entries(o).map(([k, value]) => [k, { value }]));
  const lim = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), N = 32, crudo = x => lim((x * N - .5) / (N - 1)); // el juego lee sus tablas sin corregir el medio punto
  // tono, saturación y valor → tinte (9 luz dura, 10 luz suave) → contraste y brillo. Lo hace el procesador del original, 0x82b62d30
  const color = (P, c) => {
    const M = Math.max(...c), D = M - Math.min(...c); let h = D ? (M === c[0] ? (c[1] - c[2]) / D : M === c[1] ? 2 + (c[2] - c[0]) / D : 4 + (c[0] - c[1]) / D) / 6 : 0; h = (h * (1 + P.hsv[0]) + 2) % 1; const s = lim((M ? D / M : 0) * (1 + P.hsv[1] * .01)), v = lim(M * (1 + P.hsv[2] * .01));
    return [0, 4, 2].map((k, i) => { const a = v * (1 - s * (1 - lim(Math.abs((h * 6 + k) % 6 - 3) - 1))), t = P.tinte[i], m = P.modo === 9 ? t > .5 ? 1 - 2 * (1 - a) * (1 - t) : 2 * a * t : a * (a + 2 * t * (1 - a)); return lim(.5 + P.con / 1000 * (lim(a + (m - a) * P.tinte[3]) - .5) + P.bri / 2000); });
  };
  const lee3 = (T, x, y, z, c) => { const e = [x, y, z].map(v => lim(v * N - .5, 0, N - 1)), b = e.map(v => Math.min(N - 2, v | 0)), f = e.map((v, i) => v - b[i]); let r = 0; for (let i = 0; i < 8; i++) { const o = [i & 1, i >> 1 & 1, i >> 2]; r += T[((b[2] + o[2]) * N * N + (b[1] + o[1]) * N + b[0] + o[0]) * 4 + c] * o.reduce((m, q, k) => m * (q ? f[k] : 1 - f[k]), 1); } return r; };
  const hechas = {}, imagenes = {}, tabla = n => imagenes[n] ??= new Promise(ok => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = N; c.height = N * N; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); ok(g.getImageData(0, 0, N, N * N).data); }; i.src = ACABADO.cubos[n]; });
  const hornea = async id => { const P = ACABADO.P[id], T = await tabla(P.cubo), o = new Uint8Array(N ** 3 * 4); for (let b = 0, p = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++, p += 4) { const q = color(P, [r, g, b].map(v => crudo(v / (N - 1)))); for (let c = 0; c < 3; c++) o[p + c] = lee3(T, q[1], 1 - q[0], q[2], c); o[p + 3] = 255; } return o; };

  globalThis.Acabado = class {
    constructor(r) {
      this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.k = 0;
      const t = this.t = new THREE.Data3DTexture(new Uint8Array(N ** 3 * 4), N, N, N); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1;
      this.T = rt(4, 4, { samples: 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(4, 4) }); this.e = [0, 1].map(() => rt(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })); this.b = [0, 1, 2, 3, 4].map(() => rt(4, 4));
      const m = (uniforms, f) => new THREE.ShaderMaterial({ uniforms: val(uniforms), vertexShader: VS, fragmentShader: 'varying vec2 u; ' + f, depthTest: false, depthWrite: false, toneMapped: false }), v4 = () => new THREE.Vector4(), v2 = () => new THREE.Vector2();
      // mide el brillo medio y mueve la exposición hacia el buscado, poco a poco y sin salir de su margen
      this.mE = m({ a: null, e: null, x: v4(), y: v4(), n: 1 }, `uniform sampler2D a, e; uniform vec4 x, y; uniform float n; ${LUZES} void main() { float v = texture2D(e, vec2(.5)).x, s = 0.; for (int i = 0; i < 16; i++) for (int j = 0; j < 9; j++) s += dot(min(texture2D(a, (vec2(i, j) + .5) / vec2(16., 9.)).rgb, 1.), LU);
        s *= v * x.y * x.z / 144.; gl_FragColor = vec4(n > 9. ? clamp(x.x / max(s / v, .001), x.w, y.x) : clamp(v + clamp((x.x - s) * y.y, -y.z, y.z) * n, x.w, y.x)); }`);
      const COC = 'uniform sampler2D z; uniform vec4 f; float coc(vec2 p) { float d = texture2D(z, p).x, l = f.x * f.y / (f.y - d * (f.y - f.x)); return clamp(f.w * abs(1. - f.z / l), 0., 1.); }';
      this.mB = m({ a: null, e: null, x: v4(), p: v2(), c: v2() }, 'uniform sampler2D a, e; uniform vec4 x; uniform vec2 p, c; void main() { vec3 s = vec3(0.); float k = texture2D(e, vec2(.5)).x * x.y * x.z; for (int i = 0; i < 4; i++) s += max(min(texture2D(a, u + p * (vec2(i & 1, i >> 1) * 2. - 1.)).rgb, 1.5) * k - c.x, 0.); gl_FragColor = vec4(s * .25, 1.); }');
      this.mF = m({ a: null, z: null, f: v4(), p: v2() }, `uniform sampler2D a; uniform vec2 p; ${COC} void main() { vec4 s = vec4(0.); for (int i = 0; i < 4; i++) { vec2 q = u + p * (vec2(i & 1, i >> 1) * 2. - 1.); float k = coc(q); s += vec4(texture2D(a, q).rgb, 1.) * k; } gl_FragColor = s * .25; }`); // lo enfocado no se corre hacia el fondo
      this.mG = m({ a: null, p: v2(), s: 1 }, 'uniform sampler2D a; uniform vec2 p; uniform float s; void main() { vec4 c = vec4(0.); float n = 0.; for (int i = -8; i <= 8; i++) { float k = exp(-.5 * float(i * i) / (s * s)); c += texture2D(a, u + p * float(i)) * k; n += k; } gl_FragColor = c / n; }');
      this.mZ = m({ a: null, e: null, t, v: v4(), w: v4(), c: v4(), b1: null, b2: null, d: null, z: null, f: v4(), m: v4(), k: 0, o: 0 }, `precision highp sampler3D; uniform sampler2D a, e, b1, b2, d; uniform sampler3D t; uniform vec4 v, w, c, m; uniform float k, o; ${COC}
        void main() { vec3 s = texture2D(a, u).rgb; if (k > 0.) { vec4 q = texture2D(d, u); s = mix(s, q.rgb / max(q.a, .001), min(1., coc(u) * 2.) * k * step(.001, q.a)); }
          s *= texture2D(e, vec2(.5)).x; if (k > 0.) { vec3 b = (texture2D(b1, u).rgb * (m.x + m.y) + texture2D(b2, u).rgb * (m.z + m.w)) * w.z; s = mix(s, o > .5 ? b * s : b + s, k); }
          s = texture(t, clamp(s, 0., 1.) * ${(1 - 1 / N).toFixed(5)} + ${(.5 / N).toFixed(6)}).rgb; vec2 p = abs(u * 2. - 1.); float g = (pow(p.x, v.z) + pow(p.y, v.z)) * pow(mix(w.y, w.x, u.y), v.w); s = mix(s, mix(s, c.rgb, c.a), smoothstep(v.x, v.y, g)); gl_FragColor = vec4(s, 1.); }`);
    }
    mide(w, h) { w = Math.floor(w); h = Math.floor(h); this.T.setSize(w, h); this.w = w; this.h = h; for (const b of this.b) b.setSize(w >> 2, h >> 2); }
    async pista(id) {
      const P = this.P = ACABADO.P[id], [a, b, c, d, e, f, g] = P.exp, Z = this.mZ.uniforms, [T, W, ...m] = P.res; this.mE.uniforms.x.value.set(a, b, c, d); this.mE.uniforms.y.value.set(e, f, g, 0); this.mB.uniforms.x.value.set(a, b, c, d); this.nueva = 8;
      Z.v.value.set(...P.vin.slice(0, 4)); Z.w.value.set(P.vin[4], P.vin[5], W, 0); Z.c.value.set(...P.vcol); Z.m.value.set(...m); Z.o.value = T < 0 ? 1 : 0; this.mB.uniforms.c.value.x = T < 0 ? -T - 1 : 1 - T;
      const o = await (hechas[id] ??= hornea(id)); if (this.P === P) { this.t.image.data.set(o); this.t.needsUpdate = true; }
    }
    pasa(m, sal, u) { for (const k in u) { const q = m.uniforms[k].value; if (q?.isVector2) q.set(...u[k]); else m.uniforms[k].value = u[k]; } this.q.material = m; this.r.setRenderTarget(sal); this.r.render(this.q, this.cam); }
    borra(a, paso, sal, s) { const { w, h } = this; this.pasa(this.mG, paso, { a: a.texture, p: [4 / w, 0], s }); this.pasa(this.mG, sal, { a: paso.texture, p: [0, 4 / h], s }); }
    pinta(s, cam, dt, foco) {
      const { r, T, b, w, h } = this, [e0, e1] = this.e.reverse(), k = this.k = lim(this.k + (foco ? dt : -dt) / .2); T.resolveDepthBuffer = k > 0; r.setRenderTarget(T); r.render(s, cam);
      this.pasa(this.mE, e1, { a: T.texture, e: e0.texture, n: this.nueva > 0 ? 10 : Math.min(4, dt * 60) }); if (this.nueva) this.nueva--;
      if (k) { if (foco) this.foco = foco; const S = h / 720, f = [cam.near, cam.far, this.foco, 1.6], z = T.depthTexture; for (const m of [this.mF, this.mZ]) m.uniforms.f.value.set(...f);
        this.pasa(this.mB, b[0], { a: T.texture, e: e1.texture, p: [1 / w, 1 / h] }); this.borra(b[0], b[3], b[1], 1.2 * S); this.borra(b[1], b[3], b[2], 2.2 * S); this.pasa(this.mF, b[4], { a: T.texture, z, p: [1 / w, 1 / h] }); this.borra(b[4], b[3], b[0], 1.5 * S); this.mZ.uniforms.z.value = z; }
      this.pasa(this.mZ, null, { a: T.texture, e: e1.texture, k, b1: b[1].texture, b2: b[2].texture, d: b[0].texture });
    }
  };
}
