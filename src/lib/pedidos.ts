import "server-only";
import { z } from "zod";
import { prisma } from "./prisma";
import { Prisma } from "@/generated/prisma/client";
import type { Categoria, ColorMarco, EstadoPedido, Medida, Terminacion } from "@/generated/prisma/enums";
import { CondicionIva } from "@/generated/prisma/enums";
import { vistaPersonalizada, type NombrePaleta } from "./personalizacion";
import { parsearCampos, CATEGORIAS, type DisenoVista } from "./plantillas";
import { nombreVariante } from "./variantes";
import { carritoSchema, type ItemCarrito } from "./carrito";
import { cotizarEnvio, PROVINCIAS, type OpcionEnvio } from "./envios";
import { comisionDe, obtenerPago, type PagoMP } from "./mercadopago";
import { enviarCompraServidor, medicionSchema, type Medicion } from "./conversiones";
import { avisarCompra } from "./emails";

/* ---------- Líneas del carrito, recalculadas en el servidor ---------- */

export type Linea = {
  indice: number;
  slug: string;
  disenoId: string;
  titulo: string;
  categoria: Categoria;
  varianteId: string;
  seleccion: { medida: Medida; terminacion: Terminacion; colorMarco: ColorMarco };
  variante: string;
  precioUnitario: number;
  cantidad: number;
  subtotal: number;
  pesoGramos: number;
  vista: DisenoVista;
  /** Lo que se guarda en ItemPedido.opciones. */
  opciones: OpcionesItem;
};

/** ItemPedido.opciones: alcanza para volver a dibujar el póster y regenerar el archivo de impresión. */
export type OpcionesItem = {
  medida: Medida;
  terminacion: Terminacion;
  colorMarco: ColorMarco;
  paletaNombre: NombrePaleta;
  /** Paleta ya aplicada, por si el diseño cambia después de la compra. */
  paleta: string[];
  campos: Record<string, unknown>;
  plantilla: DisenoVista["plantilla"];
  imagenUrl: string | null;
};

export async function armarLineas(items: ItemCarrito[]): Promise<{ lineas: Linea[]; invalidos: number[] }> {
  const [disenos, variantes] = await Promise.all([
    prisma.diseno.findMany({ where: { slug: { in: items.map((i) => i.slug) }, activo: true } }),
    prisma.variante.findMany({ where: { id: { in: items.map((i) => i.varianteId) }, activa: true } }),
  ]);
  const lineas: Linea[] = [];
  const invalidos: number[] = [];
  items.forEach((item, indice) => {
    const d = disenos.find((x) => x.slug === item.slug);
    const v = variantes.find((x) => x.id === item.varianteId);
    if (!d || !v) return void invalidos.push(indice);
    let vista: DisenoVista;
    try {
      // Lo que no mande el cliente queda como en el diseño.
      const base = parsearCampos(d.plantilla, d.campos) as Record<string, unknown>;
      vista = vistaPersonalizada(d, { campos: { ...base, ...item.campos }, paleta: item.paleta });
    } catch {
      return void invalidos.push(indice);
    }
    const seleccion = { medida: v.medida, terminacion: v.terminacion, colorMarco: v.colorMarco };
    lineas.push({
      indice,
      slug: d.slug,
      disenoId: d.id,
      titulo: d.titulo,
      categoria: d.categoria,
      varianteId: v.id,
      seleccion,
      variante: nombreVariante(seleccion),
      precioUnitario: v.precio,
      cantidad: item.cantidad,
      subtotal: v.precio * item.cantidad,
      pesoGramos: v.pesoGramos,
      vista,
      opciones: {
        ...seleccion,
        paletaNombre: item.paleta,
        paleta: vista.paleta,
        campos: vista.campos as Record<string, unknown>,
        plantilla: vista.plantilla,
        imagenUrl: d.imagenUrl,
      },
    });
  });
  return { lineas, invalidos };
}

export function cotizarLineas(cp: string, lineas: Linea[]): OpcionEnvio[] {
  return cotizarEnvio(
    cp,
    lineas.map((l) => ({ pesoGramos: l.pesoGramos, cantidad: l.cantidad })),
  );
}

/** Ítem de GA4 de una línea (el navegador y el servidor mandan los mismos). */
export function itemGA4DeLinea(l: { slug: string; titulo: string; categoria: Categoria; variante: string; precioUnitario: number; cantidad: number }) {
  return {
    item_id: l.slug,
    item_name: l.titulo,
    item_brand: "Colgado",
    item_category: CATEGORIAS[l.categoria].nombre,
    item_variant: l.variante,
    price: l.precioUnitario,
    quantity: l.cantidad,
  };
}

