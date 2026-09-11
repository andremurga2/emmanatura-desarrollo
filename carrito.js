// Reemplaza por tu número real, formato 569XXXXXXXX
const NUMERO_WHATSAPP = "56981973991";

// Cada página (index.html, producto.html) debe cargar productos.json
// y guardar el resultado en esta variable global antes de usar el carrito.
let PRODUCTOS = [];

let carrito = JSON.parse(localStorage.getItem("emmanatura_carrito") || "{}");

function formatoCLP(valor){
  return "$" + valor.toLocaleString("es-CL");
}

// Para catálogos en construcción: si un producto aún no tiene precio cargado,
// mostramos "Consultar precio" en vez de "$0" para no dar la impresión de que es gratis.
function formatoPrecio(valor){
  return (valor && valor > 0) ? formatoCLP(valor) : "Consultar precio";
}

function primeraImagen(producto){
  return (producto.imagenes && producto.imagenes.length > 0) ? producto.imagenes[0] : null;
}

// Escapa texto antes de insertarlo como HTML (evita que texto escrito por el
// visitante, como lo que busca en el buscador, se interprete como código).
function escaparHtml(texto){
  const div = document.createElement("div");
  div.textContent = texto;
  return div.innerHTML;
}

// ---------------- Imágenes responsivas ----------------
// Cada foto original tiene dos variantes livianas generadas junto a ella:
// "nombre-400w.jpg" y "nombre-800w.jpg" (mismo formato, ancho máx. 400/800px).
// variante() arma esa ruta; srcsetProducto() arma el atributo srcset completo.
function variante(ruta, ancho){
  if (!ruta) return ruta;
  const idx = ruta.lastIndexOf(".");
  if (idx === -1) return ruta;
  return `${ruta.slice(0, idx)}-${ancho}w${ruta.slice(idx)}`;
}

function srcsetProducto(ruta){
  if (!ruta) return "";
  return `${variante(ruta, 400)} 400w, ${variante(ruta, 800)} 800w, ${ruta} 1600w`;
}

// Arma el HTML de una <img> de producto con srcset + sizes, y el mismo
// onerror/loading de siempre. "tamanos" es el valor del atributo sizes.
function imgProducto(ruta, alt, tamanos, extra = ""){
  return `<img src="${variante(ruta, 400)}" srcset="${srcsetProducto(ruta)}" sizes="${tamanos}" alt="${alt}" loading="lazy" onerror="manejarErrorImagen(this)" ${extra}>`;
}

// Ícono neutro (frasco) usado cuando un producto no tiene foto todavía
function svgFrasco(){
  return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v3.2L6.5 9.8A2 2 0 0 0 6 11.2V19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-7.8a2 2 0 0 0-.5-1.4L14 6.2V3"/></svg>`;
}

// Se llama desde onerror="" de cualquier <img> de producto: si el archivo no
// existe (foto pendiente de subir), reemplaza la imagen rota por el ícono neutro.
function manejarErrorImagen(img){
  const contenedor = img.parentElement;
  img.remove();
  if (contenedor && !contenedor.querySelector(".placeholder-imagen")){
    const marcador = document.createElement("span");
    marcador.className = "placeholder-imagen";
    marcador.style.cssText = "display:flex; align-items:center; justify-content:center; width:100%; height:100%;";
    marcador.innerHTML = svgFrasco();
    contenedor.appendChild(marcador);
  }
}

function guardarCarrito(){
  localStorage.setItem("emmanatura_carrito", JSON.stringify(carrito));
}

function agregarAlCarrito(id, cantidad = 1){
  carrito[id] = (carrito[id] || 0) + cantidad;
  guardarCarrito();
  renderCarrito();
  abrirCarrito();
  const p = PRODUCTOS.find(prod => prod.id === Number(id));
  if (p) mostrarToast(`${p.nombre} agregado al pedido`);
}

// ---------------- Toast de confirmación (compartido en todas las páginas) ----------------
function mostrarToast(mensaje){
  let contenedor = document.getElementById("contenedor-toast");
  if (!contenedor){
    contenedor = document.createElement("div");
    contenedor.id = "contenedor-toast";
    contenedor.setAttribute("role", "status");
    contenedor.setAttribute("aria-live", "polite");
    document.body.appendChild(contenedor);
  }
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = mensaje;
  contenedor.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("visible"));
  setTimeout(() => {
    toast.classList.remove("visible");
    setTimeout(() => toast.remove(), 300);
  }, 2400);
}

function cambiarCantidad(id, delta){
  carrito[id] = (carrito[id] || 0) + delta;
  if (carrito[id] <= 0) delete carrito[id];
  guardarCarrito();
  renderCarrito();
}

function quitarDelCarrito(id){
  delete carrito[id];
  guardarCarrito();
  renderCarrito();
}

