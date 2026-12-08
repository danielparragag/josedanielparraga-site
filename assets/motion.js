/* Movimiento de Isonomy. Sin librerías.
   - Entradas: títulos que suben línea por línea detrás de una máscara y bloques que entran escalonados.
   - Piezas (.mg): pequeñas películas en bucle, hechas con la API de animación del navegador. Cada una tiene golpes,
     pausas y salida; se detienen fuera de pantalla y, si la persona pidió menos movimiento, quedan en su cuadro final. */
(() => {
  const menos = matchMedia('(prefers-reduced-motion: reduce)');
  window.__motion = { piezas: {} };

  /* ── Curvas. Los resortes se calculan (amortiguación ζ) y se pasan como linear(): rebote real, no una aproximación. */
  const hayLinear = window.CSS && CSS.supports('animation-timing-function', 'linear(0, 1)');
  function resorte(z, n = 40) {
    if (!hayLinear) return z < 0.65 ? 'cubic-bezier(.34,1.56,.64,1)' : 'cubic-bezier(.3,1.25,.5,1)';
    const w = 6.6 / z, wd = w * Math.sqrt(1 - z * z), p = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      p.push((1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t))).toFixed(4));
    }
    p[n] = '1';
    return 'linear(' + p.join(',') + ')';
  }
  const E = {
    sale: 'cubic-bezier(.16,1,.3,1)',      // llega y frena largo
    entra: 'cubic-bezier(.5,0,.75,0)',     // arranca lento y se va
    va: 'cubic-bezier(.65,0,.35,1)',       // de un punto a otro
    suave: resorte(0.74),                  // asienta con un rebote mínimo
    golpe: resorte(0.5),                   // cae y rebota: sellos, puntos, globos
    recto: 'linear',
  };

  /* ── Línea de tiempo: todas las animaciones se crean en pausa con su retardo; un reloj marca el final y reinicia. */
  class Linea {
    constructor(el) { this.el = el; this.an = []; this.fin = 0; }
    a(sel, cuadros, o = {}) {
      const els = typeof sel === 'string' ? [...this.el.querySelectorAll(sel)] : [].concat(sel);
      const dur = o.dur ?? 600, at = o.at ?? 0, paso = o.paso ?? 0;
      els.forEach((x, i) => {
        const an = x.animate(cuadros, { duration: dur, delay: at + i * paso, easing: o.e || E.sale, fill: 'forwards' });
        an.pause(); if (an.persist) an.persist(); this.an.push(an);   // persist: el navegador no descarta las ya cubiertas por otra posterior (rompería el bucle)
      });
      this.fin = Math.max(this.fin, at + dur + paso * Math.max(0, els.length - 1));
      return this;
    }
    cerrar(pausa = 500, alTerminar) {
      this.total = this.fin + pausa;
      this.reloj = this.el.animate([{ '--m-reloj': 0 }, { '--m-reloj': 1 }], { duration: this.total, fill: 'forwards' });
      this.reloj.pause(); if (this.reloj.persist) this.reloj.persist(); this.an.push(this.reloj);
      this.reloj.onfinish = () => { if (alTerminar) alTerminar(); else this.reiniciar(); };
      return this;
    }
    play() { this.corre = true; this.an.forEach(x => { if (x.playState !== 'finished') x.play(); }); }
    pause() { this.corre = false; this.an.forEach(x => x.pause()); }
    seek(ms) { this.an.forEach(x => { x.currentTime = ms; }); }
    reiniciar() { this.seek(0); this.an.forEach(x => x.play()); this.corre = true; }
  }

  /* Reproduce una pieza solo cuando se ve. Con «menos movimiento» queda fija en su cuadro final. */
  function vigilar(el, alVer, alOcultar) {
    let visible = false;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; (visible && !document.hidden ? alVer : alOcultar)(); }, { threshold: 0.2 });
    io.observe(el);
    document.addEventListener('visibilitychange', () => (visible && !document.hidden ? alVer : alOcultar)());
  }

  /* ── Pieza 1 (inicio): llega una notificación, corren los días, se revisa, se responde y se presenta a tiempo. */
  function plazo(el) {
    const L = new Linea(el), T = { a: 300, b: 2500, c: 3500, d: 5700, e: 8900 };
    const fuera = '0 78cqw';
    // Golpe 0 · aparece la semana
    L.a('.mg-via', [{ scale: '0 1' }, { scale: '1 1' }], { at: 0, dur: 800 })
     .a('.mg-dia b', [{ opacity: 0, translate: '0 1.6cqw' }, { opacity: 1, translate: '0 0' }], { at: 120, dur: 500, paso: 55 })
     .a('.mg-dia i', [{ scale: 0 }, { scale: 1 }], { at: 160, dur: 700, paso: 55, e: E.golpe });
    // Golpe 1 · llega la notificación
    L.a('.mg-hoja-a', [{ translate: fuera, rotate: '5deg' }, { translate: '0 0', rotate: '-1.5deg' }], { at: T.a + 300, dur: 1000, e: E.suave })
     .a('.mg-hoja-a .mg-tag', [{ opacity: 0, translate: '0 1.4cqw' }, { opacity: 1, translate: '0 0' }], { at: T.a + 800, dur: 500 })
     .a('.mg-hoja-a .mg-r', [{ scale: '0 1' }, { scale: '1 1' }], { at: T.a + 860, dur: 520, paso: 45 })
     .a('.mg-d0 i', [{ scale: 1, background: 'var(--mg-vacio)' }, { scale: 1.5, background: 'var(--mg-cobre)', offset: 0.35 }, { scale: 1, background: 'var(--mg-cobre)' }], { at: T.a + 1150, dur: 700, e: E.va })
     .a('.mg-d0 em', [{ opacity: 0, translate: '0 -1cqw' }, { opacity: 1, translate: '0 0' }], { at: T.a + 1300, dur: 500 })
     .a('.mg-pildora', [{ opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1 }], { at: T.a + 1350, dur: 700, e: E.golpe });
    // Golpe 2 · se revisa: dos pasajes marcados; pasa un día
    L.a('.mg-marca u', [{ scale: '0 1' }, { scale: '1 1' }], { at: T.b, dur: 480, paso: 330, e: E.va })
     .a('.mg-avance', [{ scale: '0 1' }, { scale: '.3333 1' }], { at: T.b + 500, dur: 600, e: E.va })
     .a('.mg-d1 i', [{ scale: 1 }, { scale: 1.45, offset: 0.4 }, { scale: 1 }], { at: T.b + 950, dur: 520, e: E.va })
     .a('.mg-d1 i', [{ background: 'var(--mg-vacio)' }, { background: 'var(--mg-paso)' }], { at: T.b + 950, dur: 300 })
     .a('.mg-rueda span', [{ translate: '0 0' }, { translate: '0 -8cqw' }], { at: T.b + 900, dur: 620, e: E.suave });
    // Golpe 3 · se escribe la respuesta; pasa otro día
    L.a('.mg-hoja-a', [{ translate: '0 0', scale: 1 }, { translate: '-2.5cqw .8cqw', scale: 0.975 }], { at: T.c, dur: 900, e: E.sale })
     .a('.mg-hoja-b', [{ translate: '58cqw 14cqw', rotate: '10deg' }, { translate: '0 0', rotate: '2.5deg' }], { at: T.c, dur: 1050, e: E.suave })
     .a('.mg-hoja-b .mg-tag', [{ opacity: 0, translate: '0 1.4cqw' }, { opacity: 1, translate: '0 0' }], { at: T.c + 520, dur: 500 })
     .a('.mg-hoja-b .mg-r', [{ scale: '0 1' }, { scale: '1 1' }], { at: T.c + 640, dur: 430, paso: 150, e: E.va })
     .a('.mg-avance', [{ scale: '.3333 1' }, { scale: '.6667 1' }], { at: T.c + 900, dur: 600, e: E.va })
     .a('.mg-d2 i', [{ scale: 1 }, { scale: 1.45, offset: 0.4 }, { scale: 1 }], { at: T.c + 1350, dur: 520, e: E.va })
     .a('.mg-d2 i', [{ background: 'var(--mg-vacio)' }, { background: 'var(--mg-paso)' }], { at: T.c + 1350, dur: 300 })
     .a('.mg-rueda span', [{ translate: '0 -8cqw' }, { translate: '0 -16cqw' }], { at: T.c + 1300, dur: 620, e: E.suave });
    // Golpe 4 · se presenta: cae el sello, la hoja acusa el golpe, el día se cierra y el aviso cambia
    L.a('.mg-avance', [{ scale: '.6667 1' }, { scale: '1 1' }], { at: T.d, dur: 600, e: E.va })
     .a('.mg-sello', [{ opacity: 0, scale: 1.9, rotate: '-16deg' }, { opacity: 1, offset: 0.18 }, { opacity: 1, scale: 1, rotate: '-7deg' }], { at: T.d + 380, dur: 620, e: E.golpe })
     .a('.mg-hoja-b', [{ translate: '0 0' }, { translate: '0 .9cqw', offset: 0.3 }, { translate: '0 0' }], { at: T.d + 470, dur: 420, e: E.va })
     .a('.mg-onda', [{ opacity: 0.5, scale: 0.55 }, { opacity: 0, scale: 1.45 }], { at: T.d + 480, dur: 750 })
     .a('.mg-d3 i', [{ scale: 1, background: 'var(--mg-vacio)' }, { scale: 1.6, background: 'var(--mg-tinta)', offset: 0.35 }, { scale: 1, background: 'var(--mg-tinta)' }], { at: T.d + 520, dur: 700, e: E.va })
     .a('.mg-d3 path', [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { at: T.d + 760, dur: 380, e: E.va })
     .a('.mg-d3 em', [{ opacity: 0, translate: '0 -1cqw' }, { opacity: 1, translate: '0 0' }], { at: T.d + 800, dur: 500 })
     .a('.mg-rueda span', [{ translate: '0 -16cqw' }, { translate: '0 -24cqw' }], { at: T.d + 700, dur: 620, e: E.suave })
     .a('.mg-pildora', [{ background: 'var(--mg-pildora)', color: 'var(--mg-texto)' }, { background: 'var(--mg-tinta)', color: 'var(--mg-sobre-tinta)' }], { at: T.d + 760, dur: 420 })
     .a('.mg-pildora', [{ scale: 1 }, { scale: 1.08, offset: 0.35 }, { scale: 1 }], { at: T.d + 760, dur: 520, e: E.va });
    L.poster = T.e - 200;
    // Salida · todo se retira en orden inverso antes de volver a empezar
    L.a('.mg-hoja-b', [{ translate: '0 0', rotate: '2.5deg' }, { translate: '6cqw 80cqw', rotate: '9deg' }], { at: T.e, dur: 620, e: E.entra })
     .a('.mg-hoja-a', [{ translate: '-2.5cqw .8cqw', rotate: '-1.5deg' }, { translate: '-6cqw 80cqw', rotate: '-8deg' }], { at: T.e + 90, dur: 620, e: E.entra })
     .a('.mg-pildora', [{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.8 }], { at: T.e + 120, dur: 380, e: E.entra })
     .a('.mg-dias', [{ opacity: 1 }, { opacity: 0 }], { at: T.e + 260, dur: 420 });
    return L.cerrar(450);
  }

  /* ── Pieza 2 (estudio): cómo trabajamos, en tres actos que avanzan solos y se pueden elegir. */
  const actos = {
    cuentas(L) {
      L.a('.mg-globo-a', [{ opacity: 0, scale: 0.55 }, { opacity: 1, scale: 1 }], { at: 150, dur: 800, e: E.golpe })
       .a('.mg-globo-a .mg-r', [{ scale: '0 1' }, { scale: '1 1' }], { at: 480, dur: 480, paso: 90 })
       .a('.mg-vuelo-x', [{ translate: '62cqw 0' }, { translate: '0 0' }], { at: 1050, dur: 950, e: E.sale })
       .a('.mg-vuelo-y', [{ translate: '0 26cqw', rotate: '24deg' }, { translate: '0 -3cqw', rotate: '-5deg', offset: 0.6, easing: 'cubic-bezier(.3,0,.6,1)' }, { translate: '0 0', rotate: '-3deg' }], { at: 1050, dur: 950, e: 'cubic-bezier(.2,.7,.3,1)' })
       .a('.mg-vence', [{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], { at: 1900, dur: 700, e: E.golpe })
       .a('.mg-globo-b', [{ opacity: 0, scale: 0.55 }, { opacity: 1, scale: 1 }], { at: 2500, dur: 750, e: E.golpe })
       .a('.mg-puntos i', [{ translate: '0 0', opacity: 0.35 }, { translate: '0 -1.1cqw', opacity: 1, offset: 0.5 }, { translate: '0 0', opacity: 0.35 }], { at: 2750, dur: 460, paso: 130, e: E.va })
       .a('.mg-puntos i', [{ translate: '0 0', opacity: 0.35 }, { translate: '0 -1.1cqw', opacity: 1, offset: 0.5 }, { translate: '0 0', opacity: 0.35 }], { at: 3300, dur: 460, paso: 130, e: E.va })
       .a('.mg-puntos', [{ opacity: 1 }, { opacity: 0 }], { at: 3950, dur: 220 })
       .a('.mg-globo-b .mg-r', [{ scale: '0 1' }, { scale: '1 1' }], { at: 4080, dur: 460, paso: 110 });
      L.poster = 4700;
      L.a('.mg-globo-a,.mg-vuelo-x,.mg-vence,.mg-globo-b', [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -3cqw' }], { at: 5400, dur: 420, paso: 50, e: E.entra });
    },
    revisamos(L) {
      const giro = ['-9deg', '0deg', '9deg'], corre = ['-25cqw 1.6cqw', '0 0', '25cqw 1.6cqw'];
      L.a('.mg-pila', [{ opacity: 0, translate: '0 10cqw' }, { opacity: 1, translate: '0 0' }], { at: 100, dur: 700, e: E.suave });
      [0, 1, 2].forEach(i => L.a(`.mg-p${i}`, [{ translate: '0 0', rotate: '0deg' }, { translate: corre[i], rotate: giro[i] }], { at: 650 + i * 70, dur: 900, e: E.suave }));
      L.a('.mg-pila .mg-r', [{ scale: '0 1' }, { scale: '1 1' }], { at: 900, dur: 420, paso: 28 })
       .a('.mg-pila .mg-marca u', [{ scale: '0 1' }, { scale: '1 1' }], { at: 1750, dur: 430, paso: 240, e: E.va })
       .a('.mg-eje', [{ scale: '0 1' }, { scale: '1 1' }], { at: 2500, dur: 1100, e: E.va });
      [0, 1, 2].forEach(i => {
        const t = 2450 + i * 330;
        L.a(`.mg-clavo${i}`, [{ opacity: 0, translate: '0 -17cqw', scale: 0.6 }, { opacity: 1, translate: '0 -15cqw', scale: 1, offset: 0.2, easing: E.entra }, { opacity: 1, translate: '0 0', scale: 1 }], { at: t, dur: 560, e: E.sale })
         .a(`.mg-clavo${i}`, [{ scale: '1.35 .7' }, { scale: '1 1' }], { at: t + 560, dur: 520, e: E.golpe })
         .a(`.mg-hecho${i}`, [{ opacity: 0, translate: '0 1.2cqw' }, { opacity: 1, translate: '0 0' }], { at: t + 620, dur: 450 });
      });
      L.poster = 4500;
      L.a('.mg-pila,.mg-linea-hechos', [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -3cqw' }], { at: 5300, dur: 420, paso: 80, e: E.entra });
    },
    acordamos(L) {
      L.a('.mg-propuesta', [{ translate: '0 70cqw', rotate: '4deg' }, { translate: '0 0', rotate: '0deg' }], { at: 100, dur: 1000, e: E.suave })
       .a('.mg-propuesta .mg-tag', [{ opacity: 0, translate: '0 1.4cqw' }, { opacity: 1, translate: '0 0' }], { at: 600, dur: 450 })
       .a('.mg-renglon', [{ opacity: 0, translate: '-2.4cqw 0' }, { opacity: 1, translate: '0 0' }], { at: 760, dur: 600, paso: 140 })
       .a('.mg-renglon .mg-r', [{ scale: '0 1' }, { scale: '1 1' }], { at: 900, dur: 450, paso: 140 });
      [0, 1].forEach(i => {
        const t = 1750 + i * 620;
        L.a(`.mg-ren${i} .mg-caja`, [{ scale: 1, background: 'transparent' }, { scale: 0.8, offset: 0.25 }, { scale: 1, background: 'var(--mg-tinta)' }], { at: t, dur: 520, e: E.golpe })
         .a(`.mg-ren${i} .mg-caja`, [{ borderColor: 'var(--mg-borde)' }, { borderColor: 'var(--mg-tinta)' }], { at: t, dur: 200 })
         .a(`.mg-ren${i} path`, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { at: t + 170, dur: 320, e: E.va });
      });
      L.a('.mg-boton', [{ opacity: 0, translate: '0 1.6cqw' }, { opacity: 1, translate: '0 0' }], { at: 2950, dur: 500 })
       .a('.mg-boton-lleno', [{ clipPath: 'inset(0 100% 0 0 round 99px)' }, { clipPath: 'inset(0 0 0 0 round 99px)' }], { at: 3400, dur: 800, e: E.va })
       .a('.mg-boton', [{ scale: 1 }, { scale: 1.05, offset: 0.4 }, { scale: 1 }], { at: 4120, dur: 480, e: E.va });
      L.poster = 4700;
      L.a('.mg-propuesta', [{ translate: '0 0', rotate: '0deg' }, { translate: '0 72cqw', rotate: '-4deg' }], { at: 5400, dur: 560, e: E.entra });
    },
  };

  function trabajo(el) {
    const pasos = [...document.querySelectorAll('[data-mg-paso]')], nombres = ['cuentas', 'revisamos', 'acordamos'];
    const lineas = nombres.map((n, i) => {
      const acto = el.querySelector(`[data-acto="${n}"]`), L = new Linea(acto);
      actos[n](L);
      const barra = pasos[i] && pasos[i].querySelector('.pt-avance');
      L.cerrar(350, () => ir((i + 1) % 3));
      if (barra) L.an.push((b => (b.pause(), b.persist && b.persist(), b))(barra.animate([{ scale: '0 1' }, { scale: '1 1' }], { duration: L.total, fill: 'forwards', easing: 'linear' })));
      return L;
    });
    let actual = 0, visible = false;
    function ir(i, quieto) {
      lineas.forEach((L, k) => { L.pause(); L.seek(0); L.el.classList.toggle('es-actual', k === i); });
      pasos.forEach((p, k) => { p.classList.toggle('es-actual', k === i); p.setAttribute('aria-current', k === i ? 'step' : 'false'); });
      actual = i;
      if (menos.matches || quieto) lineas[i].seek(lineas[i].poster); else if (visible) lineas[i].play();
    }
    pasos.forEach((p, i) => p.addEventListener('click', () => ir(i)));
    ir(0, true);
    if (menos.matches) return { ir, lineas };
    lineas[0].seek(0);
    vigilar(el, () => { visible = true; lineas[actual].play(); }, () => { visible = false; lineas[actual].pause(); });
    return { ir, lineas };
  }

  /* ── Arranque */
  function iniciar() {
    // Títulos por líneas: cada <br> separa una línea con su máscara
    document.querySelectorAll('[data-m="lineas"]').forEach(h => {
      if (h.querySelector('.m-l')) return;
      h.innerHTML = h.innerHTML.split(/<br\s*\/?>/i).map((p, i) => `<span class="m-l"><span style="--i:${i}">${p.trim()}</span></span>`).join('');
    });
    document.querySelectorAll('[data-m-grupo]').forEach(g => [...g.children].forEach((c, i) => c.style.setProperty('--i', i)));
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
    document.querySelectorAll('[data-m],[data-m-grupo]').forEach(x => io.observe(x));

    const p1 = document.querySelector('[data-mg="plazo"]');
    if (p1) {
      const L = plazo(p1); window.__motion.piezas.plazo = L;
      if (menos.matches) L.seek(L.poster); else vigilar(p1, () => L.play(), () => L.pause());
    }
    const p2 = document.querySelector('[data-mg="trabajo"]');
    if (p2) window.__motion.piezas.trabajo = trabajo(p2);
    document.documentElement.classList.add('m-listo');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
