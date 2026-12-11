import "server-only";
import { prisma } from "./prisma";
import { SITE } from "./site";
import { formatearPrecio, nombreVariante } from "./variantes";
import type { OpcionesItem } from "./pedidos";

/**
 * Emails transaccionales por Resend (API HTTP, sin SDK).
 * - RESEND_API_KEY: clave de la cuenta de Resend (con el dominio verificado).
 * - EMAIL_REMITENTE: ej. "Colgado <hola@colgado.com.ar>".
 * Sin clave no se manda nada: se loguea y sigue. Nunca frena un pedido.
 */

export type Email = { para: string; asunto: string; html: string; texto: string; clave: string };

export function emailsConfigurados(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_REMITENTE);
}

export async function enviarEmail(e: Email): Promise<boolean> {
  if (!emailsConfigurados()) {
    console.log(`[emails] sin RESEND_API_KEY: no se manda "${e.asunto}" a ${e.para}`);
    return false;
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        // Resend descarta el reenvío con la misma clave (24 h): el webhook repetido no duplica emails.
        "Idempotency-Key": e.clave,
      },
      body: JSON.stringify({ from: process.env.EMAIL_REMITENTE, to: [e.para], subject: e.asunto, html: e.html, text: e.texto, reply_to: SITE.email }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error(`[emails] Resend respondió ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return res.ok;
  } catch (err) {
    console.error("[emails] falló el envío", err);
    return false;
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type DatosEmail = {
  numero: number;
  acceso: string;
  nombre: string;
  email: string;
  total: number;
  costoEnvio: number;
  envio: string | null;
  tracking?: string | null;
  items: { titulo: string; variante: string; cantidad: number; subtotal: number }[];
};

function marco(titulo: string, cuerpo: string) {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#f4f3ef;font-family:Helvetica,Arial,sans-serif;color:#111">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:12px;padding:32px">
<tr><td style="font-size:22px;font-weight:900;letter-spacing:-0.5px;text-transform:uppercase">Colgado</td></tr>
<tr><td style="padding-top:24px"><h1 style="margin:0;font-size:22px">${esc(titulo)}</h1></td></tr>
<tr><td style="padding-top:12px;font-size:15px;line-height:1.5">${cuerpo}</td></tr>
<tr><td style="padding-top:32px;font-size:12px;color:#8a8a86">¿Dudas? Respondé este email o escribinos a ${esc(SITE.email)}.</td></tr>
</table></td></tr></table></body></html>`;
}

function tablaItems(d: DatosEmail) {
  const filas = d.items
    .map((i) => `<tr><td style="padding:6px 0"><b>${esc(i.titulo)}</b><br><span style="color:#666">${esc(i.variante)} · x${i.cantidad}</span></td><td align="right">${formatearPrecio(i.subtotal)}</td></tr>`)
    .join("");
  return `<table role="presentation" width="100%" style="margin-top:16px;border-top:1px solid #eee;font-size:14px">${filas}
<tr><td style="padding-top:8px">Envío${d.envio ? ` (${esc(d.envio)})` : ""}</td><td align="right" style="padding-top:8px">${formatearPrecio(d.costoEnvio)}</td></tr>
<tr><td style="padding-top:8px;font-weight:bold">Total</td><td align="right" style="padding-top:8px;font-weight:bold">${formatearPrecio(d.total)}</td></tr></table>`;
}

const boton = (href: string, texto: string) =>
  `<p style="margin-top:24px"><a href="${esc(href)}" style="background:#111;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-weight:bold">${esc(texto)}</a></p>`;

export function emailCompra(d: DatosEmail): Email {
  const url = `${SITE.url}/pedido/${d.acceso}`;
  const nombre = d.nombre.split(" ")[0];
  return {
    para: d.email,
    clave: `compra-${d.numero}`,
    asunto: `Recibimos tu pago · Pedido #${d.numero}`,
    html: marco(
      `¡Gracias, ${nombre}!`,
      `Recibimos el pago de tu pedido <b>#${d.numero}</b>. Ahora lo imprimimos y lo armamos (3 a 5 días hábiles) y te avisamos cuando lo despachemos.${tablaItems(d)}${boton(url, "Ver mi pedido")}`,
    ),
    texto: `¡Gracias, ${nombre}! Recibimos el pago de tu pedido #${d.numero} por ${formatearPrecio(d.total)}. Lo imprimimos y armamos en 3 a 5 días hábiles y te avisamos cuando lo despachemos. Ver el pedido: ${url}`,
  };
}

export function emailDespacho(d: DatosEmail): Email {
  const url = `${SITE.url}/pedido/${d.acceso}`;
  const seguimiento = d.tracking ? `<p>Número de seguimiento${d.envio ? ` de ${esc(d.envio)}` : ""}: <b>${esc(d.tracking)}</b></p>` : "";
  return {
    para: d.email,
    clave: `despacho-${d.numero}`,
    asunto: `Tu cuadro está en camino · Pedido #${d.numero}`,
    html: marco("Tu cuadro está en camino", `Despachamos tu pedido <b>#${d.numero}</b>.${seguimiento}${boton(url, "Ver mi pedido")}`),
    texto: `Despachamos tu pedido #${d.numero}.${d.tracking ? ` Seguimiento: ${d.tracking}.` : ""} Ver el pedido: ${url}`,
  };
}

async function datosDePedido(pedidoId: string): Promise<DatosEmail> {
  const p = await prisma.pedido.findUniqueOrThrow({ where: { id: pedidoId }, include: { cliente: true, items: { include: { diseno: true } }, envio: true } });
  const envio = p.envioElegido as { nombre?: string } | null;
  return {
    numero: p.numero,
    acceso: p.acceso,
    nombre: p.cliente.nombre,
    email: p.cliente.email,
    total: p.total,
    costoEnvio: p.costoEnvio,
    envio: envio?.nombre ?? null,
    tracking: p.envio?.tracking,
    items: p.items.map((i) => ({
      titulo: i.diseno.titulo,
      variante: nombreVariante(i.opciones as unknown as OpcionesItem),
      cantidad: i.cantidad,
      subtotal: i.precioUnitario * i.cantidad,
    })),
  };
}

export async function avisarCompra(pedidoId: string) {
  try {
    await enviarEmail(emailCompra(await datosDePedido(pedidoId)));
  } catch (e) {
    console.error("[emails] aviso de compra", e);
  }
}

export async function avisarDespacho(pedidoId: string) {
  try {
    await enviarEmail(emailDespacho(await datosDePedido(pedidoId)));
  } catch (e) {
    console.error("[emails] aviso de despacho", e);
  }
}
