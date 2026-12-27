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
  let casas = [], tapa = null, actual = null, quieto = 0, enCierre = false, tonoDe = '';
  if (entrada) titulos[entrada.dataset.casa] = document.title;
  function medir() {
    if (!anillo) return;
    let y = 0; casas = $$(':scope>.casa', anillo).filter(c => c.offsetParent !== null || c.offsetHeight).map(el => { const h = el.getBoundingClientRect().height, d = { el, id: el.dataset.casa, y, h }; el.style.setProperty('--alto', h + 'px'); y += h; return d; });
    mover();
  }
  const de = el => casas.find(c => c.el === el || c.el.contains(el));

  function pintar() {
    const c = actual && casas.find(x => x.id === actual); if (!c) return;
    const f = tonoDe === 'cuartos' ? getComputedStyle(raiz).getPropertyValue('--negro').trim() : getComputedStyle(tonoDe && tonoDe !== 'law' ? tonoDe : c.el).getPropertyValue('--fondo').trim(); if (f) barra.style.setProperty('--fb', f);
  }
  function subrayar() {
    const a = $('.enlaces [aria-current]'); if (!a || !a.offsetWidth) return;
    trazo.style.width = a.offsetWidth + 8 + 'px'; trazo.style.transform = `translateX(${a.offsetLeft - 4}px)`;
  }
  function rotular() { if (!donde) return; const a = $(`.enlaces [data-ir="${actual}"]`); donde.textContent = enCierre ? 'Contacto' : a && actual !== 'inicio' ? a.textContent : ''; }
  function llegar(id) {
    if (id === actual) return; actual = id;
    $$('.enlaces [data-ir]').forEach(a => a.dataset.ir === id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    rotular();
    subrayar(); pintar();
    if (titulos[id]) document.title = titulos[id];
    const ruta = ORDEN.find(o => o[0] === id)[1];
    if (location.pathname !== ruta && performance.now() > quieto) history.replaceState({ casa: id }, '', ruta);
  }

  /* ── Escenas. La cámara no se mueve: cada lugar se queda quieto y se funde con el siguiente. Lo que cambia es la luz.
     Antes se acercaba, se alejaba y se iba de lado al bajar, y a algunas personas eso las mareaba */
  const lento = t => t * t * (3 - 2 * t);
  const ver = (n, v) => { if (n && n._v !== v) { n._v = v; n.style.opacity = v.toFixed(3); } };
  // En el teléfono la barra del navegador se esconde y vuelve: las escenas cuentan siempre con la pantalla más alta, y lo que se lee queda por encima de la barra
  const tactil = matchMedia('(pointer:coarse)').matches; raiz.classList.toggle('tactil', tactil);
  const vara = document.createElement('i'); vara.setAttribute('aria-hidden', 'true'); vara.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;top:0;height:0'; let alta = innerHeight, baja = innerHeight;
  const tallar = () => { if (!tactil) return true; const a = alta, m = u => { vara.style.height = u; return vara.offsetHeight || innerHeight; }; if (!vara.isConnected) document.body.append(vara); alta = m('100lvh'); baja = m('100svh'); vara.style.height = '0'; return a !== alta; };
  tallar(); const pantalla = () => tactil ? alta : innerHeight;
  // Seguro: si el teléfono cerró la página mientras se miraba, la siguiente vez se abre quieta y sin las demás casas
  let cayo = false; if (tactil) try {
    const m = sessionStorage, marca = si => { try { m.setItem('isonomy-abierta', si ? '1' : ''); } catch (e) {} };
    if (m.getItem('isonomy-abierta')) m.setItem('isonomy-quieta', '1'); cayo = !!m.getItem('isonomy-quieta');
    marca(!document.hidden); addEventListener('pagehide', () => marca(false)); addEventListener('pageshow', () => marca(!document.hidden)); document.addEventListener('visibilitychange', () => marca(!document.hidden));
  } catch (e) {}

  /* Un fundido entre varias piezas puestas en el mismo lugar. u: en cuál va (0, 1, 2…). La imagen nueva aparece encima de la anterior;
     el texto anterior se va antes de que llegue el nuevo, para que nunca se lean los dos */
  function fundir(el, u, piezas, negro) {   // negro: la anterior se apaga antes de que prenda la nueva; entre dos rostros, un fundido los mezclaría
    const k = Math.min(piezas.length - 1, Math.floor(u)), f = u - k, t = lento(tramo(f, negro ? .5 : .3, .7)), va = f > .5 ? k + 1 : k;
    piezas.forEach((p, i) => { ver(p.img, i === k ? (negro ? 1 - lento(tramo(f, .28, .5)) : 1) : i === k + 1 ? t : 0); if (p.txt) ver(p.txt, i === k ? 1 - tramo(f, .26, .44) : i === k + 1 ? tramo(f, .56, .74) : 0); });
    if (el._va !== va) { el._va = va; piezas.forEach((p, i) => p.n.classList.toggle('va', i === va)); return true; }
  }
  const AIRE = .42;   // cuánto se queda la primera y la última, en pasos
  const paso = (p, n) => entre(p * (n - 1 + 2 * AIRE) - AIRE, 0, n - 1), parada = (i, n) => (i + AIRE) / (n - 1 + 2 * AIRE);
  const avance = (r, vh) => entre(-r.top / Math.max(1, r.height - vh));
  const con = () => raiz.classList.contains('con-escena');
  const ESCENAS = {
    entrada(el, vh, r) {   // del patio al estudio que tiene detrás: un solo fundido
      const v = el._antes ? 1 - lento(tramo(vh - r.top, vh * .2, vh * .95)) : 0, q = el._q || (el._q = { d: $('.dentro', el), t: $('.titulo', el), a: $('.alba', el) }), p = con() && !el._muda ? avance(r, vh) : 0;
      return () => { ver(q.a, v); ver(q.d, lento(tramo(p, .3, .82))); if (con()) ver(q.t, (1 - tramo(p, .06, .3)) * (1 - tramo(v, .1, .6))); el.classList.toggle('pasado', p > .22); };
    },
    cuartos(el, vh, r, nav) {
      if (!con()) return; const ps = el._ps || (el._ps = $$('.cuarto', el).map(n => ({ n, img: n, txt: $('.texto', n) }))), pl = el._pl || (el._pl = ps.map(p => $('.planta .p-' + (p.n.id === 'cuarto-pantalla' ? 'aplicacion' : p.n.id.slice(7)), el)));
      const u = paso(avance(r, vh), ps.length); el._oscuro = true;
      return () => { if (fundir(el, u, ps)) $$('.planta a', el).forEach(a => a === pl[el._va] ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
    },
    guia(el, vh) {   // la lámina del área que se está leyendo
      const s = el._s || (el._s = $$('.serv', el.parentElement)), ps = el._ps || (el._ps = [1, 2, 3, 4].map((k, i) => ({ n: s[i], is: $$('.foto', el).filter((x, j) => (j >> 1) === i) })));
      const medio = lado <= 900 ? (el.getBoundingClientRect().bottom + vh) / 2 : vh * .54; let u = 0; s.forEach((x, i) => { if (i) u += entre((medio - x.getBoundingClientRect().top) / x.offsetHeight + .5); });
      const k = Math.min(3, Math.floor(u)), t = lento(tramo(u - k, .3, .7)); return () => ps.forEach((p, i) => p.is.forEach(n => ver(n, i === k ? 1 : i === k + 1 ? t : 0)));
    },
    sala(el, vh, r) {   // el video de muestra corre solo mientras se ve
      const v = $('.muestra', el), ahorra = navigator.connection && navigator.connection.saveData, visible = v && r.top < vh * .9 && r.bottom > vh * .1; if (v && !v.src && !menos.matches && !ahorra) { v.preload = 'auto'; v.src = v.dataset.src; }
      return () => { if (!v) return; if (visible && !menos.matches && !document.hidden && !ahorra) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); };
    },
    proyector(el, vh, r) {   // The Lawyerist: la lámpara prende despacio; al bajar, el cuarto se queda a oscuras
      const p = con() ? avance(r, vh) : 0, q = el._q || (el._q = { m: $('.mesa', el), n: $('.marca', el), s: $('.soy', el) }), ve = r.top < vh * .55 && r.bottom > 0;
      return () => { el.classList.toggle('prendio', ve); if (!con()) return; ver(q.n, 1 - tramo(p, .2, .5)); ver(q.s, 1 - tramo(p, .14, .4)); ver(q.m, 1 - lento(tramo(p, .2, .66))); };
    },
    cinta(el, vh, r) {   // seis fotogramas en el mismo lugar, uno por uno
      if (!con()) return; const ps = el._ps || (el._ps = $$('.toma', el).map(n => ({ n, img: $('.fotograma', n), txt: $('.pie-toma', n) }))), u = paso(avance(r, vh), ps.length); return () => fundir(el, u, ps, true);
    },
  };
  let escenas = [], lado = innerWidth;
  // Las láminas de una escena se descomprimen antes de llegar, para que ningún fundido se trabe
  const alistar = el => { if (el._lista) return; el._lista = true; $$('.foto img,.fotograma img', el).forEach(i => { if (i.offsetParent === null) return; i.loading = 'eager'; const d = () => i.decode && i.decode().catch(() => {}); if (i.complete) d(); else i.addEventListener('load', d, { once: true }); }); };

  /* ── El movimiento */
  let pedido = 0;
  function mover() {
    pedido = 0; lado = innerWidth; const y = scrollY, vh = pantalla(), nav = barra.offsetHeight, ahora = performance.now();
    if (tapa && y >= casas[casas.length - 1].y - 1 && ahora > quieto) { scrollTo({ top: Math.max(0, y - casas[casas.length - 1].y), behavior: 'instant' }); return; }
    const listas = escenas.map(([el, f]) => { const r = el.getBoundingClientRect(), cerca = r.bottom > -vh * .5 && r.top < vh * 1.6; return [el, cerca, cerca && f(el, vh, r, nav)]; });
    listas.forEach(([el, cerca, escribe]) => { el.classList.toggle('lejos', !cerca); if (cerca) alistar(el); if (escribe) escribe(); });
    let id = casas[0] && casas[0].id;
    casas.forEach((c, i) => {
      if (c.y - y <= nav + 8 && c.id !== 'cierre') id = c.id === 'vuelta' ? entrada.dataset.casa : c.id;
      const sig = casas[i + 1]; c.el.classList.toggle('ya-paso', !!sig && sig.y <= y);
    });
    if (id && ORDEN.some(o => o[0] === id)) llegar(id);
    const c = casas.find(x => x.id === 'cierre'), n = casas[casas.indexOf(c) + 1], ci = !!c && c.y - y <= nav + 8 && !(n && n.y - y <= nav + 8), co = !ci && con() && $$('.cuartos', anillo || document).find(x => { const q = x.getBoundingClientRect(); return q.top <= nav && q.bottom > nav + 8; });
    const tono = ci ? c.el : co ? 'cuartos' : actual === 'lawyerist' ? 'law' : '';   // la barra se oscurece cuando lo que tiene debajo es oscuro
    if (ci !== enCierre) { enCierre = ci; rotular(); }
    if (tono !== tonoDe) { tonoDe = tono; barra.classList.toggle('es-noche', !!tono); pintar(); }
  }
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(mover); };
  addEventListener('scroll', pedir, { passive: true });
  let ancho = innerWidth; addEventListener('resize', () => { if (!tallar() && innerWidth === ancho) return; if (innerWidth !== ancho) { ancho = innerWidth; poner(false); } alto(); medir(); subrayar(); });
  const alto = () => {
    const si = !menos.matches && !cayo && (tactil ? baja : innerHeight) >= 600 && !!window.CSS && CSS.supports('height', '100svh');
    if (!si && con()) $$('.dentro,.titulo,.cuarto,.texto,.marca,.soy,.mesa,.fotograma,.pie-toma').forEach(n => { n.style.opacity = ''; n._v = undefined; });   // quieta desde aquí: sin rastro del último cuadro
    raiz.classList.toggle('con-escena', si); raiz.style.setProperty('--mas', (si && tactil ? alta - baja : 0) + 'px');
  };
  menos.addEventListener('change', () => { alto(); medir(); }); alto();

  /* ── Ir a una casa o a una parte de ella */
  const ALIAS = { isonomy: 'casa', casos: 'cuarto-abogados', areas: 'cuarto-abogados', aplicacion: 'cuarto-aplicacion' };
  // Dónde hay que estar para ver una pieza que comparte lugar con otras
  function puesto(el) { const s = el.closest('.cuartos,.cinta'), n = s && con() && el.closest('.cuarto,.toma'); if (!n) return null; const ps = $$('.cuarto,.toma', s); return s.getBoundingClientRect().top + scrollY + parada(ps.indexOf(n), ps.length) * (s.offsetHeight - pantalla()); }
  function ir(id, ancla, foco) {
    const c = casas.find(x => x.id === id); if (!c) return false;
    const el = ancla && c.el.querySelector('#' + CSS.escape(ALIAS[ancla] || ancla)), q = el ? puesto(el) : null, y = q != null ? c.y + (q - (c.el.getBoundingClientRect().top + scrollY)) : el ? c.y + el.getBoundingClientRect().top - c.el.getBoundingClientRect().top - barra.offsetHeight - (el.matches('.serv') && innerWidth <= 900 ? $('.guia', c.el).offsetHeight : 0) - (el.matches('.casa,.serv,section') ? 0 : 24) : c.y;
    const lejos = Math.abs(y - scrollY) > innerHeight * 1.2, salta = () => scrollTo({ top: Math.max(0, y), behavior: 'instant' });   // lejos no se corre la página: se funde con el destino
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
    const c = de(e.target); if (!c) return; const co = e.target.closest('.cuarto,.toma'), y = co && puesto(co); if (y != null) { if (!co.classList.contains('va')) scrollTo({ top: y, behavior: 'instant' }); return; }
    const oculto = e.target.closest('.pasado .titulo'); if (oculto) { scrollTo({ top: c.y, behavior: 'instant' }); return; } const s = c.el.nextElementSibling; if (!s) return; const t = s.getBoundingClientRect().top, r = e.target.getBoundingClientRect();
    if (t < innerHeight && r.bottom > t && r.height < innerHeight) scrollTo({ top: c.y + r.top - c.el.getBoundingClientRect().top - innerHeight / 2, behavior: 'instant' });
  });

  /* ── Lo que cada casa necesita al entrar */
  function vida(casa) {
    $$('[data-escena]', casa).forEach(el => { const f = ESCENAS[el.dataset.escena]; if (f) escenas.push([el, f]); });
    $$('.ver-pieza', casa).forEach(b => b.addEventListener('click', () => {
      const v = document.createElement('video'); v.controls = true; v.playsInline = true; v.src = b.dataset.video; v.setAttribute('aria-label', 'Garantía de la motivación'); b.parentElement.replaceChildren(v); v.play().then(() => v.focus()).catch(() => {});
    }));
    const m = $('.arma-mensaje', casa); if (m) $$('input[name=format]', casa).forEach(i => i.addEventListener('change', () => { m.href = m.href.split('?')[0] + '?text=' + encodeURIComponent('Hola José, me interesa producir ' + i.value + ' con Isonomy. Me gustaría conversar sobre mi proyecto.'); }));
  }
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
      const c = entrada.cloneNode(true); $$('[id]', c).forEach(x => { if (!x.closest('.trz')) x.removeAttribute('id'); }); $$('video,script', c).forEach(x => x.remove()); $$('.dentro,.titulo,.alba', c).forEach(x => x.removeAttribute('style'));
      tapa.append(...c.childNodes); anillo.append(tapa); raiz.classList.add('con-anillo'); tapaEscena();
    }
    anillo.classList.remove('armando'); $$('.casa-cierre+.casa [data-escena=entrada]', anillo).forEach(el => { el._antes = true; el.classList.add('antes'); }); medir();
    const g = listas.find(h => h.guion); if (g) traer('script', { src: g.guion }).then(medir).catch(() => {});
    if ('ResizeObserver' in window) { const o = new ResizeObserver(() => { clearTimeout(o.t); o.t = setTimeout(medir, 60); }); casas.forEach(c => o.observe(c.el)); }
  }
  function tapaEscena() { $$('[data-escena=entrada]', tapa).forEach(el => { el._antes = el._muda = true; el.classList.remove('lejos', 'pasado'); el.classList.add('antes'); escenas.push([el, ESCENAS.entrada]); }); }

  tema(valido(elegido) ? elegido : sistema.matches ? 'dark' : 'light');
  if (entrada) {
    if ('scrollRestoration' in history && !/reload/.test((performance.getEntriesByType('navigation')[0] || {}).type || '')) history.scrollRestoration = 'auto';
    vida(entrada); if ($('.casa-cierre')) vida($('.casa-cierre')); raiz.classList.add('listo'); medir(); subrayar();
    if (location.hash.length > 1) requestAnimationFrame(() => ir(entrada.dataset.casa, decodeURIComponent(location.hash.slice(1))));
    // Primero se pinta la casa por la que se entró; las demás llegan apenas termina de cargar o con el primer gesto
    let ya = false; const empezar = () => { if (ya) return; ya = true; if (!cayo) armar(); };
    if (document.readyState === 'complete') empezar(); else addEventListener('load', () => setTimeout(empezar, 60), { once: true });
    ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(t => addEventListener(t, empezar, { once: true, passive: true }));
  } else { raiz.classList.add('sin-anillo', 'listo'); }
  if (document.fonts) document.fonts.ready.then(() => { medir(); subrayar(); }); addEventListener('load', () => { medir(); subrayar(); });
})();
