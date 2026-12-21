// Mate y paquete de La Gran Comisión en 3D (three.js), girables arrastrando.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- utilidades de texturas dibujadas a mano ---------- */
function lienzo(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function aleatorio(semilla) {
  let s = semilla;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
function textura(c, repetir = false) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repetir) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Calabaza: marrón rojizo con vetas y una hoja burilada al frente
function texturaCalabaza() {
  const [c, x] = lienzo(1024, 512);
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#6a2d1b'); g.addColorStop(.55, '#4e2113'); g.addColorStop(1, '#2e120a');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  const r = aleatorio(7);
  for (let i = 0; i < 2600; i++) {               // poros y manchitas
    x.fillStyle = `rgba(${r() < .5 ? '30,10,5' : '150,80,50'},${r() * .12})`;
    x.beginPath(); x.ellipse(r() * 1024, r() * 512, r() * 6 + 1, r() * 3 + .5, r() * 3, 0, 7); x.fill();
  }
  for (let i = 0; i < 40; i++) {                 // vetas verticales suaves
    x.strokeStyle = `rgba(20,6,2,${r() * .12})`; x.lineWidth = r() * 3 + 1;
    const px = r() * 1024; x.beginPath(); x.moveTo(px, 0);
    x.bezierCurveTo(px + 20, 170, px - 20, 340, px + 10, 512); x.stroke();
  }
  // hoja burilada (al frente: u ≈ 0.25)
  x.save(); x.translate(256, 250); x.rotate(-.15);
  x.strokeStyle = 'rgba(25,8,3,.55)'; x.fillStyle = 'rgba(25,8,3,.18)'; x.lineWidth = 5;
  x.beginPath(); x.moveTo(0, 95); x.bezierCurveTo(-75, 40, -70, -60, 0, -105); x.bezierCurveTo(70, -60, 75, 40, 0, 95);
  x.fill(); x.stroke();
  x.lineWidth = 4; x.beginPath(); x.moveTo(0, 120); x.lineTo(0, -80); x.stroke();
  for (let k = -2; k <= 2; k++) {
    const yy = k * 30;
    x.beginPath(); x.moveTo(0, yy + 10); x.lineTo(-36 + Math.abs(k) * 6, yy - 22); x.stroke();
    x.beginPath(); x.moveTo(0, yy + 10); x.lineTo(36 - Math.abs(k) * 6, yy - 22); x.stroke();
  }
  x.restore();
  return textura(c);
}

// Yerba: verde con granitos y palitos
function texturaYerba() {
  const [c, x] = lienzo(512, 512);
  x.fillStyle = '#5a6b2a'; x.fillRect(0, 0, 512, 512);
  const r = aleatorio(11);
  const tonos = ['#8fa34a', '#4a5a1c', '#a9b263', '#738634', '#3b4916', '#9c9158', '#62762a'];
  for (let i = 0; i < 14000; i++) {
    x.fillStyle = tonos[(r() * tonos.length) | 0];
    x.fillRect(r() * 512, r() * 512, r() * 4 + 1, r() * 3 + 1);
  }
  for (let i = 0; i < 160; i++) {                // palitos
    x.strokeStyle = r() < .5 ? '#d9cc94' : '#bfae72'; x.lineWidth = r() * 2 + 1.5;
    const px = r() * 512, py = r() * 512, a = r() * 6.3, l = r() * 14 + 6;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  return textura(c, true);
}

// Paquete: las caras son fotos reales del paquete (enderezadas); arriba y abajo, papel liso
function papelMadera(x, w, h, semilla) {
  x.fillStyle = '#b89a72'; x.fillRect(0, 0, w, h);
  const r = aleatorio(semilla);
  for (let i = 0; i < w * h / 90; i++) {
    x.fillStyle = `rgba(${r() < .5 ? '120,85,45' : '235,210,170'},${r() * .16})`;
    x.fillRect(r() * w, r() * h, r() * 9 + 1, r() * 1.6 + .4);
  }
}

async function texturasPaquete() {
  const cargador = new THREE.TextureLoader();
  const foto = async (src) => {
    const t = await cargador.loadAsync(src);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const [frente, dorso, costadoQR, costadoTabla] = await Promise.all(
    ['img/paquete-frente.jpg', 'img/paquete-dorso.jpg', 'img/paquete-costado-qr.jpg', 'img/paquete-costado-nutricional.jpg'].map(foto));
  const [ct, t] = lienzo(256, 128); papelMadera(t, 256, 128, 13);
  const [cb, b] = lienzo(256, 128); b.fillStyle = '#183526'; b.fillRect(0, 0, 256, 128);
  return { frente, dorso, costadoQR, costadoTabla, tapa: textura(ct), base: textura(cb) };
}

/* ---------- piezas 3D ---------- */
function hoja(color) {
  const s = new THREE.Shape();
  s.moveTo(0, -.5); s.bezierCurveTo(-.36, -.2, -.3, .25, 0, .5); s.bezierCurveTo(.3, .25, .36, -.2, 0, -.5);
  const g = new THREE.ShapeGeometry(s, 24);
  const pos = g.attributes.position;              // la curvamos un poco
  for (let i = 0; i < pos.count; i++) pos.setZ(i, -Math.pow(pos.getX(i) * 2.2, 2) * .08 + Math.sin(pos.getY(i) * 3) * .03);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: .55, envMapIntensity: .6, side: THREE.DoubleSide }));
  const nervio = new THREE.Mesh(new THREE.CylinderGeometry(.008, .012, 1.05, 6),
    new THREE.MeshStandardMaterial({ color: '#d9e8b8', roughness: .6 }));
  nervio.position.z = .012; m.add(nervio);
  return m;
}

