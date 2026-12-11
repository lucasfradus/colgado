import "server-only";
import crypto from "node:crypto";
import { z } from "zod";

/**
 * Mercado Pago Checkout Pro. Adaptado de ClicNet (src/lib/mercadopago/preference.ts y el
 * webhook), simplificado a una sola cuenta: la de la tienda, por variables de entorno.
 *
 * - MP_ACCESS_TOKEN: access token de la cuenta (TEST-... para probar, APP_USR-... en producción).
 * - MP_WEBHOOK_SECRET: clave secreta de las notificaciones (Tus integraciones → Webhooks).
 * - MP_SIMULADO=si: sin token, el checkout ofrece un pago simulado para probar el circuito.
 */

const API = "https://api.mercadopago.com";
const TIMEOUT_MS = 10_000;

export function mpConfigurado(): boolean {
  return Boolean(process.env.MP_ACCESS_TOKEN);
}

/** Pago simulado: solo si no hay token y está pedido explícitamente. Nunca convive con un token real. */
export function pagoSimuladoHabilitado(): boolean {
  return !mpConfigurado() && process.env.MP_SIMULADO === "si";
}

async function mpFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) throw new Error("Falta MP_ACCESS_TOKEN");
  return fetch(`${API}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init.headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
}

export type ItemPreferencia = { id: string; title: string; quantity: number; unit_price: number; picture_url?: string };

export type DatosPreferencia = {
  pedidoId: string;
  acceso: string;
  numero: number;
  items: ItemPreferencia[];
  costoEnvio: number;
  email: string;
  nombre: string;
  sitio: string;
};

/** Cuerpo de la preferencia. Separado para poder testearlo sin llamar a MP. */
export function cuerpoPreferencia(d: DatosPreferencia, ahora = new Date()) {
  const vuelta = `${d.sitio}/pedido/${d.acceso}`;
  // MP rechaza auto_return y notification_url que no sean https (en local no hay webhook:
  // el pago se confirma al volver a la página del pedido).
  const https = d.sitio.startsWith("https://");
  return {
    items: d.items.map((i) => ({ ...i, currency_id: "ARS" })),
    shipments: d.costoEnvio > 0 ? { cost: d.costoEnvio, mode: "not_specified" } : undefined,
    payer: { email: d.email, name: d.nombre },
    external_reference: d.pedidoId,
    statement_descriptor: "COLGADO",
    back_urls: { success: vuelta, failure: vuelta, pending: vuelta },
    ...(https ? { auto_return: "approved", notification_url: `${d.sitio}/api/webhooks/mercadopago?source_news=webhooks` } : {}),
    // Efectivo (Rapipago / Pago Fácil) tarda días en acreditarse: el pedido queda pendiente mientras tanto.
    expires: true,
    expiration_date_to: new Date(ahora.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    metadata: { pedido_numero: d.numero },
  };
}

export async function crearPreferencia(d: DatosPreferencia): Promise<{ id: string; initPoint: string }> {
  const res = await mpFetch("/checkout/preferences", { method: "POST", body: JSON.stringify(cuerpoPreferencia(d)) });
  if (!res.ok) {
    const texto = await res.text();
    throw new Error(`Mercado Pago respondió ${res.status}: ${texto.slice(0, 300)}`);
  }
  const data = (await res.json()) as { id: string; init_point: string };
  return { id: data.id, initPoint: data.init_point };
}

// Esquema permisivo: MP agrega campos sin aviso, solo leemos estos.
const pagoSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  status: z.string(),
  status_detail: z.string().nullish(),
  external_reference: z.string().nullish(),
  transaction_amount: z.number().nullish(),
  payment_method_id: z.string().nullish(),
  money_release_date: z.string().nullish(),
  date_approved: z.string().nullish(),
  fee_details: z.array(z.object({ amount: z.number().nullish(), fee_payer: z.string().nullish() })).nullish(),
});
export type PagoMP = z.infer<typeof pagoSchema>;

export async function obtenerPago(id: string): Promise<PagoMP | null> {
  if (!/^\d{1,20}$/.test(id)) return null;
  const res = await mpFetch(`/v1/payments/${id}`);
  if (!res.ok) {
    console.warn(`[MP] pago ${id}: ${res.status}`);
    return null;
  }
  const r = pagoSchema.safeParse(await res.json());
  if (!r.success) {
    console.error("[MP] pago con forma inesperada", r.error.issues[0]);
    return null;
  }
  return r.data;
}

/** Comisión que pagó el vendedor (los cargos de MP a cargo del collector). */
export function comisionDe(p: PagoMP): number | null {
  if (!p.fee_details?.length) return null;
  return Math.round(p.fee_details.filter((f) => f.fee_payer !== "payer").reduce((t, f) => t + (f.amount ?? 0), 0));
}

/**
 * Firma de los webhooks de MP (header x-signature: "ts=...,v1=..."). El manifiesto es
 * `id:{data.id};request-id:{x-request-id};ts:{ts};` firmado con HMAC-SHA256.
 */
export function firmaValida(params: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string;
  secreto: string;
}): boolean {
  const { xSignature, xRequestId, dataId, secreto } = params;
  if (!xSignature || !xRequestId) return false;
  const partes: Record<string, string> = {};
  for (const p of xSignature.split(",")) {
    const [k, v] = p.trim().split("=");
    if (k && v) partes[k] = v;
  }
  const { ts, v1 } = partes;
  if (!ts || !v1) return false;
  // MP pide el data.id en minúsculas si es alfanumérico.
  const manifiesto = `id:${dataId.toLowerCase()};request-id:${xRequestId};ts:${ts};`;
  const esperado = crypto.createHmac("sha256", secreto).update(manifiesto).digest("hex");
  const a = Buffer.from(v1);
  const b = Buffer.from(esperado);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
