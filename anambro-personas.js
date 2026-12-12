/* ANAMBRO · Personas en todas las fuentes: una ficha por persona con sus menciones en actas, datas, testamentos y protocolos. */
(function () {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nq = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/v/g, 'b').replace(/y/g, 'i').replace(/\bh/g, '').trim();
  const corto = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  let GP = null, loading = null; const esperan = [];
  function load(cb) {
    if (GP) return cb && cb();
    if (cb) esperan.push(cb);
    if (loading) return;
    loading = fetch('personas-fuentes.json?v=20261212ze').then((r) => r.json()).then((j) => {
      j.personas.forEach((p) => { p._q = nq(p.n + ' ' + (p.var || []).join(' ')).replace(/\bpero\b/g, 'pedro').replace(/\bernando\b/g, 'fernando').replace(/\bernandez\b/g, 'fernandez'); });
      GP = j; esperan.splice(0).forEach((f) => f());
    }).catch(() => { loading = null; });
  }
  const FUE = { ACU: ['🏛️', 'data-ac-go', 'Actas'], DAT: ['📜', 'data-dt-go', 'Datas'], TES: ['✝️', 'data-tg-go', 'Testamentos'], PRO: ['🖋️', 'data-pn-go', 'Protocolos'] };
  const CERT = {
    'revisada': ['✔', 'Ficha revisada: homónimos separados leyendo cada documento.', '#2e7d32'],
    'agrupada por el nombre': ['≈', 'Mismo nombre y apellido poco corriente: probablemente una sola persona, sin revisar.', '#8a5a2b'],
    'revisada (probable)': ['✔?', 'Ficha revisada: los documentos no dan un rasgo que asegure que todas las menciones son de la misma persona, pero nada indica lo contrario.', '#558b2f'],
    'separada por sus rasgos': ['◐', 'Separada de sus homónimos porque los documentos le dan el mismo oficio, origen, vecindad o parentesco; sin revisar a mano.', '#1565c0'],
    'sin identificar': ['?', 'Menciones de un nombre corriente en que el documento no da ningún rasgo: pueden ser de cualquiera de las personas que se llamaban así.', '#9e9e9e'],
    'una mención': ['·', 'Una sola mención.', '#777']
  };
  function ficha(p, abierta) {
    const c = CERT[p.certeza] || ['', '', '#777'];
    const cuenta = p.fuentes.map((f) => FUE[f][0] + ' ' + p.m.filter((m) => m.f === f).length).join(' · ');
    let h = '<details class="anTgLin anGpFicha" style="border-left-color:' + c[2] + '"' + (abierta ? ' open' : '') + '><summary><b>' + esc(p.n) + '</b> <small>' + (p.desde ? esc(p.desde === p.hasta ? p.desde : p.desde + '-' + p.hasta) + ' · ' : '') + cuenta + '</small> <span class="anGpCert" title="' + esc(c[1]) + '">' + c[0] + ' ' + esc(p.certeza) + '</span></summary>';
    if (p.certeza !== 'revisada') h += '<small>' + esc(c[1]) + '</small>';
    if ((p.var || []).length) h += '<div><small>También escrito: ' + p.var.map(esc).join(', ') + '</small></div>';
    if ((p.ofi || []).length && p.certeza !== 'revisada') h += '<div><small>Oficios y cargos que dan los documentos: ' + p.ofi.map(esc).join(', ') + '</small></div>';
    if (p.nota) h += '<div class="anGpNota">' + esc(p.nota) + '</div>';
    h += '<ul class="anGpMen">' + p.m.map((m) => { const F = FUE[m.f]; return '<li><button type="button" class="anAcChip" ' + F[1] + '="' + esc(m.id) + '" title="Abrir en ' + F[2] + '">' + F[0] + ' ' + (m.f === 'TES' ? (+m.id > 1000 ? 'doc. ' + 'cgh'[Math.floor(+m.id / 1000) - 1] + (+m.id % 1000) : 'doc. ' + esc(m.id)) : esc(m.id)) + '</button> <small>' + esc(m.fe || 's. f.') + '</small> <b>' + esc(m.r || '') + '</b><br><small>' + esc(corto(m.res || '', 150)) + '</small></li>'; }).join('') + '</ul></details>';
    return h;
  }
  /* Devuelve el HTML de la sección; si el catálogo aún no está cargado, lo carga y vuelve a llamar a «redibujar». */
  function html(q, soloGu, redibujar) {
    if (!GP) { load(redibujar); return '<div class="anTgSec"><small>Cargando el catálogo de personas…</small></div>'; }
    q = nq(q).replace(/\bpero\b/g, 'pedro').replace(/\bernando\b/g, 'fernando').replace(/\bernandez\b/g, 'fernandez');
    let P = GP.personas.filter((p) => !soloGu || p.gu);
    const ORD = { 'revisada': 0, 'revisada (probable)': 0, 'separada por sus rasgos': 1, 'agrupada por el nombre': 1, 'una mención': 2, 'sin identificar': 3 };
    P = q ? P.filter((p) => p._q.includes(q)).sort((a, b) => (ORD[a.certeza] - ORD[b.certeza]) || (b.m.length - a.m.length)) : P.filter((p) => p.certeza.startsWith('revisada'));
    const total = GP.personas.filter((p) => (!soloGu || p.gu) && p.certeza !== 'sin identificar').length;
    let h = '<div class="anTgSec"><b>🔗 Personas en todas las fuentes</b><br><small>' + esc(GP.meta.nota) + '</small>';
    h += P.length ? P.slice(0, q ? 60 : 400).map((p) => ficha(p, q && P.length <= 2)).join('') : '<small> Ninguna ficha con ese nombre.</small>';
    if (P.length > 60) h += '<small>…y ' + (P.length - 60) + ' fichas más: afina la búsqueda.</small>';
    h += q ? '' : '<small>Fichas revisadas. Escribe un nombre para buscar entre las ' + total + ' fichas' + (soloGu ? ' de guanches' : '') + '.</small>';
    return h + '</div>';
  }
  window.AnPersonas = { html, load };
})();
