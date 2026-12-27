/* The Lawyerist: buscar, filtrar y ver los videos sin salir de la página */
(() => {
  const casa = document.querySelector('.casa-lawyerist:not(.casa-vuelta)'), dato = document.getElementById('video-catalog'); if (!casa || !dato) return;
  const $ = s => casa.querySelector(s), $$ = s => [...casa.querySelectorAll(s)], CAT = JSON.parse(dato.textContent), visor = $('.visor'), video = visor.querySelector('video'), busca = $('#video-search'), cuenta = $('#video-results');
  const llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let tema = 'Todos', antes = null, elegido = null;
  function abrir(id, escribe = true, desde = null) {
    const v = CAT.find(x => x.id === id); if (!v) return false;
    visor.querySelector('h2').textContent = v.title; visor.querySelector('.visor-q').textContent = v.que; visor.querySelector('.visor-m').textContent = v.year + ' · ' + v.dura; visor.querySelector('.visor-f').hidden = true; visor.querySelector('.visor-f a').href = v.src;
    const n = CAT[(CAT.indexOf(v) + 1) % CAT.length], s = visor.querySelector('.sigue'); s.textContent = 'Siguiente: ' + n.title; s.href = '/the-lawyerist/#video-' + n.id; s.dataset.abrir = n.id; visor.querySelector('.comparte').textContent = 'Compartir'; visor.scrollTop = 0;
    visor.style.setProperty('--r', v.r); visor.classList.toggle('es-ancho', v.r >= 1); video.poster = v.portada || v.mini;
    video.src = v.src; video.setAttribute('aria-label', v.title); elegido = v; if (!visor.open) { antes = desde; if (desde) desde.focus({ preventScroll: true }); visor.showModal(); } video.play().catch(() => {});
    if (escribe) history.replaceState(history.state, '', '/the-lawyerist/#video-' + id); return true;
  }
  visor.addEventListener('close', () => { video.pause(); video.removeAttribute('src'); video.load(); if (/^#video-/.test(location.hash)) history.replaceState(history.state, '', '/the-lawyerist/'); if (antes && antes.focus) antes.focus({ preventScroll: true }); });
  // compartir: el menú del teléfono; en la computadora se copia el enlace
  visor.querySelector('.comparte').addEventListener('click', async e => {
    const b = e.currentTarget, url = location.origin + '/the-lawyerist/' + elegido.id + '/';   // esa dirección trae la tarjeta del video
    try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: elegido.title + ' · The Lawyerist', url }); else { await navigator.clipboard.writeText(url); b.textContent = 'Enlace copiado'; setTimeout(() => { b.textContent = 'Compartir'; }, 2400); } } catch (x) { if (x.name !== 'AbortError') b.textContent = 'No se pudo copiar'; }
  });
  video.addEventListener('error', () => { if (visor.open && video.getAttribute('src')) visor.querySelector('.visor-f').hidden = false; });
  visor.querySelector('.cierra-v').addEventListener('click', () => visor.close());
  visor.addEventListener('click', e => { if (e.target === visor || e.target.classList.contains('visor-c')) visor.close(); });
  casa.addEventListener('click', e => { const a = e.target.closest('[data-abrir]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); abrir(a.dataset.abrir, true, a.matches('a') ? a : a.querySelector('a')); });
  function filtrar() {
    const q = llano(busca.value.trim()).split(/\s+/).filter(Boolean); let n = 0;
    $$('.tira li').forEach(li => { const t = llano(li.textContent + ' ' + li.dataset.tema), si = (tema === 'Todos' || li.dataset.tema === tema) && q.every(p => t.includes(p)); li.hidden = !si; n += si; });
    $('.nada').hidden = n > 0; cuenta.textContent = n + (n === 1 ? ' video' : ' videos'); $$('.temas button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tema === tema)));
  }
  busca.addEventListener('input', filtrar); $$('.temas button').forEach(b => b.addEventListener('click', () => { tema = b.dataset.tema; filtrar(); })); $('.limpia').addEventListener('click', () => { tema = 'Todos'; busca.value = ''; filtrar(); busca.focus(); });
  const mira = () => { const m = location.pathname === '/the-lawyerist/' && /^#video-(.+)/.exec(location.hash); if (m) abrir(decodeURIComponent(m[1]), false); }; addEventListener('hashchange', mira); mira();
})();
