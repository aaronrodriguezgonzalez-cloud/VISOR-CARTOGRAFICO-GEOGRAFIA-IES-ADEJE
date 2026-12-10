/* ANAMBRO · Lugares en los Acuerdos del Cabildo de Tenerife
   Fuentes: E. Serra Ràfols (ed.), Acuerdos del Cabildo de Tenerife I (1497-1507), FRC IV, IECan, 1949 (2.ª ed. 1996);
   E. Serra Ràfols y L. de la Rosa, Acuerdos... II (1508-1513), FRC V, 1952 (2.ª ed. 1996) III (1514-1518), FRC XIII, 1965, IV (1518-1525), FRC XVI, 1970; L. de la Rosa y M. Marrero, V (1525-1533), FRC XXVI, 1986; M. Marrero, M. Padrón y B. Rivero, VI (1538-1544), FRC XXXVI, 1998; VII (1545-1549), FRC XXXVIII, 2000.
   Topónimos actuales: Nomenclátor Geográfico Básico de España (IGN/CNIG). */
(function () {
  'use strict';
  if (window.__anambroAcuerdos || typeof L === 'undefined' || typeof map === 'undefined') return;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const URL_DATA = 'acuerdos-tenerife.json?v=20261211a';
  const SOURCE_TXT = 'Acuerdos del Cabildo de Tenerife I-VII (1497-1549), ed. E. Serra Ràfols, L. de la Rosa, M. Marrero, M. Padrón y B. Rivero, Fontes Rerum Canariarum, Instituto de Estudios Canarios · topónimos: NGBE (IGN/CNIG)';
  const COLOR = '#6a3d9a', HIP = '#d48a00';
  const TEMA_COLOR = { 'ganado y dehesas': '#5b8c2a', 'montes y pinares': '#1f6b3a', 'aguas': '#1f78b4', 'azúcar': '#b15928', 'comercio y puertos': '#2b5fa8', 'abastos y precios': '#8c6d1f', 'pesca': '#3a8fa3', 'guanches': '#b4472a', 'gomeros': '#7a8f2a', 'esclavos': '#3b3b3b', 'portugueses': '#1f7a5c', 'sanidad': '#c0392b', 'vecindad y poblamiento': '#7a4f3a', 'gobierno del Cabildo': '#6a3d9a', 'repartimientos': '#a0522d', 'cargos': '#8e6cb8', 'justicia y castigos': '#7b1f2a', 'la Corona y la Corte': '#c9a227', 'agricultura': '#8db33a', 'oficios': '#7f6a52', 'religión e Iglesia': '#5d4a8a', 'vida urbana': '#9c8c74', 'obras públicas': '#6e7f8d', 'caminos': '#a65e2e', 'relaciones con otras islas y el exterior': '#2f8f9d', 'defensa y piratería': '#1b2f5c', 'moneda': '#b8860b', 'fiestas y devociones': '#d35d9b', 'mujeres': '#c2569b', 'enseñanza y cultura': '#3d7ab8' };
  const GENTES_TXT = { guanches: 'guanches', gomeros: 'gomeros', canarios: 'canarios', esclavos: 'esclavos', horros: 'horros (libertos)', portugueses: 'portugueses', mujeres: 'mujeres', genoveses: 'genoveses', extranjeros: 'extranjeros', franceses: 'franceses', negros: 'negros', moriscos: 'moriscos' };
  const TOMO_TXT = { 1: 'Tomo I (1497-1507)', 2: 'Tomo II (1508-1513)', 3: 'Tomo III (1514-1518)', 4: 'Tomo IV (1518-1525)', 5: 'Tomo V (1525-1533)', 6: 'Tomo VI (1538-1544)', 7: 'Tomo VII (1545-1549)' };
  const ROMANO = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII' };
  const Y0 = 1497, Y1 = 1549;
  const BLANK = () => ({ tema: '', gente: '', municipio: '', q: '', desde: Y0, hasta: Y1, hipotesis: true, comarcas: true, ambito: '', tomo: '', ids: null });
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const fechaTxt = (f) => { if (!f) return 's. f.'; const [y, m, d] = f.split('-').map(Number); return d + ' de ' + MESES[m - 1] + ' de ' + y; };
  const year = (a) => (a.fecha ? +a.fecha.slice(0, 4) : null);

  let DB = null, loading = null, layer = null, zonaLayer = null, selLugar = null, selAcuerdo = null;
  const byLugar = new Map(), lyrOf = new Map();
  const state = BLANK();

  function load() {
    if (DB) return Promise.resolve(DB);
    if (loading) return loading;
    loading = fetch(URL_DATA).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then((j) => {
      j.byId = new Map(j.acuerdos.map((a) => [a.id, a])); return (DB = j);
    });
    return loading;
  }
  const normTxt = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  function passes(a) {
    const s = state, y = year(a);
    if (s.ids && !s.ids.has(a.id)) return false;
    if (s.tema && !a.temas.includes(s.tema)) return false;
    if (s.ambito && a.ambito !== s.ambito) return false;
    if (s.tomo && String(a.tomo) !== String(s.tomo)) return false;
    if (s.gente && !(a.gentes || []).includes(s.gente)) return false;
    if (y && (y < s.desde || y > s.hasta)) return false;
    if (s.municipio && !a.lugares.some((l) => (DB.lugares[l.k].municipios || []).includes(s.municipio))) return false;
    if (s.q) { const q = normTxt(s.q); if (!normTxt([a.resumen, a.frag, a.lugares.map((l) => DB.lugares[l.k].nombre + ' ' + (l.papel || '')).join(' ')].join(' ')).includes(q)) return false; }
    return true;
  }
  const filtered = () => (DB ? DB.acuerdos.filter((a) => passes(a)) : []);

  /* ---------- fichas ---------- */
  function pdfLink(a) {
    const T = (DB.meta.tomos || {})[a.tomo] || {}, u = T.pdfUrl || (a.tomo === 1 ? DB.meta.pdfUrl : null);
    return u ? '<a href="' + esc(u) + '#page=' + a.fuente.pdf + '" target="_blank" rel="noopener">Abrir la página en la biblioteca del IECan</a>' : '';
  }
  function acuerdoHTML(a, lugarK) {
    const here = lugarK ? a.lugares.find((l) => l.k === lugarK) : null;
    let h = '<div class="anAcFicha' + (lugarK && a.id === selAcuerdo ? ' sel' : '') + '" data-ac="' + esc(a.id) + '">';
    h += '<div class="anAcHead"><b>' + etiqueta(a) + '</b> · 📅 ' + (a.fechaTxt ? esc(a.fechaTxt) : fechaTxt(a.fecha)) + '</div>';
    h += '<div class="anAcTemas">' + a.temas.map((t) => '<span class="anAcTema" style="border-color:' + (TEMA_COLOR[t] || COLOR) + '">' + esc(t) + '</span>').join('') + '</div>';
    if (here && here.papel) h += '<div class="anAcPapel">📍 Aquí: ' + esc(here.papel) + (here.lit ? ' <small>(«' + esc(here.lit) + '»)</small>' : '') + (here.implicito ? ' <span class="anAcTag anAcCtx">deducido del contexto</span><br><small>El acuerdo no nombra el lugar: ' + esc(here.implicito) + '.</small>' : '') + '</div>';
    if (a.ambito === 'villa') h += '<span class="anAcTag anAcVilla">asunto de la villa</span> ';
    h += '<div>' + esc(a.resumen) + '</div>';
    if (a.frag) h += a.fragLit === false ? '<div class="anAcFrag ed">«' + esc(a.frag) + '» <small>(del extracto de la edición: puede ser redacción de los editores)</small></div>' : '<div class="anAcFrag">«' + esc(a.frag) + '»' + (a.tomo > 1 ? ' <small>(texto del acta)</small>' : '') + '</div>';
    if (a.nota) h += '<small>' + esc(a.nota) + '</small><br>';
    if (a.caminos) h += '<div class="anAcCam">🛤️ <b>' + (a.caminos.trata ? 'Trata de caminos' : 'Cita un camino (como referencia o lindero)') + '</b>' + (a.caminos.n.length ? ': ' + a.caminos.n.map((c) => c === 'las Carretas' ? 'camino de las Carretas' : 'camino de ' + esc(c)).join(' · ') : '') + (a.caminos.cita ? '<br><small>En el texto: «…' + esc(a.caminos.cita) + '…»</small>' : '') + '</div>';
    const otros = a.lugares.filter((l) => l.k !== lugarK);
    if (otros.length) h += '<small><b>Otros lugares citados:</b> ' + otros.map((l) => { const g = DB.lugares[l.k]; return g.geojson ? '<button type="button" class="anAcChip" data-ac-lugar="' + esc(l.k) + '">' + esc(g.nombre) + (l.implicito ? ' (por el contexto)' : '') + '</button>' : '<span class="anAcChip off" title="sin localizar">' + esc(g.nombre) + '</span>'; }).join(' ') + '</small><br>';
    if (a.zona) h += '<button type="button" class="action anAcZonaBtn" data-ac-zona="' + esc(a.id) + '">🗺️ Ver la zona del acuerdo</button> <small>(límite aproximado)</small><br>';
    if (a.rel && a.rel.length) h += '<small>Relacionados: ' + a.rel.filter((r) => DB.byId.has(r)).map((r) => '<button type="button" class="anAcChip" data-ac-go="' + esc(r) + '">' + etiqueta(DB.byId.get(r)) + '</button>').join(' ') + '</small><br>';
    h += '<small class="anAcSrc">Fuente: ' + esc(a.fuente.cita) + ', ' + (a.tomo === 1 ? 'n.º ' : 'cabildo n.º ') + esc(a.fuente.num) + ', p. ' + a.fuente.pagina + '. ' + (a.tomo >= 6 ? 'Resumen hecho sobre la transcripción literal del acta. ' : a.tomo > 1 ? 'Resumen hecho sobre el extracto de los editores. ' : '') + pdfLink(a) + '</small>';
    return h + '</div>';
  }
  function etiqueta(a) { return a.tomo === 1 ? 'Acuerdo ' + esc(a.n) : 'T. ' + ROMANO[a.tomo] + ' · cabildo ' + esc(a.n); }
  function lugarHTML(k) {
    const g = DB.lugares[k];
    const acs = g.acuerdos.map((id) => DB.byId.get(id)).filter((a) => a && passes(a)).sort((x, y) => (y.id === selAcuerdo) - (x.id === selAcuerdo) || (x.fecha || '').localeCompare(y.fecha || ''));
    let h = '<div class="anAcLugar"><div class="anAcHead"><b>🏛️ ' + esc(g.nombre) + '</b>' + (g.hip ? ' <span class="anAcTag anAcHyp">ubicación con hipótesis</span>' : '') + '</div>';
    if (g.actual) h += '<small>Hoy: ' + esc(g.actual) + (g.municipios && g.municipios.length ? ' · ' + esc(g.municipios.join(', ')) : '') + '</small>';
    if (g.ev && g.ev.length) h += '<div class="anAcEv"><b>' + (g.hip ? 'Evidencias' : 'Nota') + ':</b><ul>' + g.ev.map((e) => '<li>' + esc(e) + '</li>').join('') + '</ul></div>';
    h += '<div class="anAcCount">' + acs.length + ' acuerdo' + (acs.length === 1 ? '' : 's') + ' lo cita' + (acs.length === 1 ? '' : 'n') + (acs.length < g.acuerdos.length ? ' con los filtros actuales (de ' + g.acuerdos.length + ')' : '') + ':</div>';
    h += '<div class="anAcScroll">' + acs.map((a) => acuerdoHTML(a, k)).join('<hr class="anAcHr">') + '</div>';
    if (g.municipios && g.municipios.length && window.__anambroDatas) h += '<div class="anAcLink">📜 ' + g.municipios.map((m) => '<button type="button" class="anAcChip" data-dt-muni="' + esc(m) + '">Datas de ' + esc(m) + '</button>').join(' ') + '</div>';
    return h + '</div>';
  }

  /* ---------- mapa ---------- */
  function countFor(k) { return DB.lugares[k].acuerdos.reduce((n, id) => n + (passes(DB.byId.get(id)) ? 1 : 0), 0); }
  function colorFor(k) {
    if (state.tema) return TEMA_COLOR[state.tema] || COLOR;
    const c = {}; DB.lugares[k].acuerdos.forEach((id) => { const a = DB.byId.get(id); if (passes(a)) a.temas.forEach((t) => (c[t] = (c[t] || 0) + 1)); });
    const top = Object.entries(c).sort((x, y) => y[1] - x[1])[0];
    return top ? TEMA_COLOR[top[0]] || COLOR : COLOR;
  }
  function build() {
    if (layer) { try { map.removeLayer(layer); } catch (e) { } }
    layer = L.featureGroup(); lyrOf.clear();
    const order = Object.keys(DB.lugares).filter((k) => DB.lugares[k].geojson && (state.ambito !== 'territorio' || !DB.lugares[k].villa) && (state.hipotesis || !DB.lugares[k].hip) && (state.comarcas || DB.lugares[k].tipo !== 'comarca') && (!state.municipio || (DB.lugares[k].municipios || []).includes(state.municipio)));
    const big = (k) => ({ comarca: 3, area: 2, linea: 1 }[DB.lugares[k].tipo] || 0);
    order.sort((a, b) => big(b) - big(a));
    for (const k of order) {
      const n = countFor(k); if (!n) continue;
      const g = DB.lugares[k], c = colorFor(k), sel = k === selLugar;
      const dash = g.hip ? '6 5' : null, stroke = g.hip ? HIP : c;
      let lyr;
      if (g.villa) {
        const [lon, lat] = g.geojson.coordinates, sz = Math.min(26, 10 + Math.sqrt(n) * 2.6);
        lyr = L.marker([lat, lon], { icon: L.divIcon({ className: '', html: '<div class="anAcSq' + (sel ? ' sel' : '') + (g.hip ? ' hip' : '') + '" style="width:' + sz + 'px;height:' + sz + 'px;background:' + c + '"></div>', iconSize: [sz, sz], iconAnchor: [sz / 2, sz / 2] }), zIndexOffset: 500 });
      } else if (g.geojson.type === 'Point') {
        const [lon, lat] = g.geojson.coordinates;
        lyr = L.circleMarker([lat, lon], { radius: Math.min(16, 5 + Math.sqrt(n) * 2.2), color: sel ? '#111' : stroke, weight: sel ? 3 : 2, dashArray: dash, fillColor: c, fillOpacity: 0.75 });
      } else {
        const line = g.geojson.type.indexOf('Line') >= 0;
        lyr = L.geoJSON(g.geojson, { style: { color: sel ? '#111' : (line ? c : stroke), weight: line ? (sel ? 6 : 4) : (sel ? 3 : 1.6), dashArray: dash || (line ? null : (g.tipo === 'comarca' ? '3 4' : null)), fillColor: c, fillOpacity: g.tipo === 'comarca' ? (sel ? 0.16 : 0.05) : (sel ? 0.4 : 0.2), opacity: 0.9 } });
      }
      lyr.bindPopup(() => lugarHTML(k), { maxWidth: 420, minWidth: 300, autoPanPadding: [30, 30] });
      lyr.bindTooltip(esc(g.nombre) + ' · ' + n, { sticky: true });
      lyr.on('click', () => { selLugar = k; });
      lyrOf.set(k, lyr); lyr.addTo(layer);
    }
    if ($('acuerdosCheck')?.checked) layer.addTo(map);
    renderList(); renderChart(); renderSinLugar();
    $('acuerdosCount').textContent = filtered().length + ' de ' + DB.acuerdos.length + ' acuerdos · ' + lyrOf.size + ' lugares en el mapa';
  }
  function showZona(id) {
    const a = DB.byId.get(id); if (!a || !a.zona) return;
    if (zonaLayer) map.removeLayer(zonaLayer);
    zonaLayer = L.geoJSON(a.zona.geojson, { style: { color: '#111', weight: 2.5, dashArray: '8 6', fillColor: (TEMA_COLOR[a.temas[0]] || COLOR), fillOpacity: 0.12 }, interactive: false }).addTo(map);
    zonaLayer.bindTooltip('Zona del acuerdo ' + a.n + ' (aproximada)', { permanent: false });
    try { map.fitBounds(zonaLayer.getBounds(), { padding: [40, 40], maxZoom: 13 }); } catch (e) { }
    const s = $('acuerdosZonaInfo'); if (s) s.innerHTML = 'Zona del acuerdo ' + esc(a.n) + ' dibujada (aproximada). <button type="button" class="anAcChip" id="acuerdosZonaOff">Quitar</button>';
  }
  function hideZona() { if (zonaLayer) { map.removeLayer(zonaLayer); zonaLayer = null; } const s = $('acuerdosZonaInfo'); if (s) s.textContent = ''; }
  function openLugar(k, noFit) {
    selLugar = k; build();
    const lyr = lyrOf.get(k); if (!lyr) return;
    if (!noFit) try { const b = lyr.getBounds ? lyr.getBounds() : L.latLngBounds([lyr.getLatLng(), lyr.getLatLng()]); map.fitBounds(b, { padding: [60, 60], maxZoom: 13 }); } catch (e) { }
    setTimeout(() => lyr.openPopup(lyr.getLatLng ? lyr.getLatLng() : undefined), 350);
  }
  function goTo(id) {
    return load().then(() => {
      const a = DB.byId.get(id); if (!a) return;
      const ck = $('acuerdosCheck'); if (ck && !ck.checked) ck.checked = true;
      if (!passes(a)) { Object.assign(state, BLANK()); if (recPaso >= 0) { recPaso = -1; renderRec(); } syncControls(); }
      selAcuerdo = id;
      const k = a.lugares.map((l) => l.k).find((x) => DB.lugares[x].geojson && (state.comarcas || DB.lugares[x].tipo !== 'comarca')) || a.lugares.map((l) => l.k).find((x) => DB.lugares[x].geojson);
      if (k && DB.lugares[k].tipo === 'comarca') state.comarcas = true;
      if (a.zona) showZona(id); else hideZona();
      const d = $('acuerdosDetalle'); if (d) d.hidden = true;
      if (k) openLugar(k, !!a.zona); else { build(); showDetalle(a); }
    });
  }
  function showDetalle(a) { const d = $('acuerdosDetalle'); if (d) { d.innerHTML = acuerdoHTML(a, null); d.hidden = false; d.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }

  /* ---------- panel ---------- */
  function renderList() {
    const box = $('acuerdosList'); if (!box) return;
    const L2 = filtered().filter((a) => a.lugares.length).sort((x, y) => (x.fecha || '').localeCompare(y.fecha || ''));
    box.innerHTML = (L2.length > 400 ? '<small>' + L2.length + ' acuerdos con lugar: se muestran los 400 primeros; filtra por tema, tomo o años para ver otros.</small>' : '') + L2.slice(0, 400).map((a) => '<button type="button" class="anAcItem' + (a.id === selAcuerdo ? ' on' : '') + '" data-ac-go="' + esc(a.id) + '"><span style="background:' + (TEMA_COLOR[a.temas[0]] || COLOR) + '"></span><b>' + etiqueta(a) + '</b> · ' + esc(a.fecha || '') + ' · ' + esc(a.resumen.slice(0, 90)) + (a.resumen.length > 90 ? '…' : '') + (a.lugares.length ? '' : ' <i>(crónica)</i>') + (a.ambito === 'villa' ? ' <i>(villa)</i>' : '') + (a.lugares.some((l) => l.implicito) ? ' <i>(lugar por el contexto)</i>' : '') + '</button>').join('') || '<small>Ningún acuerdo con estos filtros.</small>';
  }
  function renderSinLugar() {
    const box = $('acuerdosSinLugar'); if (!box) return;
    const S = filtered().filter((a) => !a.lugares.some((l) => DB.lugares[l.k].geojson)).sort((x, y) => (x.fecha || '').localeCompare(y.fecha || ''));
    let h = '<summary><b>📜 Crónica: acuerdos sin lugar en el mapa (' + S.length + ')</b><br><small>Disposiciones para toda la isla, cargos, pleitos, fiestas, epidemias… ordenadas por fecha</small></summary>', yr = 0;
    S.forEach((a) => { const y = year(a); if (y !== yr) { yr = y; h += '<div class="anAcYr">' + (y || 's. f.') + '</div>'; } h += '<button type="button" class="anAcItem" data-ac-go="' + esc(a.id) + '"><span style="background:' + (TEMA_COLOR[a.temas[0]] || COLOR) + '"></span><b>' + esc((a.fechaTxt || fechaTxt(a.fecha)).replace(/ de \d{4}$/, '')) + '</b> · ' + esc(a.resumen.length > 150 ? a.resumen.slice(0, 147) + '…' : a.resumen) + '</button>'; });
    box.innerHTML = h;
  }
  function renderChart() {
    const box = $('acuerdosChart'); if (!box) return;
    const F = filtered(), T = {}, Y = {}, P = {};
    F.forEach((a) => { a.temas.forEach((t) => (T[t] = (T[t] || 0) + 1)); const y = year(a); if (y) Y[y] = (Y[y] || 0) + 1; a.lugares.forEach((l) => (P[l.k] = (P[l.k] || 0) + 1)); });
    const bars = (obj, lbl, col, click) => { const e = Object.entries(obj).sort((a, b) => b[1] - a[1]); const mx = Math.max(1, ...e.map((x) => x[1])); return e.map(([k, v]) => '<button type="button" class="anAcBar" ' + click(k) + '><span class="anAcBarLbl">' + esc(lbl(k)) + '</span><span class="anAcBarTrack"><span style="width:' + (v / mx) * 100 + '%;background:' + col(k) + '"></span></span><span class="anAcBarVal">' + v + '</span></button>').join(''); };
    const yrs = []; for (let y = Y0; y <= Y1; y++) yrs.push(y);
    const mxY = Math.max(1, ...yrs.map((y) => Y[y] || 0));
    const nv = F.filter((a) => a.ambito === 'villa').length, ni = F.filter((a) => a.ambito === 'isla').length;
    const nt = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 }; F.forEach((a) => nt[a.tomo]++);
    let h = '<div class="anAcAmb"><button type="button" class="anAcChip" data-ac-amb="territorio">🗺️ Territorio: ' + (F.length - nv - ni) + '</button> <button type="button" class="anAcChip" data-ac-amb="villa">🏘️ Villa: ' + nv + '</button> <button type="button" class="anAcChip" data-ac-amb="isla">📜 Crónica: ' + ni + '</button></div><div class="anAcAmb">' + [1, 2, 3, 4, 5, 6, 7].map((t) => '<button type="button" class="anAcChip' + (String(state.tomo) === String(t) ? ' on' : '') + '" data-ac-tomo="' + t + '">' + TOMO_TXT[t] + ': ' + nt[t] + '</button>').join(' ') + '</div><b>Temas</b> <small>(un acuerdo puede tener varios; toca uno para filtrar)</small>' + bars(T, (k) => k, (k) => TEMA_COLOR[k] || COLOR, (k) => 'data-ac-tema="' + esc(k) + '"');
    h += '<b>Por año</b><div class="anAcYears">' + yrs.map((y) => '<div title="' + y + ': ' + (Y[y] || 0) + '"><span style="height:' + ((Y[y] || 0) / mxY) * 46 + 'px"></span><small>' + String(y).slice(2) + '</small></div>').join('') + '</div><small class="anAcNote">Los tomos I, VI y VII traen las actas íntegras; los tomos II a V son extractos por sesiones. Faltan los libros de 1533 a 1538. Los años con muchos acuerdos reflejan también cuánto se conservó.</small>';
    const top = Object.fromEntries(Object.entries(P).sort((a, b) => b[1] - a[1]).slice(0, 10));
    h += '<b>Lugares más citados</b>' + bars(top, (k) => DB.lugares[k].nombre.replace(/\s*\(.*$/, '').slice(0, 34), () => COLOR, (k) => 'data-ac-lugar="' + esc(k) + '"');
    h += '<small class="anAcNote">' + F.length + ' acuerdos con los filtros actuales. No están todos los del libro: se han recogido los que aportan algo sobre el territorio o la sociedad de la época; se dejan fuera fórmulas, poderes y trámites repetidos.</small>';
    box.innerHTML = h;
  }
  function fillSelect(id, values, label, fmt) {
    const s = $(id); if (!s) return; const v = s.value;
    s.innerHTML = '<option value="">' + esc(label) + '</option>' + values.map((x) => '<option value="' + esc(x) + '">' + esc(fmt ? fmt(x) : x) + '</option>').join('');
    s.value = v;
  }
  function syncControls() {
    const set = (id, v) => { const e = $(id); if (e) { if (e.type === 'checkbox') e.checked = v; else e.value = v; } };
    set('acuerdosFTema', state.tema); set('acuerdosFGente', state.gente); set('acuerdosFMuni', state.municipio); set('acuerdosFQ', state.q);
    set('acuerdosFDesde', state.desde); set('acuerdosFHasta', state.hasta); set('acuerdosFHip', state.hipotesis); set('acuerdosFAmbito', state.ambito); set('acuerdosFTomo', state.tomo); set('acuerdosFComarcas', state.comarcas);
  }
  let inited = false;
  function initControls() {
    if (inited || !DB) return; inited = true;
    fillSelect('acuerdosFTema', [...new Set(DB.acuerdos.flatMap((a) => a.temas))].sort((a, b) => a.localeCompare(b, 'es')), 'Tema: todos');
    fillSelect('acuerdosFGente', [...new Set(DB.acuerdos.flatMap((a) => a.gentes || []))].sort(), 'Gentes citadas: cualquiera', (x) => 'Menciona ' + (GENTES_TXT[x] || x));
    fillSelect('acuerdosFMuni', [...new Set(Object.values(DB.lugares).flatMap((g) => g.municipios || []))].sort((a, b) => a.localeCompare(b, 'es')), 'Municipio actual: todos');
    syncControls();
  }
  function bindControls() {
    const on = (id, ev, fn) => { const e = $(id); if (e) e.addEventListener(ev, fn); };
    const re = () => { if (DB) build(); };
    on('acuerdosFTema', 'change', (e) => { state.tema = e.target.value; re(); });
    on('acuerdosFGente', 'change', (e) => { state.gente = e.target.value; re(); });
    on('acuerdosFMuni', 'change', (e) => { state.municipio = e.target.value; re(); });
    let tq = 0; on('acuerdosFQ', 'input', (e) => { clearTimeout(tq); tq = setTimeout(() => { state.q = e.target.value.trim(); re(); }, 250); });
    on('acuerdosFDesde', 'change', (e) => { state.desde = +e.target.value || Y0; re(); });
    on('acuerdosFHasta', 'change', (e) => { state.hasta = +e.target.value || Y1; re(); });
    on('acuerdosFHip', 'change', (e) => { state.hipotesis = e.target.checked; re(); });
    on('acuerdosFAmbito', 'change', (e) => { state.ambito = e.target.value; re(); });
    on('acuerdosFTomo', 'change', (e) => { state.tomo = e.target.value; re(); });
    on('acuerdosFComarcas', 'change', (e) => { state.comarcas = e.target.checked; re(); });
    on('acuerdosFReset', 'click', () => { Object.assign(state, BLANK()); recPaso = -1; renderRec(); syncControls(); hideZona(); re(); });
    on('acuerdosCheck', 'change', (e) => {
      if (e.target.checked) {
        $('acuerdosStatus').textContent = 'Cargando acuerdos…';
        load().then(() => { initControls(); build(); $('acuerdosStatus').textContent = ''; try { if (!map.getBounds().intersects(L.latLngBounds([28.3, -16.6], [28.6, -16.1]))) map.fitBounds([[28.38, -16.6], [28.58, -16.2]]); } catch (er) { } })
          .catch((er) => { $('acuerdosStatus').textContent = 'No se pudieron cargar los acuerdos (' + er.message + ').'; e.target.checked = false; });
      } else { if (layer) map.removeLayer(layer); hideZona(); }
    });
    document.addEventListener('click', (e) => {
      const t = e.target.closest ? e.target : null; if (!t) return;
      const go = t.closest('[data-ac-go]'); if (go) { e.preventDefault(); goTo(go.dataset.acGo); return; }
      const lg = t.closest('[data-ac-lugar]'); if (lg) { e.preventDefault(); load().then(() => { const ck = $('acuerdosCheck'); if (ck) ck.checked = true; if (state.municipio && !(DB.lugares[lg.dataset.acLugar].municipios || []).includes(state.municipio)) { state.municipio = ''; syncControls(); } openLugar(lg.dataset.acLugar); }); return; }
      const z = t.closest('[data-ac-zona]'); if (z) { e.preventDefault(); showZona(z.dataset.acZona); return; }
      if (t.closest('#acuerdosZonaOff')) { e.preventDefault(); hideZona(); return; }
      const am2 = t.closest('[data-ac-amb]'); if (am2) { e.preventDefault(); state.ambito = state.ambito === am2.dataset.acAmb ? '' : am2.dataset.acAmb; syncControls(); build(); return; }
      const to = t.closest('[data-ac-tomo]'); if (to) { e.preventDefault(); state.tomo = String(state.tomo) === to.dataset.acTomo ? '' : to.dataset.acTomo; syncControls(); build(); return; }
      const tm = t.closest('[data-ac-tema]'); if (tm) { e.preventDefault(); state.tema = state.tema === tm.dataset.acTema ? '' : tm.dataset.acTema; syncControls(); build(); return; }
      const rc = t.closest('[data-ac-rec]'); if (rc) { e.preventDefault(); recGo(rc.dataset.acRec); return; }
      if (t.closest('#acuerdosRecStart')) { e.preventDefault(); recGo(0); return; }
      const am = t.closest('[data-ac-muni]'); if (am) { e.preventDefault(); openMunicipio(am.dataset.acMuni); }
    });
  }


  /* ---------- recorrido: los guanches en las actas ---------- */
  const REC = [
    { t: '«La isla revuelta»', y: '1498-1499', ids: ['A1-47', 'A1-116', 'A1-118', 'A1-124', 'A1-125'],
      x: 'Recién acabada la conquista, el Cabildo habla de esclavos guanches que huyen a los montes: los «alzados». Quien los captura se los queda, salvo si son de los cuatro bandos de paces (Anaga, Güímar, Abona y Adeje), que habían pactado con los castellanos: por esos se paga una recompensa. Ya aparece una idea que se repetirá: soltar a algunos guanches para que ayuden a atrapar a los demás.' },
    { t: 'Pastores bajo vigilancia', y: '1499-1505', ids: ['A1-98', 'A1-104', 'A1-346', 'A1-376', 'A1-452'],
      x: 'Los guanches, libres, horros o esclavos, son los pastores de la isla, y las ordenanzas los vigilan de cerca: azotes al que deje el hato o esconda reses, y ningún cautivo podrá ser horro sin servir antes dieciséis años, porque —dice el Cabildo— se ahorraban con ganado robado a sus amos. Fíjate en que las penas cambian según la condición: multa para el horro, azotes para el cautivo.' },
    { t: 'Guanches contra alzados', y: '1502-1503', ids: ['A1-287', 'A1-288', 'A1-291', 'A1-341', 'A1-345'],
      x: 'Cuatro guanches de Tacoronte piden que les entreguen a don Pedro de Adeje, guanche preso que conoce la tierra de Adeje, para sacar de allí a los alzados; el Cabildo acepta con fianza. Uno de ellos, Fernando de Tacoronte, aparece poco después como veedor de los ganados y a cargo de una cuadrilla. No hay un único «grupo guanche»: unos persiguen a otros, y algunos ocupan cargos.' },
    { t: 'Destierros y regresos', y: '1504-1513', ids: ['A1-392', 'A1-496', 'A2-281-4', 'A2-281-5', 'A2-281-7'],
      x: 'Se destierra a los guanches acusados de robar ganado y se prohíbe que vuelvan, so pena de muerte. Pero vuelven: en 1513 los regidores se quejan de que muchos desterrados han regresado, van de hato en hato y, como conocen la tierra, nadie los atrapa. Se manda que todos los guanches mayores de quince años se presenten en la villa el día de Año Nuevo.' },
    { t: 'Vivir en poblado', y: '1508-1513', ids: ['A2-2-4', 'A2-186-1', 'A2-186-2', 'A2-270-1'],
      x: 'El Cabildo quiere a los guanches y gomeros en los pueblos, para que oigan misa y sean «doctrinados en la fe»; ellos apelan y dicen dónde la oyen. Mientras, otras actas los muestran ya dentro de la sociedad colonial: una epidemia confina a las familias guanches de Anaga en su valle, y un vecino deja en su testamento tierra en Tejina a Francisco Guanche.' },
    { t: 'Antón Azate, guarda y portavoz', y: '1506-1514', ids: ['A1-675', 'A1-758', 'A3-15-17', 'A3-15-16', 'A3-15-18'],
      x: 'Antón Azate, guanche, guarda las dehesas de la isla por la mitad de las penas que imponga. En 1514 los guanches le dan poder ante escribano y él apela «en nombre de los naturales guanches» contra una ordenanza que los desarma: alega que quedan muy pocos y que casi todos son de los bandos de paces. Un guanche usando la justicia castellana para defender a los suyos.' },
    { t: 'El debate de las armas', y: '1514', ids: ['A3-15-4', 'A3-15-5', 'A3-15-28', 'A3-15-32', 'A3-15-36', 'A3-15-20'],
      x: 'El teniente habla de doscientos guanches «de pelea» en el campo y se les prohíbe llevar armas. Los regidores no se ponen de acuerdo: unos piden respetar a los que ayudaron en la conquista o están casados y tienen hacienda; otro recuerda que entre ellos hay personas honradas de la villa. La resolución final lo dice todo: la ordenanza solo vale para los que van por las montañas «entamarcados», vestidos como antes de ser cristianos; los que viven «a manera de castellanos» quedan fuera.' },
    { t: 'Las últimas cuadrillas', y: '1515-1518', ids: ['A3-58-24', 'A3-84-13', 'A3-2ll-14', 'A4-7-4'],
      x: 'Todavía se forman cuadrillas de guanches «de su misma nación» para perseguir a los alzados, y el Cabildo escribe a la reina que hay seiscientos guanches o más viviendo en campos y montes. Pero en el debate de 1518 un regidor ya pide distinguir a los buenos de los malos y que los buenos gocen de las libertades de los vecinos, «pues son cristianos y vasallos».' },
    { t: '«Guanches», vecinos y ganaderos', y: '1522-1547', ids: ['A4-343-8', 'A5-148-2', 'A7-88-10'],
      x: 'Después de 1518 dejan de aparecer ordenanzas contra los guanches. En 1522 un regidor aún los cuenta como grupo aparte, junto a canarios, gomeros y esclavos, que serían «la cuarta parte de la isla». Luego la palabra vuelve de vez en cuando, pero como una seña de origen junto al nombre de un vecino: en 1526 se permite a Juan Alonso y Francisco de Berlanga, «guanches», tener perros para matar perros salvajes en Abona, como a otros criadores; en 1547 Bastián Sánchez, «guanche», tiene un hato en Acentejo con cabras con tiña, como tantos otros. Siguen siendo nombrados como guanches, pero ya son ganaderos de la isla como los demás: es la integración que dejan ver los acuerdos.' },
    { t: 'Los últimos alzados', y: '1539-1547', ids: ['A6-60-5', 'A6-92-5', 'A7-140-1'],
      x: 'Aún hay «alzados» en las montañas y partes fragosas: en 1539 un regidor va hasta Buenavista a hacer probanza sobre ellos, pero el acta no dice quiénes son. En 1547 los que andan alzados en la Punta del Hidalgo y Taborno son hombres naturales de La Gomera. El monte sigue siendo refugio, pero los acuerdos ya no lo presentan como un problema de los guanches.' },
  ];
  let recPaso = -1;
  function renderRec() {
    const box = $('acuerdosRec'); if (!box) return;
    if (recPaso < 0) { box.innerHTML = '<small>Un recorrido guiado, paso a paso, por lo que dicen los acuerdos de los guanches: de los esclavos alzados y los bandos de paces a los vecinos que el escribano todavía llama «guanches». Cada paso muestra en el mapa solo sus acuerdos.</small><br><button type="button" class="action" id="acuerdosRecStart">Empezar el recorrido</button>'; return; }
    const p = REC[recPaso], acs = p.ids.map((id) => DB && DB.byId.get(id)).filter(Boolean);
    let h = '<div class="anAcRecNav"><button type="button" class="anAcChip" data-ac-rec="' + (recPaso - 1) + '"' + (recPaso ? '' : ' disabled') + '>◀</button> <b>Paso ' + (recPaso + 1) + ' de ' + REC.length + '</b> <button type="button" class="anAcChip" data-ac-rec="' + (recPaso + 1) + '"' + (recPaso < REC.length - 1 ? '' : ' disabled') + '>▶</button> <button type="button" class="anAcChip" data-ac-rec="fin">Salir</button></div>';
    h += '<div class="anAcRecT">' + esc(p.t) + ' <small>(' + esc(p.y) + ')</small></div><div class="anAcRecX">' + esc(p.x) + '</div>';
    h += '<div class="anAcRecL"><small><b>Los acuerdos de este paso</b> (toca uno para leer la ficha):</small>' + acs.map((a) => '<button type="button" class="anAcItem" data-ac-go="' + esc(a.id) + '"><span style="background:' + (TEMA_COLOR[a.temas[0]] || COLOR) + '"></span><b>' + etiqueta(a) + '</b> · ' + esc(a.fechaTxt || fechaTxt(a.fecha)) + ' · ' + esc(a.resumen.length > 110 ? a.resumen.slice(0, 107) + '…' : a.resumen) + '</button>').join('') + '</div>';
    h += '<div class="anAcRecDots">' + REC.map((r, i) => '<button type="button" title="' + esc(r.t) + '" class="anAcRecDot' + (i === recPaso ? ' on' : '') + '" data-ac-rec="' + i + '"></button>').join('') + '</div>';
    box.innerHTML = h;
  }
  function recGo(i) {
    if (i === 'fin') { recPaso = -1; state.ids = null; renderRec(); if (DB) build(); return; }
    i = +i; if (!(i >= 0 && i < REC.length)) return;
    load().then(() => {
      initControls();
      Object.assign(state, BLANK()); state.ids = new Set(REC[i].ids); syncControls(); recPaso = i; hideZona();
      const ck = $('acuerdosCheck'); if (ck && !ck.checked) ck.checked = true;
      selLugar = null; selAcuerdo = null; map.closePopup(); build(); renderRec();
      try { if (layer.getBounds().isValid()) map.fitBounds(layer.getBounds(), { padding: [50, 50], maxZoom: 12 }); } catch (e) { }
    });
  }

  /* ---------- ficha municipal ---------- */
  function openMunicipio(nombre) {
    load().then(() => {
      initControls();
      const target = [...new Set(Object.values(DB.lugares).flatMap((g) => g.municipios || []))].find((m) => normTxt(m) === normTxt(nombre));
      state.municipio = target || ''; syncControls();
      const ck = $('acuerdosCheck'); if (ck) ck.checked = true;
      build();
      try { if (layer.getBounds().isValid()) map.fitBounds(layer.getBounds(), { padding: [40, 40], maxZoom: 13 }); } catch (e) { }
      try { const lp = $('layersPanel'); if (lp && lp.classList.contains('hidden') && typeof togglePanel === 'function') togglePanel('layersPanel'); } catch (e) { }
      const blk = $('acuerdosBlock'); if (blk) { blk.open = true; let p = blk.parentElement; while (p) { if (p.tagName === 'DETAILS') p.open = true; p = p.parentElement; } setTimeout(() => blk.scrollIntoView({ block: 'start', behavior: 'smooth' }), 120); }
    });
  }
  function injectMuni(box, popup) {
    if (!box || box.querySelector('.anAcLugar,.anAcMuni') || box.dataset.acBusy) return;
    const txt = (box.innerHTML || '').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
    const m = txt.match(/Municipio:\s*([^\n<]+)/i); if (!m) return;
    const muni = m[1].trim(); box.dataset.acBusy = '1';
    load().then(() => {
      delete box.dataset.acBusy;
      const ks = Object.keys(DB.lugares).filter((k) => (DB.lugares[k].municipios || []).some((x) => normTxt(x) === normTxt(muni)) && DB.lugares[k].tipo !== 'comarca');
      const ids = new Set(ks.flatMap((k) => DB.lugares[k].acuerdos));
      if (!ids.size || box.querySelector('.anAcMuni')) return;
      const div = document.createElement('div'); div.className = 'anAcMuni';
      div.innerHTML = '<b>🏛️ Acuerdos del Cabildo (1497-1549)</b> · ' + ids.size + ' acuerdo' + (ids.size > 1 ? 's' : '') + ' citan ' + ks.length + ' lugar' + (ks.length > 1 ? 'es' : '') + ' de este municipio<br><button type="button" class="action" data-ac-muni="' + esc(muni) + '">Ver en el mapa</button>';
      box.appendChild(div);
      try { if (popup && popup._updateLayout) { popup._updateLayout(); popup._updatePosition(); } } catch (e) { }
    }).catch(() => { delete box.dataset.acBusy; });
  }
  let curPopup = null;
  map.on('popupopen', (ev) => { curPopup = ev.popup; const el = ev.popup.getElement && ev.popup.getElement(); setTimeout(() => injectMuni(el && el.querySelector('.leaflet-popup-content'), ev.popup), 60); });
  try {
    const pane = map.getPane('popupPane'); let t = 0;
    new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => pane.querySelectorAll('.leaflet-popup-content').forEach((b) => injectMuni(b, curPopup)), 200); }).observe(pane, { childList: true, subtree: true, characterData: true });
  } catch (e) { }

  /* ---------- fuentes en mapas exportados ---------- */
  if (typeof activeSourcesText === 'function') {
    const prev = activeSourcesText;
    activeSourcesText = function () { const r = prev.apply(this, arguments); return layer && map.hasLayer(layer) ? [r, SOURCE_TXT].filter(Boolean).join(' · ') : r; };
    try { window.activeSourcesText = activeSourcesText; } catch (e) { }
  }

  const css = document.createElement('style');
  css.textContent = `
  .anAcHead{font-size:14px;margin-bottom:2px}
  .anAcTag{font-size:11px;padding:1px 6px;border-radius:8px;display:inline-block}
  .anAcCtx{background:#eef0ff;color:#33408a;border:1px dashed #5864b5;font-weight:700}
  .anAcVilla{background:#f0ede8;color:#4a3b2a;border:1px solid #9c8c74}
  .anAcSq{border:2px solid #222;box-sizing:border-box;border-radius:2px;opacity:.9;box-shadow:0 0 0 1.5px #fff}
  .anAcSq.sel{border:3px solid #000} .anAcSq.hip{border:2px dashed #d48a00}
  .anAcAmb{margin-bottom:5px}
  .anAcHyp{background:#fff1d6;color:#8a5600;border:1px dashed #d48a00;font-weight:700}
  .anAcEv{font-size:12px;background:#fffaf0;border-left:3px solid #d48a00;padding:3px 6px;margin:4px 0}
  .anAcEv ul{margin:2px 0 0 16px;padding:0}
  .anAcCount{font-weight:700;margin:6px 0 3px}
  .anAcScroll{max-height:330px;overflow:auto;padding-right:4px}
  .anAcFicha{font-size:13px;line-height:1.35}
  .anAcFicha.sel{outline:2px solid #6a3d9a;outline-offset:3px;border-radius:4px}
  .anAcTemas{margin:2px 0}
  .anAcTema{font-size:11px;border:1.5px solid;border-radius:8px;padding:0 6px;margin-right:3px;display:inline-block;background:#fff}
  .anAcPapel{font-size:12px;background:#f1ecf7;border-radius:4px;padding:2px 6px;margin:3px 0}
  .anAcCam{font-size:12px;background:#fbf1e9;border-left:3px solid #a65e2e;padding:3px 6px;margin:4px 0}
  .anAcFrag{margin:5px 0;padding:5px 8px;border-left:3px solid #6a3d9a;background:#f6f2fa;font-style:italic}
  .anAcFrag.ed{font-style:normal;border-left-color:#999;background:#f4f4f4}
  .anAcYr{font-weight:700;font-size:12px;margin:6px 0 1px;color:#6a3d9a}
  .anAcChip.on{background:#17324d;color:#fff;border-color:#17324d}
  #acuerdosSinLugar{max-height:340px;overflow:auto}
  .anAcChip{font-size:11px;padding:1px 6px;border-radius:8px;border:1px solid #9ab;background:#fff;cursor:pointer;margin:1px}
  .anAcChip.off{cursor:default;color:#777;border-style:dashed}
  .anAcSrc{display:block;color:#555;border-top:1px solid #ddd;margin-top:4px;padding-top:3px}
  .anAcHr{border:0;border-top:1px dotted #bbb;margin:6px 0}
  .anAcLink{margin-top:6px;padding-top:5px;border-top:1px solid #ddd}
  .anAcMuni{margin-top:7px;padding-top:6px;border-top:1px solid #ddd}
  #acuerdosList{max-height:210px;overflow:auto;display:flex;flex-direction:column;gap:2px;margin-top:4px}
  #acuerdosSinLugar{margin-top:4px} #acuerdosSinLugar .anAcItem{display:block;width:100%;margin-top:2px}
  .anAcItem{text-align:left;font-size:12px;border:1px solid #d5dde2;background:#fff;border-radius:6px;padding:3px 6px;cursor:pointer}
  .anAcItem.on{border-color:#17324d;background:#eef4f8}
  .anAcItem span{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px;vertical-align:middle}
  #acuerdosChart{margin:6px 0;padding:6px;border:1px solid #d5dde2;border-radius:8px;background:#fbfcfd;font-size:12px}
  .anAcBar{display:grid;grid-template-columns:150px 1fr 30px;gap:5px;align-items:center;width:100%;border:0;background:none;padding:1px 2px;font-size:12px;text-align:left;cursor:pointer;border-radius:4px}
  .anAcBar:hover{background:#eef4f8}
  .anAcBarTrack{height:11px;background:#f0f2f4;border-radius:3px;overflow:hidden;display:block} .anAcBarTrack span{display:block;height:100%}
  .anAcBarVal{text-align:right;font-variant-numeric:tabular-nums}
  .anAcYears{display:flex;align-items:flex-end;gap:3px;height:64px;margin:4px 0 6px}
  .anAcYears div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}
  .anAcYears span{display:block;width:100%;background:#6a3d9a;border-radius:2px 2px 0 0;min-height:1px}
  .anAcNote{display:block;color:#555;margin-top:4px;line-height:1.3}
  .acuerdosFilters{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:6px 0}
  .acuerdosFilters select,.acuerdosFilters input{width:100%;font-size:12px;box-sizing:border-box}
  #acuerdosDetalle{margin-top:6px;padding:6px;border:1px solid #6a3d9a;border-radius:8px;background:#fff}
  .acuerdosLegend span{display:inline-block;width:12px;height:10px;margin:0 3px 0 8px;vertical-align:middle;border:1px solid #0003}
  .anAcRecNav{display:flex;gap:4px;align-items:center;margin:4px 0}
  .anAcRecT{font-weight:700;font-size:14px;color:#b4472a;margin:3px 0}
  .anAcRecX{font-size:13px;line-height:1.4;background:#fbf3ef;border-left:3px solid #b4472a;padding:5px 8px;border-radius:4px}
  .anAcRecL{display:flex;flex-direction:column;gap:2px;margin-top:5px}
  .anAcRecDots{display:flex;gap:4px;justify-content:center;margin-top:6px}
  .anAcRecDot{width:11px;height:11px;border-radius:50%;border:1px solid #b4472a;background:#fff;padding:0;cursor:pointer}
  .anAcRecDot.on{background:#b4472a}
  #acuerdosRec{margin:4px 0;padding:6px;border:1px solid #e3c7bc;border-radius:8px;background:#fff}
  .anAcChip:disabled{opacity:.4;cursor:default}
  `;
  document.head.appendChild(css);
  bindControls();
  window.__anambroAcuerdos = { REC, recGo, load, goTo, openLugar, openMunicipio, state, layer: () => layer, data: () => DB, injectMuni };
})();
