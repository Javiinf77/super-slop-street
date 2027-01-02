'use strict';
// ===== ESTADIO: pista sacada del disco por herramientas/extrae_pista.js. new Estadio(PISTAS[id]) → .g (a la escena), .redes (las dos redes, para el temblor del gol), .fuera() =====
globalThis.PISTAS ??= {};
globalThis.Estadio = class {
  constructor(D) {
    this.luz = Math.min(1, D.brillo / 1.55); // cuánto alumbrar a los jugadores: 1 = París de día
    const P = PISTA, K = D.med || PISTA.base, sx = P.L / K.L, sz = P.W / K.W, sy = Math.sqrt(sx * sz), G = this.g = new THREE.Group(), b = Uint8Array.from(atob(D.b64), c => c.charCodeAt(0)).buffer; let o = 0; const trozo = (T, n) => { const a = new T(b, o, n); o += n * T.BYTES_PER_ELEMENT; return a; };
    this.tex = D.tex.map(u => { const t = new THREE.Texture(), i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; }; i.src = u; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = false; t.anisotropy = 4; return t; });
    // Color = imagen × luz precalculada, multiplicadas sin pasar a lineal, como en la consola (las imágenes van sin espacio de color). La luz va a la mitad: por 2, y por π porque three la divide
    const mat = (t, l, a) => new THREE.MeshBasicMaterial({ map: this.tex[t] || null,  lightMap: this.tex[l] || null, lightMapIntensity: 2 * Math.PI, transparent: a > 1, depthWrite: a < 2, alphaTest: a === 1 ? .5 : 0, side: a ? 2 : 0, fog: false, toneMapped: false, polygonOffset: a > 1, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    // las pistas de otra medida se ajustan a la que lleva puesta PISTA (en partido.html, siempre la del núcleo). APROX: en el juego las del rey son más pequeñas
    this.X = K.X * sx; const [pw, ph] = D.por; // la portería se estira a la medida con la que juega el motor
    // con la portería metida en la valla (Shanghái), la valla se abre lo mismo que se estira la portería
    const abre = D.med && K.X === K.L && pw < 2, valla = (x, z) => { x = Math.abs(x) - K.L; if (x < -.3 || x > 1.5) return z * sz; const a = Math.abs(z); return Math.sign(z) * (a < pw ? a * P.porW / pw : P.porW + (a - pw) * (P.W - P.porW) / (K.W - pw)); };
    for (const [nm, m] of D.m.entries()) {
      const por = m.por || /goal/i.test(m.n) && !/billboard/i.test(m.n); // el marco de la portería
      const g = new THREE.BufferGeometry(), p = trozo(Float32Array, m.v * 3), ky = por ? P.porH / ph : sy; if (por || sx !== 1 || sz !== 1) for (let i = 0; i < p.length; i += 3) { p[i + 2] = por ? p[i + 2] * P.porW / pw : abre ? valla(p[i], p[i + 2]) : p[i + 2] * sz; p[i] *= sx; p[i + 1] *= ky; }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(trozo(Float32Array, m.v * 2), 2)); g.setAttribute('uv1', new THREE.BufferAttribute(trozo(Uint16Array, m.v * 2), 2, true)); g.setIndex(new THREE.BufferAttribute(trozo(Uint32Array, m.i), 1));
      const M = new THREE.Mesh(g, mat(m.t, m.l, m.a)), l = M.material.lightMap; if (l) { l.channel = 1; l.anisotropy = 1; } if (D.suelo?.m === nm) this.cesped(M.material, D.suelo); M.renderOrder = m.o; M.matrixAutoUpdate = false; G.add(M);
    }
    // sombras de los jugadores sobre el suelo del juego
    const s = new THREE.Mesh(new THREE.PlaneGeometry(P.X * 2, P.W * 2), new THREE.ShadowMaterial({ opacity: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); this.sombra = s.material; s.rotation.x = -Math.PI / 2; s.position.y = .0098; s.receiveShadow = true; s.renderOrder = -5; G.add(s);
    // red: la imagen es del juego; la forma, de sus localizadores (la malla la fabrica su programa)
    const A = D.por[2] * sx, B = D.por[3] * sx, H = P.porH, W = P.porW, mr = new THREE.MeshBasicMaterial({ map: this.tex[D.red], transparent: true, side: 2, depthWrite: false, fog: false, toneMapped: false }); mr.color.setScalar(this.luz ** .45);
    this.redes = [-1, 1].map(x => {
      const N = new THREE.Group(), cara = (...p) => { const g = new THREE.BufferGeometry(), llano = p.every(q => Math.abs(q[2] - p[0][2]) < .01); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.flatMap(([x, y, z]) => (llano ? [x, y] : [z, x + y]).map(v => v / .24)), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); N.add(new THREE.Mesh(g, mr)); };
      cara([0, H, -W], [A, H, -W], [A, H, W], [0, H, W]); cara([A, H, -W], [B, 0, -W], [B, 0, W], [A, H, W]); for (const z of [-W, W]) cara([0, 0, z], [B, 0, z], [A, H, z], [0, H, z]); N.position.x = x * P.L; if (x < 0) N.rotation.y = Math.PI; G.add(N); return N;
    });
  }
  // Suelo con líneas: la cuenta de «hdr_pitch.fx». Hierba de dos tonos según el corte y desde dónde se mira, líneas (un cuarto de pista, reflejado), logo y desgaste. APROX: sin la textura de ruido, que no se ha encontrado
  cesped(M, S) {
    const T = k => S[k] == null ? null : this.tex[S[k]], U = { lin: T('lin'), det: T('det'), cor: T('cor'), des: T('des'), logo: T('logo'), linea: new THREE.Vector4(...S.linea), h1: new THREE.Vector3(...S.h1), h2: new THREE.Vector3(...S.h2), tierra: new THREE.Vector3(...S.tierra), sitio: new THREE.Vector4(...(S.sitio || [0, 0, 1, 1])), cif: new THREE.Vector4(S.int, S.bump, S.paso, S.fuerza || 0) };
    U.lin.wrapS = U.lin.wrapT = THREE.MirroredRepeatWrapping; U.lin.anisotropy = U.det.anisotropy = 8; if (U.logo) U.logo.wrapS = U.logo.wrapT = THREE.ClampToEdgeWrapping;
    M.onBeforeCompile = s => {
      for (const k in U) if (U[k]) s.uniforms['c_' + k] = { value: U[k] };
      s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 c_p;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nc_p = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec3 c_p; uniform sampler2D c_lin, c_det, c_cor${U.des ? ', c_des' : ''}${U.logo ? ', c_logo' : ''}; uniform vec4 c_linea, c_sitio, c_cif; uniform vec3 c_h1, c_h2, c_tierra;\nvoid main() {`).replace('#include <map_fragment>', `{
        vec2 u = vMapUv, d = texture2D(c_det, vec2(u.x, 1.5119 * u.y) * c_cif.z).xy, n = texture2D(c_cor, u).xy * 2. - 1.; vec3 v = normalize(cameraPosition - c_p); v.xz = -v.xz; // ejes del juego
        float t = (n.x * (v.x + .4) + n.y * v.z + .5 * v.y) * c_cif.y;
        vec3 c = ((c_h2 + t * (c_h1 - c_h2)) * d.y + c_linea.rgb * c_linea.a * texture2D(c_lin, u * 2.).x) * c_cif.x;
        ${U.des ? 'c = mix(d.x * c_tierra, c, texture2D(c_des, u).x);' : ''}
        ${U.logo ? 'vec2 g = (u - c_sitio.xy) / (c_sitio.zw - c_sitio.xy); vec4 l = texture2D(c_logo, g); if (g == clamp(g, 0., 1.)) c = mix(c, l.rgb, l.a * c_cif.w);' : ''}
        diffuseColor.rgb *= max(c, 0.); }`);
    };
    M.customProgramCacheKey = () => 'cesped' + !!U.des + !!U.logo;
  }
  // «PixelOutputConstants» de la pista: cuánto sube su programa la luz antes de la raíz
  expone(k) { const M = new Set(); this.g.traverse(m => { if (m.material?.map) M.add(m.material); }); for (const m of M) m.color.multiplyScalar(Math.sqrt(k)); } // una vez por material: las redes comparten el suyo
  fuera() { this.g.removeFromParent(); this.g.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); for (const t of this.tex) t.dispose(); }
};
