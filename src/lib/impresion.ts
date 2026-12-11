import "server-only";
import crypto from "node:crypto";

/**
 * Archivo de impresión. El servicio de render (carpeta render/) abre la página
 * /impresion/[itemId] con una firma temporal, captura el póster a 4x y devuelve el PNG
 * de 3600x4800 a 300 DPI. La firma evita que esa página quede abierta al público.
 *
 * - RENDER_URL: URL del servicio de render (ej. http://render.railway.internal:8080).
 * - RENDER_TOKEN: clave compartida con el servicio.
 * La firma usa ADMIN_SESSION_SECRET.
 */

const VIGENCIA_SEG = 5 * 60;

function clave(): string {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("Falta ADMIN_SESSION_SECRET");
  return s;
}

function hmac(datos: string, k: string) {
  return crypto.createHmac("sha256", k).update(datos).digest("base64url");
}

export function firmarImpresion(itemId: string, ahoraMs = Date.now(), k = clave()): { vence: number; firma: string } {
  const vence = Math.floor(ahoraMs / 1000) + VIGENCIA_SEG;
  return { vence, firma: hmac(`impresion.${itemId}.${vence}`, k) };
}

export function firmaImpresionValida(itemId: string, vence: unknown, firma: unknown, ahoraMs = Date.now(), k?: string): boolean {
  const v = Number(vence);
  if (typeof firma !== "string" || !Number.isInteger(v) || v * 1000 < ahoraMs) return false;
  let secreto: string;
  try {
    secreto = k ?? clave();
  } catch {
    return false;
  }
  const esperado = Buffer.from(hmac(`impresion.${itemId}.${v}`, secreto));
  const recibido = Buffer.from(firma);
  return esperado.length === recibido.length && crypto.timingSafeEqual(esperado, recibido);
}

export function renderConfigurado(): boolean {
  return Boolean(process.env.RENDER_URL && process.env.RENDER_TOKEN);
}

/**
 * URL de la página de impresión para el servicio de render. Por defecto la URL pública
 * del sitio; RENDER_ORIGEN la cambia (ej. la URL interna de Railway, http://web.railway.internal:8080).
 */
export function urlImpresion(itemId: string, origen = process.env.RENDER_ORIGEN || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000") {
  const { vence, firma } = firmarImpresion(itemId);
  return `${origen.replace(/\/$/, "")}/impresion/${encodeURIComponent(itemId)}?vence=${vence}&firma=${firma}`;
}

/** Pide el PNG al servicio de render. */
export async function renderizarPNG(itemId: string): Promise<ArrayBuffer> {
  const res = await fetch(`${process.env.RENDER_URL!.replace(/\/$/, "")}/render`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.RENDER_TOKEN}` },
    body: JSON.stringify({ url: urlImpresion(itemId) }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`Render respondió ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.arrayBuffer();
}
