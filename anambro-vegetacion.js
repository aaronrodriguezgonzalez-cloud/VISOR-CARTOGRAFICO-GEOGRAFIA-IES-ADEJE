/* ANAMBRO · Vegetación de las islas y sus usos
   Todas las menciones a plantas y formaciones vegetales en todas las fuentes (actas, datas, escrituras, testamentos,
   procesos y crónicas): una ficha por especie y por formación, con los usos que dicen los documentos y su lugar en el mapa
   cuando el documento lo nombra. Cada documento se abre en su capa y desde su ficha se llega a la edición original. */
(function () {
  'use strict';
  if (window.__anambroVegetacion || typeof L === 'undefined' || typeof map === 'undefined') return;
  window.__anambroVegetacion = true;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const V = window.ANV || '20261224z';
  const FU = { ACU: ['🏛️', 'data-ac-go', 'Actas del Cabildo'], DAT: ['📜', 'data-dt-go', 'Datas'], PRO: ['✒️', 'data-pn-go', 'Escrituras'], TES: ['⚱️', 'data-tg-go', 'Testamentos'], DOC: ['⚖️', 'data-do-go', 'Procesos y documentos'], CON: ['⚔️', 'data-cq-go', 'Crónicas'], FV: ['🏜️', 'data-fv-go', 'Actas de Fuerteventura'] };
  const nn = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  let DB = null, loading = null, layer = null, sel = '';
  const st = { tipo: '', uso: '', fu: '', q: '' };

  function load() {
    if (DB) return Promise.resolve();
    if (!loading) loading = fetch('vegetacion.json?v=' + V).then((r) => r.json()).then((d) => {
      DB = d; DB.E = {}; d.esp.forEach((e) => { DB.E[e.k] = e; }); DB.U = {}; d.usos.forEach((u) => { DB.U[u.k] = u.n; });
      const fs = $('vegetacionUso'), ff = $('vegetacionFu');
      if (fs) fs.innerHTML = '<option value="">Uso: todos</option>' + d.usos.map((u) => '<option value="' + u.k + '">' + esc(u.n) + ' (' + d.m.filter((m) => m[4].includes(u.k)).length + ')</option>').join('');
      if (ff) ff.innerHTML = '<option value="">Fuente: todas</option>' + Object.keys(FU).filter((f) => d.m.some((m) => m[1] === f)).map((f) => '<option value="' + f + '">' + FU[f][0] + ' ' + FU[f][2] + ' (' + d.m.filter((m) => m[1] === f).length + ')</option>').join('');
    });
    return loading;
  }
  const pasa = (m) => (!st.uso || m[4].includes(st.uso)) && (!st.fu || m[1] === st.fu) && (!st.tipo || DB.E[m[3]].t === st.tipo) && (!st.q || nn(DB.E[m[3]].n + ' ' + m[5] + ' ' + m[0]).includes(st.q));
  const fe = (m) => (m[2] || '').slice(0, 10).split('-').reverse().join('/').replace(/^00\//, '').replace(/^00\//, '');

  function pintar(M, ajustar) {
    if (!layer) layer = L.layerGroup();
    layer.clearLayers(); if (!map.hasLayer(layer)) layer.addTo(map);
    const ll = [], vis = new Map();
    M.forEach((m) => (m[6] || []).forEach(([la, lo, n]) => {
      const k = la + ',' + lo; if (!vis.has(k)) vis.set(k, { la, lo, n, M: [] }); vis.get(k).M.push(m);
    }));
    vis.forEach((p) => {
      const esp = [...new Set(p.M.map((m) => DB.E[m[3]].n.split(' (')[0]))];
      const mk = L.marker([p.la, p.lo], { icon: L.divIcon({ className: 'anVgPt', html: '<span>🌿' + (p.M.length > 1 ? '<b>' + p.M.length + '</b>' : '') + '</span>', iconSize: [26, 26], iconAnchor: [13, 13] }), zIndexOffset: 850 });
      mk.bindTooltip('<b>' + esc(p.n) + '</b><br>' + esc(esp.slice(0, 6).join(', ')) + ' · ' + p.M.length + (p.M.length === 1 ? ' mención' : ' menciones'), { direction: 'top' });
      mk.on('click', () => {
        const h = '<div class="anVgPop"><b>🌿 ' + esc(p.n) + '</b>' + p.M.slice(0, 12).map((m) => '<div class="anVgPopM"><button type="button" class="anAcChip" ' + FU[m[1]][1] + '="' + esc(m[0]) + '">' + FU[m[1]][0] + ' ' + esc(m[0]) + (m[2] ? ' · ' + esc(m[2].slice(0, 4)) : '') + '</button> <b>' + esc(DB.E[m[3]].n.split(' (')[0]) + '</b><br><small>' + esc(m[5]) + '</small></div>').join('') + (p.M.length > 12 ? '<small>…y ' + (p.M.length - 12) + ' más en la ventana.</small>' : '') + '</div>';
        L.popup({ maxWidth: 340, maxHeight: 320 }).setLatLng([p.la, p.lo]).setContent(h).openOn(map);
      });
      mk.addTo(layer); ll.push([p.la, p.lo]);
    });
    if (ajustar && ll.length) { try { map.fitBounds(L.latLngBounds(ll).pad(0.2), { maxZoom: 13, animate: true }); } catch (e) { } }
    return ll.length;
  }
  function limpiar() { if (layer) layer.clearLayers(); }

  function item(m) {
    const F = FU[m[1]];
    return '<li><button type="button" class="anAcChip" ' + F[1] + '="' + esc(m[0]) + '">' + F[0] + ' ' + esc(m[0]) + (m[2] ? ' · ' + esc(fe(m)) : '') + '</button>' + (m[6] && m[6].length ? ' <span title="' + esc(m[6].map((p) => p[2]).join(' · ')) + '">📍</span>' : '') +
      (m[4].length ? ' ' + m[4].map((u) => '<span class="anVgUso">' + esc(DB.U[u]) + '</span>').join(' ') : '') + '<br><small>' + esc(m[5]) + '</small></li>';
  }
  function render(ajustar) {
    const box = $('vegetacionBody'); if (!box || !DB) return;
    document.querySelectorAll('[data-vg-tipo]').forEach((b) => b.classList.toggle('on', b.dataset.vgTipo === st.tipo));
    const M = DB.m.filter(pasa);
    let h = '';
    if (!sel) {
      const c = {}; M.forEach((m) => { c[m[3]] = (c[m[3]] || 0) + 1; });
      const E = DB.esp.filter((e) => c[e.k]);
      const npt = M.filter((m) => m[6] && m[6].length).length;
      h += '<small class="anVgNota">' + M.length + ' menciones en ' + new Set(M.map((m) => m[0])).size + ' documentos · ' + npt + ' en el mapa (🌿). Toca una especie o formación para ver todos sus documentos.</small>';
      ['especie', 'formacion'].forEach((t) => {
        const L2 = E.filter((e) => e.t === t); if (!L2.length) return;
        h += '<div class="anRcCat">' + (t === 'especie' ? 'Especies' : 'Formaciones') + '</div><div class="anVgGrid">' + L2.map((e) => '<button type="button" class="anVgCard" data-vg-esp="' + e.k + '"><b>' + esc(e.n) + '</b> <span>' + c[e.k] + '</span></button>').join('') + '</div>';
      });
      if (!E.length) h += '<small>Ninguna mención coincide con el filtro.</small>';
      pintar(M, ajustar);
    } else {
      const e = DB.E[sel], L2 = M.filter((m) => m[3] === sel).sort((a, b) => (a[2] || '9').localeCompare(b[2] || '9'));
      const cu = {}; L2.forEach((m) => m[4].forEach((u) => { cu[u] = (cu[u] || 0) + 1; }));
      h += '<button type="button" class="anRcVolver" data-vg-volver>← Todas las especies y formaciones</button>';
      h += '<div class="anRcTit"><b>🌿 ' + esc(e.n) + '</b> <small>' + (e.t === 'especie' ? 'especie' : 'formación') + ' · ' + L2.length + (L2.length === e.c ? '' : ' de ' + e.c) + ' menciones</small></div>';
      if (e.d) h += '<div class="anRcIntro">' + esc(e.d) + '</div>';
      const us = Object.entries(cu).sort((a, b) => b[1] - a[1]);
      if (us.length) h += '<div class="anVgUsos"><small>Usos y contextos que dicen los documentos:</small> ' + us.map(([u, n]) => '<button type="button" class="anVgUso' + (st.uso === u ? ' on' : '') + '" data-vg-uso="' + u + '">' + esc(DB.U[u]) + ' · ' + n + '</button>').join(' ') + '</div>';
      h += '<ol class="anRcDocs">' + L2.map(item).join('') + '</ol>';
      pintar(L2, ajustar);
    }
    box.innerHTML = h;
  }
  function abrir() { load().then(() => render(true)); }

  document.addEventListener('click', (e) => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    let b;
    if ((b = t.closest('[data-vg-esp]'))) { sel = b.dataset.vgEsp; render(true); $('vegetacionBody').scrollTop = 0; return; }
    if (t.closest('[data-vg-volver]')) { sel = ''; render(true); return; }
    if ((b = t.closest('[data-vg-tipo]'))) { st.tipo = b.dataset.vgTipo; sel = ''; render(true); return; }
    if ((b = t.closest('[data-vg-uso]'))) { st.uso = st.uso === b.dataset.vgUso ? '' : b.dataset.vgUso; const s = $('vegetacionUso'); if (s) s.value = st.uso; render(true); return; }
    if (t.closest('[data-anwin-open="vegetacionW"]')) setTimeout(abrir, 30);
  }, true);
  document.addEventListener('change', (e) => {
    if (e.target.id === 'vegetacionUso') { st.uso = e.target.value; render(true); }
    if (e.target.id === 'vegetacionFu') { st.fu = e.target.value; render(true); }
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'vegetacionQ') { st.q = nn(e.target.value).trim(); if (DB) render(false); } });
  setTimeout(() => { try { const w = window.AnWin.all().get('vegetacionW'); if (w) new MutationObserver(() => { if (w.el.hidden) limpiar(); else abrir(); }).observe(w.el, { attributes: true, attributeFilter: ['hidden'] }); } catch (e) { } }, 1500);
  window.AnVegetacion = { load, abrir, data: () => DB };
  const css = document.createElement('style');
  css.textContent = `
  .anVgNota{display:block;color:#56636b;margin:2px 0 6px}
  .anVgGrid{display:grid;grid-template-columns:1fr 1fr;gap:5px}
  .anVgCard{display:flex;justify-content:space-between;align-items:center;gap:6px;text-align:left;border:1px solid #cfdccb;border-radius:8px;background:#f7fbf5;padding:6px 8px;cursor:pointer;font-size:12.5px;line-height:1.3} .anVgCard:hover{background:#eaf4e5;border-color:#8fb487} .anVgCard span{background:#3f6b35;color:#fff;border-radius:10px;padding:0 7px;font-size:11px}
  .anVgUsos{margin:6px 0} .anVgUso{display:inline-block;font-size:10.5px;padding:1px 7px;margin:1px 0;border:1px solid #8fb487;border-radius:10px;background:#fff;color:#2f5527;cursor:pointer} span.anVgUso{cursor:default} .anVgUso.on{background:#3f6b35;color:#fff}
  .anVgTipos{display:flex;gap:4px;margin:2px 0 6px} .anVgTipos button{font-size:12px;padding:3px 9px;border:1px solid #3f6b35;border-radius:14px;background:#fff;color:#3f6b35;cursor:pointer} .anVgTipos button.on{background:#3f6b35;color:#fff}
  .anVgPt span{display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:#eaf4e5;border:2px solid #3f6b35;box-shadow:0 1px 4px #0006;font-size:13px;position:relative} .anVgPt b{position:absolute;right:-7px;top:-7px;background:#3f6b35;color:#fff;border-radius:9px;font:700 9.5px system-ui,sans-serif;padding:1px 4px}
  .anVgPop{font-size:12px} .anVgPopM{margin:5px 0;border-top:1px solid #e3e8e0;padding-top:4px}
  `;
  document.head.appendChild(css);
})();
