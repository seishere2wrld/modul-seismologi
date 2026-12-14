/* Laboratorium belajar di halaman depan:
   1) Gelombang P dan S: picu gempa, atur jarak dan kecepatan, partikel bergerak + seismogram tergambar
   2) Seismometer massa-pegas yang bisa diguncang pengguna
   3) Tantangan lokasi gempa: tandai P/S, tarik lingkaran jarak, tebak episenter, dapat skor */
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = getComputedStyle(document.documentElement);
  const css = n => root.getPropertyValue(n).trim();
  const INK = css('--ink') || '#23272B';
  const P_COL = css('--t1-ink') || '#B0245A';
  const S_COL = css('--t3-ink') || '#1556A8';
  const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // gelombang Ricker: pulsa tunggal yang halus
  const ricker = (t, f) => { const a = Math.PI * f * t; const a2 = a * a; return (1 - 2 * a2) * Math.exp(-a2); };

  function fitCanvas(cv) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, W, H };
  }
  function onVisible(el, cb) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(es => cb(es.some(e => e.isIntersecting))).observe(el);
  }
  function setPauseBtn(btn, playing, labels) {
    btn.setAttribute('aria-pressed', String(!playing));
    btn.querySelector('[data-label]').textContent = playing ? labels[0] : labels[1];
    btn.querySelector('[data-icon-pause]').style.display = playing ? '' : 'none';
    btn.querySelector('[data-icon-play]').style.display = playing ? 'none' : '';
  }

  /* =====================================================================
     1. Laboratorium gelombang P dan S
     ===================================================================== */
  const wl = document.querySelector('[data-wlab]');
  if (wl) {
    const cvM = wl.querySelector('[data-wlab-medium]');
    const cvS = wl.querySelector('[data-wlab-seis]');
    const typeForm = wl.querySelector('[data-wlab-type]');
    const go = wl.querySelector('[data-wlab-go]');
    const pauseBtn = wl.querySelector('[data-wlab-pause]');
    const timeIn = wl.querySelector('[data-wlab-time]');
    const clock = wl.querySelector('[data-wlab-clock]');
    const dIn = wl.querySelector('[data-wlab-d]'), dOut = wl.querySelector('[data-wlab-dout]');
    const vIn = wl.querySelector('[data-wlab-v]'), vOut = wl.querySelector('[data-wlab-vout]');
    const rd = k => wl.querySelector('[data-r="' + k + '"]');
    const say = wl.querySelector('[data-wlab-say]');

    const XMAX = 320, TWIN = 110, RATE = 10;   // km yang terlihat, jendela seismogram (s), detik simulasi per detik nyata
    let type = 'ps', D = 120, Vp = 6, t = 0, playing = false, visible = false, started = false, last = 0;
    const Vs = () => Vp / 1.73;
    const tP = () => D / Vp, tS = () => D / Vs();

    // gerak tanah di stasiun (sintetis): P kecil frekuensi tinggi, S besar lebih lambat, plus coda
    function ground(tt, which) {
      let u = 0;
      const a = tt - tP(), b = tt - tS();
      if (which !== 's') {
        u += 0.42 * ricker(a - 0.6, 0.9);
        if (a > 0) u += 0.12 * Math.sin(a * 9.1) * Math.exp(-a * 0.35);
      }
      if (which !== 'p') {
        u += 1.0 * ricker(b - 1, 0.45);
        if (b > 0) u += 0.32 * Math.sin(b * 4.3) * Math.exp(-b * 0.16);
      }
      u += 0.025 * Math.sin(tt * 37.1) * Math.sin(tt * 3.3);   // derau kecil
      return u;
    }

    function drawMedium() {
      const { ctx, W, H } = fitCanvas(cvM);
      ctx.clearRect(0, 0, W, H);
      const L = 34, R = 26, top = 30, bot = H - 26;
      const kx = km => L + km / XMAX * (W - L - R);
      const cols = Math.round(XMAX / (W < 500 ? 12 : 8)), rows = 6;
      const dx = (W - L - R) / cols, dy = (bot - top) / rows;
      // tanah
      ctx.fillStyle = '#EFE8DA'; ctx.fillRect(L - 10, top - 12, W - L - R + 20, bot - top + 24);
      ctx.fillStyle = '#B8A98A'; ctx.fillRect(L - 10, top - 14, W - L - R + 20, 3);
      // partikel
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          const km = c / cols * XMAX;
          let x = kx(km), y = top + r * dy;
          let hp = 0, hs = 0;
          if (type !== 's') { const w = ricker(t - km / Vp - 3.2, 0.11); x -= w * dx * 0.7; hp = Math.abs(w); }
          if (type !== 'p') { const w = ricker(t - km / Vs() - 4, 0.09); y += w * dy * 0.6; hs = Math.abs(w); }
          const hot = Math.max(hp, hs);
          ctx.globalAlpha = 0.3 + 0.7 * Math.min(1, hot * 2);
          ctx.fillStyle = hot > 0.12 ? (hs > hp ? S_COL : P_COL) : INK;
          ctx.beginPath(); ctx.arc(x, y, W < 500 ? 2.2 : 2.8, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      // muka gelombang
      ctx.font = '600 12px "JetBrains Mono", monospace'; ctx.textBaseline = 'top';
      const front = (v, col, lab) => {
        const km = v * t;
        if (km <= 0 || km > XMAX) return;
        const x = kx(km);
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(x, top - 10); ctx.lineTo(x, bot + 10); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = col; ctx.fillText(lab, x + 4, bot + 6);
      };
      if (type !== 'p') front(Vs(), S_COL, 'S');
      if (type !== 's') front(Vp, P_COL, 'P');
      // pusat gempa
      ctx.fillStyle = '#FFCD2B'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
      star(ctx, kx(0), top + rows * dy / 2, 11, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.textBaseline = 'bottom'; ctx.fillText('gempa', 4, top - 16 < 12 ? 12 : top - 16);
      // stasiun
      const xs = kx(D);
      ctx.beginPath(); ctx.moveTo(xs, top - 26); ctx.lineTo(xs + 9, top - 12); ctx.lineTo(xs - 9, top - 12); ctx.closePath();
      ctx.fillStyle = '#FFCD2B'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.textBaseline = 'middle'; ctx.textAlign = xs > W - 110 ? 'right' : 'left';
      ctx.fillText('stasiun · ' + Math.round(D) + ' km', xs + (ctx.textAlign === 'right' ? -14 : 14), top - 19);
      ctx.textAlign = 'left';
    }

    function drawSeis() {
      const { ctx, W, H } = fitCanvas(cvS);
      ctx.clearRect(0, 0, W, H);
      const L = 34, R = 12, mid = H / 2 - 6, amp = H * 0.36;
      const kt = s => L + s / TWIN * (W - L - R);
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#D3E0EA'; ctx.lineWidth = 1;
      ctx.font = '11px "JetBrains Mono", monospace'; ctx.fillStyle = '#5E6873'; ctx.textBaseline = 'top'; ctx.textAlign = 'center';
      for (let s = 0; s <= TWIN; s += 10) {
        ctx.beginPath(); ctx.moveTo(kt(s), 8); ctx.lineTo(kt(s), H - 20); ctx.stroke();
        if (s % 20 === 0 || W > 560) ctx.fillText(s + ' s', kt(s), H - 16);
      }
      ctx.textAlign = 'left';
      // jejak
      const end = Math.min(t, TWIN);
      ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.beginPath();
      const step = TWIN / (W - L - R) / 2;
      for (let s = 0; s <= end; s += step) {
        const y = mid - ground(s, type) * amp;
        s === 0 ? ctx.moveTo(kt(s), y) : ctx.lineTo(kt(s), y);
      }
      ctx.stroke();
      // penanda tiba
      const mark = (ts, col, lab) => {
        if (t < ts || ts > TWIN) return;
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(kt(ts), 8); ctx.lineTo(kt(ts), H - 22); ctx.stroke();
        ctx.fillStyle = col; ctx.font = '600 12px "JetBrains Mono", monospace'; ctx.fillText(lab, kt(ts) + 4, 8);
      };
      if (type !== 's') mark(tP(), P_COL, 'P');
      if (type !== 'p') mark(tS(), S_COL, 'S');
      if (type === 'ps' && t >= tS() && tS() <= TWIN) {
        const y = H - 34;
        ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(kt(tP()), y); ctx.lineTo(kt(tS()), y); ctx.stroke();
        ctx.fillStyle = INK; ctx.font = '600 11px "JetBrains Mono", monospace';
        const lab = 'S−P ' + fmt(tS() - tP()) + ' s';
        const lx = (kt(tP()) + kt(tS())) / 2 - ctx.measureText(lab).width / 2;
        ctx.fillStyle = '#fff'; ctx.fillRect(lx - 3, y - 14, ctx.measureText(lab).width + 6, 13);
        ctx.fillStyle = INK; ctx.fillText(lab, lx, y - 14);
      }
      // kursor waktu
      if (t < TWIN) { ctx.fillStyle = 'rgba(255,205,43,.9)'; ctx.fillRect(kt(end) - 1, 8, 3, H - 28); }
    }

    function readout() {
      const f = Vp * Vs() / (Vp - Vs());
      rd('tp').textContent = t >= tP() ? fmt(tP()) + ' s' : '…';
      rd('ts').textContent = t >= tS() ? fmt(tS()) + ' s' : '…';
      rd('sp').textContent = t >= tS() ? fmt(tS() - tP()) + ' s → ' + Math.round(D) + ' km' : '…';
      clock.textContent = fmt(Math.min(t, TWIN)) + ' s';
      timeIn.value = String(Math.min(t, TWIN));
      if (t >= tS()) say.textContent = 'S tiba ' + fmt(tS() - tP()) + ' detik setelah P. Jarak = S−P × ' + fmt(f) + ' = ' + Math.round(D) + ' km. Geser jarak atau kecepatan, lalu picu lagi.';
    }
    function render() { drawMedium(); drawSeis(); readout(); }

    function loop(now) {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      if (playing && visible) {
        t += dt * RATE;
        if (t >= TWIN) { t = TWIN; playing = false; setPauseBtn(pauseBtn, false, ['Jeda', 'Lanjut']); }
        render();
      }
      requestAnimationFrame(loop);
    }
    function trigger() { t = 0; playing = true; setPauseBtn(pauseBtn, true, ['Jeda', 'Lanjut']); say.textContent = 'Gelombang P berangkat lebih dulu. Perhatikan seismogram di bawah.'; render(); }

    typeForm.addEventListener('change', () => { type = typeForm.elements.wtype.value; render(); });
    go.addEventListener('click', trigger);
    pauseBtn.addEventListener('click', () => {
      if (!playing && t >= TWIN) { trigger(); return; }
      playing = !playing; setPauseBtn(pauseBtn, playing, ['Jeda', 'Lanjut']);
    });
    timeIn.addEventListener('input', () => { playing = false; setPauseBtn(pauseBtn, false, ['Jeda', 'Lanjut']); t = +timeIn.value; render(); });
    dIn.addEventListener('input', () => { D = +dIn.value; dOut.textContent = D + ' km'; render(); });
    vIn.addEventListener('input', () => { Vp = +vIn.value; vOut.textContent = fmt(Vp) + ' km/s'; render(); });
    window.addEventListener('resize', render);
    onVisible(wl, v => {
      visible = v;
      if (v && !started) { started = true; if (!reduce) trigger(); else { t = 45; render(); } }
    });
    setPauseBtn(pauseBtn, false, ['Jeda', 'Lanjut']);
    render();
    requestAnimationFrame(loop);
  }

  function star(ctx, cx, cy, R, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R;
      i ? ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)) : ctx.moveTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
    }
    ctx.closePath();
  }

  /* =====================================================================
     2. Seismometer massa-pegas
     ===================================================================== */
  const sl = document.querySelector('[data-slab]');
  if (sl) {
    const cv = sl.querySelector('[data-slab-cv]');
    const tIn = sl.querySelector('[data-slab-t]'), tOut = sl.querySelector('[data-slab-tout]');
    const zIn = sl.querySelector('[data-slab-z]'), zOut = sl.querySelector('[data-slab-zout]');
    const say = sl.querySelector('[data-slab-say]');
    let T0 = 1, zeta = 0.7;
    // keadaan: g = posisi tanah (px), m = posisi massa (px), turunannya
    let g = 0, gv = 0, m = 0, mv = 0, target = 0, dragging = false, dragY = 0, visible = false, last = 0;
    let shake = null;                       // { kind, t }
    const HIST = 8, FS = 60;                // 8 detik grafik, 60 sampel per detik
    const gHist = new Float32Array(HIST * FS), rHist = new Float32Array(HIST * FS);
    let acc = 0;

    const SHAKES = {
      truk: { dur: 3.5, f: tt => 7 * Math.sin(2 * Math.PI * 9 * tt) * Math.sin(Math.PI * tt / 3.5) },
      dekat: { dur: 6, f: tt => {
        const p = tt > 0.3 ? 10 * Math.sin(2 * Math.PI * 6 * tt) * Math.exp(-(tt - 0.3) * 2.2) : 0;
        const s = tt > 1.6 ? 34 * Math.sin(2 * Math.PI * 2.2 * tt) * Math.exp(-(tt - 1.6) * 0.9) : 0;
        return p + s; } },
      jauh: { dur: 9, f: tt => 30 * Math.sin(2 * Math.PI * 0.45 * tt) * Math.sin(Math.PI * tt / 9) },
    };
    const SAY = {
      truk: 'Getaran truk cepat dan kecil. Massa hampir tidak ikut bergerak, jadi rekaman sangat mirip gerak tanah.',
      dekat: 'Gempa dekat: P kecil dan cepat, lalu S besar. Perhatikan dua bagian itu di grafik.',
      jauh: 'Gempa jauh berayun pelan. Dengan pegas kaku, massa ikut bergerak bersama rangka dan rekamannya mengecil. Coba geser pegas ke lunak.',
    };

    function step(dt) {
      // target tanah: seretan pengguna + guncangan contoh
      let want = dragging ? dragY : target;
      if (shake) {
        shake.t += dt;
        const s = SHAKES[shake.kind];
        if (shake.t > s.dur) shake = null; else want += s.f(shake.t);
      }
      // tanah mengikuti target dengan cepat (pegas kaku), supaya kecepatannya halus
      const ga = 1600 * (want - g) - 70 * gv;
      gv += ga * dt; g += gv * dt;
      // massa: m'' = -w^2 (m - g) - 2 zeta w (m' - g')
      const w = 2 * Math.PI / T0;
      const ma = -w * w * (m - g) - 2 * zeta * w * (mv - gv);
      mv += ma * dt; m += mv * dt;
      if (!dragging && !shake) target *= Math.pow(0.02, dt);
    }

    function draw() {
      const { ctx, W, H } = fitCanvas(cv);
      ctx.clearRect(0, 0, W, H);
      const narrow = W < 560;
      const instW = narrow ? W : Math.min(300, W * 0.36);
      const instH = narrow ? H * 0.52 : H;
      const cx = instW / 2, baseY = instH - 38;
      const G = clamp(g, -60, 60), M = clamp(m, -90, 90);
      // tanah
      ctx.fillStyle = '#EFE8DA'; ctx.fillRect(0, baseY + G + 10, instW, instH);
      ctx.strokeStyle = '#B8A98A'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, baseY + G + 10); ctx.lineTo(instW, baseY + G + 10); ctx.stroke();
      ctx.strokeStyle = '#C9BCA0'; ctx.lineWidth = 1;
      for (let x = -20; x < instW + 20; x += 14) { ctx.beginPath(); ctx.moveTo(x, baseY + G + 22); ctx.lineTo(x + 10, baseY + G + 12); ctx.stroke(); }
      // rangka (ikut tanah)
      const fw = Math.min(150, instW * 0.6), topY = 26 + G, bottom = baseY + G + 10;
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx - fw / 2, bottom); ctx.lineTo(cx - fw / 2, topY); ctx.lineTo(cx + fw / 2, topY); ctx.lineTo(cx + fw / 2, bottom); ctx.stroke();
      ctx.lineCap = 'butt';
      // skala pada rangka (untuk membaca gerak relatif)
      ctx.lineWidth = 1.5;
      for (let i = -3; i <= 3; i++) { const y = (topY + bottom) / 2 + 22 + i * 12; ctx.beginPath(); ctx.moveTo(cx + fw / 2 - 14, y); ctx.lineTo(cx + fw / 2 - (i === 0 ? 2 : 7), y); ctx.stroke(); }
      // massa (posisi mutlak)
      const restY = (topY - G + bottom - G) / 2 + 22;
      const my = restY + M;
      const mw = 58, mh = 38;
      // pegas
      const coils = 12, sx = cx, sy0 = topY + 4, sy1 = my - mh / 2;
      ctx.strokeStyle = '#4A535C'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx, sy0);
      for (let i = 1; i <= coils; i++) { const y = sy0 + (sy1 - sy0) * i / (coils + 1); ctx.lineTo(sx + (i % 2 ? 12 : -12), y); }
      ctx.lineTo(sx, sy1); ctx.stroke();
      // peredam (piston ke alas)
      ctx.strokeStyle = '#8A949E'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, my + mh / 2); ctx.lineTo(cx, bottom - 20); ctx.stroke();
      ctx.fillStyle = '#D3E0EA'; ctx.fillRect(cx - 10, bottom - 30, 20, 20);
      // massa
      ctx.fillStyle = '#FFCD2B'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx - mw / 2, my - mh / 2, mw, mh, 6) : ctx.rect(cx - mw / 2, my - mh / 2, mw, mh); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.font = '600 12px "JetBrains Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('massa', cx, my);
      // jarum penunjuk pada skala
      ctx.strokeStyle = P_COL; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + mw / 2, my); ctx.lineTo(cx + fw / 2 - 4, my); ctx.stroke();
      ctx.textAlign = 'left';
      if (!dragging && Math.abs(g) < 1 && Math.abs(m) < 1) {
        ctx.fillStyle = '#5E6873'; ctx.font = '12px "Atkinson Hyperlegible", sans-serif';
        ctx.fillText(narrow ? '↕ seret untuk mengguncang' : '↕ seret alat ini', 10, 16);
      }

      // grafik
      const gx = narrow ? 0 : instW + 16, gy = narrow ? instH + 8 : 0, gw = W - gx, gh = narrow ? H - instH - 8 : H;
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(gx, gy, gw, gh);
      ctx.strokeStyle = '#D3E0EA'; ctx.lineWidth = 1; ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);
      const gm = gy + gh / 2, sc = gh / 2 / 70;
      ctx.beginPath(); ctx.moveTo(gx, gm); ctx.lineTo(gx + gw, gm); ctx.stroke();
      ctx.fillStyle = '#5E6873'; ctx.font = '11px "JetBrains Mono", monospace'; ctx.textBaseline = 'top';
      ctx.fillText('8 detik terakhir', gx + 8, gy + 6);
      const n = gHist.length;
      const line = (arr, col, lw) => {
        ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
        for (let i = 0; i < n; i++) { const x = gx + i / (n - 1) * gw, y = gm - clamp(arr[i], -70, 70) * sc; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
        ctx.stroke();
      };
      line(gHist, 'rgba(242,107,29,.55)', 3);
      line(rHist, INK, 1.6);
    }

    function loop(now) {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      if (visible) {
        const sub = 8;
        for (let i = 0; i < sub; i++) step(dt / sub);
        acc += dt * FS;
        while (acc >= 1) {
          acc -= 1;
          gHist.copyWithin(0, 1); rHist.copyWithin(0, 1);
          gHist[gHist.length - 1] = -g;            // ke atas = positif
          rHist[rHist.length - 1] = m - g;         // rekaman = gerak massa relatif terhadap rangka (searah gerak tanah untuk getaran cepat)
        }
        draw();
      }
      requestAnimationFrame(loop);
    }

    // seret
    let y0 = 0;
    cv.addEventListener('pointerdown', e => { dragging = true; y0 = e.clientY; dragY = 0; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (dragging) dragY = clamp(e.clientY - y0, -55, 55); });
    const up = () => { if (dragging) { dragging = false; target = dragY; } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); target = e.key === 'ArrowUp' ? -35 : 35; }
    });
    sl.querySelectorAll('[data-shake]').forEach(b => b.addEventListener('click', () => {
      shake = { kind: b.dataset.shake, t: 0 }; say.textContent = SAY[b.dataset.shake];
    }));
    tIn.addEventListener('input', () => { T0 = +tIn.value; tOut.textContent = 'periode ' + fmt(T0, 2).replace(/0$/, '') + ' s'; });
    zIn.addEventListener('input', () => { zeta = +zIn.value; zOut.textContent = fmt(zeta, 2).replace(/0$/, ''); });
    onVisible(sl, v => { visible = v; if (v) draw(); });
    window.addEventListener('resize', draw);
    draw();
    requestAnimationFrame(loop);
  }

  /* =====================================================================
     3. Tantangan lokasi gempa
     ===================================================================== */
  const gm = document.querySelector('[data-game]');
  if (gm) {
    const svg = gm.querySelector('[data-game-map]');
    const layer = gm.querySelector('[data-game-layer]');
    const traces = gm.querySelector('[data-game-traces]');
    const say = gm.querySelector('[data-game-say]');
    const bCheck = gm.querySelector('[data-game-check]');
    const bNext = gm.querySelector('[data-game-next]');
    const roundEl = gm.querySelector('[data-game-round]');
    const totalEl = gm.querySelector('[data-game-total]');
    const steps = [...gm.querySelectorAll('[data-step]')];
    const NS = 'http://www.w3.org/2000/svg';
    const KM = 0.5, VP = 6, VS = 3.5, F = VP * VS / (VP - VS), TW = 70, ROUNDS = 5;
    const SITES = [[90, 80], [300, 60], [520, 90], [80, 320], [300, 350], [530, 310], [190, 200], [420, 210]];
    const COLS = ['--t1', '--t2', '--t3'].map(css);
    const NAMES = ['A', 'B', 'C'];
    let round = 1, total = 0, Q, checked = false, focusPick = null;

    const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) * KM;

    function newQuestion() {
      let sta, quake;
      do {
        const idx = [...SITES.keys()].sort(() => Math.random() - 0.5).slice(0, 3);
        sta = idx.map((i, k) => ({ id: NAMES[k], x: SITES[i][0] + (Math.random() - 0.5) * 40, y: SITES[i][1] + (Math.random() - 0.5) * 30 }));
        const area = Math.abs((sta[1].x - sta[0].x) * (sta[2].y - sta[0].y) - (sta[2].x - sta[0].x) * (sta[1].y - sta[0].y)) / 2;
        if (area < 22000) continue;
        quake = { x: 50 + Math.random() * 500, y: 40 + Math.random() * 320 };
        if (sta.every(s => dist(s, quake) > 20 && dist(s, quake) < 200)) break;
      } while (true);
      sta.forEach((s, i) => {
        s.d = dist(s, quake); s.tp = s.d / VP; s.ts = s.d / VS; s.col = COLS[i];
        s.p = null; s.s = null; s.r = 0; s.seed = Math.random() * 1000;
      });
      Q = { sta, quake, guess: null };
      checked = false;
      bCheck.disabled = true; bNext.hidden = true;
      roundEl.textContent = 'Soal ' + round + ' dari ' + ROUNDS;
      buildTraces(); renderMap(); updateSteps();
      sayHtml('<p>Mulai dari seismogram Stasiun A: klik saat gelombang P mulai, lalu klik saat gelombang S mulai. Garis bisa digeser.</p>');
    }

    function sayHtml(h) { say.innerHTML = h; }

    /* ---------- seismogram dan picking ---------- */
    function wave(s, tt) {
      let seed = Math.floor(tt * 20) * 9301 + s.seed * 49297;
      const n = (Math.sin(seed) * 43758.5453) % 1;
      let a = n * 0.16 + 0.05 * Math.sin(tt * 31);
      const a1 = tt - s.tp, b1 = tt - s.ts;
      if (a1 > 0) a += 0.45 * Math.sin(a1 * 17) * Math.exp(-a1 * 0.5) * Math.min(1, a1 * 4);
      if (b1 > 0) a += 1.0 * Math.sin(b1 * 8.3) * Math.exp(-b1 * 0.2) * Math.min(1, b1 * 3);
      return a;
    }
    const TX = s => 8 + s / TW * 584;
    const XT = x => clamp((x - 8) / 584 * TW, 0, TW);

    function buildTraces() {
      traces.innerHTML = '';
      Q.sta.forEach((s, i) => {
        const li = document.createElement('li');
        li.innerHTML = `<div class="pick-head"><span class="loc-sta" style="--c:${s.col}">Stasiun ${s.id}</span><span class="pick-read" data-read></span></div>`;
        const sv = el('svg', { viewBox: '0 0 600 86', class: 'pick-trace', tabindex: '0', role: 'group',
          'aria-label': `Seismogram stasiun ${s.id}, 0 sampai 70 detik setelah gempa. Klik untuk menandai P lalu S. Dengan papan ketik: panah kiri dan kanan menggeser tanda, Enter berganti antara P dan S.` });
        let ticks = '';
        for (let k = 0; k <= TW; k += 10) ticks += `<line x1="${TX(k)}" x2="${TX(k)}" y1="4" y2="66" class="pk-grid"/><text x="${TX(k)}" y="80" class="pk-tick" text-anchor="middle">${k}</text>`;
        let d = '';
        for (let k = 0; k <= 1400; k++) { const tt = k / 20; d += (k ? 'L' : 'M') + TX(tt).toFixed(1) + ' ' + (35 - wave(s, tt) * 26).toFixed(1); }
        sv.innerHTML = ticks + `<path d="${d}" class="pk-wave"/><g class="pk-marks"></g>`;
        li.append(sv);
        const rr = document.createElement('label');
        rr.className = 'radius-row';
        rr.innerHTML = `<span>Lingkaran ${s.id}</span><input type="range" min="0" max="220" step="1" value="0" aria-label="Jari-jari lingkaran stasiun ${s.id}, km"><output>0 km</output>`;
        li.append(rr);
        traces.append(li);
        s.svgEl = sv; s.li = li; s.rIn = rr.querySelector('input'); s.rOut = rr.querySelector('output');
        s.active = 'p';
        // picking dengan penunjuk
        let drag = null;
        const tAt = e => { const pt = sv.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return XT(pt.matrixTransform(sv.getScreenCTM().inverse()).x); };
        sv.addEventListener('pointerdown', e => {
          if (checked) return;
          const tt = tAt(e);
          if (s.p === null) { s.p = tt; drag = 'p'; }
          else if (s.s === null) { s.s = Math.max(tt, s.p + 0.2); drag = 's'; }
          else drag = Math.abs(tt - s.p) < Math.abs(tt - s.s) ? 'p' : 's';
          s[drag] = drag === 's' ? Math.max(tt, s.p + 0.2) : Math.min(tt, s.s === null ? TW : s.s - 0.2);
          s.active = drag;
          sv.setPointerCapture(e.pointerId);
          updatePick(s);
        });
        sv.addEventListener('pointermove', e => {
          if (!drag) return;
          const tt = tAt(e);
          s[drag] = drag === 's' ? Math.max(tt, s.p + 0.2) : Math.min(tt, s.s === null ? TW : s.s - 0.2);
          updatePick(s);
        });
        const end = () => { drag = null; };
        sv.addEventListener('pointerup', end); sv.addEventListener('pointercancel', end);
        sv.addEventListener('keydown', e => {
          if (checked) return;
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); s.active = s.active === 'p' ? 's' : 'p'; if (s[s.active] === null) s[s.active] = s.active === 'p' ? 5 : (s.p ?? 5) + 5; updatePick(s); return; }
          const dlt = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
          if (!dlt) return;
          e.preventDefault();
          const stepS = e.shiftKey ? 2 : 0.2;
          if (s[s.active] === null) s[s.active] = s.active === 'p' ? 5 : (s.p ?? 5) + 5;
          else s[s.active] = clamp(s[s.active] + dlt * stepS, 0, TW);
          if (s.p !== null && s.s !== null && s.s <= s.p) { if (s.active === 'p') s.p = s.s - 0.2; else s.s = s.p + 0.2; }
          updatePick(s);
        });
        s.rIn.addEventListener('input', () => { if (checked) return; s.r = +s.rIn.value; s.rOut.textContent = s.r + ' km'; renderMap(); updateSteps(); });
        updatePick(s);
      });
    }

    function updatePick(s, reveal) {
      const g = s.svgEl.querySelector('.pk-marks');
      let h = '';
      const m = (tt, cls, lab, extra = '') => `<g class="${cls}${extra}"><line x1="${TX(tt)}" x2="${TX(tt)}" y1="2" y2="68"/><rect x="${TX(tt) - 9}" y="0" width="18" height="15" rx="3"/><text x="${TX(tt)}" y="11" text-anchor="middle">${lab}</text></g>`;
      if (reveal) { h += m(s.tp, 'pk-true', 'P'); h += m(s.ts, 'pk-true', 'S'); }
      if (s.p !== null) h += m(s.p, 'pk-p', 'P', s.active === 'p' ? ' is-on' : '');
      if (s.s !== null) h += m(s.s, 'pk-s', 'S', s.active === 's' ? ' is-on' : '');
      g.innerHTML = h;
      const read = s.li.querySelector('[data-read]');
      if (s.p !== null && s.s !== null) {
        const sp = s.s - s.p;
        read.innerHTML = `S−P <b>${fmt(sp)} s</b> → ≈ <b>${Math.round(sp * F)} km</b>`;
      } else read.textContent = s.p === null ? 'klik awal P' : 'sekarang klik awal S';
      updateSteps();
      if (!checked) hint();
    }

    function hint() {
      const next = Q.sta.find(s => s.p === null || s.s === null);
      if (next) { sayHtml(`<p>Tandai P dan S di seismogram Stasiun ${next.id}. P adalah goyangan kecil pertama yang keluar dari derau; S adalah goyangan besar berikutnya.</p>`); return; }
      const nr = Q.sta.find(s => s.r === 0);
      if (nr) { sayHtml(`<p>Bagus. Sekarang tarik lingkaran: seret dari segitiga Stasiun ${nr.id} di peta sampai jari-jarinya sama dengan jarak bacaanmu, atau pakai penggeser di bawah seismogramnya.</p>`); return; }
      if (!Q.guess) { sayHtml('<p>Tiga lingkaran sudah ada. Klik titik tempat ketiganya paling dekat berpotongan untuk menandai tebakan episenter.</p>'); return; }
      sayHtml('<p>Semua langkah selesai. Tekan <strong>Periksa jawaban</strong>, atau masih boleh memperbaiki.</p>');
    }

    function updateSteps() {
      const s1 = Q.sta.every(s => s.p !== null && s.s !== null);
      const s2 = Q.sta.every(s => s.r > 0);
      const s3 = !!Q.guess;
      [s1, s2, s3].forEach((ok, i) => steps[i].classList.toggle('is-done', ok));
      const cur = !s1 ? 0 : !s2 ? 1 : 2;
      steps.forEach((li, i) => li.classList.toggle('is-now', i === cur && !checked));
      bCheck.disabled = checked || !(s1 && s2 && s3);
    }

    /* ---------- peta ---------- */
    function renderMap(reveal) {
      layer.innerHTML = '';
      Q.sta.forEach(s => {
        if (reveal) layer.append(el('circle', { cx: s.x, cy: s.y, r: s.d / KM, class: 'loc-ring-true', style: `--c:${s.col}` }));
        if (s.r > 0) {
          layer.append(el('circle', { cx: s.x, cy: s.y, r: s.r / KM, class: 'loc-ring', style: `--c:${s.col}` }));
          const lab = el('text', { x: clamp(s.x + s.r / KM * 0.7071 + 4, 6, 548), y: clamp(s.y - s.r / KM * 0.7071 - 4, 16, 394), class: 'ring-lab' }); lab.textContent = s.r + ' km';
          layer.append(lab);
        }
      });
      if (Q.guess) layer.append(el('path', { d: `M${Q.guess.x - 9} ${Q.guess.y - 9}L${Q.guess.x + 9} ${Q.guess.y + 9}M${Q.guess.x + 9} ${Q.guess.y - 9}L${Q.guess.x - 9} ${Q.guess.y + 9}`, class: 'loc-guess' }));
      if (reveal) {
        if (Q.guess) layer.append(el('line', { x1: Q.guess.x, y1: Q.guess.y, x2: Q.quake.x, y2: Q.quake.y, class: 'miss-line' }));
        layer.append(el('path', { d: starPath(Q.quake.x, Q.quake.y, 13, 5.5), class: 'loc-epi' }));
      }
      Q.sta.forEach(s => {
        layer.append(el('circle', { cx: s.x, cy: s.y, r: 20, class: 'sta-hit' }));
        layer.append(el('path', { d: `M${s.x} ${s.y - 11}L${s.x + 10} ${s.y + 7}L${s.x - 10} ${s.y + 7}Z`, class: 'loc-sta-mark', style: `--c:${s.col}` }));
        const t = el('text', { x: s.x + 13, y: s.y + 5, class: 'loc-label' }); t.textContent = s.id; layer.append(t);
      });
    }
    function starPath(cx, cy, R, r) {
      let d = '';
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R; d += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1); }
      return d + 'Z';
    }
    const mapPt = e => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); return { x: clamp(p.x, 0, 600), y: clamp(p.y, 0, 400) }; };
    let ringDrag = null, downAt = null;
    svg.addEventListener('pointerdown', e => {
      if (checked) return;
      const p = mapPt(e);
      // dekat stasiun, atau tepat di tepi lingkaran: tarik lingkaran
      ringDrag = Q.sta.find(s => Math.hypot(p.x - s.x, p.y - s.y) < 24) ||
                 Q.sta.find(s => s.r > 0 && Math.abs(Math.hypot(p.x - s.x, p.y - s.y) - s.r / KM) < 10) || null;
      downAt = p;
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', e => {
      if (!ringDrag || checked) return;
      const p = mapPt(e);
      const r = Math.round(Math.hypot(p.x - ringDrag.x, p.y - ringDrag.y) * KM);
      ringDrag.r = clamp(r, 0, 220); ringDrag.rIn.value = String(ringDrag.r); ringDrag.rOut.textContent = ringDrag.r + ' km';
      renderMap(); updateSteps();
    });
    svg.addEventListener('pointerup', e => {
      if (checked) return;
      const p = mapPt(e);
      if (!ringDrag && downAt && Math.hypot(p.x - downAt.x, p.y - downAt.y) < 8) { Q.guess = p; renderMap(); updateSteps(); }
      if (ringDrag || Q.guess) hint();
      ringDrag = null; downAt = null;
    });
    svg.addEventListener('keydown', e => {
      const mv = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
      if (!mv || checked) return;
      e.preventDefault();
      Q.guess = Q.guess || { x: 300, y: 200 };
      Q.guess = { x: clamp(Q.guess.x + mv[0], 0, 600), y: clamp(Q.guess.y + mv[1], 0, 400) };
      renderMap(); updateSteps(); hint();
    });

    /* ---------- skor ---------- */
    const lin = (err, full, zero) => clamp(1 - (err - full) / (zero - full), 0, 1);
    bCheck.addEventListener('click', () => {
      checked = true;
      const pickErr = Q.sta.map(s => Math.abs((s.s - s.p) - (s.ts - s.tp)));
      const ringErr = Q.sta.map(s => Math.abs(s.r - s.d));
      const epiErr = dist(Q.guess, Q.quake);
      const ptsPick = Math.round(pickErr.reduce((a, e) => a + 10 * lin(e, 0.5, 3), 0));
      const ptsRing = Math.round(ringErr.reduce((a, e) => a + 10 * lin(e, 5, 30), 0));
      const ptsEpi = Math.round(40 * lin(epiErr, 5, 60));
      const score = ptsPick + ptsRing + ptsEpi;
      total += score;
      totalEl.textContent = total;
      Q.sta.forEach(s => { s.active = null; updatePick(s, true); });
      renderMap(true); updateSteps();
      const worstPick = Q.sta[pickErr.indexOf(Math.max(...pickErr))];
      const verdict = score >= 85 ? 'Luar biasa, seperti analis sungguhan.' : score >= 60 ? 'Bagus! Sedikit lagi.' : 'Tidak apa-apa, coba lagi di soal berikutnya.';
      const tips = [];
      if (Math.max(...pickErr) > 1) tips.push(`Bacaan S−P di Stasiun ${worstPick.id} meleset ${fmt(Math.max(...pickErr))} s. Bandingkan tanda kamu dengan tanda abu-abu (jawaban).`);
      if (Math.max(...ringErr) > 15) tips.push('Ada lingkaran yang jauh dari jarak bacaanmu. Ingat: jarak ≈ S−P × 8,4 km.');
      if (epiErr > 20) tips.push('Episenter ada di titik ketiga lingkaran sebenarnya (garis putus-putus) berpotongan.');
      sayHtml(`<p class="fb-score"><b>${score}</b> / 100 · ${verdict}</p>
        <ul class="fb-parts"><li>Bacaan S−P <b>${ptsPick}</b>/30</li><li>Lingkaran jarak <b>${ptsRing}</b>/30</li><li>Episenter <b>${ptsEpi}</b>/40, meleset ${Math.round(epiErr)} km</li></ul>
        ${tips.length ? '<p>' + tips.join(' ') + '</p>' : ''}`);
      bCheck.disabled = true;
      bNext.hidden = false;
      bNext.textContent = round < ROUNDS ? 'Soal berikutnya' : 'Lihat hasil akhir';
      bNext.focus({ preventScroll: true });
    });
    let finished = false;
    bNext.addEventListener('click', () => {
      if (finished) { finished = false; round = 1; total = 0; totalEl.textContent = '0'; newQuestion(); return; }
      if (round < ROUNDS) { round++; newQuestion(); return; }
      const avg = Math.round(total / ROUNDS);
      const title = avg >= 85 ? 'Analis seismik' : avg >= 60 ? 'Asisten analis' : 'Pengamat pemula';
      sayHtml(`<p class="fb-score"><b>${total}</b> / ${ROUNDS * 100}</p><p>Rata-rata ${avg} per soal. Gelar: <strong>${title}</strong>. Mau mengulang dengan soal baru?</p>`);
      bNext.textContent = 'Main lagi';
      finished = true;
    });
    newQuestion();
  }
})();
