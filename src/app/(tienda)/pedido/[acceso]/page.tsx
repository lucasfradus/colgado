import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ESTADOS, itemGA4DeLinea, procesarPagoMP, vistaDeItem, type OpcionesItem } from "@/lib/pedidos";
import { mpConfigurado } from "@/lib/mercadopago";
import { eventIdCompra } from "@/lib/conversiones";
import { formatearPrecio, nombreVariante } from "@/lib/variantes";
import { MiniaturaCuadro } from "@/components/carrito/MiniaturaCuadro";
import { CompraConfirmada } from "@/components/carrito/CompraConfirmada";
import { BotonWhatsapp } from "@/components/BotonWhatsapp";
import { reintentarPago } from "../../acciones";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tu pedido", robots: { index: false } };

const cargar = (acceso: string) =>
  prisma.pedido.findUnique({
    where: { acceso },
    include: { cliente: true, items: { include: { diseno: true } }, pagos: { orderBy: { creadoEn: "desc" } }, envio: true },
  });

export default async function Pedido({ params, searchParams }: PageProps<"/pedido/[acceso]">) {
  const { acceso } = await params;
  if (!z.uuid().safeParse(acceso).success) notFound();
  let pedido = await cargar(acceso);
  if (!pedido) notFound();

  // Al volver de Mercado Pago se confirma el pago sin esperar el webhook (en local no hay webhook).
  const sp = await searchParams;
  const paymentId = typeof sp.payment_id === "string" ? sp.payment_id : undefined;
  if (paymentId && pedido.estado === "PENDIENTE_PAGO" && mpConfigurado()) {
    try {
      await procesarPagoMP(paymentId);
      pedido = (await cargar(acceso))!;
    } catch (e) {
      console.error("[pedido] no se pudo consultar el pago al volver de MP", e);
    }
  }

  const estado = ESTADOS[pedido.estado];
  const pagado = !["PENDIENTE_PAGO", "CANCELADO"].includes(pedido.estado);
  const ultimoPago = pedido.pagos[0];
  const rechazado = !pagado && (ultimoPago?.estado === "rejected" || sp.collection_status === "rejected");
  const pendienteMP = !pagado && (ultimoPago?.estado === "pending" || ultimoPago?.estado === "in_process" || sp.collection_status === "pending");
  const direccion = pedido.direccion as Record<string, string>;
  const envio = pedido.envioElegido as { nombre: string; plazo: string } | null;

  const lineas = pedido.items.map((i) => {
    const o = i.opciones as unknown as OpcionesItem;
    const variante = nombreVariante(o);
    return { i, o, variante, vista: vistaDeItem(o), ga: itemGA4DeLinea({ slug: i.diseno.slug, titulo: i.diseno.titulo, categoria: i.diseno.categoria, variante, precioUnitario: i.precioUnitario, cantidad: i.cantidad }) };
  });

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      {pagado && <CompraConfirmada numero={pedido.numero} total={pedido.total} envio={pedido.costoEnvio} eventId={eventIdCompra(pedido.numero)} items={lineas.map((l) => l.ga)} />}

      <p className="text-sm text-neutral-500">Pedido #{pedido.numero}</p>
      <h1 className="mt-1 text-3xl font-black tracking-tight uppercase">
        {pagado ? "¡Gracias por tu compra!" : rechazado ? "El pago no se aprobó" : "Tu pedido"}
      </h1>
      <p className="mt-3 text-lg">{rechazado ? "Podés intentar de nuevo con otro medio de pago" : pendienteMP ? "Mercado Pago está procesando el pago. Te avisamos por email cuando se acredite" : estado.cliente}.</p>

      {!pagado && pedido.estado === "PENDIENTE_PAGO" && !pendienteMP && (
        <form action={reintentarPago.bind(null, pedido.acceso)} className="mt-6">
          <button className="rounded-full bg-[#009ee3] px-6 py-3 font-semibold text-white">{rechazado ? "Reintentar el pago" : "Pagar con Mercado Pago"}</button>
        </form>
      )}

      {pagado && (
        <ol className="mt-8 grid gap-3 text-sm sm:grid-cols-3">
          {["Imprimimos y armamos tu cuadro (3 a 5 días hábiles)", "Lo despachamos y te mandamos el seguimiento", "Lo recibís listo para colgar"].map((t, n) => (
            <li key={n} className="rounded-xl bg-white p-4 shadow-sm">
              <span className="text-2xl font-black">{n + 1}</span>
              <p className="mt-1 text-neutral-700">{t}</p>
            </li>
          ))}
        </ol>
      )}

      <section className="mt-10 rounded-2xl bg-white p-6 shadow-sm">
        <ul className="space-y-4">
          {lineas.map(({ i, o, variante, vista }) => (
            <li key={i.id} className="flex gap-4">
              <MiniaturaCuadro vista={vista} terminacion={o.terminacion} colorMarco={o.colorMarco} titulo={i.diseno.titulo} />
              <div className="flex-1 text-sm">
                <p className="font-bold uppercase">{i.diseno.titulo}</p>
                <p className="text-neutral-600">{variante}</p>
                <p className="text-neutral-600">x{i.cantidad}</p>
              </div>
              <p className="text-sm tabular-nums">{formatearPrecio(i.precioUnitario * i.cantidad)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-6 space-y-1 border-t border-black/10 pt-4 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd className="tabular-nums">{formatearPrecio(pedido.subtotal)}</dd></div>
          <div className="flex justify-between"><dt>Envío{envio ? ` (${envio.nombre})` : ""}</dt><dd className="tabular-nums">{formatearPrecio(pedido.costoEnvio)}</dd></div>
          <div className="flex justify-between pt-2 text-lg font-bold"><dt>Total</dt><dd className="tabular-nums">{formatearPrecio(pedido.total)}</dd></div>
        </dl>
      </section>

      <section className="mt-6 grid gap-6 text-sm sm:grid-cols-2">
        <div>
          <h2 className="mb-1 font-semibold">Entrega</h2>
          <p className="text-neutral-700">
            {direccion.calle} {direccion.numero}{direccion.piso ? `, ${direccion.piso}` : ""}<br />
            {direccion.localidad}, {direccion.provincia} ({direccion.codigoPostal})
          </p>
          {envio && <p className="mt-1 text-neutral-500">{envio.nombre}: {envio.plazo}</p>}
          {pedido.envio?.tracking && <p className="mt-1">Seguimiento: <span className="font-mono">{pedido.envio.tracking}</span></p>}
        </div>
        <div>
          <h2 className="mb-1 font-semibold">Contacto</h2>
          <p className="text-neutral-700">{pedido.cliente.nombre}<br />{pedido.cliente.email}</p>
        </div>
      </section>

      <p className="mt-10 text-sm text-neutral-600">
        Guardá esta página para ver el estado de tu pedido, o buscalo en <Link href="/seguimiento" className="underline">Seguimiento</Link> con el número y tu email.
      </p>
      <BotonWhatsapp ubicacion="pedido" mensaje={`Hola! Tengo una consulta sobre mi pedido #${pedido.numero}.`} className="mt-4 inline-flex rounded-full border border-black/15 px-5 py-2.5 text-sm font-medium">
        Consultar por WhatsApp
      </BotonWhatsapp>
    </div>
  );
}
