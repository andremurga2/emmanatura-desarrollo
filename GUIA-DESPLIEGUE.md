# Guía rápida — mapas, despliegue y actualizaciones

## 1. Cambiar la ubicación de los mapas

Los mapas están en `index.html`, dentro del arreglo `UBICACIONES` (búscalo con Ctrl+F).
Actualmente hay **2 ubicaciones = 2 mapas**.

Para cada una solo edita el texto, nada de coordenadas ni de código del mapa:

```js
{
  nombre: "Punto de retiro 1 — Reemplazar nombre",
  direccion: "Reemplaza esta dirección, Santiago",
  horario: "Lun a Vie, 10:00–19:00 (coordinar por WhatsApp)"
}
```

- `direccion`: escribe la dirección real tal como la buscarías en Google Maps
  (ej: `"Av. Providencia 1208, Providencia, Santiago"`). El mapa se genera solo
  a partir de ese texto.
- `nombre` y `horario`: texto libre, se muestra debajo del mapa.
- Para agregar un tercer punto, copia un bloque `{ ... }` completo (con su coma
  antes) y pégalo dentro de los corchetes `[ ]`. Para dejar solo uno, borra un bloque.

Guarda el archivo y listo — no hace falta tocar nada más.

## 2. Subir el sitio a Netlify o Vercel

Este proyecto es un sitio estático (solo HTML, CSS y JS), así que no necesita
instalación ni "build": se sube tal cual.

### Opción A — arrastrar y soltar (la más simple, sin cuenta de GitHub)

**Netlify:**
1. Entra a https://app.netlify.com/drop
2. Arrastra toda la carpeta del proyecto (la que contiene `index.html`) a esa página.
3. Netlify te da una URL pública al instante (ej: `algo-random.netlify.app`).

**Vercel:**
1. Entra a https://vercel.com y crea una cuenta.
2. En el panel, elige "Add New… → Project" y luego la opción de subir una carpeta
   (o arrastra la carpeta si te la ofrece).
3. Deja la configuración por defecto (sin "build command", carpeta raíz `./`).

### Opción B — conectando un repositorio de GitHub (recomendado si vas a actualizar seguido)

1. Sube la carpeta del proyecto a un repositorio en GitHub.
2. En Netlify o Vercel, elige "Import from Git" / "New site from Git" y selecciona ese repositorio.
3. Configuración de build:
   - **Build command:** déjalo vacío (no hay build).
   - **Publish directory / Output directory:** `.` (la raíz del proyecto).
4. Confirma y espera a que termine el primer despliegue.

## 3. Cómo actualizar el sitio después de publicado

- **Si usaste "arrastrar y soltar"**: vuelve a la misma página (Netlify Drop o el
  panel del proyecto en Vercel) y arrastra de nuevo la carpeta actualizada. Esto
  reemplaza el sitio publicado por la nueva versión.
- **Si conectaste GitHub**: solo haz `git push` de tus cambios a la rama conectada
  (normalmente `main`). Netlify y Vercel detectan el cambio automáticamente y
  vuelven a publicar el sitio en uno o dos minutos, sin que tengas que hacer nada más.

En ambos casos, cambios como editar `UBICACIONES`, actualizar `productos.json`
o modificar precios se reflejan apenas se vuelve a publicar — no requieren
configuración adicional.

## 4. Sobre los productos ocultos (sin precio o sin imagen)

En `tienda.html` e `index.html` se agregó un filtro que oculta, por ahora:

- los productos cuyo `precio` es `0` en `productos.json`, y
- los productos que aún no tienen ninguna foto cargada en `imagenes`.

Apenas les cargues un precio real y al menos una foto en `productos.json`, van a
aparecer solos en el catálogo — no hay que cambiar nada más en el código.

Si en algún momento quieres mostrar igual los que no tienen precio, no tienen
imagen, o ninguna de las dos cosas, busca en `tienda.html` e `index.html` la línea:

```js
PRODUCTOS = (await respuesta.json()).filter(p => p.precio > 0 && primeraImagen(p));
```

y borra la parte que ya no necesites:
- `p.precio > 0` → para dejar de exigir precio.
- `primeraImagen(p)` → para dejar de exigir imagen.
- Si borras las dos, deja `PRODUCTOS = await respuesta.json();` como estaba originalmente.

## 5. Ícono de la pestaña del navegador (favicon)

Se usó tu logo real de "emanatura" (guirnalda de hojas + texto) como favicon.
Como el logo es más ancho que alto, se agregaron franjas blancas arriba y abajo
para volverlo cuadrado sin recortar ni deformar nada, y desde ahí se generaron
todos los tamaños: `favicon.ico` y `favicon-*.png` (16, 32, 48, 180, 192 y 512 px),
referenciados desde el `<head>` de `index.html`, `tienda.html` y `producto.html`.

**Importante:** en el ícono grande (180 px, el que se usa como acceso directo en el
celular) el logo se ve nítido y completo. Pero en el tamaño real de la pestaña del
navegador (16–32 px) el texto cursivo es tan fino que se va a ver más como una
mancha verde/café que como texto legible — es una limitación normal de usar un
logotipo horizontal ancho como ícono tan pequeño, no un error del archivo. Si
prefieres que en la pestaña se vea más nítido, puedo recortar solo la palabra
"Emanatura" (sin las hojas) o usar solo la inicial "E" para esa versión chica —
avísame si quieres que pruebe alguna de esas variantes.

**Si no lo ves en el navegador** después de subir estos archivos, primero prueba
en una ventana de incógnito o con `Ctrl+Shift+R` (Mac: `Cmd+Shift+R`) — los
navegadores guardan el favicon en caché por mucho tiempo, y esa es la causa más
común de que "no se vea" aunque los archivos estén bien.

Si en el futuro quieres cambiar el logo de nuevo:
1. Prepara tu logo como una imagen cuadrada (idealmente 512×512 px), con fondo
   sólido o transparente.
2. Genera las mismas medidas (16, 32, 48, 180, 192 px en PNG, más un `.ico`) —
   puedes usar un generador gratuito como https://realfavicongenerator.net/
3. Reemplaza los archivos `favicon-16.png`, `favicon-32.png`, `favicon-48.png`,
   `favicon-180.png`, `favicon-192.png`, `favicon-512.png` y `favicon.ico` en la
   carpeta del proyecto, manteniendo exactamente esos mismos nombres y medidas
   reales (revisa que cada PNG tenga el tamaño en píxeles que dice su nombre).
4. No necesitas tocar el código de las páginas — como los nombres de archivo son
   los mismos, el nuevo logo se toma solo.
