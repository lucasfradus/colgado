import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { exigirAdmin } from "@/lib/admin-guard";
import { BarraAdmin } from "@/components/admin/BarraAdmin";
import { ESTADOS } from "@/lib/pedidos";
import { formatearPrecio } from "@/lib/variantes";
import type { EstadoPedido } from "@/generated/prisma/enums";

export const dynamic = "force-dynamic";

const FECHA = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" });

export default async function AdminPedidos({ searchParams }: PageProps<"/admin/pedidos">) {
  await exigirAdmin();
  const { estado: e } = await searchParams;
  const estado = typeof e === "string" && e in ESTADOS ? (e as EstadoPedido) : undefined;
  // Por defecto no se muestran los pendientes de pago: son carritos que no se pagaron (todavía).
  const where = estado ? { estado } : { estado: { not: "PENDIENTE_PAGO" as const } };
  const [pedidos, conteos] = await Promise.all([
    prisma.pedido.findMany({ where, orderBy: { creadoEn: "desc" }, take: 200, include: { cliente: true, _count: { select: { items: true } } } }),
    prisma.pedido.groupBy({ by: ["estado"], _count: true }),
  ]);
  const cuenta = (s: EstadoPedido) => conteos.find((c) => c.estado === s)?._count ?? 0;
  const chip = (activo: boolean) => `rounded-full px-3 py-1 text-xs ${activo ? "bg-tinta text-white" : "bg-white"}`;

  return (
    <>
      <BarraAdmin />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-2xl font-bold">Pedidos</h1>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/admin/pedidos" className={chip(!estado)}>Pagados y en curso</Link>
          {(Object.keys(ESTADOS) as EstadoPedido[]).map((s) => (
            <Link key={s} href={`/admin/pedidos?estado=${s}`} className={chip(estado === s)}>
              {ESTADOS[s].nombre} ({cuenta(s)})
            </Link>
          ))}
        </div>
        <table className="mt-6 w-full bg-white text-sm shadow-sm">
          <thead className="border-b text-left text-neutral-500">
            <tr>
              <th className="p-3">#</th>
              <th className="p-3">Fecha</th>
              <th className="p-3">Cliente</th>
              <th className="p-3">Cuadros</th>
              <th className="p-3 text-right">Total</th>
              <th className="p-3">Estado</th>
            </tr>
          </thead>
          <tbody>
            {pedidos.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-neutral-500">No hay pedidos.</td>
              </tr>
            )}
            {pedidos.map((p) => (
              <tr key={p.id} className="border-b last:border-0 hover:bg-neutral-50">
                <td className="p-3 font-semibold">
                  <Link href={`/admin/pedidos/${p.id}`} className="underline">{p.numero}</Link>
                </td>
                <td className="p-3">{FECHA.format(p.creadoEn)}</td>
                <td className="p-3">{p.cliente.nombre}<div className="text-xs text-neutral-500">{p.cliente.email}</div></td>
                <td className="p-3">{p._count.items}</td>
                <td className="p-3 text-right tabular-nums">{formatearPrecio(p.total)}</td>
                <td className="p-3">{ESTADOS[p.estado].nombre}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
