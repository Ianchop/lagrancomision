// Barra de navegación: se vuelve sólida al bajar
const nav = document.getElementById('nav');
const marcarNav = () => nav.classList.toggle('solida', window.scrollY > 40);
marcarNav();
window.addEventListener('scroll', marcarNav, { passive: true });

// Menú del celular
const boton = document.getElementById('abrirMenu');
boton.addEventListener('click', () => {
  const abierta = nav.classList.toggle('abierta');
  boton.setAttribute('aria-expanded', abierta);
  document.body.style.overflow = abierta ? 'hidden' : '';
});
document.querySelectorAll('#menu a').forEach(a => a.addEventListener('click', () => {
  nav.classList.remove('abierta');
  boton.setAttribute('aria-expanded', false);
  document.body.style.overflow = '';
}));

// Aparición de los elementos al entrar en pantalla
const vistos = new IntersectionObserver(entradas => {
  entradas.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visto'); vistos.unobserve(e.target); }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.rev').forEach((el, i) => {
  el.style.transitionDelay = (i % 4) * 70 + 'ms';
  vistos.observe(el);
});

// Proceso: los pasos entran de a uno, se abren y cierran suave
// y avanzan solos mientras se ven (con una barra que marca el tiempo)
(() => {
  const caja = document.querySelector('.pasos');
  if (!caja) return;
  const pasos = [...caja.querySelectorAll('.paso')];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DURA = 5500;
  let actual = Math.max(0, pasos.findIndex(p => p.open)), inicio = 0, visible = false, pausa = false, quedo = 0;

  const mover = (p, abrir) => {
    const txt = p.querySelector('p');
    if (quieto) { p.open = abrir; return; }
    txt.getAnimations().forEach(a => a.cancel());
    if (abrir) {
      p.open = true;
      const alto = txt.offsetHeight, abajo = getComputedStyle(txt).paddingBottom;
      txt.animate([{ height: '0px', paddingBottom: '0px', opacity: 0 }, { height: alto + 'px', paddingBottom: abajo, opacity: 1 }],
        { duration: 480, easing: 'cubic-bezier(.2,.7,.2,1)' });
    } else {
      const alto = txt.offsetHeight;
      txt.animate([{ height: alto + 'px', opacity: 1 }, { height: '0px', paddingBottom: '0px', opacity: 0 }],
        { duration: 360, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => { p.open = false; };
    }
  };
  const marcar = () => pasos.forEach((p, k) => {
    p.classList.toggle('hecho', k < actual);
    p.classList.toggle('actual', k === actual);
  });
  const ir = i => {
    pasos.forEach((p, k) => { if (k !== i && p.open) mover(p, false); });
    if (!pasos[i].open) mover(pasos[i], true);
    actual = i; inicio = performance.now(); quedo = 0; marcar();
  };

  pasos.forEach((p, i) => {
    p.style.setProperty('--i', i);
    p.insertAdjacentHTML('beforeend', '<span class="paso__barra" aria-hidden="true"></span>');
    p.querySelector('summary').addEventListener('click', e => {
      e.preventDefault();
      if (p.open && i === actual) { mover(p, false); actual = -1; marcar(); return; }
      ir(i);
    });
  });
  marcar();
  if (quieto) return;

  caja.classList.add('pasos--animados');
  caja.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { pausa = true; quedo = performance.now() - inicio; } });
  caja.addEventListener('pointerleave', () => { if (pausa) { pausa = false; inicio = performance.now() - quedo; } });
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) { caja.classList.add('entrar'); inicio = performance.now(); }
  }, { threshold: .35 }).observe(caja);

  const latir = ahora => {
    if (visible && !pausa && actual >= 0) {
      const t = Math.min(1, (ahora - inicio) / DURA);
      pasos[actual].style.setProperty('--avance', t.toFixed(4));
      if (t >= 1) { pasos[actual].style.setProperty('--avance', 0); ir((actual + 1) % pasos.length); }
    }
    requestAnimationFrame(latir);
  };
  requestAnimationFrame(latir);
})();

// Fondo del proceso con un leve movimiento al bajar
const fondo = document.querySelector('.proceso__fondo');
const seccion = document.querySelector('.proceso');
if (fondo && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  window.addEventListener('scroll', () => {
    const r = seccion.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    fondo.style.transform = `scale(1.05) translateY(${(r.top / innerHeight) * -40}px)`;
  }, { passive: true });
}

