/* Halaman depan: jejak penghubung daftar modul + bendera "terakhir dibuka". */
(function () {
  const KEY = 'tdmrc-modul-terakhir';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- bendera terakhir dibuka ---- */
  let lastNo = null;
  try { lastNo = localStorage.getItem(KEY); } catch (e) { /* penyimpanan diblokir */ }
  if (lastNo !== null && /^\d$/.test(lastNo)) {
    const row = document.querySelector('.mod[data-no="' + lastNo + '"]');
    if (row) row.classList.add('is-last');
    const resume = document.querySelector('[data-resume]');
    const title = row && row.querySelector('h4');
    if (resume && title) {
      resume.innerHTML = '';
      const a = document.createElement('a');
      a.href = 'modul/modul-' + lastNo + '.html';
      a.textContent = 'Modul ' + lastNo + ': ' + title.textContent;
      resume.append('Lanjutkan yang terakhir kamu buka: ', a);
    }
  }

  /* ---- jejak seismogram vertikal yang menjalin daftar modul ---- */
  const log = document.querySelector('[data-log]');
  const holder = document.querySelector('[data-trace]');
  if (!log || !holder) return;
  const NS = 'http://www.w3.org/2000/svg';
  const css = getComputedStyle(document.documentElement);
  const col = n => css.getPropertyValue('--t' + n).trim();

  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  function build() {
    holder.innerHTML = '';
    seed = 11;
    const top = log.getBoundingClientRect().top + window.scrollY;
    const height = log.getBoundingClientRect().height;
    const width = holder.getBoundingClientRect().width;
    const cx = width / 2;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    svg.setAttribute('aria-hidden', 'true');
    svg.style.position = 'absolute';
    svg.style.top = '0';

    // pusat tiap modul -> semburan gempa kecil
    const bursts = [...log.querySelectorAll('.mod')].map(m => {
      const r = m.querySelector('.mod-no').getBoundingClientRect();
      return { y: r.top + window.scrollY - top + r.height / 2, stage: +m.dataset.stage };
    });
    const groups = [...log.querySelectorAll('.group')].map(g => ({
      y: g.getBoundingClientRect().top + window.scrollY - top, stage: +g.dataset.stage
    }));
    groups.forEach((g, i) => { g.end = i + 1 < groups.length ? groups[i + 1].y : height; });

    const A = Math.max(10, width * 0.36);
    const paths = [];
    for (const g of groups) {
      let d = '';
      for (let y = g.y; y <= g.end; y += 2) {
        let v = (rnd() - 0.5) * 0.12 + 0.06 * Math.sin(y * 0.05);
        for (const b of bursts) {
          const dy = y - (b.y - 10);
          if (dy > 0 && dy < 90) v += Math.exp(-dy / 22) * Math.sin(dy * 0.55) * 0.9;
        }
        const x = cx + Math.max(-1, Math.min(1, v)) * A;
        d += (d ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
      }
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('class', 'trace-path');
      p.setAttribute('stroke', col(g.stage));
      svg.appendChild(p);
      paths.push(p);
      if (!drawn) {
        const len = p.getTotalLength();
        p.style.strokeDasharray = len;
        p.style.strokeDashoffset = len;
      }
    }
    holder.appendChild(svg);
    return paths;
  }

  let drawn = reduce || !('IntersectionObserver' in window);
  let paths = build();

  function drawOn() {
    if (drawn) return;
    drawn = true;
    let delay = 0;
    for (const p of paths) {
      const len = p.getTotalLength();
      const a = p.animate(
        [{ strokeDashoffset: len }, { strokeDashoffset: 0 }],
        { duration: 1100, delay, easing: 'cubic-bezier(0.77, 0, 0.175, 1)', fill: 'forwards' }
      );
      a.onfinish = () => { p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; a.cancel(); };
      delay += 260;
    }
  }

  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { drawOn(); io.disconnect(); }
    }, { rootMargin: '0px 0px -25% 0px' });
    io.observe(log);
  }

  let rt;
  new ResizeObserver(() => {
    clearTimeout(rt);
    rt = setTimeout(() => { if (drawn) paths = build(); }, 150);
  }).observe(log);
})();
