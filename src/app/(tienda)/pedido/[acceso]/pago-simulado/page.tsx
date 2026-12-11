import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { pagoSimuladoHabilitado } from "@/lib/mercadopago";
import { formatearPrecio } from "@/lib/variantes";
import { resolverPagoSimulado } from "../../../acciones";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Pago de prueba", robots: { index: false } };

/** Reemplaza a Mercado Pago mientras no hay credenciales (MP_SIMULADO=si). */
export default async function PagoSimulado({ params }: PageProps<"/pedido/[acceso]/pago-simulado">) {
  const { acceso } = await params;
  if (!pagoSimuladoHabilitado() || !z.uuid().safeParse(acceso).success) notFound();
  const pedido = await prisma.pedido.findUnique({ where: { acceso }, select: { numero: true, total: true, estado: true } });
  if (!pedido) notFound();
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <p className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">Modo de prueba: no se cobra nada</p>
      <h1 className="mt-4 text-2xl font-black uppercase">Pago simulado</h1>
      <p className="mt-2 text-neutral-600">
        Pedido #{pedido.numero} por <strong>{formatearPrecio(pedido.total)}</strong>. Cuando estén las credenciales de Mercado Pago, acá aparece el checkout real.
      </p>
      {pedido.estado === "PENDIENTE_PAGO" ? (
        <div className="mt-8 flex justify-center gap-3">
          <form action={resolverPagoSimulado.bind(null, acceso, false)}>
            <button className="rounded-full border border-black/15 px-5 py-3 font-medium">Rechazar</button>
          </form>
          <form action={resolverPagoSimulado.bind(null, acceso, true)}>
            <button className="rounded-full bg-[#009ee3] px-6 py-3 font-semibold text-white">Aprobar pago</button>
          </form>
        </div>
      ) : (
        <p className="mt-8">Este pedido ya no está pendiente.</p>
      )}
    </div>
  );
}
