/* Lo común a todas las páginas de Isonomy: modo claro u oscuro, menú, alto de la barra y videos. */
(() => {
  const raiz = document.documentElement, barra = document.querySelector('nav');
  const boton = document.querySelector('.theme-toggle'), sistema = matchMedia('(prefers-color-scheme:dark)');
  let elegido = null;
  try { elegido = localStorage.getItem('isonomy-theme'); } catch (e) {}
  const valido = m => m === 'light' || m === 'dark';
  function tema(modo) {
    raiz.dataset.theme = modo;
    const otro = 'Cambiar a modo ' + (modo === 'dark' ? 'claro' : 'oscuro');
    boton.setAttribute('aria-label', otro); boton.title = otro;
  }
  tema(valido(elegido) ? elegido : sistema.matches ? 'dark' : 'light');
  boton.addEventListener('click', () => {
    elegido = raiz.dataset.theme === 'dark' ? 'light' : 'dark'; tema(elegido);
    try { localStorage.setItem('isonomy-theme', elegido); } catch (e) {}
  });
  sistema.addEventListener('change', () => { if (!valido(elegido)) tema(sistema.matches ? 'dark' : 'light'); });

  const menu = document.querySelector('.menu-toggle');
  const abierto = () => barra.classList.contains('menu-open');
  function poner(si) {
    barra.classList.toggle('menu-open', si);
    menu.setAttribute('aria-expanded', String(si)); menu.setAttribute('aria-label', si ? 'Cerrar menú' : 'Abrir menú');
  }
  menu.addEventListener('click', () => poner(!abierto()));
  document.querySelectorAll('#site-links a').forEach(a => a.addEventListener('click', () => poner(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && abierto()) { poner(false); menu.focus(); } });
  document.addEventListener('pointerdown', e => { if (abierto() && !barra.contains(e.target)) poner(false); });

  const alto = () => raiz.style.setProperty('--nav-height', barra.offsetHeight + 'px');
  alto(); if ('ResizeObserver' in window) new ResizeObserver(alto).observe(barra);

  document.querySelectorAll('.film-cover').forEach(b => b.addEventListener('click', () => {
    const caja = b.closest('.film-preview'), video = caja.querySelector('video');
    caja.classList.add('is-playing');
    video.play().then(() => video.focus()).catch(() => caja.classList.remove('is-playing'));
  }));
  const contacto = document.querySelector('.project-contact');
  if (contacto) document.querySelectorAll('input[name="format"]').forEach(i => i.addEventListener('change', () => {
    contacto.href = contacto.href.split('?')[0] + '?text=' + encodeURIComponent('Hola José, me interesa producir ' + i.value + ' con Isonomy. Me gustaría conversar sobre mi proyecto.');
  }));
})();
