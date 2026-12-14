/* Pita foto lapangan: bergerak sendiri (CSS), berhenti saat tidak terlihat, saat tab disembunyikan, atau saat tombol Jeda ditekan.
   Dengan prefers-reduced-motion: tidak bergerak, bisa digeser manual (lihat CSS). */
(function () {
  const root = document.querySelector('[data-fstrip]');
  if (!root) return;
  const btn = root.querySelector('[data-fstrip-pause]');
  const label = btn.querySelector('[data-label]');
  const iP = btn.querySelector('[data-icon-pause]'), iR = btn.querySelector('[data-icon-play]');
  btn.addEventListener('click', () => {
    const paused = root.toggleAttribute('data-paused');
    btn.setAttribute('aria-pressed', String(paused));
    label.textContent = paused ? 'Putar foto' : 'Jeda foto';
    iP.style.display = paused ? 'none' : ''; iR.style.display = paused ? '' : 'none';
  });
  // Kecepatan tetap pelan (sekitar 28 px per detik) agar keterangan sempat dibaca, berapa pun jumlah fotonya.
  const track = root.querySelector('[data-fstrip-track]');
  const SPEED = 28;
  const setSpeed = () => { const half = track.scrollWidth / 2; if (half > 0) track.style.animationDuration = (half / SPEED).toFixed(0) + 's'; };
  setSpeed(); addEventListener('load', setSpeed); addEventListener('resize', setSpeed);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => root.toggleAttribute('data-offscreen', !e.isIntersecting))).observe(root);
  }
  document.addEventListener('visibilitychange', () => root.toggleAttribute('data-offscreen', document.hidden));
})();
