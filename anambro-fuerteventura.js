/* ANAMBRO · Acuerdos del Cabildo de Fuerteventura (1605-1798) — capa propia, clon de la capa de documentos.
   Fuente: R. Roldán Verdejo y C. Delgado González (eds.), Acuerdos del Cabildo de Fuerteventura, tomos III (1605-1659, FRC XVII, 1970),
   II (1660-1728, 1967) y I (1729-1798, 1966), Instituto de Estudios Canarios; con las elecciones de diputados y personeros y los apéndices documentales.
   Lugares: nomenclátor propio de Fuerteventura (OpenStreetMap / Nominatim), con su grado de precisión.
*/
(function () {
  'use strict';
  if (window.__anambroFuerteventura || typeof L === 'undefined' || typeof map === 'undefined') return;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const W = (f, ...a) => { try { if (window.AnWin) window.AnWin[f](...a); } catch (e) { } };
  const HT = () => window.AnHist && window.AnHist.temas;
  const URL_DATA = 'acuerdos-fuerteventura.json?v=' + (window.ANV || '20261224z');
  const COLOR = '#9a5b13';
  const PREC = { exacta: 'ubicación conocida', aprox: 'ubicación aproximada', pueblo: 'solo el pueblo o la comarca' };
  const GENTES = { mo: 'moros y cautivos', es: 'esclavos y horros', ex: 'extranjeros', mu: 'mujeres' };
  const CONF = { segura: 'segura', probable: 'probable', 'solo el nombre': 'solo coincide el nombre' };
  let DB = null, loading = null, layer = null, controls = false;
  let sel = null, recSel = -1, recPaso = -1, soloNs = null;
  const BLANK = () => ({ libro: '', bloque: '', sub: '', gente: '', tipo: '', q: '', desde: 1560, hasta: 1800 });
  const state = BLANK();

  function load() {
    if (DB) return Promise.resolve(DB);
    if (loading) return loading;
    loading = fetch(URL_DATA).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then((j) => {
      j.byN = new Map(j.docs.map((d) => [d.id, d])); j.libro = new Map(j.meta.libros.map((l) => [l.id, l]));
      j.docs.forEach((d) => { d.resumen = d.acs.join(' '); d._q = (d.tipo + ' ' + d.titulo + ' ' + d.resumen + ' ' + d.asis + ' ' + d.personas.map((p) => p.n + ' ' + p.r).join(' ') + ' ' + d.lugares.map((l) => l.n + ' ' + (l.p || '')).join(' ')).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); });
      return (DB = j);
    });
    return loading;
  }
  const nq = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const corto = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  const quien = (d) => d.titulo;
  const etq = (d) => (d.libro[0] === 'D' ? 'Doc. ' + d.n : d.libro === 'E' ? 'Elección ' + d.n : 'Sesión ' + d.n + ' (t. ' + ({ 3: 'III', 2: 'II', 1: 'I' }[d.libro]) + ')');

  function passes(d) {
    if (soloNs) return soloNs.has(d.id);
    if (state.bloque && !d.bloques.includes(state.bloque)) return false;
    if (state.sub && !d.subtemas.includes(state.sub)) return false;
    if (state.gente && !d.gentes.includes(state.gente)) return false;
    if (state.tipo && d.tipo !== state.tipo) return false;
    if (state.libro && d.libro !== state.libro) return false;
    if (d.an && (d.an < state.desde || d.an > state.hasta)) return false;
    if (state.q) { const w = nq(state.q).split(/\s+/); if (!w.every((x) => d._q.includes(x))) return false; }
    return true;
  }
  const lista = () => DB.docs.filter(passes);

  /* ---------- mapa: un círculo por lugar ---------- */
  function build() {
    if (!DB) return;
    if (layer) map.removeLayer(layer);
    layer = L.featureGroup();
    const por = new Map();
    lista().forEach((d) => d.lugares.forEach((l) => { const g = DB.lugares[l.k]; if (!g || g.lat == null) return; if (!por.has(l.k)) por.set(l.k, []); const a = por.get(l.k); if (!a.includes(d)) a.push(d); }));
    por.forEach((docs, k) => {
      const g = DB.lugares[k];
      const st = g.prec === 'exacta' ? { color: '#2b160a', weight: 1.5, fillColor: COLOR, fillOpacity: 0.9 }
        : g.prec === 'aprox' ? { color: COLOR, weight: 2.5, dashArray: '4 3', fillColor: COLOR, fillOpacity: 0.5 }
          : { color: COLOR, weight: 2.5, dashArray: '1 4', fillColor: '#fff', fillOpacity: 0.6 };
      const on = sel && docs.some((d) => d.id === sel);
      const m = L.circleMarker([g.lat, g.lon], Object.assign({ radius: Math.min(16, 5 + Math.sqrt(docs.length) * 1.9) }, st, on ? { color: '#ffd400', weight: 4 } : {}));
      m.bindTooltip(esc(g.n) + ' · ' + docs.length + ' doc.', { sticky: true });
      m.bindPopup(() => popupLugar(k, docs), { maxWidth: 380, minWidth: 260, autoPanPadding: [30, 30] });
      m._fvK = k;
      m.addTo(layer);
    });
    layer.addTo(map);
    renderList(); renderChart(); syncControls();
  }
  function popupLugar(k, docs) {
    const g = DB.lugares[k];
    let h = '<div class="anTgPop"><b>' + esc(g.n) + '</b><div class="anTgPrec">📍 ' + esc(PREC[g.prec] || '') + (g.nota ? ': ' + esc(g.nota) : '') + '</div>';
    h += '<small>' + docs.length + ' documento' + (docs.length === 1 ? '' : 's') + ' nombra' + (docs.length === 1 ? '' : 'n') + ' este lugar:</small>';
    h += docs.slice().sort((a, b) => (a.fecha || '').localeCompare(b.fecha || '')).map((d) => { const l = d.lugares.find((x) => x.k === k); return '<button type="button" class="anAcItem" data-fv-go="' + esc(d.id) + '"><b>' + esc(d.an || '') + '</b> · ' + esc(quien(d)) + (l && l.p ? ' <i>(' + esc(l.p) + ')</i>' : '') + '</button>'; }).join('');
    return h + '<small class="anTgSrc">Fuente: Acuerdos del Cabildo de Fuerteventura (ed. Roldán Verdejo y Delgado González, IECan).</small></div>';
  }

  /* ---------- ficha ---------- */
  function ficha(d) {
    const T = HT(), Lb = DB.libro.get(d.libro) || {};
    const doc = d.libro[0] === 'D';
    let h = '<div class="anTgFicha"><div class="anTgNum">' + esc(Lb.escribano + ' (' + Lb.años + ')') + ' · ' + esc(etq(d)) + ' · ' + esc(d.fechaTxt) + ' · ' + esc(d.fol) + '</div>';
    h += '<b class="anTgTit">' + esc(d.titulo) + '</b>';
    if (d.tipo === 'cabildo abierto') h += ' <span class="anAcChip">cabildo abierto</span>';
    if (T) h += '<div class="anTgChips">' + T.chipsHTML(d.subtemas, d.bloques) + '</div>';
    if (d.sede && d.sede !== 'Villa de Betancuria') h += '<p class="anTgNota">📍 Sesión celebrada en ' + esc(d.sede) + '.</p>';
    if (doc || d.acs.length === 1) h += d.acs.map((a) => '<p>' + esc(a) + '</p>').join('');
    else h += '<div class="anTgSec"><b>Acuerdos de la sesión</b><ol style="margin:4px 0 4px 18px;padding:0">' + d.acs.map((a) => '<li style="margin-bottom:4px">' + esc(a) + '</li>').join('') + '</ol></div>';
    if (d.asis) h += '<div class="anTgSec"><b>Asistentes</b> <small>(según la cabecera del acta en la edición)</small><br><small>' + esc(d.asis) + '</small></div>';
    const ps = d.personas.filter((p) => !/\(asiste al cabildo\)$/.test(p.r));
    if (ps.length) h += '<div class="anTgSec"><b>Personas citadas</b><ul>' + ps.map((p) => '<li><b>' + esc(p.n) + '</b>' + (p.r ? ': ' + esc(p.r) : '') + '</li>').join('') + '</ul></div>';
    if (d.lugares.length) h += '<div class="anTgSec"><b>Lugares</b><br>' + d.lugares.map((l) => { const g = DB.lugares[l.k] || {}; return g.lat != null ? '<button type="button" class="anAcChip" data-fv-lugar="' + esc(l.k) + '">📍 ' + esc(l.n) + (l.p && l.p !== l.n ? ' · ' + esc(l.p) : '') + '</button>' : '<span class="anAcChip anTgOff" title="' + (g.prec === 'fuera' ? 'fuera de Fuerteventura' : 'sin localizar con seguridad') + '">' + esc(l.n) + '</span>'; }).join(' ') + '</div>';
    h += '<small class="anTgSrc">' + esc(Lb.obra || '') + ', ' + esc(d.fol) + '. <a href="' + esc(d.pdf) + '" target="_blank" rel="noopener">Abrir la página en la biblioteca del IECan (pág. ' + d.pag + ' del PDF) ↗</a></small></div>';
    h += window.AnPersonas ? window.AnPersonas.deDoc('FV', d.id) : '';
    return h;
  }
  function goTo(id) {
    return load().then(() => {
      const d = DB.byN.get(String(id)); if (!d) return;
      const ck = $('fvCheck'); if (ck && !ck.checked) { ck.checked = true; initControls(); }
      if (!passes(d)) { soloNs = null; Object.assign(state, BLANK()); if (recPaso >= 0) { recSel = -1; recPaso = -1; renderRec(); } }
      sel = d.id; build();
      const box = $('fvDetalle'); if (box) { box.hidden = false; box.innerHTML = ficha(d); }
      if (window.AnPersonas && !window.AnPersonas.deDoc('FV', d.id)) try { window.AnPersonas.load(() => { const b2 = $('fvDetalle'); if (b2 && sel === d.id) b2.innerHTML = ficha(d); }); } catch (e) { }
      W('open', 'fvFicha');
      // la residencia del otorgante manda: si se conoce, el mapa se centra en ella
      const rr = null;
      const pts = d.lugares.map((l) => DB.lugares[l.k]).filter((g) => g && g.lat != null).map((g) => [g.lat, g.lon]);
      if (rr) try { map.setView([rr.lat, rr.lon], Math.max(map.getZoom(), 12)); } catch (e) { }
      else if (pts.length) try { map.fitBounds(L.latLngBounds(pts).pad(0.4), { maxZoom: 14 }); } catch (e) { }
    });
  }

  /* ---------- buscar y filtrar ---------- */
  function counts(docs) {
    const c = {};
    docs.forEach((d) => { d.bloques.forEach((b) => { c[b] = (c[b] || 0) + 1; }); d.subtemas.forEach((s) => { c[s] = (c[s] || 0) + 1; }); });
    return c;
  }
  function syncControls() {
    if (!controls || !DB) return;
    const T = HT();
    const base = DB.docs.filter((d) => (!state.libro || d.libro === state.libro) && (!state.gente || d.gentes.includes(state.gente)) && (!d.an || (d.an >= state.desde && d.an <= state.hasta)));
    if (T) T.fillSelects($('fvFBloque'), $('fvFSub'), counts(base), state);
    $('fvFGente').value = state.gente; $('fvFQ').value = state.q;
    if ($('fvFLibro')) $('fvFLibro').value = state.libro;
    if ($('fvFTipo')) $('fvFTipo').value = state.tipo;
    $('fvFDesde').value = state.desde; $('fvFHasta').value = state.hasta;
  }
  function renderList() {
    const box = $('fvList'); if (!box) return;
    const L2 = lista().slice().sort((a, b) => (a.fecha || '9').localeCompare(b.fecha || '9') || a.n - b.n);
    $('fvCount').textContent = L2.length + ' de ' + DB.docs.length + ' sesiones y documentos' + (soloNs ? ' (recorrido)' : '');
    let yr = null, h = '';
    L2.forEach((d) => { if (d.an !== yr) { yr = d.an; h += '<div class="anAcYr">' + (yr || 's. f.') + '</div>'; } h += '<button type="button" class="anAcItem' + (d.id === sel ? ' on' : '') + '" data-fv-go="' + esc(d.id) + '"><span style="background:' + COLOR + '"></span><b>' + esc(d.titulo) + '</b> · <small>' + esc(etq(d)) + ' · ' + esc(d.fechaTxt) + '</small></button>'; });
    box.innerHTML = h || '<small>Ningún documento con estos filtros.</small>';
  }
  function renderChart() {
    const box = $('fvChart'); if (!box || !DB) return;
    const T = HT(); const docs = lista();
    let h = '<small>' + docs.length + ' sesiones y documentos. Toca un tema para filtrar el mapa; vuelve a tocarlo para quitar el filtro.</small>';
    if (T) h += T.chartHTML(counts(docs), state, 'data-fv-bloque', 'data-fv-sub');
    const por = {}; docs.forEach((d) => { if (d.an) { const k = Math.floor(d.an / 10) * 10; por[k] = (por[k] || 0) + 1; } });
    const ks = Object.keys(por).map(Number).sort((a, b) => a - b); const mx = Math.max(1, ...ks.map((k) => por[k]));
    h += '<div class="anTgSec"><b>Sesiones y documentos por décadas</b><div class="anTgYrs">' + ks.map((k) => '<div title="' + k + '-' + (k + 9) + ': ' + por[k] + '"><span style="height:' + (por[k] / mx) * 60 + 'px"></span><small>' + String(k).slice(2) + '</small></div>').join('') + '</div><small>Décadas de ' + (ks[0] || '') + ' a ' + ((ks[ks.length - 1] || 0) + 9) + '. Los tipos de documento:</small><div>' + Object.entries(docs.reduce((a, d) => { a[d.tipo] = (a[d.tipo] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([t, n]) => '<span class="anAcChip">' + esc(t) + ' · ' + n + '</span>').join(' ') + '</div></div>';
    box.innerHTML = h;
  }

  /* ---------- personas y linajes ---------- */
  function renderPersonas() { }

  /* ---------- precios ---------- */
  let prSel = 'trigo';
  function renderPrecios() {
    const box = $('fvPrecios'); if (!box || !DB || !DB.precios) return;
    const PR = DB.precios, S = PR.serie.filter((p) => p.k === prSel).sort((a, b) => (a.an || 0) - (b.an || 0));
    let h = '<select id="fvPrSel" style="width:100%;margin-bottom:6px">' + PR.productos.map((p) => '<option value="' + esc(p.k) + '"' + (p.k === prSel ? ' selected' : '') + '>' + esc(p.n) + ' · ' + PR.serie.filter((x) => x.k === p.k).length + '</option>').join('') + '</select>';
    const conv = S.filter((p) => p.cu != null), mx = Math.max(1, ...conv.map((p) => p.cu));
    if (conv.length > 1) h += '<div class="anTgSec"><b>En cuartos, año a año</b><div style="display:flex;align-items:flex-end;gap:2px;height:90px;border-bottom:1px solid #999;overflow-x:auto">' + conv.map((p) => '<button type="button" data-fv-go="' + esc(p.id) + '" title="' + p.an + ': ' + p.cu + ' cuartos · ' + p.j + ' jornales" style="flex:0 0 8px;height:' + Math.max(3, (p.cu / mx) * 86) + 'px;background:' + COLOR + ';border:0;padding:0;cursor:pointer"></button>').join('') + '</div><small>De ' + conv[0].an + ' a ' + conv[conv.length - 1].an + '. Toca una barra para abrir el acta.</small></div>';
    h += '<table style="width:100%;font-size:12px;border-collapse:collapse"><tr><th align="left">Año</th><th align="left">Como lo da el acta</th><th align="right">Cuartos</th><th align="right">Jornales</th></tr>' + S.map((p) => '<tr style="border-top:1px solid #ddd"><td><button type="button" class="anAcChip" data-fv-go="' + esc(p.id) + '" title="' + esc(p.t) + '">' + esc(p.an || 's. f.') + '</button></td><td>' + esc(String(p.v).replace('.', ',') + ' ' + p.u) + '</td><td align="right">' + (p.cu != null ? esc(String(p.cu).replace('.', ',')) : '—') + '</td><td align="right">' + (p.j != null ? esc(String(p.j).replace('.', ',')) : '—') + '</td></tr>').join('') + '</table>';
    h += '<p class="anTgNota" style="margin-top:8px">ℹ️ ' + esc(PR.nota) + '</p>';
    box.innerHTML = h;
    const sl = $('fvPrSel'); if (sl) sl.addEventListener('change', (e) => { prSel = e.target.value; renderPrecios(); });
  }

  /* ---------- recorridos ---------- */
  function renderRec() {
    const box = $('fvRec'); if (!box || !DB) return;
    const R = DB.recorridos || [];
    if (!R.length) { box.innerHTML = '<small>Sin recorridos todavía.</small>'; return; }
    if (recSel < 0 || recPaso < 0) {
      box.innerHTML = '<div class="anAcRecIntro">Recorridos guiados por los documentos. Cada paso muestra en el mapa solo sus documentos.</div>' + R.map((r, i) => '<button type="button" class="anAcRecCard" data-fv-recsel="' + i + '"><b>' + r.icono + ' ' + esc(r.t) + '</b> <small>(' + esc(r.cruce ? 'fv, actas, datas y testamentos, ' : ((DB.libro.get(r.libro) || {}).escribano || '') + ', ') + esc(r.y) + ' · ' + r.pasos.length + ' pasos)</small><br>' + esc(r.intro) + '</button>').join('');
      return;
    }
    const r = R[recSel], P = r.pasos, p = P[recPaso];
    let h = '<div class="anAcRecNav"><button type="button" class="anAcChip" data-fv-rec="' + (recPaso - 1) + '"' + (recPaso ? '' : ' disabled') + '>◀</button> <b>' + r.icono + ' ' + esc(r.t) + ' · paso ' + (recPaso + 1) + ' de ' + P.length + '</b> <button type="button" class="anAcChip" data-fv-rec="' + (recPaso + 1) + '"' + (recPaso < P.length - 1 ? '' : ' disabled') + '>▶</button> <button type="button" class="anAcChip" data-fv-rec="fin">Salir</button></div>';
    h += '<div class="anAcRecT">' + esc(p.t) + ' <small>(' + esc(p.y) + ')</small></div><div class="anAcRecX">' + esc(p.x) + '</div>';
    h += '<div class="anAcRecL"><small><b>Los documentos de este paso</b> (toca uno para leer la ficha):</small>' + p.ids.map((n) => DB.byN.get(n)).filter(Boolean).map((d) => '<button type="button" class="anAcItem" data-fv-go="' + esc(d.id) + '"><span style="background:' + COLOR + '"></span><b>' + esc(d.tipo) + '</b> · ' + esc(d.fechaTxt) + ' · ' + esc(corto(d.resumen, 100)) + '</button>').join('') + ((p.acu || []).length ? '<small><b>En las actas:</b></small> ' + p.acu.map((id) => '<button type="button" class="anAcChip" data-ac-go="' + esc(id) + '">🏛️ ' + esc(id) + '</button>').join(' ') : '') + ((p.otros || []).length ? '<small><b>En otras capas</b> (toca para abrirlo en su capa):</small>' + p.otros.map((o) => { const at = o.t === 'data' ? 'data-dt-go' : o.t === 'testamento' ? 'data-tg-go' : 'data-ac-go'; const ic = o.t === 'data' ? '📜 Data ' : o.t === 'testamento' ? '⚱️ Testamento ' : '🏛️ Acta '; return '<button type="button" class="anAcItem" ' + at + '="' + esc(o.id) + '"><b>' + ic + esc(o.id) + '</b> · ' + esc(String(o.f || '').slice(0, 4)) + ' · ' + esc(corto(o.r || '', 110)) + '</button>'; }).join('') : '') + '</div>';
    h += '<div class="anAcRecDots">' + P.map((x, i) => '<button type="button" title="' + esc(x.t) + '" class="anAcRecDot' + (i === recPaso ? ' on' : '') + '" data-fv-rec="' + i + '"></button>').join('') + '</div>';
    box.innerHTML = h;
  }
  function recGo(i) {
    if (i === 'fin') { recSel = -1; recPaso = -1; soloNs = null; renderRec(); build(); return; }
    const P = DB.recorridos[recSel].pasos; i = +i; if (!(i >= 0 && i < P.length)) return;
    recPaso = i; soloNs = new Set(P[i].ids); sel = null; renderRec(); build();
    const pts = []; P[i].ids.forEach((n) => { const d = DB.byN.get(n); if (d) d.lugares.forEach((l) => { const g = DB.lugares[l.k]; if (g && g.lat != null) pts.push([g.lat, g.lon]); }); });
    if (pts.length) try { map.fitBounds(L.latLngBounds(pts).pad(0.3), { maxZoom: 13 }); } catch (e) { }
  }
  function recStart(i) { recSel = +i; recGo(0); }

  function initControls() {
    if (controls || !$('fvFBloque')) return;
    controls = true;
    const g = $('fvFGente'); g.innerHTML = '<option value="">Gentes: cualquiera</option>' + Object.keys(GENTES).map((k) => '<option value="' + k + '">' + GENTES[k] + ' (' + DB.docs.filter((d) => d.gentes.includes(k)).length + ')</option>').join('');
    const lb = $('fvFLibro'); if (lb) { lb.innerHTML = '<option value="">Libro: todos</option>' + DB.meta.libros.map((l) => '<option value="' + esc(l.id) + '">' + esc(l.escribano + ' (' + l.años + ') · ' + DB.docs.filter((d) => d.libro === l.id).length) + '</option>').join(''); lb.addEventListener('change', (e) => { state.libro = e.target.value; soloNs = null; build(); }); }
    const tp = $('fvFTipo'); if (tp) { const c = {}; DB.docs.forEach((d) => { c[d.tipo] = (c[d.tipo] || 0) + 1; }); tp.innerHTML = '<option value="">Tipo de documento: todos</option>' + Object.keys(c).sort().map((t) => '<option value="' + esc(t) + '">' + esc(t) + ' (' + c[t] + ')</option>').join(''); tp.addEventListener('change', (e) => { state.tipo = e.target.value; soloNs = null; build(); }); }
    $('fvFBloque').addEventListener('change', (e) => { state.bloque = e.target.value; state.sub = ''; soloNs = null; build(); });
    $('fvFSub').addEventListener('change', (e) => { state.sub = e.target.value; soloNs = null; build(); });
    g.addEventListener('change', (e) => { state.gente = e.target.value; soloNs = null; build(); });
    let tq = null; $('fvFQ').addEventListener('input', (e) => { clearTimeout(tq); tq = setTimeout(() => { state.q = e.target.value; soloNs = null; build(); }, 250); });
    $('fvFDesde').addEventListener('change', (e) => { state.desde = +e.target.value || 1560; soloNs = null; build(); });
    $('fvFHasta').addEventListener('change', (e) => { state.hasta = +e.target.value || 1800; soloNs = null; build(); });
    $('fvFReset').addEventListener('click', () => { Object.assign(state, BLANK()); soloNs = null; recSel = -1; recPaso = -1; renderRec(); build(); });
    const pq = $('fvPQ'); if (pq) pq.addEventListener('input', renderPersonas);
    const pg = $('fvPGu'); if (pg) pg.addEventListener('change', renderPersonas);
    renderRec(); renderPersonas(); renderPrecios();
  }

  function init() {
    const ck = $('fvCheck'); if (!ck) return;
    ck.addEventListener('change', (e) => {
      if (e.target.checked) {
        $('fvStatus').textContent = 'Cargando las actas de Fuerteventura…';
        load().then(() => { initControls(); build(); $('fvStatus').textContent = DB.docs.length + ' sesiones y documentos (1567-1798) · ' + Object.keys(DB.lugares).filter((k) => DB.lugares[k].lat != null).length + ' lugares en el mapa'; if (!(window.AnWin && ['fvBuscar', 'fvRecorridos', 'fvGrafico', 'fvPersonasW'].some((w) => window.AnWin.isOpen(w)))) W('open', 'fvBuscar'); try { if (!map.getBounds().intersects(L.latLngBounds([28.0, -14.55], [28.8, -13.8]))) map.fitBounds([[28.04, -14.52], [28.76, -13.8]]); } catch (er) { } })
          .catch((er) => { $('fvStatus').textContent = 'No se pudieron cargar las actas (' + er.message + ').'; e.target.checked = false; });
      } else { if (layer) map.removeLayer(layer); W('closeGroup', 'fv'); }
    });
    document.addEventListener('click', (e) => {
      const t = e.target.closest ? e.target : null; if (!t) return;
      const go = t.closest('[data-fv-go]'); if (go) { e.preventDefault(); goTo(go.dataset.fvGo); return; }
      const lg = t.closest('[data-fv-lugar]'); if (lg) { e.preventDefault(); const k = lg.dataset.fvLugar; layer && layer.eachLayer((m) => { if (m._fvK === k) { map.setView(m.getLatLng(), Math.max(map.getZoom(), 13)); setTimeout(() => m.openPopup(), 300); } }); return; }
      const rs = t.closest('[data-fv-recsel]'); if (rs) { e.preventDefault(); recStart(rs.dataset.fvRecsel); return; }
      const rc = t.closest('[data-fv-rec]'); if (rc) { e.preventDefault(); recGo(rc.dataset.fvRec); return; }
      const tb = t.closest('[data-fv-bloque]'); if (tb) { e.preventDefault(); state.bloque = state.bloque === tb.dataset.fvBloque ? '' : tb.dataset.fvBloque; state.sub = ''; soloNs = null; build(); return; }
      const ts = t.closest('[data-fv-sub]'); if (ts) { e.preventDefault(); state.sub = state.sub === ts.dataset.fvSub ? '' : ts.dataset.fvSub; soloNs = null; build(); return; }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__anambroFuerteventura = { load, goTo, recStart, recGo, state, data: () => DB, layer: () => layer };
})();
