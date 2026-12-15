// Ruta PUBLICA: /api/stock
// Devuelve solo "d" (disponible) o "u" (ultimas unidades) por id de catalogo.
// Nunca devuelve cantidades ni nombres del inventario.
import { getStore } from "@netlify/blobs";

const CABECERAS_OK = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "public, max-age=0, must-revalidate",
  "netlify-cdn-cache-control": "public, s-maxage=60, stale-while-revalidate=300",
};

export default async () => {
  try {
    const store = getStore({ name: "inventario", consistency: "strong" });
    const totales = (await store.get("totales", { type: "json" })) || { items: {} };
    const umbral = Math.max(1, parseInt(process.env.STOCK_ULTIMAS || "3", 10) || 3);
    const items = {};
    for (const [id, n] of Object.entries(totales.items || {})) {
      if (n > 0) items[id] = n <= umbral ? "u" : "d";
    }
    return new Response(JSON.stringify({ items }), { headers: CABECERAS_OK });
  } catch (e) {
    // Si algo falla, el catalogo simplemente no muestra etiquetas.
    return new Response(JSON.stringify({ items: {} }), {
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  }
};

export const config = { path: "/api/stock" };
