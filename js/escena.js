'use strict';
// ===== ESCENA: el balón, los aros, las luces y la cámara. La pista es la del disco (js/estadio.js) =====
{
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lam = o => new THREE.MeshLambertMaterial(o), P = PISTA, S = Math.sign;
  const lienzo = (w, h, f, rx = 0, ry = 0) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); } return t; };
  // Cámara «Tele Pos_Large» de fifacamera.dat (cm). El juego la define para un campo de 6150 × 4100 y la encoge a la pista conservando la inclinación (función 0x829945a0)
  const cm = PIE / 30.48, ALTO = 1900, LARGO = [[-6150, -4700], [-3250, -3250], [3250, 3250], [6150, 4700]], ANCHO = [[-4290, 5000, -1350], [0, 5600, 250], [4290, 5650, 1000]]; // [balón, cámara, mira]; en LARGO se ha centrado un desvío de 1,5 m que trae el archivo
  const tabla = (T, x, c) => { x = Math.max(T[0][0], Math.min(T.at(-1)[0], x)); let i = 1; while (i < T.length - 1 && x > T[i][0]) i++; const [a, b] = [T[i - 1], T[i]]; return a[c] + (b[c] - a[c]) * (x - a[0]) / (b[0] - a[0]); };
  // Ajustes de fábrica (fifaGameSettings: altura 10 y zoom 10): 112,5 cm más baja y .003 rad más. El ángulo del archivo es el horizontal de una pantalla 4:3 (0x82980e40)
  const angulo = zoom => 2 * Math.atan(.75 * Math.tan((.610865 + .003 + zoom) / 2)) * 180 / Math.PI, BAJA = 112.5 * cm;
  const encoge = (v, ref, real) => Math.abs(v) > ref ? v * cm - S(v) * (ref * cm - real) : v / ref * real;

  globalThis.Escena = class {
    constructor(lienzoDom) {
      const r = this.r = new THREE.WebGLRenderer({ canvas: lienzoDom, antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping;
      const s = this.s = new THREE.Scene(); s.background = new THREE.Color(0xc9d6dc); s.fog = new THREE.Fog(0xc9d6dc, 60, 140);
      s.add(this.hemi = new THREE.HemisphereLight(0xffffff, 0x8f8a80, 2.1)); const L = this.sol = new THREE.DirectionalLight(0xffe6c4, 2.3); L.castShadow = true; L.shadow.mapSize.set(1024, 1024); Object.assign(L.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 50 }); L.shadow.bias = -.0006; L.shadow.normalBias = .03; s.add(L, L.target);
      this.redes = []; // las pone ponPista
      this.golpeRed = [0, 0];
      const b = this.balon = new THREE.Mesh(new THREE.SphereGeometry(P.balon, 24, 18), lam({ map: lienzo(256, 128, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#e8451f'; for (let i = 0; i < 4; i++) for (const [y, d] of [[32, 0], [96, 32]]) { g.beginPath(); for (let k = 0; k < 5; k++) g.lineTo(i * 64 + 32 + d + Math.sin(k * 1.257) * 17, y - Math.cos(k * 1.257) * 17); g.fill(); } }), emissive: 0x3a3a3a })); s.add(b); this.balones = { '': [b.geometry, b.material] }; this.alumbra();
      const m = this.sombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: lienzo(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#000'); q.addColorStop(.55, 'rgba(0,0,0,.85)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .012; m.renderOrder = 2; s.add(m);
      this.cam = new THREE.PerspectiveCamera(30, 1, .5, 200); this.foco = V3(); this.lleva = this.vuelta = this.zoom = this.estilo = 0; this.cerca = 1; /* zoom elegido en el menú: 1 = el de fábrica del juego */ this.rampa = 13; this.px = Math.min(devicePixelRatio, 1.5); this.mide(); addEventListener('resize', () => this.mide());
    }
    mide() { const c = this.cam, a = c.aspect = innerWidth / innerHeight; this.r.setPixelRatio(this.px); this.r.setSize(innerWidth, innerHeight, false); c.updateProjectionMatrix(); }
    // partido: un aro del color del equipo bajo cada uno (el que se lleva, entero y con la carga del tiro alrededor) y una flecha sobre su cabeza. Aro de SuperSlopFutbol
    aros(cols) {
      for (const a of this.A || []) { this.s.remove(a); a.material.dispose(); } const g = this.gA ??= new THREE.PlaneGeometry(1.5, 1.5); this.A = cols.map(c => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(c) }, me: { value: 0 }, pw: { value: 0 } }, vertexShader: 'varying vec2 u; void main() { u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform vec3 c; uniform float me, pw; varying vec2 u; float band(float r, float a, float b) { float w = fwidth(r); return smoothstep(a - w, a, r) * (1. - smoothstep(b, b + w, r)); }
          void main() { float r = length(u), g = atan(u.x, -u.y) / 6.2832 + .5; float n = band(r, .49, .62); vec4 o = vec4(c * n, band(r, .44, .67) * .45 + n * .5); if (r < .44) o = vec4(c, .16); if (me > .5) { o = vec4(vec3(1.), band(r, .5, .66)); float d = band(r, .72, .94); if (pw > 0. && d > 0.) o = vec4(g < pw ? mix(vec3(1., .85, .2), vec3(1., .2, .1), g) : vec3(.08, .1, .25), d * (g < pw ? 1. : .45)); } if (o.a < .01) discard; gl_FragColor = o; }` })); m.rotation.x = -Math.PI / 2; m.position.y = .02; m.renderOrder = 90; m.material.polygonOffset = true; m.material.polygonOffsetFactor = m.material.polygonOffsetUnits = -4; this.s.add(m); return m; });
      if (!this.flecha) { this.flecha = new THREE.Mesh(new THREE.ConeGeometry(.17, .3, 4), new THREE.MeshBasicMaterial({ color: 0xffffff })); this.flecha.rotation.x = Math.PI; this.s.add(this.flecha); this.flecha2 = this.flecha.clone(); this.flecha2.material = this.flecha.material.clone(); this.s.add(this.flecha2); } this.flecha.visible = this.flecha2.visible = false;
      const n = cols.length ? 17 : 6, S = this.sol.shadow; Object.assign(S.camera, { left: -n, right: n, top: n, bottom: -n, far: 70 }); S.camera.updateProjectionMatrix(); S.mapSize.set(n > 6 ? 2048 : 1024, n > 6 ? 2048 : 1024); S.map?.dispose(); S.map = null;
    }
    gol(x) { this.golpeRed[x > 0 ? 1 : 0] = 1; }
    ponBalon(M) { // M: un balón del disco (Carga.balon) o null para el nuestro. Su malla mide unas 10 unidades de radio: se ajusta a P.balon, que es el tamaño con el que choca
      const K = this.balones, k = M ? M.idx : ''; if (!K[k]) {
        const de = (s, T) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), g = new THREE.BufferGeometry(), p = Float32Array.from(de(M.pos, Int16Array)); let r = 0; for (let i = 0; i < p.length; i += 3) r = Math.max(r, Math.hypot(p[i], p[i + 1], p[i + 2])); for (let i = 0; i < p.length; i++) p[i] *= P.balon / r;
        g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(de(M.nor, Int8Array), x => x / 127), 3)); g.setAttribute('uv', new THREE.BufferAttribute(de(M.uv, Float32Array), 2)); g.setIndex(new THREE.BufferAttribute(de(M.idx, Uint16Array), 1));
        const t = new THREE.Texture(M.img), c = this.balones[''][1].map; t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = c.encoding; if ('colorSpace' in c) t.colorSpace = c.colorSpace; t.anisotropy = 8; t.needsUpdate = true; K[k] = [g, lam({ map: t, emissive: 0x3a3a3a, emissiveMap: t })];
      } [this.balon.geometry, this.balon.material] = K[k];
    }
    ponPista(id, D) { this.est?.fuera(); const e = this.est = new Estadio(D); this.sitio = parseInt(id); this.s.add(e.g); this.redes = e.redes; this.cam.far = 900; this.alumbra(LUCES[id]); }
    // la luz de los jugadores es la de la pista (js/luces.js): sus colores, de dónde viene el sol y cuánto manda sobre el cielo. APROX: el total se acerca a 1 para que en las oscuras se vean, y al sol se le baja la altura para que dé en las caras
    alumbra(L = { s: [1, 1, 1], b: [.8, .8, .8], l: [1, .95, .85], d: [-.35, .84, .415], m: 1, g: '' }) {
      const lum = c => Math.max(.02, c[0] * .3 + c[1] * .59 + c[2] * .11), tono = (c, u) => c.map(x => 1 + (Math.max(0, x) / lum(c) - 1) * u), T = Math.PI * Math.max(.85, Math.min(1.2, .62 + .4 * L.m)), so = Math.max(.35, Math.min(.62, lum(L.l) * L.d[1] / L.m)); // so: parte de la luz que es sol
      this.hemi.color.setRGB(...tono(L.s, .5)); this.hemi.groundColor.setRGB(...tono(L.b, .35)).multiplyScalar(.62); this.hemi.intensity = T * (1 - so) * 1.25; this.sol.color.setRGB(...tono(L.l, .7)); this.sol.intensity = T * so * 1.25; if (this.est) this.est.sombra.opacity = .2 + .4 * so;
      const a = Math.atan2(L.d[0], L.d[2]), h = Math.min(.96, Math.asin(L.d[1])); this.dirSol = V3(Math.cos(h) * Math.sin(a), Math.sin(h), Math.cos(h) * Math.cos(a)).multiplyScalar(22); this.casillas = L.g ? Uint8Array.from(atob(L.g), c => c.charCodeAt(0)) : null;
    }
    // lo que alumbra el trozo de suelo que pisa B, entre las cuatro casillas más cercanas; llega poco a poco
    lugar(B, dt) {
      const G = this.casillas; let v = 1; if (G) { const p = B.g.position, x = Math.max(0, Math.min(30.999, (p.x / P.X + 1) * 16 - .5)), z = Math.max(0, Math.min(18.999, (p.z / P.W + 1) * 10 - .5)), i = x | 0, j = z | 0, u = x - i, w = z - j, k = j * 32 + i; v = Math.max(.62, Math.min(1.15, .3 + .7 * ((G[k] * (1 - u) + G[k + 1] * u) * (1 - w) + (G[k + 32] * (1 - u) + G[k + 33] * u) * w) / 128)); }
      B.lugar.value += (v - B.lugar.value) * (dt ? Math.min(1, dt * 9) : 1);
    }
    corta(plano, mira, foco) { this.plano = plano; this.mira = mira; if (foco) { this.foco.set(foco.x, 0, foco.z); this.lleva = this.vuelta = 0; } }
    golpe() { this.rampa = 0; } // el balón sale golpeado: la cámara arranca poco a poco
    // b: balón · p: jugador que lo lleva o lo llevó · con: lo lleva · dx, dz: metros que ha rodado
    pinta(b, p, con, dx, dz, dt) {
      const o = this.balon, l = Math.hypot(dx, dz); if (l > 1e-5 && l < 2) o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V3(dz / l, 0, -dx / l), l / P.balon)); o.position.set(b.x, b.y, b.z);
      const h = Math.max(0, b.y - P.balon), m = this.sombra; m.position.x = b.x; m.position.z = b.z; m.scale.setScalar(P.balon * 2.6 * (1 + h * .28)); m.material.opacity = .7 / (1 + h * .35); // justo debajo del balón: al subir, crece y se aclara
      const c = this.A?.length ? this.foco : p; this.sol.target.position.set(c.x, 0, c.z); this.sol.position.copy(this.dirSol).add(this.sol.target.position);
      this.redes.forEach((n, i) => { const k = this.golpeRed[i] = Math.max(0, this.golpeRed[i] - dt * 1.4); n.scale.x = 1 + Math.sin(k * 22) * k * .3; }); this.camara(b, p, con, dt); this.r.render(this.s, this.cam);
    }
    // Seguimiento DEL JUEGO (0x829a0a88, 0x829878c8 y «gameplay_cam_tele» de attribdb.vlt): va al balón; si el mismo jugador lo lleva más de 25 tics, pasa a él en 45, y al soltarlo vuelve al balón en otros 45. Avanza un 15 % por tic y, tras un golpeo, arranca en 13 tics
    camara(b, p, con, dt) {
      const c = this.cam, f = this.foco, n = dt * 60; if (con) { this.lleva = Math.min(70, this.lleva + n); this.vuelta = 0; } else { if (this.lleva > 25) this.vuelta = 45; this.lleva = 0; this.vuelta = Math.max(0, this.vuelta - n); } this.rampa = Math.min(13, this.rampa + n);
      const o = con ? p : f, u = (con ? Math.max(0, this.lleva - 25) : this.vuelta) / 45, k = dt ? (1 - .85 ** n) * this.rampa / 13 : 1; f.x += (b.x + (o.x - b.x) * u - f.x) * k; f.z += (b.z + (o.z - b.z) * u - f.z) * k;
      if (this.plano) { const [x, y, z] = this.plano; c.position.set(x, y, z); const m = this.mira; if (m) c.lookAt(m.x, .75, m.z); else c.lookAt(f.x, .7 + b.y * .4, f.z); c.fov = 30; c.zoom = 1; c.updateProjectionMatrix(); c.updateMatrixWorld(); return; } // celebración (mira: al goleador) y repetición (APROX: el sitio de la cámara)
      this.estilo *= .98 ** n; this.zoom += (-.15 * this.estilo - this.zoom) * (1 - .983 ** n); const q = Math.min(0, this.zoom + .003) * cm; // estilo: 1 = jugada vistosa, y se acerca (APROX: cuándo; el juego lo saca de su puntuación)
      const s = f.x / P.L, a = f.z / P.W, x = encoge(tabla(LARGO, s * 6150, 1), 6150, P.L), za = tabla(ANCHO, a * 4100, 1), zm = tabla(ANCHO, a * 4100, 2), z = encoge(za, 4100, P.W), m = encoge(zm, 4100, P.W);
      c.position.set(x, ALTO / (za - zm) * (z - m) - BAJA, z); c.lookAt(x - 980 * q * s, 0, m - 1960 * q * a); c.fov = angulo(this.zoom); c.zoom = this.cerca; c.updateProjectionMatrix(); c.updateMatrixWorld();
    }
  };
}
