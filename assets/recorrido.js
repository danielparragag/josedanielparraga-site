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
  function tema(m) { raiz.dataset.theme = m; const t = 'Cambiar a modo ' + (m === 'dark' ? 'claro' : 'oscuro'); claro.setAttribute('aria-label', t); claro.title = t; pintar(); $$('.salon').forEach(sala); pintores.forEach(vestir); if (pinto) pedir(); }
  /* Al cambiar de modo, la sombra baja por la página y anochece; de vuelta, la luz sube desde abajo. Nada se mueve de lugar.
     Las láminas del otro modo que están a la vista se descomprimen antes, para que el paso no descubra huecos */
  let cambiando = false;
  async function anochecer(m) {
    if (cambiando) return; const o = m === 'dark' ? '.noc' : '.dia', ve = $$(`.casa .foto${o} img`).filter(i => { const r = i.closest('.pieza,.vista,.turno,.foso,.figura,.escenario'), q = r && r.getBoundingClientRect(), c = i.closest('.cuarto,.turno'); return q && q.bottom > 0 && q.top < innerHeight && (!c || c.classList.contains('va')); });
    cambiando = true; const listo = () => { cambiando = false; raiz.classList.remove('anochece', 'amanece-ya'); };
    await Promise.race([Promise.all(ve.map(i => { i.loading = 'eager'; return i.decode().catch(() => {}); })), new Promise(r => setTimeout(r, 700))]);
    if (!document.startViewTransition || menos.matches || document.hidden) { tema(m); listo(); return; }
    raiz.classList.add(m === 'dark' ? 'anochece' : 'amanece-ya'); const v = document.startViewTransition(() => tema(m)); v.ready.catch(() => {}); v.finished.then(listo, listo);
  }
  claro.addEventListener('click', () => { if (cambiando) return; elegido = raiz.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('isonomy-theme', elegido); } catch (e) {} anochecer(elegido); });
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
    talla++; let y = 0; casas = $$(':scope>.casa', anillo).filter(c => c.offsetParent !== null || c.offsetHeight).map(el => { const h = el.getBoundingClientRect().height, d = { el, id: el.dataset.casa, y, h }; el.style.setProperty('--alto', h + 'px'); y += h; return d; });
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

  /* ── Escenas. La cámara se mueve una sola vez, en la entrada: avanza de frente entre los pilares hasta la sala.
     De ahí en adelante todo queda quieto y un lugar se funde con el siguiente: con más movimiento, a algunas personas las mareaba */
  const lento = t => t * t * (3 - 2 * t);
  const ver = (n, v) => { if (n && n._v !== v) { n._v = v; n.style.opacity = v.toFixed(3); } };
  // En el teléfono la barra del navegador se esconde y vuelve: las escenas cuentan siempre con la pantalla más alta, y lo que se lee queda por encima de la barra
  const tactil = matchMedia('(pointer:coarse)').matches, pinto = tactil || /Apple/.test(navigator.vendor); let lienzos = false; raiz.classList.toggle('tactil', tactil);
  const vara = document.createElement('i'); vara.setAttribute('aria-hidden', 'true'); vara.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;top:0;height:0'; let alta = innerHeight, baja = innerHeight;
  const tallar = () => { if (!tactil) return true; const a = alta, m = u => { vara.style.height = u; return vara.offsetHeight || innerHeight; }; if (!vara.isConnected) document.body.append(vara); alta = m('100lvh'); baja = m('100svh'); vara.style.height = '0'; return a !== alta; };
  tallar(); const pantalla = () => tactil ? alta : innerHeight;
  // Seguro: si el teléfono cerró la página mientras se miraba, la siguiente vez se abre quieta y sin las demás casas
  let cayo = false; if (tactil) try {
    const m = sessionStorage, marca = si => { try { m.setItem('isonomy-abierta', si ? '1' : ''); } catch (e) {} };
    if (m.getItem('isonomy-abierta')) m.setItem('isonomy-quieta', '1'); cayo = !!m.getItem('isonomy-quieta');
    marca(!document.hidden); addEventListener('pagehide', () => marca(false)); addEventListener('pageshow', () => marca(!document.hidden)); document.addEventListener('visibilitychange', () => marca(!document.hidden));
  } catch (e) {}

  /* ── La entrada. En la computadora cada plano es una pieza que mueve el navegador; en el teléfono y en Safari los dibuja el lienzo */
  const V = (el, o) => { for (const k in o) { const v = o[k].toFixed(3); if (el['_' + k] !== v) { el['_' + k] = v; el.style.setProperty('--' + k, v); } } };
  // Cada valor va solo a las piezas que lo usan: puesto en toda la escena, el navegador la recalcula entera en cada cuadro
  const USA = { t: '.titulo', a: '.gal', v: '.velo,.titulo,.es-cielo', l: '.velo' };
  const VP = (el, o) => { const q = el._usa || (el._usa = {}); for (const k in o) (q[k] || (q[k] = $$(USA[k], el))).forEach(n => V(n, { [k]: o[k] })); };
  // Las medidas de una lámina solo cambian con la ventana
  let talla = 0; const mide = el => { if (el._talla !== talla) { el._talla = talla; el._w = el.offsetWidth; el._h = el.offsetHeight; } return el; };
  /* El teatro: cada plano tiene su distancia; la cámara avanza y cada uno crece según lo cerca que queda */
  const raton = { x: 0, y: 0, ax: 0, ay: 0 }, fino = matchMedia('(hover:hover) and (pointer:fine)');
  addEventListener('pointermove', e => { if (!fino.matches || menos.matches) return; raton.x = e.clientX / innerWidth * 2 - 1; raton.y = e.clientY / innerHeight * 2 - 1; pedir(); }, { passive: true });
  const asoma = (n, si) => { if (lienzos) n._ve = si; else n.style.visibility = si ? '' : 'hidden'; };
  const lleva = (n, x, y, e) => { if (lienzos) n._m = [x, y, e]; else n.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${e.toFixed(4)})`; };
  const planos = el => el._pl || (el._pl = $$('.pl', el).map(n => ({ n, z: +n.dataset.z, d: +n.dataset.d, i: n.classList.contains('gal-i') ? -1 : n.classList.contains('gal-d') ? 1 : 0, v: n.classList.contains('es-v') })));
  function camara(el, c, abre = 0, dentro = 0) {
    planos(el).forEach(p => {
      const d = p.z - c, fuera = d < .1 || (p.v && dentro < 0); asoma(p.n, !fuera); if (fuera) return;
      const e = p.d / d, x = -raton.ax * 9 / d + p.i * abre, y = -raton.ay * 5 / d;
      lleva(p.n, x, y, e);
    });
  }
  // Después de la noche del contacto, el patio llega oscuro y amanece mientras sube
  function amanecer(el, r, vh) { const v = el._v = el._antes ? tramo(r.top, vh * .06, vh * .8) : 0; el.classList.toggle('amanece', v > 0); VP(el, { v }); }
  const corta = (s, y, i, d) => { if (lienzos) { s._c = [y, i, d]; return; } s.style.clipPath = `polygon(-60% ${y},${i} ${y},${i} -60%,${d} -60%,${d} ${y},160% ${y},160% 160%,-60% 160%)`; };
  const FIN = .87;   // hasta dónde avanza la cámara en el patio

  /* Varias piezas en el mismo lugar, una a la vez. u: en cuál va (0, 1, 2…). Al pasar de una a otra el cambio corre solo, en medio segundo (recorrido.css):
     quien se detiene a media bajada nunca se queda con dos láminas mezcladas ni con la pantalla a oscuras */
  function turnar(el, u, piezas) {
    const va = el._va !== undefined && Math.abs(u - el._va) < .53 ? el._va : Math.round(u); if (el._va === va) return false;
    el._va = va; piezas.forEach((p, i) => { p.classList.toggle('va', i === va); p.classList.toggle('junto', Math.abs(i - va) === 1); }); return true;   // junto: la vecina, pintada debajo para que su turno no se trabe
  }
  const AIRE = .42;   // cuánto se queda la primera y la última, en pasos
  const paso = (p, n) => entre(p * (n - 1 + 2 * AIRE) - AIRE, 0, n - 1), parada = (i, n) => (i + AIRE) / (n - 1 + 2 * AIRE);
  const avance = (r, vh) => entre(-r.top / Math.max(1, r.height - vh));
  const con = () => raiz.classList.contains('con-escena');
  const ESCENAS = {
    patio(el, vh, r) {   // de la columnata a la sala, siempre de frente; el último trecho queda quieto y la página sigue
      if (!con()) return;
      const p = entre(-r.top / (r.height - vh)), q = entre(p / .93), c = FIN * (1 - Math.pow(1 - q, 1.6)), s = el._salon || (el._salon = $('.salon', el)), ab = Math.pow(tramo(c, .54, .8), 1.7);
      const m = .452 * mide(s)._w - raton.ax * 9 / (1 - c), g = ab * Math.max(lado * .75, s._w * .36);
      return () => {
        camara(el, c, g); amanecer(el, r, vh); el.classList.toggle('pasado', p > .12); el.classList.toggle('abierta', ab > 0);
        el._a = tramo(ab, .004, .03); el._l = lento(tramo(p, .6, .88)); VP(el, { a: el._a, l: el._l, t: tramo(p, .02, .2) });   // l: de noche, la penumbra de afuera se quita al entrar
        corta(s, Math.max(-60, 73.6 - 20.4 / (1 - c)).toFixed(2) + '%', (m - g).toFixed(1) + 'px', (m + g).toFixed(1) + 'px');
      };
    },
    noche(el) {   // el contacto: el mismo patio, de noche y quieto
      if (!con()) return; const s = el._salon || (el._salon = $('.salon', el)); return () => { camara(el, 0); corta(s, '53.2%', '45.2%', '45.2%'); };
    },
    edificio(el, vh, r) {   // al llegar, los cuartos se encienden uno por uno, como un edificio al caer la tarde
      return () => { el.classList.toggle('apagado', con() && r.top > vh * .5); };
    },
    cuartos(el, vh, r, nav) {
      if (!con()) return; const ps = el._ps || (el._ps = $$('.cuarto', el)), pl = el._pl || (el._pl = ps.map(p => $('.planta .p-' + (p.id === 'cuarto-pantalla' ? 'aplicacion' : p.id.slice(7)), el)));
      const u = paso(avance(r, vh), ps.length); el._oscuro = true;
      return () => { if (turnar(el, u, ps)) $$('.planta a', el).forEach(a => a === pl[el._va] ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); };
    },
    guia(el, vh) {   // la lámina del área que se está leyendo
      const s = el._s || (el._s = $$('.serv', el.parentElement)), ps = el._ps || (el._ps = $$('.turno', el));
      const pie = el.getBoundingClientRect().bottom, medio = lado <= 900 && pie < vh * .8 ? (pie + vh) / 2 : vh * .54; let u = 0; s.forEach((x, i) => { if (i) u += entre((medio - x.getBoundingClientRect().top) / x.offsetHeight + .5); });
      return () => turnar(el, Math.min(3, u), ps);
    },
    fichas(el, vh) {   // Academy: cada ficha trae su lámina
      const s = el._s || (el._s = $$('.tarjeton', el.parentElement)), ps = el._ps || (el._ps = $$('.turno', el)); let u = 0; s.forEach(x => { u += entre((vh * .86 - x.getBoundingClientRect().top) / (vh * .3)); });
      return () => turnar(el, Math.min(ps.length - 1, u), ps);
    },
    sala(el, vh, r) {   // el video de muestra corre solo mientras se ve
      const v = $('.muestra', el), ahorra = navigator.connection && navigator.connection.saveData, visible = v && r.top < vh * .9 && r.bottom > vh * .1; const pasa = performance.now() - corre < 220; clearTimeout(el._t); if (visible && pasa) el._t = setTimeout(pedir, 240);   // en plena bajada se ve la foto: el video arranca cuando la persona se detiene
      return () => { if (!v) return; if (visible && !menos.matches && !document.hidden && !ahorra) { if (!pasa && v.paused) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } } else if (!v.paused) v.pause(); };
    },
    proyector(el, vh, r) {   // The Lawyerist: la lámpara prende despacio; al bajar se apaga, y después el cuarto queda a oscuras
      const p = con() ? avance(r, vh) : 0, q = el._q || (el._q = { m: $('.mesa', el), n: $('.marca', el), s: $('.soy', el), g: $('.grano', el) }), ve = r.top < vh * .55 && r.bottom > 0 && p < .35;
      return () => { el.classList.toggle('prendio', ve); if (!con()) return; ver(q.n, 1 - tramo(p, .32, .47)); ver(q.s, 1 - tramo(p, .26, .43)); ver(q.m, 1 - lento(tramo(p, .36, .49))); ver(q.g, p < .49 ? .17 : 0); };
    },
    cinta(el, vh, r) {   // seis fotogramas en el mismo lugar, uno por uno. El primero se prende donde se apagó la lámpara
      if (!con()) return; const ps = el._ps || (el._ps = $$('.toma', el)), espera = r.top > 1, u = espera ? -1 : paso(avance(r, vh), ps.length); return () => { el.classList.toggle('espera', espera); turnar(el, u, ps); };
    },
  };
  let escenas = [], lado = innerWidth;
  // Las láminas de una escena se descomprimen antes de llegar, para que ningún fundido se trabe
  const alistar = el => { if (el._lista) return; el._lista = true; $$('.foto img,.fotograma img', el).forEach(i => { if (i.offsetParent === null) return; i.loading = 'eager'; const d = () => i.decode && i.decode().catch(() => {}); if (i.complete) d(); else i.addEventListener('load', d, { once: true }); }); };

  /* ── El lienzo. Safari guarda cada lámina en movimiento al triple de su tamaño y en el teléfono cierra la página por falta de memoria.
     Ahí cada escena se dibuja en un solo lienzo: las láminas se bajan al acercarse, con su sombra ya fundida, y se sueltan al alejarse */
  const hojas = new Map(), pintores = []; let corre = -1e4, turnos = Promise.resolve();
  const turno = () => performance.now() - corre > 500 ? null : (turnos = turnos.then(() => new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(t); r(); }); })));
  const bajar = u => { const i = new Image(); i.src = u; return i.decode().then(() => i); };
  function hoja(u, s, q) {   // q: las partes con dibujo. Se guardan solo esas: el resto del plano es aire
    let h = hojas.get(u); if (h) return h; h = { c: null }; hojas.set(u, h);
    h.p = Promise.all([bajar(u), s ? bajar(s).catch(() => null) : null]).then(async ([i, o]) => {
      const t = turno(); if (t) await t;
      if (hojas.get(u) !== h) return; const w = i.naturalWidth, a = i.naturalHeight;
      h.c = (q || [[0, 0, 1, 1]]).map(([x0, y0, x1, y1]) => {
        const c = document.createElement('canvas'), l = Math.floor(x0 * w), t = Math.floor(y0 * a), r = Math.ceil(x1 * w), b = Math.ceil(y1 * a), x = (c.width = r - l, c.height = b - t, c.getContext('2d'));
        if (o) x.drawImage(o, -l, -t, w, a); x.drawImage(i, -l, -t, w, a); return { c, q: [l / w, t / a, r / w, b / a] };
      });
    }).catch(() => { if (hojas.get(u) === h) hojas.delete(u); });
    return h;
  }
  // De día y de noche la sala es otra lámina: cuál le toca a esta escena según el modo elegido
  const deNoche = el => raiz.dataset.theme === 'dark' || !!el.closest('.es-noche'), toca = (el, x = 'picture') => $$(x, el).filter(n => !n.closest(deNoche(el) ? '.dia' : '.noc'));
  const nitida = p => { const s = !tactil && $('.fina', p); return s && matchMedia(s.media).matches ? s.dataset.fina : ''; };
  const cual = p => { const so = $$('source:not(.fina)', p).find(s => matchMedia(s.media).matches), im = $('img', p); return so ? so.getAttribute('srcset') || so.dataset.srcset : im.getAttribute('src') || im.dataset.src; };
  function preparar(el) {   // de lejos a cerca, en el orden de la página
    const t = $('.tabla', el); if (!t) return; const host = t.parentElement, cv = document.createElement('canvas'); $$(':scope>.lienzo', host).forEach(n => n.remove());
    cv.className = 'lienzo'; cv.width = cv.height = 0; cv.setAttribute('aria-hidden', 'true'); host.insertBefore(cv, t);
    const z = el._z = { el, host, cv, x: null, t, listo: false, pide: false, clave: '', capas: [] };
    $$('.pl', t).forEach(n => { n._m = [0, 0, +n.style.getPropertyValue('--e') || 1]; n._ve = true; const som = $('.som', n), p = toca(n)[0]; if (!p) return;
      const u = cual(p); z.capas.push({ n, u, q: n.dataset.caja && n.dataset.caja.split(';').map(k => k.split(' ').map(Number)), base: u, fina: nitida(p), s: som ? som.getAttribute('src') || som.dataset.src : null, v: n.matches('.es-v'), pv: n.matches('.previa'), cielo: n.matches('.es-cielo'), g: n.matches('.gal-i') ? -1 : n.matches('.gal-d') ? 1 : 0 }); });
    if (!pintores.includes(z)) pintores.push(z);
  }
  /* Primero la fachada, con la sala en una sola lámina liviana; los tres planos de la sala llegan después. Con mala señal la portada aparece mucho antes */
  function cargar(z) {
    if (z.listo || z.pide) return; const vez = z.vez = {}, planos = z.capas.filter(c => c.v && !c.pv), trae = cs => Promise.all(cs.map(c => (c.h = hoja(c.u, c.s, c.q)).p));
    z.sala = !z.capas.some(c => c.pv) || planos.every(c => (hojas.get(c.u) || {}).c);
    const antes = z.capas.filter(c => z.sala ? !c.pv : c.pv || !c.v), ya = trae(antes);
    const abre = () => { z.pide = false; z.listo = true; if (z.sala) afinar(z); else trae(planos).then(() => { if (z.vez === vez) completar(z); }); };
    if (antes.every(c => c.h.c)) { abre(); return; }
    z.pide = true; z.cv.style.opacity = 0; ya.then(() => { if (z.vez !== vez) return; z.cv.style.opacity = ''; abre(); pedir(); });
  }
  function completar(z) {   // ya están los tres planos: la lámina liviana se suelta
    if (!z.listo || z.sala || !z.capas.every(c => c.pv || !c.v || c.h && c.h.c)) return;
    z.sala = true; z.clave = ''; z.capas.forEach(c => { if (c.pv) sobra(c.u); }); pedir(); afinar(z);
  }
  function afinar(z) {   // MacBook y monitores grandes: la escena abre con la lámina normal y, con la página en reposo, pasa a la fina, que aguanta el acercamiento
    clearTimeout(z.af); const c = z.listo && z.sala && z.capas.find(c => c.fina && c.fina !== c.u && !c.sin); if (!c) return;
    if (performance.now() - corre < 500) { z.af = setTimeout(() => afinar(z), 300); return; }
    const u = c.fina, h = hoja(u, c.s, c.q); h.p.then(() => { if (!z.listo) { sobra(u); return; } if (!h.c) c.sin = true; else { const antes = c.u; c.u = u; c.h = h; z.clave = ''; sobra(antes); pedir(); } afinar(z); });
  }
  const quieta = async () => { while (performance.now() - corre < 500 || document.hidden) await new Promise(r => setTimeout(r, 300)); };
  const finas = []; async function afinarPlanos() {   // lo mismo sin lienzo: se baja y se descomprime aparte, y se cambia de una vez
    if (lienzos || finas.length) return; const ps = $$('picture').filter(nitida);
    for (const u of new Set(ps.map(nitida))) {
      const i = new Image(); i.src = u; finas.push(i); try { await i.decode(); } catch (e) { continue; } await quieta();
      ps.filter(p => nitida(p) === u).forEach(p => { $('img', p).decoding = 'sync'; $('.fina', p).srcset = u; }); await new Promise(r => setTimeout(r, 150));
    }
  }
  const sobra = u => { if (pintores.some(o => (o.listo || o.pide) && o.capas.some(k => k.u === u && !(k.pv && o.sala)))) return; const h = hojas.get(u); if (h) { hojas.delete(u); if (h.c) h.c.forEach(t => { t.c.width = t.c.height = 0; }); } };
  function vestir(z) {   // al pasar de claro a oscuro cambian solo las láminas de la sala; la fachada sigue en pantalla
    z.capas.filter(c => c.v).forEach(c => {
      const u = c.quiere = cual(toca(c.n)[0]); if (u === c.u) return; if (!z.listo && !z.pide || c.pv && z.sala) { c.u = u; return; }
      const h = hoja(u, null, c.q); h.p.then(() => { if (c.quiere !== u || c.u === u) { if (c.u !== u) sobra(u); return; } const antes = c.u; c.u = u; c.h = h; z.clave = ''; sobra(antes); if (!z.listo && !z.pide || c.pv && z.sala) sobra(u); completar(z); pedir(); });
    });
  }
  function soltar(z) {
    if (!z.listo && !z.pide) return; z.listo = z.pide = z.sala = false; z.vez = null; z.clave = ''; z.cv.width = z.cv.height = 0;
    z.capas.forEach(c => { sobra(c.u); if (!c.v) c.u = c.base; });
  }
  let canto = null;
  function cantear() {   // la sombra que cada hoja echa sobre la sala, preparada una vez
    if (canto) return canto; canto = document.createElement('canvas'); canto.width = 128; canto.height = 256; const c = canto.getContext('2d'), g = c.createLinearGradient(0, 0, 128, 0), v = c.createLinearGradient(0, 0, 0, 256);
    [[.01, '#0E0C0B99'], [.3, '#0E0C0B40'], [1, '#0E0C0B00']].forEach(k => g.addColorStop(...k)); [[.325, '#000'], [.4, '#0000'], [.61, '#0000'], [.636, '#000']].forEach(k => v.addColorStop(...k));
    c.fillStyle = g; c.fillRect(0, 0, 128, 256); c.globalCompositeOperation = 'destination-in'; c.fillStyle = v; c.fillRect(0, 0, 128, 256); return canto;
  }
  let penumbra = null;
  function velar(x, b, a) {   // la luz de adentro: oscurece todo menos lo que alumbra. El degradado se prepara una vez y se estira: dibujado directo, Safari lo aplica dos veces en algunas franjas
    const V = [-.02, 1.02, -.02, 1.1], [cx, cy, rx, ry, cs] = [.4522, .876, .3536, .4256, [[0, '#FFF0DB'], [.3, '#F0CB9C'], [.66, '#857568'], [1, '#4C4A49']]];
    if (!penumbra) {
      penumbra = document.createElement('canvas'); penumbra.width = 640; penumbra.height = 480; const c = penumbra.getContext('2d'), sx = 640 / (V[1] - V[0]), sy = 480 / (V[3] - V[2]), g = c.createRadialGradient(0, 0, 0, 0, 0, 100); cs.forEach(k => g.addColorStop(...k));
      c.fillStyle = cs[3][1]; c.fillRect(0, 0, 640, 480); c.translate((cx - V[0]) * sx, (cy - V[2]) * sy); c.scale(rx * sx / 100, ry * sy / 100); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 100, 0, 7); c.fill();
    }
    x.globalAlpha = a; x.globalCompositeOperation = 'multiply'; x.drawImage(penumbra, b.x + V[0] * b.w, b.y + V[2] * b.h, (V[1] - V[0]) * b.w, (V[3] - V[2]) * b.h); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  }
  function pintarCapas(x, z, T, noche) {
    let dentro = false; const a = noche || z.el.matches('.es-noche') ? 1 : z.el._v || 0, pc = (v, l) => /%$/.test(v) ? parseFloat(v) / 100 * l : parseFloat(v);
    z.capas.forEach(c => {
      if (c.v && !dentro) {   // la sala se ve solo donde ya se abrió la columnata
        dentro = true; const [cy, ci, cd] = $('.salon', z.t)._c || ['53.2%', '45.2%', '45.2%'], y = T.y + pc(cy, T.h), i = T.x + pc(ci, T.w), d = T.x + pc(cd, T.w), L = T.x - .6 * T.w, R = T.x + 1.6 * T.w, A = T.y - .6 * T.h, B = T.y + 1.6 * T.h;
        x.save(); x.beginPath(); [[L, y], [i, y], [i, A], [d, A], [d, y], [R, y], [R, B], [L, B]].forEach((p, k) => k ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.clip();
        const m = x.createLinearGradient(0, A, 0, T.y + 1.2 * T.h); m.addColorStop(.46, '#4A4845'); m.addColorStop(.64, '#B9B5AF'); x.fillStyle = m; x.fillRect(L, A, R - L, 1.8 * T.h);
      } else if (!c.v && dentro) { dentro = false; x.restore(); }
      const P = c.h && c.h.c; if (!P || !c.n._ve || (c.pv ? z.sala : c.v && !z.sala)) return;
      const [dx, dy, e] = c.n._m, p = c.b, ox = c.v ? .5 : .452, oy = c.v ? .684 : .736, w = p.w * e, h = p.h * e, X = T.x + p.x + ox * p.w + dx - ox * w, Y = T.y + p.y + oy * p.h + dy - oy * h;
      const pon = (f0, f1) => P.forEach(({ c: im, q }) => {   // cada parte con dibujo que caiga en pantalla
        const a = Math.max(q[0], f0), b = Math.min(q[2], f1), k = im.width / (q[2] - q[0]), u = X + a * w, v = Y + q[1] * h, l = (b - a) * w, t = (q[3] - q[1]) * h; if (b <= a || !im.width || u > z.w || v > z.h || u + l < 0 || v + t < 0) return;
        x.drawImage(im, (a - q[0]) * k, 0, (b - a) * k, im.height, u, v, l, t);
      });
      if (c.g && z.capas.every(k => !k.g || k.n._m[0] === dx)) { if (c.g < 0) pon(0, 1); }   // cerrada: de una pieza, o la sombra se repite en la unión
      else if (c.g) {   // la columnata se parte en dos hojas, cada una con el canto en sombra
        const f0 = c.g < 0 ? 0 : .4517, f1 = c.g < 0 ? .452 : 1; pon(f0, f1);
        const ab = z.el._a || 0; if (ab) {   // la luz del canto, solo donde hay piedra; su sombra se pierde hacia el vano
          const an = .026 * w, y0 = Y + .434 * h; x.save(); x.translate(X + .452 * w, 0); x.scale(-c.g, 1); x.globalAlpha = ab; x.drawImage(cantear(), 0, y0, an, .666 * h);
          x.fillStyle = '#FBF6EC'; x.fillRect(0, y0, .01 * an, .2236 * h); x.fillRect(0, Y + .8577 * h, .01 * an, .2423 * h); x.restore();
        }
      } else pon(0, 1);
      if (c.cielo && a) { x.globalAlpha = .6 * a; x.fillStyle = '#000'; x.fillRect(T.x - T.w, T.y - T.h, 3 * T.w, 3 * T.h); x.globalAlpha = 1; }
    });
    if (dentro) x.restore();
    const l = noche && z.el._l || 0; if (a && l < 1) velar(x, T, a * (1 - l));
  }
  function pinta(z, r, vh) {
    if (!z.listo || r.bottom < 0 || r.top > vh * 1.5) return; const noche = raiz.dataset.theme === 'dark', el = z.el;
    if (z.talla !== talla) {   // las medidas solo cambian con la ventana
      z.talla = talla; z.w = z.host.clientWidth; z.h = z.host.clientHeight; z.clave = ''; const m = n => ({ x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight }); z.b = m(z.t); z.capas.forEach(c => { c.b = m(c.n); });
    }
    const clave = [noche, el._a, el._v, el._l, $('.salon', z.t)._c, ...z.capas.map(c => c.n._ve ? c.n._m.map(v => v.toFixed(4)) : 0)].join('|'); if (clave === z.clave) return; z.clave = clave;
    const K = Math.min(2, devicePixelRatio || 1, Math.max(1, Math.sqrt(7e6 / (z.w * z.h)))), W = Math.round(z.w * K), H = Math.round(z.h * K), x = z.x || (z.x = z.cv.getContext('2d')); if (z.cv.width !== W || z.cv.height !== H) { z.cv.width = W; z.cv.height = H; } else { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); }
    x.setTransform(K, 0, 0, K, 0, 0); pintarCapas(x, z, z.b, noche);
  }

  /* ── El movimiento */
  let pedido = 0, suave = scrollY, yAntes = scrollY, tAntes = 0;
  /* El teléfono avisa a saltos cuánto se ha bajado. En la entrada la cámara no copia cada salto: lo alcanza en una décima de segundo.
     Al llegar al borde de la escena ya no hay retraso */
  function seguir(el, r, vh) {
    const a = scrollY - suave; if (!a || r.top > 0 || r.bottom < vh || el.dataset.escena !== 'patio') return r;
    const d = a > 0 ? Math.min(a, r.bottom - vh) : Math.max(a, r.top); return { top: r.top + d, bottom: r.bottom + d, height: r.height, width: r.width };
  }
  function mover() {
    pedido = 0; lado = innerWidth; const y = scrollY, vh = pantalla(), nav = barra.offsetHeight, ahora = performance.now();
    if (tapa && y >= casas[casas.length - 1].y - 1 && ahora > quieto) { const Y = casas[casas.length - 1].y; suave -= Y; yAntes -= Y; scrollTo({ top: Math.max(0, y - Y), behavior: 'instant' }); if (lienzos) mover(); return; }
    if (!lienzos || !tactil || Math.abs(y - yAntes) > vh * 1.2) suave = y; else { suave += (y - suave) * (1 - Math.exp(-Math.min(50, Math.max(8, ahora - tAntes)) / 80)); if (Math.abs(y - suave) < .4) suave = y; else pedir(); }
    if (y !== yAntes) corre = ahora; yAntes = y; tAntes = ahora;
    const listas = escenas.map(([el, f]) => { const r = el.getBoundingClientRect(), cerca = r.bottom > -vh * .5 && r.top < vh * 1.6; return [el, cerca, cerca && f(el, vh, seguir(el, r, vh), nav), r]; });
    listas.forEach(([el, cerca, escribe, r]) => {
      el.classList.toggle('lejos', !cerca); if (cerca && !el._z) alistar(el); if (escribe) escribe(); if (!lienzos || !el._z) return;
      if (r.bottom > -vh * 2 && r.top < vh * 3) cargar(el._z); else if (r.bottom < -vh * 3 || r.top > vh * 4) soltar(el._z);
      if (cerca) pinta(el._z, r, vh);
    });
    let id = casas[0] && casas[0].id;
    casas.forEach((c, i) => {
      if (c.y - y <= nav + 8 && c.id !== 'cierre') id = c.id === 'vuelta' ? entrada.dataset.casa : c.id;
      const sig = casas[i + 1]; c.el.classList.toggle('ya-paso', !!sig && sig.y <= y);
    });
    if (id && ORDEN.some(o => o[0] === id)) llegar(id);
    const c = casas.find(x => x.id === 'cierre'), n = casas[casas.indexOf(c) + 1], ci = !!c && c.y - y <= nav + 8 && !(n && n.y - y <= nav + 8), co = !ci && id === 'inicio' && con() && $$('.cuartos', anillo || document).find(x => { const q = x.getBoundingClientRect(); return q.top <= nav && q.bottom > nav + 8; });
    const tono = ci ? c.el : co ? 'cuartos' : actual === 'lawyerist' ? 'law' : '';   // la barra se oscurece cuando lo que tiene debajo es oscuro
    if (ci !== enCierre) { enCierre = ci; rotular(); trazo.classList.toggle('sin', ci); }
    if (tono !== tonoDe) { tonoDe = tono; barra.classList.toggle('es-noche', !!tono); pintar(); }
    raton.ax += (raton.x - raton.ax) * .09; raton.ay += (raton.y - raton.ay) * .09; if (Math.abs(raton.x - raton.ax) + Math.abs(raton.y - raton.ay) > .004) pedir();
  }
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(mover); };
  addEventListener('scroll', pedir, { passive: true });
  // al imprimir sale la casa que se está leyendo, no el recorrido entero
  const enHoja = si => { const a = $('.enlaces [aria-current]'); $$('.anillo>.casa').forEach(c => c.classList.toggle('en-hoja', si && !!a && c.dataset.casa === a.dataset.ir)); raiz.classList.toggle('con-hoja', si && !!$('.en-hoja')); };
  addEventListener('beforeprint', () => enHoja(true)); addEventListener('afterprint', () => enHoja(false));
  let ancho = innerWidth; addEventListener('resize', () => { if (!tallar() && innerWidth === ancho) return; if (innerWidth !== ancho) { ancho = innerWidth; poner(false); } alto(); medir(); subrayar(); });
  const alto = () => {
    const si = !menos.matches && !cayo && (tactil ? baja : innerHeight) >= 600 && !!window.CSS && CSS.supports('height', '100svh');
    if (!si && con()) $$('.cuarto,.texto,.marca,.soy,.mesa,.fotograma,.pie-toma,.pl,.salon').forEach(n => { n.style.opacity = n.style.transform = n.style.visibility = n.style.clipPath = ''; if (!n.matches('.pl,.salon')) n._v = undefined; });   // quieta desde aquí: sin rastro del último cuadro
    raiz.classList.toggle('con-escena', si); lienzos = pinto && si; raiz.classList.toggle('con-lienzo', lienzos); if (!lienzos) pintores.forEach(soltar); raiz.style.setProperty('--mas', (si && tactil ? alta - baja : 0) + 'px');
  };
  menos.addEventListener('change', () => { alto(); medir(); }); alto();

  /* ── Ir a una casa o a una parte de ella */
  const ALIAS = { isonomy: 'casa', casos: 'cuarto-abogados', areas: 'cuarto-abogados', aplicacion: 'cuarto-aplicacion' };
  // Dónde hay que estar para ver una pieza que comparte lugar con otras
  function puesto(el) { const s = el.closest('.cuartos,.cinta'), n = s && con() && el.closest('.cuarto,.toma'); if (!n) return null; const ps = $$('.cuarto,.toma', s); return s.getBoundingClientRect().top + scrollY + parada(ps.indexOf(n), ps.length) * (s.offsetHeight - pantalla()); }
  function ir(id, ancla, foco) {
    const c = casas.find(x => x.id === id); if (!c) return false;
    const el = ancla && c.el.querySelector('#' + CSS.escape(ALIAS[ancla] || ancla)), q = el ? puesto(el) : null, y = q != null ? c.y + (q - (c.el.getBoundingClientRect().top + scrollY)) : el ? c.y + el.getBoundingClientRect().top - c.el.getBoundingClientRect().top - barra.offsetHeight - (el.matches('.serv') && $('.guia', c.el).offsetWidth > innerWidth * .9 ? $('.guia', c.el).offsetHeight : 0) - (el.matches('.casa,.serv,section') ? 0 : 24) : c.y;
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
    const c = de(e.target); if (!c || e.target.closest('dialog')) return; const co = e.target.closest('.cuarto,.toma'), y = co && puesto(co); if (y != null) { if (!co.classList.contains('va')) scrollTo({ top: y, behavior: 'instant' }); return; }
    const oculto = e.target.closest('.pasado .titulo'); if (oculto) { scrollTo({ top: c.y, behavior: 'instant' }); return; } if (performance.now() < quieto) return;
    const s = c.el.nextElementSibling, t = s ? s.getBoundingClientRect().top : innerHeight, r = e.target.getBoundingClientRect(); if (r.height >= innerHeight || (r.top >= barra.offsetHeight && r.bottom <= Math.min(t, innerHeight))) return;
    scrollTo({ top: Math.max(0, Math.min(c.y + r.top - c.el.getBoundingClientRect().top - innerHeight / 2, c.y + c.h - innerHeight)), behavior: 'instant' });   // se adelanta al navegador, que lo centraría aunque quede debajo
  });

  async function adelantar() {   // con la portada lista y la página en reposo, los cuartos se bajan de uno en uno, para que ya estén al llegar
    if (navigator.connection && navigator.connection.saveData) return;
    for (const i of [...$$('.edificio .foto img,.cuartos .foto img', entrada), ...$$('.toma img')]) {   // las seis de The Lawyerist pesan poco y, pedidas de golpe al llegar, trababan la bajada
      if (cargada(i) || !i.offsetWidth) continue; await quieta();
      await new Promise(si => { ['load', 'error'].forEach(t => i.addEventListener(t, si, { once: true })); i.loading = 'eager'; if (cargada(i)) si(); });
    }
  }

  /* ── Lo que cada casa necesita al entrar */
  /* Cada plano aparece entero, con su sombra, cuando sus imágenes ya están; con conexión lenta la sombra llegaría sola. La fachada aparece completa */
  // «Cargada» no basta: guardada en el navegador llega completa pero sin descomprimir, y la sombra, más liviana, se pinta primero
  const cargada = i => i.complete && i.naturalWidth > 0, abrir = i => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => { i.decoding = 'sync'; });
  const llega = i => cargada(i) ? abrir(i) : new Promise(si => { i.addEventListener('load', () => abrir(i).then(si), { once: true }); i.addEventListener('error', si, { once: true }); });
  function sala(s) {   // la sala llega entera: hasta tener los planos del modo elegido se ve la lámina liviana
    const v = $$('.es-v:not(.previa)', s), n = deNoche(s), is = v.flatMap(e => toca(e, 'img')), previas = $$('.previa', s); if (!previas.length || !is.length || s._n === n) return;
    s._n = n; previas.forEach(e => { e.style.display = ''; }); v.forEach(e => { e.style.opacity = '0'; });
    Promise.all(is.map(llega)).then(() => { if (s._n !== n) return; v.forEach(e => { e.style.opacity = ''; }); setTimeout(() => { if (s._n === n) previas.forEach(e => { e.style.display = 'none'; }); }, 700); });
  }
  function esperar(casa) {
    const cuando = (e, is) => { if (!e || !is.length) return; e.style.opacity = '0'; Promise.all(is.map(llega)).then(() => { e.style.opacity = ''; }); };
    $$('.salon', casa).forEach(sala);
    $$('.tabla', casa).forEach(t => cuando(t, $$('img', t).filter(i => !i.closest('.salon'))));
  }
  /* El mensaje de WhatsApp se escribe con lo que la persona elige. No se guarda nada: solo cambia el enlace */
  const FRASES = {
    caso: v => ['Hola, vengo de isonomy.ec y quisiera una consulta. Es sobre ', [v.asunto], '. ', [v.aviso === 'si' ? (v.dia ? 'Me llegó una notificación el ' + v.dia + '.' : 'Ya me llegó una notificación.') + ' Le puedo enviar el documento.' : 'Todavía no me ha llegado ninguna notificación.'], ' Esto es lo que pasó:'],
    video: v => ['Hola, vengo de isonomy.ec. Soy abogado y quiero grabar ', [v.format || 'un video, pero todavía no sé de qué tipo'], '. Quisiera saber cómo trabajan y cuánto cuesta.'],
  };
  function escribir(f) {
    const p = $('.carta-t', f), a = $('.carta .boton', f), dia = $('[name=dia]', f), hace = FRASES[f.dataset.arma]; let antes = $$('mark', p).map(m => m.textContent); if (!hace) return;
    if (dia) dia.max = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    const pon = () => {
      const v = {}; $$('input:checked', f).forEach(i => { v[i.name] = i.value; });
      if (dia) { dia.parentElement.hidden = v.aviso !== 'si'; const d = dia.value && dia.validity.valid && new Date(dia.value + 'T12:00'); v.dia = d && !isNaN(d) ? d.toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; }
      let k = 0; const ps = hace(v).map(x => { if (!Array.isArray(x)) return x; const m = document.createElement('mark'); m.textContent = x[0]; if (antes[k] !== x[0]) m.className = 'nuevo'; antes[k++] = x[0]; return m; });
      p.replaceChildren(...ps); a.href = a.href.split('?')[0] + '?text=' + encodeURIComponent(p.textContent + (f.dataset.arma === 'caso' ? ' ' : ''));
    };
    f.addEventListener('change', pon); if (dia) dia.addEventListener('input', pon); pon();
  }
  function vida(casa) {
    esperar(casa);
    $$('[data-escena]', casa).forEach(el => { const f = ESCENAS[el.dataset.escena]; if (!f) return; escenas.push([el, f]); if (pinto) preparar(el); });
    $$('.ver-pieza', casa).forEach(b => b.addEventListener('click', () => {
      const v = document.createElement('video'); v.controls = true; v.playsInline = true; v.src = b.dataset.video; v.setAttribute('aria-label', 'Garantía de la motivación'); b.parentElement.replaceChildren(v); v.play().then(() => v.focus()).catch(() => {});
    }));
    $$('.armador', casa).forEach(escribir);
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
      const c = document.implementation.createHTMLDocument('').importNode(entrada, true); $$('[id]', c).forEach(x => { if (!x.closest('.trz')) x.removeAttribute('id'); }); $$('video,script,.previa', c).forEach(x => x.remove()); $$('.titulo,.salon,.tabla,.velo,.lienzo', c).forEach(x => x.removeAttribute('style'));
      $$('input', c).forEach(x => x.removeAttribute('name'));   // con el mismo nombre, la copia desmarcaba lo que la persona eligió en la página
      tapa.append(...c.childNodes); anillo.append(tapa); raiz.classList.add('con-anillo'); tapaEscena();
    }
    anillo.classList.remove('armando'); $$('.casa-cierre+.casa [data-escena=patio]', anillo).forEach(el => { el._antes = true; }); medir(); tarde(anillo); quieta().then(afinarPlanos).then(adelantar);
    const g = listas.find(h => h.guion); if (g) traer('script', { src: g.guion }).then(medir).catch(() => {});
    if ('ResizeObserver' in window) { const o = new ResizeObserver(() => { clearTimeout(o.t); o.t = setTimeout(medir, 60); }); casas.forEach(c => o.observe(c.el)); }
  }
  function tapaEscena() {
    $$('[data-escena=patio]', tapa).forEach(el => {
      $$('.pl', el).forEach(n => { n.style.transform = ''; n.style.visibility = ''; n.style.opacity = ''; }); $('.salon', el).style.cssText = ''; VP(el, { t: 0, a: 0, l: 0 }); el._antes = true; if (pinto) preparar(el); el.classList.toggle('lejos', false);
      escenas.push([el, (e, vh, r) => () => amanecer(e, r, vh)]);
    });
  }

  tema(valido(elegido) ? elegido : sistema.matches ? 'dark' : 'light');
  if (entrada) {
    if ('scrollRestoration' in history && !/reload/.test((performance.getEntriesByType('navigation')[0] || {}).type || '')) history.scrollRestoration = 'auto';
    vida(entrada); if ($('.casa-cierre')) vida($('.casa-cierre')); raiz.classList.add('listo'); medir(); subrayar();
    if (location.hash.length > 1) requestAnimationFrame(() => ir(entrada.dataset.casa, decodeURIComponent(location.hash.slice(1))));
    // Primero se pinta la casa por la que se entró; las demás llegan apenas termina de cargar o con el primer gesto
    let ya = false; const empezar = () => { if (ya) return; ya = true; $$('.salon', entrada).forEach(tarde); if (!cayo) armar(); };
    // las láminas que ya se están viendo terminan primero (a lo sumo seis segundos): las otras casas no les quitan la conexión
    const propias = () => Promise.race([new Promise(si => setTimeout(si, 6000)), Promise.all($$('.foto img', entrada).filter(i => i.offsetWidth && !cargada(i) && i.getBoundingClientRect().top < innerHeight).map(i => new Promise(si => { ['load', 'error'].forEach(t => i.addEventListener(t, si, { once: true })); })))]);
    const luego = () => setTimeout(() => propias().then(empezar), 60);
    if (document.readyState === 'complete') luego(); else addEventListener('load', luego, { once: true });
    ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(t => addEventListener(t, empezar, { once: true, passive: true }));
  } else { raiz.classList.add('sin-anillo', 'listo'); }
  if (document.fonts) document.fonts.ready.then(() => { medir(); subrayar(); }); addEventListener('load', () => { medir(); subrayar(); });
})();
