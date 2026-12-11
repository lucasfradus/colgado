import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";

/**
 * La compra medida desde el servidor, cuando Mercado Pago confirma el pago. Cubre las
 * ventas que el navegador no llega a reportar (bloqueadores, pestaña cerrada al pagar).
 *
 * - GA4 Measurement Protocol: GA4_MEASUREMENT_ID + GA4_API_SECRET. Mismo transaction_id
 *   que el evento del navegador, GA4 deduplica.
 * - Meta Conversions API: META_PIXEL_ID + META_CAPI_TOKEN. Mismo event_id que el Pixel,
 *   Meta deduplica. Adaptado de ClicNet (src/lib/meta/conversions.ts).
 *
 * Solo se manda si el cliente aceptó las cookies: el servidor respeta la misma elección
 * que el banner. Sin variables configuradas, no hace nada.
 */

/** Lo que el checkout guarda del navegador en Pedido.medicion. */
export const medicionSchema = z.object({
  consentimiento: z.enum(["aceptado", "rechazado"]).nullable(),
  gaClientId: z.string().max(100).nullish(),
  fbp: z.string().max(200).nullish(),
  fbc: z.string().max(400).nullish(),
  ip: z.string().max(100).nullish(),
  userAgent: z.string().max(500).nullish(),
  url: z.string().max(500).nullish(),
});
export type Medicion = z.infer<typeof medicionSchema>;

/** event_id de la compra: el mismo en el navegador (dataLayer) y en el servidor. */
export function eventIdCompra(numero: number): string {
  return `compra-${numero}`;
}

/** Cookie _ga ("GA1.1.123456789.1700000000") → client_id de GA4 ("123456789.1700000000"). */
export function clientIdDeCookieGa(valor: string | undefined): string | null {
  if (!valor) return null;
  const m = /^GA\d\.\d+\.(\d+\.\d+)$/.exec(valor.trim());
  return m ? m[1] : null;
}

/** fbc a partir del fbclid guardado en la atribución, si no hay cookie _fbc. */
export function fbcDeFbclid(fbclid: string | undefined, fecha: Date): string | null {
  return fbclid ? `fb.1.${fecha.getTime()}.${fbclid}` : null;
}

export type CompraServidor = {
  numero: number;
  total: number;
  costoEnvio: number;
  pagadoEn: Date;
  email: string;
  nombre: string;
  telefono?: string | null;
  clienteId: string;
  items: { item_id: string; item_name: string; item_brand: string; item_category: string; item_variant: string; price: number; quantity: number }[];
  medicion: Medicion;
};

function sha256(v: string) {
  return createHash("sha256").update(v).digest("hex");
}

/** Teléfono argentino en las dos formas que Meta puede tener guardadas (con y sin el 9). Igual que ClicNet. */
export function variantesTelefono(telefono: string): string[] {
  let d = telefono.replace(/\D/g, "");
  if (!d) return [];
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("54")) d = d.slice(2);
  else if (d.startsWith("0")) d = d.slice(1);
  if (d.startsWith("9")) d = d.slice(1);
  if (d.length === 12) {
    for (const largo of [2, 3, 4]) {
      if (d.slice(largo, largo + 2) === "15") {
        d = d.slice(0, largo) + d.slice(largo + 2);
        break;
      }
    }
  }
  if (d.length === 10 && d.startsWith("15")) d = `11${d.slice(2)}`;
  if (d.length !== 10) return [`54${d}`];
  return [`549${d}`, `54${d}`];
}

function normalizar(v: string) {
  return v.normalize("NFC").trim().toLowerCase().replace(/\s+/g, " ");
}

