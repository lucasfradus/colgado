import { prisma } from "@/lib/prisma";
import { exigirAdmin } from "@/lib/admin-guard";
import { BarraAdmin } from "@/components/admin/BarraAdmin";
import { nombreVariante } from "@/lib/variantes";
import { guardarPrecios } from "../acciones";

export const dynamic = "force-dynamic";

export default async function Precios({ searchParams }: PageProps<"/admin/precios">) {
  await exigirAdmin();
  const ok = (await searchParams).ok;
  const variantes = await prisma.variante.findMany({ orderBy: [{ medida: "asc" }, { terminacion: "asc" }, { colorMarco: "asc" }] });
  const num = "w-24 rounded border border-black/20 px-2 py-1 text-right";
  return (
    <>
      <BarraAdmin />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-2xl font-bold">Precios y medidas</h1>
        <p className="mt-1 text-sm text-neutral-600">
          Precio final en pesos, con IVA. Peso y medidas son del paquete embalado: se usan para cotizar el envío.
        </p>
        {ok && <p className="mt-4 rounded bg-green-50 p-3 text-sm text-green-800">Precios guardados.</p>}
        <form action={guardarPrecios} className="mt-6">
          <table className="w-full bg-white text-sm shadow-sm">
            <thead className="border-b text-left text-neutral-500">
              <tr>
                <th className="p-3">Variante</th>
                <th className="p-3">Precio ($)</th>
                <th className="p-3">Peso (g)</th>
                <th className="p-3">Largo (cm)</th>
                <th className="p-3">Ancho (cm)</th>
                <th className="p-3">Alto (cm)</th>
                <th className="p-3">Activa</th>
              </tr>
            </thead>
            <tbody>
              {variantes.map((v) => (
                <tr key={v.id} className="border-b last:border-0">
                  <td className="p-3 font-medium">{nombreVariante(v)}</td>
                  <td className="p-3"><input name={`${v.id}.precio`} type="number" min={0} defaultValue={v.precio} className={num} /></td>
                  <td className="p-3"><input name={`${v.id}.pesoGramos`} type="number" min={0} defaultValue={v.pesoGramos} className={num} /></td>
                  <td className="p-3"><input name={`${v.id}.largoCm`} type="number" min={0} defaultValue={v.largoCm} className={num} /></td>
                  <td className="p-3"><input name={`${v.id}.anchoCm`} type="number" min={0} defaultValue={v.anchoCm} className={num} /></td>
                  <td className="p-3"><input name={`${v.id}.altoCm`} type="number" min={0} defaultValue={v.altoCm} className={num} /></td>
                  <td className="p-3"><input name={`${v.id}.activa`} type="checkbox" defaultChecked={v.activa} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <button className="mt-4 rounded bg-tinta px-6 py-2 font-semibold text-white">Guardar precios</button>
        </form>
      </div>
    </>
  );
}
