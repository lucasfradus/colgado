"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { carritoSchema } from "@/lib/carrito";
import {
  armarLineas,
  checkoutSchema,
  cotizarLineas,
  crearPedido,
  ErrorCheckout,
  itemGA4DeLinea,
  marcarPagado,
  type Linea,
} from "@/lib/pedidos";
import { crearPreferencia, mpConfigurado, pagoSimuladoHabilitado } from "@/lib/mercadopago";
import { COOKIE_PRIMER_TOQUE, COOKIE_ULTIMO_TOQUE, leerToque } from "@/lib/atribucion";
import { clientIdDeCookieGa, fbcDeFbclid, type Medicion } from "@/lib/conversiones";
import { ipDe, permitir } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { SITE } from "@/lib/site";
import type { OpcionEnvio } from "@/lib/envios";
import { nombreVariante } from "@/lib/variantes";

/** Lo que necesita el navegador de cada línea (sin pesos ni ids internos de diseño). */
export type LineaCarrito = Pick<Linea, "indice" | "slug" | "titulo" | "categoria" | "seleccion" | "variante" | "precioUnitario" | "cantidad" | "subtotal" | "vista"> & {
  item: ReturnType<typeof itemGA4DeLinea>;
};

export async function cotizarCarrito(items: unknown): Promise<{ lineas: LineaCarrito[]; invalidos: number[] }> {
  const r = carritoSchema.safeParse(items);
  if (!r.success) return { lineas: [], invalidos: [] };
  const { lineas, invalidos } = await armarLineas(r.data);
  return {
    invalidos,
    lineas: lineas.map((l) => ({
      indice: l.indice,
      slug: l.slug,
      titulo: l.titulo,
      categoria: l.categoria,
      seleccion: l.seleccion,
      variante: l.variante,
      precioUnitario: l.precioUnitario,
      cantidad: l.cantidad,
      subtotal: l.subtotal,
      vista: l.vista,
      item: itemGA4DeLinea(l),
    })),
  };
}

export async function cotizarEnvioCarrito(items: unknown, cp: string): Promise<OpcionEnvio[]> {
  const r = carritoSchema.safeParse(items);
  if (!r.success || typeof cp !== "string") return [];
  const { lineas } = await armarLineas(r.data);
  return cotizarLineas(cp.slice(0, 10), lineas);
}

export type ResultadoCompra = { ok: true; url: string; numero: number } | { ok: false; error: string };

export async function iniciarCompra(datos: unknown): Promise<ResultadoCompra> {
  const h = await headers();
  const ip = ipDe(h);
  if (!permitir(`checkout:${ip}`, 10, 10 * 60_000)) return { ok: false, error: "Demasiados intentos. Probá de nuevo en unos minutos." };

  const r = checkoutSchema.safeParse(datos);
  if (!r.success) {
    const campo = r.error.issues[0]?.path.join(".") ?? "";
    return { ok: false, error: `Revisá los datos del formulario${campo ? ` (${campo})` : ""}.` };
  }
  if (!mpConfigurado() && !pagoSimuladoHabilitado()) {
    return { ok: false, error: "El pago online todavía no está habilitado. Escribinos por WhatsApp y te pasamos el link de pago." };
  }

  const c = await cookies();
  const primer = leerToque(c.get(COOKIE_PRIMER_TOQUE)?.value);
  const ultimo = leerToque(c.get(COOKIE_ULTIMO_TOQUE)?.value);
  const ahora = new Date();
  const fbclid = ultimo?.clickId?.tipo === "fbclid" ? ultimo.clickId.valor : undefined;
  const medicion: Medicion = {
    consentimiento: r.data.consentimiento,
    gaClientId: clientIdDeCookieGa(c.get("_ga")?.value),
    fbp: c.get("_fbp")?.value ?? null,
    fbc: c.get("_fbc")?.value ?? fbcDeFbclid(fbclid, ultimo ? new Date(ultimo.fecha) : ahora),
    ip,
    userAgent: h.get("user-agent")?.slice(0, 500) ?? null,
    url: `${SITE.url}/checkout`,
  };

  let creado;
  try {
    creado = await crearPedido(r.data, { atribucion: primer || ultimo ? { primerToque: primer, ultimoToque: ultimo } : null, medicion });
  } catch (e) {
    if (e instanceof ErrorCheckout) return { ok: false, error: e.message };
    console.error("[checkout] no se pudo crear el pedido", e);
    return { ok: false, error: "No pudimos crear el pedido. Probá de nuevo en un rato." };
  }
  const { pedido, cliente, lineas } = creado;

  if (!mpConfigurado()) {
    return { ok: true, numero: pedido.numero, url: `/pedido/${pedido.acceso}/pago-simulado` };
  }
  try {
    const pref = await crearPreferencia({
      pedidoId: pedido.id,
      acceso: pedido.acceso,
      numero: pedido.numero,
      email: cliente.email,
      nombre: cliente.nombre,
      costoEnvio: pedido.costoEnvio,
      sitio: SITE.url,
      items: lineas.map((l) => ({
        id: l.slug,
        title: `Cuadro ${l.titulo} · ${l.variante}`.slice(0, 250),
        quantity: l.cantidad,
        unit_price: l.precioUnitario,
      })),
    });
    await prisma.pedido.update({ where: { id: pedido.id }, data: { mpPreferenciaId: pref.id } });
    return { ok: true, numero: pedido.numero, url: pref.initPoint };
  } catch (e) {
    console.error(`[checkout] preferencia de MP del pedido ${pedido.numero}`, e);
    return { ok: false, error: "Mercado Pago no respondió. Probá de nuevo en un momento." };
  }
}

