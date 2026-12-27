/* The Lawyerist: buscar, filtrar y ver los videos sin salir de la página */
(() => {
  const casa = document.querySelector('.casa-lawyerist:not(.casa-vuelta)'), dato = document.getElementById('video-catalog'); if (!casa || !dato) return;
  const $ = s => casa.querySelector(s), $$ = s => [...casa.querySelectorAll(s)], CAT = JSON.parse(dato.textContent), visor = $('.visor'), video = visor.querySelector('video'), busca = $('#video-search'), cuenta = $('#video-results');
  const llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let tema = 'Todos', antes = null;
  function abrir(id, escribe = true, desde = null) {
    const v = CAT.find(x => x.id === id); if (!v) return false;
    visor.querySelector('h2').textContent = v.title; visor.querySelector('.visor-q').textContent = v.que; visor.querySelector('.visor-m').textContent = v.year + ' · ' + v.dura; visor.querySelector('.enlace').href = v.src;
    video.src = v.src; video.setAttribute('aria-label', v.title); if (!visor.open) { antes = desde; if (desde) desde.focus({ preventScroll: true }); visor.showModal(); } video.play().catch(() => {});
    if (escribe) history.replaceState(history.state, '', '/the-lawyerist/#video-' + id); return true;
  }
  visor.addEventListener('close', () => { video.pause(); video.removeAttribute('src'); video.load(); if (/^#video-/.test(location.hash)) history.replaceState(history.state, '', '/the-lawyerist/'); if (antes && antes.focus) antes.focus({ preventScroll: true }); });
  visor.querySelector('.cierra-v').addEventListener('click', () => visor.close());
  visor.addEventListener('click', e => { if (e.target === visor || e.target.classList.contains('visor-c')) visor.close(); });
  casa.addEventListener('click', e => { const a = e.target.closest('[data-abrir]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); abrir(a.dataset.abrir, true, a); });
  function filtrar() {
    const q = llano(busca.value.trim()).split(/\s+/).filter(Boolean); let n = 0;
    $$('.tira li').forEach(li => { const t = llano(li.textContent + ' ' + li.dataset.tema), si = (tema === 'Todos' || li.dataset.tema === tema) && q.every(p => t.includes(p)); li.hidden = !si; n += si; });
    $('.nada').hidden = n > 0; cuenta.textContent = n + (n === 1 ? ' video' : ' videos'); $$('.temas button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tema === tema)));
  }
  busca.addEventListener('input', filtrar); $$('.temas button').forEach(b => b.addEventListener('click', () => { tema = b.dataset.tema; filtrar(); })); $('.limpia').addEventListener('click', () => { tema = 'Todos'; busca.value = ''; filtrar(); busca.focus(); });
  const mira = () => { const m = location.pathname === '/the-lawyerist/' && /^#video-(.+)/.exec(location.hash); if (m) abrir(decodeURIComponent(m[1]), false); }; addEventListener('hashchange', mira); mira();
})();
