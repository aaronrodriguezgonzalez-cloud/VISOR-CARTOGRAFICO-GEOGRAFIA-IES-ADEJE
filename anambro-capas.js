/* ANAMBRO · Capas temáticas
   Una capa por tema (esclavitud, azúcar, vino, ganado, orchilla, pesca…), al estilo de la de vegetación: todas las menciones
   de todas las fuentes, ordenadas en apartados (qué se hace) y rasgos (quién o qué), con los precios que dan los documentos
   pasados a jornales de oficial y su lugar en el mapa cuando el documento lo nombra. Cada documento se abre en su capa. */
(function () {
  'use strict';
  if (window.__anambroCapas || typeof L === 'undefined' || typeof map === 'undefined') return;
  window.__anambroCapas = true;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const V = window.ANV || '20261225d';
  const FU = { ACU: ['🏛️', 'data-ac-go', 'Actas del Cabildo'], DAT: ['📜', 'data-dt-go', 'Datas'], PRO: ['✒️', 'data-pn-go', 'Escrituras'], TES: ['⚱️', 'data-tg-go', 'Testamentos'], DOC: ['⚖️', 'data-do-go', 'Procesos y documentos'], CON: ['⚔️', 'data-cq-go', 'Crónicas'], FV: ['🏜️', 'data-fv-go', 'Actas de Fuerteventura'] };
  const nn = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const num = (x) => Math.round(x).toLocaleString('es-ES');
  let DB = null, loading = null, layer = null;
  const st = { capa: '', ap: '', ras: '', fu: '', dec: '', q: '' };

  function load() {
    if (DB) return Promise.resolve();
    if (!loading) loading = fetch('capas-tematicas.json?v=' + V).then((r) => r.json()).then((d) => {
      DB = d; DB.C = {}; d.capas.forEach((c) => { DB.C[c.k] = c; c.A = {}; c.apartados.forEach((a) => { c.A[a.k] = a; }); c.R = {}; c.rasgos.forEach((r) => { c.R[r.k] = r; }); });
    });
    return loading;
  }
  const dec = (m) => (m[2] || '').slice(0, 3) + '0';
  const pasa = (m) => m[3] === st.capa && (!st.ap || m[4].includes(st.ap)) && (!st.ras || m[5].includes(st.ras)) && (!st.fu || m[1] === st.fu) && (!st.dec || dec(m) === st.dec) && (!st.q || nn(m[6] + ' ' + m[0]).includes(st.q));
  const fe = (m) => (m[2] || '').slice(0, 10).split('-').reverse().join('/').replace(/^00\//, '').replace(/^00\//, '');

  function filtros() {
    const ff = $('capasFu'), fd = $('capasDec'); if (!ff || !fd) return;
    const M = DB.m.filter((m) => m[3] === st.capa);
    ff.innerHTML = '<option value="">Fuente: todas</option>' + Object.keys(FU).filter((f) => M.some((m) => m[1] === f)).map((f) => '<option value="' + f + '"' + (st.fu === f ? ' selected' : '') + '>' + FU[f][0] + ' ' + FU[f][2] + ' (' + M.filter((m) => m[1] === f).length + ')</option>').join('');
    const ds = [...new Set(M.map(dec).filter((x) => /^\d{4}$/.test(x)))].sort();
    fd.innerHTML = '<option value="">Década: todas</option>' + ds.map((x) => '<option value="' + x + '"' + (st.dec === x ? ' selected' : '') + '>' + x + 's (' + M.filter((m) => dec(m) === x).length + ')</option>').join('');
    ff.disabled = fd.disabled = !st.capa;
  }

  function pintar(M, C, ajustar) {
    if (!layer) layer = L.layerGroup();
    layer.clearLayers(); if (!map.hasLayer(layer)) layer.addTo(map);
    const ll = [], vis = new Map();
    M.forEach((m) => (m[7] || []).forEach(([la, lo, n]) => {
      const k = la + ',' + lo; if (!vis.has(k)) vis.set(k, { la, lo, n, M: [] }); vis.get(k).M.push(m);
    }));
    vis.forEach((p) => {
      const mk = L.marker([p.la, p.lo], { icon: L.divIcon({ className: 'anCpPt', html: '<span style="border-color:' + C.c + '">' + C.i + (p.M.length > 1 ? '<b style="background:' + C.c + '">' + p.M.length + '</b>' : '') + '</span>', iconSize: [26, 26], iconAnchor: [13, 13] }), zIndexOffset: 860 });
      mk.bindTooltip('<b>' + esc(p.n) + '</b><br>' + esc(C.n) + ' · ' + p.M.length + (p.M.length === 1 ? ' mención' : ' menciones'), { direction: 'top' });
      mk.on('click', () => {
        const h = '<div class="anCpPop"><b>' + C.i + ' ' + esc(p.n) + '</b>' + p.M.slice(0, 12).map((m) => '<div class="anCpPopM"><button type="button" class="anAcChip" ' + FU[m[1]][1] + '="' + esc(m[0]) + '">' + FU[m[1]][0] + ' ' + esc(m[0]) + (m[2] ? ' · ' + esc(m[2].slice(0, 4)) : '') + '</button><br><small>' + esc(m[6]) + '</small></div>').join('') + (p.M.length > 12 ? '<small>… y ' + (p.M.length - 12) + ' más en la lista.</small>' : '') + '</div>';
        L.popup({ maxWidth: 340, maxHeight: 320 }).setLatLng([p.la, p.lo]).setContent(h).openOn(map);
      });
      mk.addTo(layer); ll.push([p.la, p.lo]);
    });
    if (ajustar && ll.length) { try { map.fitBounds(L.latLngBounds(ll).pad(0.2), { maxZoom: 13, animate: true }); } catch (e) { } }
  }
  function limpiar() { if (layer) layer.clearLayers(); }

  function item(m, C) {
    const F = FU[m[1]];
    return '<li><button type="button" class="anAcChip" ' + F[1] + '="' + esc(m[0]) + '">' + F[0] + ' ' + esc(m[0]) + (m[2] ? ' · ' + esc(fe(m)) : '') + '</button>' + (m[7] && m[7].length ? ' <span title="' + esc(m[7].map((p) => p[2]).join(' · ')) + '">📍</span>' : '') +
      (m[8] ? ' <span class="anCpPrecio" title="precio de una unidad">' + num(m[8][0]) + ' mrs ' + esc(m[8][1]) + ' · ' + ((m[8][0] / DB.jornal) >= 10 ? Math.round(m[8][0] / DB.jornal) : (m[8][0] / DB.jornal).toFixed(1)) + ' jornales</span>' : '') +
      ' ' + m[4].map((a) => '<span class="anCpTag">' + esc((C.A[a] || {}).n || a) + '</span>').join(' ') + (m[5].length ? ' ' + m[5].map((r) => '<span class="anCpTag r">' + esc((C.R[r] || {}).n || r) + '</span>').join(' ') : '') + '<br><small>' + esc(m[6]) + '</small></li>';
  }
  function cajaPrecios(C) {
    if (!C.precios || !C.precios.length) return '';
    const j = DB.jornal, f = (x) => num(x.med) + ' mrs · ' + (x.jor >= 10 ? Math.round(x.jor) : x.jor) + (x.jor === 1 ? ' jornal' : ' jornales');
    return C.precios.map((P, ix) => {
      let h = '<details class="anCpPre"' + (ix === 0 ? '' : '') + '><summary>💰 ' + esc(P.unidad) + ': mediana ' + f(P.todo) + ' <small>(' + P.todo.n + ' precios)</small></summary>';
      const meses = P.todo.jor / 25;
      h += '<small>Va de ' + num(P.todo.min) + ' a ' + num(P.todo.max) + ' maravedís. Un oficial ganaba unos ' + j + ' maravedís al día: la mediana equivale a ' + (P.todo.jor >= 10 ? Math.round(P.todo.jor) : P.todo.jor) + ' jornales' + (meses >= 1 ? ', unos ' + (meses >= 3 ? Math.round(meses) : meses.toFixed(1)) + ' meses de trabajo (a 25 días al mes)' : '') + '.</small>';
      if (P.decadas && P.decadas.length) h += '<table class="anCpTab"><tr><th>Década</th><th>n.º</th><th>Mediana</th><th>Jornales</th></tr>' + P.decadas.map((d) => '<tr><td>' + d.d + 's</td><td>' + d.n + '</td><td>' + num(d.med) + ' mrs</td><td>' + (d.jor >= 10 ? Math.round(d.jor) : d.jor) + '</td></tr>').join('') + '</table>';
      if (P.rasgos && P.rasgos.length) h += '<table class="anCpTab"><tr><th>Según el documento</th><th>n.º</th><th>Mediana</th><th>Jornales</th></tr>' + P.rasgos.sort((a, b) => b.n - a.n).map((d) => '<tr><td>' + esc((C.R[d.k] || {}).n || d.k) + '</td><td>' + d.n + '</td><td>' + num(d.med) + ' mrs</td><td>' + (d.jor >= 10 ? Math.round(d.jor) : d.jor) + '</td></tr>').join('') + '</table>';
      if (P.ej && P.ej.length) h += '<small>Extremos:</small><ul class="anCpEj">' + P.ej.map((e) => '<li><button type="button" class="anAcChip" ' + FU[e.src || 'PRO'][1] + '="' + esc(e.i) + '">' + FU[e.src || 'PRO'][0] + ' ' + esc(e.i) + ' · ' + esc((e.fe || '').slice(0, 4)) + '</button> ' + num(e.mrs) + ' mrs: <small>' + esc(e.txt) + '</small></li>').join('') + '</ul>';
      return h + '</details>';
    }).join('') + (C.nota ? '<small class="anCpNota">' + esc(C.nota) + '</small>' : '');
  }
  function render(ajustar) {
    const box = $('capasBody'); if (!box || !DB) return;
    filtros();
    let h = '';
    if (!st.capa) {
      h += '<small class="anCpNota">Elige una capa. Cada una reúne todas las fuentes sobre su tema.</small><div class="anCpGrid">' + DB.capas.map((c) => '<button type="button" class="anCpCard" data-cp-capa="' + c.k + '" style="border-left-color:' + c.c + '"><b>' + c.i + ' ' + esc(c.n) + '</b><span style="background:' + c.c + '">' + c.total + '</span></button>').join('') + '</div>';
      limpiar(); box.innerHTML = h; return;
    }
    const C = DB.C[st.capa], M = DB.m.filter(pasa).sort((a, b) => (a[2] || '9').localeCompare(b[2] || '9'));
    const ca = {}, cr = {}; DB.m.filter((m) => m[3] === st.capa && (!st.fu || m[1] === st.fu) && (!st.dec || dec(m) === st.dec) && (!st.q || nn(m[6] + ' ' + m[0]).includes(st.q))).forEach((m) => { if (!st.ras || m[5].includes(st.ras)) m[4].forEach((a) => { ca[a] = (ca[a] || 0) + 1; }); if (!st.ap || m[4].includes(st.ap)) m[5].forEach((r) => { cr[r] = (cr[r] || 0) + 1; }); });
    h += '<button type="button" class="anRcVolver" data-cp-volver>← Todas las capas</button>';
    h += '<div class="anRcTit"><b>' + C.i + ' ' + esc(C.n) + '</b> <small>' + M.length + (M.length === C.total ? '' : ' de ' + C.total) + ' menciones en ' + new Set(M.map((m) => m[0])).size + ' documentos · ' + M.filter((m) => m[7] && m[7].length).length + ' en el mapa</small></div>';
    h += '<div class="anRcIntro">' + esc(C.intro) + '</div>';
    h += cajaPrecios(C);
    h += '<div class="anRcCat">Qué dicen los documentos</div><div class="anCpGrid">' + C.apartados.filter((a) => ca[a.k] || st.ap === a.k).map((a) => '<button type="button" class="anCpCard' + (st.ap === a.k ? ' on' : '') + '" data-cp-ap="' + a.k + '" title="' + esc(a.d) + '" style="border-left-color:' + C.c + '"><b>' + esc(a.n) + '</b><span style="background:' + C.c + '">' + (ca[a.k] || 0) + '</span></button>').join('') + '</div>';
    if (C.rasgos.length) h += '<div class="anRcCat">Quiénes o qué</div><div class="anCpRas">' + C.rasgos.filter((r) => cr[r.k] || st.ras === r.k).map((r) => '<button type="button" class="anCpTag r' + (st.ras === r.k ? ' on' : '') + '" data-cp-ras="' + r.k + '">' + esc(r.n) + ' · ' + (cr[r.k] || 0) + '</button>').join(' ') + '</div>';
    if (st.ap && C.A[st.ap] && C.A[st.ap].d) h += '<small class="anCpNota">' + esc(C.A[st.ap].d) + '</small>';
    h += '<ol class="anRcDocs">' + M.slice(0, 400).map((m) => item(m, C)).join('') + '</ol>' + (M.length > 400 ? '<small>Se muestran las 400 primeras por fecha; afina con los filtros o la búsqueda.</small>' : '');
    if (!M.length) h += '<small>Ninguna mención coincide con el filtro.</small>';
    box.innerHTML = h;
    pintar(M, C, ajustar);
  }
  function abrir() { load().then(() => render(true)); }

  document.addEventListener('click', (e) => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    let b;
    if ((b = t.closest('[data-cp-capa]'))) { Object.assign(st, { capa: b.dataset.cpCapa, ap: '', ras: '', fu: '', dec: '' }); render(true); $('capasBody').scrollTop = 0; return; }
    if (t.closest('[data-cp-volver]')) { Object.assign(st, { capa: '', ap: '', ras: '', fu: '', dec: '' }); render(false); return; }
    if ((b = t.closest('[data-cp-ap]'))) { st.ap = st.ap === b.dataset.cpAp ? '' : b.dataset.cpAp; render(true); return; }
    if ((b = t.closest('[data-cp-ras]'))) { st.ras = st.ras === b.dataset.cpRas ? '' : b.dataset.cpRas; render(true); return; }
    if (t.closest('[data-anwin-open="capasW"]')) setTimeout(abrir, 30);
  }, true);
  document.addEventListener('change', (e) => {
    if (e.target.id === 'capasFu') { st.fu = e.target.value; render(true); }
    if (e.target.id === 'capasDec') { st.dec = e.target.value; render(true); }
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'capasQ') { st.q = nn(e.target.value).trim(); if (DB && st.capa) render(false); } });
  setTimeout(() => { try { const w = window.AnWin.all().get('capasW'); if (w) new MutationObserver(() => { if (w.el.hidden) limpiar(); else abrir(); }).observe(w.el, { attributes: true, attributeFilter: ['hidden'] }); } catch (e) { } }, 1500);
  window.AnCapas = { load, abrir, data: () => DB, ir: (k) => load().then(() => { Object.assign(st, { capa: k, ap: '', ras: '', fu: '', dec: '' }); render(true); }) };
  const css = document.createElement('style');
  css.textContent = `
  .anCpNota{display:block;color:#56636b;margin:4px 0 6px}
  .anCpGrid{display:grid;grid-template-columns:1fr 1fr;gap:5px}
  .anCpCard{display:flex;justify-content:space-between;align-items:center;gap:6px;text-align:left;border:1px solid #d9d3cc;border-left:4px solid #777;border-radius:8px;background:#fbf9f7;padding:6px 8px;cursor:pointer;font-size:12.5px;line-height:1.3} .anCpCard:hover{background:#f3eee8} .anCpCard.on{background:#efe6dc;box-shadow:inset 0 0 0 1px #0003} .anCpCard span{color:#fff;border-radius:10px;padding:0 7px;font-size:11px}
  .anCpRas{margin:2px 0 6px} .anCpTag{display:inline-block;font-size:10.5px;padding:1px 7px;margin:1px 0;border:1px solid #b9a99a;border-radius:10px;background:#fff;color:#5a4637} .anCpTag.r{border-color:#8aa0b4;color:#2f4a63} button.anCpTag{cursor:pointer} .anCpTag.on{background:#2f4a63;color:#fff}
  .anCpPrecio{display:inline-block;font-size:10.5px;padding:1px 6px;border-radius:10px;background:#fff4d6;border:1px solid #e0c16b;color:#6b5210}
  .anCpPre{margin:6px 0;border:1px solid #e0c16b;border-radius:8px;background:#fffbef;padding:5px 8px;font-size:12.5px} .anCpPre summary{cursor:pointer}
  .anCpTab{border-collapse:collapse;margin:5px 0;font-size:11.5px;width:100%} .anCpTab th,.anCpTab td{border-bottom:1px solid #eadfba;padding:2px 4px;text-align:left} .anCpTab th{color:#6b5210}
  .anCpEj{margin:3px 0 3px 14px;padding:0;font-size:11.5px}
  .anCpPt span{display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:#fff;border:2px solid #555;box-shadow:0 1px 4px #0006;font-size:13px;position:relative} .anCpPt b{position:absolute;right:-7px;top:-7px;color:#fff;border-radius:9px;font:700 9.5px system-ui,sans-serif;padding:1px 4px}
  .anCpPop{font-size:12px} .anCpPopM{margin:5px 0;border-top:1px solid #e3e8e0;padding-top:4px}
  `;
  document.head.appendChild(css);
})();
