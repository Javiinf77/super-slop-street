'use strict';
// ===== ESCENA: la pista callejera, el balón, las luces y la cámara. Todo dibujado aquí, sin archivos =====
{
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lam = o => new THREE.MeshLambertMaterial(o), P = PISTA, S = Math.sign;
  const lienzo = (w, h, f, rx = 0, ry = 0) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); } return t; };
  // Cámara «Tele Pos_Large» de fifacamera.dat (cm). El juego la define para un campo de 6150 × 4100 y la encoge a la pista conservando la inclinación (función 0x829945a0)
  const cm = PIE / 30.48, ALTO = 1900, LARGO = [[-6150, -4700], [-3250, -3250], [3250, 3250], [6150, 4700]], ANCHO = [[-4290, 5000, -1350], [0, 5600, 250], [4290, 5650, 1000]]; // [balón, cámara, mira]; en LARGO se ha centrado un desvío de 1,5 m que trae el archivo
  const tabla = (T, x, c) => { x = Math.max(T[0][0], Math.min(T.at(-1)[0], x)); let i = 1; while (i < T.length - 1 && x > T[i][0]) i++; const [a, b] = [T[i - 1], T[i]]; return a[c] + (b[c] - a[c]) * (x - a[0]) / (b[0] - a[0]); };
  // Ajustes de fábrica (fifaGameSettings: altura 10 y zoom 10): 112,5 cm más baja y .003 rad más. El ángulo del archivo es el horizontal de una pantalla 4:3 (0x82980e40)
  const angulo = zoom => 2 * Math.atan(.75 * Math.tan((.610865 + .003 + zoom) / 2)) * 180 / Math.PI, BAJA = 112.5 * cm;
  const encoge = (v, ref, real) => Math.abs(v) > ref ? v * cm - S(v) * (ref * cm - real) : v / ref * real;

  // aspecto de la pista dibujada por código (página pública): [suelo, zonas, chapa, franja, fachada, marcos, cielo]. Inventado: no es del juego
  const TEMAS = { '1010_3': ['#7f8584', '#2f7f86', '#3c4c5c', '#e8b23a', '#9a5b48', '#d8cdb8', 0xc9d6dc], '1046_1': ['#8d8a94', '#5a4b8c', '#33365a', '#f0efe8', '#cfc3a6', '#8b8f96', 0xd5dbe8], '1047_1': ['#a39a88', '#b5533c', '#7a3b2e', '#f1d9a0', '#d99a5b', '#f3e6cc', 0xf0dcc0], '1051_1': ['#6f7f78', '#d9722e', '#24463c', '#f4f1e6', '#5b3a33', '#f4f1e6', 0xbfd0d2] };

  globalThis.Escena = class {
    constructor(lienzoDom) {
      const r = this.r = new THREE.WebGLRenderer({ canvas: lienzoDom, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping;
      const s = this.s = new THREE.Scene(); s.background = new THREE.Color(0xc9d6dc); s.fog = new THREE.Fog(0xc9d6dc, 60, 140);
      s.add(this.hemi = new THREE.HemisphereLight(0xffffff, 0x8f8a80, 2.1)); const L = this.sol = new THREE.DirectionalLight(0xffe6c4, 2.3); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); Object.assign(L.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 50 }); L.shadow.bias = -.0006; L.shadow.normalBias = .03; s.add(L, L.target);
      this.dibujada = []; this.tema('1010_3'); // la pista dibujada por código: solo mientras carga la del juego
      this.golpeRed = [0, 0];
      const b = this.balon = new THREE.Mesh(new THREE.SphereGeometry(P.balon, 24, 18), lam({ map: lienzo(256, 128, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#e8451f'; for (let i = 0; i < 4; i++) for (const [y, d] of [[32, 0], [96, 32]]) { g.beginPath(); for (let k = 0; k < 5; k++) g.lineTo(i * 64 + 32 + d + Math.sin(k * 1.257) * 17, y - Math.cos(k * 1.257) * 17); g.fill(); } }), emissive: 0x3a3a3a })); s.add(b);
      const m = this.sombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: lienzo(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#000'); q.addColorStop(.55, 'rgba(0,0,0,.85)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .012; m.renderOrder = 2; s.add(m);
      this.cam = new THREE.PerspectiveCamera(30, 1, .5, 200); this.foco = V3(); this.lleva = this.vuelta = this.zoom = this.estilo = 0; this.rampa = 13; this.px = Math.min(devicePixelRatio, 1.5); this.mide(); addEventListener('resize', () => this.mide());
    }
    mide() { const c = this.cam, a = c.aspect = innerWidth / innerHeight; this.r.setPixelRatio(this.px); this.r.setSize(innerWidth, innerHeight, false); c.updateProjectionMatrix(); }
    pon(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); this.s.add(o); return o; }
    tema(id) { // rehace la pista dibujada con el aspecto de esa calle
      if (!TEMAS[id] || this.T === TEMAS[id]) return; this.T = TEMAS[id]; const s = this.s, n0 = s.children.length - this.dibujada.length;
      for (const o of this.dibujada) { s.remove(o); o.traverse(m => { m.geometry?.dispose(); m.material?.map?.dispose(); m.material?.dispose(); }); }
      s.background.set(this.T[6]); s.fog.color.set(this.T[6]); this.suelo(); this.jaula(); this.calle(); this.redes = [-1, 1].map(x => this.porteria(x)); this.dibujada = s.children.slice(n0);
    }
    suelo() {
      const X = 56, w = P.L * 2 * X, h = P.W * 2 * X, t = lienzo(w, h, g => {
        g.fillStyle = this.T[0]; g.fillRect(0, 0, w, h); g.globalAlpha = .07; for (let i = 0; i < 9000; i++) { g.fillStyle = i % 2 ? '#fff' : '#000'; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } g.globalAlpha = 1;
        const cx = w / 2, cy = h / 2, aw = P.areaW * X, al = P.areaL * X; g.fillStyle = this.T[1]; g.fillRect(0, cy - aw, al, aw * 2); g.fillRect(w - al, cy - aw, al, aw * 2); g.beginPath(); g.arc(cx, cy, P.circulo * X, 0, 7); g.fill();
        g.globalAlpha = .1; g.strokeStyle = '#000'; g.lineWidth = 2; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * w / 8, 0); g.lineTo(i * w / 8, h); g.stroke(); } for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(0, i * h / 5); g.lineTo(w, i * h / 5); g.stroke(); } g.globalAlpha = 1; // juntas del hormigón
        g.strokeStyle = g.fillStyle = '#f4f1e6'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, h); g.stroke(); g.beginPath(); g.arc(cx, cy, P.circulo * X, 0, 7); g.stroke(); g.strokeRect(-5, cy - aw, al + 5, aw * 2); g.strokeRect(w - al, cy - aw, al + 5, aw * 2); g.strokeRect(4, 4, w - 8, h - 8);
        for (const x of [cx, P.penalti * X, w - P.penalti * X]) { g.beginPath(); g.arc(x, cy, 7, 0, 7); g.fill(); }
      });
      const f = this.pon(new THREE.PlaneGeometry(P.L * 2, P.W * 2), lam({ map: t })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true;
      this.pon(new THREE.PlaneGeometry(160, 120), lam({ color: 0x5c5f60 }), 0, -.03, 0).rotation.x = -Math.PI / 2;
    }
    jaula() { // chapa abajo y valla arriba. Solo se ve por dentro: la del lado de la cámara no tapa
      const chapa = 1.25, H = P.pared, G = P.porW, K = P.porH, tc = lienzo(256, 128, g => { g.fillStyle = this.T[2]; g.fillRect(0, 0, 256, 128); g.fillStyle = this.T[3]; g.fillRect(0, 0, 256, 14); g.fillStyle = 'rgba(0,0,0,.22)'; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 14, 4, 114); g.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 4; i++) g.fillRect(i * 64 + 4, 14, 6, 114); });
      const tv = lienzo(64, 64, g => { g.strokeStyle = '#dfe5e8'; g.lineWidth = 4; for (const d of [-64, 0, 64]) { g.beginPath(); g.moveTo(d, 0); g.lineTo(d + 64, 64); g.moveTo(d + 64, 0); g.lineTo(d, 64); g.stroke(); } }); for (const t of [tc, tv]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
      const mc = lam({ map: tc }), mv = lam({ map: tv, transparent: true, opacity: .75, depthWrite: false }), pos = [];
      const panel = (w, y0, y1, x, z, giro, m, paso) => { const g = new THREE.PlaneGeometry(w, y1 - y0), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / paso, m === mv ? u.getY(i) * (y1 - y0) / paso : u.getY(i)); this.pon(g, m, x, (y0 + y1) / 2, z).rotation.y = giro; };
      for (const s of [-1, 1]) {
        const a = s < 0 ? 0 : Math.PI, b = -s * Math.PI / 2, l = P.W - G; panel(P.L * 2, 0, chapa, 0, s * P.W, a, mc, 4); panel(P.L * 2, chapa, H, 0, s * P.W, a, mv, .3);
        for (const z of [-1, 1]) { panel(l, 0, chapa, s * P.L, z * (G + l / 2), b, mc, 4); panel(l, chapa, H, s * P.L, z * (G + l / 2), b, mv, .3); pos.push([s * (P.L + .06), z * P.W], [s * (P.L + .06), z * (P.W + G) / 2]); } panel(G * 2, K, H, s * P.L, 0, b, mv, .3);
      }
      const n = 8; for (let i = 1; i < n; i++) pos.push([(i / n * 2 - 1) * P.L, -P.W - .06]); const I = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .05, H, 6), lam({ color: 0x98a3aa }), pos.length), M = new THREE.Matrix4(); pos.forEach(([x, z], i) => I.setMatrixAt(i, M.makeTranslation(x, H / 2, z))); this.s.add(I);
      const tubo = lam({ color: 0x98a3aa }); this.pon(new THREE.BoxGeometry(P.L * 2, .08, .08), tubo, 0, H, -P.W); for (const s of [-1, 1]) this.pon(new THREE.BoxGeometry(.08, .08, P.W * 2), tubo, s * P.L, H, 0);
    }
    calle() { // fachadas de ladrillo con persianas detrás de la valla
      const t = lienzo(512, 512, g => {
        g.fillStyle = this.T[4]; g.fillRect(0, 0, 512, 512); g.fillStyle = 'rgba(0,0,0,.13)'; for (let y = 0; y < 512; y += 10) { g.fillRect(0, y, 512, 2); for (let x = y / 10 % 2 * 14; x < 512; x += 28) g.fillRect(x, y, 2, 10); }
        g.fillStyle = this.T[5]; g.fillRect(0, 330, 512, 10); for (const y of [40, 190]) for (const x of [40, 170, 300, 420]) { g.fillStyle = this.T[5]; g.fillRect(x - 6, y - 6, 72, 102); g.fillStyle = '#2d3a45'; g.fillRect(x, y, 60, 90); g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x, y, 26, 90); }
        [['#46626b', 24], ['#b8862f', 268]].forEach(([c, x]) => { g.fillStyle = c; g.fillRect(x, 366, 200, 146); g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 366; y < 512; y += 12) g.fillRect(x, y, 200, 4); });
      }); t.wrapS = THREE.RepeatWrapping; const m = lam({ map: t }), fach = (w, x, z, r) => { const g = new THREE.PlaneGeometry(w, 11), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * w / 11); this.pon(g, m, x, 5.5, z).rotation.y = r; };
      fach(77, 0, -P.W - 7, 0); for (const s of [-1, 1]) fach(44, s * (P.L + 7), 0, -s * Math.PI / 2); this.pon(new THREE.BoxGeometry(77, .16, 3), lam({ color: 0xa9a69d }), 0, .05, -P.W - 5.5);
    }
    porteria(s) {
      const G = new THREE.Group(), bl = lam({ color: 0xffffff, emissive: 0x444444 }), R = .05, { porW: W, porH: H, porD: D } = P, palo = (l, y, z, eje) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(R, R, l, 10), bl); c.position.set(0, y, z); if (eje) c.rotation.x = Math.PI / 2; c.castShadow = true; G.add(c); }; palo(H + R, (H + R) / 2, -W - R); palo(H + R, (H + R) / 2, W + R); palo(W * 2 + R * 4, H + R, 0, 1);
      const N = new THREE.Group(), t = lienzo(64, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(0, 0, 64, 64); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .85, side: 2, depthWrite: false }), A = D / 3; // el fondo mide 1 pie arriba y 3 abajo
      const cara = (...p) => { const g = new THREE.BufferGeometry(), u = p.map(([x, y, z]) => p.every(q => Math.abs(q[2] - p[0][2]) < .01) ? [x, y] : [z, x + y]).flat().map(v => v / .16); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex([0, 1, 2, 0, 2, 3]); N.add(new THREE.Mesh(g, m)); };
      cara([0, H, -W], [A, H, -W], [A, H, W], [0, H, W]); cara([A, H, -W], [D, 0, -W], [D, 0, W], [A, H, W]); for (const z of [-W, W]) cara([0, 0, z], [D, 0, z], [A, H, z], [0, H, z]);
      const f = new THREE.Mesh(new THREE.PlaneGeometry(D, W * 2), lam({ color: 0x6d7372 })); f.rotation.x = -Math.PI / 2; f.position.set(D / 2, -.005, 0); G.add(f, N); G.position.x = s * P.L; if (s < 0) G.rotation.y = Math.PI; this.s.add(G); return N;
    }
    // partido: un aro del color del equipo bajo cada uno (el que se lleva, entero y con la carga del tiro alrededor) y una flecha sobre su cabeza. Aro de SuperSlopFutbol
    aros(cols) {
      for (const a of this.A || []) { this.s.remove(a); a.material.dispose(); } const g = this.gA ??= new THREE.PlaneGeometry(1.5, 1.5); this.A = cols.map(c => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(c) }, me: { value: 0 }, pw: { value: 0 } }, vertexShader: 'varying vec2 u; void main() { u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform vec3 c; uniform float me, pw; varying vec2 u; float band(float r, float a, float b) { float w = fwidth(r); return smoothstep(a - w, a, r) * (1. - smoothstep(b, b + w, r)); }
          void main() { float r = length(u), g = atan(u.x, -u.y) / 6.2832 + .5; float n = band(r, .49, .62); vec4 o = vec4(c * n, band(r, .44, .67) * .45 + n * .5); if (r < .44) o = vec4(c, .16); if (me > .5) { o = vec4(vec3(1.), band(r, .5, .66)); float d = band(r, .72, .94); if (pw > 0. && d > 0.) o = vec4(g < pw ? mix(vec3(1., .85, .2), vec3(1., .2, .1), g) : vec3(.08, .1, .25), d * (g < pw ? 1. : .45)); } if (o.a < .01) discard; gl_FragColor = o; }` })); m.rotation.x = -Math.PI / 2; m.position.y = .02; m.renderOrder = 90; m.material.polygonOffset = true; m.material.polygonOffsetFactor = m.material.polygonOffsetUnits = -4; this.s.add(m); return m; });
      if (!this.flecha) { this.flecha = new THREE.Mesh(new THREE.ConeGeometry(.17, .3, 4), new THREE.MeshBasicMaterial({ color: 0xffffff })); this.flecha.rotation.x = Math.PI; this.s.add(this.flecha); this.flecha2 = this.flecha.clone(); this.flecha2.material = this.flecha.material.clone(); this.s.add(this.flecha2); } this.flecha.visible = this.flecha2.visible = false;
      const n = cols.length ? 17 : 6, S = this.sol.shadow; Object.assign(S.camera, { left: -n, right: n, top: n, bottom: -n, far: 70 }); S.camera.updateProjectionMatrix(); S.mapSize.set(n > 6 ? 2048 : 1024, n > 6 ? 2048 : 1024); S.map?.dispose(); S.map = null;
    }
    gol(x) { this.golpeRed[x > 0 ? 1 : 0] = 1; }
    ponPista(id, D) { this.est?.fuera(); for (const o of this.dibujada) o.visible = false; const e = this.est = new Estadio(D); this.sitio = parseInt(id); this.s.add(e.g); this.redes = e.redes; this.cam.far = 900; this.hemi.intensity = 2.1 * e.luz; this.sol.intensity = 2.3 * e.luz; }
    golpe() { this.rampa = 0; } // el balón sale golpeado: la cámara arranca poco a poco
    // b: balón · p: jugador que lo lleva o lo llevó · con: lo lleva · dx, dz: metros que ha rodado
    pinta(b, p, con, dx, dz, dt) {
      const o = this.balon, l = Math.hypot(dx, dz); if (l > 1e-5 && l < 2) o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V3(dz / l, 0, -dx / l), l / P.balon)); o.position.set(b.x, b.y, b.z);
      const h = Math.max(0, b.y - P.balon), m = this.sombra; m.position.x = b.x; m.position.z = b.z; m.scale.setScalar(P.balon * 2.6 * (1 + h * .28)); m.material.opacity = .7 / (1 + h * .35); // justo debajo del balón: al subir, crece y se aclara
      const c = this.A?.length ? this.foco : p; this.sol.target.position.set(c.x, 0, c.z); this.sol.position.set(c.x - 7, 17, c.z + 8);
      this.redes.forEach((n, i) => { const k = this.golpeRed[i] = Math.max(0, this.golpeRed[i] - dt * 1.4); n.scale.x = 1 + Math.sin(k * 22) * k * .3; }); this.camara(b, p, con, dt); this.r.render(this.s, this.cam);
    }
    // Seguimiento DEL JUEGO (0x829a0a88, 0x829878c8 y «gameplay_cam_tele» de attribdb.vlt): va al balón; si el mismo jugador lo lleva más de 25 tics, pasa a él en 45, y al soltarlo vuelve al balón en otros 45. Avanza un 15 % por tic y, tras un golpeo, arranca en 13 tics
    camara(b, p, con, dt) {
      const c = this.cam, f = this.foco, n = dt * 60; if (con) { this.lleva = Math.min(70, this.lleva + n); this.vuelta = 0; } else { if (this.lleva > 25) this.vuelta = 45; this.lleva = 0; this.vuelta = Math.max(0, this.vuelta - n); } this.rampa = Math.min(13, this.rampa + n);
      const o = con ? p : f, u = (con ? Math.max(0, this.lleva - 25) : this.vuelta) / 45, k = dt ? (1 - .85 ** n) * this.rampa / 13 : 1; f.x += (b.x + (o.x - b.x) * u - f.x) * k; f.z += (b.z + (o.z - b.z) * u - f.z) * k;
      if (this.plano) { const [x, y, z] = this.plano; c.position.set(x, y, z); c.lookAt(f.x, .7 + b.y * .4, f.z); c.fov = 30; c.updateProjectionMatrix(); c.updateMatrixWorld(); return; } // repetición (APROX: el sitio de la cámara)
      this.estilo *= .98 ** n; this.zoom += (-.15 * this.estilo - this.zoom) * (1 - .983 ** n); const q = Math.min(0, this.zoom + .003) * cm; // estilo: 1 = jugada vistosa, y se acerca (APROX: cuándo; el juego lo saca de su puntuación)
      const s = f.x / P.L, a = f.z / P.W, x = encoge(tabla(LARGO, s * 6150, 1), 6150, P.L), za = tabla(ANCHO, a * 4100, 1), zm = tabla(ANCHO, a * 4100, 2), z = encoge(za, 4100, P.W), m = encoge(zm, 4100, P.W);
      c.position.set(x, ALTO / (za - zm) * (z - m) - BAJA, z); c.lookAt(x - 980 * q * s, 0, m - 1960 * q * a); c.fov = angulo(this.zoom); c.updateProjectionMatrix(); c.updateMatrixWorld();
    }
  };
}
