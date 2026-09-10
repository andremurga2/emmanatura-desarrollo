// ============================================================
// interactivo.js
// Funcionalidades extra de front-end: favoritos, vistos recientemente,
// vista rápida (quick view), zoom/carrusel de imágenes y relacionados.
// Depende de: PRODUCTOS (global, cargado por cada página), formatoCLP()
// y primeraImagen() definidos en carrito.js.
// ============================================================

const CLAVE_FAVORITOS = "emmanatura_favoritos";
const CLAVE_VISTOS = "emmanatura_vistos";
const MAX_VISTOS = 8;

// ---------------- Favoritos ----------------

function obtenerFavoritos(){
  return JSON.parse(localStorage.getItem(CLAVE_FAVORITOS) || "[]");
}

function esFavorito(id){
  return obtenerFavoritos().includes(Number(id));
}

function alternarFavorito(id, elementoBoton){
  id = Number(id);
  let favoritos = obtenerFavoritos();
  if (favoritos.includes(id)){
    favoritos = favoritos.filter(f => f !== id);
  } else {
    favoritos.push(id);
  }
  localStorage.setItem(CLAVE_FAVORITOS, JSON.stringify(favoritos));

  // Actualiza cualquier corazón visible para este producto en la página actual
  document.querySelectorAll(`.btn-favorito[data-id="${id}"]`).forEach(btn => {
    const marcado = favoritos.includes(id);
    btn.classList.toggle("activo", marcado);
    btn.setAttribute("aria-pressed", marcado);
  });

  actualizarContadorFavoritos();
  if (typeof aplicarFiltros === "function" && document.getElementById("chip-favoritos")?.classList.contains("activo")){
    aplicarFiltros();
  }
}

function actualizarContadorFavoritos(){
  const contador = document.getElementById("contador-favoritos");
  if (contador) contador.textContent = obtenerFavoritos().length;
}

function htmlBotonFavorito(id){
  const activo = esFavorito(id);
  return `<button type="button" class="btn-favorito ${activo ? 'activo' : ''}" data-id="${id}"
            onclick="event.preventDefault(); event.stopPropagation(); alternarFavorito(${id}, this)"
            aria-label="Guardar en favoritos" aria-pressed="${activo}">${svgCorazon()}</button>`;
}

function svgCorazon(){
  return `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 20.5s-7.6-4.6-10-9.3C0.5 8 2 4.5 5.5 3.8c2-0.4 4 0.5 5 2.3 1-1.8 3-2.7 5-2.3C19 4.5 20.5 8 19 11.2 16.6 15.9 9 20.5 9 20.5"/></svg>`;
}

// ---------------- Vistos recientemente ----------------

function obtenerVistos(){
  return JSON.parse(localStorage.getItem(CLAVE_VISTOS) || "[]");
}

function registrarVisto(id){
  id = Number(id);
  let vistos = obtenerVistos().filter(v => v !== id);
  vistos.unshift(id);
  vistos = vistos.slice(0, MAX_VISTOS);
  localStorage.setItem(CLAVE_VISTOS, JSON.stringify(vistos));
}

// Pinta una franja horizontal de tarjetas pequeñas dentro del contenedor dado.
// excluirId permite no mostrar el producto que se está viendo en ese momento.
function pintarVistosRecientemente(idContenedor, excluirId = null){
  const contenedor = document.getElementById(idContenedor);
  if (!contenedor) return;

  const ids = obtenerVistos().filter(id => id !== Number(excluirId));
  const productos = ids.map(id => PRODUCTOS.find(p => p.id === id)).filter(Boolean);

  if (productos.length === 0){
    contenedor.style.display = "none";
    return;
  }
  contenedor.style.display = "block";

  contenedor.innerHTML = `
    <h2 class="titulo-seccion">Vistos recientemente</h2>
    <div class="franja-scroll">
      ${productos.map(p => tarjetaMini(p)).join("")}
    </div>
  `;
}

// Pinta productos relacionados (misma categoría, excluyendo el actual).
function pintarRelacionados(idContenedor, productoActual){
  const contenedor = document.getElementById(idContenedor);
  if (!contenedor) return;

  const relacionados = PRODUCTOS
    .filter(p => p.id !== productoActual.id && p.categoria === productoActual.categoria)
    .slice(0, 4);

  if (relacionados.length === 0){
    contenedor.style.display = "none";
    return;
  }
  contenedor.style.display = "block";

  contenedor.innerHTML = `
    <h2 class="titulo-seccion">También te puede interesar</h2>
    <div class="grid-relacionados">
      ${relacionados.map(p => tarjetaMini(p)).join("")}
    </div>
  `;
}

function tarjetaMini(p){
  const img = primeraImagen(p);
  return `
    <a class="tarjeta-mini" href="producto.html?id=${p.id}">
      <div class="tarjeta-mini-img">${img ? imgProducto(img, p.nombre, "170px") : svgFrasco()}</div>
      <div class="tarjeta-mini-nombre">${p.nombre}</div>
      <div class="tarjeta-mini-precio">${formatoPrecio(p.precio)}</div>
    </a>
  `;
}

