/* ANAMBRO · Conquista de Canarias en las crónicas (Le Canarien, textos G y B; Mosén Diego de Valera; Gaspar Frutuoso).
   Episodios fuente por fuente, con edición y página, enlazados entre sí para comparar versiones. Clon de la capa de procesos y documentos.
*/
(function () {
  'use strict';
  if (window.__anambroConquista || typeof L === 'undefined' || typeof map === 'undefined') return;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const W = (f, ...a) => { try { if (window.AnWin) window.AnWin[f](...a); } catch (e) { } };
  const HT = () => window.AnHist && window.AnHist.temas;
  const URL_DATA = 'conquista-canarias.json?v=' + (window.ANV || '20261224k');
  const COLOR = '#6b2737';
  const PREC = { exacta: 'ubicación conocida', aprox: 'ubicación aproximada', pueblo: 'solo el pueblo o la comarca', hip: 'hipótesis de identificación', isla: 'solo la isla' };
  let GENTES = {};
  const CONF = { segura: 'segura', probable: 'probable', 'solo el nombre': 'solo coincide el nombre' };
  let DB = null, loading = null, layer = null, controls = false;
  let sel = null, recSel = -1, recPaso = -1, soloNs = null;
  const BLANK = () => ({ libro: '', bloque: '', sub: '', gente: '', tipo: '', q: '', desde: 1300, hasta: 1600 });
  const state = BLANK();

  function load() {
    if (DB) return Promise.resolve(DB);
    if (loading) return loading;
    loading = fetch(URL_DATA).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then((j) => {
      j.byN = new Map(j.docs.map((d) => [d.id, d])); GENTES = j.meta.gentes || {}; j.libro = new Map(j.meta.libros.map((l) => [l.id, l]));
      j.docs.forEach((d) => { d._q = (d.titulo + ' ' + d.tipo + ' ' + d.resumen + ' ' + d.caminos.join(' ') + ' ' + d.personas.map((p) => p.n + ' ' + p.r).join(' ') + ' ' + d.lugares.map((l) => l.n).join(' ')).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); });
      return (DB = j);
    });
    return loading;
  }
  const nq = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const corto = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  const quien = (d) => d.titulo;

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
          : g.prec === 'isla' ? { color: COLOR, weight: 1.5, dashArray: '2 6', fillColor: COLOR, fillOpacity: 0.15 }
          : { color: COLOR, weight: 2.5, dashArray: '1 4', fillColor: '#fff', fillOpacity: 0.6 };
      const on = sel && docs.some((d) => d.id === sel);
      const m = L.circleMarker([g.lat, g.lon], Object.assign({ radius: g.prec === 'isla' ? 22 : Math.min(16, 5 + Math.sqrt(docs.length) * 1.9) }, st, on ? { color: '#ffd400', weight: 4 } : {}));
      m.bindTooltip(esc(g.n) + ' · ' + docs.length + ' episodio' + (docs.length === 1 ? '' : 's'), { sticky: true });
      m.bindPopup(() => popupLugar(k, docs), { maxWidth: 380, minWidth: 260, autoPanPadding: [30, 30] });
      m._cqK = k;
      m.addTo(layer);
    });
    layer.addTo(map);
    renderList(); renderChart(); syncControls();
  }
  function popupLugar(k, docs) {
    const g = DB.lugares[k];
    let h = '<div class="anTgPop"><b>' + esc(g.n) + '</b><div class="anTgPrec">📍 ' + esc(PREC[g.prec] || '') + (g.nota ? ': ' + esc(g.nota) : '') + '</div>';
    h += '<small>' + docs.length + ' episodio' + (docs.length === 1 ? '' : 's') + ' en este lugar:</small>';
    h += docs.slice().sort((a, b) => (a.fecha || '').localeCompare(b.fecha || '')).map((d) => { const l = d.lugares.find((x) => x.k === k); return '<button type="button" class="anAcItem" data-cq-go="' + esc(d.id) + '"><b>' + esc(d.an || '') + '</b> · ' + esc(d.libro) + ' · ' + esc(quien(d)) + (l && l.res ? ' 🏠' : '') + (l && l.p ? ' <i>(' + esc(l.p) + ')</i>' : '') + '</button>'; }).join('');
    return h + '<small class="anTgSrc">Fuentes: ' + esc(DB.meta.libros.map((l) => l.escribano).join(', ')) + '.</small></div>';
  }

  /* ---------- ficha ---------- */
  function ficha(d) {
    const T = HT(), Lb = DB.libro.get(d.libro) || {};
    let h = '<div class="anTgFicha"><div class="anTgNum">' + esc((Lb.escribano || '') + (Lb.años ? ' (' + Lb.años + ')' : '')) + ' · ' + esc(d.id) + ' · ' + esc(d.fechaTxt) + ' · ' + esc(d.fol) + '</div>';
    h += '<b class="anTgTit">' + esc(d.titulo) + '</b> <small>(' + esc(d.tipo) + ')</small>';
    if (T) h += '<div class="anTgChips">' + T.chipsHTML(d.subtemas, d.bloques) + '</div>';
    h += '<p>' + esc(d.resumen) + '</p>';
    if (d.nota) h += '<p class="anTgNota">ℹ️ ' + esc(d.nota) + '</p>';
    if ((d.paralelos || []).length) h += '<div class="anTgSec"><b>📚 El mismo hecho en otras fuentes</b> <small>(para comparar versiones)</small><br>' + d.paralelos.map((id) => { const o = DB.byN.get(id); return o ? '<button type="button" class="anAcItem" data-cq-go="' + esc(o.id) + '"><b>' + esc(o.id) + '</b> · ' + esc((DB.libro.get(o.libro) || {}).escribano || '') + ' · ' + esc(o.titulo) + '</button>' : ''; }).join('') + '</div>';
    if (d.auto) h += '<p class="anTgNota">🤖 Ficha hecha de forma automática a partir del título y el texto de la edición. Para el detalle, abre el PDF.</p>';
    if (d.caminos.length) h += '<div class="anTgSec"><b>🛤️ Caminos que cita</b><ul>' + d.caminos.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ul></div>';
    if (d.personas.length) h += '<div class="anTgSec"><b>Personas</b><ul>' + d.personas.map((p) => '<li><b>' + esc(p.n) + '</b>' + (p.r ? ': ' + esc(p.r) : '') + '</li>').join('') + '</ul></div>';
    if (d.lugares.length) h += '<div class="anTgSec"><b>Lugares</b><br>' + d.lugares.map((l) => { const g = DB.lugares[l.k] || {}; return g.lat != null ? '<button type="button" class="anAcChip" data-cq-lugar="' + esc(l.k) + '">' + (l.res ? '🏠 ' : '📍 ') + esc(l.n) + (l.p ? ' · ' + esc(l.p) : '') + '</button>' : '<span class="anAcChip anTgOff" title="' + (g.prec === 'fuera' ? 'fuera de Canarias' : 'sin localizar: ' + (g.nota || '')) + '">' + (l.res ? '🏠 ' : '') + esc(l.n) + (l.p ? ' · ' + esc(l.p) : '') + '</span>'; }).join(' ') + '</div>';
    if ((d.tgRel || []).length) h += '<div class="anTgSec"><b>En los testamentos de guanches</b><br>' + d.tgRel.map((n) => '<button type="button" class="anAcChip" data-tg-go="' + n + '">⚱️ doc. ' + n + '</button>').join(' ') + '</div>';
    if ((d.cruces || []).length) {
      h += '<div class="anTgSec"><b>¿Aparece en otras fuentes?</b> <small>(propuestas, con su grado de confianza)</small>';
      h += d.cruces.map((c) => { const at = c.t === 'data' ? 'data-dt-go' : c.t === 'testamento' ? 'data-tg-go' : 'data-ac-go'; const ic = c.t === 'data' ? '📜 data ' : c.t === 'testamento' ? '⚱️ testamento ' : '🏛️ '; return '<div class="anTgCruce c-' + (c.conf === 'segura' ? 's' : 'p') + '"><button type="button" class="anAcChip" ' + at + '="' + esc(c.id) + '">' + ic + esc(c.id) + '</button> ' + esc(String(c.f || '').slice(0, 4)) + ' · <b>' + esc(c.quien) + '</b> · ' + esc(CONF[c.conf] || c.conf) + ' <small>(' + esc(c.razon) + ')</small>' + (c.nuevo ? ' <span class="anTgNuevo">✚ guanche que la data no señala</span>' : '') + '</div>'; }).join('');
      h += '</div>';
    }
    h += '<small class="anTgSrc">' + esc(Lb.escribano || '') + ', ' + esc(d.fol) + '. Edición: ' + esc(Lb.obra || '') + '.' + (d.pdf ? ' <a href="' + esc(d.pdf) + '" target="_blank" rel="noopener">Abrir en el PDF (pág. ' + d.pag + ') ↗</a>' : '') + '</small></div>';
    h += window.AnPersonas ? window.AnPersonas.deDoc('CON', d.id) : '';
    return h;
  }
  function goTo(id) {
    return load().then(() => {
      const d = DB.byN.get(String(id)); if (!d) return;
      const ck = $('conquistaCheck'); if (ck && !ck.checked) { ck.checked = true; initControls(); }
      if (!passes(d)) { soloNs = null; Object.assign(state, BLANK()); if (recPaso >= 0) { recSel = -1; recPaso = -1; renderRec(); } }
      sel = d.id; build();
      const box = $('conquistaDetalle'); if (box) { box.hidden = false; box.innerHTML = ficha(d); }
      W('open', 'conquistaFicha');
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
    const base = DB.docs.filter((d) => (!state.libro || d.libro === state.libro) && (!state.gente || d.gentes.includes(state.gente)) && (!d.an || (d.an >= state.desde && d.an <= state.hasta)));
    if (T) T.fillSelects($('conquistaFBloque'), $('conquistaFSub'), counts(base), state);
    $('conquistaFGente').value = state.gente; $('conquistaFQ').value = state.q;
    if ($('conquistaFLibro')) $('conquistaFLibro').value = state.libro;
    if ($('conquistaFTipo')) $('conquistaFTipo').value = state.tipo;
    $('conquistaFDesde').value = state.desde; $('conquistaFHasta').value = state.hasta;
  }
  function renderList() {
    const box = $('conquistaList'); if (!box) return;
    const L2 = lista().slice().sort((a, b) => (a.fecha || '9').localeCompare(b.fecha || '9') || a.n - b.n);
    $('conquistaCount').textContent = L2.length + ' de ' + DB.docs.length + ' episodios' + (soloNs ? ' (recorrido)' : '');
    let yr = null, h = '';
    L2.forEach((d) => { if (d.an !== yr) { yr = d.an; h += '<div class="anAcYr">' + (yr || 's. f.') + '</div>'; } h += '<button type="button" class="anAcItem' + (d.id === sel ? ' on' : '') + '" data-cq-go="' + esc(d.id) + '"><span style="background:' + COLOR + '"></span><b>' + esc(d.tipo) + '</b> · ' + esc(corto(d.resumen, 110)) + '</button>'; });
    box.innerHTML = h || '<small>Ningún episodio con estos filtros.</small>';
  }
  function renderChart() {
    const box = $('conquistaChart'); if (!box || !DB) return;
    const T = HT(); const docs = lista();
    let h = '<small>' + docs.length + ' episodios. Toca un tema para filtrar el mapa; vuelve a tocarlo para quitar el filtro.</small>';
    if (T) h += T.chartHTML(counts(docs), state, 'data-cq-bloque', 'data-cq-sub');
    const por = {}; docs.forEach((d) => { if (d.an) { const k = Math.floor(d.an / 10) * 10; por[k] = (por[k] || 0) + 1; } });
    const ks = Object.keys(por).map(Number).sort((a, b) => a - b); const mx = Math.max(1, ...ks.map((k) => por[k]));
    h += '<div class="anTgSec"><b>Episodios por décadas</b><div class="anTgYrs">' + ks.map((k) => '<div title="' + k + '-' + (k + 9) + ': ' + por[k] + '"><span style="height:' + (por[k] / mx) * 60 + 'px"></span><small>' + String(k).slice(2) + '</small></div>').join('') + '</div><small>Décadas de ' + (ks[0] || '') + ' a ' + ((ks[ks.length - 1] || 0) + 9) + '. Por islas:</small><div>' + Object.entries(docs.reduce((a, d) => { a[d.tipo] = (a[d.tipo] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([t, n]) => '<span class="anAcChip">' + esc(t) + ' · ' + n + '</span>').join(' ') + '</div></div>';
    box.innerHTML = h;
  }

  /* ---------- personas y linajes ---------- */
  function renderPersonas() {
    const box = $('conquistaPersonas'); if (!box || !DB) return;
    const q = nq(($('conquistaPQ') || {}).value || '');
    let h = '<div class="anTgSec"><button type="button" class="anAcChip" data-gp-abrir="' + esc(($('conquistaPQ') || {}).value || '') + '">🔗 Buscar en «Personas en las fuentes»</button> <small>las fichas que cruzan todas las fuentes</small></div>';
    if (!DB._per) { const m = new Map(); DB.docs.forEach((d) => d.personas.forEach((p) => { const k = nq(p.n); if (!m.has(k)) m.set(k, { n: p.n, d: [] }); m.get(k).d.push([d.id, p.r]); })); DB._per = Array.from(m.values()).sort((a, b) => b.d.length - a.d.length || a.n.localeCompare(b.n)); }
    const P = DB._per.filter((p) => !q || nq(p.n).includes(q)).slice(0, q ? 150 : 40);
    h += '<small>' + (q ? '' : 'Las personas que más aparecen en las crónicas (escribe para buscar entre las ' + DB._per.length + '):') + '</small>';
    h += P.map((p) => '<div class="anTgPer"><b>' + esc(p.n) + '</b> ' + p.d.map(([n, r]) => '<button type="button" class="anAcChip" data-cq-go="' + esc(n) + '" title="' + esc(r) + '">' + esc(n) + (r ? ' · ' + esc(corto(r, 34)) : '') + '</button>').join(' ') + '</div>').join('') || '<small>Nadie con ese nombre.</small>';
    box.innerHTML = h;
  }

  /* ---------- recorridos ---------- */
  function renderRec() {
    const box = $('conquistaRec'); if (!box || !DB) return;
    const R = DB.recorridos;
    if (recSel < 0 || recPaso < 0) {
      box.innerHTML = '<div class="anAcRecIntro">Recorridos por la conquista, isla a isla y fuente a fuente. Cada paso muestra en el mapa solo sus episodios.</div>' + R.map((r, i) => '<button type="button" class="anAcRecCard" data-cq-recsel="' + i + '"><b>' + r.icono + ' ' + esc(r.t) + '</b> <small>(' + esc(r.y) + ' · ' + r.pasos.length + ' pasos)</small><br>' + esc(r.intro) + '</button>').join('');
      return;
    }
    const r = R[recSel], P = r.pasos, p = P[recPaso];
    let h = '<div class="anAcRecNav"><button type="button" class="anAcChip" data-cq-rec="' + (recPaso - 1) + '"' + (recPaso ? '' : ' disabled') + '>◀</button> <b>' + r.icono + ' ' + esc(r.t) + ' · paso ' + (recPaso + 1) + ' de ' + P.length + '</b> <button type="button" class="anAcChip" data-cq-rec="' + (recPaso + 1) + '"' + (recPaso < P.length - 1 ? '' : ' disabled') + '>▶</button> <button type="button" class="anAcChip" data-cq-rec="fin">Salir</button></div>';
    h += '<div class="anAcRecT">' + esc(p.t) + ' <small>(' + esc(p.y) + ')</small></div><div class="anAcRecX">' + esc(p.x) + '</div>';
    h += '<div class="anAcRecL"><small><b>Los episodios de este paso</b> (toca uno para leer la ficha):</small>' + p.ids.map((n) => DB.byN.get(n)).filter(Boolean).map((d) => '<button type="button" class="anAcItem" data-cq-go="' + esc(d.id) + '"><span style="background:' + COLOR + '"></span><b>' + esc(d.id) + '</b> · ' + esc(d.fechaTxt) + ' · ' + esc(d.titulo) + '</button>').join('') + ((p.acu || []).length ? '<small><b>En las actas:</b></small> ' + p.acu.map((id) => '<button type="button" class="anAcChip" data-ac-go="' + esc(id) + '">🏛️ ' + esc(id) + '</button>').join(' ') : '') + ((p.otros || []).length ? '<small><b>En otras capas</b> (toca para abrirlo en su capa):</small>' + p.otros.map((o) => { const at = o.t === 'data' ? 'data-dt-go' : o.t === 'testamento' ? 'data-tg-go' : 'data-ac-go'; const ic = o.t === 'data' ? '📜 Data ' : o.t === 'testamento' ? '⚱️ Testamento ' : '🏛️ Acta '; return '<button type="button" class="anAcItem" ' + at + '="' + esc(o.id) + '"><b>' + ic + esc(o.id) + '</b> · ' + esc(String(o.f || '').slice(0, 4)) + ' · ' + esc(corto(o.r || '', 110)) + '</button>'; }).join('') : '') + '</div>';
    h += '<div class="anAcRecDots">' + P.map((x, i) => '<button type="button" title="' + esc(x.t) + '" class="anAcRecDot' + (i === recPaso ? ' on' : '') + '" data-cq-rec="' + i + '"></button>').join('') + '</div>';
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
    if (controls || !$('conquistaFBloque')) return;
    controls = true;
    const g = $('conquistaFGente'); g.innerHTML = '<option value="">Gentes: cualquiera</option>' + Object.keys(GENTES).map((k) => '<option value="' + k + '">' + GENTES[k] + ' (' + DB.docs.filter((d) => d.gentes.includes(k)).length + ')</option>').join('');
    const lb = $('conquistaFLibro'); if (lb) { lb.innerHTML = '<option value="">Fuente: todas</option>' + DB.meta.libros.map((l) => '<option value="' + esc(l.id) + '">' + esc(l.escribano + ' (' + l.años + ') · ' + DB.docs.filter((d) => d.libro === l.id).length + ' episodios') + '</option>').join(''); lb.addEventListener('change', (e) => { state.libro = e.target.value; soloNs = null; build(); }); }
    const tp = $('conquistaFTipo'); if (tp) { const c = {}; DB.docs.forEach((d) => { c[d.tipo] = (c[d.tipo] || 0) + 1; }); tp.innerHTML = '<option value="">Isla: todas</option>' + Object.keys(c).sort().map((t) => '<option value="' + esc(t) + '">' + esc(t) + ' (' + c[t] + ')</option>').join(''); tp.addEventListener('change', (e) => { state.tipo = e.target.value; soloNs = null; build(); }); }
    $('conquistaFBloque').addEventListener('change', (e) => { state.bloque = e.target.value; state.sub = ''; soloNs = null; build(); });
    $('conquistaFSub').addEventListener('change', (e) => { state.sub = e.target.value; soloNs = null; build(); });
    g.addEventListener('change', (e) => { state.gente = e.target.value; soloNs = null; build(); });
    let tq = null; $('conquistaFQ').addEventListener('input', (e) => { clearTimeout(tq); tq = setTimeout(() => { state.q = e.target.value; soloNs = null; build(); }, 250); });
    $('conquistaFDesde').addEventListener('change', (e) => { state.desde = +e.target.value || 1300; soloNs = null; build(); });
    $('conquistaFHasta').addEventListener('change', (e) => { state.hasta = +e.target.value || 1600; soloNs = null; build(); });
    $('conquistaFReset').addEventListener('click', () => { Object.assign(state, BLANK()); soloNs = null; recSel = -1; recPaso = -1; renderRec(); build(); });
    const pq = $('conquistaPQ'); if (pq) pq.addEventListener('input', renderPersonas);
    
    renderRec(); renderPersonas();
  }

  function init() {
    const ck = $('conquistaCheck'); if (!ck) return;
    ck.addEventListener('change', (e) => {
      if (e.target.checked) {
        $('conquistaStatus').textContent = 'Cargando los episodios…';
        load().then(() => { initControls(); build(); $('conquistaStatus').textContent = DB.docs.length + ' episodios · ' + DB.meta.libros.map((l) => l.escribano + ' (' + l.años + ')').join(', '); if (!(window.AnWin && ['conquistaBuscar', 'conquistaRecorridos', 'conquistaGrafico', 'conquistaPersonasW'].some((w) => window.AnWin.isOpen(w)))) W('open', 'conquistaBuscar'); try { map.fitBounds([[27.6, -18.2], [29.3, -13.3]]); } catch (er) { } })
          .catch((er) => { $('conquistaStatus').textContent = 'No se pudieron cargar los episodios (' + er.message + ').'; e.target.checked = false; });
      } else { if (layer) map.removeLayer(layer); W('closeGroup', 'conquista'); }
    });
    document.addEventListener('click', (e) => {
      const t = e.target.closest ? e.target : null; if (!t) return;
      const go = t.closest('[data-cq-go]'); if (go) { e.preventDefault(); goTo(go.dataset.cqGo); return; }
      const lg = t.closest('[data-cq-lugar]'); if (lg) { e.preventDefault(); const k = lg.dataset.cqLugar; layer && layer.eachLayer((m) => { if (m._cqK === k) { map.setView(m.getLatLng(), Math.max(map.getZoom(), 13)); setTimeout(() => m.openPopup(), 300); } }); return; }
      const rs = t.closest('[data-cq-recsel]'); if (rs) { e.preventDefault(); recStart(rs.dataset.cqRecsel); return; }
      const rc = t.closest('[data-cq-rec]'); if (rc) { e.preventDefault(); recGo(rc.dataset.cqRec); return; }
      const tb = t.closest('[data-cq-bloque]'); if (tb) { e.preventDefault(); state.bloque = state.bloque === tb.dataset.cqBloque ? '' : tb.dataset.cqBloque; state.sub = ''; soloNs = null; build(); return; }
      const ts = t.closest('[data-cq-sub]'); if (ts) { e.preventDefault(); state.sub = state.sub === ts.dataset.cqSub ? '' : ts.dataset.cqSub; soloNs = null; build(); return; }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.__anambroConquista = { load, goTo, recStart, recGo, state, data: () => DB, layer: () => layer };
})();