/* ---------- Checkout ---------- */

const texto = (min: number, max: number) => z.string().trim().min(min).max(max);

export const checkoutSchema = z.object({
  email: z.email().trim().toLowerCase().max(200),
  nombre: texto(3, 120),
  telefono: texto(6, 40),
  documento: z
    .string()
    .trim()
    .transform((s) => s.replace(/[.\-\s]/g, ""))
    .pipe(z.string().regex(/^\d{7,11}$/, "DNI o CUIT inválido")),
  condicionIva: z.enum(CondicionIva),
  direccion: z.object({
    calle: texto(2, 120),
    numero: texto(1, 20),
    piso: z.string().trim().max(40).default(""),
    localidad: texto(2, 120),
    provincia: z.enum(PROVINCIAS),
    codigoPostal: texto(4, 10),
    indicaciones: z.string().trim().max(300).default(""),
  }),
  envioId: z.string().min(1).max(40),
  items: carritoSchema.min(1),
  consentimiento: medicionSchema.shape.consentimiento,
});
export type DatosCheckout = z.input<typeof checkoutSchema>;

export class ErrorCheckout extends Error {}

export async function crearPedido(
  datos: z.output<typeof checkoutSchema>,
  extra: { atribucion: Prisma.InputJsonValue | null; medicion: Medicion },
) {
  const { lineas, invalidos } = await armarLineas(datos.items);
  if (invalidos.length || !lineas.length) throw new ErrorCheckout("Algún cuadro del carrito ya no está disponible. Revisá el carrito.");
  const envio = cotizarLineas(datos.direccion.codigoPostal, lineas).find((o) => o.id === datos.envioId);
  if (!envio) throw new ErrorCheckout("Elegí una opción de envío válida para tu código postal.");
  const subtotal = lineas.reduce((t, l) => t + l.subtotal, 0);

  return prisma.$transaction(async (tx) => {
    const cliente = await tx.cliente.upsert({
      where: { email: datos.email },
      create: { email: datos.email, nombre: datos.nombre, telefono: datos.telefono, documento: datos.documento, condicionIva: datos.condicionIva },
      update: { nombre: datos.nombre, telefono: datos.telefono, documento: datos.documento, condicionIva: datos.condicionIva },
    });
    const pedido = await tx.pedido.create({
      data: {
        clienteId: cliente.id,
        subtotal,
        costoEnvio: envio.precio,
        total: subtotal + envio.precio,
        direccion: datos.direccion,
        envioElegido: envio,
        atribucion: extra.atribucion ?? Prisma.JsonNull,
        medicion: extra.medicion,
        items: {
          create: lineas.map((l) => ({
            disenoId: l.disenoId,
            varianteId: l.varianteId,
            cantidad: l.cantidad,
            precioUnitario: l.precioUnitario,
            opciones: l.opciones as unknown as Prisma.InputJsonValue,
          })),
        },
      },
    });
    return { pedido, cliente, lineas, envio };
  });
}

/* ---------- Pagos ---------- */

/** Estados que todavía se pueden devolver por Mercado Pago (antes del despacho). */
const DEVOLVIBLES: EstadoPedido[] = ["PAGADO", "PARA_PRODUCIR", "EN_PRODUCCION"];

/**
 * Registra un pago de MP y, si se aprobó por el total, marca el pedido como pagado.
 * Idempotente: el webhook y la vuelta del cliente pueden llegar a la vez o repetirse.
 */
