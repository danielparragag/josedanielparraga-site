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
    let y = 0; casas = $$(':scope>.casa', anillo).filter(c => c.offsetParent !== null || c.offsetHeight).map(el => { const h = el.getBoundingClientRect().height, d = { el, id: el.dataset.casa, y, h }; el.style.setProperty('--alto', h + 'px'); y += h; return d; });
    lenguetas(); mover();
  }
  const de = el => casas.find(c => c.el === el || c.el.contains(el));

  /* La lengüeta de cada pliego llega justo debajo de su nombre en la barra */
  function lenguetas() {
    const ancha = getComputedStyle(enlaces).display === 'flex' && !abierto() && innerWidth >= 1180;
    casas.forEach((c, i) => {
      const l = $(':scope>.lengueta', c.el); if (!l) return;
      const id = c.id === 'vuelta' ? entrada.dataset.casa : c.id, a = id === 'cierre' ? $('.boton-barra') : $(`.enlaces [data-ir="${id}"]`);
      if (ancha && a) { const r = a.getBoundingClientRect(); l.style.setProperty('--x', Math.min(r.left + r.width / 2 - l.offsetWidth / 2, innerWidth - l.offsetWidth - 10) + 'px'); }
      else { const libre = innerWidth - l.offsetWidth - 28, n = ORDEN.findIndex(o => o[0] === id); l.style.setProperty('--x', 14 + libre * (id === 'cierre' ? .5 : [0, .12, .4, .66, 1][n]) + 'px'); }
    });
  }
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
  const ESCENAS = {
    papel(el, vh) {
      if (!raiz.classList.contains('con-escena')) return;
      const nav = barra.offsetHeight, r = el.getBoundingClientRect(), largo = r.height - (vh - nav), p = entre((nav - r.top) / largo) * 3, docs = $$('.doc', el), botones = $$('.pasos button', el);
      docs.forEach((d, i) => {
        const q = p - i, sig = i < 2 ? tramo(p - i - 1, 0, .12) : 0;
        V(d, { e: i ? 1 - Math.pow(1 - tramo(q, 0, .22), 2) : 1, x1: i ? 1 : 1 - Math.pow(1 - tramo(q, .24, .42), 2), m: i ? tramo(q, .2, .36) : tramo(q, .02, .24), d: tramo(q, .34, .46), c: tramo(q, .44, .72), v: tramo(q, .7, .84), s: sig });
        V(botones[i], { q: entre(q) }); botones[i].classList.toggle('es-actual', q >= 0 && (q < 1 || i === 2) || (i === 0 && p <= 0));
      });
    },
    nombre(el, vh) { const r = $('.palabra', el).getBoundingClientRect(); V(el, { j: 1 - Math.pow(1 - tramo(vh - r.top, vh * .08, vh * .55), 2) }); },
    estante(el, vh) { const r = el.getBoundingClientRect(); V(el, { l: tramo(vh - r.top, r.height * .1, r.height * .92) }); },
    servicios(el, vh) {
      const s = $$('.serv', el), hojas = $$('.serv-hojas .hoja', el); let k = 0;
      s.forEach((x, i) => { const r = x.getBoundingClientRect(); if (r.top + r.height * .25 < vh * .62) k = i; const ya = r.top < vh * .72; x.classList.toggle('ya-leido', ya || x.classList.contains('ya-leido')); });
      hojas.forEach((h, i) => { h.classList.toggle('por-venir', i > k); h.classList.toggle('es-actual', i <= k); });
    },
    ver(el, vh) { if ($('.tres', el).getBoundingClientRect().top < vh * .55) el.classList.add('ya-visto'); },
    rodaje(el, vh) {
      const v = $('.muestra', el); if (!v) return; const r = v.getBoundingClientRect(), visible = r.top < vh * .9 && r.bottom > vh * .1;
      if (visible && !menos.matches && !document.hidden && !(navigator.connection && navigator.connection.saveData)) { if (!v.src) v.src = v.dataset.src; if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause();
    },
  };
  let escenas = [];

  /* ── El movimiento */
  let pedido = 0;
  function mover() {
    pedido = 0; const y = scrollY, vh = innerHeight, nav = barra.offsetHeight;
    if (tapa && y >= casas[casas.length - 1].y - 1 && performance.now() > quieto) { scrollTo({ top: Math.max(0, y - casas[casas.length - 1].y), behavior: 'instant' }); return; }
    let id = casas[0] && casas[0].id;
    casas.forEach((c, i) => {
      if (c.y - y <= nav + 8 && c.id !== 'cierre') id = c.id === 'vuelta' ? entrada.dataset.casa : c.id;
      const sig = casas[i + 1]; c.el.classList.toggle('ya-paso', !!sig && sig.y <= y);
    });
    if (id && ORDEN.some(o => o[0] === id)) llegar(id);
    const c = casas.find(x => x.id === 'cierre'), n = casas[casas.indexOf(c) + 1], noche = !!c && c.y - y <= nav + 8 && !(n && n.y - y <= nav + 8);
    if (noche !== barra.classList.contains('es-noche')) { barra.classList.toggle('es-noche', noche); rotular(); if (noche) barra.style.setProperty('--fb', getComputedStyle(c.el).getPropertyValue('--fondo').trim()); else pintar(); }
    escenas.forEach(([el, f]) => { const r = el.getBoundingClientRect(); if (r.bottom > -vh * .5 && r.top < vh * 1.5) f(el, vh); });
  }
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(mover); };
  addEventListener('scroll', pedir, { passive: true });
  let ancho = innerWidth; addEventListener('resize', () => { if (innerWidth !== ancho) { ancho = innerWidth; poner(false); } alto(); subrayar(); pedir(); });
  const alto = () => { raiz.classList.toggle('con-escena', !menos.matches && innerHeight >= 600 && !!window.CSS && CSS.supports('height', '100svh') && CSS.supports('width', '1cqw')); };
  menos.addEventListener('change', () => { alto(); medir(); }); alto();

  /* ── Ir a una casa o a una parte de ella */
  function ir(id, ancla, foco) {
    const c = casas.find(x => x.id === id); if (!c) return false;
    const el = ancla && document.getElementById(ancla), y = el && c.el.contains(el) ? c.y + el.getBoundingClientRect().top - c.el.getBoundingClientRect().top - barra.offsetHeight - (el.matches('.casa,.serv,section') ? 0 : 24) : c.y;
    const lejos = Math.abs(y - scrollY) > innerHeight * 2.2, salta = () => scrollTo({ top: Math.max(0, y), behavior: 'instant' });
    if (menos.matches) salta(); else if (!lejos) scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); else if (document.startViewTransition) document.startViewTransition(() => { salta(); mover(); }); else salta();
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
    const c = de(e.target); if (!c) return; const s = c.el.nextElementSibling; if (!s) return; const t = s.getBoundingClientRect().top, r = e.target.getBoundingClientRect();
    if (t < innerHeight && r.bottom > t && r.height < innerHeight) scrollTo({ top: c.y + r.top - c.el.getBoundingClientRect().top - innerHeight / 2, behavior: 'instant' });
  });

  /* ── Lo que cada casa necesita al entrar */
  function vida(casa) {
    $$('[data-escena]', casa).forEach(el => { const f = ESCENAS[el.dataset.escena]; if (f) escenas.push([el, f]); });
    $$('.pasos button', casa).forEach((b, i) => b.addEventListener('click', () => {
      const el = b.closest('.escena'), nav = barra.offsetHeight, r = el.getBoundingClientRect(); scrollTo({ top: scrollY + r.top - nav + (r.height - innerHeight + nav) * (i + .92) / 3, behavior: menos.matches ? 'instant' : 'smooth' });
    }));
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
        s.setAttribute('aria-label', $(':scope>.lengueta', m).textContent); s.append(...m.childNodes); $$('img', s).forEach(i => { i.loading = 'lazy'; i.removeAttribute('fetchpriority'); }); $$('h1', s).forEach(h => { h.setAttribute('role', 'heading'); h.setAttribute('aria-level', '2'); });
        return { id, s: document.adoptNode(s), guion: id === 'lawyerist' && d.querySelector('script[src*="lawyerist-casa"]').getAttribute('src') };
      } catch (e) { return null; }
    }));
    const listas = hojas.filter(Boolean); let despues = entrada;
    if (entrada.dataset.casa === 'lawyerist') despues = cierre;
    for (const h of listas) { despues.after(h.s); despues = h.id === 'lawyerist' ? cierre : h.s; if (h.id === 'lawyerist') h.s.after(cierre); vida(h.s); }
    if (listas.length === giro.length) {   // la vuelta: una copia muda del comienzo; al cubrir la pantalla, se vuelve arriba sin que se note
      tapa = document.createElement('div'); tapa.className = entrada.className + ' casa-vuelta'; tapa.dataset.casa = 'vuelta'; tapa.setAttribute('aria-hidden', 'true'); tapa.inert = true;
      const c = entrada.cloneNode(true); $$('[id]', c).forEach(x => { if (!x.closest('.trz')) x.removeAttribute('id'); }); $$('video,script', c).forEach(x => x.remove()); $$('[style]', c).forEach(x => { if (!x.closest('.estante,.dias')) x.removeAttribute('style'); });
      tapa.append(...c.childNodes); anillo.append(tapa); raiz.classList.add('con-anillo'); tapaEscena();
    }
    anillo.classList.remove('armando'); medir();
    const g = listas.find(h => h.guion); if (g) traer('script', { src: g.guion }).then(medir).catch(() => {});
    if ('ResizeObserver' in window) { const o = new ResizeObserver(() => { clearTimeout(o.t); o.t = setTimeout(medir, 60); }); casas.forEach(c => o.observe(c.el)); }
  }
  function tapaEscena() { $$('.doc', tapa).forEach((d, i) => V(d, { e: i ? 0 : 1, x1: i ? 1 : 0, m: 0, d: 0, c: 0, v: 0, s: 0 })); $$('.pasos button', tapa).forEach((b, i) => { b.classList.toggle('es-actual', !i); }); }

  tema(valido(elegido) ? elegido : sistema.matches ? 'dark' : 'light');
  if (entrada) {
    if ('scrollRestoration' in history && !/reload/.test((performance.getEntriesByType('navigation')[0] || {}).type || '')) history.scrollRestoration = 'auto';
    vida(entrada); medir(); subrayar();
    if (location.hash.length > 1) requestAnimationFrame(() => ir(entrada.dataset.casa, decodeURIComponent(location.hash.slice(1))));
    // Primero se pinta la casa por la que se entró; las demás llegan apenas termina de cargar o con el primer gesto
    let ya = false; const empezar = () => { if (ya) return; ya = true; armar(); };
    if (document.readyState === 'complete') empezar(); else addEventListener('load', () => setTimeout(empezar, 60), { once: true });
    ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(t => addEventListener(t, empezar, { once: true, passive: true }));
  } else { raiz.classList.add('sin-anillo'); }
  if (document.fonts) document.fonts.ready.then(() => { medir(); subrayar(); }); addEventListener('load', () => { medir(); subrayar(); });
})();
