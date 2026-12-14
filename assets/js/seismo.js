/* Seismogram sintetis yang terekam langsung di halaman catatan.
   Bukan data nyata: noise + gelombang P dan S buatan. */
(function () {
  const box = document.querySelector('[data-seismo]');
  if (!box) return;
  const canvas = box.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const log = document.querySelector('[data-seismo-log]');
  const btn = document.querySelector('[data-seismo-pause]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const css = getComputedStyle(document.documentElement);
  const INK = css.getPropertyValue('--ink').trim() || '#23272B';
  const P_COL = css.getPropertyValue('--t1').trim() || '#E8457A';
  const S_COL = css.getPropertyValue('--t3').trim() || '#1F6FD1';
  const P_INK = css.getPropertyValue('--t1-ink').trim();
  const S_INK = css.getPropertyValue('--t3-ink').trim();

  const PX_PER_SEC = 70;     // kecepatan "kertas"
  const RATE = 100;          // sampel per detik (seperti HHZ 100 Hz)
  let W = 0, H = 0, dpr = 1;
  let samples = [];          // amplitudo -1..1, terbaru di akhir
  let marks = [];            // {i, type}
  let t = 0;                 // waktu simulasi (detik)
  let nextEvent = 1.6;
  let events = [];
  let running = true;
  let last = 0;
  let raf = 0;

  function resize() {
    const r = box.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  // random yang bisa diulang agar tampilan awal selalu sama
  let seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  function newEvent(at) {
    const sp = 1.6 + rnd() * 1.6;          // selisih S-P (detik)
    const amp = 0.45 + rnd() * 0.5;
    events.push({ p: at, s: at + sp, amp, f: 6 + rnd() * 4, logged: { p: false, s: false } });
  }

  function sampleAt(time) {
    // noise mikroseismik
    let v = 0.035 * Math.sin(time * 2 * Math.PI * 0.23) + 0.03 * Math.sin(time * 2 * Math.PI * 0.41 + 1.3)
          + (rnd() - 0.5) * 0.05;
    for (const e of events) {
      const dp = time - e.p;
      if (dp > 0) {
        const env = Math.exp(-dp * 2.4) * (1 - Math.exp(-dp * 40));
        v += e.amp * 0.42 * env * Math.sin(dp * 2 * Math.PI * e.f);
      }
      const ds = time - e.s;
      if (ds > 0) {
        const env = Math.exp(-ds * 1.1) * (1 - Math.exp(-ds * 18));
        v += e.amp * env * Math.sin(ds * 2 * Math.PI * (e.f * 0.55) + 0.6);
      }
    }
    return Math.max(-1, Math.min(1, v));
  }

  function step(dt) {
    const n = Math.round(dt * RATE);
    for (let k = 0; k < n; k++) {
      t += 1 / RATE;
      if (t >= nextEvent) { newEvent(t + 0.05); nextEvent = t + 6.5 + rnd() * 3.5; }
      samples.push(sampleAt(t));
      for (const e of events) {
        if (!e.logged.p && t >= e.p) { e.logged.p = true; marks.push({ i: samples.length - 1, type: 'P' }); addLog('P', 'impulsif, gerak awal naik', e.p); }
        if (!e.logged.s && t >= e.s) { e.logged.s = true; marks.push({ i: samples.length - 1, type: 'S' }); addLog('S', 'amplitudo terbesar, S−P ' + (e.s - e.p).toFixed(2) + ' s', e.s); }
      }
    }
    const keep = Math.ceil((W / PX_PER_SEC) * RATE) + 10;
    if (samples.length > keep * 2) {
      const cut = samples.length - keep;
      samples = samples.slice(cut);
      marks = marks.map(m => ({ i: m.i - cut, type: m.type })).filter(m => m.i >= 0);
      events = events.filter(e => t - e.s < 20);
    }
  }

  // jam UTC untuk waktu simulasi: t = PREFILL bertepatan dengan saat halaman dibuka
  const PREFILL = 12;
  const loadWall = Date.now();
  function stamp(simT) {
    const d = new Date(loadWall + (simT - PREFILL) * 1000);
    const p = (x, n = 2) => String(x).padStart(n, '0');
    return p(d.getUTCHours()) + ':' + p(d.getUTCMinutes()) + ':' + p(d.getUTCSeconds()) + '.' + p(Math.floor(d.getUTCMilliseconds() / 10));
  }

  function addLog(type, note, simT) {
    if (!log) return;
    const li = document.createElement('li');
    const ph = document.createElement('span');
    ph.className = 'ph ' + (type === 'P' ? 'ph-p' : 'ph-s');
    ph.textContent = type;
    li.append(stamp(simT) + '  ', ph, ' ' + note);
    log.prepend(li);
    while (log.children.length > 3) log.lastChild.remove();
  }

  function draw() {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    const mid = H / 2, amp = H * 0.44;
    const penX = W - 14;
    const step = PX_PER_SEC / RATE;

    // garis waktu tiap detik
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(74,83,92,.55)';
    ctx.strokeStyle = 'rgba(74,83,92,.18)';
    ctx.lineWidth = 1;
    const frac = t % 1;
    for (let s = 0; s < W / PX_PER_SEC + 1; s++) {
      const x = penX - (frac + s) * PX_PER_SEC;
      if (x < 0) break;
      ctx.beginPath(); ctx.moveTo(x, H - 10); ctx.lineTo(x, H - 2); ctx.stroke();
    }

    // penanda fase
    for (const m of marks) {
      const x = penX - (samples.length - 1 - m.i) * step;
      if (x < -20) continue;
      const col = m.type === 'P' ? P_COL : S_COL;
      ctx.strokeStyle = col; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, H - 14); ctx.stroke();
      ctx.fillStyle = m.type === 'P' ? (P_INK || col) : (S_INK || col);
      ctx.font = '600 13px "JetBrains Mono", monospace';
      ctx.fillText(m.type, x + 5, 18);
    }

    // jejak
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.lineJoin = 'round';
    ctx.beginPath();
    const n = samples.length;
    for (let k = n - 1, x = penX; k >= 0 && x >= -2; k--, x -= step) {
      const y = mid - samples[k] * amp;
      if (k === n - 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // pena perekam
    const yPen = n ? mid - samples[n - 1] * amp : mid;
    ctx.strokeStyle = 'rgba(35,39,43,.25)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(penX, 4); ctx.lineTo(penX, H - 4); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(penX, yPen, 3.5, 0, Math.PI * 2); ctx.fill();
  }

  function loop(now) {
    if (!last) last = now;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    draw();
    raf = requestAnimationFrame(loop);
  }

  function setRunning(on) {
    running = on;
    if (btn) {
      btn.setAttribute('aria-pressed', String(!on));
      btn.querySelector('[data-label]').textContent = on ? 'Jeda rekaman' : 'Lanjutkan rekaman';
      btn.querySelector('[data-icon-pause]').style.display = on ? '' : 'none';
      btn.querySelector('[data-icon-play]').style.display = on ? 'none' : '';
    }
    cancelAnimationFrame(raf);
    last = 0;
    if (on) raf = requestAnimationFrame(loop);
  }

  // isi awal: rekaman 12 detik dengan satu gempa sudah terekam
  function prefill() {
    const secs = PREFILL;
    nextEvent = 3.2;
    for (let k = 0; k < secs * RATE; k++) step(1 / RATE);
  }

  resize();
  prefill();
  draw();
  new ResizeObserver(resize).observe(box);

  if (btn) btn.addEventListener('click', () => setRunning(!running));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); last = 0; }
    else if (running) raf = requestAnimationFrame(loop);
  });

  if (reduce.matches) setRunning(false); else setRunning(true);
  reduce.addEventListener?.('change', e => setRunning(!e.matches));
})();
