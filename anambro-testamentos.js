/* ANAMBRO · Testamentos de guanches (1505-1559) y de canarios, gomeros y herreños (1506-1560)
   173 documentos (testamentos, codicilos, poderes para testar) otorgados por guanches y guanchas de Tenerife.
   Cada documento va en los lugares que nombra (dónde se otorga, dónde pide enterrarse, dónde tiene ganado o tierras).
   Usa la misma jerarquía de temas y las mismas ventanas flotantes que el resto de capas de historia de Canarias.
   Fuente: L. Tabares de Nava y Marín y L. Santana Rodríguez, Testamentos de guanches (1505-1550),
   Fontes Rerum Canariarum 51, Instituto de Estudios Canarios, 2017. */
(function () {
  'use strict';
  if (window.__anambroTestamentos || typeof L === 'undefined' || typeof map === 'undefined') return;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const W = (f, ...a) => { try { if (window.AnWin) window.AnWin[f](...a); } catch (e) { } };
  const HT = () => window.AnHist && window.AnHist.temas;
  const URL_DATA = 'testamentos-guanches.json?v=' + (window.ANV || '20261216t');
  const COLOR = '#8a4b1f';
  const PREC = { exacta: 'ubicación conocida', aprox: 'ubicación aproximada', pueblo: 'solo el pueblo o la comarca' };
  const GENTES = { gu: 'guanches', ca: 'canarios', go: 'gomeros', he: 'herreños', mu: 'mujeres', es: 'esclavos y horros', ne: 'negros y prietos', mo: 'moriscos' };
  const CONF = { segura: 'segura', probable: 'probable', 'solo el nombre': 'solo coincide el nombre' };
  let DB = null, loading = null, layer = null, controls = false;
  let sel = null, recSel = -1, recPaso = -1, soloNs = null;
  const BLANK = () => ({ bloque: '', sub: '', gente: '', q: '', desde: 1505, hasta: 1559 });
  const state = BLANK();

  function load() {
    if (DB) return Promise.resolve(DB);
    if (loading) return loading;
    loading = fetch(URL_DATA).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then((j) => {
      j.byN = new Map(j.docs.map((d) => [d.n, d]));
      j.docs.forEach((d) => { d._q = (d.titulo + ' ' + d.resumen + ' ' + d.cita + ' ' + d.personas.map((p) => p.n + ' ' + p.r).join(' ') + ' ' + d.lugares.map((l) => l.n).join(' ')).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); });
      return (DB = j);
    });
    return loading;
  }
  const nq = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const corto = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  const quien = (d) => (d.personas[0] ? d.personas[0].n : d.titulo);

  function passes(d) {
    if (soloNs) return soloNs.has(d.n);
    if (state.bloque && !d.bloques.includes(state.bloque)) return false;
    if (state.sub && !d.subtemas.includes(state.sub)) return false;
    if (state.gente && !d.gentes.includes(state.gente)) return false;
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
      const on = sel && docs.some((d) => d.n === sel);
      const m = L.circleMarker([g.lat, g.lon], Object.assign({ radius: Math.min(16, 5 + Math.sqrt(docs.length) * 1.9) }, st, on ? { color: '#ffd400', weight: 4 } : {}));
      m.bindTooltip(esc(g.n) + ' · ' + docs.length + ' doc.', { sticky: true });
      m.bindPopup(() => popupLugar(k, docs), { maxWidth: 380, minWidth: 260, autoPanPadding: [30, 30] });
      m._tgK = k;
      m.addTo(layer);
    });
    layer.addTo(map);
    renderList(); renderChart(); syncControls();
  }
  function popupLugar(k, docs) {
    const g = DB.lugares[k];
    let h = '<div class="anTgPop"><b>' + esc(g.n) + '</b><div class="anTgPrec">📍 ' + esc(PREC[g.prec] || '') + (g.nota ? ': ' + esc(g.nota) : '') + '</div>';
    h += '<small>' + docs.length + ' documento' + (docs.length === 1 ? '' : 's') + ' nombra' + (docs.length === 1 ? '' : 'n') + ' este lugar:</small>';
    h += docs.slice().sort((a, b) => (a.fecha || '').localeCompare(b.fecha || '')).map((d) => { const l = d.lugares.find((x) => x.k === k); return '<button type="button" class="anAcItem" data-tg-go="' + d.n + '"><b>' + esc(d.an || '') + '</b> · ' + esc(quien(d)) + (l && l.res ? ' 🏠' : '') + (l && l.p ? ' <i>(' + esc(l.p) + ')</i>' : '') + '</button>'; }).join('');
    return h + '<small class="anTgSrc">Testamentos de guanches (FRC 51, IECan, 2017) y Testamentos de canarios, gomeros y herreños (FRC 53, IECan, 2018).</small></div>';
  }

  /* ---------- ficha ---------- */
  function ficha(d) {
    const T = HT();
    let h = '<div class="anTgFicha"><div class="anTgNum">Documento ' + (d.cod ? esc(d.cod) + ' · Testamentos de canarios, gomeros y herreños' : d.n) + ' · ' + esc(d.fechaTxt) + (d.lugarOt ? ' · ' + esc(d.lugarOt) : '') + '</div>';
    h += '<b class="anTgTit">' + esc(d.titulo) + '</b>';
    if (T) h += '<div class="anTgChips">' + T.chipsHTML(d.subtemas, d.bloques) + '</div>';
    h += '<p>' + esc(d.resumen) + '</p>';
    if (d.cita) h += '<p class="anTgCita">«' + esc(d.cita) + '»</p>';
    if (d.auto) h += '<p class="anTgNota">🤖 Ficha breve, hecha de forma automática a partir del título, la cláusula de sepultura y las personas del documento. Para el detalle, abre el PDF.</p>';
    if (d.nota) h += '<p class="anTgNota">ℹ️ ' + esc(d.nota) + '</p>';
    if (d.personas.length) h += '<div class="anTgSec"><b>Personas</b><ul>' + d.personas.map((p) => '<li><b>' + esc(p.n) + '</b>' + (p.r ? ': ' + esc(p.r) : '') + '</li>').join('') + '</ul></div>';
    if (d.lugares.length) h += '<div class="anTgSec"><b>Lugares</b><br>' + d.lugares.map((l) => { const g = DB.lugares[l.k] || {}; return g.lat != null ? '<button type="button" class="anAcChip" data-tg-lugar="' + esc(l.k) + '">' + (l.res ? '🏠 ' : '📍 ') + esc(l.n) + (l.p ? ' · ' + esc(l.p) : '') + '</button>' : '<span class="anAcChip anTgOff" title="' + (g.prec === 'fuera' ? 'fuera de Tenerife' : 'sin localizar') + '">' + (l.res ? '🏠 ' : '') + esc(l.n) + (l.p ? ' · ' + esc(l.p) : '') + '</span>'; }).join(' ') + '</div>';
    if ((d.pnRel || []).length) h += '<div class="anTgSec"><b>En los protocolos notariales</b><br>' + d.pnRel.map((id) => '<button type="button" class="anAcChip" data-pn-go="' + esc(id) + '">✒️ ' + esc(id) + '</button>').join(' ') + '</div>';
    if ((d.acuRel || []).length) h += '<div class="anTgSec"><b>En las actas del Cabildo</b><br>' + d.acuRel.map((id) => '<button type="button" class="anAcChip" data-ac-go="' + esc(id) + '">🏛️ ' + esc(id) + '</button>').join(' ') + '</div>';
    if ((d.cruces || []).length) {
      h += '<div class="anTgSec"><b>¿Aparece en otras fuentes?</b> <small>(propuestas, con su grado de confianza)</small>';
      h += d.cruces.map((c) => '<div class="anTgCruce c-' + (c.conf === 'segura' ? 's' : c.conf === 'probable' ? 'p' : 'n') + '"><button type="button" class="anAcChip" ' + (c.t === 'data' ? 'data-dt-go' : 'data-ac-go') + '="' + esc(c.id) + '">' + (c.t === 'data' ? '📜 data ' : '🏛️ ') + esc(c.id) + '</button> ' + esc((c.f || '').slice(0, 4)) + ' · <b>' + esc(c.quien) + '</b> · ' + esc(CONF[c.conf]) + ' <small>(' + esc(c.razon) + ')</small>' + (c.nuevo ? ' <span class="anTgNuevo">✚ guanche que la data no señala</span>' : '') + '</div>').join('');
      h += '</div>';
    }
    h += '<small class="anTgSrc">' + esc(d.ref) + '. Edición: Tabares de Nava y Santana, ' + (d.libro === 'TC' ? '<i>Testamentos de canarios, gomeros y herreños</i>, Fontes Rerum Canariarum 53 (IECan, 2018)' : '<i>Testamentos de guanches</i>, Fontes Rerum Canariarum 51 (IECan, 2017)') + (d.pag ? ', p. ' + (d.pag - 1) : '') + '. <a href="' + esc(d.pdf) + '" target="_blank" rel="noopener">Abrir el texto completo en el PDF ↗</a></small></div>';
    h += window.AnPersonas ? window.AnPersonas.deDoc('TES', String(d.n)) : '';
    return h;
  }
  function goTo(n) {
    return load().then(() => {
      n = +n; const d = DB.byN.get(n); if (!d) return;
      const ck = $('testamentosCheck'); if (ck && !ck.checked) { ck.checked = true; initControls(); }
      if (!passes(d)) { soloNs = null; Object.assign(state, BLANK()); if (recPaso >= 0) { recSel = -1; recPaso = -1; renderRec(); } }
      sel = n; build();
      const box = $('testamentosDetalle'); if (box) { box.hidden = false; box.innerHTML = ficha(d); }
      W('open', 'testamentosFicha');
      // la residencia del otorgante manda: si se conoce, el mapa se centra en ella
      const rr = d.lugares.map((l) => l.res && DB.lugares[l.k]).find((g) => g && g.lat != null);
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
    const base = DB.docs.filter((d) => (!state.gente || d.gentes.includes(state.gente)) && (!d.an || (d.an >= state.desde && d.an <= state.hasta)));
    if (T) T.fillSelects($('testamentosFBloque'), $('testamentosFSub'), counts(base), state);
    $('testamentosFGente').value = state.gente; $('testamentosFQ').value = state.q;
    $('testamentosFDesde').value = state.desde; $('testamentosFHasta').value = state.hasta;
  }
  function renderList() {
    const box = $('testamentosList'); if (!box) return;
    const L2 = lista().slice().sort((a, b) => (a.fecha || '').localeCompare(b.fecha || '') || a.n - b.n);
    $('testamentosCount').textContent = L2.length + ' de ' + DB.docs.length + ' documentos' + (soloNs ? ' (recorrido)' : '');
    let yr = null, h = '';
    L2.forEach((d) => { if (d.an !== yr) { yr = d.an; h += '<div class="anAcYr">' + (yr || 's. f.') + '</div>'; } h += '<button type="button" class="anAcItem' + (d.n === sel ? ' on' : '') + '" data-tg-go="' + d.n + '"><span style="background:' + COLOR + '"></span><b>' + (d.cod || d.n) + '. ' + esc(quien(d)) + '</b> · ' + esc(corto(d.resumen, 110)) + '</button>'; });
    box.innerHTML = h || '<small>Ningún documento con estos filtros.</small>';
  }
  function renderChart() {
    const box = $('testamentosChart'); if (!box || !DB) return;
    const T = HT(); const docs = lista();
    let h = '<small>' + docs.length + ' documentos. Toca un tema para filtrar el mapa; vuelve a tocarlo para quitar el filtro.</small>';
    if (T) h += T.chartHTML(counts(docs), state, 'data-tg-bloque', 'data-tg-sub');
    const por = {}; docs.forEach((d) => { const k = Math.floor((d.an || 0) / 5) * 5; por[k] = (por[k] || 0) + 1; });
    const ks = Object.keys(por).map(Number).filter(Boolean).sort(); const mx = Math.max(1, ...ks.map((k) => por[k]));
    h += '<div class="anTgSec"><b>Documentos por quinquenio</b><div class="anTgYrs">' + ks.map((k) => '<div title="' + k + '-' + (k + 4) + ': ' + por[k] + '"><span style="height:' + (por[k] / mx) * 60 + 'px"></span><small>' + String(k).slice(2) + '</small></div>').join('') + '</div><small>Los picos de 1514 (Antón Azate y sus codicilos), 1527 (la armada a Berbería) y 1536 dependen de los protocolos que se conservan.</small></div>';
    box.innerHTML = h;
  }

  /* ---------- personas y linajes ---------- */
  function renderPersonas() {
    const box = $('testamentosPersonas'); if (!box || !DB) return;
    const q = nq(($('testamentosPQ') || {}).value || '');
    const sg = ($('testamentosPGu') || {}).checked;
    let h = '<div class="anTgSec"><button type="button" class="anAcChip" data-gp-abrir="' + esc(($('testamentosPQ') || {}).value || '') + '">🔗 Buscar en «Personas en las fuentes»</button> <small>las fichas que cruzan todas las fuentes</small></div>';
    if (q) h += '<div class="anTgSec"><b>👥 Solo en los testamentos</b></div>';
    if (!q) {
      h += DB.linajes.map((g) => '<details class="anTgLin" open><summary><b>👑 ' + esc(g.t) + '</b></summary>' + (g.x ? '<small>' + esc(g.x) + '</small>' : '') + '<ul>' + g.m.map((m) => '<li><b>' + esc(m.n) + '</b>: ' + esc(m.r) + ' ' + (m.docs || []).map((n) => '<button type="button" class="anAcChip" data-tg-go="' + n + '">doc. ' + n + '</button>').join(' ') + ' ' + (m.acu || []).map((id) => '<button type="button" class="anAcChip" data-ac-go="' + esc(id) + '">🏛️ ' + esc(id) + '</button>').join(' ') + '</li>').join('') + '</ul></details>').join('');
      h += '<small>Escribe un nombre para buscar entre las ' + DB.personas.length + ' personas que aparecen en los documentos.</small>';
    } else {
      const P = DB.personas.filter((p) => nq(p.n).includes(q) && (!sg || p.gu)).slice(0, 150);
      h += P.map((p) => '<div class="anTgPer"><b>' + esc(p.n) + '</b> ' + p.d.map(([n, r]) => '<button type="button" class="anAcChip" data-tg-go="' + n + '" title="' + esc(r) + '">' + ((DB.byN.get(+n) || {}).cod || n) + ' · ' + esc(corto(r, 34)) + '</button>').join(' ') + '</div>').join('') || '<small>Nadie con ese nombre.</small>';
    }
    box.innerHTML = h;
  }

  /* ---------- recorridos ---------- */
  function renderRec() {
    const box = $('testamentosRec'); if (!box || !DB) return;
    const R = DB.recorridos;
    if (recSel < 0 || recPaso < 0) {
      box.innerHTML = '<div class="anAcRecIntro">Recorridos guiados por los testamentos. Cada paso muestra en el mapa solo sus documentos.</div>' + R.map((r, i) => '<button type="button" class="anAcRecCard" data-tg-recsel="' + i + '"><b>' + r.icono + ' ' + esc(r.t) + '</b> <small>(' + esc(r.y) + ' · ' + r.pasos.length + ' pasos)</small><br>' + esc(r.intro) + '</button>').join('');
      return;
    }
    const r = R[recSel], P = r.pasos, p = P[recPaso];
    let h = '<div class="anAcRecNav"><button type="button" class="anAcChip" data-tg-rec="' + (recPaso - 1) + '"' + (recPaso ? '' : ' disabled') + '>◀</button> <b>' + r.icono + ' ' + esc(r.t) + ' · paso ' + (recPaso + 1) + ' de ' + P.length + '</b> <button type="button" class="anAcChip" data-tg-rec="' + (recPaso + 1) + '"' + (recPaso < P.length - 1 ? '' : ' disabled') + '>▶</button> <button type="button" class="anAcChip" data-tg-rec="fin">Salir</button></div>';
    h += '<div class="anAcRecT">' + esc(p.t) + ' <small>(' + esc(p.y) + ')</small></div><div class="anAcRecX">' + esc(p.x) + '</div>';
    h += '<div class="anAcRecL"><small><b>Los documentos de este paso</b> (toca uno para leer la ficha):</small>' + p.ns.map((n) => DB.byN.get(n)).filter(Boolean).map((d) => '<button type="button" class="anAcItem" data-tg-go="' + d.n + '"><span style="background:' + COLOR + '"></span><b>' + (d.cod || d.n) + '. ' + esc(quien(d)) + '</b> · ' + esc(d.fechaTxt) + ' · ' + esc(corto(d.resumen, 100)) + '</button>').join('') + ((p.acu || []).length ? '<small><b>En las actas:</b></small> ' + p.acu.map((id) => '<button type="button" class="anAcChip" data-ac-go="' + esc(id) + '">🏛️ ' + esc(id) + '</button>').join(' ') : '') + '</div>';
    h += '<div class="anAcRecDots">' + P.map((x, i) => '<button type="button" title="' + esc(x.t) + '" class="anAcRecDot' + (i === recPaso ? ' on' : '') + '" data-tg-rec="' + i + '"></button>').join('') + '</div>';
    box.innerHTML = h;
  }
  function recGo(i) {
    if (i === 'fin') { recSel = -1; recPaso = -1; soloNs = null; renderRec(); build(); return; }
    const P = DB.recorridos[recSel].pasos; i = +i; if (!(i >= 0 && i < P.length)) return;
    recPaso = i; soloNs = new Set(P[i].ns); sel = null; renderRec(); build();
    const pts = []; P[i].ns.forEach((n) => { const d = DB.byN.get(n); if (d) d.lugares.forEach((l) => { const g = DB.lugares[l.k]; if (g && g.lat != null) pts.push([g.lat, g.lon]); }); });
    if (pts.length) try { map.fitBounds(L.latLngBounds(pts).pad(0.3), { maxZoom: 13 }); } catch (e) { }
  }
  function recStart(i) { recSel = +i; recGo(0); }

  function initControls() {
    if (controls || !$('testamentosFBloque')) return;
    controls = true;
    const g = $('testamentosFGente'); g.innerHTML = '<option value="">Gentes: cualquiera</option>' + Object.keys(GENTES).map((k) => '<option value="' + k + '">' + GENTES[k] + ' (' + DB.docs.filter((d) => d.gentes.includes(k)).length + ')</option>').join('');
    $('testamentosFBloque').addEventListener('change', (e) => { state.bloque = e.target.value; state.sub = ''; soloNs = null; build(); });
    $('testamentosFSub').addEventListener('change', (e) => { state.sub = e.target.value; soloNs = null; build(); });
    g.addEventListener('change', (e) => { state.gente = e.target.value; soloNs = null; build(); });
    let tq = null; $('testamentosFQ').addEventListener('input', (e) => { clearTimeout(tq); tq = setTimeout(() => { state.q = e.target.value; soloNs = null; build(); }, 250); });
    $('testamentosFDesde').addEventListener('change', (e) => { state.desde = +e.target.value || 1505; soloNs = null; build(); });
    $('testamentosFHasta').addEventListener('change', (e) => { state.hasta = +e.target.value || 1559; soloNs = null; build(); });
    $('testamentosFReset').addEventListener('click', () => { Object.assign(state, BLANK()); soloNs = null; recSel = -1; recPaso = -1; renderRec(); build(); });
    const pq = $('testamentosPQ'); if (pq) pq.addEventListener('input', renderPersonas);
    const pg = $('testamentosPGu'); if (pg) pg.addEventListener('change', renderPersonas);
    renderRec(); renderPersonas();
  }

  function init() {
    const ck = $('testamentosCheck'); if (!ck) return;
    ck.addEventListener('change', (e) => {
      if (e.target.checked) {
        $('testamentosStatus').textContent = 'Cargando los testamentos…';
        load().then(() => { initControls(); build(); $('testamentosStatus').textContent = DB.docs.length + ' documentos, de ' + Math.min(...DB.docs.map((d) => d.an || 9999)) + ' a ' + Math.max(...DB.docs.map((d) => d.an || 0)) + '.'; if (!(window.AnWin && ['testamentosBuscar', 'testamentosRecorridos', 'testamentosGrafico', 'testamentosPersonasW'].some((w) => window.AnWin.isOpen(w)))) W('open', 'testamentosBuscar'); try { if (!map.getBounds().intersects(L.latLngBounds([28.0, -16.9], [28.6, -16.1]))) map.fitBounds([[28.02, -16.92], [28.58, -16.12]]); } catch (er) { } })
          .catch((er) => { $('testamentosStatus').textContent = 'No se pudieron cargar los testamentos (' + er.message + ').'; e.target.checked = false; });
      } else { if (layer) map.removeLayer(layer); W('closeGroup', 'testamentos'); }
    });
    document.addEventListener('click', (e) => {
      const t = e.target.closest ? e.target : null; if (!t) return;
      const go = t.closest('[data-tg-go]'); if (go) { e.preventDefault(); goTo(go.dataset.tgGo); return; }
      const lg = t.closest('[data-tg-lugar]'); if (lg) { e.preventDefault(); const k = lg.dataset.tgLugar; layer && layer.eachLayer((m) => { if (m._tgK === k) { map.setView(m.getLatLng(), Math.max(map.getZoom(), 13)); setTimeout(() => m.openPopup(), 300); } }); return; }
      const rs = t.closest('[data-tg-recsel]'); if (rs) { e.preventDefault(); recStart(rs.dataset.tgRecsel); return; }
      const rc = t.closest('[data-tg-rec]'); if (rc) { e.preventDefault(); recGo(rc.dataset.tgRec); return; }
      const tb = t.closest('[data-tg-bloque]'); if (tb) { e.preventDefault(); state.bloque = state.bloque === tb.dataset.tgBloque ? '' : tb.dataset.tgBloque; state.sub = ''; soloNs = null; build(); return; }
      const ts = t.closest('[data-tg-sub]'); if (ts) { e.preventDefault(); state.sub = state.sub === ts.dataset.tgSub ? '' : ts.dataset.tgSub; soloNs = null; build(); return; }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__anambroTestamentos = { load, goTo, recStart, recGo, state, data: () => DB, layer: () => layer };
})();