const accesoSchema = z.uuid();

/** Solo con MP_SIMULADO=si y sin token de MP: aprueba o rechaza el pago de prueba. */
export async function resolverPagoSimulado(acceso: string, aprobar: boolean): Promise<void> {
  if (!pagoSimuladoHabilitado() || !accesoSchema.safeParse(acceso).success) return;
  const pedido = await prisma.pedido.findUnique({ where: { acceso }, select: { id: true, total: true, estado: true } });
  if (!pedido || pedido.estado !== "PENDIENTE_PAGO") return;
  await prisma.pago.create({
    data: {
      pedidoId: pedido.id,
      mpPaymentId: `SIM-${Date.now()}`,
      estado: aprobar ? "approved" : "rejected",
      estadoDetalle: "simulado",
      medio: "simulado",
      monto: pedido.total,
    },
  });
  if (aprobar) await marcarPagado(pedido.id, new Date());
  redirect(`/pedido/${acceso}`);
}

/** Nuevo intento de pago de un pedido pendiente (por ejemplo, después de un rechazo). */
export async function reintentarPago(acceso: string): Promise<void> {
  if (!accesoSchema.safeParse(acceso).success) return;
  const pedido = await prisma.pedido.findUnique({
    where: { acceso },
    include: { cliente: true, items: { include: { diseno: true, variante: true } } },
  });
  if (!pedido || pedido.estado !== "PENDIENTE_PAGO") redirect(`/pedido/${acceso}`);
  if (!mpConfigurado()) redirect(pagoSimuladoHabilitado() ? `/pedido/${acceso}/pago-simulado` : `/pedido/${acceso}`);
  const pref = await crearPreferencia({
    pedidoId: pedido.id,
    acceso: pedido.acceso,
    numero: pedido.numero,
    email: pedido.cliente.email,
    nombre: pedido.cliente.nombre,
    costoEnvio: pedido.costoEnvio,
    sitio: SITE.url,
    items: pedido.items.map((i) => ({
      id: i.diseno.slug,
      title: `Cuadro ${i.diseno.titulo} · ${nombreVariante(i.variante)}`.slice(0, 250),
      quantity: i.cantidad,
      unit_price: i.precioUnitario,
    })),
  });
  await prisma.pedido.update({ where: { id: pedido.id }, data: { mpPreferenciaId: pref.id } });
  redirect(pref.initPoint);
}

/** Seguimiento: con el número de pedido y el email lleva a la página del pedido. */
export async function buscarPedido(form: FormData): Promise<void> {
  const ip = ipDe(await headers());
  if (!permitir(`seguimiento:${ip}`, 20, 10 * 60_000)) redirect("/seguimiento?error=limite");
  const numero = Number(String(form.get("numero") ?? "").replace(/\D/g, ""));
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!Number.isInteger(numero) || numero <= 0 || !email) redirect("/seguimiento?error=1");
  const pedido = await prisma.pedido.findFirst({ where: { numero, cliente: { email } }, select: { acceso: true } });
  if (!pedido) redirect("/seguimiento?error=1");
  redirect(`/pedido/${pedido.acceso}`);
}
