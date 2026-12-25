/* ANAMBRO · lectura de JSON comprimidos (.json.gz). Los datos grandes (personas, protocolos) se publican comprimidos
   para que quepan con holgura en las subidas a GitHub. Usa DecompressionStream del navegador y, si no existe, pako (copia local, licencia MIT y Zlib). */
(function () {
  'use strict';
  let pakoP = null;
  const pako = () => pakoP || (pakoP = new Promise((ok, ko) => {
    if (window.pako) return ok(window.pako);
    const s = document.createElement('script'); s.src = 'pako_inflate.min.js';
    s.onload = () => ok(window.pako); s.onerror = () => ko(new Error('no se pudo cargar el descompresor')); document.head.appendChild(s);
  }));
  window.anJSON = function (url) {
    return fetch(url).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then((buf) => {
      const b = new Uint8Array(buf);
      if (!(b[0] === 0x1f && b[1] === 0x8b)) return JSON.parse(new TextDecoder('utf-8').decode(b));   // el servidor ya lo descomprimió
      if (typeof DecompressionStream === 'function') return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
      return pako().then((p) => JSON.parse(p.ungzip(b, { to: 'string' })));
    });
  };
})();
