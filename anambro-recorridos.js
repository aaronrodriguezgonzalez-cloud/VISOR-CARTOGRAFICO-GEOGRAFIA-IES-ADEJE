/* ANAMBRO · Recorridos por las fuentes
   Recorridos guiados que no dependen de ninguna capa: temas que cruzan actas, datas, escrituras y testamentos;
   la vida de cada persona paso a paso; la historia de cada lugar por épocas; y acceso a los recorridos de cada fuente.
   Cada paso marca sus documentos en el mapa y abre su ficha en la capa que corresponda. */
(function () {
  'use strict';
  if (window.__anambroRecorridos || typeof L === 'undefined' || typeof map === 'undefined') return;
  window.__anambroRecorridos = true;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const V = window.ANV || '20261224p';
  const W = (f, ...a) => { try { if (window.AnWin) return window.AnWin[f](...a); } catch (e) { } };
  const FU = { ACU: ['🏛️', 'data-ac-go', 'Acta del Cabildo'], DAT: ['📜', 'data-dt-go', 'Data'], PRO: ['✒️', 'data-pn-go', 'Escritura'], TES: ['⚱️', 'data-tg-go', 'Testamento'], DOC: ['⚖️', 'data-do-go', 'Proceso o documento'], CON: ['⚔️', 'data-cq-go', 'Crónica'] };
  const srcOf = (id) => /^A\d/.test(id) ? 'ACU' : /^(S|M|MT)\d/.test(id) ? 'DAT' : /^\d+$/.test(id) ? 'TES' : /^(ART|REF|RES)-/.test(id) ? 'DOC' : /^(LCA|LCB|LCG|VAL|FRU)-/.test(id) ? 'CON' : 'PRO';
  const nn = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  let DB = null, PTS = null, loading = null, tab = 'temas', cur = null, paso = 0, layer = null;

  function load() {
    if (DB) return Promise.resolve();
    if (!loading) loading = Promise.all([
      fetch('recorridos.json?v=' + V).then((r) => r.json()),
      fetch('recorridos-puntos.json?v=' + V).then((r) => r.json())
    ]).then(([a, b]) => { DB = a; PTS = b; });
    return loading;
  }
  const personas = () => new Promise((res) => { if (!window.AnPersonas) return res([]); window.AnPersonas.load(() => res(window.AnPersonas.todas())); });
  const resumen = (id, f) => (DB.txt && DB.txt[id]) || (window.AnPersonas ? window.AnPersonas.docres((f || srcOf(id)) + '|' + id) : '') || '';
  const fecha = (id) => (DB.doc[id] && DB.doc[id][1]) || '';

  /* ---------- abrir un documento en su capa ---------- */
  function abrirDoc(id, f) {
    const F = FU[f || srcOf(id)]; if (!F) return;
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute(F[1], id); b.style.display = 'none';
    const antes = new Set(); try { window.AnWin.all().forEach((w, k) => { if (!w.el.hidden) antes.add(k); }); } catch (e) { }
    document.body.appendChild(b); b.click(); setTimeout(() => b.remove(), 0);
    // en un recorrido solo interesa la ficha: se cierran las ventanas de búsqueda que la capa abre por su cuenta
    setTimeout(() => { try { window.AnWin.all().forEach((w, k) => { if (!w.el.hidden && !antes.has(k) && k !== 'recorridosW' && !w.src.dataset.anwinAuto) window.AnWin.close(k); }); } catch (e) { } }, 1500);
  }

  /* ---------- capa propia con los documentos del paso ---------- */
  function pintar(docs, ajustar) {
    if (!layer) layer = L.layerGroup();
    layer.clearLayers(); if (!map.hasLayer(layer)) layer.addTo(map);
    const ll = [];
    docs.forEach((d, k) => {
      (PTS[d.id] || []).forEach(([la, lo, n]) => {
        const m = L.marker([la, lo], { icon: L.divIcon({ className: 'anRcNum', html: '<span>' + (k + 1) + '</span>', iconSize: [24, 24], iconAnchor: [12, 12] }), zIndexOffset: 900 });
        m.bindTooltip((k + 1) + '. ' + (FU[d.f] || ['📄'])[0] + ' ' + d.id + (d.fe ? ' · ' + d.fe.slice(0, 4) : '') + ' · ' + n, { direction: 'top' });
        m.on('click', () => abrirDoc(d.id, d.f));
        m.addTo(layer); ll.push([la, lo]);
      });
    });
    if (ajustar && ll.length) { try { map.fitBounds(L.latLngBounds(ll).pad(0.3), { maxZoom: 14, animate: true }); } catch (e) { } }
    return ll.length;
  }
  function limpiar() { if (layer) layer.clearLayers(); }

  /* ---------- construir recorridos ---------- */
  function deTema(t) {
    return { tipo: 'tema', t: t.t, y: t.y, intro: t.intro, auto: true, pasos: t.pasos.map((p) => ({ t: p.t, y: p.y, x: p.x, docs: p.d.map((id) => ({ id, f: (DB.doc[id] || [srcOf(id)])[0], fe: fecha(id) })) })) };
  }
  function deLugar(l) {
    return { tipo: 'lugar', t: 'Historia de ' + l.t, y: '', intro: l.n + ' documentos de todas las fuentes sitúan algo en ' + l.t + '. Cada paso es una época; en las épocas con muchos documentos se muestra una selección repartida en el tiempo.', auto: false,
      pasos: l.pasos.map((p) => ({ t: p.t, y: '', x: p.n + ' documentos en esta época (' + Object.entries(p.c).map(([k, v]) => v + ' ' + k).join(', ') + (p.n > p.d.length ? '; se muestran ' + p.d.length : '') + ').', docs: p.d.map((id) => ({ id, f: (DB.doc[id] || [srcOf(id)])[0], fe: fecha(id) })) })) };
  }
  function deFamilia(f) {
    const M = [];
    f.ids.forEach((id) => { const p = window.AnPersonas.persona(id); if (p) p.m.forEach((m) => { if (m.fe) M.push([p, m]); }); });
    M.sort((a, b) => a[1].fe.localeCompare(b[1].fe));
    return { tipo: 'vida', t: f.t, y: '', intro: f.intro, auto: true,
      pasos: M.map(([p, m]) => ({ t: m.fe.slice(0, 10).split('-').reverse().join('/').replace(/^00\/|\/00/g, '') + ' · ' + p.n.split(',')[0], y: '', x: (m.r ? '«' + m.r + '». ' : '') + (resumen(m.id, m.f) || ''), docs: [{ id: m.id, f: m.f, fe: m.fe }] })) };
  }
  function deVida(p) {
    const M = p.m.filter((m) => m.fe).slice().sort((a, b) => a.fe.localeCompare(b.fe));
    return { tipo: 'vida', t: p.n, y: (p.desde || '') + (p.hasta && p.hasta !== p.desde ? '-' + p.hasta : ''), intro: p.nota || '', pid: p.id, auto: true,
      pasos: M.map((m) => ({ t: m.fe.slice(0, 10).split('-').reverse().join('/').replace(/^00\/|\/00/g, '') + ' · ' + (FU[m.f] || ['📄', '', ''])[2], y: '', x: (m.r ? '«' + m.r + '». ' : '') + (resumen(m.id, m.f) || ''), docs: [{ id: m.id, f: m.f, fe: m.fe }] })) };
  }

  /* ---------- ventana ---------- */
  function lista() {
    const q = nn(($('recorridosQ') || {}).value || '').trim();
    const box = $('recorridosLista'); if (!box) return;
    document.querySelectorAll('[data-rc-tab]').forEach((b) => b.classList.toggle('on', b.dataset.rcTab === tab));
    let h = '';
    if (tab === 'temas') {
      DB.meta.cats.forEach((c) => {
        const L2 = DB.temas.filter((t) => t.cat === c && (!q || nn(t.t + ' ' + t.intro + ' ' + t.pasos.map((p) => p.t + ' ' + p.x).join(' ')).includes(q)));
        if (!L2.length) return;
        h += '<div class="anRcCat">' + esc(c) + '</div>' + L2.map((t) => '<button type="button" class="anRcItem" data-rc-tema="' + esc(t.id) + '"><b>' + esc(t.t) + '</b> <small>' + esc(t.y) + ' · ' + t.pasos.length + ' pasos · ' + [...new Set(t.pasos.flatMap((p) => p.d.map((id) => (DB.doc[id] || [srcOf(id)])[0])))].map((f) => (FU[f] || ['📄'])[0]).join('') + '</small><br><small>' + esc(t.intro) + '</small></button>').join('');
      });
      h = h || '<small>Ningún recorrido coincide.</small>';
    } else if (tab === 'lugares') {
      h = '<small class="anRcNota">La historia de cada lugar contada con todos los documentos que lo sitúan en el mapa, época a época.</small>' + DB.lugares.filter((l) => !q || nn(l.t).includes(q)).map((l) => '<button type="button" class="anRcItem" data-rc-lugar="' + esc(l.id) + '"><b>📍 ' + esc(l.t) + '</b> <small>' + l.n + ' documentos · ' + l.pasos.length + ' épocas</small></button>').join('');
    } else if (tab === 'vidas') {
      h = '<small class="anRcNota">Cargando las personas…</small>';
      personas().then((P) => {
        if (tab !== 'vidas') return;
        const L2 = P.filter((p) => /^revisada/.test(p.certeza) && p.m.filter((m) => m.fe).length >= 5 && (!q || nn(p.n + ' ' + (p.var || []).join(' ')).includes(q))).sort((a, b) => b.m.length - a.m.length);
        const fam = (DB.familias || []).filter((f) => !q || nn(f.t + ' ' + f.intro).includes(q));
        box.innerHTML = (fam.length ? '<div class="anRcCat">Familias</div>' + fam.map((f) => '<button type="button" class="anRcItem" data-rc-familia="' + esc(f.id) + '"><b>👪 ' + esc(f.t) + '</b><br><small>' + esc(f.intro) + '</small></button>').join('') + '<div class="anRcCat">Personas</div>' : '') + '<small class="anRcNota">La vida de cada persona, documento a documento y por orden de fechas, en las fichas ya revisadas. ' + L2.length + ' personas' + (L2.length > 300 ? '; se muestran las 300 con más menciones (usa el buscador)' : '') + '.</small>' + L2.slice(0, 300).map((p) => '<button type="button" class="anRcItem" data-rc-vida="' + esc(p.id) + '"><b>' + esc(p.n) + '</b> <small>' + esc(p.desde || '') + (p.hasta && p.hasta !== p.desde ? '-' + esc(p.hasta) : '') + ' · ' + p.m.length + ' documentos</small></button>').join('');
      });
    } else {
      h = '<small class="anRcNota">Los recorridos que ya había dentro de cada fuente. Se abren en la ventana de su capa.</small>' + DB.previos.filter((r) => !q || nn(r.t).includes(q)).map((r, k) => '<button type="button" class="anRcItem" data-rc-previo="' + DB.previos.indexOf(r) + '">' + (FU[r.f] || ['📄'])[0] + ' <b>' + esc(r.t) + '</b>' + (r.n ? ' <small>' + r.n + ' pasos</small>' : '') + '</button>').join('');
    }
    if (tab !== 'vidas') box.innerHTML = h;
    $('recorridosVista').hidden = true; box.hidden = false; $('recorridosCab').hidden = false;
  }
  function empezar(rec) {
    cur = rec; paso = 0;
    $('recorridosLista').hidden = true; $('recorridosCab').hidden = true; $('recorridosVista').hidden = false;
    W('open', 'recorridosW', { restore: true });
    verPaso();
  }
  function verPaso() {
    try { map.closePopup(); } catch (e) { }
    const P = cur.pasos[paso], n = cur.pasos.length;
    let h = '<button type="button" class="anRcVolver" data-rc-volver>← Todos los recorridos</button>';
    h += '<div class="anRcTit"><b>' + esc(cur.t) + '</b>' + (cur.y ? ' <small>' + esc(cur.y) + '</small>' : '') + '</div>';
    if (paso === 0 && cur.intro) h += '<div class="anRcIntro">' + esc(cur.intro) + '</div>';
    h += '<div class="anRcNav"><button type="button" data-rc-paso="' + (paso - 1) + '"' + (paso ? '' : ' disabled') + '>◀</button><span>Paso ' + (paso + 1) + ' de ' + n + '</span><button type="button" data-rc-paso="' + (paso + 1) + '"' + (paso < n - 1 ? '' : ' disabled') + '>▶</button>' +
      (n > 6 ? '<select data-rc-salto>' + cur.pasos.map((p, k) => '<option value="' + k + '"' + (k === paso ? ' selected' : '') + '>' + (k + 1) + '. ' + esc(p.t.slice(0, 40)) + '</option>').join('') + '</select>' : '') + '</div>';
    h += '<div class="anRcPaso"><b>' + esc(P.t) + '</b>' + (P.y ? ' <small>' + esc(P.y) + '</small>' : '') + (P.x ? '<p>' + esc(P.x) + '</p>' : '') + '</div>';
    const conPunto = P.docs.filter((d) => PTS[d.id]).length;
    h += '<div class="anRcDocsT">' + P.docs.length + (P.docs.length === 1 ? ' documento' : ' documentos') + (conPunto ? ' · ' + conPunto + ' en el mapa (números)' : ' · sin lugar en el mapa') + '</div>';
    h += '<ol class="anRcDocs">' + P.docs.map((d) => { const F = FU[d.f] || ['📄', 'data-x-go', d.f]; const r = cur.tipo === 'vida' ? '' : resumen(d.id, d.f); return '<li><button type="button" class="anAcChip" ' + F[1] + '="' + esc(d.id) + '">' + F[0] + ' ' + esc(d.id) + (d.fe ? ' · ' + esc(d.fe.slice(0, 4)) : '') + '</button>' + (PTS[d.id] ? ' 📍' : '') + (r ? ' <small>' + esc(r.length > 260 ? r.slice(0, 260) + '…' : r) + '</small>' : '') + '</li>'; }).join('') + '</ol>';
    if (cur.pid) h += '<button type="button" class="anWinOpenBtn" data-gp-go="' + esc(cur.pid) + '">👥 Ver su ficha completa</button>';
    $('recorridosVista').innerHTML = h;
    const npt = pintar(P.docs, !cur.auto || P.docs.length > 1);
    if (cur.auto && P.docs[0]) {
      abrirDoc(P.docs[0].id, P.docs[0].f);
      if (npt > 1) setTimeout(() => pintar(P.docs, true), 1400);
    }
  }

  document.addEventListener('click', (e) => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    const g = (s) => t.closest(s);
    let b;
    if ((b = g('[data-rc-tab]'))) { tab = b.dataset.rcTab; load().then(lista); return; }
    if ((b = g('[data-rc-tema]'))) { load().then(() => personas()).then(() => empezar(deTema(DB.temas.find((x) => x.id === b.dataset.rcTema)))); return; }
    if ((b = g('[data-rc-lugar]'))) { load().then(() => personas()).then(() => empezar(deLugar(DB.lugares.find((x) => x.id === b.dataset.rcLugar)))); return; }
    if ((b = g('[data-rc-vida]'))) { e.preventDefault(); e.stopPropagation(); const id = b.dataset.rcVida; load().then(() => personas()).then(() => { const p = window.AnPersonas.persona(id); if (p) empezar(deVida(p)); }); return; }
    if ((b = g('[data-rc-familia]'))) { const f = DB.familias.find((x) => x.id === b.dataset.rcFamilia); load().then(() => personas()).then(() => empezar(deFamilia(f))); return; }
    if ((b = g('[data-rc-previo]'))) { const r = DB.previos[+b.dataset.rcPrevio]; const c = $(r.chk); if (c && !c.checked) { c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); } setTimeout(() => { W('open', r.win, { restore: true }); let n = 0; const go = () => { const btn = document.querySelector('[data-' + r.pfx + '-recsel="' + r.i + '"]'); if (btn) btn.click(); else if (n++ < 20) setTimeout(go, 300); }; go(); }, 600); return; }
    if ((b = g('[data-rc-paso]'))) { const k = +b.dataset.rcPaso; if (cur && k >= 0 && k < cur.pasos.length) { paso = k; verPaso(); } return; }
    if (g('[data-rc-volver]')) { cur = null; limpiar(); lista(); return; }
    if (g('[data-anwin-open="recorridosW"]')) { setTimeout(() => load().then(() => { if (!cur) lista(); }), 30); }
  }, true);
  document.addEventListener('change', (e) => { const s = e.target.closest && e.target.closest('[data-rc-salto]'); if (s && cur) { paso = +s.value; verPaso(); } });
  document.addEventListener('input', (e) => { if (e.target.id === 'recorridosQ') load().then(lista); });
  // al cerrar la ventana se quita la capa de números
  setTimeout(() => { try { const w = window.AnWin.all().get('recorridosW'); if (w) new MutationObserver(() => { if (w.el.hidden) limpiar(); else if (cur && layer && !layer.getLayers().length) pintar(cur.pasos[paso].docs, false); }).observe(w.el, { attributes: true, attributeFilter: ['hidden'] }); } catch (e) { } }, 1500);
  const css = document.createElement('style');
  css.textContent = `
  .anRcTabs{display:flex;flex-wrap:wrap;gap:4px;margin:2px 0 6px} .anRcTabs button{font-size:12px;padding:3px 9px;border:1px solid #17324d;border-radius:14px;background:#fff;color:#17324d;cursor:pointer} .anRcTabs button.on{background:#17324d;color:#fff}
  .anRcCat{font-weight:700;color:#7a4f1f;margin:8px 0 3px;font-size:12px;text-transform:uppercase;letter-spacing:.03em}
  .anRcItem{display:block;width:100%;text-align:left;border:1px solid #dfe5ea;border-radius:8px;background:#fff;padding:6px 8px;margin:0 0 5px;cursor:pointer;font-size:12.5px;line-height:1.35} .anRcItem:hover{background:#f3f7fa;border-color:#b9c7d3}
  .anRcNota{display:block;color:#56636b;margin:2px 0 6px}
  .anRcVolver{border:0;background:none;color:#17324d;cursor:pointer;padding:0;font-size:12px;margin-bottom:4px}
  .anRcTit{font-size:14px;margin:2px 0 4px} .anRcIntro{background:#f6f2ea;border-left:3px solid #9a6b2f;padding:5px 8px;margin:4px 0 6px;font-size:12.5px}
  .anRcNav{display:flex;align-items:center;gap:6px;margin:6px 0} .anRcNav button{border:1px solid #17324d;background:#fff;color:#17324d;border-radius:6px;padding:2px 10px;cursor:pointer} .anRcNav button:disabled{opacity:.35;cursor:default} .anRcNav select{flex:1;min-width:0;font-size:12px}
  .anRcPaso{font-size:13px} .anRcPaso p{margin:4px 0 6px;line-height:1.45}
  .anRcDocsT{font-size:11.5px;color:#56636b;margin:6px 0 2px}
  .anRcDocs{margin:0;padding-left:20px;font-size:12px} .anRcDocs li{margin:3px 0} .anRcDocs small{color:#38474f}
  .anRcNum span{display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#9a2f1f;color:#fff;font:700 11px system-ui,sans-serif;border:2px solid #fff;box-shadow:0 1px 4px #0006}
  `;
  document.head.appendChild(css);
})();