export function cuerpoMeta(c: CompraServidor) {
  const [nombre, ...resto] = c.nombre.trim().split(/\s+/);
  const user_data: Record<string, unknown> = {
    em: [sha256(c.email.trim().toLowerCase())],
    external_id: [sha256(c.clienteId)],
    country: [sha256("ar")],
  };
  const tels = c.telefono ? variantesTelefono(c.telefono) : [];
  if (tels.length) user_data.ph = tels.map(sha256);
  if (nombre) user_data.fn = [sha256(normalizar(nombre))];
  if (resto.length) user_data.ln = [sha256(normalizar(resto.join(" ")))];
  if (c.medicion.ip) user_data.client_ip_address = c.medicion.ip;
  if (c.medicion.userAgent) user_data.client_user_agent = c.medicion.userAgent;
  if (c.medicion.fbp) user_data.fbp = c.medicion.fbp;
  if (c.medicion.fbc) user_data.fbc = c.medicion.fbc;

  // Meta descarta eventos de más de 7 días.
  const ahora = Math.floor(Date.now() / 1000);
  const t = Math.floor(c.pagadoEn.getTime() / 1000);
  const event_time = t > ahora || ahora - t > 7 * 86400 ? ahora : t;

  return {
    data: [
      {
        event_name: "Purchase",
        event_time,
        event_id: eventIdCompra(c.numero),
        action_source: "website",
        ...(c.medicion.url ? { event_source_url: c.medicion.url } : {}),
        user_data,
        custom_data: {
          value: c.total,
          currency: "ARS",
          order_id: String(c.numero),
          content_type: "product",
          content_ids: c.items.map((i) => i.item_id),
          contents: c.items.map((i) => ({ id: i.item_id, quantity: i.quantity, item_price: i.price })),
          num_items: c.items.reduce((t, i) => t + i.quantity, 0),
        },
      },
    ],
    ...(process.env.META_TEST_EVENT_CODE ? { test_event_code: process.env.META_TEST_EVENT_CODE } : {}),
  };
}

export function cuerpoGA4(c: CompraServidor) {
  return {
    // Sin cookie _ga (bloqueador), un id nuevo: la venta se registra igual, sin unir a la sesión.
    client_id: c.medicion.gaClientId ?? `${Math.floor(Math.random() * 1e10)}.${Math.floor(c.pagadoEn.getTime() / 1000)}`,
    timestamp_micros: c.pagadoEn.getTime() * 1000,
    events: [
      {
        name: "purchase",
        params: {
          transaction_id: String(c.numero),
          value: c.total,
          shipping: c.costoEnvio,
          currency: "ARS",
          items: c.items,
          engagement_time_msec: 1,
        },
      },
    ],
  };
}

async function post(nombre: string, url: string, body: unknown) {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error(`[conversiones] ${nombre} respondió ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return res.ok;
  } catch (e) {
    console.error(`[conversiones] ${nombre} falló`, e);
    return false;
  }
}

/** Best-effort: nunca tira. Devuelve a qué destinos se mandó. */
export async function enviarCompraServidor(c: CompraServidor): Promise<string[]> {
  if (c.medicion.consentimiento !== "aceptado") return [];
  const enviados: string[] = [];
  const { GA4_MEASUREMENT_ID: ga, GA4_API_SECRET: gaSecret, META_PIXEL_ID: pixel, META_CAPI_TOKEN: metaToken } = process.env;
  const tareas: Promise<void>[] = [];
  if (ga && gaSecret) {
    const url = `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(ga)}&api_secret=${encodeURIComponent(gaSecret)}`;
    tareas.push(post("GA4", url, cuerpoGA4(c)).then((ok) => void (ok && enviados.push("ga4"))));
  }
  if (pixel && metaToken) {
    const url = `https://graph.facebook.com/${process.env.META_GRAPH_VERSION ?? "v26.0"}/${encodeURIComponent(pixel)}/events?access_token=${encodeURIComponent(metaToken)}`;
    tareas.push(post("Meta", url, cuerpoMeta(c)).then((ok) => void (ok && enviados.push("meta"))));
  }
  await Promise.all(tareas);
  return enviados;
}