function renderCarrito(){
  const cont = document.getElementById("items-carrito");
  const ids = Object.keys(carrito);
  let total = 0, totalItems = 0;

  if (ids.length === 0){
    cont.innerHTML = `<div id="vacio-carrito">Tu pedido está vacío.<br>Agrega productos del catálogo.</div>`;
  } else {
    cont.innerHTML = ids.map(id => {
      const p = PRODUCTOS.find(prod => prod.id == id);
      if (!p) return "";
      const cant = carrito[id];
      const img = primeraImagen(p);
      total += p.precio * cant;
      totalItems += cant;
      return `
        <div class="item-carrito">
          <div class="miniatura">${img ? `<img src="${variante(img, 400)}" alt="" onerror="manejarErrorImagen(this)">` : svgFrasco()}</div>
          <div class="detalle">
            <div class="nombre">${p.nombre}</div>
            <div class="precio-u">${formatoPrecio(p.precio)} c/u</div>
            <div class="cantidad-control">
              <button onclick="cambiarCantidad(${p.id}, -1)">−</button>
              <span>${cant}</span>
              <button onclick="cambiarCantidad(${p.id}, 1)">+</button>
            </div>
            <button class="quitar" onclick="quitarDelCarrito(${p.id})">Quitar</button>
          </div>
        </div>
      `;
    }).join("");
  }

  document.getElementById("total-carrito").textContent = formatoCLP(total);
  document.getElementById("contador-carrito").textContent = totalItems;
  document.getElementById("btn-whatsapp").disabled = ids.length === 0;
}

function enviarPedidoWhatsApp(){
  const ids = Object.keys(carrito);
  if (ids.length === 0) return;

  let mensaje = "Hola, quiero hacer este pedido:\n";
  let total = 0;
  ids.forEach(id => {
    const p = PRODUCTOS.find(prod => prod.id == id);
    const cant = carrito[id];
    const subtotal = p.precio * cant;
    total += subtotal;
    mensaje += `- ${p.nombre} x${cant} (${formatoPrecio(subtotal)})\n`;
  });
  mensaje += `Total: ${formatoCLP(total)}`;

  window.open(`https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`, "_blank");
}

function abrirCarrito(){
  document.getElementById("panel-carrito").classList.add("abierto");
  document.getElementById("overlay").classList.add("activo");
}

function cerrarCarrito(){
  document.getElementById("panel-carrito").classList.remove("abierto");
  document.getElementById("overlay").classList.remove("activo");
}

// Botón flotante de contacto directo por WhatsApp (visible en todo el sitio)
function pintarBotonFlotanteWhatsApp(mensaje = "Hola, tengo una consulta sobre sus productos."){
  if (document.getElementById("flotante-whatsapp")) return;
  const boton = document.createElement("a");
  boton.id = "flotante-whatsapp";
  boton.href = `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
  boton.target = "_blank";
  boton.rel = "noopener";
  boton.setAttribute("aria-label", "Escríbenos por WhatsApp");
  boton.innerHTML = `<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.7-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.2-.5-2.3-1.5-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6.1-.1.3-.3.4-.5.1-.1.2-.3.3-.4.1-.2 0-.4 0-.5C10.1 9 9.6 7.8 9.4 7.3c-.2-.5-.4-.4-.5-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s1 2.6 1.1 2.7c.1.2 2 3 4.7 4.2.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.7-.7 1.9-1.4.2-.6.2-1.1.2-1.2-.1-.2-.3-.2-.6-.3Z"/><path d="M12 2C6.5 2 2 6.5 2 12c0 1.8.5 3.6 1.4 5.1L2 22l5-1.3C8.4 21.5 10.2 22 12 22c5.5 0 10-4.5 10-10S17.5 2 12 2Zm0 18c-1.6 0-3.2-.4-4.5-1.2l-.3-.2-3 .8.8-2.9-.2-.3C4 15 3.5 13.5 3.5 12c0-4.7 3.8-8.5 8.5-8.5s8.5 3.8 8.5 8.5-3.8 8.5-8.5 8.5Z"/></svg>`;
  document.body.appendChild(boton);
}

document.addEventListener("DOMContentLoaded", () => pintarBotonFlotanteWhatsApp());

// ---------------- Menú móvil (compartido en todas las páginas) ----------------
function alternarMenuMovil(){
  const nav = document.querySelector(".nav-principal");
  const boton = document.getElementById("btn-menu-movil");
  const fondo = document.querySelector(".fondo-menu-movil");
  if (!nav || !boton) return;
  const abierto = nav.classList.toggle("abierto");
  boton.setAttribute("aria-expanded", abierto ? "true" : "false");
  fondo?.classList.toggle("visible", abierto);
}

function cerrarMenuMovil(){
  document.querySelector(".nav-principal")?.classList.remove("abierto");
  document.getElementById("btn-menu-movil")?.setAttribute("aria-expanded", "false");
  document.querySelector(".fondo-menu-movil")?.classList.remove("visible");
}

// Cierra el menú móvil al elegir un link, al tocar afuera, o al agrandar la ventana
document.addEventListener("click", (evento) => {
  if (evento.target.matches(".nav-principal a") || evento.target.matches(".fondo-menu-movil")){
    cerrarMenuMovil();
  }
});
window.addEventListener("resize", () => {
  if (window.innerWidth > 640) cerrarMenuMovil();
});