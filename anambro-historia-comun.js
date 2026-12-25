/* ANAMBRO · Historia de Canarias: piezas comunes a todas sus capas
   (Acuerdos del Cabildo, datas del repartimiento, patrimonio y las que vengan).
   1) La jerarquía de temas: los mismos bloques, subtemas, orden, colores e iconos en todas las capas.
   2) Las ventanas flotantes: se abren encima del mapa, se arrastran, cambian de tamaño, se minimizan
      y recuerdan dónde las dejaste. En pantallas estrechas salen como hoja desde abajo.
   Este archivo lo genera el mismo programa que asigna los temas: no editar la jerarquía a mano aquí. */
(function () {
  'use strict';
  if (window.AnHist) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- 1. Jerarquía común de temas ---------- */
  const BLOQUES = [{"b": "Agricultura", "c": "#c2a31a", "i": "🌾", "s": ["cereal y pan", "vino y viñas", "azúcar e ingenios", "huertas y frutas", "repartos y tierras", "molinos y atahonas", "plagas y fuegos de rastrojos", "arrendamientos de tierras", "cañaverales y partidos de cañas"]}, {"b": "Ganadería", "c": "#6c9a2e", "i": "🐐", "s": ["dehesas y pastos", "tiña y enfermedades del ganado", "perros salvajes y alimañas", "ganado guanil y apañadas", "marcas y mesta", "colmenas, miel y cera", "bueyes y yuntas de arada", "caballos, mulas y bestias de carga", "cabras y cabrillas a renta", "ovejas y carneros", "cerdos y puercos", "vacas y ganado vacuno"]}, {"b": "Montes", "c": "#1f6b3a", "i": "🌲", "s": ["pinos y madera", "pez y brea", "leña y carbón", "incendios", "montes y su guarda"]}, {"b": "Comercio y puertos", "c": "#2b5fa8", "i": "⚓", "s": ["saca de pan", "saca de vino", "orchilla", "cueros y corambre", "navíos y fletes", "Indias", "rentas e impuestos", "moneda", "pesca", "otras islas y el exterior", "crédito, préstamos y ganado a renta", "ropa, paños y tejidos", "compañías y mercaderes", "deudas y cobros", "pilotos, maestres y marineros", "sal", "jabón y almonas", "armadas y corso"]}, {"b": "Abastos y mercado", "c": "#a0662a", "i": "⚖️", "s": ["precios y posturas", "pan y panaderas", "carne y carnicería", "pósito y alhóndiga", "aceite, queso y otros mantenimientos", "tabernas, mesones y vino de taberna"]}, {"b": "Aguas", "c": "#1f9bd1", "i": "💧", "s": ["la laguna", "fuentes y nacimientos", "abrevaderos, pilares y tanques", "caños, acequias y canales", "lavado y limpieza del agua", "riego y repartos de agua"]}, {"b": "Sanidad", "c": "#c0392b", "i": "⚕️", "s": ["epidemias y pestilencia", "mal de San Lázaro", "médicos, boticas y hospitales"]}, {"b": "Defensa", "c": "#1b2f5c", "i": "🛡️", "s": ["piratas franceses e ingleses", "moros, turcos y Berbería", "armas y alardes", "torres, fortalezas y artillería", "atalayas, velas y guardas de la costa"]}, {"b": "Sociedad", "c": "#b4472a", "i": "👥", "s": ["guanches", "linajes de los reyes guanches", "lengua guanche e intérpretes", "gomeros", "canarios", "esclavos y horros", "negros y prietos: esclavos y horros", "rescates y ahorramientos", "moriscos", "portugueses", "otros extranjeros", "mujeres", "vecindad y poblamiento", "judíos y conversos", "gitanos", "cautivos y rescates en Berbería", "mulatos"]}, {"b": "Religión y fiestas", "c": "#7b4fa0", "i": "⛪", "s": ["Corpus, toros y fiestas", "Candelaria y romerías", "cofradías", "iglesias, conventos y ermitas", "diezmos y obispo", "Inquisición", "misas, mandas y obras pías", "capellanías, censos y tributos a la Iglesia", "bulas y Cruzada"]}, {"b": "Gobierno y justicia", "c": "#5c6672", "i": "🏛️", "s": ["Cabildo y cargos", "la Corona y los gobernadores", "pleitos y apelaciones", "delitos, castigos y cárcel", "ordenanzas", "procuradores y poderes para pleitos", "escribanos y notarios", "presos y cárcel"]}, {"b": "Vida urbana", "c": "#9c7f5a", "i": "🏘️", "s": ["calles, plazas y empedrados", "limpieza y orden de la ciudad", "oficios y aranceles", "enseñanza y libros", "juegos y costumbres", "casas y solares", "obras de casas"]}, {"b": "Familia y herencia", "c": "#c06c84", "i": "👪", "s": ["testamentos y codicilos", "dotes y casamientos", "herencias y particiones", "tutelas y curadurías de menores", "amancebamientos, honra y vida privada", "donaciones"]}, {"b": "Trabajo", "c": "#7a6a53", "i": "🛠️", "s": ["soldadas, mozos y aprendices", "arrieros, almocrebes y carreteros", "oficios de la construcción", "pastores y cabreros", "trabajo en ingenios y cañaverales"]}, {"b": "Arte y patrimonio", "c": "#8e5b9e", "i": "🎨", "s": ["retablos, imágenes y pintura", "arquitectura de iglesias y conventos", "artistas y maestros de obras", "orfebrería y ornamentos"]}, {"b": "Caminos y obras", "c": "#a65e2e", "i": "🛤️", "s": ["caminos", "puentes", "muelles y puertos", "obras del Concejo"]}, {"b": "Conquista", "c": "#6b2737", "i": "⚔️", "s": ["expediciones y desembarcos", "entradas, batallas y emboscadas", "paces, pactos y bautismos", "fortalezas y torres de la conquista", "cautivos y esclavos de la conquista", "señorío, vasallaje y repartos", "disputas y traiciones entre conquistadores", "hambre, mantenimientos y naufragios", "reyes, jefes y bandos indígenas", "costumbres y creencias de los antiguos canarios", "paisaje y recursos de las islas", "evangelización y obispado"]}, {"b": "Tenerife y el mundo", "c": "#0f7c80", "i": "🌍", "s": ["otras islas Canarias", "Andalucía y Castilla", "Portugal, Madeira y Azores", "Galicia, Vizcaya y el Cantábrico", "Génova, Italia y el Mediterráneo", "Flandes, Francia e Inglaterra", "Berbería y Guinea", "Indias y el Nuevo Mundo", "Roma y Tierra Santa", "portugueses en Tenerife", "otros extranjeros en Tenerife"]}];
  const byName = new Map(BLOQUES.map((b) => [b.b, b]));
  const SEP = ' › ';
  const T = {
    BLOQUES, SEP,
    color: (b) => (byName.get(String(b).split(SEP)[0]) || {}).c || '#6a3d9a',
    icono: (b) => (byName.get(String(b).split(SEP)[0]) || {}).i || '',
    orden: (b) => { const i = BLOQUES.findIndex((x) => x.b === String(b).split(SEP)[0]); return i < 0 ? 99 : i; },
    sub: (full) => String(full).split(SEP)[1] || '',
    /* Bloque principal de una lista (el de más peso, dejando «Gobierno y justicia» para el final porque está en casi todo) */
    principal(bloques) {
      const L = (bloques || []).slice().sort((x, y) => T.orden(x) - T.orden(y));
      return L.find((b) => b !== 'Gobierno y justicia') || L[0] || '';
    },
    /* Rellena el par de desplegables bloque/subtema. counts: {bloque: n, 'bloque › sub': n} */
    fillSelects(selB, selS, counts, st) {
      if (selB) {
        selB.innerHTML = '<option value="">Tema: todos</option>' + BLOQUES.filter((b) => counts[b.b]).map((b) => '<option value="' + esc(b.b) + '">' + b.i + ' ' + esc(b.b) + ' (' + counts[b.b] + ')</option>').join('');
        selB.value = st.bloque || '';
      }
      if (selS) {
        const b = byName.get(st.bloque);
        selS.disabled = !b;
        selS.innerHTML = '<option value="">' + (b ? 'Subtema: todos' : 'Subtema: elige antes un tema') + '</option>' + (b ? b.s.filter((s) => counts[b.b + SEP + s]).map((s) => '<option value="' + esc(b.b + SEP + s) + '">' + esc(s) + ' (' + counts[b.b + SEP + s] + ')</option>').join('') : '');
        selS.value = st.sub || '';
      }
    },
    /* Gráfico jerárquico: un bloque por fila y, si está elegido, sus subtemas debajo */
    chartHTML(counts, st, attrB, attrS) {
      const mx = Math.max(1, ...BLOQUES.map((b) => counts[b.b] || 0));
      let h = '<div class="anHtChart">';
      BLOQUES.forEach((b) => {
        const v = counts[b.b] || 0; if (!v) return;
        const on = st.bloque === b.b;
        h += '<button type="button" class="anHtBar' + (on ? ' on' : '') + '" ' + attrB + '="' + esc(b.b) + '"><span class="anHtLbl">' + b.i + ' ' + esc(b.b) + '</span><span class="anHtTrack"><span style="width:' + (v / mx) * 100 + '%;background:' + b.c + '"></span></span><span class="anHtVal">' + v + '</span></button>';
        if (on) {
          const subs = b.s.map((s) => [s, counts[b.b + SEP + s] || 0]).filter((x) => x[1]).sort((x, y) => y[1] - x[1]);
          const m2 = Math.max(1, ...subs.map((x) => x[1]));
          h += '<div class="anHtSubs">' + subs.map(([s, n]) => '<button type="button" class="anHtBar sub' + (st.sub === b.b + SEP + s ? ' on' : '') + '" ' + attrS + '="' + esc(b.b + SEP + s) + '"><span class="anHtLbl">' + esc(s) + '</span><span class="anHtTrack"><span style="width:' + (n / m2) * 100 + '%;background:' + b.c + ';opacity:.75"></span></span><span class="anHtVal">' + n + '</span></button>').join('') + (subs.length ? '' : '<small>Sin subtemas con estos filtros.</small>') + '</div>';
        }
      });
      return h + '</div>';
    },
    leyendaHTML(counts) {
      return BLOQUES.filter((b) => !counts || counts[b.b]).map((b) => '<span class="anHtLeg"><i style="background:' + b.c + '"></i>' + esc(b.b) + '</span>').join(' ');
    },
    chipsHTML(subtemas, bloques) {
      const S = (subtemas || []).slice().sort((x, y) => T.orden(x) - T.orden(y));
      const conSub = new Set(S.map((s) => s.split(SEP)[0]));
      const solos = (bloques || []).filter((b) => !conSub.has(b));
      return S.map((s) => '<span class="anHtChip" style="border-color:' + T.color(s) + '" title="' + esc(s) + '">' + T.icono(s) + ' ' + esc(T.sub(s)) + '</span>').join('') + solos.map((b) => '<span class="anHtChip" style="border-color:' + T.color(b) + '">' + T.icono(b) + ' ' + esc(b) + '</span>').join('');
    },
  };

  /* ---------- 2. Ventanas flotantes ---------- */
  const WINS = new Map();
  let zTop = 1200;
  const mobile = () => window.innerWidth < 720;
  const LS = 'anambro.ventanas.v1';
  const saved = (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } })();
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(saved)); } catch (e) { } };
  let cascade = 0;

  /* Margen superior libre: por debajo de la cabecera y del buscador del visor */
  const TOPMIN = () => { let m = 0; ['anambroHeader'].forEach((id) => { const e = document.getElementById(id); if (e) { const r = e.getBoundingClientRect(); if (r.height && r.top < 10) m = Math.max(m, r.bottom); } }); const sb = document.getElementById('anFind'); if (sb) { const r = sb.getBoundingClientRect(); if (r.height && r.top < 200) m = Math.max(m, r.bottom + 4); } return m; };
  function clamp(w) {
    if (mobile()) { const f = document.getElementById('anFind'); let b = 0; if (f) { const r = f.getBoundingClientRect(); if (r.height && r.top > window.innerHeight / 2) b = window.innerHeight - r.top + 6; } w.el.style.bottom = b + 'px'; return; }
    w.el.style.bottom = '';
    const r = w.el.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight;
    let x = Math.min(Math.max(0, r.left), Math.max(0, W - 80)), y = Math.min(Math.max(TOPMIN(), r.top), Math.max(0, H - 40));
    w.el.style.left = x + 'px'; w.el.style.top = y + 'px';
  }
  function front(w) { w.el.style.zIndex = ++zTop; }
  function create(src) {
    const id = src.dataset.anwin;
    if (WINS.has(id)) return WINS.get(id);
    const el = document.createElement('section');
    el.className = 'anWin'; el.id = 'anWin_' + id; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', src.dataset.anwinTitle || id);
    el.innerHTML = '<header class="anWinHead"><span class="anWinTitle">' + esc(src.dataset.anwinTitle || id) + '</span><span class="anWinBtnsR"><button type="button" class="anWinMin" title="Minimizar">–</button><button type="button" class="anWinClose" title="Cerrar">×</button></span></header><div class="anWinBody"></div>';
    document.body.appendChild(el);
    const body = el.querySelector('.anWinBody');
    src.hidden = false; src.classList.add('anWinSrc'); body.appendChild(src);
    const w = { id, el, body, group: src.dataset.anwinGroup || '', src };
    const s = saved[id] || {};
    const dw = +(src.dataset.anwinW || 380), dh = +(src.dataset.anwinH || 480);
    el.style.width = (s.w || dw) + 'px'; el.style.height = (s.h || dh) + 'px';
    const dx = src.dataset.anwinX != null ? +src.dataset.anwinX : 205 + (cascade % 4) * 34, dy = src.dataset.anwinY != null ? +src.dataset.anwinY : 178 + (cascade % 4) * 30; cascade++;
    el.style.left = (s.x != null ? s.x : dx) + 'px'; el.style.top = (s.y != null ? s.y : dy) + 'px';
    if (s.min) el.classList.add('min');
    // arrastrar por la cabecera
    const head = el.querySelector('.anWinHead');
    head.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') || mobile()) return;
      front(w); e.preventDefault();
      const r = el.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
      head.setPointerCapture(e.pointerId); el.classList.add('drag');
      const tm = TOPMIN(); const mv = (ev) => { el.style.left = Math.min(Math.max(0, ev.clientX - ox), window.innerWidth - 80) + 'px'; el.style.top = Math.min(Math.max(tm, ev.clientY - oy), window.innerHeight - 36) + 'px'; };
      const up = () => { head.removeEventListener('pointermove', mv); head.removeEventListener('pointerup', up); head.removeEventListener('pointercancel', up); el.classList.remove('drag'); const rr = el.getBoundingClientRect(); saved[id] = Object.assign(saved[id] || {}, { x: Math.round(rr.left), y: Math.round(rr.top) }); save(); };
      head.addEventListener('pointermove', mv); head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up);
    });
    head.addEventListener('dblclick', (e) => { if (!e.target.closest('button')) toggleMin(id); });
    el.addEventListener('pointerdown', () => front(w), true);
    el.querySelector('.anWinMin').addEventListener('click', () => toggleMin(id));
    el.querySelector('.anWinClose').addEventListener('click', () => close(id));
    try { new ResizeObserver(() => { if (el.hidden || el.classList.contains('min') || mobile()) return; const r = el.getBoundingClientRect(); if (r.width < 50) return; saved[id] = Object.assign(saved[id] || {}, { w: Math.round(r.width), h: Math.round(r.height) }); save(); }).observe(el); } catch (e) { }
    // apertura automática al mostrarse un contenido (p. ej. la ficha)
    if (src.dataset.anwinAuto) {
      const t = document.getElementById(src.dataset.anwinAuto);
      if (t) new MutationObserver(() => { if (!t.hidden && t.innerHTML.trim()) open(id, { restore: true }); }).observe(t, { attributes: true, attributeFilter: ['hidden'], childList: true });
    }
    WINS.set(id, w);
    return w;
  }
  function syncBtns() { document.querySelectorAll('[data-anwin-open]').forEach((b) => { const w = WINS.get(b.dataset.anwinOpen); b.classList.toggle('on', !!(w && !w.el.hidden)); }); }
  function open(id, opt) {
    const w = WINS.get(id); if (!w) return;
    const was = !w.el.hidden;
    w.el.hidden = false; front(w);
    if (opt && opt.restore) w.el.classList.remove('min');
    if (!was) clamp(w);
    saved[id] = Object.assign(saved[id] || {}, { open: true }); save(); syncBtns();
  }
  function close(id) { const w = WINS.get(id); if (!w) return; w.el.hidden = true; saved[id] = Object.assign(saved[id] || {}, { open: false }); save(); syncBtns(); }
  function toggle(id) { const w = WINS.get(id); if (!w) return; if (w.el.hidden) open(id, { restore: true }); else if (w.el.classList.contains('min')) w.el.classList.remove('min'); else close(id); }
  function toggleMin(id) { const w = WINS.get(id); if (!w) return; w.el.classList.toggle('min'); saved[id] = Object.assign(saved[id] || {}, { min: w.el.classList.contains('min') }); save(); }
  function closeGroup(g) { WINS.forEach((w) => { if (w.group === g && !w.el.hidden) { w.el.hidden = true; } }); syncBtns(); }
  function isOpen(id) { const w = WINS.get(id); return !!(w && !w.el.hidden); }

  /* Que las ventanas no tapen las fichas emergentes del mapa: si una ficha cae debajo de una ventana, el mapa se desplaza */
  function libera(popup) {
    try {
      const pe = popup.getElement && popup.getElement(); if (!pe || typeof map === 'undefined') return;
      const P = pe.getBoundingClientRect(); if (!P.width) return;
      const obst = [...WINS.values()].filter((w) => !w.el.hidden).map((w) => w.el.getBoundingClientRect());
      const lp = document.getElementById('layersPanel'); if (lp && !lp.classList.contains('hidden')) { const r = lp.getBoundingClientRect(); if (r.width) obst.push(r); }
      const hit = (dx, dy) => obst.some((r) => !(P.right + dx < r.left || P.left + dx > r.right || P.bottom + dy < r.top || P.top + dy > r.bottom));
      const y0 = Math.max(0, TOPMIN() + 8 - P.top);
      if (!y0 && !hit(0, 0)) return;
      const W = window.innerWidth, H = window.innerHeight, cands = [[0, y0]];
      obst.forEach((r) => { cands.push([r.left - P.right - 12, y0], [r.right - P.left + 12, y0], [0, Math.max(y0, r.bottom - P.top + 12)]); });
      const ok = cands.filter(([dx, dy]) => P.left + dx >= 0 && P.right + dx <= W && P.top + dy >= TOPMIN() && P.bottom + dy <= H && !hit(dx, dy)).sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[0];
      if (ok) { map.panBy([-ok[0], -ok[1]], { animate: true }); return; }
      // sin hueco libre: se evita al menos el panel de capas y las ventanas que tapen la ficha se vuelven transparentes hasta que se cierre
      const pan = obst.slice(obst.length - (lp && !lp.classList.contains('hidden') ? 1 : 0));
      const hitP = (dx, dy) => pan.some((r) => !(P.right + dx < r.left || P.left + dx > r.right || P.bottom + dy < r.top || P.top + dy > r.bottom));
      const c2 = [[0, y0]].concat(pan.map((r) => [r.left - P.right - 12, y0])).filter(([dx, dy]) => P.left + dx >= 0 && !hitP(dx, dy)).sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[0] || [0, y0];
      if (c2[0] || c2[1]) map.panBy([-c2[0], -c2[1]], { animate: false });
      WINS.forEach((w) => { if (w.el.hidden || w.id === 'recorridosW') return; const r = w.el.getBoundingClientRect(); if (!(P.right + c2[0] < r.left || P.left + c2[0] > r.right || P.bottom + c2[1] < r.top || P.top + c2[1] > r.bottom)) w.el.classList.add('ghost'); });
    } catch (e) { }
  }
  function init() {
    try { if (typeof map !== 'undefined' && map.on) map.on('popupopen', (ev) => setTimeout(() => libera(ev.popup), 380)); map.on('popupclose', () => WINS.forEach((w) => w.el.classList.remove('ghost'))); } catch (e) { }
    document.querySelectorAll('[data-anwin]').forEach(create);
    // botones de cada grupo en la columna de capas
    document.querySelectorAll('[data-anwin-btns]').forEach((box) => {
      const g = box.dataset.anwinBtns;
      box.innerHTML = [...WINS.values()].filter((w) => w.group === g && !w.src.hasAttribute('data-anwin-nobtn')).map((w) => '<button type="button" class="anWinOpenBtn" data-anwin-open="' + esc(w.id) + '">' + esc(w.src.dataset.anwinBtn || w.src.dataset.anwinTitle || w.id) + '</button>').join('');
    });
    document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-anwin-open]'); if (b) { e.preventDefault(); toggle(b.dataset.anwinOpen); } });
    window.addEventListener('resize', () => WINS.forEach((w) => { if (!w.el.hidden) clamp(w); }));
    document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; const top = [...WINS.values()].filter((w) => !w.el.hidden).sort((a, b) => +b.el.style.zIndex - +a.el.style.zIndex)[0]; if (top && document.activeElement && top.el.contains(document.activeElement)) close(top.id); });
  }

  const css = document.createElement('style');
  css.textContent = `
  .anWin{position:fixed;z-index:1200;display:flex;flex-direction:column;background:#fff;border:1px solid #b9c3cc;border-radius:10px;box-shadow:0 10px 30px #0003,0 2px 6px #0002;resize:both;overflow:hidden;min-width:250px;min-height:120px;max-width:96vw;max-height:92vh;font-size:13px}
  .anWin[hidden]{display:none}
  .anWinHead{display:flex;align-items:center;gap:6px;padding:6px 8px 6px 11px;background:#17324d;color:#fff;cursor:move;user-select:none;touch-action:none;flex:0 0 auto}
  .anWinTitle{flex:1;font-weight:700;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .anWinBtnsR button{background:#ffffff22;color:#fff;border:0;border-radius:6px;width:26px;height:24px;font-size:16px;line-height:1;cursor:pointer;margin-left:3px}
  .anWinBtnsR button:hover{background:#ffffff44}
  .anWinBody{flex:1 1 auto;overflow:auto;padding:8px 10px}
  .anWinBody input:not([type=checkbox]):not([type=radio]),.anWinBody select{font-size:12px;padding:3px 5px;min-height:0;height:auto;box-sizing:border-box}
  .anWinBody .action{padding:4px 10px;font-size:12px;min-height:0}
  .anWinBody label{font-size:12px}
  .anWin.min{height:auto!important;min-height:0;resize:none}
  .anWin.min .anWinBody{display:none}
  .anWin.drag{opacity:.92}
  .anWin.ghost{opacity:.12;pointer-events:none;transition:opacity .2s}
  .anWinBtnsGrid{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}
  .anWinOpenBtn{font-size:12px;padding:4px 9px;border:1px solid #17324d;border-radius:14px;background:#fff;color:#17324d;cursor:pointer}
  .anWinOpenBtn.on{background:#17324d;color:#fff}
  @media (max-width:719px){
    .anWin{left:0!important;right:0;top:auto!important;bottom:0;width:100%!important;height:auto!important;max-height:58vh;border-radius:14px 14px 0 0;resize:none}
    .anWinHead{cursor:default}
  }
  .anHtChart{display:flex;flex-direction:column;gap:1px}
  .anHtBar{display:grid;grid-template-columns:170px 1fr 34px;gap:5px;align-items:center;width:100%;border:0;background:none;padding:2px 3px;font-size:12px;text-align:left;cursor:pointer;border-radius:4px}
  .anHtBar:hover{background:#eef4f8} .anHtBar.on{background:#e3ebf2;font-weight:700}
  .anHtBar.sub{grid-template-columns:154px 1fr 34px;padding-left:18px;font-size:11.5px}
  .anHtSubs{border-left:2px solid #d5dde2;margin:1px 0 4px 8px}
  .anHtTrack{height:11px;background:#f0f2f4;border-radius:3px;overflow:hidden;display:block} .anHtTrack span{display:block;height:100%}
  .anHtVal{text-align:right;font-variant-numeric:tabular-nums}
  .anHtLbl{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .anHtLeg{display:inline-flex;align-items:center;gap:3px;font-size:11px;margin:0 6px 2px 0;white-space:nowrap} .anHtLeg i{display:inline-block;width:11px;height:10px;border-radius:2px;border:1px solid #0003}
  .anHtChip{font-size:11px;border:1.5px solid;border-radius:8px;padding:0 6px;margin:0 3px 2px 0;display:inline-block;background:#fff}
  `;
  document.head.appendChild(css);

  window.AnHist = { temas: T, win: { open, close, toggle, toggleMin, closeGroup, isOpen, create, all: () => WINS } };
  window.AnWin = window.AnHist.win;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
