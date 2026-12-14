/* Peta edukatif seismisitas Indonesia: gempa M5+ sejak 1976 dari katalog USGS (cuplikan di assets/data/seismisitas.js).
   Ukuran titik = magnitudo, warna = kelas kedalaman. Garis: zona subduksi (PB2002) dan Sesar Sumatra (perkiraan). */
(function () {
  const root = document.querySelector('[data-seis]');
  const DATA = window.SEISMISITAS;
  if (!root || !window.L || !DATA) return;

  const DEPTH = [
    { key: 'dangkal', max: 70, color: '#E4572E' },
    { key: 'menengah', max: 300, color: '#A8201A' },
    { key: 'dalam', max: Infinity, color: '#5C0A12' },
  ];
  const VIEWS = {
    indonesia: [[-11.5, 94], [7.5, 141.5]],
    sumatra: [[-6.5, 94], [6.5, 106.8]],
  };
  const BIG = [  // gempa terbesar di cuplikan, diberi nama dalam bahasa Indonesia
    { t: 'Aceh–Andaman, 26 Des 2004', m: 9.1, d: 30, lat: 3.30, lon: 95.98 },
    { t: 'Samudra Hindia (Cekungan Wharton), 11 Apr 2012', m: 8.6, d: 20, lat: 2.33, lon: 93.06 },
    { t: 'Nias–Simeulue, 28 Mar 2005', m: 8.6, d: 30, lat: 2.09, lon: 97.11 },
    { t: 'Bengkulu, 12 Sep 2007', m: 8.4, d: 34, lat: -4.44, lon: 101.37 },
    { t: 'Sumba, 19 Agu 1977', m: 8.3, d: 16, lat: -11.15, lon: 118.39 },
    { t: 'Biak, 17 Feb 1996', m: 8.1, d: 33, lat: -0.89, lon: 136.95 },
  ];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mapEl = root.querySelector('[data-seis-map]');
  const statusEl = root.querySelector('[data-seis-status]');
  const form = root.querySelector('[data-seis-filters]');
  const bigEl = root.querySelector('[data-seis-big]');
  const xsEl = document.querySelector('[data-seis-xs]');

  // data rata: [lat, lon, kedalaman, mag×10, tahun] berulang, urut magnitudo menurun
  const ev = [];
  for (let i = 0; i < DATA.d.length; i += 5) {
    const depth = DATA.d[i + 2];
    ev.push({ lat: DATA.d[i], lon: DATA.d[i + 1], depth, mag: DATA.d[i + 3] / 10, year: DATA.d[i + 4], cls: DEPTH.findIndex(c => depth < c.max) });
  }
  const y0 = DATA.meta.mulai.slice(0, 4), y1 = DATA.meta.sampai.slice(0, 4);
  const radius = m => Math.max(2.2, 3 * Math.pow(1.6, m - 5));
  const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

  let map, layer, started = false;

  function initMap() {
    map = L.map(mapEl, { preferCanvas: true, minZoom: 4, maxZoom: 10, scrollWheelZoom: false, zoomSnap: 0.25 });
    // Esri Ocean Basemap: topografi darat berwarna (DEM) + batimetri laut (GEBCO), tanpa kunci API
    const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Ocean/';
    L.tileLayer(ESRI + 'World_Ocean_Base/MapServer/tile/{z}/{y}/{x}', {
      maxNativeZoom: 10, maxZoom: 10,
      attribution: 'Peta dasar &copy; <a href="https://www.esri.com/">Esri</a>, sumber: GEBCO, NOAA, CHS, OSU, UNH, CSUMB, National Geographic, DeLorme, NAVTEQ · Gempa: <a href="https://earthquake.usgs.gov/">USGS</a> · Batas lempeng: Bird (2003)',
    }).addTo(map);
    map.createPane('labels');
    map.getPane('labels').style.zIndex = 350;
    map.getPane('labels').style.pointerEvents = 'none';
    L.tileLayer(ESRI + 'World_Ocean_Reference/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 10, maxZoom: 10, pane: 'labels' }).addTo(map);

    map.createPane('lines');
    map.getPane('lines').style.zIndex = 380;
    map.getPane('lines').style.pointerEvents = 'none';
    const svgLines = L.svg({ pane: 'lines' });
    DATA.subduksi.forEach(l => {
      L.polyline(l, { pane: 'lines', renderer: svgLines, color: '#FFFFFF', weight: 5, opacity: 0.8, interactive: false }).addTo(map);
      L.polyline(l, { pane: 'lines', renderer: svgLines, color: '#1B2A38', weight: 2.5, interactive: false }).addTo(map);
    });
    L.polyline(DATA.sesarSumatra, { pane: 'lines', renderer: svgLines, color: '#FFFFFF', weight: 5, opacity: 0.8, interactive: false }).addTo(map);
    L.polyline(DATA.sesarSumatra, { pane: 'lines', renderer: svgLines, color: '#1B2A38', weight: 2.5, dashArray: '7 6', interactive: false }).addTo(map);

    layer = L.layerGroup().addTo(map);
    map.on('click focus', () => map.scrollWheelZoom.enable());
    map.on('mouseout blur', () => map.scrollWheelZoom.disable());
    map.fitBounds(VIEWS[form.elements.view.value]);
  }

  function tip(e) {
    return '<strong>M ' + fmt(e.mag) + '</strong> · kedalaman ' + e.depth + ' km<br>Tahun ' + e.year;
  }

  function filtered() {
    const minMag = +form.elements.mag.value;
    const on = DEPTH.map(c => form.elements['d-' + c.key].checked);
    return ev.filter(e => e.mag >= minMag && on[e.cls]);
  }

  function draw() {
    const list = filtered();
    layer.clearLayers();
    // urutan data: besar dulu, sehingga gempa kecil tergambar di atasnya
    for (const e of list) {
      L.circleMarker([e.lat, e.lon], {
        radius: radius(e.mag), color: '#FFFFFF', weight: 0.8, fillColor: DEPTH[e.cls].color, fillOpacity: 0.85,
      }).bindTooltip(tip(e), { className: 'quake-tip', direction: 'top' }).addTo(layer);
    }
    statusEl.textContent = list.length.toLocaleString('id-ID') + ' gempa M ' + form.elements.mag.value + '+ · ' + y0 + '–' + y1;
    drawSection();
  }

  function bigList() {
    bigEl.innerHTML = '';
    for (const b of BIG) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.innerHTML = '<span class="q-mag" style="--dot:' + DEPTH[0].color + '">M ' + fmt(b.m) + '</span><span class="q-where"></span><span class="q-when">kedalaman ' + b.d + ' km</span>';
      btn.querySelector('.q-where').textContent = b.t;
      btn.addEventListener('click', () => {
        if (reduce) map.setView([b.lat, b.lon], 7); else map.flyTo([b.lat, b.lon], 7, { duration: 0.8 });
      });
      li.append(btn);
      bigEl.append(li);
    }
  }

  /* Penampang melintang Jawa: kedalaman terhadap jarak dari palung (gempa di bujur 106–114° BT) */
  function drawSection() {
    if (!xsEl) return;
    const svg = xsEl.querySelector('svg');
    const sum = xsEl.querySelector('[data-seis-xs-sum]');
    const W = 640, H = 340, L0 = 56, R0 = 16, T0 = 18, B0 = 40;
    const latS = -11.5, latN = -3.5, dMax = 700;
    const x = lat => L0 + (lat - latS) / (latN - latS) * (W - L0 - R0);
    const y = d => T0 + d / dMax * (H - T0 - B0);
    // lintang palung di bujur 110° BT, dari garis subduksi PB2002
    let trench = -10;
    let best = Infinity;
    DATA.subduksi.forEach(l => l.forEach(([la, lo]) => { if (la < -8 && la > -12 && Math.abs(lo - 110) < best) { best = Math.abs(lo - 110); trench = la; } }));
    const kmPerDeg = 111.2;
    const minMag = +form.elements.mag.value;
    const on = DEPTH.map(c => form.elements['d-' + c.key].checked);
    const pts = ev.filter(e => e.lon >= 106 && e.lon <= 114 && e.lat >= latS && e.lat <= latN && e.mag >= minMag && on[e.cls]);
    let g = '';
    for (let d = 0; d <= dMax; d += 100) {
      g += `<line x1="${L0}" x2="${W - R0}" y1="${y(d)}" y2="${y(d)}" class="xs-grid"/><text x="${L0 - 8}" y="${y(d) + 4}" class="xs-tick" text-anchor="end">${d}</text>`;
    }
    for (let km = 0; km <= 800; km += 200) {
      const lat = trench + km / kmPerDeg;
      if (lat > latN) break;
      g += `<text x="${x(lat)}" y="${H - B0 + 16}" class="xs-tick" text-anchor="middle">${km}</text>`;
    }
    g += `<text x="${(L0 + W - R0) / 2}" y="${H - 4}" class="xs-axis" text-anchor="middle">jarak dari palung ke arah utara (km)</text>`;
    g += `<text transform="translate(14 ${(T0 + H - B0) / 2}) rotate(-90)" class="xs-axis" text-anchor="middle">kedalaman (km)</text>`;
    // pulau Jawa (kira-kira 8,3°–6,1° LS di bujur 110°) dan palung
    g += `<rect x="${x(-8.3)}" y="${T0 - 10}" width="${x(-6.1) - x(-8.3)}" height="8" rx="2" class="xs-land"/><text x="${(x(-8.3) + x(-6.1)) / 2}" y="${T0 - 13}" class="xs-lab" text-anchor="middle">Pulau Jawa</text>`;
    g += `<path d="M${x(trench) - 6} ${T0 - 10}l6 8 6-8z" class="xs-trench"/><text x="${x(trench)}" y="${T0 - 13}" class="xs-lab" text-anchor="middle">palung</text>`;
    let dots = '';
    for (const e of pts) dots += `<circle cx="${x(e.lat).toFixed(1)}" cy="${y(Math.min(e.depth, dMax)).toFixed(1)}" r="${Math.max(2, radius(e.mag) * 0.8).toFixed(1)}" fill="${DEPTH[e.cls].color}"/>`;
    svg.innerHTML = g + '<g class="xs-dots">' + dots + '</g>';
    const deep = pts.filter(e => e.depth >= 300);
    const far = deep.length ? Math.round(deep.reduce((s, e) => s + (e.lat - trench), 0) / deep.length * kmPerDeg) : 0;
    const shallow = pts.filter(e => e.depth < 70);
    const near = shallow.length ? Math.round(shallow.reduce((s, e) => s + (e.lat - trench), 0) / shallow.length * kmPerDeg) : 0;
    sum.textContent = pts.length
      ? `${pts.length} gempa di penampang ini. Gempa dangkal rata-rata ${near} km dari palung` +
        (deep.length ? `, gempa dalam (300 km atau lebih) rata-rata ${far} km dari palung, di bawah Laut Jawa.` : '.')
      : 'Tidak ada gempa yang cocok dengan pilihan ini.';
  }

  function start() {
    if (started) return;
    started = true;
    initMap();
    bigList();
    draw();
  }

  form.addEventListener('change', e => {
    if (!map) return;
    if (e.target.name === 'view') {
      if (reduce) map.fitBounds(VIEWS[e.target.value]); else map.flyToBounds(VIEWS[e.target.value], { duration: 0.8 });
    } else draw();
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) { start(); io.disconnect(); }
    }, { rootMargin: '400px 0px' });
    io.observe(root);
  } else start();
})();
