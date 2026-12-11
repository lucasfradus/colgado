import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { exigirAdmin } from "@/lib/admin-guard";
import { BarraAdmin } from "@/components/admin/BarraAdmin";
import { MiniaturaCuadro } from "@/components/carrito/MiniaturaCuadro";
import { ESTADOS, vistaDeItem, type OpcionesItem } from "@/lib/pedidos";
import { PALETAS } from "@/lib/personalizacion";
import { formatearPrecio, nombreVariante } from "@/lib/variantes";
import { leerToque } from "@/lib/atribucion";
import type { EstadoPedido } from "@/generated/prisma/enums";
import { cambiarEstado } from "../acciones";

export const dynamic = "force-dynamic";

const FECHA = new Intl.DateTimeFormat("es-AR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" });

export default async function AdminPedido({ params }: PageProps<"/admin/pedidos/[id]">) {
  await exigirAdmin();
  const { id } = await params;
  const p = await prisma.pedido.findUnique({
    where: { id },
    include: { cliente: true, items: { include: { diseno: true } }, pagos: { orderBy: { creadoEn: "desc" } }, envio: true },
  });
  if (!p) notFound();
  const dir = p.direccion as Record<string, string>;
  const envio = p.envioElegido as { nombre: string; plazo: string } | null;
  const atrib = p.atribucion as { primerToque?: unknown; ultimoToque?: unknown } | null;
  const toques = [
    ["Primer toque", leerToque(JSON.stringify(atrib?.primerToque ?? null))],
    ["Último toque", leerToque(JSON.stringify(atrib?.ultimoToque ?? null))],
  ] as const;

  return (
    <>
      <BarraAdmin />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <Link href="/admin/pedidos" className="text-sm underline">← Pedidos</Link>
        <div className="mt-2 flex flex-wrap items-baseline gap-4">
          <h1 className="text-2xl font-bold">Pedido #{p.numero}</h1>
          <span className="rounded-full bg-white px-3 py-1 text-sm">{ESTADOS[p.estado].nombre}</span>
          <span className="text-sm text-neutral-500">Creado {FECHA.format(p.creadoEn)}{p.pagadoEn ? ` · pagado ${FECHA.format(p.pagadoEn)}` : ""}</span>
          <Link href={`/pedido/${p.acceso}`} target="_blank" className="text-sm underline">Ver como cliente</Link>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <section className="rounded bg-white p-5 shadow-sm">
            <h2 className="mb-3 font-semibold">Cuadros</h2>
            <ul className="space-y-4">
              {p.items.map((i) => {
                const o = i.opciones as unknown as OpcionesItem;
                return (
                  <li key={i.id} className="flex gap-4">
                    <MiniaturaCuadro vista={vistaDeItem(o)} terminacion={o.terminacion} colorMarco={o.colorMarco} titulo={i.diseno.titulo} />
                    <div className="flex-1 text-sm">
                      <p className="font-bold">{i.diseno.titulo} <span className="font-normal text-neutral-500">x{i.cantidad}</span></p>
                      <p>{nombreVariante(o)}</p>
                      <p className="text-neutral-500">Paleta {PALETAS[o.paletaNombre]?.toLowerCase() ?? o.paletaNombre}</p>
                      <div className="mt-2 flex gap-2">
                        <a href={`/admin/pedidos/${p.id}/imprimir/${i.id}/png`} className="rounded bg-tinta px-3 py-1.5 text-xs font-semibold text-white">
                          Descargar PNG 300 DPI
                        </a>
                        <Link href={`/admin/pedidos/${p.id}/imprimir/${i.id}`} target="_blank" className="rounded border px-3 py-1.5 text-xs font-semibold">
                          Ver a tamaño de diseño
                        </Link>
                      </div>
                    </div>
                    <p className="text-sm tabular-nums">{formatearPrecio(i.precioUnitario * i.cantidad)}</p>
                  </li>
                );
              })}
            </ul>
            <dl className="mt-5 space-y-1 border-t pt-3 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatearPrecio(p.subtotal)}</dd></div>
              <div className="flex justify-between"><dt>Envío {envio ? `(${envio.nombre})` : ""}</dt><dd>{formatearPrecio(p.costoEnvio)}</dd></div>
              <div className="flex justify-between font-bold"><dt>Total</dt><dd>{formatearPrecio(p.total)}</dd></div>
            </dl>
          </section>

          <div className="space-y-6">
            <section className="rounded bg-white p-5 text-sm shadow-sm">
              <h2 className="mb-3 font-semibold">Estado</h2>
              <form action={cambiarEstado.bind(null, p.id)} className="space-y-2">
                <select name="estado" defaultValue={p.estado} className="w-full rounded border px-2 py-1.5">
                  {(Object.keys(ESTADOS) as EstadoPedido[]).map((s) => <option key={s} value={s}>{ESTADOS[s].nombre}</option>)}
                </select>
                <input name="tracking" defaultValue={p.envio?.tracking ?? ""} placeholder="Número de seguimiento (al despachar)" className="w-full rounded border px-2 py-1.5" />
                <button className="rounded bg-tinta px-4 py-1.5 font-semibold text-white">Guardar</button>
              </form>
            </section>

            <section className="rounded bg-white p-5 text-sm shadow-sm">
              <h2 className="mb-2 font-semibold">Cliente</h2>
              <p>{p.cliente.nombre}</p>
              <p>{p.cliente.email} · {p.cliente.telefono}</p>
              <p>Doc. {p.cliente.documento} · {p.cliente.condicionIva.replaceAll("_", " ").toLowerCase()}</p>
              <h2 className="mt-4 mb-2 font-semibold">Entrega</h2>
              <p>{dir.calle} {dir.numero}{dir.piso ? `, ${dir.piso}` : ""}</p>
              <p>{dir.localidad}, {dir.provincia} ({dir.codigoPostal})</p>
              {dir.indicaciones && <p className="text-neutral-500">{dir.indicaciones}</p>}
            </section>

            <section className="rounded bg-white p-5 text-sm shadow-sm">
              <h2 className="mb-2 font-semibold">Pagos</h2>
              {p.pagos.length === 0 && <p className="text-neutral-500">Sin pagos todavía.</p>}
              <ul className="space-y-1">
                {p.pagos.map((pg) => (
                  <li key={pg.id}>
                    {pg.estado} · {formatearPrecio(pg.monto)} · {pg.medio ?? "?"} <span className="text-neutral-500">#{pg.mpPaymentId}</span>
                    {pg.comision != null && <span className="text-neutral-500"> · comisión {formatearPrecio(pg.comision)}</span>}
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded bg-white p-5 text-sm shadow-sm">
              <h2 className="mb-2 font-semibold">De dónde vino</h2>
              {toques.map(([n, t]) => (
                <p key={n}>
                  <span className="text-neutral-500">{n}:</span>{" "}
                  {t ? `${t.fuente} / ${t.medio}${t.campania ? ` · ${t.campania}` : ""}` : "directo o sin datos"}
                </p>
              ))}
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
