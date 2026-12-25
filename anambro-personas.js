/* ANAMBRO · Personas en todas las fuentes: una ficha por persona con sus menciones en actas, datas, testamentos, protocolos y demás fuentes.
   Funciona como capa propia (ventana «Personas en las fuentes») y además añade a cada ficha de documento la lista de personas que nombra. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nq = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/v/g, 'b').replace(/y/g, 'i').replace(/\bh/g, '').trim();
  const nqp = (s) => nq(s).replace(/\bpero\b/g, 'pedro').replace(/\bernando\b/g, 'fernando').replace(/\bernandez\b/g, 'fernandez');
  const corto = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  const W = (f, ...a) => { try { if (window.AnWin) return window.AnWin[f](...a); } catch (e) { } };
  let GP = null, loading = null; const esperan = []; let byDoc = null, byId = null;
  function load(cb) {
    if (GP) { if (cb) cb(); return; }
    if (cb) esperan.push(cb);
    if (loading) return;
    loading = fetch('personas-fuentes.json?v=' + (window.ANV || '20261224z')).then((r) => r.json()).then((j) => {
      byDoc = new Map(); byId = new Map();
      j.personas.forEach((p) => {
        p._q = nqp(p.n + ' ' + (p.var || []).join(' '));
        const tit = p.n.split(',').slice(1).join(',');
        p._ori = ORIG.filter(([, re]) => re.test(nq(tit))).map(([k]) => k);
        if (p.gu && !p._ori.includes('guanche')) p._ori.push('guanche');
        p._ofi = nq((p.ofi || []).join(' ') + ' ' + tit);
        p._d = +String(p.desde || '0').slice(0, 4) || 0; p._h = +String(p.hasta || '0').slice(0, 4) || p._d;
        byId.set(p.id, p);
        p.m.forEach((m) => { const k = m.f + '|' + m.id; if (!byDoc.has(k)) byDoc.set(k, []); byDoc.get(k).push([p, m.r]); });
      });
      GP = j; esperan.splice(0).forEach((f) => { try { f(); } catch (e) { console.error("AnPersonas", e); } });
    }).catch(() => { loading = null; });
  }
  const ORIG = [['guanche', /\bguanch/], ['canario', /\bcanari[oa]/], ['gomero', /\bgomer[oa]/], ['herreño', /\berren[oa]/], ['majorero', /\bmajorer[oa]|\bde fuerteventura/], ['negro o prieto', /\bnegr[oa]|\bprieto|\bloro\b|\bmulat/], ['morisco o berberisco', /\bmorisc|\bberberisc|\bmor[oa]\b|\balarbe/], ['esclavo', /\besclav/], ['horro', /\borr[oa]s?\b|\bliberto/], ['portugués', /\bportugue/], ['genovés, italiano', /\bgenob|\bgenov|\bital|\bflorentin|\bsaones|\bmilanes|\bpiamontes/], ['flamenco, francés, otros', /\bflamen|\bfrances|\bingles|\bbretón|\baleman|\bbiscain|\bbizcain|\bcatalan|\bbalencian/]];
  const FUE = {
    ACU: ['🏛️', 'data-ac-go', 'Actas del Cabildo'], DAT: ['📜', 'data-dt-go', 'Datas'], TES: ['⚱️', 'data-tg-go', 'Testamentos'], PRO: ['✒️', 'data-pn-go', 'Protocolos'],
    DOC: ['⚖️', 'data-do-go', 'Procesos y otros documentos'],
    CON: ['⚔️', 'data-cq-go', 'Conquista de Canarias'],
    FV: ['🏜️', 'data-fv-go', 'Acuerdos del Cabildo de Fuerteventura']
  };
  const fu = (f) => FUE[f] || ['📄', 'data-x-go', f];
  const CERT = {
    'revisada': ['✔', 'Ficha revisada: homónimos separados leyendo cada documento.', '#2e7d32'],
    'revisada (probable)': ['✔?', 'Ficha revisada: los documentos no dan un rasgo que asegure que todas las menciones son de la misma persona, pero nada indica lo contrario.', '#558b2f'],
    'separada por sus rasgos': ['◐', 'Separada de sus homónimos porque los documentos le dan el mismo oficio, origen, vecindad o parentesco; sin revisar a mano.', '#1565c0'],
    'agrupada por el nombre': ['≈', 'Mismo nombre y apellido poco corriente: probablemente una sola persona, sin revisar.', '#8a5a2b'],
    'sin identificar': ['?', 'Menciones de un nombre corriente en que el documento no da ningún rasgo: pueden ser de cualquiera de las personas que se llamaban así.', '#9e9e9e'],
    'una mención': ['·', 'Una sola mención.', '#777']
  };
  const ORD = { 'revisada': 0, 'revisada (probable)': 0, 'separada por sus rasgos': 1, 'agrupada por el nombre': 1, 'una mención': 2, 'sin identificar': 3 };
  function etiq(m) {
    if (m.f === 'TES') return +m.id > 1000 ? 'doc. ' + 'cgh'[Math.floor(+m.id / 1000) - 1] + (+m.id % 1000) : 'doc. ' + esc(m.id);
    return esc(m.id);
  }
  function ficha(p, abierta) {
    const c = CERT[p.certeza] || ['', '', '#777'];
    const cuenta = p.fuentes.map((f) => fu(f)[0] + ' ' + p.m.filter((m) => m.f === f).length).join(' · ');
    let h = '<details class="anTgLin anGpFicha" id="gp-' + esc(p.id) + '" style="border-left-color:' + c[2] + '"' + (abierta ? ' open' : '') + '><summary><b>' + esc(p.n) + '</b> <small>' + (p.desde ? esc(p.desde === p.hasta ? p.desde : p.desde + '-' + p.hasta) + ' · ' : '') + cuenta + '</small> <span class="anGpCert" title="' + esc(c[1]) + '">' + c[0] + ' ' + esc(p.certeza) + '</span></summary>';
    if (p.certeza !== 'revisada') h += '<small>' + esc(c[1]) + '</small>';
    if ((p.var || []).length) h += '<div><small>También escrito: ' + p.var.map(esc).join(', ') + '</small></div>';
    if ((p.ofi || []).length && p.certeza !== 'revisada') h += '<div><small>Oficios y cargos que dan los documentos: ' + p.ofi.map(esc).join(', ') + '</small></div>';
    if (p.m.length >= 4) h += '<div><button type="button" class="anWinOpenBtn" data-rc-vida="' + esc(p.id) + '">🧭 Su vida, paso a paso en el mapa</button></div>';
    if (p.nota) h += '<div class="anGpNota">' + esc(p.nota) + '</div>';
    if (p.bio) h += '<div class="anGpNota anGpBio">' + esc(p.bio) + '</div>';
    h += '<ul class="anGpMen">' + p.m.map((m) => { const F = fu(m.f); return '<li><button type="button" class="anAcChip" ' + F[1] + '="' + esc(m.id) + '" title="Abrir en ' + F[2] + '">' + F[0] + ' ' + etiq(m) + '</button> <small>' + esc(m.fe || 's. f.') + '</small> <b>' + esc(m.r || '') + '</b><br><small>' + esc(m.res || (GP && GP.docres ? GP.docres[m.f + '|' + m.id] || '' : '')) + '</small></li>'; }).join('') + '</ul></details>';
    return h;
  }
  /* Sección compacta usada antes dentro de las capas (se mantiene por compatibilidad). */
  function html(q, soloGu, redibujar) {
    if (!GP) { load(redibujar); return '<div class="anTgSec"><small>Cargando el catálogo de personas…</small></div>'; }
    q = nqp(q);
    let P = GP.personas.filter((p) => !soloGu || p.gu);
    P = q ? P.filter((p) => p._q.includes(q)).sort((a, b) => (ORD[a.certeza] - ORD[b.certeza]) || (b.m.length - a.m.length)) : P.filter((p) => p.certeza.startsWith('revisada'));
    return '<div class="anTgSec"><b>🔗 Personas en todas las fuentes</b>' + P.slice(0, 60).map((p) => ficha(p, q && P.length <= 2)).join('') + '</div>';
  }
  /* Personas que nombra un documento concreto (se añade al final de cada ficha de documento). */
  function deDoc(f, id) {
    if (!GP) { load(); return ''; }
    const L = byDoc.get(f + '|' + id); if (!L || !L.length) return '';
    return '<div class="anTgSec anGpDoc"><b>👥 Personas de este documento</b> <small>(toca para ver su ficha en todas las fuentes)</small><br>' + L.map(([p, r]) => '<button type="button" class="anAcChip" data-gp-go="' + esc(p.id) + '" title="' + esc((CERT[p.certeza] || [''])[0] + ' ' + p.certeza) + '">' + esc(corto(p.n, 48)) + (r ? ' <small>· ' + esc(corto(r, 30)) + '</small>' : '') + '</button>').join(' ') + '</div>';
  }

  /* ---------- ventana propia ---------- */
  const st = { q: '', fuente: '', cert: '', ori: '', ofi: '', desde: 1490, hasta: 1800, varias: false, foco: '' };
  let ctrls = false;
  function initControls() {
    if (ctrls || !GP || !$('personasLista')) return; ctrls = true;
    const fs = $('personasFFuente'); const usadas = [...new Set(GP.personas.flatMap((p) => p.fuentes))];
    Object.keys(FUE).filter((k) => usadas.includes(k)).concat(usadas.filter((k) => !FUE[k])).forEach((k) => { const o = document.createElement('option'); o.value = k; o.textContent = fu(k)[0] + ' ' + fu(k)[2] + ' (' + GP.personas.filter((p) => p.fuentes.includes(k)).length + ')'; fs.appendChild(o); });
    const os = $('personasFOrigen'); ORIG.forEach(([k]) => { const n = GP.personas.filter((p) => p._ori.includes(k)).length; if (!n) return; const o = document.createElement('option'); o.value = k; o.textContent = k + ' (' + n + ')'; os.appendChild(o); });
    const yrs = GP.personas.map((p) => p._d).filter(Boolean); const mn = Math.min(...yrs), mx = Math.max(...GP.personas.map((p) => p._h));
    st.desde = mn; st.hasta = mx; $('personasFDesde').value = mn; $('personasFHasta').value = mx;
    const on = (id, ev, k, f) => $(id).addEventListener(ev, (e) => { st[k] = f ? f(e.target) : e.target.value; st.foco = ''; render(); });
    on('personasQ', 'input', 'q'); on('personasFFuente', 'change', 'fuente'); on('personasFCert', 'change', 'cert'); on('personasFOrigen', 'change', 'ori'); on('personasFOfi', 'input', 'ofi');
    on('personasFDesde', 'change', 'desde', (t) => +t.value || mn); on('personasFHasta', 'change', 'hasta', (t) => +t.value || mx); on('personasFVarias', 'change', 'varias', (t) => t.checked);
    $('personasFReset').addEventListener('click', () => { Object.assign(st, { q: '', fuente: '', cert: '', ori: '', ofi: '', desde: mn, hasta: mx, varias: false, foco: '' }); ['personasQ', 'personasFOfi'].forEach((i) => { $(i).value = ''; }); ['personasFFuente', 'personasFCert', 'personasFOrigen'].forEach((i) => { $(i).value = ''; }); $('personasFDesde').value = mn; $('personasFHasta').value = mx; $('personasFVarias').checked = false; render(); });
  }
  function filtra() {
    const q = nqp(st.q), of = nq(st.ofi);
    return GP.personas.filter((p) => (!q || p._q.includes(q)) && (!st.fuente || p.fuentes.includes(st.fuente)) &&
      (!st.cert || (st.cert === 'rev' ? p.certeza.startsWith('revisada') : p.certeza === st.cert)) && (!st.ori || p._ori.includes(st.ori)) &&
      (!of || p._ofi.includes(of)) && (!p._d || (p._h >= st.desde && p._d <= st.hasta)) && (!st.varias || p.fuentes.length > 1));
  }
  function render() {
    const box = $('personasLista'); if (!box) return;
    if (!GP) { box.innerHTML = '<small>Cargando el catálogo de personas…</small>'; load(() => { initControls(); render(); }); return; }
    initControls();
    if (st.foco && byId.has(st.foco)) {
      const p = byId.get(st.foco);
      $('personasCount').textContent = '';
      box.innerHTML = '<button type="button" class="anAcChip" data-gp-volver>← Volver a la lista</button>' + ficha(p, true);
      return;
    }
    const filtros = st.q || st.fuente || st.cert || st.ori || st.ofi || st.varias;
    let P = filtra();
    if (!filtros) P = P.filter((p) => p.certeza.startsWith('revisada'));
    P.sort((a, b) => (ORD[a.certeza] - ORD[b.certeza]) || (b.fuentes.length - a.fuentes.length) || (b.m.length - a.m.length) || a.n.localeCompare(b.n, 'es'));
    const tope = filtros ? 120 : 200;
    $('personasCount').textContent = (filtros ? P.length + ' fichas' : 'Fichas revisadas: ' + P.length + ' · escribe un nombre o usa los filtros para buscar entre las ' + GP.personas.length) + (P.length > tope ? ' · se muestran ' + tope : '') + '.';
    box.innerHTML = '<small>' + esc(GP.meta.nota) + '</small>' + (P.length ? P.slice(0, tope).map((p) => ficha(p, filtros && P.length <= 2)).join('') : '<small> Ninguna ficha con esos filtros.</small>');
  }
  function abrir(opts) {
    opts = opts || {};
    const blk = $('personasBlock'); if (blk) blk.open = true;
    if (opts.q != null) { st.q = opts.q; st.foco = ''; if ($('personasQ')) $('personasQ').value = opts.q; }
    if (opts.id) st.foco = opts.id;
    W('open', 'personasW', { restore: true });
    render();
  }
  function init() {
    document.addEventListener('click', (e) => {
      const t = e.target && e.target.closest ? e.target : null; if (!t) return;
      const g = t.closest('[data-gp-go]'); if (g) { e.preventDefault(); abrir({ id: g.dataset.gpGo }); return; }
      const a = t.closest('[data-gp-abrir]'); if (a) { e.preventDefault(); abrir({ q: a.dataset.gpAbrir || '' }); return; }
      const v = t.closest('[data-gp-volver]'); if (v) { e.preventDefault(); st.foco = ''; render(); return; }
    });
    /* La ventana se rellena al abrirla; el catálogo se precarga en cuanto se activa cualquier capa histórica, para que las fichas de documento muestren sus personas. */
    const obs = () => { const w = document.querySelector('[data-anwin="personasW"]'); if (w && !w.hidden && w.offsetParent !== null) render(); };
    document.addEventListener('click', (e) => { if (e.target && e.target.closest && e.target.closest('[data-anwin-btns="personas"]')) setTimeout(() => render(), 60); }, true);
    ['acuerdosCheck', 'datasTenerifeCheck', 'testamentosCheck', 'protocolosCheck', 'documentosCheck'].forEach((id) => { const c = $(id); if (c) c.addEventListener('change', () => { if (c.checked) load(); }); });
    setTimeout(obs, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.AnPersonas = { html, load, deDoc, abrir, ficha: (id) => (byId && byId.get(id) ? ficha(byId.get(id), true) : ''), persona: (id) => byId && byId.get(id), todas: () => (GP ? GP.personas : []), docres: (k) => (GP && GP.docres ? GP.docres[k] || '' : '') };
})();
