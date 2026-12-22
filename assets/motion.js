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
    if (!hayLinear) return z < 0.65 ? 'cubic-bezier(.16,1,.3,1)' : 'cubic-bezier(.22,1,.36,1)';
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

  /* ── Secuencia: varios actos en el mismo escenario; avanzan solos una vez y se pueden elegir. */
  function secuencia(el, actosEl, pasos, construir) {
    let lineas = [], actual = 0, visible = false, manual = false, reloj;
    function armar() {
      lineas.forEach(L => L.an.forEach(x => x.cancel()));
      lineas = actosEl.map((acto, i) => {
        const L = new Linea(acto);
        construir(L, acto, i);
        L.cerrar(350, () => { if (manual) return; if (i + 1 < actosEl.length) ir(i + 1); else elegir(0); });   // una sola vuelta: al terminar vuelve al primero y se queda quieta
        const barra = pasos[i] && pasos[i].querySelector('.pt-avance');
        if (barra) {
          const b = barra.animate([{ scale: '0 1' }, { scale: '1 1' }], { duration: L.total, fill: 'forwards', easing: 'linear' });
          b.pause(); if (b.persist) b.persist(); L.an.push(b);
        }
        return L;
      });
    }
    function ir(i, quieto) {
      lineas.forEach((L, k) => { L.pause(); L.seek(0); L.el.classList.toggle('es-actual', k === i); });
      pasos.forEach((p, k) => { p.classList.toggle('es-actual', k === i); if (p.getAttribute('role') === 'tab') { p.setAttribute('aria-selected', k === i ? 'true' : 'false'); p.tabIndex = k === i ? 0 : -1; } else p.setAttribute('aria-current', k === i ? 'step' : 'false'); });
      actual = i;
      if (menos.matches || quieto) lineas[i].seek(lineas[i].poster); else if (visible) lineas[i].play();
    }
    armar();
    // Si el visitante elige un acto, la pieza deja de avanzar sola: lo muestra y se queda ahí
    function elegir(i) {
      manual = true; el.classList.add('es-manual'); clearTimeout(reloj); ir(i);
      if (!menos.matches && visible) reloj = setTimeout(() => { if (actual === i) { lineas[i].pause(); lineas[i].seek(lineas[i].poster); } }, lineas[i].poster + 60);
    }
    pasos.forEach((p, i) => p.addEventListener('click', () => elegir(i)));
    if (pasos[0] && pasos[0].getAttribute('role') === 'tab') pasos.forEach((p, i) => {
      const panel = actosEl[i]; panel.id = panel.id || 'ejemplo-' + (i + 1); p.id = p.id || 'pestana-' + (i + 1);
      panel.setAttribute('role', 'tabpanel'); panel.setAttribute('aria-labelledby', p.id); p.setAttribute('aria-controls', panel.id);
      p.addEventListener('keydown', e => {
        const n = pasos.length, k = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
        if (k === undefined) return;
        e.preventDefault(); elegir(k); pasos[k].focus();
      });
    });
    // Con el cursor encima o el foco dentro, se detiene para dejar leer
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !manual) lineas[actual].pause(); });
    el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !manual && visible && !menos.matches) lineas[actual].play(); });
    el.addEventListener('focusin', () => { if (!manual) lineas[actual].pause(); });
    el.addEventListener('focusout', () => { if (!manual && visible && !menos.matches) lineas[actual].play(); });
    ir(0, true);
    if (!menos.matches) {
      lineas[0].seek(0);
      vigilar(el, () => { visible = true; if (manual) lineas[actual].seek(lineas[actual].poster); else lineas[actual].play(); }, () => { visible = false; lineas[actual].pause(); });
    }
    return { ir, rearmar() { armar(); ir(actual, !visible || manual); if (!visible && !manual && !menos.matches) lineas[actual].seek(0); }, get lineas() { return lineas; }, get actual() { return actual; } };
  }

  /* ── Pieza 1 (inicio): lo que dice el papel y lo que significa.
     El texto legal entra, el cobre lo tacha línea por línea y debajo aparece la misma idea en palabras de todos los días. */
  function partir(p) {          // agrupa las palabras en las líneas reales que formó el navegador a este ancho
    const filas = []; let alto = null;
    p.querySelectorAll('.w').forEach(w => {
      if (alto === null || Math.abs(w.offsetTop - alto) > 4) { filas.push([]); alto = w.offsetTop; }
      filas[filas.length - 1].push(w);
    });
    p.textContent = '';
    filas.forEach(f => {
      const l = document.createElement('span'), s = document.createElement('span');
      l.className = 'tr-l';
      f.forEach((w, i) => { if (i) s.append(' '); s.append(w); });
      if (p.classList.contains('tr-legal')) { const u = document.createElement('i'); u.className = 'tr-tacha'; s.append(u); }
      l.append(s); p.append(l);
    });
  }
  function traductor(el) {
    const parrafos = [...el.querySelectorAll('.tr-par p')], original = parrafos.map(p => p.innerHTML);
    const cortar = () => { el.classList.remove('es-lista'); parrafos.forEach((p, i) => { p.innerHTML = original[i]; }); parrafos.forEach(partir); el.classList.add('es-lista'); };
    cortar();
    const S = secuencia(el, [...el.querySelectorAll('.tr-par')], [...el.querySelectorAll('.tr-tab')], L => {
      const n = L.el.querySelectorAll('.tr-legal .tr-l').length, t = 950 + n * 240;
      // Llega la hoja, el resaltador marca la frase y recién entonces aparece lo que significa
      L.a('.tr-hoja', [{ opacity: 0, translate: '0 46px', rotate: '1.5deg' }, { opacity: 1, translate: '0 0', rotate: '-1.6deg' }], { at: 0, dur: 950, e: E.suave })
       .a('.tr-tacha', [{ scale: '0 1' }, { scale: '1 1' }], { at: 950, dur: 520, paso: 240, e: E.va })
       .a('.tr-rot.es-claro', [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }], { at: t + 250, dur: 500 })
       .a('.tr-claro .tr-l>span', [{ translate: '0 118%' }, { translate: '0 0' }], { at: t + 300, dur: 1050, paso: 110 });
      L.poster = t + 3000;
      L.a('.tr-claro .tr-l>span', [{ translate: '0 0' }, { translate: '0 -118%' }], { at: t + 7200, dur: 520, paso: 35, e: E.entra })
       .a('.tr-rot.es-claro', [{ opacity: 1 }, { opacity: 0 }], { at: t + 7200, dur: 300 })
       .a('.tr-hoja', [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -34px' }], { at: t + 7260, dur: 460, e: E.entra });
    });
    // Las líneas se recortan de nuevo si cambia el ancho de la pieza o el tamaño de la letra (que depende de la ventana)
    const letras = () => parrafos.map(p => getComputedStyle(p).fontSize).join();
    let ancho = el.clientWidth, letra = letras(), espera;
    const revisar = () => {
      const l = letras();
      if (Math.abs(el.clientWidth - ancho) < 2 && l === letra) return;
      ancho = el.clientWidth; letra = l; clearTimeout(espera);
      espera = setTimeout(() => { S.lineas.forEach(L => L.an.forEach(x => x.cancel())); cortar(); S.rearmar(); }, 180);
    };
    new ResizeObserver(revisar).observe(el);
    addEventListener('resize', revisar);
    return S;
  }

  /* ── Pieza 2 (estudio): cómo trabajamos, en tres actos que avanzan solos y se pueden elegir. */
  const actos = {
    cuentas(L) {
      L.a('.mg-globo-a', [{ opacity: 0, scale: 0.55 }, { opacity: 1, scale: 1 }], { at: 150, dur: 800, e: E.golpe })
       .a('.mg-vuelo-x', [{ translate: '62cqw 0' }, { translate: '0 0' }], { at: 1050, dur: 950, e: E.sale })
       .a('.mg-vuelo-y', [{ translate: '0 26cqw', rotate: '24deg' }, { translate: '0 -3cqw', rotate: '-5deg', offset: 0.6, easing: 'cubic-bezier(.3,0,.6,1)' }, { translate: '0 0', rotate: '-3deg' }], { at: 1050, dur: 950, e: 'cubic-bezier(.2,.7,.3,1)' })
       .a('.mg-vence', [{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], { at: 1900, dur: 700, e: E.golpe })
       .a('.mg-globo-b', [{ opacity: 0, scale: 0.55 }, { opacity: 1, scale: 1 }], { at: 2500, dur: 750, e: E.golpe })
       .a('.mg-puntos i', [{ translate: '0 0', opacity: 0.35 }, { translate: '0 -1.1cqw', opacity: 1, offset: 0.5 }, { translate: '0 0', opacity: 0.35 }], { at: 2750, dur: 460, paso: 130, e: E.va })
       .a('.mg-puntos i', [{ translate: '0 0', opacity: 0.35 }, { translate: '0 -1.1cqw', opacity: 1, offset: 0.5 }, { translate: '0 0', opacity: 0.35 }], { at: 3300, dur: 460, paso: 130, e: E.va })
       .a('.mg-puntos', [{ opacity: 1 }, { opacity: 0 }], { at: 3950, dur: 220 })
       .a('.mg-globo-b .mg-dice', [{ opacity: 0 }, { opacity: 1 }], { at: 4080, dur: 400 });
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
         .a(`.mg-hecho${i}`, [{ opacity: 0, translate: '-50% 1.2cqw' }, { opacity: 1, translate: '-50% 0' }], { at: t + 620, dur: 450 });
      });
      L.poster = 4500;
      L.a('.mg-pila,.mg-linea-hechos', [{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -3cqw' }], { at: 5300, dur: 420, paso: 80, e: E.entra });
    },
    acordamos(L) {
      L.a('.mg-propuesta', [{ translate: '0 70cqw', rotate: '4deg' }, { translate: '0 0', rotate: '0deg' }], { at: 100, dur: 1000, e: E.suave })
       .a('.mg-propuesta .mg-tag', [{ opacity: 0, translate: '0 1.4cqw' }, { opacity: 1, translate: '0 0' }], { at: 600, dur: 450 })
       .a('.mg-renglon', [{ opacity: 0, translate: '-2.4cqw 0' }, { opacity: 1, translate: '0 0' }], { at: 760, dur: 600, paso: 140 });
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
    return secuencia(el, [...el.querySelectorAll('.mg-acto')], [...document.querySelectorAll('[data-mg-paso]')], (L, acto) => actos[acto.dataset.acto](L));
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

    const p1 = document.querySelector('[data-mg="traductor"]');
    if (p1) window.__motion.piezas.traductor = traductor(p1);
    // El nombre: las dos mitades de la palabra se juntan cuando la banda entra en pantalla
    document.querySelectorAll('.etimo').forEach(e => { if (menos.matches) return; e.classList.add('es-prep'); vigilar(e, () => e.classList.add('es-vista'), () => {}); });
    const p2 = document.querySelector('[data-mg="trabajo"]');
    if (p2) window.__motion.piezas.trabajo = trabajo(p2);
    // Un enlace a #contratos (o a cualquier fila que se abre) la deja abierta al llegar
    const abrir = () => { const d = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (d && d.tagName === 'DETAILS') d.open = true; };
    abrir(); addEventListener('hashchange', abrir);
    // Índice de la página: marca la sección que se está leyendo
    const enlaces = [...document.querySelectorAll('.ed-indice a')];
    if (enlaces.length) {
      const marcar = id => enlaces.forEach(x => x.classList.toggle('es-actual', x.hash === '#' + id));
      const ojo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) marcar(e.target.id); }), { rootMargin: '-35% 0px -60% 0px' });
      enlaces.forEach(x => { const s = document.getElementById(x.hash.slice(1)); if (s) ojo.observe(s); });
    }
    document.documentElement.classList.add('m-listo');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