function sombraSuelo(ancho, opacidad = .45) {
  const [c, x] = lienzo(256, 256);
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, `rgba(0,0,0,${opacidad})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, ancho),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

function crearMate() {
  const grupo = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#c9cdcd', metalness: 1, roughness: .28 });

  // Calabaza (torno)
  const perfil = [[0, 0], [.28, .015], [.55, .1], [.74, .3], [.82, .55], [.8, .8], [.72, 1.0], [.62, 1.13], [.55, 1.2], [.53, 1.21], [.5, 1.18], [.46, 1.05]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const perfilSuave = new THREE.SplineCurve(perfil).getPoints(90);   // curva sin quiebres
  const calabaza = new THREE.Mesh(new THREE.LatheGeometry(perfilSuave, 128),
    new THREE.MeshStandardMaterial({ map: texturaCalabaza(), roughness: .58, metalness: 0, envMapIntensity: .45, side: THREE.DoubleSide }));
  calabaza.rotation.y = Math.PI;                  // la hoja burilada mira a cámara
  grupo.add(calabaza);

  // Virola de metal
  const perfilVirola = [[.535, 1.13], [.575, 1.15], [.6, 1.23], [.598, 1.3], [.58, 1.355], [.545, 1.375], [.5, 1.37], [.49, 1.33]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  grupo.add(new THREE.Mesh(new THREE.LatheGeometry(perfilVirola, 96), new THREE.MeshStandardMaterial({ color: '#e2e4e3', metalness: 1, roughness: .18, side: THREE.DoubleSide })));
  const borde = new THREE.Mesh(new THREE.TorusGeometry(.565, .018, 12, 96), metal);
  borde.rotation.x = Math.PI / 2; borde.position.y = 1.15; grupo.add(borde);

  // Yerba: montañita dentro de la virola
  const yerbaGeo = new THREE.RingGeometry(0, .5, 72, 24);
  const ruido = aleatorio(5);
  const p = yerbaGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const borde = 1 - Math.pow(Math.min(Math.hypot(x, y) / .5, 1), 3);
    p.setZ(i, (.16 * (x + .5) + .13 * Math.exp(-((x - .12) ** 2 + y * y) / .05)) * borde + (ruido() - .5) * .012);
  }
  yerbaGeo.computeVertexNormals();
  const texY = texturaYerba(); texY.repeat.set(2.4, 2.4);
  const yerba = new THREE.Mesh(yerbaGeo, new THREE.MeshStandardMaterial({ map: texY, roughness: 1, envMapIntensity: .2, flatShading: true }));
  yerba.rotation.x = -Math.PI / 2; yerba.position.y = 1.3; yerba.rotation.z = Math.PI;
  grupo.add(yerba);

  // Bombilla
  const recorrido = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.16, 1.12, .02), new THREE.Vector3(-.02, 1.6, .01), new THREE.Vector3(.16, 2.15, 0),
    new THREE.Vector3(.22, 2.38, 0), new THREE.Vector3(.31, 2.5, 0), new THREE.Vector3(.45, 2.56, 0)]);
  grupo.add(new THREE.Mesh(new THREE.TubeGeometry(recorrido, 120, .032, 16), metal));
  const anillo = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .14, 24), new THREE.MeshStandardMaterial({ color: '#c9a44c', metalness: 1, roughness: .25 }));
  anillo.position.copy(recorrido.getPointAt(.66));
  anillo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), recorrido.getTangentAt(.66));
  grupo.add(anillo);
  const pico = new THREE.Mesh(new THREE.SphereGeometry(.04, 16, 12), metal);
  pico.position.copy(recorrido.getPointAt(1)); grupo.add(pico);

  grupo.position.y = -1.15;
  return grupo;
}

async function crearPaquete() {
  const tx = await texturasPaquete();
  const W = 1, H = 2.05, D = .6;             // proporción del paquete de medio kilo
  const g = new THREE.BoxGeometry(W, H, D, 16, 24, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {            // efecto "bolsa llena"
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const fx = Math.cos((x / W) * Math.PI), fy = Math.cos((y / H) * Math.PI * .95);
    if (Math.abs(z) > D / 2 - 1e-3) p.setZ(i, z + Math.sign(z) * .05 * fx * fy);
    if (Math.abs(x) > W / 2 - 1e-3) p.setX(i, x + Math.sign(x) * .025 * Math.cos((z / D) * Math.PI) * fy);
  }
  g.computeVertexNormals();
  const mat = (map) => new THREE.MeshStandardMaterial({ map, roughness: .9, envMapIntensity: .3 });
  // caras: derecha (QR), izquierda (tabla nutricional), arriba, abajo, frente, dorso
  const caja = new THREE.Mesh(g, [mat(tx.costadoQR), mat(tx.costadoTabla), mat(tx.tapa), mat(tx.base), mat(tx.frente), mat(tx.dorso)]);
  const grupo = new THREE.Group(); grupo.add(caja);
  // cierre plegado arriba
  const cierre = new THREE.Mesh(new THREE.BoxGeometry(W * .98, .1, .07), mat(tx.tapa));
  cierre.position.y = H / 2 + .045; grupo.add(cierre);
  return grupo;
}

/* ---------- escena genérica con arrastre ---------- */
async function montarVisor(contenedor, tipo) {
  const canvas = document.createElement('canvas');
  canvas.className = 'visor3d__lienzo';
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch { return; }                               // sin WebGL: queda la foto
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const escena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  const clave = new THREE.DirectionalLight('#fff1dc', 2.2); clave.position.set(3, 5, 4); escena.add(clave);
  const contra = new THREE.DirectionalLight(tipo === 'mate' ? '#cdeb8b' : '#ffffff', tipo === 'mate' ? 1.5 : .8);
  contra.position.set(-4, 2, -3); escena.add(contra);
  escena.add(new THREE.AmbientLight('#ffffff', .25));

  const camara = new THREE.PerspectiveCamera(30, 1, .1, 50);
  const pivote = new THREE.Group(); escena.add(pivote);
  const hojas = [];

  if (tipo === 'mate') {
    renderer.toneMappingExposure = 1.05;
    pivote.add(crearMate());
    const s = sombraSuelo(2.6, .55); s.position.y = -1.14; escena.add(s);
    const verdes = ['#6f9f5a', '#86b36a', '#5b8a4a', '#9cc27c', '#4f7d40'];
    [[-1.2, 1.0, -.7, .42], [1.15, 1.3, -.9, .34], [1.15, -.55, .6, .4], [-1.1, -.8, .7, .32], [-.45, 1.75, -1.1, .26]]
      .forEach(([x, y, z, esc], i) => {
        const h = hoja(verdes[i]); h.scale.setScalar(esc); h.position.set(x, y, z);
        h.rotation.set(i * .8, i * 1.3, i * .5);
        h.userData = { base: new THREE.Vector3(x, y, z), fase: i * 1.7 };
        escena.add(h); hojas.push(h);
      });
  } else {
    renderer.toneMappingExposure = .82;
    clave.intensity = 1.3; clave.position.set(1.2, 4, 5);   // luz más de frente: los costados no quedan lavados
    pivote.add(await crearPaquete());
    const s = sombraSuelo(2.4, .32); s.position.y = -1.1; escena.add(s);
    camara.position.set(0, .35, 5.5); camara.lookAt(0, 0, 0);   // más cerca: paquete más grande
    pivote.rotation.y = -.45;
  }

  contenedor.appendChild(canvas);

  // tamaño
  const ajustar = () => {
    const { width, height } = contenedor.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camara.aspect = width / height;
    camara.fov = camara.aspect < .7 ? 36 : 30;
    if (tipo === 'mate') {                        // en pantallas angostas, más cerca
      // cámara cerca: el mate ocupa casi todo el visor
      const angosto = width < 520, z = angosto ? 5.3 : 5.6;
      camara.position.set(0, z * .5, z); camara.lookAt(0, angosto ? .1 : .12, 0);
    }
    camara.updateProjectionMatrix();
  };
  new ResizeObserver(ajustar).observe(contenedor); ajustar();

  // arrastrar para girar (los deslizamientos verticales siguen moviendo la página)
  let objetivoY = pivote.rotation.y, objetivoX = 0, arrastrando = false, ultimoX = 0, ultimoY = 0, quieto = 0;
  // el lienzo va por encima de todo (el mate tapa las etiquetas) pero no recibe toques:
  // los recibe el visor, y las etiquetas se pueden agarrar donde no está el mate
  const rayo = new THREE.Raycaster(), punto = new THREE.Vector2();
  contenedor.tocaModelo = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    punto.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    rayo.setFromCamera(punto, camara);
    return rayo.intersectObject(pivote, true).length > 0;
  };
  contenedor.addEventListener('dragstart', e => e.preventDefault());   // que el navegador no arrastre la foto de respaldo
  contenedor.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') e.preventDefault();
    arrastrando = true; ultimoX = e.clientX; ultimoY = e.clientY; contenedor.setPointerCapture(e.pointerId);
    contenedor.classList.add('tocado');
  });
  // el paquete gira libre para cualquier lado (se puede dar vuelta); el mate sólo se inclina un poco
  const libre = tipo === 'paquete';
  const qObjetivo = pivote.quaternion.clone(), qPaso = new THREE.Quaternion(), qVuelta = new THREE.Quaternion();
  const ejeX = new THREE.Vector3(1, 0, 0), ejeY = new THREE.Vector3(0, 1, 0), euler = new THREE.Euler();
  if (libre) {
    // en el celular, tocar el paquete lo gira (no mueve la página); tocar al lado sí deja deslizar
    contenedor.addEventListener('touchstart', e => {
      const t = e.touches[0];
      if (contenedor.tocaModelo(t.clientX, t.clientY)) e.preventDefault();
    }, { passive: false });
  }
  contenedor.addEventListener('pointermove', e => {
    if (!arrastrando) return;
    const dx = e.clientX - ultimoX, dy = e.clientY - ultimoY;
    if (libre) {
      qObjetivo.premultiply(qPaso.setFromAxisAngle(ejeY, dx * .011)).premultiply(qVuelta.setFromAxisAngle(ejeX, dy * .011));
    } else {
      objetivoY += dx * .012;
      objetivoX = THREE.MathUtils.clamp(objetivoX + dy * .006, -.35, .45);
    }
    ultimoX = e.clientX; ultimoY = e.clientY; quieto = 0;
  });
  const soltar = () => { arrastrando = false; };
  contenedor.addEventListener('pointerup', soltar);
  contenedor.addEventListener('pointercancel', soltar);

  // sólo dibuja cuando se ve
  let visible = false;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: '100px' }).observe(contenedor);

  const reloj = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!visible) return;
    const dt = Math.min(reloj.getDelta(), .05), t = reloj.elapsedTime;
    quieto += dt;
    if (libre) {
      if (!arrastrando && quieto > 1.2 && !sinMovimiento) qObjetivo.premultiply(qPaso.setFromAxisAngle(ejeY, dt * .35));   // gira solo
      if (!arrastrando && quieto > 2.5) {          // después de soltarlo, vuelve de a poco a quedar parado
        euler.setFromQuaternion(qObjetivo, 'YXZ'); euler.x *= .96; euler.z *= .96; qObjetivo.setFromEuler(euler);
      }
      pivote.quaternion.slerp(qObjetivo, .12);
    } else {
      if (!arrastrando && quieto > 1.2 && !sinMovimiento) objetivoY += dt * .35;   // gira solo
      if (!arrastrando) objetivoX *= .97;
      pivote.rotation.y += (objetivoY - pivote.rotation.y) * .08;
      pivote.rotation.x += (objetivoX - pivote.rotation.x) * .08;
    }
    if (!sinMovimiento) {
      pivote.position.y = Math.sin(t * 1.1) * .04;
      hojas.forEach(h => {
        const { base, fase } = h.userData;
        h.position.y = base.y + Math.sin(t * .9 + fase) * .12;
        h.position.x = base.x + Math.cos(t * .6 + fase) * .05;
        h.rotation.y += dt * .4; h.rotation.z = Math.sin(t * .7 + fase) * .4;
      });
    }
    renderer.render(escena, camara);
  });
  contenedor.classList.add('listo');
}

document.querySelectorAll('[data-modelo]').forEach(c => montarVisor(c, c.dataset.modelo));
