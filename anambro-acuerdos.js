/* ANAMBRO · Lugares en los Acuerdos del Cabildo de Tenerife
   Fuentes: E. Serra Ràfols (ed.), Acuerdos del Cabildo de Tenerife I (1497-1507), FRC IV, IECan, 1949 (2.ª ed. 1996);
   E. Serra Ràfols y L. de la Rosa, Acuerdos... II (1508-1513), FRC V, 1952 (2.ª ed. 1996) III (1514-1518), FRC XIII, 1965, IV (1518-1525), FRC XVI, 1970; L. de la Rosa y M. Marrero, V (1525-1533), FRC XXVI, 1986; M. Marrero, M. Padrón y B. Rivero, VI (1538-1544), FRC XXXVI, 1998; VII (1545-1549), FRC XXXVIII, 2000.
   Topónimos actuales: Nomenclátor Geográfico Básico de España (IGN/CNIG). */
(function () {
  'use strict';
  if (window.__anambroAcuerdos || typeof L === 'undefined' || typeof map === 'undefined') return;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const URL_DATA = 'acuerdos-tenerife.json?v=' + (window.ANV || '20261217a');
  const HT = () => window.AnHist.temas;
  const W = (f, ...a) => { try { if (window.AnWin) window.AnWin[f](...a); } catch (e) { } };
  const SOURCE_TXT = 'Acuerdos del Cabildo de Tenerife I-VII (1497-1549), ed. E. Serra Ràfols, L. de la Rosa, M. Marrero, M. Padrón y B. Rivero, Fontes Rerum Canariarum, Instituto de Estudios Canarios · topónimos: NGBE (IGN/CNIG)';
  const COLOR = '#6a3d9a', HIP = '#d48a00';
  const GENTES_TXT = { guanches: 'guanches', gomeros: 'gomeros', canarios: 'canarios', esclavos: 'esclavos', horros: 'horros (libertos)', portugueses: 'portugueses', mujeres: 'mujeres', genoveses: 'genoveses', extranjeros: 'extranjeros', franceses: 'franceses', negros: 'negros y prietos', moriscos: 'moriscos' };
  const TOMO_TXT = { 1: 'Tomo I (1497-1507)', 2: 'Tomo II (1508-1513)', 3: 'Tomo III (1514-1518)', 4: 'Tomo IV (1518-1525)', 5: 'Tomo V (1525-1533)', 6: 'Tomo VI (1538-1544)', 7: 'Tomo VII (1545-1549)' };
  const ROMANO = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI', 7: 'VII' };
  const Y0 = 1497, Y1 = 1549;
  const BLANK = () => ({ bloque: '', sub: '', gente: '', municipio: '', q: '', desde: Y0, hasta: Y1, hipotesis: true, comarcas: true, ambito: '', tomo: '', ids: null });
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
    if (s.bloque && !(a.bloques || []).includes(s.bloque)) return false;
    if (s.sub && !(a.subtemas || []).includes(s.sub)) return false;
    if (s.ambito && a.ambito !== s.ambito) return false;
    if (s.tomo && String(a.tomo) !== String(s.tomo)) return false;
    if (s.gente && !(a.gentes || []).includes(s.gente)) return false;
    if (y && (y < s.desde || y > s.hasta)) return false;
    if (s.municipio && !a.lugares.some((l) => (DB.lugares[l.k].municipios || []).includes(s.municipio))) return false;
    if (s.q) { const q = normTxt(s.q); if (!normTxt([a.resumen, a.frag, (a.personas || []).map((p) => p.n + ' ' + p.r).join(' '), a.lugares.map((l) => DB.lugares[l.k].nombre + ' ' + (l.papel || '')).join(' ')].join(' ')).includes(q)) return false; }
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
    h += '<div class="anAcTemas">' + HT().chipsHTML(a.subtemas, a.bloques) + '</div>';
    if (here && here.papel) h += '<div class="anAcPapel">📍 Aquí: ' + esc(here.papel) + (here.lit ? ' <small>(«' + esc(here.lit) + '»)</small>' : '') + (here.implicito ? ' <span class="anAcTag anAcCtx">deducido del contexto</span><br><small>El acuerdo no nombra el lugar: ' + esc(here.implicito) + '.</small>' : '') + '</div>';
    if (a.ambito === 'villa') h += '<span class="anAcTag anAcVilla">asunto de la villa</span> ';
    h += '<div>' + esc(a.resumen) + '</div>';
    if (a.frag) h += a.fragLit === false ? '<div class="anAcFrag ed">«' + esc(a.frag) + '» <small>(del extracto de la edición: puede ser redacción de los editores)</small></div>' : '<div class="anAcFrag">«' + esc(a.frag) + '»' + (a.tomo > 1 ? ' <small>(texto del acta)</small>' : '') + '</div>';
    if (a.personas && a.personas.length) h += '<div class="anAcPers"><small><b>Personas:</b> ' + a.personas.map((p) => '<b>' + esc(p.n) + '</b>' + (p.r ? ' (' + esc(p.r) + ')' : '')).join(' · ') + '</small></div>';
    if (a.nota) h += '<small>' + esc(a.nota) + '</small><br>';
    if (a.caminos) h += '<div class="anAcCam">🛤️ <b>' + (a.caminos.trata ? 'Trata de caminos' : 'Cita un camino (como referencia o lindero)') + '</b>' + (a.caminos.n.length ? ': ' + a.caminos.n.map((c) => c === 'las Carretas' ? 'camino de las Carretas' : 'camino de ' + esc(c)).join(' · ') : '') + (a.caminos.cita ? '<br><small>En el texto: «…' + esc(a.caminos.cita) + '…»</small>' : '') + '</div>';
    const otros = a.lugares.filter((l) => l.k !== lugarK);
    if (otros.length) h += '<small><b>Otros lugares citados:</b> ' + otros.map((l) => { const g = DB.lugares[l.k]; return g.geojson ? '<button type="button" class="anAcChip" data-ac-lugar="' + esc(l.k) + '">' + esc(g.nombre) + (l.implicito ? ' (por el contexto)' : '') + '</button>' : '<span class="anAcChip off" title="sin localizar">' + esc(g.nombre) + '</span>'; }).join(' ') + '</small><br>';
    if (a.zona) h += '<button type="button" class="action anAcZonaBtn" data-ac-zona="' + esc(a.id) + '">🗺️ Ver la zona del acuerdo</button> <small>(límite aproximado)</small><br>';
    if (a.rel && a.rel.length) h += '<small>Relacionados: ' + a.rel.filter((r) => DB.byId.has(r)).map((r) => '<button type="button" class="anAcChip" data-ac-go="' + esc(r) + '">' + etiqueta(DB.byId.get(r)) + '</button>').join(' ') + '</small><br>';
    h += '<small class="anAcSrc">Fuente: ' + esc(a.fuente.cita) + ', ' + (a.tomo === 1 ? 'n.º ' : 'cabildo n.º ') + esc(a.fuente.num) + ', p. ' + a.fuente.pagina + '. ' + (a.tomo >= 6 ? 'Resumen hecho sobre la transcripción literal del acta. ' : a.tomo > 1 ? 'Resumen hecho sobre el extracto de los editores. ' : '') + pdfLink(a) + '</small>';
    return h + (window.AnPersonas ? window.AnPersonas.deDoc('ACU', a.id) : '') + '</div>';
  }
  function colA(a) { return HT().color(HT().principal(a.bloques)) || COLOR; }
  function etiqueta(a) { return a.tomo === 1 ? 'Acuerdo ' + esc(a.n) : 'T. ' + ROMANO[a.tomo] + ' · cabildo ' + esc(a.n); }
  function lugarHTML(k) {
    const g = DB.lugares[k];
    const acs = g.acuerdos.map((id) => DB.byId.get(id)).filter((a) => a && passes(a)).sort((x, y) => (y.id === selAcuerdo) - (x.id === selAcuerdo) || (x.fecha || '').localeCompare(y.fecha || ''));
    let h = '<div class="anAcLugar"><div class="anAcHead"><b>🏛️ ' + esc(g.nombre) + '</b>' + (g.hip ? ' <span class="anAcTag anAcHyp">ubicación con hipótesis</span>' : (g.base === 'limites' ? ' <span class="anAcTag">área aproximada, de límites imprecisos</span>' : '')) + '</div>';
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
    if (state.sub || state.bloque) return HT().color(state.sub || state.bloque);
    const c = {}; DB.lugares[k].acuerdos.forEach((id) => { const a = DB.byId.get(id); if (passes(a)) { const b = HT().principal(a.bloques); if (b) c[b] = (c[b] || 0) + 1; } });
    const top = Object.entries(c).sort((x, y) => y[1] - x[1] || HT().orden(x[0]) - HT().orden(y[0]))[0];
    return top ? HT().color(top[0]) : COLOR;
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
      const dash = (g.hip || g.base === 'limites') ? '6 5' : null, stroke = g.hip ? HIP : c;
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
    zonaLayer = L.geoJSON(a.zona.geojson, { style: { color: '#111', weight: 2.5, dashArray: '8 6', fillColor: colA(a), fillOpacity: 0.12 }, interactive: false }).addTo(map);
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
      const ck = $('acuerdosCheck'); if (ck && !ck.checked) { ck.checked = true; ck.dispatchEvent(new Event('change')); return new Promise((r) => setTimeout(r, 80)).then(() => goTo(id)); }
      if (!passes(a)) { Object.assign(state, BLANK()); if (recPaso >= 0) { recPaso = -1; recSel = -1; renderRec(); } syncControls(); }
      selAcuerdo = id;
      const k = a.lugares.map((l) => l.k).find((x) => DB.lugares[x].geojson && (state.comarcas || DB.lugares[x].tipo !== 'comarca')) || a.lugares.map((l) => l.k).find((x) => DB.lugares[x].geojson);
      if (k && DB.lugares[k].tipo === 'comarca') state.comarcas = true;
      if (a.zona) showZona(id); else hideZona();
      const d = $('acuerdosDetalle'); if (d) d.hidden = true;
      if (k) openLugar(k, !!a.zona); else build();
      showDetalle(a);   // la ficha se abre siempre, también al llegar desde otra capa
    });
  }
  function showDetalle(a) { const d = $('acuerdosDetalle'); if (d) { d.innerHTML = acuerdoHTML(a, null); d.hidden = false; W('open', 'acuerdosFicha', { restore: true }); } }

  /* ---------- panel ---------- */
  function renderList() {
    const box = $('acuerdosList'); if (!box) return;
    const L2 = filtered().filter((a) => a.lugares.length).sort((x, y) => (x.fecha || '').localeCompare(y.fecha || ''));
    box.innerHTML = (L2.length > 400 ? '<small>' + L2.length + ' acuerdos con lugar: se muestran los 400 primeros; filtra por tema, tomo o años para ver otros.</small>' : '') + L2.slice(0, 400).map((a) => '<button type="button" class="anAcItem' + (a.id === selAcuerdo ? ' on' : '') + '" data-ac-go="' + esc(a.id) + '"><span style="background:' + colA(a) + '"></span><b>' + etiqueta(a) + '</b> · ' + esc(a.fecha || '') + ' · ' + esc(a.resumen.slice(0, 90)) + (a.resumen.length > 90 ? '…' : '') + (a.lugares.length ? '' : ' <i>(crónica)</i>') + (a.ambito === 'villa' ? ' <i>(villa)</i>' : '') + (a.lugares.some((l) => l.implicito) ? ' <i>(lugar por el contexto)</i>' : '') + '</button>').join('') || '<small>Ningún acuerdo con estos filtros.</small>';
  }
  function renderSinLugar() {
    const box = $('acuerdosSinLugar'); if (!box) return;
    const S = filtered().filter((a) => !a.lugares.some((l) => DB.lugares[l.k].geojson)).sort((x, y) => (x.fecha || '').localeCompare(y.fecha || ''));
    let h = '<summary><b>📜 Crónica: acuerdos sin lugar en el mapa (' + S.length + ')</b><br><small>Disposiciones para toda la isla, cargos, pleitos, fiestas, epidemias… ordenadas por fecha</small></summary>', yr = 0;
    S.forEach((a) => { const y = year(a); if (y !== yr) { yr = y; h += '<div class="anAcYr">' + (y || 's. f.') + '</div>'; } h += '<button type="button" class="anAcItem" data-ac-go="' + esc(a.id) + '"><span style="background:' + colA(a) + '"></span><b>' + esc((a.fechaTxt || fechaTxt(a.fecha)).replace(/ de \d{4}$/, '')) + '</b> · ' + esc(a.resumen.length > 150 ? a.resumen.slice(0, 147) + '…' : a.resumen) + '</button>'; });
    box.innerHTML = h;
  }
  function renderChart() {
    const box = $('acuerdosChart'); if (!box) return;
    const F = filtered(), T = {}, Y = {}, P = {};
    F.forEach((a) => { (a.bloques || []).forEach((t) => (T[t] = (T[t] || 0) + 1)); (a.subtemas || []).forEach((t) => (T[t] = (T[t] || 0) + 1)); const y = year(a); if (y) Y[y] = (Y[y] || 0) + 1; a.lugares.forEach((l) => (P[l.k] = (P[l.k] || 0) + 1)); });
    const bars = (obj, lbl, col, click) => { const e = Object.entries(obj).sort((a, b) => b[1] - a[1]); const mx = Math.max(1, ...e.map((x) => x[1])); return e.map(([k, v]) => '<button type="button" class="anAcBar" ' + click(k) + '><span class="anAcBarLbl">' + esc(lbl(k)) + '</span><span class="anAcBarTrack"><span style="width:' + (v / mx) * 100 + '%;background:' + col(k) + '"></span></span><span class="anAcBarVal">' + v + '</span></button>').join(''); };
    const yrs = []; for (let y = Y0; y <= Y1; y++) yrs.push(y);
    const mxY = Math.max(1, ...yrs.map((y) => Y[y] || 0));
    const nv = F.filter((a) => a.ambito === 'villa').length, ni = F.filter((a) => a.ambito === 'isla').length;
    const nt = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 }; F.forEach((a) => nt[a.tomo]++);
    let h = '<div class="anAcAmb"><button type="button" class="anAcChip" data-ac-amb="territorio">🗺️ Territorio: ' + (F.length - nv - ni) + '</button> <button type="button" class="anAcChip" data-ac-amb="villa">🏘️ Villa: ' + nv + '</button> <button type="button" class="anAcChip" data-ac-amb="isla">📜 Crónica: ' + ni + '</button></div><div class="anAcAmb">' + [1, 2, 3, 4, 5, 6, 7].map((t) => '<button type="button" class="anAcChip' + (String(state.tomo) === String(t) ? ' on' : '') + '" data-ac-tomo="' + t + '">' + TOMO_TXT[t] + ': ' + nt[t] + '</button>').join(' ') + '</div><b>Temas</b> <small>(un acuerdo puede tener varios; toca un tema para filtrar y ver sus subtemas)</small>' + HT().chartHTML(T, state, 'data-ac-bloque', 'data-ac-sub');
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
    if (DB) HT().fillSelects($('acuerdosFBloque'), $('acuerdosFSub'), countsAll(), state); set('acuerdosFGente', state.gente); set('acuerdosFMuni', state.municipio); set('acuerdosFQ', state.q);
    set('acuerdosFDesde', state.desde); set('acuerdosFHasta', state.hasta); set('acuerdosFHip', state.hipotesis); set('acuerdosFAmbito', state.ambito); set('acuerdosFTomo', state.tomo); set('acuerdosFComarcas', state.comarcas);
  }
  let CALL = null;
  function countsAll() { if (CALL) return CALL; CALL = {}; DB.acuerdos.forEach((a) => { (a.bloques || []).concat(a.subtemas || []).forEach((t) => (CALL[t] = (CALL[t] || 0) + 1)); }); return CALL; }
  let inited = false;
  function initControls() {
    if (inited || !DB) return; inited = true;
    const lg = document.querySelector('.acuerdosLegend'); if (lg) lg.innerHTML = '<small><b>Color: tema principal del lugar</b><br>' + HT().leyendaHTML() + '</small>';
    fillSelect('acuerdosFGente', [...new Set(DB.acuerdos.flatMap((a) => a.gentes || []))].sort(), 'Gentes citadas: cualquiera', (x) => 'Menciona ' + (GENTES_TXT[x] || x));
    fillSelect('acuerdosFMuni', [...new Set(Object.values(DB.lugares).flatMap((g) => g.municipios || []))].sort((a, b) => a.localeCompare(b, 'es')), 'Municipio actual: todos');
    syncControls();
  }
  function bindControls() {
    const on = (id, ev, fn) => { const e = $(id); if (e) e.addEventListener(ev, fn); };
    const re = () => { if (DB) build(); };
    on('acuerdosFBloque', 'change', (e) => { state.bloque = e.target.value; state.sub = ''; syncControls(); re(); });
    on('acuerdosFSub', 'change', (e) => { state.sub = e.target.value; re(); });
    on('acuerdosFGente', 'change', (e) => { state.gente = e.target.value; re(); });
    on('acuerdosFMuni', 'change', (e) => { state.municipio = e.target.value; re(); });
    let tq = 0; on('acuerdosFQ', 'input', (e) => { clearTimeout(tq); tq = setTimeout(() => { state.q = e.target.value.trim(); re(); }, 250); });
    on('acuerdosFDesde', 'change', (e) => { state.desde = +e.target.value || Y0; re(); });
    on('acuerdosFHasta', 'change', (e) => { state.hasta = +e.target.value || Y1; re(); });
    on('acuerdosFHip', 'change', (e) => { state.hipotesis = e.target.checked; re(); });
    on('acuerdosFAmbito', 'change', (e) => { state.ambito = e.target.value; re(); });
    on('acuerdosFTomo', 'change', (e) => { state.tomo = e.target.value; re(); });
    on('acuerdosFComarcas', 'change', (e) => { state.comarcas = e.target.checked; re(); });
    on('acuerdosFReset', 'click', () => { Object.assign(state, BLANK()); recPaso = -1; recSel = -1; renderRec(); syncControls(); hideZona(); re(); });
    on('acuerdosCheck', 'change', (e) => {
      if (e.target.checked) {
        $('acuerdosStatus').textContent = 'Cargando acuerdos…';
        load().then(() => { initControls(); build(); $('acuerdosStatus').textContent = ''; if (!(window.AnWin && ['acuerdosBuscar', 'acuerdosRecorridos', 'acuerdosGrafico'].some((w) => window.AnWin.isOpen(w)))) W('open', 'acuerdosBuscar'); try { if (!map.getBounds().intersects(L.latLngBounds([28.3, -16.6], [28.6, -16.1]))) map.fitBounds([[28.38, -16.6], [28.58, -16.2]]); } catch (er) { } })
          .catch((er) => { $('acuerdosStatus').textContent = 'No se pudieron cargar los acuerdos (' + er.message + ').'; e.target.checked = false; });
      } else { if (layer) map.removeLayer(layer); hideZona(); W('closeGroup', 'acuerdos'); }
    });
    document.addEventListener('click', (e) => {
      const t = e.target.closest ? e.target : null; if (!t) return;
      const go = t.closest('[data-ac-go]'); if (go) { e.preventDefault(); goTo(go.dataset.acGo); return; }
      const lg = t.closest('[data-ac-lugar]'); if (lg) { e.preventDefault(); load().then(() => { const ck = $('acuerdosCheck'); if (ck) ck.checked = true; if (state.municipio && !(DB.lugares[lg.dataset.acLugar].municipios || []).includes(state.municipio)) { state.municipio = ''; syncControls(); } openLugar(lg.dataset.acLugar); }); return; }
      const z = t.closest('[data-ac-zona]'); if (z) { e.preventDefault(); showZona(z.dataset.acZona); return; }
      if (t.closest('#acuerdosZonaOff')) { e.preventDefault(); hideZona(); return; }
      const am2 = t.closest('[data-ac-amb]'); if (am2) { e.preventDefault(); state.ambito = state.ambito === am2.dataset.acAmb ? '' : am2.dataset.acAmb; syncControls(); build(); return; }
      const to = t.closest('[data-ac-tomo]'); if (to) { e.preventDefault(); state.tomo = String(state.tomo) === to.dataset.acTomo ? '' : to.dataset.acTomo; syncControls(); build(); return; }
      const tb = t.closest('[data-ac-bloque]'); if (tb) { e.preventDefault(); const v = tb.dataset.acBloque; if (state.bloque === v) { state.bloque = ''; } else { state.bloque = v; } state.sub = ''; syncControls(); build(); return; }
      const ts = t.closest('[data-ac-sub]'); if (ts) { e.preventDefault(); state.sub = state.sub === ts.dataset.acSub ? '' : ts.dataset.acSub; syncControls(); build(); return; }
      const rc = t.closest('[data-ac-rec]'); if (rc) { e.preventDefault(); recGo(rc.dataset.acRec); return; }
      const rs = t.closest('[data-ac-recsel]'); if (rs) { e.preventDefault(); recStart(rs.dataset.acRecsel); return; }
      const am = t.closest('[data-ac-muni]'); if (am) { e.preventDefault(); openMunicipio(am.dataset.acMuni); }
    });
  }


  /* ---------- recorridos guiados por las actas ---------- */
  const RECS = [
    { id: 'guanches', t: 'Los guanches en las actas', y: '1497-1549', icono: '🧭',
      intro: 'De los esclavos alzados y los bandos de paces a los vecinos que el escribano todavía llama «guanches»: cómo cambia lo que el Cabildo dice de ellos en medio siglo.',
      pasos: [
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
    { t: 'Los hijos de los reyes', y: '1502-1508', ids: ['A1-288', 'A1-291', 'A1-831', 'A2-40-5'],
      x: 'Los linajes de los antiguos reyes siguen ahí después de la conquista, ahora con «don» delante del nombre. En 1502, cuatro guanches de Tacoronte piden que les entreguen a don Pedro de Adeje, preso, porque conoce la tierra donde andan los alzados. En 1505 se castiga a «los herederos del Rey de Adeje» en Daute. En septiembre de 1508, «don Enrique, hijo del que fue Rey de Anaga», denuncia ante el escribano Hernán Guerra que se han vendido como cautivos guanches libres (protocolos, HG-30). En diciembre aparece en la cárcel «don Enrique, guanche», que según el autor de la capa sería él mismo. Poco antes había declarado contra el Adelantado en su juicio de residencia. Sus hermanos don Diego, don Fernando y don Juan aparecen en la capa de testamentos de guanches.' },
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
      ] },
    { id: 'africanos', t: 'Negros y prietos en las actas', y: '1515-1549', icono: '🌍',
      intro: 'En la Tenerife del siglo XVI vivieron muchos negros: la mayoría esclavizados, traídos de la costa occidental de África, muchos por la trata portuguesa; otros habían conseguido la libertad (los horros). Las actas los llaman «negros» o «prietos», y así los llamamos aquí. Los moriscos y berberiscos, del norte de África, son otro grupo y tienen su propio subtema. Es una de las historias menos conocidas de la isla.',
      pasos: [
        { t: 'Llegan en los barcos', y: '1518', ids: ['A4-36-1', 'A4-37-3'],
          x: 'En diciembre de 1518 llega a Santa Cruz un navío portugués con negros esclavizados. Lo que preocupa al Cabildo es la salud de la isla: el barco viene de tierra «sospechosa» y se decide desembarcarlas en el campo, apartadas, en cuarentena. Cuatro días después las actas cuentan algo más: tras mucho tiempo en el mar y mucha hambre, algunas habían muerto en la travesía, una de ellas de viruela. Es una de las pocas veces que los acuerdos dejan ver la trata de cerca.' },
        { t: 'Trabajo en el campo', y: '1516-1529', ids: ['A3-158-1', 'A5-205-2'],
          x: 'Las ordenanzas las nombran trabajando, y casi siempre bajo sospecha: en 1516 el Cabildo culpa de los fuegos que se encienden en los pagos de Tacoronte y el Peñol a quienes guisan allí, a menudo «negros y muchachos»; en 1529, entre quienes espigan en los rastrojos cita a «moros e moriscos y moriscas y negras y negros». Aparecen en la mano de obra más dura del campo.' },
        { t: 'Pedro, el verdugo del Concejo', y: '1530-1532', ids: ['A5-267-1', 'A5-453-1'],
          x: 'Nadie quería ser verdugo. En 1530, a falta de uno, se toma para el oficio a un esclavo negro de un vecino; en 1532 el propio Concejo tiene un esclavo, Pedro, comprado para ese oficio, que está preso por ladrón y al que se saca de la cárcel con la fianza de un regidor. La institución que gobernaba la isla era también propietaria de personas.' },
        { t: 'La huida', y: '1515-1523', ids: ['A3-84-15', 'A4-44-3', 'A4-50-3', 'A4-341-4', 'A4-418-7'],
          x: 'Escapar fue la respuesta más repetida. En 1515 el Cabildo dice que huyen a los montes muchos esclavos «guanches, negros y moriscos», algunos alzados desde hace cuatro o cinco años. En 1519 se nombra un alguacil de cuadrillas contra los esclavos «blancos y prietos» alzados, y después se les ofrece volver sin castigo. Un procurador se queja de una esclava que «se le escapa cada día». Otros huyen por mar, en barcas de pesca, hacia Berbería.' },
        { t: 'Vigilar y apartar', y: '1521-1539', ids: ['A4-200-2', 'A4-284-2', 'A4-310-8', 'A6-56-4'],
          x: 'Las ordenanzas intentan aislarlas: tras la campana de queda no pueden andar por la calle; nadie les dará de comer ni de beber, ni les comprará nada, ni las acogerá en su casa; ningún esclavo, «blanco o prieto», llevará armas sin su señor. En 1521 el visitador de la Iglesia pone entredicho por una esclava negra presa: el acta no cuenta su historia, pero su caso llegó a enfrentar a la Iglesia con el Cabildo.' },
        { t: 'Libres: los horros', y: '1515-1549', ids: ['A3-117-3', 'A5-205-4', 'A7-190-2', 'A7-287-4'],
          x: 'Junto a las personas esclavizadas vivían negros libres, los horros. En 1515 una «mujer prieta» defiende ante el Cabildo la parte de un solar que había comprado. En 1529 los «negros horros» deben explicar de quién compraron el grano que guardan en casa, y en 1549 se les prohíbe acoger a esclavos. En 1548 las actas fijan el precio del agua que venden por la ciudad «las negras»: el oficio de aguadora, en manos de mujeres negras. Una presencia cotidiana que la memoria de la isla casi ha olvidado.' },
      ] },
    { id: 'pez', t: 'La pez: del pinar al barco', y: "1498-1549", icono: '🌲',
      intro: 'Lo que dicen las actas sobre la pez: quién puede hacerla, los hornos, la saca, el daño a los pinares y la renta del Concejo. El mismo recorrido, en la capa de protocolos notariales, suma las escrituras, las datas y los testamentos.',
      pasos: [
        { t: "Quién puede hacer pez", y: "1498-1509", ids: ["A1-25", "A1-32", "A1-91", "A1-143", "A1-155", "A1-159", "A1-192", "A1-273", "A1-798", "A2-62-2"],
          x: "Desde 1498 los pinares son dehesa del Concejo y la pez paga un derecho por quintal. Solo pueden hacerla los vecinos, y el Cabildo les exige casa en la villa y viña plantada." },
        { t: "Hornos en el monte", y: "1500-1549", ids: ["A1-194", "A5-49-2", "A6-246-3", "A6-295-2", "A6-355-7", "A6-400-1", "A7-25-5", "A7-165-5", "A7-180-3", "A7-244-1"],
          x: "La pez se saca quemando la tea de los pinos en hornos levantados en el monte. Las datas reparten sitios para hornos y los protocolos los compran y venden; el Cabildo intenta limitarlos. En la capa de protocolos notariales, este recorrido añade las escrituras de compraventa, pagos y fletes de pez." },
        { t: "Hacia fuera", y: "1498-1546", ids: ["A1-25", "A1-249", "A1-273", "A2-62-2", "A2-182-4", "A2-223-7", "A3-84-10", "A3-102-16", "A5-62-1", "A5-148-3", "A5-490-2", "A6-64-5", "A6-241-3", "A7-50-1"],
          x: "La pez se fleta hacia Castilla, Lisboa, Setúbal y Madeira. El Cabildo exige licencia para sacarla y persigue a quien la embarca sin ella. En la capa de protocolos notariales, este recorrido añade las escrituras de compraventa, pagos y fletes de pez." },
        { t: "El monte paga la cuenta", y: "1498-1542", ids: ["A1-25", "A1-191", "A1-249", "A1-273", "A2-62-2", "A2-157-3", "A2-223-6", "A2-223-7", "A3-122-1", "A5-49-2", "A5-490-2", "A5-495-4", "A6-22-8", "A6-295-2", "A6-355-7"],
          x: "Al mismo tiempo que los protocolos rebosan de pez, el Cabildo la prohíbe en los montes (1511), la vuelve a permitir con pinos caídos (1512) y se queja una y otra vez de los pinares destruidos, de los pegueros forasteros y de sus perros asilvestrados. En 1542, con la guerra contra Francia, la pez vale tanto que las pegueras se multiplican." },
        { t: "La renta de la pez", y: "1511-1549", ids: ["A2-182-4", "A5-62-1", "A5-182-1", "A6-64-5", "A6-400-1", "A7-89-3", "A7-156-3", "A7-180-3", "A7-244-1"],
          x: "El derecho sobre la pez se arrienda y es una de las rentas del Concejo: con ella se paga al médico y al maestro del agua." },
      ] },
    { id: 'peste1523', t: 'La isla cerrada contra la peste', y: '1521-1523', icono: '🛡️',
      intro: 'Cuando llegan noticias de pestilencia, el Cabildo cierra la isla: guardas en cada puerto y caleta, cuarentenas y turnos entre todos los vecinos. En 1523 se apunta la lista completa de los 47 puestos de guarda, de lo alto de la Punta de Anaga a Benijo.',
      pasos: [
        { t: 'Un navío del cabo de Aguer', y: '1521', ids: ['A4-213-1'],
          x: 'Un barco llega de un lugar donde «mueren de pestilencia» y fondea en el puerto de los Caballos. Se le da comida y se le manda marchar; nadie puede bajar a tierra ni acercarse a ellos, bajo pena de muerte.' },
        { t: 'Guardas en todos los puertos', y: '1521', ids: ['A4-215-5'],
          x: 'Se ponen guardas con salario en los puertos principales: Santa Cruz, Garachico, La Orotava, Buenavista, Tajo, Adeje, Güímar, San Andrés, Taganana y el Sauzal.' },
        { t: 'Cuarentena en el puerto de los Caballos', y: '1523', ids: ['A4-373-3', 'A4-375-3', 'A4-377-3', 'A4-380-2'],
          x: 'En 1523 vuelve el miedo. Se reparte la guarda de la costa, y los que llegan de Gran Canaria, entre ellos un médico, pasan la cuarentena en el puerto de los Caballos pagándose sus propios guardas. Un anciano pide que lo cambien de sitio porque el sereno de la noche le hace daño.' },
        { t: 'Los 47 puestos', y: '1523', ids: ['A4-382-1'],
          x: 'El 30 de marzo el Cabildo apunta todos los puestos, dos hombres en cada uno, recorriendo la costa en orden. Muchos llevan el nombre de un vecino (la caleta de Juan Bernal, la de Gonzalo Yanes, la de Martín Rodríguez) y hoy no se conservan: el mapa los sitúa por su lugar en la lista y lo indica en cada punto.' },
        { t: 'Cada pueblo, su tramo', y: '1523', ids: ['A4-382-9'],
          x: 'Mientras se empadronan los vecinos, cada pueblo guarda un tramo de costa. Icod, Daute y Adeje vigilan de Alcalá a San Marcos. La Orotava, el Realejo e Icod el Alto, de Santo Domingo al Peñol de Acentejo, y además el río de Adeje y Los Cristianos. Sauzal y Tacoronte llegan hasta el Puerto de la Madera, Taganana guarda sus caletas y Santa Cruz va del Bufadero al puerto de los Caballos. La ciudad se encarga de todo lo demás. Las líneas del mapa unen los puestos de cada tramo.' },
      ] },
  ];
  let recSel = -1, recPaso = -1;
  const curRec = () => RECS[recSel];
  function renderRec() {
    const box = $('acuerdosRec'); if (!box) return;
    if (recSel < 0 || recPaso < 0) {
      box.innerHTML = '<div class="anAcRecIntro">Recorridos guiados, paso a paso, por lo que dicen las actas. Cada paso muestra en el mapa solo sus acuerdos.</div>' + RECS.map((r, i) => '<button type="button" class="anAcRecCard" data-ac-recsel="' + i + '"><b>' + r.icono + ' ' + esc(r.t) + '</b> <small>(' + esc(r.y) + ' · ' + r.pasos.length + ' pasos)</small><br>' + esc(r.intro) + '</button>').join('');
      return;
    }
    const R = curRec(), P = R.pasos, p = P[recPaso], acs = p.ids.map((id) => DB && DB.byId.get(id)).filter(Boolean);
    let h = '<div class="anAcRecNav"><button type="button" class="anAcChip" data-ac-rec="' + (recPaso - 1) + '"' + (recPaso ? '' : ' disabled') + '>◀</button> <b>' + R.icono + ' ' + esc(R.t) + ' · paso ' + (recPaso + 1) + ' de ' + P.length + '</b> <button type="button" class="anAcChip" data-ac-rec="' + (recPaso + 1) + '"' + (recPaso < P.length - 1 ? '' : ' disabled') + '>▶</button> <button type="button" class="anAcChip" data-ac-rec="fin">Salir</button></div>';
    h += '<div class="anAcRecT">' + esc(p.t) + ' <small>(' + esc(p.y) + ')</small></div><div class="anAcRecX">' + esc(p.x) + '</div>';
    h += '<div class="anAcRecL"><small><b>Los acuerdos de este paso</b> (toca uno para leer la ficha):</small>' + acs.map((a) => '<button type="button" class="anAcItem" data-ac-go="' + esc(a.id) + '"><span style="background:' + colA(a) + '"></span><b>' + etiqueta(a) + '</b> · ' + esc(a.fechaTxt || fechaTxt(a.fecha)) + ' · ' + esc(a.resumen.length > 110 ? a.resumen.slice(0, 107) + '…' : a.resumen) + '</button>').join('') + '</div>';
    h += '<div class="anAcRecDots">' + P.map((r, i) => '<button type="button" title="' + esc(r.t) + '" class="anAcRecDot' + (i === recPaso ? ' on' : '') + '" data-ac-rec="' + i + '"></button>').join('') + '</div>';
    box.innerHTML = h;
  }
  function recStart(i) { recSel = +i; recGo(0); }
  function recGo(i) {
    if (i === 'fin') { recPaso = -1; recSel = -1; state.ids = null; renderRec(); if (DB) build(); return; }
    if (recSel < 0) recSel = 0;
    i = +i; const P = curRec().pasos; if (!(i >= 0 && i < P.length)) return;
    load().then(() => {
      initControls();
      Object.assign(state, BLANK()); state.ids = new Set(P[i].ids); syncControls(); recPaso = i; hideZona();
      const ck = $('acuerdosCheck'); if (ck && !ck.checked) ck.checked = true;
      selLugar = null; selAcuerdo = null; map.closePopup(); build(); renderRec(); W('open', 'acuerdosRecorridos', { restore: true });
      try { if (layer.getBounds().isValid()) map.fitBounds(layer.getBounds(), { padding: [60, 60], maxZoom: 12 }); } catch (e) { }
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
      W('open', 'acuerdosBuscar', { restore: true });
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
  .anAcPers{margin:4px 0;padding:3px 6px;border-left:3px solid #b8860b;background:#fbf7ec}
  .anAcYr{font-weight:700;font-size:12px;margin:6px 0 1px;color:#6a3d9a}
  .anAcChip.on{background:#17324d;color:#fff;border-color:#17324d}
  #acuerdosSinLugar{max-height:340px;overflow:auto}
  .anAcChip{font-size:11px;padding:1px 6px;border-radius:8px;border:1px solid #9ab;background:#fff;cursor:pointer;margin:1px}
  .anAcChip.off{cursor:default;color:#777;border-style:dashed}
  .anAcSrc{display:block;color:#555;border-top:1px solid #ddd;margin-top:4px;padding-top:3px}
  .anAcHr{border:0;border-top:1px dotted #bbb;margin:6px 0}
  .anAcLink{margin-top:6px;padding-top:5px;border-top:1px solid #ddd}
  .anAcMuni{margin-top:7px;padding-top:6px;border-top:1px solid #ddd}
  #acuerdosList{display:flex;flex-direction:column;gap:2px;margin-top:4px}
  #acuerdosSinLugar{margin-top:4px} #acuerdosSinLugar .anAcItem{display:block;width:100%;margin-top:2px}
  .anAcItem{text-align:left;font-size:12px;border:1px solid #d5dde2;background:#fff;border-radius:6px;padding:3px 6px;cursor:pointer}
  .anAcItem.on{border-color:#17324d;background:#eef4f8}
  .anAcItem span{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px;vertical-align:middle}
  #acuerdosChart{margin:0;font-size:12px}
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
  #acuerdosDetalle{margin:0}
  .anAcLeg2{display:block;margin:3px 0 4px;color:#444}
  .anAcLegHip{display:inline-block;width:11px;height:9px;background:#fff1d6;border:1px dashed #d48a00;vertical-align:middle;margin-right:3px}
  .anAcLegSq{display:inline-block;width:9px;height:9px;background:#ddd;border:2px solid #222;vertical-align:middle;margin-right:3px}
  .anAcRecNav{display:flex;gap:4px;align-items:center;margin:4px 0}
  .anAcRecT{font-weight:700;font-size:14px;color:#b4472a;margin:3px 0}
  .anAcRecX{font-size:13px;line-height:1.4;background:#fbf3ef;border-left:3px solid #b4472a;padding:5px 8px;border-radius:4px}
  .anAcRecL{display:flex;flex-direction:column;gap:2px;margin-top:5px}
  .anAcRecDots{display:flex;gap:4px;justify-content:center;margin-top:6px}
  .anAcRecDot{width:11px;height:11px;border-radius:50%;border:1px solid #b4472a;background:#fff;padding:0;cursor:pointer}
  .anAcRecDot.on{background:#b4472a}
  #acuerdosRec{margin:0}
  .anAcRecIntro{font-size:12.5px;line-height:1.4;margin:4px 0 6px}
  .anAcRecCard{display:block;width:100%;text-align:left;border:1px solid #e3c7bc;background:#fff;border-radius:8px;padding:7px 9px;margin:0 0 6px;cursor:pointer;font-size:12.5px;line-height:1.35}
  .anAcRecCard:hover{background:#fbf3ef}
  .anAcRecCard b{color:#b4472a;font-size:13.5px}
  .anAcChip:disabled{opacity:.4;cursor:default}
  `;
  document.head.appendChild(css);
  bindControls(); renderRec();
  window.__anambroAcuerdos = { RECS, recGo, recStart, load, goTo, openLugar, openMunicipio, state, layer: () => layer, data: () => DB, injectMuni };
})();