// Etiquetas de la portada: se pueden arrastrar alrededor del mate
document.querySelectorAll('.dato').forEach(dato => {
  const zona = dato.closest('.hero') || document.body;
  let x = 0, y = 0, inicioX = 0, inicioY = 0, base = null;
  const visor = dato.closest('.visor3d');
  dato.addEventListener('pointerdown', e => {
    // si se toca justo donde está el mate (que va por delante), se gira el mate
    if (visor?.tocaModelo?.(e.clientX, e.clientY)) return;
    e.preventDefault(); e.stopPropagation();
    dato.setPointerCapture(e.pointerId);
    dato.classList.add('arrastrando');
    inicioX = e.clientX - x; inicioY = e.clientY - y;
    // posición sin el arrastre, para no dejarla salir de la portada
    const r = dato.getBoundingClientRect();
    base = { izq: r.left - x, arr: r.top - y, ancho: r.width, alto: r.height };
  });
  dato.addEventListener('pointermove', e => {
    if (!base) return;
    const z = zona.getBoundingClientRect(), margen = 8;
    x = Math.min(Math.max(e.clientX - inicioX, z.left + margen - base.izq), z.right - margen - base.ancho - base.izq);
    y = Math.min(Math.max(e.clientY - inicioY, z.top + margen - base.arr), z.bottom - margen - base.alto - base.arr);
    dato.style.translate = `${x}px ${y}px`;
  });
  const soltar = () => {
    if (!base) return;
    base = null; dato.classList.remove('arrastrando');
    // si quedó escondida detrás del mate, que se corra hacia el costado más cercano hasta asomar
    if (!visor?.tocaModelo) return;
    const r = dato.getBoundingClientRect(), v = visor.getBoundingClientRect();
    const cy = r.top + r.height / 2;
    let cx = r.left + r.width / 2;
    const paso = cx < v.left + v.width / 2 ? -8 : 8;
    let corrido = 0;
    while (visor.tocaModelo(cx, cy) && Math.abs(corrido) < 600) { cx += paso; corrido += paso; }
    if (corrido) { x += corrido; dato.style.translate = `${x}px ${y}px`; }
  };
  dato.addEventListener('pointerup', soltar);
  dato.addEventListener('pointercancel', soltar);
});

// Ventajas de la orgánica: las fotos y los datos arrancan más cerca del medio y más chicos,
// y al bajar se abren hasta su lugar (como en alethia.earth)
(() => {
  const seccion = document.querySelector('.ventajas');
  if (!seccion || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const piezas = [...seccion.querySelectorAll('.pieza')];
  let datos = [];
  const medir = () => {
    const w = seccion.offsetWidth, h = seccion.offsetHeight;
    datos = piezas.map(p => {
      const cx = p.offsetLeft + p.offsetWidth / 2, cy = p.offsetTop + p.offsetHeight / 2;
      return { p, top: p.offsetTop,
        dx: (w / 2 - cx) * .22,
        dy: limitar((h / 2 - cy) * .16, -170, 170),
        s: .6 + (p.offsetWidth % 3) * .07 };
    });
  };
  function limitar(v, a, b) { return Math.min(b, Math.max(a, v)); }
  let pendiente = false;
  const pintar = () => {
    pendiente = false;
    const vh = innerHeight, arriba = seccion.getBoundingClientRect().top;
    for (const d of datos) {
      if (!d.p.offsetParent) continue;                     // oculta en celular
      const y = arriba + d.top;                            // dónde está la pieza en pantalla (sin moverla)
      let t = (vh - y) / (vh * .7); t = Math.min(1, Math.max(0, t));
      const e = 1 - Math.pow(1 - t, 3), q = 1 - e;
      d.p.style.transform = `translate(${(d.dx * q).toFixed(1)}px, ${(d.dy * q).toFixed(1)}px) scale(${(d.s + (1 - d.s) * e).toFixed(3)})`;
    }
  };
  const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } };
  medir(); pintar();
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', () => { medir(); pedir(); });
  addEventListener('load', () => { medir(); pedir(); });
})();

// Foto grande: se acerca despacio mientras pasa por la pantalla
(() => {
  const foto = document.querySelector('.foto-grande');
  if (!foto) return;
  let pendiente = false;
  const pintar = () => {
    pendiente = false;
    const r = foto.getBoundingClientRect(), vh = innerHeight;
    const t = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
    foto.style.setProperty('--acerca', t.toFixed(3));
  };
  addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } }, { passive: true });
  pintar();
})();