// ---------------- Marca (Natura, Ésika, Cyzone, L'bel...) ----------------
function obtenerMarcaProducto(p){
  const caracteristicas = (p.ficha && p.ficha.caracteristicas) || {};
  const bruta = caracteristicas["Marca"] || "";
  return bruta ? bruta.trim() : null;
}

// ---------------- Línea Natura (Ekos, Kaiak, Tododia, etc.) ----------------
// Se lee desde ficha.caracteristicas.Línea y se normalizan variantes de escritura
// (ej. "Natura Homem" y "Homem" se muestran como una sola línea: "Homem").
const ALIAS_LINEA = {
  "natura homem": "Homem",
  "homem": "Homem"
};

function obtenerLineaProducto(p){
  const caracteristicas = (p.ficha && p.ficha.caracteristicas) || {};
  const bruta = caracteristicas["Línea"] || caracteristicas["Linea"] || "";
  if (!bruta) return null;
  const normalizada = bruta.trim();
  return ALIAS_LINEA[normalizada.toLowerCase()] || normalizada;
}

// ---------------- Vista rápida (quick view) ----------------

let vistaRapidaCantidad = 1;
let vistaRapidaProducto = null;

function abrirVistaRapida(id){
  const p = PRODUCTOS.find(prod => prod.id === Number(id));
  if (!p) return;
  vistaRapidaProducto = p;
  vistaRapidaCantidad = 1;

  const img = primeraImagen(p);
  const resumen = (p.ficha && p.ficha.resumen) ? p.ficha.resumen : (p.descripcion || "");

  document.getElementById("vista-rapida-cuerpo").innerHTML = `
    <div class="vr-imagen">${img ? imgProducto(img, p.nombre, "(max-width: 640px) 92vw, 350px") : svgFrasco()}</div>
    <div class="vr-info">
      <span class="etiqueta">${p.categoria || ""}</span>
      <h2>${p.nombre}</h2>
      <div class="precio">${formatoPrecio(p.precio)}</div>
      <p class="vr-resumen">${resumen}</p>
      <div class="selector-cantidad">
        <button type="button" aria-label="Disminuir cantidad" onclick="cambiarCantidadVistaRapida(-1)">−</button>
        <span id="vr-cantidad">1</span>
        <button type="button" aria-label="Aumentar cantidad" onclick="cambiarCantidadVistaRapida(1)">+</button>
      </div>
      <div class="vr-acciones">
        <button type="button" id="vr-btn-agregar" onclick="agregarDesdeVistaRapida()">Agregar al pedido</button>
        ${htmlBotonFavorito(p.id)}
      </div>
      <a class="vr-link-ficha" href="producto.html?id=${p.id}">Ver ficha completa →</a>
    </div>
  `;

  document.getElementById("overlay-vista-rapida").classList.add("activo");
  document.getElementById("modal-vista-rapida").classList.add("abierto");
}

function cerrarVistaRapida(){
  document.getElementById("overlay-vista-rapida").classList.remove("activo");
  document.getElementById("modal-vista-rapida").classList.remove("abierto");
}

function cambiarCantidadVistaRapida(delta){
  vistaRapidaCantidad = Math.max(1, vistaRapidaCantidad + delta);
  document.getElementById("vr-cantidad").textContent = vistaRapidaCantidad;
}

function agregarDesdeVistaRapida(){
  if (!vistaRapidaProducto) return;
  agregarAlCarrito(vistaRapidaProducto.id, vistaRapidaCantidad);
  cerrarVistaRapida();
}

// ---------------- Galería con carrusel + zoom (producto.html) ----------------

let galeriaImagenes = [];
let galeriaIndiceActual = 0;

function inicializarGaleria(imagenes){
  galeriaImagenes = imagenes || [];
  galeriaIndiceActual = 0;
}

function moverGaleria(delta){
  if (galeriaImagenes.length === 0) return;
  galeriaIndiceActual = (galeriaIndiceActual + delta + galeriaImagenes.length) % galeriaImagenes.length;
  mostrarImagenGaleria(galeriaIndiceActual);
}

function mostrarImagenGaleria(indice){
  galeriaIndiceActual = indice;
  const url = galeriaImagenes[indice];
  const principal = document.getElementById("imagen-principal");
  if (principal) principal.innerHTML = `<img src="${variante(url, 800)}" srcset="${srcsetProducto(url)}" sizes="(max-width: 760px) 92vw, 44vw" alt="" onclick="abrirZoom('${url}')" onerror="manejarErrorImagen(this)">`;

  document.querySelectorAll("#miniaturas img").forEach((img, i) => {
    img.classList.toggle("activa", i === indice);
  });
}

function abrirZoom(url){
  document.getElementById("zoom-imagen-grande").src = url;
  document.getElementById("overlay-zoom").classList.add("activo");
}

function cerrarZoom(){
  document.getElementById("overlay-zoom").classList.remove("activo");
}

// Cierre rápido con la tecla Escape para cualquiera de los overlays
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  cerrarVistaRapida();
  cerrarZoom();
  if (typeof cerrarCarrito === "function") cerrarCarrito();
});

document.addEventListener("DOMContentLoaded", actualizarContadorFavoritos);
