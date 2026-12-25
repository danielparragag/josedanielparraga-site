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
  function tema(m) { raiz.dataset.theme = m; const t = 'Cambiar a modo ' + (m === 'dark' ? 'claro' : 'oscuro'); claro.setAttribute('aria-label', t); claro.title = t; pintar(); if (pinto) pedir(); }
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
    talla++; let y = 0; casas = $$(':scope>.casa', anillo).filter(c => c.offsetParent !== null || c.offsetHeight).map(el => { const h = el.getBoundingClientRect().height, d = { el, id: el.dataset.casa, y, h }; el.style.setProperty('--alto', h + 'px'); y += h; return d; });
    mover();
  }
  const de = el => casas.find(c => c.el === el || c.el.contains(el));

  function pintar() {
    const c = actual && casas.find(x => x.id === actual); if (!c) return;
    const f = tonoDe === 'corte' ? getComputedStyle(raiz).getPropertyValue('--negro').trim() : getComputedStyle(tonoDe && tonoDe !== 'law' ? tonoDe : c.el).getPropertyValue('--fondo').trim(); if (f) barra.style.setProperty('--fb', f);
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

  /* ── Escenas: cada una mira cuánto se ha bajado y lo pone en variables que usa la hoja de estilos */
  const V = (el, o) => { for (const k in o) { const v = o[k].toFixed(3); if (el['_' + k] !== v) { el['_' + k] = v; el.style.setProperty('--' + k, v); } } };
  // Cada valor va solo a las piezas que lo usan: puesto en toda la escena, el navegador la recalcula entera en cada cuadro
  const USA = { t: '.titulo', a: '.gal', v: '.velo,.titulo' };
  const VP = (el, o) => { const q = el._usa || (el._usa = {}); for (const k in o) (q[k] || (q[k] = $$(USA[k], el))).forEach(n => V(n, { [k]: o[k] })); };
  // Las medidas de una lámina solo cambian con la ventana
  let talla = 0, lado = innerWidth; const mide = el => { if (el._talla !== talla) { el._talla = talla; el._w = el.offsetWidth; el._h = el.offsetHeight; } return el; };
  /* Una escena primero mira y devuelve lo que hay que escribir. Así ninguna obliga a medir de nuevo lo que otra acaba de mover */
  /* El teatro: cada plano tiene su distancia; la cámara avanza y cada uno crece según lo cerca que queda */
  const raton = { x: 0, y: 0, ax: 0, ay: 0 }, fino = matchMedia('(hover:hover) and (pointer:fine)');
  addEventListener('pointermove', e => { if (!fino.matches || menos.matches) return; raton.x = e.clientX / innerWidth * 2 - 1; raton.y = e.clientY / innerHeight * 2 - 1; pedir(); }, { passive: true });
  // En la computadora cada plano es una pieza que mueve el navegador. En el teléfono y en Safari solo se anota dónde va: lo dibuja el lienzo
  const tactil = matchMedia('(pointer:coarse)').matches, pinto = tactil || /Apple/.test(navigator.vendor); let lienzos = false; raiz.classList.toggle('tactil', tactil);
  // En el teléfono la barra del navegador se esconde y vuelve: las escenas cuentan siempre con la pantalla más alta, y lo que se lee queda por encima de la barra
  const vara = document.createElement('i'); vara.setAttribute('aria-hidden', 'true'); vara.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;width:0;top:0;height:0'; let alta = innerHeight, baja1 = innerHeight;
  const tallar = () => { if (!tactil) return true; const a = alta, m = u => { vara.style.height = u; return vara.offsetHeight || innerHeight; }; if (!vara.isConnected) document.body.append(vara); alta = m('100lvh'); baja1 = m('100svh'); vara.style.height = '0'; return a !== alta; };
  tallar();
  // Seguro: si el teléfono cerró la página mientras se miraba, la siguiente vez se abre quieta y sin las demás casas
  let cayo = false; if (tactil) try {
    const m = sessionStorage, marca = si => { try { m.setItem('isonomy-abierta', si ? '1' : ''); } catch (e) {} };
    if (m.getItem('isonomy-abierta')) m.setItem('isonomy-quieta', '1'); cayo = !!m.getItem('isonomy-quieta');
    marca(!document.hidden); addEventListener('pagehide', () => marca(false)); addEventListener('pageshow', () => marca(!document.hidden)); document.addEventListener('visibilitychange', () => marca(!document.hidden));
  } catch (e) {}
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
  const planosV = el => el._pv || (el._pv = $$('.pv', el).map(n => ({ n, z: +n.dataset.z })));
  const poner3 = (q, x, y, e) => lleva(q.n, x, y, e);
  // Después de la noche del contacto, el patio llega oscuro y amanece mientras sube
  function amanecer(el, r, vh) { const v = el._v = el._antes ? tramo(r.top, vh * .06, vh * .8) : 0; el.classList.toggle('amanece', v > 0); VP(el, { v }); }
  const corta = (s, y, i, d) => { if (lienzos) { s._c = [y, i, d]; return; } s.style.clipPath = `polygon(-60% ${y},${i} ${y},${i} -60%,${d} -60%,${d} ${y},160% ${y},160% 160%,-60% 160%)`; };
  /* ── La casa en corte. Cada celda mide lo que mide la pantalla: el muro con su texto y, al lado (o encima, en el celular), el cuarto */
  const FIN = .87;   // hasta dónde avanza la cámara en el patio
  // Paradas: lugar, cuánto se queda y cuánto tarda en llegar a la siguiente (en pantallas)
  const RUTA = [['entrada', 0, .95], ['casa', .5, .75], ['abogados', .5, .6], ['aplicacion', .4, .6], ['pantalla', .4, .5], ['aplicacion', 0, .55], ['academy', .35, .85], ['abajo', .4, .6], ['marketing', .5, .6], ['lawyerist', .6, .8], ['fin', .45, 0]];
  const PASOS = RUTA.reduce((a, x) => a + x[1] + x[2], 0), PARADA = {}; { let y = 0; RUTA.forEach(([n, q, v]) => { if (!(n in PARADA)) PARADA[n] = y + q * .45; y += q + v; }); }
  function mezcla(A, B, t) {
    if (t <= 0) return A; if (t >= 1) return B;
    const v = (a, b) => a + (b - a) * t, r = Math.log(B.s / A.s), b = v(A.b, B.b), c = v(A.c, B.c);
    if (Math.abs(r) > .12) { const s = A.s * Math.exp(r * t), w = (1 / s - 1 / A.s) / (1 / B.s - 1 / A.s); return { x: A.x + (B.x - A.x) * w, y: A.y + (B.y - A.y) * w, s, c, b }; }
    return { x: v(A.x, B.x), y: v(A.y, B.y), s: A.s * Math.exp(r * t) * (1 - .1 * Math.sin(Math.PI * t)), c, b };
  }
  function camino(m, u) {
    let y = 0; for (let i = 0; i < RUTA.length; i++) { const [n, q, v] = RUTA[i]; if (u <= y + q || i === RUTA.length - 1) return m.en[n]; y += q; if (u < y + v) { const t = (u - y) / v, e = t * t * (3 - 2 * t); let o = mezcla(m.en[n], m.en[RUTA[i + 1][0]], e); if (n === 'entrada') o = { ...o, b: Math.pow(1 - tramo(t, 0, .8), 1.6) }; return o; } y += v; }
  }
  function obra(el, vh, nav) {
    const m = el._obra; if (m && m.talla === talla) return m;
    const W = lado, H = vh - nav, vert = W / H < .95, g = Math.round(.09 * Math.min(W, H)), P = $('.plano', el), BW = 3 * W + 4 * g, BH = 2 * H + 3 * g, s0 = Math.min((vert ? .92 : .86) * W / BW, (vert ? .57 : .6) * H / BH);
    el.classList.toggle('vertical', vert); for (const [k, v] of [['cw', W], ['ch', H], ['g', g], ['rot', entre(W * (vert ? .017 : .0115), vert ? 11 : 15, 26) / s0]]) P.style.setProperty('--' + k, v + 'px'); el.style.setProperty('--cielo', (H * .96 - BH * s0 - 10) + 'px');
    const o = { talla, W, H, g, s0, en: {}, plano: P, foso: $('.foso', el), suelo: $('.suelo', el), abre: $('.abre', el), cierra: $('.cierra', el), letreros: $$('.letrero', el), textos: $$('.texto', el), planta: [] };
    o.celdas = $$('.celda', el).map(n => {
      const i = +n.style.getPropertyValue('--i'), j = +n.style.getPropertyValue('--j'), h = $('.hueco', n), l = $('.lam', n), q = { n, id: n.id.slice(7), x: i * (W + g), y: j * (H + g), h: n.offsetHeight, hx: h.offsetLeft, hw: h.offsetWidth, hh: h.offsetHeight, lx: l.offsetLeft, ly: l.offsetTop, lw: l.offsetWidth, lh: l.offsetHeight, pl: $$('.pv', n).map(p => ({ n: p, z: +p.dataset.z })) };
      q.zmin = Math.min(...q.pl.map(p => p.z)); o.planta.push($(`.planta .p-${q.id}`, el)); o.en[q.id] = { x: q.x + W / 2, y: q.y + H / 2, s: 1, c: 0, b: 0 }; return q;
    });
    const de = id => o.celdas.find(q => q.id === id), ab = de('abogados'), ap = de('aplicacion'), ac = de('academy');
    o.en.abajo = { ...o.en.academy, y: ac.y + ac.h - H / 2 };
    const base = 2 * H + 2 * g; o.en.casa = o.en.fin = { x: (3 * W + 2 * g) / 2, y: base - .46 * H / s0, s: s0, c: 0, b: 0 };
    { const s = Math.max(W / ab.hw, vh / ab.hh) * 1.03; o.en.entrada = { x: ab.x + ab.hx + ab.hw / 2, y: ab.y + ab.hh / 2 + nav / 2 / s, s, c: 0, b: 1 }; }
    { const x = ap.hx + ap.lx + ap.lw / 2, y = ap.ly + ap.lh / 2, s = Math.max(W / 2 / Math.min(x - ap.hx, ap.hx + ap.hw - x), H / 2 / Math.min(y, ap.hh - y)) * 1.01, meta = W < vh ? W * 1.62 : Math.min(W * .86, H * .92 * 1.6); o.en.pantalla = { x: ap.x + x, y: ap.y + y, s, c: 2 * (1 - 1 / Math.max(1, meta / (ap.lw * .30522 * s))), b: 0 }; }
    const t = $('[data-escena=patio] .tabla', el.parentElement);   // dónde queda cada plano de la sala cuando el patio termina
    if (t) $$('.pl.es-v:not(.previa)', t).forEach((p, i) => { const z = +p.dataset.z, e = +p.dataset.d / (z - FIN), w = p.offsetWidth, h = p.offsetHeight, cy = t.offsetTop + p.offsetTop + h * .684; ab.pl[i].fin = { w: w * e, x: t.offsetLeft + p.offsetLeft + w / 2, y: cy - h * .184 * e, d: z - FIN }; });
    return (el._obra = o);
  }
  const QUEMA = [[243, 220, 166], [226, 139, 62], [120, 38, 10], [11, 10, 9]];   // la luz se quema y se apaga, como el final de un rollo
  const ESCENAS = {
    patio(el, vh, r) {   // el último trecho queda quieto: ahí toma el relevo la casa en corte, con la misma sala en el mismo lugar
      if (!raiz.classList.contains('con-escena')) return;
      const p = entre(-r.top / (r.height - vh)), q = entre(p / .93), c = FIN * (1 - Math.pow(1 - q, 1.6)), s = el._salon || (el._salon = $('.salon', el)), ab = Math.pow(tramo(c, .54, .8), 1.7);
      const m = .452 * mide(s)._w - raton.ax * 9 / (1 - c), g = ab * Math.max(lado * .75, s._w * .36);
      return () => {
        camara(el, c, g); amanecer(el, r, vh); el.classList.toggle('pasado', p > .12);
        el._a = tramo(ab, .004, .03); VP(el, { a: el._a, t: tramo(p, .02, .2) });
        corta(s, Math.max(-60, 73.6 - 20.4 / (1 - c)).toFixed(2) + '%', (m - g).toFixed(1) + 'px', (m + g).toFixed(1) + 'px');
      };
    },
    corte(el, vh, r, nav) {   // la casa entera: la cámara se aleja, entra a cada cuarto y vuelve a salir
      if (!raiz.classList.contains('con-escena')) return;
      const u = -r.top / (r.height - vh) * PASOS, m = obra(el, vh, nav), entro = (r.real ?? r.top) <= .5;
      if (!entro && !el._mov) return () => { el.classList.remove('entro'); el._cam = null; };
      let cam = camino(m, entre(u, 0, PASOS));
      if (el._mov) { const t = (performance.now() - el._mov.t0) / 1100; if (t >= 1) el._mov = null; else { cam = mezcla(el._mov.de, cam, t * t * (3 - 2 * t)); pedir(); } }
      const lejos = cam.s < .5, W = m.W, H = m.H, tx = W / 2 - cam.x * cam.s, ty = nav + H / 2 - cam.y * cam.s, cerca = tramo(cam.s, .5, .85);
      let k = 0, d0 = 1e9; m.celdas.forEach((q, i) => { const d = Math.hypot((q.x + W / 2 - cam.x) / W, Math.max(0, Math.abs(q.y + q.h / 2 - cam.y) - (q.h - H) / 2) / H); if (d < d0) { d0 = d; k = i; } });
      return () => {
        el._cam = cam; el._tx = tx; el._ty = ty; el._oscuro = !lejos; el.classList.add('entro'); el.classList.toggle('de-lejos', cam.s < .4); el.classList.toggle('cerca', cam.s > .8 && !cam.b && cam.c < .3); el.classList.toggle('fin', u > PASOS - 1);
        m.foso.style.opacity = entre(u / .1, 0, 1).toFixed(3);
        m.plano.style.transform = `translate(${tx.toFixed(2)}px,${ty.toFixed(2)}px) scale(${cam.s.toFixed(5)})`;
        m.suelo.style.transform = `translateY(${(ty + (2 * H + 1.55 * m.g) * cam.s).toFixed(1)}px)`;
        m.abre.style.opacity = u > PASOS / 2 ? 0 : (tramo(1 - cam.s, 1 - m.s0 * 1.35, 1 - m.s0 * 1.02) * (cam.b ? 0 : 1)).toFixed(3);
        m.cierra.style.opacity = tramo(u, PASOS - .62, PASOS - .3).toFixed(3);
        if (m._k !== k) { m._k = k; m.planta.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
        m.letreros.forEach(n => { n.style.opacity = (1 - tramo(cam.s, m.s0 * 1.15, m.s0 * 1.5)).toFixed(3); }); m.textos.forEach(n => { n.style.opacity = cerca.toFixed(3); });
        m.celdas.forEach(q => {
          const x = q.x * cam.s + tx, y = q.y * cam.s + ty, ve = x < W && x + W * cam.s > 0 && y < vh && y + q.h * cam.s > 0, viva = ve && cam.s > .46; q.n._ve = ve; if (q.n._viva !== viva) { q.n._viva = viva; q.n.classList.toggle('viva', viva); } if (!viva) return;
          const dx = entre((q.x + W / 2 - cam.x) / W, -1, 1), dy = entre((q.y + q.h / 2 - cam.y) / H, -1, 1), c = q.id === 'aplicacion' ? cam.c : 0;
          q.pl.forEach(p => {
            const d = p.z - c; asoma(p.n, d >= .1); if (d < .1) return;
            const lejano = 1 - q.zmin / p.z; let e = p.z / d, mx = entre(-dx * q.hw * .12 * lejano - raton.ax * 6 / p.z, q.lx + q.lw - q.hw > 0 ? -(q.lx + q.lw - q.hw) : 0, -q.lx), my = entre(-dy * q.hh * .07 * lejano - raton.ay * 4 / p.z, -(q.ly + q.lh - q.hh), -q.ly);
            if (cam.b && p.fin) {   // al llegar desde el patio, cada plano está exactamente donde el patio lo dejó
              const cx = (q.x + q.hx + q.lx + q.lw / 2) * cam.s + tx, cy = (q.y + q.ly + q.lh / 2) * cam.s + ty, w = Math.exp(Math.log(q.lw * cam.s) * (1 - cam.b) + Math.log(p.fin.w) * cam.b);
              e = w / (q.lw * cam.s); mx = mx * (1 - cam.b) + (p.fin.x - raton.ax * 9 / p.fin.d - cx) * cam.b / cam.s; my = my * (1 - cam.b) + (p.fin.y - raton.ay * 5 / p.fin.d - cy) * cam.b / cam.s;
            }
            lleva(p.n, mx, my, e);
          });
        });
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
    proyector(el, vh, r) {   // The Lawyerist: la cámara entra en el punto de la i hasta que su luz lo cubre todo
      if (!raiz.classList.contains('con-escena')) return;
      const f = el._f || (el._f = { m: $('.marca', el), a: $('.aura', el), d: $('.destello', el), s: $('.soy', el) }), W = lado, w = mide(f.m)._w, h = f.m._h, y0 = f._y === talla ? f.y : (f._y = talla, f.y = f.m.offsetTop);
      const p = entre(-r.top / (r.height - vh)), x1 = W / 2 + w * (1203.5 / 1425 - .5), y1 = y0 + h * (51.5 / 285 - .5), r0 = w * 19.7 / 1425, M = Math.hypot(W, vh) * .53 / r0, q = tramo(p, .1, .94), e = q * q * (3 - 2 * q), m = Math.exp(Math.log(M) * e), k = (1 - 1 / m) / (1 - 1 / M);
      const x = x1 + (W / 2 - x1) * k, y = y1 + (vh / 2 - y1) * k, c = .46 * e, ve = r.top < vh * .55 && r.bottom > 0;
      return () => {
        el.classList.toggle('prendio', ve); el._t0 = ve ? el._t0 || performance.now() : 0;
        planosV(el).forEach(z => { const d = z.z - c; poner3(z, -raton.ax * 8 / d, -raton.ay * 5 / d, z.z / d); });
        f.m.style.transform = `translate(-50%,-50%) translate3d(${(x - x1 - raton.ax * 5).toFixed(1)}px,${(y - y1 - raton.ay * 3).toFixed(1)}px,0) scale(${Math.min(m, 9).toFixed(4)})`; f.m.style.opacity = (1 - tramo(m, 2.4, 8)).toFixed(3); f.m.style.visibility = m > 8 ? 'hidden' : '';
        const px = (x - raton.ax * 5 * (1 - k)).toFixed(1), py = (y - raton.ay * 3 * (1 - k)).toFixed(1);
        f.a.style.transform = `translate3d(${px}px,${py}px,0) scale(${(r0 * m / 10).toFixed(3)})`; f.a.style.opacity = tramo(m, 1.02, 1.8).toFixed(3);
        f.d.style.clipPath = `circle(${(m > 1.004 ? r0 * m : 0).toFixed(1)}px at ${px}px ${py}px)`; f.d.style.opacity = tramo(m, 1, 1.5).toFixed(3); f.s.style.opacity = (1 - tramo(p, .03, .17)).toFixed(3);
      };
    },
    cinta(el, vh, r, nav) {   // seis fotogramas en profundidad; la cámara se detiene en cada uno
      if (!raiz.classList.contains('con-escena')) return;
      const u = -r.top / vh, n = (r.height - vh) / vh, entro = (r.real ?? r.top) <= .5; if (!entro) return () => el.classList.remove('entro');
      if (!el._listas) { el._listas = true; $$('.fotograma img', el).forEach(i => { i.loading = 'eager'; if (i.decode) i.decode().catch(() => {}); }); }
      const ts = el._ts || (el._ts = $$('.toma', el).map(t => ({ t, f: $('.fotograma', t), p: $('.pie-toma', t) }))), G = 1.5, N = ts.length, a = entre((u - .3) / (n - .6), 0, 1) * (N - .52), k = Math.floor(a), f = a - k, s = tramo(f, .46, 1), c = G * (k + .035 * tramo(f, 0, .46) + .965 * s * s * (3 - 2 * s)), alto = lado / vh < 1;
      el._u = i => .3 + (i + .12) / (N - .52) * (n - .6);
      return () => {
        el.classList.add('entro'); const D = el._d || (el._d = $('.destello', el)), q0 = tramo(u, .02, .72) * 3, i0 = Math.min(2, Math.floor(q0)); D.style.background = `rgb(${QUEMA[i0].map((v, z) => Math.round(v + (QUEMA[i0 + 1][z] - v) * (q0 - i0))).join()})`; D.style.opacity = (1 - tramo(u, .4, .72)).toFixed(3);
        ts.forEach((q, i) => {
          const d = 1 + i * G - c, ve = d > .2 && d < G * 2.3; q.f.style.visibility = q.p.style.visibility = ve ? '' : 'hidden'; if (!ve) return;
          const L = i % 2 ? 1 : -1, o = (1 - tramo(d, G * 1.05, G * 1.58)) * tramo(d, .24, .62), t = 1 - tramo(Math.abs(d - 1), .1, .42);
          q.t.style.zIndex = N - i; q.f.style.transform = `translate3d(${(L * lado * (alto ? .03 : .235) / d - raton.ax * 12 / d).toFixed(1)}px,${(-raton.ay * 8 / d).toFixed(1)}px,0) scale(${(1 / d).toFixed(4)})`; q.f.style.opacity = (i ? o : o * tramo(u, .03, .4)).toFixed(3); q.f.style.pointerEvents = t > .3 ? '' : 'none';
          q.p.style.opacity = (i ? t : t * tramo(u, .42, .7)).toFixed(3); q.p.style.transform = `translateY(${((d - 1) * 70).toFixed(1)}px)`;
        });
      };
    },
    rotonda(el, vh, r) {
      const p = entre(-r.top / (r.height - vh)), T = Math.max(0, mide(el._lam || (el._lam = $('.lam', el)))._h - vh), s = p * p * (3 - 2 * p);
      return () => { V(el, { p: entre(p, 0, .25) }); planosV(el).forEach(q => poner3(q, -raton.ax * 7 / q.z, -T * s - (s - .5) * vh * .1 * (1 / q.z - .4) - raton.ay * 4 / q.z, 1.05 + .05 / q.z)); };
    },
    sala(el, vh, r0) {
      const p = raiz.classList.contains('con-escena') ? entre((vh * .5 - r0.top) / r0.height) : .3, v = $('.muestra', el), r = v && v.getBoundingClientRect(), visible = v && r.top < vh * (lienzos ? 1.9 : .9) && r.bottom > vh * .1; if (v && !v.src && !menos.matches && !(navigator.connection && navigator.connection.saveData)) { v.preload = 'auto'; v.src = v.dataset.src; }
      return () => {
        planosV(el).forEach(q => poner3(q, -raton.ax * 7 / q.z, -raton.ay * 4 / q.z, 1.02 / (1 - .24 * p / q.z))); if (!v) return;
        if (visible && !menos.matches && !document.hidden && !(navigator.connection && navigator.connection.saveData)) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause();
      };
    },
  };
  let escenas = [];

  /* ── El lienzo. Safari guarda cada lámina en movimiento al triple de su tamaño y en el teléfono cierra la página por falta de memoria.
     Ahí cada escena se dibuja en un solo lienzo: las láminas se bajan al acercarse, con su sombra ya fundida, y se sueltan al alejarse */
  const hojas = new Map(), pintores = []; let corre = -1e4, turnos = Promise.resolve();
  const turno = () => performance.now() - corre > 500 ? null : (turnos = turnos.then(() => new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(() => { clearTimeout(t); r(); }); })));
  const baja = u => { const i = new Image(); i.src = u; return i.decode().then(() => i); };
  function hoja(u, s, tope) {
    let h = hojas.get(u); if (h) return h; h = { c: null }; hojas.set(u, h);
    h.p = Promise.all([baja(u), s ? baja(s).catch(() => null) : null]).then(async ([i, o]) => {
      const t = turno(); if (t) await t;
      if (hojas.get(u) !== h) return; const c = document.createElement('canvas'), k = Math.min(1, (tope || 1e4) / i.naturalWidth), x = (c.width = Math.round(i.naturalWidth * k), c.height = Math.round(i.naturalHeight * k), c.getContext('2d'));
      if (o) x.drawImage(o, 0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); h.c = c;
    }).catch(() => { if (hojas.get(u) === h) hojas.delete(u); });
    return h;
  }
  const cual = (p, grande) => { const so = $('source', p), im = p.matches('img') ? p : $('img', p); return so && !grande && matchMedia(so.media).matches ? so.getAttribute('srcset') || so.dataset.srcset : im.getAttribute('src') || im.dataset.src; };
  function preparar(el) {   // de lejos a cerca, en el orden de la página
    const t = $('.tabla', el), corte = el.matches('.corte'), lams = t ? [t] : $$('.lam', el); if (!lams.length) return;
    const host = corte ? $('.foso', el) : lams[0].parentElement, cv = document.createElement('canvas'); $$(':scope>.lienzo', host).forEach(n => n.remove());
    cv.className = 'lienzo'; cv.width = cv.height = 0; cv.setAttribute('aria-hidden', 'true'); if (corte) $('.plano', el).before(cv); else host.insertBefore(cv, lams[0]);
    const z = el._z = { el, host, cv, x: null, corte, t, listo: false, pide: false, clave: '', grupos: lams.map(l => ({ l, q: corte ? l.closest('.celda') : null, velo: !!$('.velo', l) && !l.closest('.c-lawyerist'), lejos: corte && $('.plana', l), capas: [] })) };
    z.grupos.forEach(g => $$('.pl:not(.previa),.pv', g.l).forEach(n => {
      n._m = [0, 0, +n.style.getPropertyValue('--e') || 1]; n._ve = true; const som = $('.som', n), ps = $$('picture', n);
      (ps.length ? ps : $$('img:not(.som)', n)).forEach((p, k) => { const e = n.matches('.es-app') ? p.style : n.matches('.es-cuadro') ? p.style : null;
        g.capas.push({ n, u: cual(p, !!e && devicePixelRatio >= 2), s: som && !k ? som.getAttribute('src') || som.dataset.src : null, v: n.matches('.es-v'), g: n.matches('.gal-i') ? -1 : n.matches('.gal-d') ? 1 : 0, luz: p.matches('.lampara'), r: e && [e.left, e.top, e.width, e.height].map(v => parseFloat(v) / 100), marco: n.matches('.es-cuadro') }); });
    }));
    z.capas = z.grupos.flatMap(g => g.capas); if (!pintores.includes(z)) pintores.push(z);
  }
  function cargar(z) {
    if (z.listo || z.pide) return; const hs = z.capas.map(c => (c.h = hoja(c.u, c.s))); z.grupos.forEach(g => { if (g.lejos) hs.push(g.hl = hoja(g.ul = g.lejos.getAttribute('src') || g.lejos.dataset.src, null, 760)); });
    if (hs.every(h => h.c)) { z.listo = true; return; }
    z.pide = true; if (!z.corte) z.cv.style.opacity = 0; Promise.all(hs.map(h => h.p)).then(() => { if (!z.pide) return; z.pide = false; z.listo = true; z.cv.style.opacity = ''; pedir(); });
  }
  function soltar(z) {
    if (!z.listo && !z.pide) return; z.listo = z.pide = false; z.clave = ''; z.cv.width = z.cv.height = 0;
    z.capas.map(c => c.u).concat(z.grupos.map(g => g.ul)).forEach(u => { if (!u || pintores.some(o => (o.listo || o.pide) && (o.capas.some(k => k.u === u) || o.grupos.some(g => g.ul === u)))) return; const h = hojas.get(u); if (h) { hojas.delete(u); if (h.c) h.c.width = h.c.height = 0; } });
  }
  const PRENDE = [[0, 0], [.08, 0], [.1, .75], [.14, .08], [.3, .05], [.33, .9], [.37, .3], [.42, .86], [.5, .7], [1, 1]];   // el mismo parpadeo de la hoja de estilos
  const brillo = t => { if (t >= 1) return 1; const i = PRENDE.findIndex(p => p[0] > t), a = PRENDE[i - 1], b = PRENDE[i]; return a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]); };
  const penumbras = {};
  function velar(x, b, a, cual) {   // la luz de adentro: oscurece todo menos lo que alumbra. El degradado se prepara una vez y se estira: dibujado directo, Safari lo aplica dos veces en algunas franjas
    const [cx, cy, rx, ry, x0, x1, y0, y1, cs] = { tabla: [.4542, .876, .312, .3808, -.02, 1.02, -.02, 1.1, [[0, '#FFD9A8'], [.22, '#D79A62'], [.58, '#5B4C42'], [1, '#231E1B']]], lam: [.5, .652, .4992, .6944, -.02, 1.02, -.02, 1.1, [[0, '#FFE0B8'], [.3, '#CFA47C'], [.66, '#7C6E64'], [1, '#453C37']]] }[cual === 'tabla' ? cual : 'lam'];
    const V = cual === 'ventana' ? [-1, 2, -.6, 1.7] : [x0, x1, y0, y1]; let p = penumbras[cual];
    if (!p) {
      p = penumbras[cual] = document.createElement('canvas'); p.width = 640; p.height = 480; const c = p.getContext('2d'), sx = 640 / (V[1] - V[0]), sy = 480 / (V[3] - V[2]), g = c.createRadialGradient(0, 0, 0, 0, 0, 100); cs.forEach(k => g.addColorStop(...k));
      c.fillStyle = cs[3][1]; c.fillRect(0, 0, 640, 480); c.translate((cx - V[0]) * sx, (cy - V[2]) * sy); c.scale(rx * sx / 100, ry * sy / 100); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 100, 0, 7); c.fill();
    }
    x.globalAlpha = a; x.globalCompositeOperation = 'multiply'; x.drawImage(p, b.x + V[0] * b.w, b.y + V[2] * b.h, (V[1] - V[0]) * b.w, (V[3] - V[2]) * b.h); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  }
  function pintarGrupo(x, z, g, b, noche) {
    let dentro = false, velado = !g.velo; const T = b, sombra = () => { velado = true; const a = noche || (z.t && z.el.matches('.es-noche')) ? 1 : z.t ? z.el._v || 0 : 0; if (a) velar(x, b, a, z.t ? 'tabla' : z.el.matches('.ventana') ? 'ventana' : 'lam'); }, pc = (v, l) => /%$/.test(v) ? parseFloat(v) / 100 * l : parseFloat(v);
    g.capas.forEach(c => {
      if (c.v && !dentro) {   // la sala se ve solo donde ya se abrió la columnata
        dentro = true; const [cy, ci, cd] = $('.salon', z.t)._c || ['53.2%', '45.2%', '45.2%'], y = T.y + pc(cy, T.h), i = T.x + pc(ci, T.w), d = T.x + pc(cd, T.w), L = T.x - .6 * T.w, R = T.x + 1.6 * T.w, A = T.y - .6 * T.h, B = T.y + 1.6 * T.h;
        x.save(); x.beginPath(); [[L, y], [i, y], [i, A], [d, A], [d, y], [R, y], [R, B], [L, B]].forEach((p, k) => k ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.clip();
        const m = x.createLinearGradient(0, A, 0, T.y + 1.2 * T.h); m.addColorStop(.46, '#4A4845'); m.addColorStop(.64, '#B9B5AF'); x.fillStyle = m; x.fillRect(L, A, R - L, 1.8 * T.h);
      } else if (!c.v && dentro) { dentro = false; x.restore(); }
      if (c.r && !velado) sombra();   // una pantalla encendida no se oscurece con el cuarto
      const im = c.h && c.h.c; if (!im || !im.width || !c.n._ve) return;
      const [dx, dy, e] = c.n._m, p = c.b, ox = c.g || z.t ? (c.v ? .5 : .452) : .5, oy = z.t ? (c.v ? .684 : .736) : .5, w = p.w * e, h = p.h * e, X = b.x + p.x + ox * p.w + dx - ox * w, Y = b.y + p.y + oy * p.h + dy - oy * h;
      if (c.luz) { x.globalAlpha = z.luz; if (!z.luz) { x.globalAlpha = 1; return; } }
      if (c.g) {   // la columnata se parte en dos hojas, cada una con el canto en sombra
        const f0 = c.g < 0 ? 0 : .4517, f1 = c.g < 0 ? .452 : 1; x.drawImage(im, f0 * im.width, 0, (f1 - f0) * im.width, im.height, X + f0 * w, Y, (f1 - f0) * w, h);
        const a = z.el._a || 0; if (a) { const x0 = X + .452 * w, an = .026 * w * -c.g, q = x.createLinearGradient(x0, 0, x0 + an, 0); [[0, '#FBF6EC'], [.01, '#FBF6EC'], [.02, '#0E0C0B99'], [.3, '#0E0C0B40'], [1, '#0E0C0B00']].forEach(k => q.addColorStop(...k)); x.globalAlpha = a; x.fillStyle = q; x.fillRect(Math.min(x0, x0 + an), Y + .46 * h, Math.abs(an), .64 * h); }
      } else if (c.r) {
        const rx = X + c.r[0] * w, ry = Y + c.r[1] * h, rw = c.r[2] * w, rh = c.r[3] * h; x.fillStyle = c.marco ? '#121316' : '#E6EBE4'; const o = c.marco ? 2 * e : 0; x.fillRect(rx - o, ry - o, rw + 2 * o, rh + 2 * o); x.drawImage(im, rx, ry, rw, rh);
      } else x.drawImage(im, X, Y, w, h);
      x.globalAlpha = 1;
    });
    if (dentro) x.restore();
    if (!velado) sombra();
  }
  function pinta(z, r, vh) {
    if (!(z.listo || (z.corte && z.pide)) || r.bottom < 0 || r.top > vh * 1.5) return; const noche = raiz.dataset.theme === 'dark', el = z.el;
    if (z.talla !== talla) {   // las medidas solo cambian con la ventana
      z.talla = talla; z.w = z.host.clientWidth; z.h = z.host.clientHeight; z.clave = '';
      z.grupos.forEach(g => { g.b = { x: g.l.offsetLeft, y: g.l.offsetTop, w: g.l.offsetWidth, h: g.l.offsetHeight }; if (z.corte) { const h = g.l.parentElement; g.hu = { x: h.offsetLeft, y: h.offsetTop, w: h.offsetWidth, h: h.offsetHeight }; g.b.x += g.hu.x; g.b.y += g.hu.y; g.cx = g.q.offsetLeft; g.cy = g.q.offsetTop; }
        g.capas.forEach(c => { c.b = { x: c.n.offsetLeft, y: c.n.offsetTop, w: c.n.offsetWidth, h: c.n.offsetHeight }; }); });
    }
    if (el._t0 !== undefined) { const t = el._t0 ? (performance.now() - el._t0) / 1500 : 0; z.luz = el._t0 ? brillo(t) : 0; if (el._t0 && t < 1) pedir(); }
    const cam = el._cam, vivos = z.corte ? z.grupos.filter(g => cam && g.q._ve) : z.grupos;
    if (z.corte && z.tono !== noche) {   // las paredes: un color por cuarto
      z.tono = noche; z.clave = ''; z.negro = getComputedStyle(raiz).getPropertyValue('--negro').trim(); z.grupos.forEach(g => { g.muro = getComputedStyle(g.q).getPropertyValue('--muro').trim() || z.negro; });
    }
    const clave = [noche, z.listo, el._a, el._v, z.luz, z.t && $('.salon', z.t)._c, cam && [cam.s, el._tx, el._ty], ...vivos.flatMap(g => z.corte && !g.q._viva ? 'l' : g.capas.map(c => c.n._ve ? c.n._m.map(v => v.toFixed(4)) : 0))].join('|'); if (clave === z.clave) return; z.clave = clave;
    const K = Math.min(2, devicePixelRatio || 1, Math.max(1, Math.sqrt(7e6 / (z.w * z.h)))), W = Math.round(z.w * K), H = Math.round(z.h * K), x = z.x || (z.x = z.cv.getContext('2d')); if (z.cv.width !== W || z.cv.height !== H) { z.cv.width = W; z.cv.height = H; } else { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); }
    if (z.corte && cam) {
      const m = el._obra, g = m.g, an = 3 * m.W + 4 * g, s = cam.s * K; x.setTransform(s, 0, 0, s, el._tx * K, el._ty * K); x.fillStyle = z.negro; x.fillRect(-g, -g, an, 2 * m.H + 3 * g); x.fillRect(-1.9 * g, -1.42 * g, an + 1.8 * g, .44 * g);
      z.grupos.forEach(q => { if (q.q._ve && q.muro !== z.negro) { x.fillStyle = q.muro; x.fillRect(q.cx, q.cy, m.W, q.q.id === 'cuarto-academy' ? 2 * m.H + g : m.H); } });
      x.setTransform(K, 0, 0, K, 0, 0); x.fillStyle = z.negro; const y = el._ty + (2 * m.H + 1.55 * g) * cam.s; if (y < z.h) x.fillRect(0, y, z.w, z.h - y);
    }
    vivos.forEach(g => {
      x.save();
      if (z.corte) { const s = cam.s * K; x.setTransform(s, 0, 0, s, (g.cx * cam.s + el._tx) * K, (g.cy * cam.s + el._ty) * K); x.beginPath(); x.rect(g.hu.x, g.hu.y, g.hu.w, g.hu.h); x.clip(); } else x.setTransform(K, 0, 0, K, 0, 0);
      if (z.corte && !g.q._viva) { const i = g.hl && g.hl.c; if (i && i.width) x.drawImage(i, g.b.x, g.b.y, g.b.w, g.b.h); if (noche && g.velo) velar(x, g.b, 1, 'lam'); } else pintarGrupo(x, z, g, g.b, noche);
      x.restore();
    });
  }

  /* ── El movimiento */
  let pedido = 0, suave = scrollY, yAntes = scrollY, tAntes = 0;
  /* El teléfono avisa a saltos cuánto se ha bajado. Dentro de una escena la cámara no copia cada salto: lo alcanza en una décima de segundo.
     Al llegar al borde de la escena ya no hay retraso, para que la siguiente la reciba justo donde quedó */
  const FIJAS = ['patio', 'corte', 'rotonda', 'sala', 'proyector', 'cinta'];
  function seguir(el, r, vh) {
    const a = scrollY - suave; if (!a || r.top > 0 || r.bottom < vh || !FIJAS.includes(el.dataset.escena)) return r;
    const d = a > 0 ? Math.min(a, r.bottom - vh) : Math.max(a, r.top); return { top: r.top + d, bottom: r.bottom + d, height: r.height, width: r.width, real: r.top };
  }
  function mover() {
    pedido = 0; lado = innerWidth; const y = scrollY, vh = lienzos && tactil ? alta : innerHeight, nav = barra.offsetHeight, ahora = performance.now();
    if (tapa && y >= casas[casas.length - 1].y - 1 && ahora > quieto) { const Y = casas[casas.length - 1].y; suave -= Y; yAntes -= Y; scrollTo({ top: Math.max(0, y - Y), behavior: 'instant' }); if (lienzos) mover(); return; }
    if (!lienzos || !tactil || Math.abs(y - yAntes) > vh * 1.2) suave = y; else { suave += (y - suave) * (1 - Math.exp(-Math.min(50, Math.max(8, ahora - tAntes)) / 80)); if (Math.abs(y - suave) < .4) suave = y; else pedir(); }
    if (y !== yAntes) corre = ahora; yAntes = y; tAntes = ahora;
    const listas = escenas.map(([el, f]) => { const r = el.getBoundingClientRect(), cerca = r.bottom > -vh * .5 && r.top < vh * 1.6; return [el, cerca, cerca && f(el, vh, seguir(el, r, vh), nav), r]; });
    listas.forEach(([el, cerca, escribe, r]) => {
      el.classList.toggle('lejos', !cerca); if (escribe) escribe(); if (!lienzos || !el._z) return;
      if (r.bottom > -vh * 2 && r.top < vh * 3) cargar(el._z); else if (r.bottom < -vh * 3 || r.top > vh * 4) soltar(el._z);
      if (cerca) pinta(el._z, r, vh);
    });
    let id = casas[0] && casas[0].id;
    casas.forEach((c, i) => {
      if (c.y - y <= nav + 8 && c.id !== 'cierre') id = c.id === 'vuelta' ? entrada.dataset.casa : c.id;
      const sig = casas[i + 1]; c.el.classList.toggle('ya-paso', !!sig && sig.y <= y);
    });
    if (id && ORDEN.some(o => o[0] === id)) llegar(id);
    const c = casas.find(x => x.id === 'cierre'), n = casas[casas.indexOf(c) + 1], ci = !!c && c.y - y <= nav + 8 && !(n && n.y - y <= nav + 8), co = !ci && $$('.corte.entro', anillo || document).find(x => { const q = x.getBoundingClientRect(); return x._oscuro && q.top <= nav && q.bottom > nav + 8; });
    const tono = ci ? c.el : co ? 'corte' : actual === 'lawyerist' ? 'law' : '';   // la barra se oscurece cuando lo que tiene debajo es oscuro
    if (ci !== enCierre) { enCierre = ci; rotular(); }
    if (tono !== tonoDe) { tonoDe = tono; barra.classList.toggle('es-noche', !!tono); pintar(); }
    raton.ax += (raton.x - raton.ax) * .09; raton.ay += (raton.y - raton.ay) * .09; if (Math.abs(raton.x - raton.ax) + Math.abs(raton.y - raton.ay) > .004) pedir();
  }
  const pedir = () => { if (!pedido) pedido = requestAnimationFrame(mover); };
  addEventListener('scroll', pedir, { passive: true });
  let ancho = innerWidth; addEventListener('resize', () => { if (!tallar() && innerWidth === ancho) return; if (innerWidth !== ancho) { ancho = innerWidth; poner(false); } talla++; alto(); subrayar(); pedir(); });
  const alto = () => {
    const con = !menos.matches && !cayo && (tactil ? baja1 : innerHeight) >= 600 && !!window.CSS && CSS.supports('height', '100svh') && CSS.supports('width', '1cqw');
    if (!con && raiz.classList.contains('con-escena')) $$('.pl,.pv,.salon,.corte .foso,.abre,.cierra,.texto,.marca,.soy,.fotograma,.pie-toma').forEach(n => { n.style.transform = n.style.visibility = n.style.clipPath = n.style.opacity = ''; });   // quieta desde aquí: sin rastro del último cuadro
    raiz.classList.toggle('con-escena', con); lienzos = pinto && con; raiz.classList.toggle('con-lienzo', lienzos); raiz.style.setProperty('--mas', (lienzos && tactil ? alta - baja1 : 0) + 'px'); if (!lienzos) pintores.forEach(soltar);
  };
  menos.addEventListener('change', () => { alto(); medir(); }); alto();

  /* ── Ir a una casa o a una parte de ella */
  const ALIAS = { casa: 'casa', isonomy: 'casa', casos: 'abogados', areas: 'abogados', aplicacion: 'aplicacion', empezar: 'fin' };
  function ir(id, ancla, foco) {
    const c = casas.find(x => x.id === id); if (!c) return false;
    const el = ancla && document.getElementById(ancla), co = el && raiz.classList.contains('con-escena') && el.closest('.corte'), y = co ? c.y + co.offsetTop + PARADA[ALIAS[ancla] || ancla.replace('cuarto-', '')] / PASOS * (co.offsetHeight - innerHeight) : el && c.el.contains(el) ? c.y + el.getBoundingClientRect().top - c.el.getBoundingClientRect().top - barra.offsetHeight - (el.matches('.serv') && innerWidth <= 900 ? $('.es-guia', c.el).offsetHeight : 0) - (el.matches('.casa,.serv,section') ? 0 : 24) : c.y;
    const lejos = Math.abs(y - scrollY) > innerHeight * 2.2, salta = () => scrollTo({ top: Math.max(0, y), behavior: 'instant' });
    if (co && co._cam && co.getBoundingClientRect().bottom > innerHeight) { co._mov = { de: co._cam, t0: performance.now() }; salta(); pedir(); } else if (menos.matches) salta(); else if (!lejos) scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); else if (document.startViewTransition) document.startViewTransition(() => { salta(); mover(); }).ready.catch(() => {}); else salta();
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
    const c = de(e.target); if (!c) return; const cel = raiz.classList.contains('con-escena') && e.target.closest('.corte .celda,.corte .cierra'); if (cel) { const co = cel.closest('.corte'), n = cel.id === 'empezar' ? 'fin' : cel.id === 'cuarto-academy' && e.target.matches('a') ? 'abajo' : cel.id.slice(7); if (!co._cam || Math.abs(-co.getBoundingClientRect().top / (co.offsetHeight - innerHeight) * PASOS - PARADA[n]) > .35) scrollTo({ top: c.y + co.offsetTop + PARADA[n] / PASOS * (co.offsetHeight - innerHeight), behavior: 'instant' }); return; } const fot = raiz.classList.contains('con-escena') && e.target.closest('.cinta .fotograma'); if (fot) { const ci = fot.closest('.cinta'), k = +fot.closest('.toma').dataset.k; if (fot.style.pointerEvents === 'none' && ci._u) scrollTo({ top: c.y + ci.offsetTop + ci._u(k) * innerHeight, behavior: 'instant' }); return; } const oculto = e.target.closest('.pasado .titulo'); if (oculto) { scrollTo({ top: c.y, behavior: 'instant' }); return; } const s = c.el.nextElementSibling; if (!s) return; const t = s.getBoundingClientRect().top, r = e.target.getBoundingClientRect();
    if (t < innerHeight && r.bottom > t && r.height < innerHeight) scrollTo({ top: c.y + r.top - c.el.getBoundingClientRect().top - innerHeight / 2, behavior: 'instant' });
  });

  /* ── Lo que cada casa necesita al entrar */
  /* Cada plano aparece entero, con su sombra, cuando sus imágenes ya están; con conexión lenta la sombra llegaría sola. La fachada aparece completa */
  function esperar(casa) {
    // «Cargada» no basta: guardada en el navegador llega completa pero sin descomprimir, y la sombra, más liviana, se pinta primero
    const lista = i => i.complete && i.naturalWidth > 0, pinta = i => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => { i.decoding = 'sync'; });
    const llega = i => lista(i) ? pinta(i) : new Promise(si => { i.addEventListener('load', () => pinta(i).then(si), { once: true }); i.addEventListener('error', si, { once: true }); });
    const cuando = (e, is) => { if (!e || !is.length) return; e.style.opacity = '0'; Promise.all(is.map(llega)).then(() => { e.style.opacity = ''; }); };
    $$('.pv', casa).forEach(e => cuando(e, $$('img', $('.es-app', e.parentElement) ? e.parentElement : e)));   // el escritorio, entero: el monitor no se ve vacío
    $$('.salon', casa).forEach(s => {   // la sala llega entera: hasta tener los cuatro planos se ve la lámina liviana
      const v = $$('.es-v:not(.previa)', s), is = v.flatMap(e => $$('img', e)); if (!is.length) return;
      v.forEach(e => { e.style.opacity = '0'; });
      Promise.all(is.map(llega)).then(() => { v.forEach(e => { e.style.opacity = ''; }); setTimeout(() => $$('.previa', s).forEach(e => { e.style.display = 'none'; }), 700); });
    });
    $$('.tabla', casa).forEach(t => cuando(t, $$('img', t).filter(i => !i.closest('.salon'))));
  }
  function vida(casa) {
    esperar(casa);
    $$('[data-escena]', casa).forEach(el => { const f = ESCENAS[el.dataset.escena]; if (f) { escenas.push([el, f]); if (pinto) preparar(el); } });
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
      $$('.pl', el).forEach(n => { n.style.transform = ''; n.style.visibility = ''; n.style.opacity = ''; }); $('.salon', el).style.cssText = ''; VP(el, { t: 0, a: 0 }); el._antes = true; if (pinto) preparar(el); el.classList.toggle('lejos', false);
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
    if (document.readyState === 'complete') empezar(); else addEventListener('load', () => setTimeout(empezar, 60), { once: true });
    ['scroll', 'pointerdown', 'keydown', 'touchstart'].forEach(t => addEventListener(t, empezar, { once: true, passive: true }));
  } else { raiz.classList.add('sin-anillo', 'listo'); }
  if (document.fonts) document.fonts.ready.then(() => { medir(); subrayar(); }); addEventListener('load', () => { medir(); subrayar(); });
})();