// Foto grande en 3D: se inclina siguiendo el mouse; en celular, con el scroll
(() => {
  const escena = document.querySelector('.foto-grande__escena');
  if (!escena || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const zona = escena.closest('.foto-grande');
  const fino = matchMedia('(pointer: fine)').matches;
  const poner = (rx, ry) => { escena.style.setProperty('--rx', rx.toFixed(2) + 'deg'); escena.style.setProperty('--ry', ry.toFixed(2) + 'deg'); };
  if (fino) {
    zona.addEventListener('pointermove', e => {
      const r = escena.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / r.width, y = (e.clientY - (r.top + r.height / 2)) / r.height;
      poner(Math.max(-1, Math.min(1, y)) * -9, Math.max(-1, Math.min(1, x)) * 12);
    });
    zona.addEventListener('pointerleave', () => poner(0, -6));
    poner(0, -6);
  } else {
    let pendiente = false;
    const pintar = () => {
      pendiente = false;
      const r = escena.getBoundingClientRect(), t = (r.top + r.height / 2) / innerHeight - .5;   // -0,5 arriba … 0,5 abajo
      poner(t * 14, -6 + t * 10);
    };
    addEventListener('scroll', () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } }, { passive: true });
    pintar();
  }
})();

// Caminos en celular: los puntitos siguen a la tarjeta que se ve
(() => {
  const fila = document.getElementById('tarjetas-caminos'), puntos = document.querySelectorAll('#caminos .puntos i');
  if (!fila || !puntos.length) return;
  fila.addEventListener('scroll', () => {
    const tarjetas = [...fila.children], medio = fila.scrollLeft + fila.clientWidth / 2;
    let mejor = 0, dist = Infinity;
    tarjetas.forEach((t, i) => { const d = Math.abs(t.offsetLeft + t.offsetWidth / 2 - medio); if (d < dist) { dist = d; mejor = i; } });
    puntos.forEach((p, i) => p.classList.toggle('activo', i === mejor));
  }, { passive: true });
})();

// Revendedores: se resalta el paso que está a la altura de la vista mientras bajás
(() => {
  const lista = document.querySelector('.pasos-revender');
  if (!lista) return;
  const pasos = [...lista.children];
  let pedido = false;
  const pintar = () => {
    pedido = false;
    const r = lista.getBoundingClientRect(), alto = innerHeight;
    if (r.bottom < 0 || r.top > alto) return;
    const linea = alto * 0.55;
    let mejor = 0, dist = Infinity;
    pasos.forEach((p, i) => {
      const e = p.querySelector('em').getBoundingClientRect();
      const d = Math.abs(e.top + e.height / 2 - linea);
      if (d < dist) { dist = d; mejor = i; }
    });
    pasos.forEach((p, i) => p.classList.toggle('activo', i === mejor));
    lista.classList.add('siguiendo');
  };
  addEventListener('scroll', () => { if (!pedido) { pedido = true; requestAnimationFrame(pintar); } }, { passive: true });
  addEventListener('resize', pintar);
  pintar();
})();


// Productos minoristas: se arma el pedido y sale escrito en el mensaje de WhatsApp
(() => {
  const barra = document.getElementById('pedido');
  if (!barra) return;
  const cuenta = document.getElementById('pedidoCuenta'), enviar = document.getElementById('pedidoEnviar');
  const productos = [...document.querySelectorAll('.prod')].map(el => ({ el, nombre: el.dataset.nombre, n: 0 }));
  const crear = (clase, texto, etiqueta) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = clase; b.textContent = texto; b.setAttribute('aria-label', etiqueta);
    return b;
  };
  const pintar = () => {
    const elegidos = productos.filter(p => p.n);
    productos.forEach(p => { p.el.classList.toggle('elegido', p.n > 0); p.numero.textContent = p.n; });
    const total = elegidos.reduce((s, p) => s + p.n, 0);
    barra.hidden = !total;
    document.body.classList.toggle('con-pedido', total > 0);
    cuenta.textContent = total === 1 ? '1 producto' : total + ' productos';
    const texto = 'Hola! Quiero saber el precio y el envío de este pedido:\n' + elegidos.map(p => `- ${p.n} x ${p.nombre}`).join('\n');
    enviar.href = 'https://wa.me/5492983345988?text=' + encodeURIComponent(texto);
  };
  productos.forEach(p => {
    const agregar = crear('prod__agregar', 'Agregar', 'Agregar ' + p.nombre);
    const caja = document.createElement('div'); caja.className = 'prod__cantidad';
    const menos = crear('', '−', 'Quitar uno de ' + p.nombre), mas = crear('', '+', 'Sumar uno de ' + p.nombre);
    p.numero = document.createElement('b');
    caja.append(menos, p.numero, mas); p.el.append(agregar, caja);
    agregar.addEventListener('click', () => { p.n = 1; pintar(); mas.focus({ preventScroll: true }); });
    mas.addEventListener('click', () => { p.n++; pintar(); });
    menos.addEventListener('click', () => { p.n--; pintar(); if (!p.n) agregar.focus({ preventScroll: true }); });
  });
  document.getElementById('pedidoVaciar').addEventListener('click', () => { productos.forEach(p => p.n = 0); pintar(); });
  pintar();
})();

