/* ANAMBRO · Patrimonio citado en los Acuerdos del Cabildo de Tenerife (1497-1549)
   Iglesias, ermitas, edificios del Concejo, fuentes, molinos, torres, caminos… que nombran las actas.
   Una subcapa por tipo; cada punto lleva la precisión de su ubicación y los acuerdos que lo citan, por fecha.
   Fuente: Acuerdos del Cabildo de Tenerife I-VII, Fontes Rerum Canariarum, Instituto de Estudios Canarios. */
(function () {
  'use strict';
  if (window.__anambroPatrimonio || typeof L === 'undefined' || typeof map === 'undefined') return;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const URL_DATA = 'patrimonio-acuerdos.json?v=' + (window.ANV || '20261223m');
  const SOURCE_TXT = 'Patrimonio citado en los Acuerdos del Cabildo de Tenerife I-VII (1497-1549), Fontes Rerum Canariarum, IECan';
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const fTxt = (f) => { if (!f) return 's. f.'; const [y, m, d] = f.split('-').map(Number); return d + ' de ' + MESES[m - 1] + ' de ' + y; };
  let P = null, loading = null;
  const capas = new Map(); // tipo -> featureGroup
  const on = new Set();

  function load() {
    if (P) return Promise.resolve(P);
    if (loading) return loading;
    loading = fetch(URL_DATA).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then((j) => (P = j));
    return loading;
  }
  const acu = () => (window.__anambroAcuerdos ? window.__anambroAcuerdos : null);
  const tipo = (id) => P.meta.tipos.find((t) => t.id === id) || {};

  function popupHTML(e) {
    const t = tipo(e.tipo);
    let h = '<div class="anPat"><div class="anPatHead"><b>' + esc(e.nombre) + '</b></div><div class="anPatTipo" style="border-color:' + t.color + '">' + esc(t.nombre) + '</div>';
    h += '<div class="anPatPrec p-' + e.prec + '">📍 ' + esc(P.meta.precision[e.prec]) + (e.nota ? ': ' + esc(e.nota) : '') + '</div>';
    h += '<div class="anPatCount">' + e.n + ' documento' + (e.n === 1 ? '' : 's') + ' lo cita' + (e.n === 1 ? '' : 'n') + (e.desde !== e.hasta ? ', de ' + e.desde + ' a ' + e.hasta : ', en ' + e.desde) + ':</div><div class="anPatList" data-pat="' + esc(e.id) + '"><small>Cargando las fichas…</small></div>';
    h += '<small class="anPatSrc">Fuentes: Acuerdos del Cabildo de Tenerife I-VII (1497-1549)' + ((e.datas || []).length ? ', Datas de Tenerife (Serra Ràfols, 1978; Moreno Fuentes, 1988)' : '') + ((e.prot || []).length ? ', protocolos notariales de La Laguna y Los Realejos' : '') + ((e.docs || []).length ? ', Reformación del repartimiento (1506), residencia del Adelantado (1509) y Documentos para la Historia del Arte de Tarquis y Vizcaya (1959)' : '') + ', Fontes Rerum Canariarum, Instituto de Estudios Canarios. Toca un documento para abrir su ficha.</small></div>';
    return h;
  }
  function fillList(box, e) {
    const A = acu(), D = window.__anambroDatas;
    const pa = (e.acuerdos.length && A) ? A.load() : Promise.resolve(null);
    const pd = ((e.datas || []).length && D) ? D.load() : Promise.resolve(null);
    const PP = window.__anambroProtocolos;
    const pp = ((e.prot || []).length && PP) ? PP.load() : Promise.resolve(null);
    const PV = window.__anambroDocumentos;
    const pv = ((e.docs || []).length && PV) ? PV.load() : Promise.resolve(null);
    Promise.all([pa, pd, pp, pv]).then(([DB, DD, PD, DV]) => {
      let h = '';
      const PAP = { existe: 'prueba que existía', situa: 'lo sitúa', obligacion: 'obligación de hacerlo', abasto: 'lo abastece', licencia: 'licencia o data para hacerlo', veda: 'prohibición o denuncia', pago: 'pez entregada allí', embarque: 'pez puesta o cargada allí' };
      const pap = (id) => (e.cls && e.cls[id]) ? ' <span class="anPatPap" style="display:inline-block;font-size:.78em;padding:0 .4em;border:1px solid #8a6d1d;border-radius:.6em;margin-left:.2em">' + PAP[e.cls[id]] + '</span>' : '';
      if (e.acuerdos.length) h += '<div class="anPatSub">🏛️ En los Acuerdos del Cabildo (' + e.acuerdos.length + ')</div>' + (DB ? e.acuerdos.map((id) => DB.byId.get(id)).filter(Boolean).map((a) => '<button type="button" class="anPatItem" data-ac-go="' + esc(a.id) + '"><b>' + esc(a.fechaTxt || fTxt(a.fecha)) + '</b>' + pap(a.id) + ' · ' + esc(a.resumen.length > 140 ? a.resumen.slice(0, 137) + '…' : a.resumen) + '</button>').join('') : '<small>Activa la capa de los Acuerdos para leer las fichas.</small>');
      if ((e.datas || []).length) { const by = DD ? new Map(DD.datas.map((d) => [d.id, d])) : null; h += '<div class="anPatSub">📜 En las datas del repartimiento (' + e.datas.length + ')</div>' + (by ? e.datas.map((id) => by.get(id)).filter(Boolean).map((d) => '<button type="button" class="anPatItem" data-dt-go="' + esc(d.id) + '"><b>' + esc((d.fechaTxt || '').split(/[;(]/)[0] || 's. f.') + '</b>' + pap(d.id) + ' · ' + esc((d.ben[0] ? d.ben[0].nombre + ': ' : '') + (d.resumen.length > 120 ? d.resumen.slice(0, 117) + '…' : d.resumen)) + '</button>').join('') : '<small>Activa la capa de las datas para leerlas.</small>'); }
      if ((e.prot || []).length) h += '<div class="anPatSub">✒️ En los protocolos notariales (' + e.prot.length + ')</div>' + (PD ? e.prot.map((id) => PD.byN.get(id)).filter(Boolean).map((d) => '<button type="button" class="anPatItem" data-pn-go="' + esc(d.id) + '"><b>' + esc(d.fechaTxt) + '</b>' + pap(d.id) + ' · ' + esc(d.tipo) + ': ' + esc(d.resumen.length > 120 ? d.resumen.slice(0, 117) + '…' : d.resumen) + '</button>').join('') : '<small>Activa la capa de protocolos para leerlos.</small>');
      if ((e.docs || []).length) h += '<div class="anPatSub">⚖️ En procesos y documentos de arte (' + e.docs.length + ')</div>' + (DV ? e.docs.map((id) => DV.byN.get(id)).filter(Boolean).map((d) => '<button type="button" class="anPatItem" data-do-go="' + esc(d.id) + '"><b>' + esc(String(d.fechaTxt || '').split('.')[0]) + '</b> · ' + esc(d.tipo) + ': ' + esc(d.resumen.length > 140 ? d.resumen.slice(0, 137) + '…' : d.resumen) + '</button>').join('') : '<small>Activa la capa de procesos y otros documentos para leerlos.</small>');
      box.innerHTML = h;
    }).catch(() => { box.innerHTML = '<small>No se pudieron cargar las fichas.</small>'; });
  }
  function buildTipo(t) {
    const g = L.featureGroup();
    P.elementos.filter((e) => e.tipo === t.id).forEach((e) => {
      const r = Math.min(13, 5 + Math.sqrt(e.n) * 1.7);
      const st = e.prec === 'exacta' ? { color: '#111', weight: 1.5, fillColor: t.color, fillOpacity: 0.95 }
        : e.prec === 'aprox' ? { color: t.color, weight: 2.5, dashArray: '4 3', fillColor: t.color, fillOpacity: 0.55 }
          : { color: t.color, weight: 2.5, dashArray: '1 4', fillColor: '#fff', fillOpacity: 0.6 };
      const m = L.circleMarker([e.lat, e.lon], Object.assign({ radius: r }, st));
      m.bindTooltip(esc(e.nombre) + ' · ' + e.n, { sticky: true });
      m.bindPopup(() => popupHTML(e), { maxWidth: 400, minWidth: 280, autoPanPadding: [30, 30] });
      m.on('popupopen', (ev) => { const box = ev.popup.getElement().querySelector('[data-pat]'); if (box) fillList(box, e); });
      m.addTo(g);
    });
    return g;
  }
  function render() {
    const box = $('patrimonioTipos'); if (!box || !P) return;
    box.innerHTML = P.meta.tipos.map((t) => { const n = P.elementos.filter((e) => e.tipo === t.id).length; return '<label><input type="checkbox" data-pat-tipo="' + t.id + '"' + (on.has(t.id) ? ' checked' : '') + '/> <span class="anPatSw" style="background:' + t.color + '"></span>' + esc(t.nombre) + ' <small>(' + n + ')</small></label>'; }).join('');
  }
  function setTipo(id, v) {
    if (!P) return;
    if (v) { on.add(id); if (!capas.has(id)) capas.set(id, buildTipo(tipo(id))); capas.get(id).addTo(map); }
    else { on.delete(id); if (capas.has(id)) map.removeLayer(capas.get(id)); }
    const ck = $('patrimonioCheck'); if (ck) ck.checked = on.size > 0;
  }
  function all(v) { load().then(() => { P.meta.tipos.forEach((t) => setTipo(t.id, v)); render(); if (v) try { if (!map.getBounds().intersects(L.latLngBounds([28.3, -16.6], [28.6, -16.1]))) map.fitBounds([[28.38, -16.6], [28.58, -16.2]]); } catch (e) { } }); }

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'patrimonioCheck') { $('patrimonioStatus').textContent = t.checked ? 'Cargando…' : ''; load().then(() => { $('patrimonioStatus').textContent = ''; all(t.checked); }).catch((er) => { $('patrimonioStatus').textContent = 'No se pudo cargar (' + er.message + ').'; t.checked = false; }); return; }
    if (t.dataset && t.dataset.patTipo) setTipo(t.dataset.patTipo, t.checked);
  });
  load().then(render).catch(() => { });

  if (typeof activeSourcesText === 'function') {
    const prev = activeSourcesText;
    activeSourcesText = function () { const r = prev.apply(this, arguments); return on.size ? [r, SOURCE_TXT].filter(Boolean).join(' · ') : r; };
    try { window.activeSourcesText = activeSourcesText; } catch (e) { }
  }
  const css = document.createElement('style');
  css.textContent = `
  .anPatHead{font-size:14px} .anPatTipo{display:inline-block;font-size:11px;border:1.5px solid;border-radius:8px;padding:0 6px;margin:2px 0 4px}
  .anPatPrec{font-size:12px;padding:3px 6px;border-radius:4px;margin:2px 0 5px;background:#eef6ee}
  .anPatPrec.p-aprox{background:#fff6e5} .anPatPrec.p-pueblo{background:#f3f3f3}
  .anPatCount{font-weight:700;margin:3px 0}
  .anPatSub{font-size:12px;font-weight:700;color:#17324d;margin:5px 0 2px}
  .anPatList{max-height:260px;overflow:auto;display:flex;flex-direction:column;gap:2px}
  .anPatItem{text-align:left;font-size:12px;border:1px solid #d5dde2;background:#fff;border-radius:6px;padding:3px 6px;cursor:pointer}
  .anPatItem:hover{background:#eef4f8}
  .anPatSrc{display:block;color:#555;border-top:1px solid #ddd;margin-top:5px;padding-top:3px}
  #patrimonioTipos label{display:block;font-size:12.5px;margin:2px 0}
  .anPatSw{display:inline-block;width:11px;height:11px;border-radius:50%;vertical-align:middle;margin-right:3px;border:1px solid #0004}
  .anPatLeg i{display:inline-block;width:11px;height:11px;border-radius:50%;vertical-align:middle;margin:0 3px 0 8px}
  `;
  document.head.appendChild(css);
  window.__anambroPatrimonio = { load, setTipo, all, data: () => P };
})();
