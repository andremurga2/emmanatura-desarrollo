// Ruta PRIVADA: /api/inventario  (GET = leer conteo, PUT = guardar conteo)
// Requiere la cabecera x-clave igual a la variable de entorno INVENTARIO_CLAVE.
import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";

const MAX_BYTES = 2_000_000;

const resp = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

function claveCorrecta(req, esperada) {
  const dada = req.headers.get("x-clave") || "";
  const a = createHash("sha256").update(dada).digest();
  const b = createHash("sha256").update(esperada).digest();
  return timingSafeEqual(a, b);
}

// Suma las unidades por id de catalogo. Un producto del conteo puede enlazar
// a varios ids del catalogo ("12,15"): cada id recibe esa cantidad.
export function calcularTotales(productos) {
  const items = {};
  for (const p of productos) {
    const qty = Math.max(0, Math.floor(Number(p && p.qty)) || 0);
    const ids = String((p && p.cid) || "").split(",").map((s) => s.trim()).filter((s) => /^\d+$/.test(s));
    for (const id of ids) items[id] = (items[id] || 0) + qty;
  }
  return items;
}

export default async (req) => {
  const esperada = process.env.INVENTARIO_CLAVE || "";
  if (!esperada) return resp({ error: "Falta configurar INVENTARIO_CLAVE en Netlify" }, 500);
  if (!claveCorrecta(req, esperada)) return resp({ error: "Clave incorrecta" }, 401);

  const store = getStore({ name: "inventario", consistency: "strong" });

  if (req.method === "GET") {
    const data = await store.get("conteo", { type: "json" });
    return resp({ data: data || null });
  }

  if (req.method === "PUT") {
    const texto = await req.text();
    if (texto.length > MAX_BYTES) return resp({ error: "Demasiado grande" }, 413);
    let body;
    try { body = JSON.parse(texto); } catch { return resp({ error: "JSON invalido" }, 400); }
    if (!body || !Array.isArray(body.products) || body.products.length > 5000) {
      return resp({ error: "Formato invalido" }, 400);
    }
    await store.setJSON("conteo", body);
    await store.setJSON("totales", { updated: Date.now(), items: calcularTotales(body.products) });
    return resp({ ok: true });
  }

  return resp({ error: "Metodo no permitido" }, 405);
};

export const config = {
  path: "/api/inventario",
  // Frena intentos de adivinar la clave (la app guarda con pausa de 1,5 s, muy por debajo de este limite)
  rateLimit: { windowLimit: 100, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
