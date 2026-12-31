/* Isonomy. Cada página empieza, se lee y termina: el Inicio, en el contacto; las demás, en su última sección. La cámara solo se mueve en la entrada del Inicio.
   Sin este guion todo se lee igual. */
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
    if (cambiando) return; const o = m === 'dark' ? '.noc' : '.dia', ve = $$(`.casa .foto${o} img`).filter(i => { const r = i.closest('.pieza,.lamina,.monitor,.turno,.foso,.figura,.escenario'), q = r && r.getBoundingClientRect(), c = i.closest('.turno'); return q && q.bottom > 0 && q.top < innerHeight && (!c || c.classList.contains('va')); });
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
  const entrada = $('.casa[data-ruta]', anillo || document), pie = $('.casa-cierre');
  let casas = [], quieto = 0, enCierre = false, tonoDe = null;
  function medir() {
    if (!anillo) return;
    talla++; let y = 0; casas = $$(':scope>.casa', anillo).filter(c => c.offsetParent !== null || c.offsetHeight).map(el => { const h = el.getBoundingClientRect().height, d = { el, id: el.dataset.casa, y, h }; el.style.setProperty('--alto', h + 'px'); y += h; return d; });
    mover();
  }
  function pintar() {   // la barra toma el color de lo que tiene debajo
    const el = tonoDe || entrada; if (!el) return; const f = getComputedStyle(el).getPropertyValue('--fondo').trim(); if (f) barra.style.setProperty('--fb', f);
  }
  function subrayar() {
    const a = $('.enlaces [aria-current]'); if (!a || !a.offsetWidth) return;
    trazo.style.width = a.offsetWidth + 8 + 'px'; trazo.style.transform = `translateX(${a.offsetLeft - 4}px)`;
  }
  function rotular() { if (!donde || !entrada) return; donde.textContent = enCierre ? 'Contacto' : entrada.dataset.casa === 'inicio' ? '' : entrada.dataset.nombre || ''; }

  /* ── Escenas. La cámara se mueve una sola vez, en la entrada: avanza de frente entre los pilares hasta la sala.
     De ahí en adelante todo queda quieto y un lugar se funde con el siguiente: con más movimiento, a algunas personas las mareaba */
  const lento = t => t * t * (3 - 2 * t);
  const ver = (n, v) => { if (n && n._v !== v) { n._v = v; n.style.opacity = v.toFixed(3); } };
  // En el teléfono la barra del navegador se esconde y vuelve: las escenas cuentan siempre con la pantalla más alta, y lo que se lee queda por encima de la barra
  const tactil = matchMedia('(pointer:coarse)').matches, pinto = tactil || /Apple/.test(navigator.vendor); let lienzos = false; raiz.classList.toggle('tactil', tactil);
  const vara = document.createElement('i'); vara.setAttribute('aria-hidden', 'true'); vara.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;top:0;height:0'; let alta = innerHeight, baja = innerHeight;
  const tallar = () => { if (!tactil) return true; const a = alta, m = u => { vara.style.height = u; return vara.offsetHeight || innerHeight; }; if (!vara.isConnected) document.body.append(vara); alta = m('100lvh'); baja = m('100svh'); vara.style.height = '0'; return a !== alta; };
  tallar(); const pantalla = () => tactil ? alta : innerHeight;
  // Seguro: si el teléfono cerró la página mientras se miraba, la siguiente vez se abre quieta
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
  const corta = (s, y, i, d) => { if (lienzos) { s._c = [y, i, d]; return; } s.style.clipPath = `polygon(-60% ${y},${i} ${y},${i} -60%,${d} -60%,${d} ${y},160% ${y},160% 160%,-60% 160%)`; };
  const FIN = .87;   // hasta dónde avanza la cámara en el patio

  /* Varias piezas en el mismo lugar, una a la vez. u: en cuál va (0, 1, 2…). Al pasar de una a otra el cambio corre solo, en medio segundo (recorrido.css):
     quien se detiene a media bajada nunca se queda con dos láminas mezcladas ni con la pantalla a oscuras */
  /* Con internet lento la primera lámina baja sola: las demás esperan a que esté, o a que hagan falta. Y ninguna toma su turno sin haber llegado */
  const pronto = () => raiz.classList.add('pronto'), suya = p => $$('img', p).find(i => i.offsetWidth);
  function turnar(el, u, piezas) {
    const va = el._va !== undefined && Math.abs(u - el._va) < .53 ? el._va : Math.round(u); if (el._va === va) return false;
    if (el._va !== undefined) {
      pronto(); const i = suya(piezas[va]);
      if (i && !i.complete) { if (!i._oye) { i._oye = 1; ['load', 'error'].forEach(t => i.addEventListener(t, () => { i._oye = 0; pedir(); }, { once: true })); } return false; }
    }
    el._va = va; piezas.forEach((p, i) => { p.classList.toggle('va', i === va); p.classList.toggle('junto', Math.abs(i - va) === 1); }); return true;   // junto: la vecina, pintada debajo para que su turno no se trabe
  }
  const con = () => raiz.classList.contains('con-escena');
  const ESCENAS = {
    patio(el, vh, r) {   // de la columnata a la sala, siempre de frente; el último trecho queda quieto y la página sigue
      if (!con()) return;
      const p = entre(-r.top / (r.height - vh)), q = entre(p / .93), c = FIN * (1 - Math.pow(1 - q, 1.6)), s = el._salon || (el._salon = $('.salon', el)), ab = Math.pow(tramo(c, .54, .8), 1.7);
      const m = .452 * mide(s)._w - raton.ax * 9 / (1 - c), g = ab * Math.max(lado * .75, s._w * .36);
      return () => {
        camara(el, c, g); el.classList.toggle('pasado', p > .12); el.classList.toggle('abierta', ab > 0);
        el._a = tramo(ab, .004, .03); el._l = lento(tramo(p, .6, .88)); VP(el, { a: el._a, l: el._l, t: tramo(p, .02, .2) });   // l: de noche, la penumbra de afuera se quita al entrar
        corta(s, Math.max(-60, 73.6 - 20.4 / (1 - c)).toFixed(2) + '%', (m - g).toFixed(1) + 'px', (m + g).toFixed(1) + 'px');
      };
    },
    noche(el) {   // el contacto: el mismo patio, de noche y quieto
      if (!con()) return; const s = el._salon || (el._salon = $('.salon', el)); return () => { camara(el, 0); corta(s, '53.2%', '45.2%', '45.2%'); };
    },
    edificio(el, vh, r) {   // al llegar, los cuartos se encienden uno por uno
      return () => { el.classList.toggle('apagado', con() && r.top > vh * .62); };
    },
    luz(el, vh, r) {   // al llegar a una lámina se prende su lámpara. No se mueve nada: solo cambia la luz
      return () => { el.classList.toggle('apagado', con() && r.top > vh * .74); };
    },
    guia(el, vh) {   // la lámina del área que se está leyendo; en el teléfono no hay guía: cada servicio trae la suya
      if (!el.offsetWidth) return;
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
    proyector(el, vh, r) {   // The Lawyerist: la lámpara prende despacio al llegar
      return () => { el.classList.toggle('prendio', r.bottom > vh * .2); };
    },
  };
  let escenas = [], lado = innerWidth;
  // Las láminas de una escena se descomprimen antes de llegar, para que ningún fundido se trabe
  const alistar = el => { if (el._lista) return; el._lista = true; $$('.foto img', el).forEach(i => { if (i.offsetParent === null) return; i.loading = 'eager'; const d = () => i.decode && i.decode().catch(() => {}); if (i.complete) d(); else i.addEventListener('load', d, { once: true }); }); };

  /* ── El lienzo. Safari guarda cada lámina en movimiento al triple de su tamaño y en el teléfono cierra la página por falta de memoria.
     Ahí cada escena se dibuja en un solo lienzo: las láminas se bajan al acercarse, con su sombra ya fundida, y se sueltan al alejarse */
  const hojas = new Map(), pintores = []; let corre = -1e4, turnos = Promise.resolve();
  const turno = () => performance.now() - corre > 500 ? null : (turnos = turnos.then(() => new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(t); r(); }); })));
  // Fuera de Safari la lámina se descomprime en otro hilo y llega lista: con new Image() el lienzo la volvía a descomprimir en el principal y el teléfono se trababa al abrir
  const aparte = !/Apple/.test(navigator.vendor) && 'createImageBitmap' in self && 'fetch' in self;
  const deImagen = u => { const i = new Image(); i.src = u; return i.decode().then(() => i); };
  const bajar = u => aparte ? fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => createImageBitmap(b)).catch(() => deImagen(u)) : deImagen(u);
  function hoja(u, s, q) {   // q: las partes con dibujo. Se guardan solo esas: el resto del plano es aire
    let h = hojas.get(u); if (h) return h; h = { c: null }; hojas.set(u, h);
    h.p = Promise.all([bajar(u), s ? bajar(s).catch(() => null) : null]).then(async ([i, o]) => {
      const t = turno(); if (t) await t;
      if (hojas.get(u) !== h) return; const w = i.naturalWidth || i.width, a = i.naturalHeight || i.height;
      h.c = (q || [[0, 0, 1, 1]]).map(([x0, y0, x1, y1]) => {
        const c = document.createElement('canvas'), l = Math.floor(x0 * w), t = Math.floor(y0 * a), r = Math.ceil(x1 * w), b = Math.ceil(y1 * a), x = (c.width = r - l, c.height = b - t, c.getContext('2d'));
        if (o) x.drawImage(o, -l, -t, w, a); x.drawImage(i, -l, -t, w, a); return { c, q: [l / w, t / a, r / w, b / a] };
      });
      [i, o].forEach(m => m && m.close && m.close());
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
    [[.01, '#0E0C0B99'], [.13, '#0E0C0B68'], [.3, '#0E0C0B3A'], [.5, '#0E0C0B1B'], [.74, '#0E0C0B08'], [1, '#0E0C0B00']].forEach(k => g.addColorStop(...k)); [[.325, '#000'], [.4, '#0000'], [.61, '#0000'], [.636, '#000']].forEach(k => v.addColorStop(...k));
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
    let dentro = false; const a = noche || z.el.matches('.es-noche') ? 1 : 0, pc = (v, l) => /%$/.test(v) ? parseFloat(v) / 100 * l : parseFloat(v);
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
          x.fillStyle = '#1A1816'; x.fillRect(0, y0, .01 * an, .2236 * h); x.fillRect(0, Y + .8577 * h, .01 * an, .2423 * h); x.restore();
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
    const clave = [noche, el._a, el._l, $('.salon', z.t)._c, ...z.capas.map(c => c.n._ve ? c.n._m.map(v => v.toFixed(4)) : 0)].join('|'); if (clave === z.clave) return; z.clave = clave;
    const K = Math.min(2, devicePixelRatio || 1, Math.max(1, Math.sqrt(7e6 / (z.w * z.h)))), W = Math.round(z.w * K), H = Math.round(z.h * K), x = z.x || (z.x = z.cv.getContext('2d')); if (z.cv.width !== W || z.cv.height !== H) { z.cv.width = W; z.cv.height = H; } else { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); }
    x.setTransform(K, 0, 0, K, 0, 0); pintarCapas(x, z, z.b, noche);
  }

  /* ── El movimiento */
  const bandas = $$('.banda');
  let pedido = 0, suave = scrollY, yAntes = scrollY, tAntes = 0;
  /* El teléfono avisa a saltos cuánto se ha bajado. En la entrada la cámara no copia cada salto: lo alcanza en una décima de segundo.
     Al llegar al borde de la escena ya no hay retraso */
  function seguir(el, r, vh) {
    const a = scrollY - suave; if (!a || r.top > 0 || r.bottom < vh || el.dataset.escena !== 'patio') return r;
    const d = a > 0 ? Math.min(a, r.bottom - vh) : Math.max(a, r.top); return { top: r.top + d, bottom: r.bottom + d, height: r.height, width: r.width };
  }
  function mover() {
    pedido = 0; lado = innerWidth; const y = scrollY, vh = pantalla(), nav = barra.offsetHeight, ahora = performance.now();
    if (!lienzos || !tactil || Math.abs(y - yAntes) > vh * 1.2) suave = y; else { suave += (y - suave) * (1 - Math.exp(-Math.min(50, Math.max(8, ahora - tAntes)) / 80)); if (Math.abs(y - suave) < .4) suave = y; else pedir(); }
    if (y !== yAntes) corre = ahora; yAntes = y; tAntes = ahora;
    const listas = escenas.map(([el, f]) => { const r = el.getBoundingClientRect(), cerca = r.bottom > -vh * .5 && r.top < vh * 1.6; return [el, cerca, cerca && f(el, vh, seguir(el, r, vh), nav), r]; });
    listas.forEach(([el, cerca, escribe, r]) => {
      el.classList.toggle('lejos', !cerca); if (cerca && !el._z) alistar(el); if (escribe) escribe(); if (!lienzos || !el._z) return;
      if (r.bottom > -vh * 2 && r.top < vh * 3) cargar(el._z); else if (r.bottom < -vh * 3 || r.top > vh * 4) soltar(el._z);
      if (cerca) pinta(el._z, r, vh);
    });
    casas.forEach((c, i) => { const sig = casas[i + 1]; c.el.classList.toggle('ya-paso', !!sig && sig.y <= y); });
    const bajo = e => { const q = e.getBoundingClientRect(); return q.top <= nav + 8 && q.bottom > nav + 8; }, ci = !!pie && bajo(pie), t = ci ? pie : bandas.find(bajo) || null;
    if (ci !== enCierre) { enCierre = ci; rotular(); }
    if (t !== tonoDe) { tonoDe = t; barra.classList.toggle('es-noche', !!t && t.matches('.es-oscura,.casa-cierre') || !!entrada && entrada.dataset.casa === 'lawyerist'); pintar(); }
    raton.ax += (raton.x - raton.ax) * .09; raton.ay += (raton.y - raton.ay) * .09; if (Math.abs(raton.x - raton.ax) + Math.abs(raton.y - raton.ay) > .004) pedir();
  }
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(mover); };
  addEventListener('scroll', pedir, { passive: true });
  let ancho = innerWidth; addEventListener('resize', () => { if (!tallar() && innerWidth === ancho) return; if (innerWidth !== ancho) { ancho = innerWidth; poner(false); } alto(); medir(); subrayar(); });
  const alto = () => {
    const si = !menos.matches && !cayo && (tactil ? baja : innerHeight) >= 600 && !!window.CSS && CSS.supports('height', '100svh');
    if (!si && con()) $$('.pl,.salon').forEach(n => { n.style.opacity = n.style.transform = n.style.visibility = n.style.clipPath = ''; });   // quieta desde aquí: sin rastro del último cuadro
    raiz.classList.toggle('con-escena', si); lienzos = pinto && si; raiz.classList.toggle('con-lienzo', lienzos); if (!lienzos) pintores.forEach(soltar); raiz.style.setProperty('--mas', (si && tactil ? alta - baja : 0) + 'px');
  };
  menos.addEventListener('change', () => { alto(); medir(); }); alto();

  /* ── Ir a una parte de la página */
  const ALIAS = { isonomy: 'que-es', casa: 'que-es', casos: 'abogado', areas: 'abogado', colega: 'aplicacion', 'cuarto-abogados': 'abogado', 'cuarto-aplicacion': 'aplicacion', 'cuarto-movimientos': 'aplicacion', 'cuarto-pantalla': 'aplicacion', 'cuarto-academy': 'academy', 'cuarto-marketing': 'marketing', 'cuarto-lawyerist': 'lawyerist' };
  function ir(ancla, foco) {
    const k = ALIAS[ancla] || ancla, el = k ? anillo && ($('#' + CSS.escape(k), anillo) || (k === 'contacto' ? $('.mensaje', anillo) : null)) : entrada, c = el && casas.find(x => x.el.contains(el)); if (!c) return false;
    const g = el.matches('.serv') && $('.guia', c.el), y = el === c.el ? c.y : c.y + el.getBoundingClientRect().top - c.el.getBoundingClientRect().top - (el.matches('.teatro') ? 0 : barra.offsetHeight) - (g && g.offsetWidth > innerWidth * .9 ? g.offsetHeight : 0) - (el.matches('.serv,section') ? 0 : 24);
    const lejos = Math.abs(y - scrollY) > innerHeight * 1.2, salta = () => scrollTo({ top: Math.max(0, y), behavior: 'instant' }); quieto = performance.now() + 900;   // lejos no se corre la página: se funde con el destino
    if (menos.matches) salta(); else if (!lejos) scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); else if (document.startViewTransition) document.startViewTransition(() => { salta(); mover(); }).ready.catch(() => {}); else salta();
    if (foco) { if (!el.hasAttribute('tabindex')) el.tabIndex = -1; el.focus({ preventScroll: true }); }
    return true;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    const u = new URL(a.href); if (u.origin !== location.origin) return;
    if (abierto()) poner(false);
    if (u.pathname !== location.pathname || !casas.length || !ir(u.hash.slice(1), true)) return;
    e.preventDefault(); if (u.hash !== location.hash) history.pushState(null, '', u.pathname + u.hash);
  });
  addEventListener('popstate', () => { if (casas.length) ir(decodeURIComponent(location.hash.slice(1))); });
  document.addEventListener('focusin', e => {   // lo que recibe el foco no queda debajo del pliego del contacto
    const c = casas.find(x => x.el.contains(e.target)); if (!c || e.target.closest('dialog')) return;
    if (e.target.closest('.pasado .titulo')) { scrollTo({ top: c.y, behavior: 'instant' }); return; } if (performance.now() < quieto) return;
    const s = c.el.nextElementSibling, t = s ? s.getBoundingClientRect().top : innerHeight, r = e.target.getBoundingClientRect(); if (r.height >= innerHeight || (r.top >= barra.offsetHeight && r.bottom <= Math.min(t, innerHeight))) return;
    scrollTo({ top: Math.max(0, Math.min(c.y + r.top - c.el.getBoundingClientRect().top - innerHeight / 2, c.y + c.h - innerHeight)), behavior: 'instant' });   // se adelanta al navegador, que lo centraría aunque quede debajo
  });

  /* ── Lo que cada página necesita al entrar */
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
    // nada viene marcado: cada frase entra solo cuando la persona la elige
    caso: v => ['Hola, vengo de isonomy.ec y quisiera una consulta.', ...(v.asunto && v.asunto !== 'otro tema' ? [' Es sobre ', [v.asunto], '.'] : []), ...(v.aviso ? [' ', [v.aviso === 'si' ? (v.dia ? 'Me llegó una notificación o una demanda el ' + v.dia + '.' : 'Ya me llegó una notificación o una demanda.') + ' Le puedo enviar el documento.' : 'Todavía no me ha llegado ninguna notificación ni demanda.']] : []), ' Esto es lo que pasó:'],
    video: v => ['Hola, vengo de isonomy.ec. Soy abogado y quiero grabar ', ...('format' in v ? [[v.format || 'un video, pero todavía no sé de qué tipo']] : ['un video']), '. Quisiera saber cómo trabajan y cuánto cuesta.'],
  };
  function escribir(f) {
    const p = $('.carta-t', f), a = $('.carta .boton', f), dia = $('[name=dia]', f), hace = FRASES[f.dataset.arma]; let antes = $$('mark', p).map(m => m.textContent); if (!hace) return;
    if (dia) dia.max = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
    const pon = () => {
      const v = {}; $$('input:checked', f).forEach(i => { v[i.name] = i.value; });
      if (dia) { dia.parentElement.hidden = v.aviso !== 'si'; const d = dia.value && dia.validity.valid && new Date(dia.value + 'T12:00'); v.dia = d && !isNaN(d) ? d.toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; }
      let k = 0; if (!Object.keys(v).some(n => n !== 'dia')) antes = []; const ps = hace(v).map(x => { if (!Array.isArray(x)) return x; const m = document.createElement('mark'); m.textContent = x[0]; if (antes[k] !== x[0]) m.className = 'nuevo'; antes[k++] = x[0]; return m; });
      p.replaceChildren(...ps); a.href = a.href.split('?')[0] + '?text=' + encodeURIComponent(p.textContent + (f.dataset.arma === 'caso' ? ' ' : ''));
    };
    f.addEventListener('change', pon); if (dia) dia.addEventListener('input', pon); pon();
  }
  /* El video de Isonomy corre dentro del monitor. Al llegar empieza sin sonido, que para eso lleva las frases escritas; con «Ver con sonido» arranca desde el principio.
     El teléfono de pie recibe la versión vertical. Con movimiento reducido o ahorro de datos espera a que lo toquen */
  function proyectar(m) {
    const v = $('video', m), vidrio = $('.vidrio', m), ver = $('.ver', m), pausa = $('.pausa', m), partes = $$('.salta', m.parentElement), dePie = matchMedia('(max-width:620px) and (orientation:portrait)').matches;
    const ahorra = navigator.connection && navigator.connection.saveData, src = dePie ? v.dataset.alto : v.getAttribute('src');
    let visible = false, detenido = false, espera = 0;
    v.removeAttribute('src'); v.controls = false; v.muted = true;
    const APP = partes[0] ? +partes[0].dataset.t + 4 : 0;   // sin sonido empieza donde ya se ve la aplicación, justo en un fotograma clave (el capítulo abre con 2,5 s de título); el principio, con sonido
    const carga = () => { if (v.getAttribute('src')) return; v.addEventListener('loadedmetadata', () => { if (!m.classList.contains('oye')) v.currentTime = APP; }, { once: true }); v.preload = 'auto'; v.src = src; };
    const solo = () => {   // arranca sin sonido cuando la persona se detiene frente a él
      clearTimeout(espera);
      if (m.classList.contains('oye')) return;
      if (!visible || document.hidden) { v.pause(); return; }
      if (detenido || v.ended || menos.matches || ahorra) return;
      espera = setTimeout(() => {
        if (performance.now() - corre < 240) { solo(); return; }
        carga(); v.play().then(() => m.classList.add('anda')).catch(() => {});
      }, 260);
    };
    const oir = t => {
      clearTimeout(espera); carga(); m.classList.add('prendido', 'oye'); v.muted = false; v.controls = true;
      const va = () => { v.currentTime = t; };
      if (v.readyState) va(); else v.addEventListener('loadedmetadata', va, { once: true });
      v.play().catch(() => {});
      const r = vidrio.getBoundingClientRect();
      if (r.top < barra.offsetHeight || r.bottom > innerHeight) { quieto = performance.now() + 1200; vidrio.scrollIntoView({ block: 'center', behavior: menos.matches ? 'instant' : 'smooth' }); }
      v.focus({ preventScroll: true });
    };
    v.addEventListener('playing', () => { m.classList.add('prendido'); m.classList.remove('quieto'); pausa.setAttribute('aria-label', 'Pausar el video'); });
    v.addEventListener('pause', () => { m.classList.add('quieto'); pausa.setAttribute('aria-label', 'Seguir viendo el video'); });
    v.addEventListener('timeupdate', () => {   // la parte que se está viendo queda marcada en la lista
      const t = v.currentTime; let k = -1; partes.forEach((b, i) => { if (t >= +b.dataset.t - .05) k = i; }); if (t > 94) k = -1;
      partes.forEach((b, i) => b.parentElement.classList.toggle('va', i === k));
    });
    ver.addEventListener('click', () => oir(0)); $('.suena', m).addEventListener('click', () => oir(0)); partes.forEach(b => b.addEventListener('click', () => oir(+b.dataset.t)));
    pausa.addEventListener('click', () => { detenido = !v.paused; if (detenido) v.pause(); else v.play().catch(() => {}); });
    document.addEventListener('visibilitychange', solo);
    if (!('IntersectionObserver' in window)) return;
    new IntersectionObserver(es => { visible = es[es.length - 1].intersectionRatio >= .55; solo(); }, { threshold: [0, .55] }).observe(vidrio);
    new IntersectionObserver(es => { if (!es[es.length - 1].isIntersecting && m.classList.contains('oye')) v.pause(); }).observe(m.parentElement);   // al irse a otra parte de la página, deja de sonar
    const cerca = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; cerca.disconnect(); v.poster = dePie ? v.dataset.fotoAlto : v.dataset.foto; m.classList.add('prendido'); }, { rootMargin: '90% 0px' });
    cerca.observe(m);
  }
  /* Las fotos que se mueven: un solo video sin sonido por tira, que corre sobre la foto, vuelve a ella y pasa a la siguiente. Cada una se ve una vez; con el puntero encima se repite.
     Con movimiento reducido o ahorro de datos quedan las fotos. El botón de pausa las detiene todas */
  let sinClips = false; const tiras = [];
  const sonando = () => $$('video').some(x => !x.paused && !x.muted);
  function rodar(caja, dondePausa) {
    const marcos = $$('[data-clip]', caja), ahorra = navigator.connection && navigator.connection.saveData;
    if (!marcos.length || menos.matches || ahorra || !('IntersectionObserver' in window)) return;
    const v = document.createElement('video'), ven = new Set(), vistos = new Set(), gira = 'gira' in marcos[0].dataset;
    v.className = 'corre'; v.muted = true; v.playsInline = true; v.loop = gira; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true');
    let en = null, encima = null, espera = 0, turno = 0;
    const apaga = () => { v.classList.remove('se-ve'); marcos.forEach(m => m.classList.remove('corriendo')); };
    const suelta = () => { turno++; apaga(); v.pause(); if (!en) return; en = null; v.removeAttribute('src'); v.load(); };
    const pon = m => {
      const n = ++turno, sigue = () => {
        if (n !== turno) return;
        if (en !== m || !v.getAttribute('src')) { en = m; m.append(v); v.src = m.dataset.clip; }
        vistos.add(m); v.play().catch(() => {});
      };
      if (en && en !== m) { apaga(); setTimeout(sigue, 260); } else sigue();   // primero se funde a la foto y después cambia de lugar
    };
    // que esté en pantalla y que nada la tape: el contacto sube por encima de la última sección
    const asoma = m => { if (!m || !ven.has(m)) return false; const r = m.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, Math.min(innerHeight - 2, r.top + r.height / 2)); return !!e && (m.closest('li,.lamina') || m).contains(e); };
    const decide = () => {
      clearTimeout(espera);
      espera = setTimeout(() => {
        if (sinClips || document.hidden || sonando()) { v.pause(); if (sinClips && !gira) apaga(); if (!ven.size) suelta(); return; }
        if (!marcos.some(asoma)) { vistos.clear(); suelta(); return; }
        if (performance.now() - corre < 240) { decide(); return; }
        if (encima) { if (en !== encima || v.paused) pon(encima); return; }
        if (asoma(en) && !v.ended && !v.error) { if (v.paused) v.play().catch(() => {}); return; }
        const k = marcos.indexOf(en), m = marcos.slice(k + 1).concat(marcos.slice(0, k + 1)).find(x => asoma(x) && !vistos.has(x));
        if (m) pon(m); else if (en && !asoma(en)) suelta();
      }, 200);
    };
    const acaba = () => !gira && v.duration - v.currentTime < .5;
    v.addEventListener('playing', () => { if (en && !acaba()) { v.classList.add('se-ve'); en.classList.add('corriendo'); } });
    v.addEventListener('timeupdate', () => { if (acaba()) apaga(); else if (!asoma(en)) decide(); });
    v.addEventListener('ended', decide);
    v.addEventListener('error', () => { if (v.getAttribute('src')) { apaga(); decide(); } });
    if (!gira) marcos.forEach(m => {
      const a = m.closest('a') || m;
      a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { encima = m; decide(); } });
      a.addEventListener('pointerleave', () => { if (encima === m) { encima = null; decide(); } });
    });
    const ojo = new IntersectionObserver(es => { es.forEach(e => { if (e.intersectionRatio >= .6) ven.add(e.target); else ven.delete(e.target); }); decide(); }, { threshold: [0, .6] });
    marcos.forEach(m => ojo.observe(m));
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pausa para-clips';
    b.innerHTML = '<svg viewBox="0 0 12 14" aria-hidden="true"><path class="p1" d="M2 1h3v12H2zM7 1h3v12H7z"/><path class="p2" d="M1 1v12l10-6z"/></svg>';
    const nombra = () => { b.classList.toggle('quieto', sinClips); b.setAttribute('aria-label', sinClips ? 'Volver a mover las imágenes' : 'Detener las imágenes en movimiento'); };
    b.addEventListener('click', () => { sinClips = !sinClips; tiras.forEach(t => t(true)); });
    nombra(); dondePausa(b);
    tiras.push(cambio => { if (cambio) { nombra(); if (!sinClips) vistos.clear(); } if (cambio || en || ven.size) decide(); });
  }
  document.addEventListener('visibilitychange', () => tiras.forEach(t => t())); addEventListener('scroll', () => tiras.forEach(t => t()), { passive: true });
  ['play', 'pause'].forEach(n => document.addEventListener(n, e => { if (!e.target.muted) tiras.forEach(t => t()); }, true));   // si suena otro video, las fotos se quedan quietas
  function vida(casa) {
    esperar(casa);
    $$('[data-escena]', casa).forEach(el => { const f = ESCENAS[el.dataset.escena]; if (!f) return; escenas.push([el, f]); if (pinto) preparar(el); });
    $$('.ver-pieza', casa).forEach(b => b.addEventListener('click', () => {
      const v = document.createElement('video'); v.controls = true; v.playsInline = true; v.src = b.dataset.video; v.setAttribute('aria-label', 'Garantía de la motivación'); b.parentElement.replaceChildren(v); v.play().then(() => v.focus()).catch(() => {});
    }));
    $$('.monitor', casa).forEach(proyectar);
    $$('.pelicula', casa).forEach(t => rodar(t, b => { const a = $('.enlace', t.parentElement), j = document.createElement('div'); j.className = 'con-pausa'; a.before(j); j.append(a, b); }));
    $$('.tira', casa).forEach(t => rodar(t, b => $('.mandos .busca', casa).after(b)));
    $$('.b-marketing .lamina', casa).forEach(t => rodar(t, b => t.append(b)));
    $$('.armador', casa).forEach(escribir);
  }
  const tarde = e => { $$('[data-srcset]', e).forEach(x => { x.srcset = x.dataset.srcset; x.removeAttribute('data-srcset'); }); $$('img[data-src]', e).forEach(x => { x.src = x.dataset.src; x.removeAttribute('data-src'); }); };

  tema(valido(elegido) ? elegido : sistema.matches ? 'dark' : 'light');
  if (entrada) {
    if ('scrollRestoration' in history && !/reload/.test((performance.getEntriesByType('navigation')[0] || {}).type || '')) history.scrollRestoration = 'auto';
    vida(entrada); if (pie) vida(pie); raiz.classList.add('listo');
    const turno1 = $('.turno.va', entrada), primera = turno1 && suya(turno1);
    if (!primera || primera.complete) pronto(); else { ['load', 'error'].forEach(t => primera.addEventListener(t, pronto, { once: true })); setTimeout(pronto, 9000); }
    medir(); subrayar(); rotular();
    if (location.hash.length > 1) requestAnimationFrame(() => ir(decodeURIComponent(location.hash.slice(1))));
    // Primero se pinta la portada; los planos de la sala llegan apenas termina de cargar o con el primer gesto
    let ya = false; const empezar = () => { if (ya) return; ya = true; tarde(anillo); medir(); quieta().then(afinarPlanos); };
    const luego = () => setTimeout(empezar, 60);
    if (document.readyState === 'complete') luego(); else addEventListener('load', luego, { once: true });
    ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(t => addEventListener(t, empezar, { once: true, passive: true }));
    if ('ResizeObserver' in window) { const o = new ResizeObserver(() => { clearTimeout(o.t); o.t = setTimeout(medir, 60); }); casas.forEach(c => o.observe(c.el)); }
  } else { raiz.classList.add('sin-anillo', 'listo'); }
  if (document.fonts) document.fonts.ready.then(() => { medir(); subrayar(); }); addEventListener('load', () => { medir(); subrayar(); });
})();
