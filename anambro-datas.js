/* ANAMBRO · Datas del repartimiento de Tenerife (isla completa)
   Fuentes: E. Serra Ràfols (1978) y F. Moreno Fuentes (1988), Las datas de Tenerife, IECan.
   Topónimos actuales: Nomenclátor Geográfico Básico de España (IGN/CNIG). */
(function () {
  'use strict';
  if (window.__anambroDatas || typeof L === 'undefined' || typeof map === 'undefined') return;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const URL_DATA = 'datas-tenerife.json?v=' + (window.ANV || '20261223v');
  const HT = () => window.AnHist.temas;
  const W = (f, ...a) => { try { if (window.AnWin) window.AnWin[f](...a); } catch (e) { } };
  const EDIT_KEY = 'anambroDatasEdits';
  const SOURCE_TXT = 'Datas de Tenerife: E. Serra Ràfols (1978) y F. Moreno Fuentes (1988), Fontes Rerum Canariarum, Instituto de Estudios Canarios · topónimos: NGBE (IGN/CNIG)';

  let DB = null, byId = new Map(), layer = null, loading = null, selectedId = null, draw = null;
  const state = { bloque: '', sub: '', origen: '', condicion: '', que: '', para: '', municipio: '', camino: '', desde: 1496, hasta: 1615, palabraGuanche: false, huella: false, hipotesis: true, sinLocalizar: false, medida: 'personas', grafHip: true };

  const GRUPOS = ['guanche', 'canario', 'gomero', 'otras islas', 'portugués', 'italiano', 'otro europeo', 'peninsular', 'berberisco', 'negro'];
  const ORIGEN_COLOR = { guanche: '#b4472a', canario: '#c98a1c', gomero: '#7a8f2a', 'otras islas': '#8c6bb1', 'portugués': '#1f7a5c', italiano: '#2b5fa8', 'otro europeo': '#4f8fb8', peninsular: '#7a4f3a', berberisco: '#a8773a', negro: '#3b3b3b' };
  const SIN_COLOR = '#7d8b96';
  const GRUPO_TXT = { guanche: 'Guanches (naturales de Tenerife)', canario: 'Canarios (de Gran Canaria)', gomero: 'Gomeros', 'otras islas': 'De otras islas', 'portugués': 'Portugueses', italiano: 'Italianos', 'otro europeo': 'Otros europeos', peninsular: 'Peninsulares', berberisco: 'Berberiscos y moriscos', negro: 'Negros y prietos', 'sin dato': 'No consta' };
  const colorOf = (d) => { const o = (d.ben || []).map((b) => b.origen).find((x) => ORIGEN_COLOR[x]); return ORIGEN_COLOR[o] || SIN_COLOR; };
  const BASE_TXT = { documento: 'lo dice el documento', editor: 'lo indica el editor', ign: 'topónimo vigente (IGN)', hipotesis: 'hipótesis', autor: 'identificación del autor' };
  const year = (d) => (d.fecha ? +d.fecha.slice(0, 4) : null);
  const mentionsGuancheWord = (d) => (d.ben || []).some((b) => b.palabraGuanche || /guanch/i.test(b.origenDoc || '')) || /guanch/i.test(d.frag || '');

  /* ---------- datos ---------- */
  function applyEdits(db) {
    try {
      const ed = JSON.parse(localStorage.getItem(EDIT_KEY) || '{}');
      for (const d of db.datas) if (ed[d.id]) { d.geojson = ed[d.id]; d._editada = true; }
    } catch (e) { /* sin ediciones */ }
    return db;
  }
  function load() {
    if (DB) return Promise.resolve(DB);
    if (!loading) loading = fetch(URL_DATA).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then((j) => { for (const d of j.datas) if (!d.geojson && d.geoRef) d.geojson = j.geoms[d.geoRef]; return (DB = applyEdits(j)); });
    return loading;
  }

  /* ---------- filtros ---------- */
  function passes(d, sinOrigen) {
    const s = state;
    if (!sinOrigen && s.origen && !(d.ben || []).some((b) => (b.origen || 'sin dato') === s.origen)) return false;
    if (s.bloque && !(d.bloques || []).includes(s.bloque)) return false;
    if (s.sub && !(d.subtemas || []).includes(s.sub)) return false;
    if (s.condicion && !(d.ben || []).some((b) => (b.condicion || []).includes(s.condicion))) return false;
    if (s.que && !(d.que || []).includes(s.que)) return false;
    if (s.para && !(d.para || []).includes(s.para)) return false;
    if (s.municipio && !(d.municipios || []).includes(s.municipio)) return false;
    if (s.camino && !(s.camino === '*' ? (d.caminos || []).length : (d.caminos || []).includes(s.camino))) return false;
    const y = year(d);
    if (y && (y < s.desde || y > s.hasta)) return false;
    if (s.palabraGuanche && !mentionsGuancheWord(d)) return false;
    if (s.huella && !(d.huella || []).length) return false;
    if (!s.hipotesis && d.hipotesis) return false;
    return true;
  }
  const filtered = () => (DB ? DB.datas.filter((d) => passes(d)) : []);

  /* ---------- ficha ---------- */
  function lugarHTML(l) {
    const hyp = l.base === 'hipotesis';
    let h = '<li><i>' + esc(l.literal) + '</i>' + (l.actual ? ' → <b>' + esc(l.actual) + '</b>' : '') + (l.municipio ? ' <small>(' + esc(l.municipio) + ')</small>' : '');
    h += ' <span class="anDtTag' + (hyp ? ' anDtHyp' : '') + '">' + esc(l.papel === 'lindero' ? 'lindero' : 'repartido') + ' · ' + esc(BASE_TXT[l.base] || l.base) + '</span>';
    if (hyp && l.evidencias) h += '<div class="anDtEv"><b>Evidencias:</b><ul>' + l.evidencias.map((e) => '<li>' + esc(e) + '</li>').join('') + '</ul></div>';
    return h + '</li>';
  }
  function benHTML(b) {
    let h = '<b>' + esc(b.nombre) + '</b>';
    const o = b.origen ? (b.origen === 'guanche' ? 'Guanche (natural de Tenerife)' : b.origen[0].toUpperCase() + b.origen.slice(1)) : '';
    if (o) h += ' · ' + esc(o) + (b.origenBase === 'hipotesis' ? ' <span class="anDtTag anDtHyp">hipótesis</span>' : b.origenBase === 'editor' ? ' <span class="anDtTag">según el editor</span>' : '');
    if (b.origen === 'guanche' && b.origenBase === 'documento') h += ' <span class="anDtTag">' + (b.palabraGuanche ? 'el documento dice «guanche»' : 'el documento no dice «guanche»') + '</span>';
    if (b.origenDoc) h += '<br><small>' + (b.origenBase === 'documento' ? 'En el documento' : b.origenBase === 'editor' ? 'En la edición' : 'Base') + ': «' + esc(b.origenDoc) + '»</small>';
    if (b.origenEv) h += '<div class="anDtEv"><b>Evidencias:</b><ul>' + b.origenEv.map((e) => '<li>' + esc(e) + '</li>').join('') + '</ul></div>';
    if ((b.condicion || []).length) h += '<br><small>Condición: ' + esc(b.condicion.join(', ')) + (b.condicionDoc && b.condicionDoc !== b.origenDoc ? ' · «' + esc(b.condicionDoc) + '»' : '') + '</small>';
    return h;
  }
  function fichaHTML(d) {
    const f = d.fuente || {};
    const link = f.url ? '<a href="' + esc(f.url) + '#page=' + f.pdf + '" target="_blank" rel="noopener">Abrir la página en la biblioteca del IECan</a>' : '<small>Enlace a la edición digital pendiente.</small>';
    const m = d.medida;
    let h = '<div class="anDtFicha">';
    h += '<div class="anDtHead"><span class="anDtNum">' + (f.obra === 'moreno92' ? 'Libro 1.º por testimonio · p. ' + esc(f.pagina) : 'Data ' + esc(f.num) + (f.obra === 'moreno' ? ' · Libro V' : '')) + '</span>' + (d.hipotesis ? '<span class="anDtTag anDtHyp">Ubicación con hipótesis</span>' : '') + (d.tipoDoc ? '<span class="anDtTag anDtNoData">' + esc(d.tipoDoc) + ' · no es una data</span>' : '') + (d.geometria.tipo === 'isla' ? '<span class="anDtTag">sin lugar concreto</span>' : '') + '</div>';
    h += '<div class="anDtFecha">📅 ' + esc(d.fechaTxt || 's. f.') + '</div>';
    if ((d.subtemas || []).length || (d.bloques || []).length) h += '<div class="anDtTemas">' + HT().chipsHTML(d.subtemas, d.bloques) + '</div>';
    h += '<div class="anDtSec"><b>Quién recibe</b><br>' + (d.ben || []).map(benHTML).join('<hr class="anDtHr">') + '</div>';
    h += '<div class="anDtSec"><b>Qué y para qué</b><br>' + esc((d.que || []).join(', ') || '—') + ((d.para || []).length ? ' → ' + esc(d.para.join(', ')) : '');
    if (m) h += '<br><small>Medida: ' + (m.pedida ? 'pide ' + esc(m.pedida) + '; ' : '') + 'se concede ' + esc(m.concedida || '—') + (m.ha ? ' · <b>≈ ' + String(m.ha).replace('.', ',') + ' ha</b> <span title="' + esc(DB.meta.metrologia.nota) + '">(superficie orientativa ⓘ)</span>' : '') + '</small>';
    h += '</div>';
    if ((d.condiciones || []).length) h += '<div class="anDtSec"><b>Condiciones</b><ul>' + d.condiciones.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ul></div>';
    h += '<div class="anDtSec"><b>Resumen</b><br>' + esc(d.resumen) + '</div>';
    h += '<blockquote class="anDtFrag">«' + esc(d.frag) + '»</blockquote>';
    h += '<div class="anDtSec"><b>Dónde</b>' + (d.bando ? ' <small>· bando de ' + esc(d.bando) + '</small>' : '') + '<ul class="anDtLug">' + (d.lugares || []).map(lugarHTML).join('') + '</ul>';
    if ((d.caminos || []).length) h += '<div class="anDtCam">🛤️ <b>Caminos citados:</b> ' + d.caminos.map((c) => c === 'sin nombre' ? 'un camino sin nombre' : (c === 'las Carretas' ? 'camino de las Carretas' : 'camino de ' + esc(c))).join(' · ') + '</div>';
    h += '<small>Área dibujada: ' + esc(d.geometria.tipo === 'isla' ? 'toda la isla (no se sabe dónde)' : d.geometria.tipo) + ' · precisión ' + esc(d.geometria.precision) + (d._editada ? ' · <b>editada</b>' : '') + ' · municipios actuales: ' + esc((d.municipios || []).join(', ')) + '</small></div>';
    if ((d.huella || []).length || (d.paisaje || []).length) h += '<div class="anDtSec"><b>Huella guanche y paisaje</b><br>' + esc([...(d.huella || []), ...(d.paisaje || [])].join(' · ')) + '</div>';
    if ((d.anot || []).length) h += '<div class="anDtSec"><b>Anotaciones posteriores</b><ul>' + d.anot.map((a) => '<li>' + esc(a) + '</li>').join('') + '</ul></div>';
    if ((d.rel || []).length) h += '<div class="anDtSec"><b>Datas relacionadas</b> ' + d.rel.map((r) => '<button type="button" class="anDtRel" data-dt-go="' + esc(r) + '">' + esc(/^MT/.test(r) ? 'testimonio ' + r.slice(2) : r.replace(/^S/, '').replace(/^M/, 'V-').replace('b', ' bis')) + '</button>').join(' ') + '</div>';
    h += '<div class="anDtSrc"><small>Fuente: ' + esc(f.cita) + ', ' + (f.obra === 'moreno92' ? 'asiento ' + esc(f.num) + ' (página y orden en ella)' : (f.obra === 'moreno' ? 'doc. ' : 'data ') + esc(f.num)) + ', p. ' + esc(f.pagina) + '.</small><br>' + link +
      ((d.copias || []).length ? '<div class="anDtCopias"><small><b>Copia por testimonio:</b> ' + d.copias.map((c) => esc(c.cita) + ', p. ' + esc(c.pagina) + (c.nota ? ' (' + esc(c.nota) + ')' : '') + ' · <a href="' + esc(c.url) + '#page=' + esc(c.pdf) + '" target="_blank" rel="noopener">abrir la página en la biblioteca del IECan</a>').join('<br>') + '</small></div>' : '') + '</div>';
    return h + (window.AnPersonas ? window.AnPersonas.deDoc('DAT', d.id) : '') + '</div>';
  }

  /* ---------- capa ---------- */
  function styleOf(d) {
    const tipo = d.geometria.tipo, c = colorOf(d);
    const sel = d.id === selectedId;
    return {
      color: d.hipotesis ? '#d48a00' : c, weight: sel ? 4 : 2, dashArray: d.hipotesis ? '7 5' : null,
      fillColor: c, fillOpacity: (tipo === 'bando' || tipo === 'isla') ? (sel ? 0.18 : 0.05) : sel ? 0.5 : 0.3, opacity: (tipo === 'bando' || tipo === 'isla') ? 0.45 : 0.95,
    };
  }
  function build() {
    if (layer) { try { map.removeLayer(layer); } catch (e) { } }
    const big = (d) => ({ isla: 3, bando: 2, municipio: 1 }[d.geometria.tipo] || 0);
    const list = filtered().filter((d) => state.sinLocalizar || d.geometria.tipo !== 'isla' || d.id === selectedId).sort((a, b) => big(b) - big(a));
    byId = new Map(DB.datas.map((d) => [d.id, d]));
    layer = L.geoJSON({ type: 'FeatureCollection', features: list.map((d) => ({ type: 'Feature', properties: { id: d.id }, geometry: d.geojson })) }, {
      style: (ft) => styleOf(byId.get(ft.properties.id)),
      onEachFeature: (ft, lyr) => {
        const d = byId.get(ft.properties.id);
        lyr.bindPopup(() => fichaHTML(d), { maxWidth: 420, className: 'anDtPopup', autoPanPadding: [30, 30] });
        lyr.bindTooltip('Data ' + d.fuente.num + ' · ' + (d.ben[0] ? d.ben[0].nombre : ''), { sticky: true });
        lyr.on('click', (e) => { if (draw) { addPt(e); setTimeout(() => map.closePopup(), 0); return; } selectedId = d.id; layer.setStyle((f) => styleOf(byId.get(f.properties.id))); renderList(); });
      },
    });
    layer.__anambroDatas = true;
    if ($('datasTenerifeCheck')?.checked) layer.addTo(map);
    renderList(); renderChart();
  }
  function renderList() {
    const box = $('datasList'), cnt = $('datasCount');
    if (!box || !DB) return;
    const list = filtered().sort((a, b) => (year(a) || 9999) - (year(b) || 9999));
    if (cnt) cnt.textContent = list.length + ' de ' + DB.datas.length + ' datas' + (state.municipio ? ' · ' + state.municipio : '');
    box.innerHTML = list.map((d) => '<button type="button" class="anDtItem' + (d.id === selectedId ? ' on' : '') + '" data-dt-go="' + d.id + '"><span style="background:' + colorOf(d) + '"></span>' + esc(d.fechaTxt.split(/[;(]/)[0]) + ' · ' + esc(d.ben[0] ? d.ben[0].nombre : '') + (d.hipotesis ? ' <i>(hipótesis)</i>' : '') + (d.tipoDoc ? ' <i>(no es una data)</i>' : '') + (d.geometria.tipo === 'isla' ? ' <i>(sin lugar)</i>' : '') + '</button>').join('') || '<small>Ninguna data cumple los filtros.</small>';
  }
  function goTo(id) {
    if (!DB) { return load().then(() => { initControls(); goTo(id); }); }
    const d = DB.datas.find((x) => x.id === id); if (!d) return;
    if (!passes(d)) { Object.assign(state, { bloque: '', sub: '', origen: '', condicion: '', que: '', para: '', municipio: '', camino: '', palabraGuanche: false, huella: false, hipotesis: true, desde: 1496, hasta: 1615 }); syncControls(); }
    const ck = $('datasTenerifeCheck'); if (ck && !ck.checked) { ck.checked = true; ck.dispatchEvent(new Event('change')); return new Promise((r) => setTimeout(r, 80)).then(() => goTo(id)); }
    selectedId = id; build();
    layer.eachLayer((l) => {
      if (l.feature && l.feature.properties.id === id) {
        try { map.fitBounds(l.getBounds(), { maxZoom: 14, padding: [40, 40] }); } catch (e) { }
        setTimeout(() => l.openPopup(), 350);
      }
    });
  }

  /* ---------- gráfico por origen ---------- */
  const BASE_RANK = { documento: 3, editor: 2, hipotesis: 1 };
  const fmt = (n) => (Math.round(n * 10) / 10).toLocaleString('es-ES');
  function chartData() {
    const ds = DB.datas.filter((d) => !d.tipoDoc && passes(d, true));
    const groupOf = (b) => (b.origen && (state.grafHip || b.origenBase !== 'hipotesis') ? b.origen : 'sin dato');
    const baseOf = (b) => (b.origen ? b.origenBase || 'documento' : null);
    const acc = {}; const get = (g) => (acc[g] = acc[g] || { documento: 0, editor: 0, hipotesis: 0, total: 0 });
    const put = (g, base, v) => { const a = get(g); if (g === 'sin dato') a.total += v; else { a[base] += v; a.total += v; } };
    if (state.medida === 'personas') {
      const P = new Map();
      for (const d of ds) for (const b of d.ben) {
        const g = groupOf(b), k = g + '|' + (b.persona || b.nombre), base = baseOf(b);
        const prev = P.get(k);
        if (!prev || (BASE_RANK[base] || 0) > (BASE_RANK[prev.base] || 0)) P.set(k, { g, base });
      }
      for (const { g, base } of P.values()) put(g, base, 1);
    } else if (state.medida === 'datas') {
      for (const d of ds) {
        const G = new Map();
        for (const b of d.ben) { const g = groupOf(b), base = baseOf(b); if (g === 'sin dato') continue; const p = G.get(g); if (!p || BASE_RANK[base] > BASE_RANK[p]) G.set(g, base); }
        if (!G.size) put('sin dato', null, 1); else for (const [g, base] of G) put(g, base, 1);
      }
    } else {
      for (const d of ds) {
        const f = d.medida && d.medida.fanegas; if (!f || !d.ben.length) continue;
        for (const b of d.ben) put(groupOf(b), baseOf(b), f / d.ben.length);
      }
    }
    return { acc, n: ds.length };
  }
  function renderChart() {
    const box = $('datasChart'); if (!box || !DB) return;
    const { acc, n } = chartData();
    const unit = { personas: 'personas', datas: 'datas', fanegas: 'fanegas' }[state.medida];
    const rows = GRUPOS.filter((g) => acc[g] && acc[g].total > 0).sort((a, b) => acc[b].total - acc[a].total);
    const sin = acc['sin dato'] ? acc['sin dato'].total : 0;
    const conOrigen = rows.reduce((t, g) => t + acc[g].total, 0), todo = conOrigen + sin;
    const max = Math.max(1, ...rows.map((g) => acc[g].total));
    const pct = (v) => (todo ? Math.round((v / todo) * 1000) / 10 : 0).toLocaleString('es-ES');
    let h = '<div class="anDtWarn">⚠ <b>Son mínimos.</b> El origen solo consta para ' + fmt(conOrigen) + ' de ' + fmt(todo) + ' ' + unit + ' (' + pct(conOrigen) + ' %). El resto no dice de dónde era el beneficiario: cualquier grupo puede estar ahí.</div>';
    h += '<div class="anDtBars">';
    for (const g of rows) {
      const a = acc[g], c = ORIGEN_COLOR[g];
      const seg = (k, st, tt) => (a[k] > 0 ? '<span class="anDtSeg ' + k + '" style="width:' + (a[k] / max) * 100 + '%;' + st + '" title="' + esc(tt + ': ' + fmt(a[k]) + ' ' + unit) + '"></span>' : '');
      h += '<button type="button" class="anDtBarRow' + (state.origen === g ? ' on' : '') + '" data-dt-origen="' + esc(g) + '" title="Filtrar el mapa por este grupo"><span class="anDtBarLbl">' + esc(GRUPO_TXT[g]) + '</span><span class="anDtBarTrack">' +
        seg('documento', 'background:' + c, 'Lo dice el documento') + seg('editor', 'background:' + c + ';opacity:.55', 'Lo indica el editor') + seg('hipotesis', 'background:#f6d28a;border:1px dashed #d48a00', 'Hipótesis') +
        '</span><span class="anDtBarVal">' + fmt(a.total) + '</span></button>';
    }
    if (!rows.length) h += '<small>Ningún beneficiario con origen conocido con estos filtros.</small>';
    h += '</div><div class="anDtSinRow"><span class="anDtBarLbl">No consta</span><span class="anDtBarTrack"><span class="anDtSeg" style="width:' + Math.min(100, (sin / max) * 100) + '%;background:#c3c9ce"></span></span><span class="anDtBarVal">' + fmt(sin) + '</span>' + (sin > max ? '<small class="anDtOver">la barra gris no cabe: es ' + fmt(sin / max) + ' veces la mayor</small>' : '') + '</div>';
    { const T = {}; DB.datas.filter((d) => passes(d)).forEach((d) => (d.bloques || []).concat(d.subtemas || []).forEach((t) => (T[t] = (T[t] || 0) + 1)));
      h += '<div class="anDtTemasChart"><b>¿Qué se reparte? Temas</b> <small>(los mismos de todas las capas de historia de Canarias; toca uno para filtrar)</small>' + HT().chartHTML(T, state, 'data-dt-bloque', 'data-dt-sub') + '</div>'; }
    h += '<div class="datasLegend"><small><span style="background:#555"></span>lo dice el documento <span style="background:#555;opacity:.55"></span>lo indica el editor <span style="background:#f6d28a;border:1px dashed #d48a00"></span>hipótesis</small></div>';
    h += '<small class="anDtNote">' + n + ' datas con los filtros actuales (sin contar las escrituras posteriores). ' +
      (state.medida === 'personas' ? 'Cada nombre cuenta una vez aunque reciba varias datas; los homónimos pueden juntarse y las entradas colectivas («X y sus hermanos») cuentan como una.' :
        state.medida === 'datas' ? 'Una data con beneficiarios de varios grupos cuenta en cada grupo.' : 'Solo datas con medida conocida; si hay varios beneficiarios, la superficie se reparte a partes iguales. 1 f. ≈ 0,45 ha.') +
      ' Fuentes: Serra Ràfols (1978) y Moreno Fuentes (1988), IECan.</small>';
    box.innerHTML = h;
  }
  function renderNoDibujadas() {
    const box = $('datasNoDib'); if (!box || !DB || !DB.meta.noDibujadas) return;
    box.innerHTML = '<summary><small>Datas que no se dibujan (' + DB.meta.noDibujadas.length + ')</small></summary><ul>' + DB.meta.noDibujadas.map((x) => '<li><small><b>' + (x.obra === 'moreno' ? 'Libro V, doc. ' : 'Data ') + esc(x.num) + '</b>: ' + esc(x.motivo) + '</small></li>').join('') + '</ul>';
  }

  /* ---------- controles ---------- */
  function fillSelect(id, values, label) {
    const s = $(id); if (!s) return;
    s.innerHTML = '<option value="">' + label + '</option>' + values.map((v) => '<option value="' + esc(v) + '">' + esc(GRUPO_TXT[v] || v) + '</option>').join('');
  }
  let CALL = null;
  function countsAll() { if (CALL) return CALL; CALL = {}; DB.datas.forEach((d) => (d.bloques || []).concat(d.subtemas || []).forEach((t) => (CALL[t] = (CALL[t] || 0) + 1))); return CALL; }
  function syncControls() {
    if (DB) HT().fillSelects($('datasFBloque'), $('datasFSub'), countsAll(), state);
    for (const [id, k] of [['datasFOrigen', 'origen'], ['datasFCond', 'condicion'], ['datasFQue', 'que'], ['datasFPara', 'para'], ['datasFMuni', 'municipio'], ['datasFCamino', 'camino']]) if ($(id)) $(id).value = state[k];
    if ($('datasFDesde')) $('datasFDesde').value = state.desde;
    if ($('datasFHasta')) $('datasFHasta').value = state.hasta;
    if ($('datasFPalabra')) $('datasFPalabra').checked = state.palabraGuanche;
    if ($('datasFHuella')) $('datasFHuella').checked = state.huella;
    if ($('datasFHip')) $('datasFHip').checked = state.hipotesis;
    if ($('datasFSinLugar')) $('datasFSinLugar').checked = state.sinLocalizar;
  }
  function initControls() {
    const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
    const ds = DB.datas;
    fillSelect('datasFOrigen', [...GRUPOS.filter((g) => ds.some((d) => d.ben.some((b) => b.origen === g))), 'sin dato'], 'Quién: cualquier origen');
    fillSelect('datasFCond', uniq(ds.flatMap((d) => d.ben.flatMap((b) => b.condicion || []))), 'Cualquier condición');
    fillSelect('datasFQue', uniq(ds.flatMap((d) => d.que || [])), 'Qué: cualquier bien');
    fillSelect('datasFPara', uniq(ds.flatMap((d) => d.para || [])), 'Para qué: cualquier uso');
    fillSelect('datasFMuni', uniq(ds.flatMap((d) => d.municipios || [])), 'Dónde: cualquier municipio');
    { const s = $('datasFCamino'); if (s) { const c = {}; ds.forEach((d) => (d.caminos || []).forEach((k) => { c[k] = (c[k] || 0) + 1; })); const ks = Object.keys(c).filter((k) => k !== 'sin nombre').sort((a, b) => c[b] - c[a] || a.localeCompare(b, 'es')); s.innerHTML = '<option value="">Caminos: no filtrar</option><option value="*">Cualquier data que cite un camino (' + ds.filter((d) => (d.caminos || []).length).length + ')</option>' + ks.map((k) => '<option value="' + esc(k) + '">Camino de ' + esc(k === 'las Carretas' ? 'las Carretas' : k) + ' (' + c[k] + ')</option>').join('') + (c['sin nombre'] ? '<option value="sin nombre">Camino sin nombre (' + c['sin nombre'] + ')</option>' : ''); } }
    syncControls();
  }
  function bindControls() {
    const on = (id, ev, fn) => $(id)?.addEventListener(ev, fn);
    for (const [id, k] of [['datasFOrigen', 'origen'], ['datasFCond', 'condicion'], ['datasFQue', 'que'], ['datasFPara', 'para'], ['datasFMuni', 'municipio'], ['datasFCamino', 'camino']]) on(id, 'change', (e) => { state[k] = e.target.value; build(); });
    on('datasFBloque', 'change', (e) => { state.bloque = e.target.value; state.sub = ''; syncControls(); build(); });
    on('datasFSub', 'change', (e) => { state.sub = e.target.value; build(); });
    on('datasFDesde', 'change', (e) => { state.desde = +e.target.value || 1496; build(); });
    on('datasFHasta', 'change', (e) => { state.hasta = +e.target.value || 1615; build(); });
    on('datasFPalabra', 'change', (e) => { state.palabraGuanche = e.target.checked; build(); });
    on('datasFHuella', 'change', (e) => { state.huella = e.target.checked; build(); });
    on('datasFHip', 'change', (e) => { state.hipotesis = e.target.checked; build(); });
    on('datasFSinLugar', 'change', (e) => { state.sinLocalizar = e.target.checked; build(); });
    on('datasGrafHip', 'change', (e) => { state.grafHip = e.target.checked; renderChart(); });
    document.querySelectorAll('input[name=datasGrafMedida]').forEach((r) => r.addEventListener('change', (e) => { if (e.target.checked) { state.medida = e.target.value; renderChart(); } }));
    on('datasFReset', 'click', () => { Object.assign(state, { bloque: '', sub: '', origen: '', condicion: '', que: '', para: '', municipio: '', camino: '', palabraGuanche: false, huella: false, hipotesis: true, desde: 1496, hasta: 1615 }); syncControls(); build(); });
    on('datasTenerifeCheck', 'change', (e) => {
      if (e.target.checked) {
        $('datasStatus').textContent = 'Cargando datas…';
        load().then(() => { initControls(); build(); renderNoDibujadas(); $('datasStatus').textContent = ''; if (!(window.AnWin && ['datasBuscar', 'datasGrafico'].some((w) => window.AnWin.isOpen(w)))) W('open', 'datasBuscar'); try { if (!map.getBounds().intersects(L.latLngBounds([27.95, -17], [28.6, -16.1]))) map.fitBounds([[28.0, -16.95], [28.36, -16.6]]); } catch (er) { } })
          .catch((er) => { $('datasStatus').textContent = 'No se pudieron cargar las datas (' + er.message + ').'; e.target.checked = false; });
      } else { if (layer) map.removeLayer(layer); W('closeGroup', 'datas'); }
    });
    document.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('[data-dt-go]');
      if (b) { e.preventDefault(); load().then(() => { initControls(); goTo(b.dataset.dtGo); }); return; }
      const og = e.target.closest && e.target.closest('[data-dt-origen]');
      if (og) { e.preventDefault(); state.origen = state.origen === og.dataset.dtOrigen ? '' : og.dataset.dtOrigen; syncControls(); build(); return; }
      const tb = e.target.closest && e.target.closest('[data-dt-bloque]');
      if (tb) { e.preventDefault(); state.bloque = state.bloque === tb.dataset.dtBloque ? '' : tb.dataset.dtBloque; state.sub = ''; syncControls(); build(); return; }
      const ts = e.target.closest && e.target.closest('[data-dt-sub]');
      if (ts) { e.preventDefault(); state.sub = state.sub === ts.dataset.dtSub ? '' : ts.dataset.dtSub; syncControls(); build(); return; }
      const m = e.target.closest && e.target.closest('[data-dt-muni]');
      if (m) { e.preventDefault(); openMunicipio(m.dataset.dtMuni); }
    });
  }

  /* ---------- ficha municipal: sección «Datas del repartimiento» ---------- */
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  function openMunicipio(nombre) {
    load().then(() => {
      initControls();
      const target = DB.datas.flatMap((d) => d.municipios).find((m) => norm(m) === norm(nombre));
      state.municipio = target || ''; syncControls();
      const ck = $('datasTenerifeCheck'); if (ck) ck.checked = true;
      build();
      try { if (layer.getBounds().isValid()) map.fitBounds(layer.getBounds(), { padding: [40, 40], maxZoom: 13 }); } catch (e) { }
      W('open', 'datasBuscar', { restore: true });
    });
  }
  function injectMuni(box, popup) {
    if (!box || box.querySelector('.anDtFicha,.anDtMuni') || box.dataset.dtBusy) return;
    const txt = (box.innerHTML || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
    const m = txt.match(/Municipio:\s*([^\n<]+)/i);
    if (!m) return;
    const muni = m[1].trim();
    box.dataset.dtBusy = '1';
    load().then(() => {
      delete box.dataset.dtBusy;
      const sel = DB.datas.filter((d) => (d.municipios || []).some((x) => norm(x) === norm(muni)));
      if (!sel.length || box.querySelector('.anDtMuni')) return;
      const yrs = sel.map(year).filter(Boolean);
      const div = document.createElement('div');
      div.className = 'anDtMuni';
      div.innerHTML = '<b>📜 Datas del repartimiento</b> · ' + sel.length + ' data' + (sel.length > 1 ? 's' : '') + (yrs.length ? ' (' + Math.min(...yrs) + '–' + Math.max(...yrs) + ')' : '') + '<br><button type="button" class="action" data-dt-muni="' + esc(muni) + '">Ver en el mapa</button>';
      box.appendChild(div);
      try { if (popup && popup._updateLayout) { popup._updateLayout(); popup._updatePosition(); } } catch (e) { }
    }).catch(() => { delete box.dataset.dtBusy; });
  }
  let curPopup = null;
  map.on('popupopen', (ev) => { curPopup = ev.popup; const el = ev.popup.getElement && ev.popup.getElement(); injectMuni(el && el.querySelector('.leaflet-popup-content'), ev.popup); });
  try {
    const pane = map.getPane('popupPane');
    let t = 0;
    new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => pane.querySelectorAll('.leaflet-popup-content').forEach((b) => injectMuni(b, curPopup)), 150); })
      .observe(pane, { childList: true, subtree: true, characterData: true });
  } catch (e) { }

  /* ---------- fuentes en mapas exportados ---------- */
  if (typeof activeSourcesText === 'function') {
    const prev = activeSourcesText;
    activeSourcesText = function () { const r = prev.apply(this, arguments); return layer && map.hasLayer(layer) ? [r, SOURCE_TXT].filter(Boolean).join(' · ') : r; };
    try { window.activeSourcesText = activeSourcesText; } catch (e) { }
  }

  /* ---------- editor (solo modo autor) ---------- */
  const numOf = (id) => { const d = DB && DB.datas.find((x) => x.id === id); return d ? d.fuente.num : id; };
  function editorStatus(t) { const s = $('datasEdStatus'); if (s) s.textContent = t; }
  function startDraw() {
    if (!selectedId) { editorStatus('Toca primero un área o una data de la lista.'); return; }
    stopDraw(); draw = { pts: [], line: L.polyline([], { color: '#e0451f', weight: 3, dashArray: '4 4' }).addTo(map) };
    map.getContainer().style.cursor = 'crosshair';
    editorStatus('Haz clic en el mapa para marcar los vértices del área de la data ' + numOf(selectedId) + '. Pulsa «Terminar» al acabar.');
    map.on('click', addPt);
  }
  function addPt(e) { if (!draw || !e.latlng) return; const last = draw.pts[draw.pts.length - 1]; if (last && last.equals(e.latlng)) return; draw.pts.push(e.latlng); draw.line.setLatLngs([...draw.pts, draw.pts[0]]); L.DomEvent.stop(e); }
  function stopDraw() { if (draw) { map.off('click', addPt); try { map.removeLayer(draw.line); } catch (e) { } } draw = null; map.getContainer().style.cursor = ''; }
  function finishDraw() {
    if (!draw || draw.pts.length < 3) { editorStatus('Hacen falta al menos tres vértices.'); return; }
    const ring = draw.pts.map((p) => [+p.lng.toFixed(5), +p.lat.toFixed(5)]); ring.push(ring[0]);
    const gj = { type: 'Polygon', coordinates: [ring] };
    const d = DB.datas.find((x) => x.id === selectedId); d.geojson = gj; d._editada = true;
    try { const ed = JSON.parse(localStorage.getItem(EDIT_KEY) || '{}'); ed[selectedId] = gj; localStorage.setItem(EDIT_KEY, JSON.stringify(ed)); } catch (e) { }
    stopDraw(); build(); editorStatus('Área de la data ' + numOf(selectedId) + ' guardada en este navegador. Exporta el archivo para publicarla.');
  }
  function exportJSON() {
    if (!DB) return;
    const clean = JSON.parse(JSON.stringify(DB)); clean.datas.forEach((d) => { if (d.geoRef) { if (d._editada) delete d.geoRef; else delete d.geojson; } delete d._editada; });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(clean)], { type: 'application/json' }));
    a.download = 'datas-tenerife.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    editorStatus('Descargado datas-tenerife.json: súbelo a la raíz del repositorio.');
  }
  function bindEditor() {
    $('datasEdDraw')?.addEventListener('click', () => load().then(startDraw));
    $('datasEdFinish')?.addEventListener('click', finishDraw);
    $('datasEdCancel')?.addEventListener('click', () => { stopDraw(); editorStatus('Dibujo cancelado.'); });
    $('datasEdReset')?.addEventListener('click', () => {
      if (!selectedId) return;
      try { const ed = JSON.parse(localStorage.getItem(EDIT_KEY) || '{}'); delete ed[selectedId]; localStorage.setItem(EDIT_KEY, JSON.stringify(ed)); } catch (e) { }
      DB = null; loading = null; load().then(() => { build(); editorStatus('Restaurada el área original de la data ' + numOf(selectedId) + '.'); });
    });
    $('datasEdExport')?.addEventListener('click', exportJSON);
  }

  /* ---------- estilos ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .anDtCam{font-size:12px;background:#fbf1e9;border-left:3px solid #a65e2e;padding:3px 6px;margin:4px 0}
  .anDtPopup .leaflet-popup-content{max-height:62vh;overflow:auto;margin:12px 14px}
  .anDtFicha{font-size:13px;line-height:1.38}
  .anDtHead{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:2px}
  .anDtNum{font-weight:800;font-size:15px;color:#17324d}
  .anDtFecha{color:#555;margin-bottom:6px}
  .anDtSec{margin:6px 0}.anDtSec ul{margin:3px 0 3px 16px;padding:0}
  .anDtTag{display:inline-block;font-size:11px;padding:0 6px;border-radius:9px;background:#e6eef3;color:#234;white-space:nowrap}
  .anDtTag.anDtHyp{background:#fff1d6;color:#8a5600;border:1px dashed #d48a00;font-weight:700}
  .anDtEv{font-size:12px;background:#fffaf0;border-left:3px solid #d48a00;padding:3px 6px;margin:3px 0}
  .anDtFrag{margin:6px 0;padding:6px 9px;border-left:3px solid #8a6a3a;background:#f7f2ea;font-style:italic}
  .anDtHr{border:0;border-top:1px dotted #ccc;margin:4px 0}
  .anDtSrc{border-top:1px solid #ddd;margin-top:6px;padding-top:4px}
  .anDtRel{font-size:11px;padding:1px 6px;border-radius:8px;border:1px solid #9ab;background:#fff;cursor:pointer}
  .anDtMuni{margin-top:7px;padding-top:6px;border-top:1px solid #ddd}
  .datasFilters{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:6px 0}
  .datasFilters select,.datasFilters input[type=number]{width:100%;font-size:12px}
  #datasList{display:flex;flex-direction:column;gap:2px;margin-top:4px}
  .anDtItem{text-align:left;font-size:12px;border:1px solid #d5dde2;background:#fff;border-radius:6px;padding:3px 6px;cursor:pointer}
  .anDtItem.on{border-color:#17324d;background:#eef4f8}
  .anDtItem span{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px;vertical-align:middle}
  .anDtNoData{background:#ececec;color:#444;border:1px solid #bbb}
  #datasChart{margin:0}
  .anDtTemasChart{margin-top:10px;padding-top:6px;border-top:1px solid #d5dde2} .anDtTemas{margin:2px 0 4px}
  .anDtWarn{font-size:13px;background:#fff6e0;border:2px solid #d48a00;border-radius:6px;padding:5px 7px;margin-bottom:6px;line-height:1.3}
  .anDtBars{display:flex;flex-direction:column;gap:3px}
  .anDtBarRow,.anDtSinRow{display:grid;grid-template-columns:118px 1fr 44px;align-items:center;gap:5px;font-size:12px;border:0;background:none;padding:1px 2px;text-align:left;cursor:pointer;border-radius:4px}
  .anDtSinRow{cursor:default;margin-top:5px;padding-top:5px;border-top:1px dashed #ccc;position:relative}
  .anDtBarRow:hover,.anDtBarRow.on{background:#eef4f8}
  .anDtBarTrack{display:flex;height:13px;background:#f0f2f4;border-radius:3px;overflow:hidden}
  .anDtSeg{display:block;height:100%;box-sizing:border-box}
  .anDtBarVal{text-align:right;font-variant-numeric:tabular-nums}
  .anDtOver{grid-column:1/4;color:#666}
  .anDtNote{display:block;color:#555;margin-top:4px;line-height:1.3}
  .datasGrafCtl{font-size:12px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
  .datasLegend span{display:inline-block;width:12px;height:10px;margin:0 3px 0 8px;vertical-align:middle;border:1px solid #0003}
  `;
  document.head.appendChild(css);

  bindControls(); bindEditor();
  window.__anambroDatas = { load, goTo, openMunicipio, state, layer: () => layer, data: () => DB, injectMuni };
})();
