/* ANAMBRO · Glosario de términos de las fuentes
   Marca en las fichas (ventanas de documentos, fichas del mapa y fichas de personas) los términos del glosario;
   al tocarlos se ve la definición. La ventana «Glosario» los reúne todos con buscador y ejemplos. */
(function () {
  'use strict';
  if (window.__anambroGlosario) return; window.__anambroGlosario = true;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const URL_G = 'glosario.json?v=' + (window.ANV || '20261217k');
  const CONT = '.leaflet-popup-content, #acuerdosDetalle, #conquistaDetalle, #documentosDetalle, #protocolosDetalle, #testamentosDetalle, #personasLista';
  const SKIP = 'a, button, input, select, textarea, summary, script, style, .anGl, .anGlTip, label, h1, h2, .anHtChip, .anAcTemas, .anDtTemas, .anAcTag';
  let DB = null, RX = null, FORM = new Map(), busy = false, tip = null;

  function load() {
    if (DB) return Promise.resolve(DB);
    return fetch(URL_G).then((r) => r.json()).then((j) => {
      DB = j;
      const pats = [];
      j.terms.forEach((t, k) => { t.k = k; if (!t.m) return; t.f.forEach((f) => { pats.push(f); }); });
      pats.sort((a, b) => b.length - a.length);
      RX = new RegExp('(?<![\\p{L}\\p{N}])(' + pats.join('|') + ')(?![\\p{L}\\p{N}])', 'giu');
      // para saber a qué término pertenece cada coincidencia
      j.terms.forEach((t) => { if (t.m) t._rx = new RegExp('^(?:' + t.f.join('|') + ')$', 'iu'); });
      return DB;
    });
  }
  const termOf = (s) => { const k = s.toLowerCase(); if (FORM.has(k)) return FORM.get(k); const t = DB.terms.find((x) => x.m && x._rx.test(s)); FORM.set(k, t); return t; };

  function blockOf(node, cont) {
    if (cont.id === 'personasLista') return node.parentElement && node.parentElement.closest('details') || cont;
    return cont;
  }
  function marcar(cont) {
    if (!RX) return;
    const walker = document.createTreeWalker(cont, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => {
        if (!n.nodeValue || n.nodeValue.length < 3) return NodeFilter.FILTER_REJECT;
        const p = n.parentElement; if (!p || p.closest(SKIP)) return NodeFilter.FILTER_REJECT;
        if (cont.id === 'personasLista') { const d = p.closest('details'); if (!d || !d.open) return NodeFilter.FILTER_REJECT; }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = []; let n; while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach((node) => {
      const blk = blockOf(node, cont); const done = blk.__anGl || (blk.__anGl = new Set());
      const s = node.nodeValue; RX.lastIndex = 0; let m, last = 0, frag = null;
      while ((m = RX.exec(s))) {
        const t = termOf(m[1]); if (!t || done.has(t.k)) continue;
        done.add(t.k);
        if (!frag) frag = document.createDocumentFragment();
        frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        const sp = document.createElement('span'); sp.className = 'anGl'; sp.dataset.gl = t.k; sp.tabIndex = 0; sp.textContent = m[1]; sp.title = 'Glosario: ' + t.t;
        frag.appendChild(sp); last = m.index + m[1].length;
      }
      if (frag) { frag.appendChild(document.createTextNode(s.slice(last))); node.parentNode.replaceChild(frag, node); }
    });
  }
  let pend = new Set(), timer = null;
  function flush() {
    timer = null; if (!DB) { load().then(flush); return; }
    busy = true; try { pend.forEach((c) => { if (document.contains(c)) marcar(c); }); } catch (e) { } pend.clear(); busy = false;
  }
  function observe() {
    new MutationObserver((ms) => {
      if (busy) return;
      for (const m of ms) {
        const el = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (!el || !el.closest) continue;
        if (el.closest('.anGlTip, #glosarioW')) continue;
        const c = el.closest(CONT) || (el.querySelectorAll && el.querySelector(CONT)); if (!c) continue;
        if (el.closest(CONT)) pend.add(el.closest(CONT)); else el.querySelectorAll(CONT).forEach((x) => pend.add(x));
      }
      if (pend.size && !timer) timer = setTimeout(flush, 120);
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'hidden'] });
  }

  /* ---------- ventanita con la definición ---------- */
  const GO = { ac: 'data-ac-go', dt: 'data-dt-go', pn: 'data-pn-go', tg: 'data-tg-go', do: 'data-do-go' };
  const FU = { ac: '🏛️ Acta', dt: '📜 Data', pn: '✒️ Protocolo', tg: '⚱️ Testamento', do: '⚖️ Documento' };
  function exHTML(t, max) {
    return (t.ex || []).slice(0, max).map((e) => '<div class="anGlEx"><button type="button" class="anAcChip" ' + GO[e.a] + '="' + esc(e.i) + '">' + FU[e.a] + ' ' + esc(e.i) + (e.f ? ' · ' + esc(e.f) : '') + '</button> <span>' + esc(e.s) + '</span></div>').join('');
  }
  function showTip(sp) {
    const t = DB.terms[+sp.dataset.gl]; if (!t) return;
    hideTip();
    tip = document.createElement('div'); tip.className = 'anGlTip';
    tip.innerHTML = '<button type="button" class="anGlX" aria-label="Cerrar">×</button><b>' + esc(t.t) + '</b> <small>· ' + esc(t.c) + '</small><p>' + esc(t.d) + '</p>' + (t.ex && t.ex.length ? '<small class="anGlExT">Ejemplo en las fuentes:</small>' + exHTML(t, 1) : '') + '<button type="button" class="anGlAll" data-gl-ver="' + t.k + '">📖 Ver en el glosario</button>';
    document.body.appendChild(tip);
    const r = sp.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, tw = Math.min(340, W - 16);
    tip.style.width = tw + 'px';
    let x = Math.min(Math.max(8, r.left), W - tw - 8), y = r.bottom + 6;
    const th = tip.offsetHeight; if (y + th > H - 8) y = Math.max(8, r.top - th - 6);
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function hideTip() { if (tip) { tip.remove(); tip = null; } }

  /* ---------- ventana del glosario ---------- */
  let built = false;
  function buildWin() {
    const body = $('glosarioBody'); if (!body || !DB) return;
    if (!built) {
      const sel = $('glosarioCat'); sel.innerHTML = '<option value="">Todas las categorías</option>' + DB.meta.cats.map((c) => '<option>' + esc(c) + '</option>').join('');
      $('glosarioQ').addEventListener('input', renderWin); sel.addEventListener('change', renderWin);
      built = true;
    }
    renderWin();
  }
  const nn = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function renderWin(focusK) {
    const q = nn($('glosarioQ').value.trim()), c = $('glosarioCat').value;
    const L = DB.terms.filter((t) => (!c || t.c === c) && (!q || nn(t.t + ' ' + t.f.join(' ') + ' ' + t.d).includes(q))).sort((a, b) => nn(a.t).localeCompare(nn(b.t)));
    $('glosarioBody').innerHTML = '<small class="anGlNota">' + esc(DB.meta.nota) + ' ' + L.length + ' términos.</small>' + L.map((t) => '<details class="anGlItem" id="anGl_' + t.k + '"' + (focusK === t.k ? ' open' : '') + '><summary><b>' + esc(t.t) + '</b> <small>· ' + esc(t.c) + (t.n ? ' · en ' + t.n + ' documentos' : '') + '</small></summary><p>' + esc(t.d) + '</p>' + exHTML(t, 2) + '</details>').join('');
    if (focusK != null) { const e = $('anGl_' + focusK); if (e) e.scrollIntoView({ block: 'start' }); }
  }
  function openWin(k) {
    load().then(() => {
      if (window.AnWin) window.AnWin.open('glosarioW', { restore: true });
      buildWin();
      if (k != null) { $('glosarioQ').value = ''; $('glosarioCat').value = ''; renderWin(+k); }
    });
  }
  window.AnGlosario = { abrir: openWin, marcar: (el) => load().then(() => marcar(el)) };

  document.addEventListener('click', (e) => {
    const t = e.target; if (!t.closest) return;
    const sp = t.closest('.anGl'); if (sp) { e.preventDefault(); e.stopPropagation(); load().then(() => showTip(sp)); return; }
    const v = t.closest('[data-gl-ver]'); if (v) { e.preventDefault(); const k = v.dataset.glVer; hideTip(); openWin(k); return; }
    if (t.closest('.anGlX')) { hideTip(); return; }
    if (tip && !t.closest('.anGlTip')) hideTip();
    if (t.closest('.anGlTip [data-ac-go],.anGlTip [data-dt-go],.anGlTip [data-pn-go],.anGlTip [data-tg-go],.anGlTip [data-do-go]')) setTimeout(hideTip, 50);
  }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('anGl')) { e.preventDefault(); load().then(() => showTip(e.target)); } });
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-anwin-open="glosarioW"]'); if (b) setTimeout(() => load().then(buildWin), 30); });

  const css = document.createElement('style');
  css.textContent = `
  .anGl{border-bottom:1.5px dotted #8a6d1f;cursor:help;text-decoration:none}
  .anGl:hover,.anGl:focus{background:#fff3c4;outline:none}
  .anGlTip{position:fixed;z-index:3000;background:#fffdf5;border:1px solid #c9b77a;border-radius:9px;box-shadow:0 8px 24px #0004;padding:9px 11px 8px;font-size:13px;line-height:1.4;color:#1d2a35}
  .anGlTip p{margin:5px 0 6px}
  .anGlX{position:absolute;right:5px;top:3px;border:0;background:none;font-size:18px;cursor:pointer;color:#555}
  .anGlAll{margin-top:6px;font-size:12px;border:1px solid #17324d;border-radius:12px;background:#fff;color:#17324d;padding:2px 9px;cursor:pointer}
  .anGlEx{font-size:12px;margin:3px 0;color:#38474f} .anGlEx span{font-style:italic}
  .anGlExT{color:#6b5a22}
  .anGlItem{border-bottom:1px solid #e4e8eb;padding:4px 0} .anGlItem summary{cursor:pointer} .anGlItem p{margin:4px 0 5px}
  .anGlNota{display:block;color:#56636b;margin:2px 0 6px}
  `;
  document.head.appendChild(css);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', observe); else observe();
  load().catch(() => { });
})();
