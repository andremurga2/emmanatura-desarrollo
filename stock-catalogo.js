// Etiquetas de disponibilidad en el catalogo. Lee /api/stock (publico, sin cantidades).
(function () {
  window.STOCK = {};
  var css =
    ".badge-stock{position:absolute;top:10px;left:10px;z-index:2;font:600 11px/1 'Work Sans',sans-serif;padding:6px 10px;border-radius:999px}" +
    ".badge-stock.d{background:#E3F1E4;color:#1E5A2A}" +
    ".badge-stock.u{background:#FDF0D2;color:#8A5300}" +
    ".badge-stock.linea{position:static;display:inline-block;margin:0 0 18px;font-size:12px;padding:7px 12px}";
  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  window.cargarStock = function () {
    var ctl = new AbortController();
    var t = setTimeout(function () { ctl.abort(); }, 4000);
    return fetch("/api/stock", { signal: ctl.signal })
      .then(function (r) { return r.ok ? r.json() : { items: {} }; })
      .then(function (j) { window.STOCK = (j && j.items) || {}; })
      .catch(function () {})
      .then(function () { clearTimeout(t); });
  };

  // estilo "linea" = bajo el precio (producto.html); sin estilo = esquina de la foto (tienda.html)
  window.etiquetaStock = function (id, estilo) {
    var s = window.STOCK[id];
    if (!s) return "";
    return '<span class="badge-stock ' + s + (estilo === "linea" ? " linea" : "") + '">' +
      (s === "u" ? "Últimas unidades" : "Disponible") + "</span>";
  };
})();
