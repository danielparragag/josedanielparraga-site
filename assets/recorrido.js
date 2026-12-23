/* Isonomy: un solo recorrido. Al bajar, cada casa llega como un pliego sobre la anterior; después de la última vuelve la primera.
   Cada casa sigue siendo también una página con su dirección. Sin este guion, todo se lee igual, página por página. */
(() => {
  const raiz = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const barra = $('.barra'), menu = $('.menu-toggle'), claro = $('.theme-toggle'), anillo = $('.anillo'), enlaces = $('.enlaces'), trazo = $('.trazo-nav'), donde = $('.donde');
  const menos = matchMedia('(prefers-reduced-motion:reduce)'), sistema = matchMedia('(prefers-color-scheme:dark)');
  const entre = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), tramo = (x, a, b) => entre((x - a) / (b - a));

  /* ── Claro u oscuro */
  let elegido = null; try { elegido = localStorage.getItem('isonomy-theme'); } catch (e) {}
  const valido = m => m === 'light' || m === 'dark';
  function tema(m) { raiz.dataset.theme = m; const t = 'Cambiar a modo ' + (m === 'dark' ? 'claro' : 'oscuro'); claro.setAttribute('aria-label', t); claro.title = t; pintar(); }
  claro.addEventListener('click', () => { elegido = raiz.dataset.theme === 'dark' ? 'light' : 'dark'; tema(elegido); try { localStorage.setItem('isonomy-theme', elegido); } catch (e) {} });
  sistema.addEventListener('change', () => { if (!valido(elegido)) tema(sistema.matches ? 'dark' : 'light'); });

  /* ── Menú */
  const abierto = () => barra.classList.contains('menu-open');
  function poner(si) { barra.classList.toggle('menu-open', si); menu.setAttribute('aria-expanded', String(si)); menu.setAttribute('aria-label', si ? 'Cerrar menú' : 'Abrir menú'); }
  menu.addEventListener('click', () => poner(!abierto()));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && abierto()) { poner(false); menu.focus(); } });
  document.addEventListener('pointerdown', e => { if (abierto() && !barra.contains(e.target)) poner(false); });

  /* ── Las casas y sus medidas */
  const ORDEN = [['inicio', '/'], ['abogados', '/abogados/'], ['academy', '/academy/'], ['marketing', '/marketing-juridico/'], ['lawyerist', '/the-lawyerist/']];
  const entrada = $('.casa[data-ruta]', anillo || document), titulos = {};
  let casas = [], tapa = null, actual = null, quieto = 0;
  if (entrada) titulos[entrada.dataset.casa] = document.title;
  function medir() {
    if (!anillo) return;
    talla++; let y = 0; casas = $$(':scope>.casa', anillo).filter(c => c.offsetParent !== null || c.offsetHeight).map(el => { const h = el.getBoundingClientRect().height, d = { el, id: el.dataset.casa, y, h }; el.style.setProperty('--alto', h + 'px'); y += h; return d; });
    mover();
  }
  const de = el => casas.find(c => c.el === el || c.el.contains(el));

  function pintar() {
    const c = actual && casas.find(x => x.id === actual); if (!c) return;
    const f = getComputedStyle(c.el).getPropertyValue('--fondo').trim(); if (f) barra.style.setProperty('--fb', f);
  }
  function subrayar() {
    const a = $('.enlaces [aria-current]'); if (!a || !a.offsetWidth) return;
    trazo.style.width = a.offsetWidth + 8 + 'px'; trazo.style.transform = `translateX(${a.offsetLeft - 4}px)`;
  }
  function rotular() { if (!donde) return; const a = $(`.enlaces [data-ir="${actual}"]`); donde.textContent = barra.classList.contains('es-noche') ? 'Contacto' : a && actual !== 'inicio' ? a.textContent : ''; }
  function llegar(id) {
    if (id === actual) return; actual = id;
    $$('.enlaces [data-ir]').forEach(a => a.dataset.ir === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    rotular();
    subrayar(); pintar();
    if (titulos[id]) document.title = titulos[id];
    const ruta = ORDEN.find(o => o[0] === id)[1];
    if (location.pathname !== ruta && performance.now() > quieto) history.replaceState({ casa: id }, '', ruta);
  }

  /* ── Escenas: cada una mira cuánto se ha bajado y lo pone en variables que usa la hoja de estilos */
  const V = (el, o) => { for (const k in o) { const v = o[k].toFixed(3); if (el['_' + k] !== v) { el['_' + k] = v; el.style.setProperty('--' + k, v); } } };
  // Cada valor va solo a las piezas que lo usan: puesto en toda la escena, el navegador la recalcula entera en cada cuadro
  const USA = { t: '.titulo', l: '.luz', k: '.lema,.bruma', a: '.gal', v: '.velo,.titulo' };
  const VP = (el, o) => { const q = el._usa || (el._usa = {}); for (const k in o) (q[k] || (q[k] = $$(USA[k], el))).forEach(n => V(n, { [k]: o[k] })); };
  // Las medidas de una lámina solo cambian con la ventana
  let talla = 0, lado = innerWidth; const mide = el => { if (el._talla !== talla) { el._talla = talla; el._w = el.offsetWidth; el._h = el.offsetHeight; } return el; };
  /* Una escena primero mira y devuelve lo que hay que escribir. Así ninguna obliga a medir de nuevo lo que otra acaba de mover */
  /* El teatro: cada plano tiene su distancia; la cámara avanza y cada uno crece según lo cerca que queda */
  const raton = { x: 0, y: 0, ax: 0, ay: 0 }, fino = matchMedia('(hover:hover) and (pointer:fine)');
  addEventListener('pointermove', e => { if (!fino.matches || menos.matches) return; raton.x = e.clientX / innerWidth * 2 - 1; raton.y = e.clientY / innerHeight * 2 - 1; pedir(); }, { passive: true });
  const planos = el => el._pl || (el._pl = $$('.pl', el).map(n => ({ n, z: +n.dataset.z, d: +n.dataset.d, i: n.classList.contains('gal-i') ? -1 : n.classList.contains('gal-d') ? 1 : 0, v: n.classList.contains('es-v') })));
  function camara(el, c, abre = 0, dentro = 0) {
    planos(el).forEach(p => {
      const d = p.z - c, fuera = d < .1 || (p.v && dentro < 0); p.n.style.visibility = fuera ? 'hidden' : ''; if (fuera) return;
      const e = p.d / d, x = -raton.ax * 9 / d + p.i * abre * lado * .75, y = -raton.ay * 5 / d;
      p.n.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${e.toFixed(4)})`;
    });
  }
  const planosV = el => el._pv || (el._pv = $$('.pv', el).map(n => ({ n, z: +n.dataset.z })));
  const poner3 = (q, x, y, e) => { q.n.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${e.toFixed(4)})`; };
  // Después de la noche del contacto, el patio llega oscuro y amanece mientras sube
  function amanecer(el, r, vh) { const v = el._antes ? tramo(r.top, vh * .06, vh * .8) : 0; el.classList.toggle('amanece', v > 0); VP(el, { v }); }
  const corta = (s, y, i, d) => { s.style.clipPath = `polygon(-60% ${y},${i} ${y},${i} -60%,${d} -60%,${d} ${y},160% ${y},160% 160%,-60% 160%)`; };
  const ESCENAS = {
    patio(el, vh, r) {
      if (!raiz.classList.contains('con-escena')) return;
      const p = entre(-r.top / (r.height - vh)), q = entre(p / .84), c = .87 * (1 - Math.pow(1 - q, 1.6)), s = el._salon || (el._salon = $('.salon', el)), ab = Math.pow(tramo(c, .54, .8), 1.7);
      const m = .452 * mide(s)._w - raton.ax * 9 / (1 - c), g = ab * lado * .75;
      return () => {
        camara(el, c, ab); amanecer(el, r, vh); el.classList.toggle('pasado', p > .12);
        VP(el, { a: tramo(ab, .004, .03), t: tramo(p, .02, .2), l: tramo(p, .72, .88) * .93, k: tramo(p, .8, .92) });
        corta(s, Math.max(-60, 73.6 - 20.4 / (1 - c)).toFixed(2) + '%', (m - g).toFixed(1) + 'px', (m + g).toFixed(1) + 'px');
      };
    },
    noche(el, vh, r) {
      if (!raiz.classList.contains('con-escena')) return;
      const c = .2 * (1 - tramo(vh - r.top, 0, vh)), s = el._salon || (el._salon = $('.salon', el));
      return () => { camara(el, c); corta(s, (73.6 - 20.4 / (1 - c)).toFixed(2) + '%', '45.2%', '45.2%'); };
    },
    ventana(el, vh, r) {   // un arco: la cámara va de una vista a otra de la misma lámina
      if (!raiz.classList.contains('con-escena')) return;
      const l = mide(el._lam || (el._lam = $('.lam', el))), W = l._w, H = l._h, vs = el._vs || (el._vs = el.dataset.vistas.split(';').map(v => v.split(',').map(Number)));
      let cx = vs[0][0], cy = vs[0][1];
      if (vs.length > 1) {
        const s = $$('.serv', el.parentElement), medio = r.top + r.height / 2 + (lado <= 900 ? vh * .42 : 0); let k = 0, t = 0;
        s.forEach((x, i) => { const q = x.getBoundingClientRect(), c = q.top + q.height / 2; if (i && c < medio + q.height) { k = i - 1; const u = entre((medio + q.height - c) / q.height); t = u * u * (3 - 2 * u); } });
        const A = vs[k], B = vs[Math.min(k + 1, vs.length - 1)]; cx = A[0] + (B[0] - A[0]) * t; cy = A[1] + (B[1] - A[1]) * t;
      }
      const mx = r.width / 2 / W + .015, my = r.height / 2 / H + .015; cx = Math.max(mx, Math.min(1 - mx, cx)); cy = Math.max(my, Math.min(1 - my, cy));
      const bx = vs[0][0], by = vs[0][1], sube = entre((r.top + r.height / 2) / vh, -.5, 1.5) - .5;
      return () => planosV(el).forEach(q => { const f = 1 + .13 * (1 / q.z - 1); poner3(q, (bx - cx) * W * f - raton.ax * 5 / q.z, (by - cy) * H * f + (vs.length > 1 ? 0 : -sube * 16 / q.z) - raton.ay * 3 / q.z, 1.03 + .02 / q.z); });
    },
    equipo(el, vh, r, nav) {   // se camina hacia el escritorio hasta que la pantalla de la aplicación llena la vista
      if (!raiz.classList.contains('con-escena')) return;
      const p = entre(-r.top / (r.height - vh)), w = mide(el._lam || (el._lam = $('.lam', el)))._w * .30522, vw = lado;
      const meta = vw < vh ? vw * 1.62 : Math.min(vw * .86, (vh - nav) * .92 * 1.6), e = Math.max(1, meta / w), q = tramo(p, .06, .8), s = q * q * (3 - 2 * q), c = 2 * (1 - 1 / e) * s, sube = s * (vh * .58 - (nav + (vh - nav) * .49));
      return () => { planosV(el).forEach(k => { const d = k.z - c; k.n.style.visibility = d < .12 ? 'hidden' : ''; if (d >= .12) poner3(k, -raton.ax * 6 / d, -raton.ay * 4 / d - sube, k.z / d); }); V(el, { t: tramo(p, .12, .36) }); };
    },
    rotonda(el, vh, r) {
      const p = entre(-r.top / (r.height - vh)), T = Math.max(0, mide(el._lam || (el._lam = $('.lam', el)))._h - vh), s = p * p * (3 - 2 * p);
      return () => { V(el, { p: entre(p, 0, .25) }); planosV(el).forEach(q => poner3(q, -raton.ax * 7 / q.z, -T * s - (s - .5) * vh * .1 * (1 / q.z - .4) - raton.ay * 4 / q.z, 1.05 + .05 / q.z)); };
    },
    sala(el, vh, r0) {
      const p = raiz.classList.contains('con-escena') ? entre((vh * .5 - r0.top) / r0.height) : .3, v = $('.muestra', el), r = v && v.getBoundingClientRect(), visible = v && r.top < vh * .9 && r.bottom > vh * .1;
      return () => {
        planosV(el).forEach(q => poner3(q, -raton.ax * 7 / q.z, -raton.ay * 4 / q.z, 1.02 / (1 - .24 * p / q.z))); if (!v) return;
        if (visible && !menos.matches && !document.hidden && !(navigator.connection && navigator.connection.saveData)) { if (!v.src) v.src = v.dataset.src; if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause();
      };
    },
  };
  let escenas = [];

  /* ── El movimiento */
  let pedido = 0;
  function mover() {
    pedido = 0; lado = innerWidth; const y = scrollY, vh = innerHeight, nav = barra.offsetHeight;
    if (tapa && y >= casas[casas.length - 1].y - 1 && performance.now() > quieto) { scrollTo({ top: Math.max(0, y - casas[casas.length - 1].y), behavior: 'instant' }); return; }
    const listas = escenas.map(([el, f]) => { const r = el.getBoundingClientRect(), cerca = r.bottom > -vh * .5 && r.top < vh * 1.5; return [el, cerca, cerca && f(el, vh, r, nav)]; });
    listas.forEach(([el, cerca, escribe]) => { el.classList.toggle('lejos', !cerca); if (escribe) escribe(); });
    let id = casas[0] && casas[0].id;
    casas.forEach((c, i) => {
      if (c.y - y <= nav + 8 && c.id !== 'cierre') id = c.id === 'vuelta' ? entrada.dataset.casa : c.id;
      const sig = casas[i + 1]; c.el.classList.toggle('ya-paso', !!sig && sig.y <= y);
    });
    if (id && ORDEN.some(o => o[0] === id)) llegar(id);
    const c = casas.find(x => x.id === 'cierre'), n = casas[casas.indexOf(c) + 1], noche = !!c && c.y - y <= nav + 8 && !(n && n.y - y <= nav + 8);
    if (noche !== barra.classList.contains('es-noche')) { barra.classList.toggle('es-noche', noche); rotular(); if (noche) barra.style.setProperty('--fb', getComputedStyle(c.el).getPropertyValue('--fondo').trim()); else pintar(); }
    raton.ax += (raton.x - raton.ax) * .09; raton.ay += (raton.y - raton.ay) * .09; if (Math.abs(raton.x - raton.ax) + Math.abs(raton.y - raton.ay) > .004) pedir();
  }
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(mover); };
  addEventListener('scroll', pedir, { passive: true });
  let ancho = innerWidth; addEventListener('resize', () => { if (innerWidth !== ancho) { ancho = innerWidth; poner(false); } talla++; alto(); subrayar(); pedir(); });
  const alto = () => {
    const con = !menos.matches && innerHeight >= 600 && !!window.CSS && CSS.supports('height', '100svh') && CSS.supports('width', '1cqw');
    if (!con && raiz.classList.contains('con-escena')) $$('.pl,.pv,.salon').forEach(n => { n.style.transform = n.style.visibility = n.style.clipPath = ''; });   // quieta desde aquí: sin rastro del último cuadro
    raiz.classList.toggle('con-escena', con);
  };
  menos.addEventListener('change', () => { alto(); medir(); }); alto();

  /* ── Ir a una casa o a una parte de ella */
  function ir(id, ancla, foco) {
    const c = casas.find(x => x.id === id); if (!c) return false;
    const el = ancla && document.getElementById(ancla), y = el && c.el.contains(el) ? c.y + el.getBoundingClientRect().top - c.el.getBoundingClientRect().top - barra.offsetHeight - (el.matches('.serv') && innerWidth <= 900 ? $('.es-guia', c.el).offsetHeight : 0) - (el.matches('.casa,.serv,section') ? 0 : 24) : c.y;
    const lejos = Math.abs(y - scrollY) > innerHeight * 2.2, salta = () => scrollTo({ top: Math.max(0, y), behavior: 'instant' });
    if (menos.matches) salta(); else if (!lejos) scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); else if (document.startViewTransition) document.startViewTransition(() => { salta(); mover(); }).ready.catch(() => {}); else salta();
    if (foco) { const t = el || c.el; if (!t.hasAttribute('tabindex')) t.tabIndex = -1; t.focus({ preventScroll: true }); }
    return true;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    const u = new URL(a.href), o = ORDEN.find(x => x[1] === u.pathname); if (u.origin !== location.origin) return;
    if (abierto()) poner(false);
    if (!o || !casas.some(c => c.id === o[0])) return;
    e.preventDefault(); quieto = performance.now() + 900; history.pushState({ casa: o[0] }, '', u.pathname + u.hash); ir(o[0], u.hash.slice(1), true);
  });
  addEventListener('popstate', () => { const o = ORDEN.find(x => x[1] === location.pathname); quieto = performance.now() + 900; if (o) ir(o[0], location.hash.slice(1)); });
  document.addEventListener('keydown', e => {   // Fin lleva al contacto y al pie, no a la vuelta
    if (e.key !== 'End' || !tapa || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const c = casas.find(x => x.id === 'cierre'); if (c) { e.preventDefault(); scrollTo({ top: c.y + c.h - innerHeight, behavior: 'instant' }); }
  });
  document.addEventListener('focusin', e => {   // lo que recibe el foco no queda debajo del pliego siguiente
    const c = de(e.target); if (!c) return; const oculto = e.target.closest('.pasado .titulo'); if (oculto) { scrollTo({ top: c.y, behavior: 'instant' }); return; } const s = c.el.nextElementSibling; if (!s) return; const t = s.getBoundingClientRect().top, r = e.target.getBoundingClientRect();
    if (t < innerHeight && r.bottom > t && r.height < innerHeight) scrollTo({ top: c.y + r.top - c.el.getBoundingClientRect().top - innerHeight / 2, behavior: 'instant' });
  });

  /* ── Lo que cada casa necesita al entrar */
  /* Cada plano aparece entero, con su sombra, cuando sus imágenes ya están; con conexión lenta la sombra llegaría sola. La fachada aparece completa */
  function esperar(casa) {
    // «Cargada» no basta: guardada en el navegador llega completa pero sin descomprimir, y la sombra, más liviana, se pinta primero
    const lista = i => i.complete && i.naturalWidth > 0, pinta = i => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => { i.decoding = 'sync'; });
    const llega = i => lista(i) ? pinta(i) : new Promise(si => { i.addEventListener('load', () => pinta(i).then(si), { once: true }); i.addEventListener('error', si, { once: true }); });
    const cuando = (e, is) => { if (!e || !is.length) return; e.style.opacity = '0'; Promise.all(is.map(llega)).then(() => { e.style.opacity = ''; }); };
    $$('.pv,.salon .pl', casa).forEach(e => cuando(e, $$('img', $('.es-app', e.parentElement) ? e.parentElement : e)));   // el escritorio, entero: el monitor no se ve vacío
    $$('.tabla', casa).forEach(t => cuando(t, $$('img', t).filter(i => !i.closest('.salon'))));
  }
  function vida(casa) {
    esperar(casa); $$('[data-escena=patio] .foso', casa).forEach(f => { if (!$('.bruma', f)) f.append(Object.assign(document.createElement('i'), { className: 'bruma' })); });
    $$('[data-escena]', casa).forEach(el => { const f = ESCENAS[el.dataset.escena]; if (f) escenas.push([el, f]); });
    $$('.ver-pieza', casa).forEach(b => b.addEventListener('click', () => {
      const v = document.createElement('video'); v.controls = true; v.playsInline = true; v.src = b.dataset.video; v.setAttribute('aria-label', 'Garantía de la motivación'); b.parentElement.replaceChildren(v); v.play().then(() => v.focus()).catch(() => {});
    }));
    const m = $('.arma-mensaje', casa); if (m) $$('input[name=format]', casa).forEach(i => i.addEventListener('change', () => { m.href = m.href.split('?')[0] + '?text=' + encodeURIComponent('Hola José, me interesa producir ' + i.value + ' con Isonomy. Me gustaría conversar sobre mi proyecto.'); }));
  }
  const tarde = e => { $$('[data-srcset]', e).forEach(x => { x.srcset = x.dataset.srcset; x.removeAttribute('data-srcset'); }); $$('img[data-src]', e).forEach(x => { x.src = x.dataset.src; x.removeAttribute('data-src'); }); };
  const traer = (tag, o) => new Promise((si, no) => { const x = Object.assign(document.createElement(tag), o); x.onload = si; x.onerror = no; document.head.append(x); });

  async function armar() {
    if (!entrada || !$('.casa-cierre')) return;
    const i0 = ORDEN.findIndex(o => o[0] === entrada.dataset.casa), giro = [...ORDEN.slice(i0 + 1), ...ORDEN.slice(0, i0)], cierre = $('.casa-cierre');
    anillo.classList.add('armando');
    const hojas = await Promise.all(giro.map(async ([id, ruta]) => {
      try {
        const r = await fetch(ruta); if (!r.ok) return null; const d = new DOMParser().parseFromString(await r.text(), 'text/html'), m = d.querySelector('.casa[data-ruta]'); if (!m) return null;
        if (id === 'lawyerist') await traer('link', { rel: 'stylesheet', href: d.querySelector('link[href*="lawyerist-casa"]').getAttribute('href') });
        titulos[id] = d.title; const s = document.createElement('section'); [...m.attributes].forEach(a => { if (!['id', 'tabindex'].includes(a.name)) s.setAttribute(a.name, a.value); });
        s.setAttribute('aria-label', m.dataset.nombre); s.append(...m.childNodes); $$('img', s).forEach(i => { i.loading = 'lazy'; i.removeAttribute('fetchpriority'); }); $$('h1', s).forEach(h => { h.setAttribute('role', 'heading'); h.setAttribute('aria-level', '2'); });
        return { id, s: document.adoptNode(s), guion: id === 'lawyerist' && d.querySelector('script[src*="lawyerist-casa"]').getAttribute('src') };
      } catch (e) { return null; }
    }));
    const listas = hojas.filter(Boolean); let despues = entrada;
    if (entrada.dataset.casa === 'lawyerist') despues = cierre;
    for (const h of listas) { despues.after(h.s); despues = h.id === 'lawyerist' ? cierre : h.s; if (h.id === 'lawyerist') h.s.after(cierre); vida(h.s); }
    if (listas.length === giro.length) {   // la vuelta: una copia muda del comienzo; al cubrir la pantalla, se vuelve arriba sin que se note
      tapa = document.createElement('div'); tapa.className = entrada.className + ' casa-vuelta'; tapa.dataset.casa = 'vuelta'; tapa.setAttribute('aria-hidden', 'true'); tapa.inert = true;
      const c = entrada.cloneNode(true); $$('[id]', c).forEach(x => { if (!x.closest('.trz')) x.removeAttribute('id'); }); $$('video,script', c).forEach(x => x.remove()); $$('[style]', c).forEach(x => { if (!x.matches('.pl')) x.removeAttribute('style'); });
      tapa.append(...c.childNodes); anillo.append(tapa); raiz.classList.add('con-anillo'); tapaEscena();
    }
    anillo.classList.remove('armando'); $$('.casa-cierre+.casa [data-escena=patio]', anillo).forEach(el => { el._antes = true; }); medir(); tarde(anillo);
    const g = listas.find(h => h.guion); if (g) traer('script', { src: g.guion }).then(medir).catch(() => {});
    if ('ResizeObserver' in window) { const o = new ResizeObserver(() => { clearTimeout(o.t); o.t = setTimeout(medir, 60); }); casas.forEach(c => o.observe(c.el)); }
  }
  function tapaEscena() {
    $$('[data-escena=patio]', tapa).forEach(el => {
      $$('.pl', el).forEach(n => { n.style.transform = ''; n.style.visibility = ''; n.style.opacity = ''; }); $('.salon', el).style.cssText = ''; VP(el, { t: 0, l: 0, k: 0, a: 0 }); el._antes = true; el.classList.toggle('lejos', false);
      escenas.push([el, (e, vh, r) => () => amanecer(e, r, vh)]);
    });
  }

  tema(valido(elegido) ? elegido : sistema.matches ? 'dark' : 'light');
  if (entrada) {
    if ('scrollRestoration' in history && !/reload/.test((performance.getEntriesByType('navigation')[0] || {}).type || '')) history.scrollRestoration = 'auto';
    vida(entrada); if ($('.casa-cierre')) vida($('.casa-cierre')); raiz.classList.add('listo'); medir(); subrayar();
    if (location.hash.length > 1) requestAnimationFrame(() => ir(entrada.dataset.casa, decodeURIComponent(location.hash.slice(1))));
    // Primero se pinta la casa por la que se entró; las demás llegan apenas termina de cargar o con el primer gesto
    let ya = false; const empezar = () => { if (ya) return; ya = true; armar(); };
    if (document.readyState === 'complete') empezar(); else addEventListener('load', () => setTimeout(empezar, 60), { once: true });
    ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(t => addEventListener(t, empezar, { once: true, passive: true }));
  } else { raiz.classList.add('sin-anillo', 'listo'); }
  if (document.fonts) document.fonts.ready.then(() => { medir(); subrayar(); }); addEventListener('load', () => { medir(); subrayar(); });
})();