export async function registrarPago(p: PagoMP): Promise<{ pedidoId: string; pagado: boolean } | null> {
  if (!p.external_reference) return null;
  const pedido = await prisma.pedido.findUnique({ where: { id: p.external_reference }, select: { id: true, total: true, estado: true } });
  if (!pedido) {
    console.warn(`[pagos] pago ${p.id} con external_reference desconocida`);
    return null;
  }
  const datos = {
    estado: p.status,
    estadoDetalle: p.status_detail ?? null,
    medio: p.payment_method_id ?? null,
    monto: Math.round(p.transaction_amount ?? 0),
    comision: comisionDe(p),
    acreditacionEn: p.money_release_date ? new Date(p.money_release_date) : null,
  };
  await prisma.pago.upsert({
    where: { mpPaymentId: p.id },
    create: { pedidoId: pedido.id, mpPaymentId: p.id, ...datos },
    update: datos,
  });

  if (p.status === "approved") {
    if (datos.monto < pedido.total) {
      console.error(`[pagos] pedido ${pedido.id}: pago ${p.id} por ${datos.monto}, menor al total ${pedido.total}`);
      return { pedidoId: pedido.id, pagado: false };
    }
    const pagado = await marcarPagado(pedido.id, p.date_approved ? new Date(p.date_approved) : new Date());
    return { pedidoId: pedido.id, pagado };
  }
  if ((p.status === "refunded" || p.status === "charged_back") && DEVOLVIBLES.includes(pedido.estado)) {
    await prisma.pedido.update({ where: { id: pedido.id }, data: { estado: "DEVUELTO" } });
  }
  return { pedidoId: pedido.id, pagado: false };
}

export async function procesarPagoMP(paymentId: string) {
  const p = await obtenerPago(paymentId);
  return p ? registrarPago(p) : null;
}

/** Pasa el pedido a PAGADO una sola vez. Devuelve true solo en esa transición. */
export async function marcarPagado(pedidoId: string, cuando: Date): Promise<boolean> {
  const r = await prisma.pedido.updateMany({
    where: { id: pedidoId, estado: { in: ["PENDIENTE_PAGO", "CANCELADO"] } },
    data: { estado: "PAGADO", pagadoEn: cuando },
  });
  if (r.count === 1) await Promise.all([medirCompraServidor(pedidoId), avisarCompra(pedidoId)]);
  return r.count === 1;
}

/** Manda la compra a GA4 y Meta desde el servidor, una sola vez por pedido. */
export async function medirCompraServidor(pedidoId: string) {
  const reclamo = await prisma.pedido.updateMany({
    where: { id: pedidoId, conversionEnviadaEn: null, pagadoEn: { not: null } },
    data: { conversionEnviadaEn: new Date() },
  });
  if (reclamo.count !== 1) return;
  const p = await prisma.pedido.findUniqueOrThrow({
    where: { id: pedidoId },
    include: { cliente: true, items: { include: { diseno: true } } },
  });
  const medicion = medicionSchema.safeParse(p.medicion);
  if (!medicion.success) return;
  await enviarCompraServidor({
    numero: p.numero,
    total: p.total,
    costoEnvio: p.costoEnvio,
    pagadoEn: p.pagadoEn!,
    email: p.cliente.email,
    nombre: p.cliente.nombre,
    telefono: p.cliente.telefono,
    clienteId: p.cliente.id,
    items: p.items.map((i) => {
      const o = i.opciones as unknown as OpcionesItem;
      return itemGA4DeLinea({
        slug: i.diseno.slug,
        titulo: i.diseno.titulo,
        categoria: i.diseno.categoria,
        variante: nombreVariante(o),
        precioUnitario: i.precioUnitario,
        cantidad: i.cantidad,
      });
    }),
    medicion: medicion.data,
  });
}

/** Vista del póster de un ítem ya comprado (tal cual lo eligió el cliente). */
export function vistaDeItem(opciones: unknown): DisenoVista {
  const o = opciones as OpcionesItem;
  return { plantilla: o.plantilla, campos: parsearCampos(o.plantilla, o.campos), paleta: o.paleta, imagenUrl: o.imagenUrl } as DisenoVista;
}

export const ESTADOS: Record<EstadoPedido, { nombre: string; cliente: string }> = {
  PENDIENTE_PAGO: { nombre: "Pendiente de pago", cliente: "Esperando la confirmación del pago" },
  PAGADO: { nombre: "Pagado", cliente: "Pago aprobado. Estamos preparando tu cuadro" },
  PARA_PRODUCIR: { nombre: "Para producir", cliente: "Pago aprobado. Estamos preparando tu cuadro" },
  EN_PRODUCCION: { nombre: "En producción", cliente: "Estamos imprimiendo y armando tu cuadro" },
  DESPACHADO: { nombre: "Despachado", cliente: "Tu cuadro está en camino" },
  ENTREGADO: { nombre: "Entregado", cliente: "Entregado. ¡Que lo disfrutes!" },
  CANCELADO: { nombre: "Cancelado", cliente: "Pedido cancelado" },
  DEVUELTO: { nombre: "Devuelto", cliente: "Pago devuelto" },
};
