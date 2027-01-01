'use strict';
// ===== FIGURAS: los dos jugadores en 3D de «Seleccionar equipo», uno a cada lado =====
// Figuras.pon(caja, lado, id): pone en esa caja al personaje (lado 0 izquierda, 1 derecha); sin id, la vacía. Se puede llamar las veces que haga falta: con el mismo id solo lo cambia de caja · Figuras.quita(): para el dibujo y suelta la memoria de vídeo
// Del juego: el movimiento («FS4_CreatePlayer_Men_Idle_01», la espera del menú de crear jugador, 140 tics), los dedos («Left/Right_Relax_03», quietos) y la altura de cada futbolista (tabla players). La base no trae ningún movimiento con nombre de esta pantalla. Nuestro: la luz, la sombra, el encuadre y los pocos grados que se giran hacia el centro
{
  const CM = {puyol:178,iniesta:170,xavi:170,messi:169,valdes:183,pique:192,villa:175,alves:171,cesc:175,ramos:183,ozil:181,cristiano:186,benzema:184,casillas:182,pepe:188,kaka:186,xabialonso:183,higuain:184,kompany:192,silva:171,yayatoure:187,aguero:175,hart:196,balotelli:189,dzeko:193,nasri:177,boateng:192,robben:181,ribery:170,mariogomez:189,neuer:193,lahm:170,schweinsteiger:183,muller:186,terry:187,lampard:184,essien:177,drogba:189,cech:196,torres:183,ashleycole:176,agger:191,gerrard:183,downing:180,kuyt:184,reina:188,joseenrique:184,thiagosilva:183,robinho:172,seedorf:177,ibrahimovic:195,abbiati:191,nesta:187,pato:179,zanetti:178,sneijder:170,cambiasso:177,forlan:180,juliocesar:186,maicon:184,chiellini:186,pirlo:177,marchisio:179,delpiero:173,buffon:191,hierro:187,zico:173,cantona:188,butragueno:178,taffarel:183,matthaus:174,rivelino:173,milla:176};
  // L: tics · n: muestras, una cada 4 tics · S: postura de js/muestra.js, para Cuerpo · H: giros de los huesos «mueve» y sitio de la cadera, para Original · D: giros de los «dedos»
  const Z = FIGURAS_POSE; // assets/figuras.js
  const GIRO = .3, FOV = 16, MIN = 2.15, F = [null, null], s = new Float32Array(58); // MIN: metros que caben de alto como poco; si alguien mide más, la vista se aleja para los dos: el tamaño de uno respecto al otro es siempre el real
  let r = null, esc, cam, sombra, U = MIN, antes = 0, raf = 0, base = null, J;
  const i16 = b => new Int16Array(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer);
  const lee = () => { if (J) return; J = { i: 0, n: Z.n, L: 2 * (Z.n - 1), A: i16(Z.S) }; Z.H = i16(Z.H); Z.D = i16(Z.D); };
  // los 150 huesos en cada muestra, como los da el núcleo (8 números: giro, posición y escala); lo que el movimiento no toca, en su reposo
  const cuadros = () => {
    if (base) return base; const { de, f } = MODELS.huesos, b = new Float32Array(1200), N = 4 * Z.mueve.length + 3; for (let i = 0; i < 150; i++) b[8 * i + 3] = b[8 * i + 7] = 1;
    de.forEach((d, i) => { if (d < 0) return; b.set(f.q.subarray(4 * i, 4 * i + 4), 8 * d); b.set(f.t.subarray(3 * i, 3 * i + 3), 8 * d + 4); }); Z.dedos.forEach((d, k) => { for (let c = 0; c < 4; c++) b[8 * d + c] = Z.D[4 * k + c] / 32767; });
    return base = Array.from({ length: Z.n }, (_, m) => { const h = b.slice(); Z.mueve.forEach((d, k) => { for (let c = 0; c < 4; c++) h[8 * d + c] = Z.H[m * N + 4 * k + c] / 32767; }); for (let c = 0; c < 3; c++) h[20 + c] = Z.H[m * N + N - 3 + c] / 8192; return h; });
  };
  const abre = () => {
    lee(); r = new THREE.WebGLRenderer({ alpha: true, antialias: true }); r.setClearColor(0, 0); esc = new THREE.Scene(); cam = new THREE.PerspectiveCamera(FOV, 1, .5, 200);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; const L = new THREE.DirectionalLight(0xffffff, 1); L.position.copy(Luz.menu.sol).multiplyScalar(8); L.target.position.y = 1; L.position.y += 1; L.castShadow = true; L.shadow.mapSize.set(1024, 1024); Object.assign(L.shadow.camera, { left: -1.7, right: 1.7, top: 1.7, bottom: -1.7, near: 1, far: 16 }); L.shadow.bias = -.0006; L.shadow.normalBias = .02; esc.add(L, L.target); // solo para la sombra propia: el color lo calcula js/luz.js
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#000b'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    sombra = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); sombra.rotation.x = -Math.PI / 2; sombra.renderOrder = -1; esc.add(sombra);
  };
  // la malla y las texturas son las de MODELS, que comparte el partido: dispose solo las saca de la memoria de vídeo y vuelven solas si hacen falta
  const suelta = f => { const B = f.B; if (!B) return; f.B = null; B.fuera(); B.M.geo.dispose(); B.M.map.forEach(t => t.dispose()); };
  const trae = async (f, lado) => {
    const id = f.id; await new Promise(o => setTimeout(o, 120)); if (F[lado] !== f || f.id !== id) return; // al pasar deprisa por la lista no se carga nada
    let ok = true; try { await Carga.model(id); } catch { ok = false; } if (F[lado] !== f || f.id !== id) return;
    if (!r) abre(); suelta(f); if (!ok) return;
    const B = f.B = MODELS[id].orig ? new Original(id) : new Cuerpo(id), a = lado ? -GIRO : GIRO;
    if (B.k?.boneMatrices) { const e = (CM[id.split('_')[0]] || 182.88) / 182.88, y = (Math.PI / 2 + a) / 2; f.h = cuadros().map(b => { const h = b.slice(); h[9] = Math.sin(y); h[11] = Math.cos(y); h[15] = e; return h; }); } else { f.h = null; B.g.rotation.y = a; } // Original dibuja ya en el campo: su giro y su talla van en la raíz
    B.g.visible = false; esc.add(B.g); if (!raf) { antes = 0; raf = requestAnimationFrame(pinta); }
  };
  const pinta = t => {
    if (!F.some(f => f?.cv.isConnected)) return quita(); raf = requestAnimationFrame(pinta); if (t - antes < 31) return; const dt = Math.min(.1, (t - antes) / 1000); antes = t; // unos 30 por segundo; con la ventana oculta, el navegador lo para
    const V = F.filter(f => f?.B && f.cv.clientWidth), alto = Math.max(MIN, ...V.map(f => f.B.alto * 1.08)); U += (alto - U) * Math.min(1, dt * 10);
    for (const f of V) {
      const p = Math.min(devicePixelRatio, 1.5), w = Math.round(f.cv.clientWidth * p), h = Math.round(f.cv.clientHeight * p), B = f.B, m = (t * .06 + (f === F[1] ? Z.L / 2 : 0)) % Z.L / 4, k = Math.min(Z.n - 2, m | 0);
      if (f.cv.width !== w || f.cv.height !== h) { f.cv.width = w; f.cv.height = h; } if (r.domElement.width !== w || r.domElement.height !== h) r.setSize(w, h, false);
      if (f.h) B.pinta(f.h[k], f.h[k + 1], m - k); else B.pinta(muestra(s, J, 2 * m), 0, dt);
      cam.aspect = w / h; cam.position.set(0, U * .56, U / 2 / Math.tan(FOV * Math.PI / 360)); cam.lookAt(0, U * .47, 0); cam.updateProjectionMatrix(); sombra.scale.set(B.alto * .62, B.alto * .5, 1);
      B.g.visible = true; Luz.pon(Luz.menu); r.render(esc, cam); B.g.visible = false; const g = f.cv.getContext('2d'); g.clearRect(0, 0, w, h); g.drawImage(r.domElement, 0, 0);
    }
  };
  const quita = () => { cancelAnimationFrame(raf); raf = 0; F.forEach((f, i) => { if (f) { suelta(f); f.cv.remove(); F[i] = null; } }); if (!r) return; sombra.geometry.dispose(); sombra.material.map.dispose(); sombra.material.dispose(); Luz.suelta(); r.dispose(); r.forceContextLoss(); r = esc = cam = sombra = null; U = MIN; };
  globalThis.Figuras = {
    pon(caja, lado, id) {
      let f = F[lado]; if (!id || !caja.clientWidth) { if (f) { suelta(f); f.cv.remove(); F[lado] = null; } return; } // sin personaje, o con la caja oculta (móvil): no se carga nada
      if (!f) { f = F[lado] = { cv: document.createElement('canvas'), id: '', B: null }; f.cv.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none'; f.cv.setAttribute('aria-hidden', 'true'); }
      if (f.cv.parentNode !== caja) caja.append(f.cv); if (f.id !== id) { f.id = id; trae(f, lado); }
    },
    quita,
  };
}
