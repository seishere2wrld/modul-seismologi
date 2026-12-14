/* Penjelasan istilah: disentuh, diklik, atau diarahkan (mouse) -> kotak kecil. Teks diambil dari Kamus kecil (#istilah). */
(function () {
  const terms = document.querySelectorAll('.term[data-term]');
  if (!terms.length) return;
  const tip = document.createElement('div');
  tip.className = 'tip'; tip.id = 'tip-istilah'; tip.setAttribute('role', 'tooltip'); tip.dataset.off = '';
  document.body.appendChild(tip);
  let cur = null, hideT = 0;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  function show(btn) {
    const k = btn.dataset.term, row = document.getElementById('istilah-' + k);
    if (!row) return;
    clearTimeout(hideT);
    if (cur && cur !== btn) cur.setAttribute('aria-expanded', 'false');
    cur = btn; btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-describedby', 'tip-istilah');
    tip.innerHTML = '<b></b><span></span> <a href="#istilah-' + k + '">Kamus</a>';
    tip.querySelector('b').textContent = row.querySelector('dt').textContent;
    tip.querySelector('span').textContent = row.querySelector('dd').textContent;
    const r = btn.getBoundingClientRect(), W = document.documentElement.clientWidth;
    tip.style.left = '0px'; tip.style.top = '0px'; delete tip.dataset.off;
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = Math.min(Math.max(12, r.left + r.width / 2 - tw / 2), W - tw - 12);
    let below = r.bottom + th + 10 < innerHeight || r.top < th + 10;
    let y = below ? r.bottom + 8 : r.top - th - 8;
    tip.style.setProperty('--o', below ? 'top center' : 'bottom center');
    tip.style.left = x + scrollX + 'px'; tip.style.top = y + scrollY + 'px';
  }
  function hide() { if (cur) { cur.setAttribute('aria-expanded', 'false'); cur.removeAttribute('aria-describedby'); } cur = null; tip.dataset.off = ''; }
  terms.forEach(b => {
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', e => { e.stopPropagation(); (cur === b && !fine) ? hide() : show(b); });
    if (fine) {
      b.addEventListener('mouseenter', () => show(b));
      b.addEventListener('mouseleave', () => { hideT = setTimeout(hide, 220); });
    }
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(b); });
    b.addEventListener('blur', () => { hideT = setTimeout(hide, 150); });
  });
  tip.addEventListener('mouseenter', () => clearTimeout(hideT));
  tip.addEventListener('mouseleave', () => { hideT = setTimeout(hide, 220); });
  tip.addEventListener('mousedown', () => clearTimeout(hideT));
  document.addEventListener('click', e => { if (!tip.contains(e.target)) hide(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && cur) { const b = cur; hide(); b.focus(); } });
  addEventListener('resize', hide);
})();
