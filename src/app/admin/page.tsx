import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { exigirAdmin } from "@/lib/admin-guard";
import { CATEGORIAS, aVista } from "@/lib/plantillas";
import { Poster } from "@/components/poster/Poster";
import { BarraAdmin } from "@/components/admin/BarraAdmin";
import { alternarDiseno } from "./acciones";

export const dynamic = "force-dynamic";

export default async function AdminDisenos() {
  await exigirAdmin();
  const disenos = await prisma.diseno.findMany({ orderBy: [{ categoria: "asc" }, { orden: "asc" }] });
  return (
    <>
      <BarraAdmin />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Diseños ({disenos.length})</h1>
          <Link href="/admin/disenos/nuevo" className="rounded bg-tinta px-4 py-2 text-sm font-semibold text-white">
            Nuevo diseño
          </Link>
        </div>
        <table className="mt-6 w-full bg-white text-sm shadow-sm">
          <thead className="border-b text-left text-neutral-500">
            <tr>
              <th className="p-3 w-16"></th>
              <th className="p-3">Título</th>
              <th className="p-3">Categoría</th>
              <th className="p-3">Año</th>
              <th className="p-3">Activo</th>
              <th className="p-3">Destacado</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {disenos.map((d) => {
              let vista = null;
              try {
                vista = aVista(d);
              } catch {}
              return (
                <tr key={d.id} className="border-b last:border-0">
                  <td className="p-2">{vista && <Poster vista={vista} />}</td>
                  <td className="p-3 font-medium">
                    {d.titulo}
                    <div className="text-xs text-neutral-400">/cuadros/{d.slug}</div>
                  </td>
                  <td className="p-3">{CATEGORIAS[d.categoria].nombre}</td>
                  <td className="p-3">{d.anio}</td>
                  <td className="p-3">
                    <form action={alternarDiseno.bind(null, d.id, "activo")}>
                      <button className={d.activo ? "text-green-700" : "text-neutral-400"}>{d.activo ? "Sí" : "No"}</button>
                    </form>
                  </td>
                  <td className="p-3">
                    <form action={alternarDiseno.bind(null, d.id, "destacado")}>
                      <button className={d.destacado ? "text-amber-600" : "text-neutral-400"}>{d.destacado ? "★" : "☆"}</button>
                    </form>
                  </td>
                  <td className="p-3 text-right">
                    <Link href={`/admin/disenos/${d.id}`} className="underline">
                      Editar
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
