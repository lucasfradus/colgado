import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { exigirAdmin } from "@/lib/admin-guard";
import { BarraAdmin } from "@/components/admin/BarraAdmin";
import { EditorDiseno, type DisenoEditable } from "@/components/admin/EditorDiseno";

export const dynamic = "force-dynamic";

const NUEVO: DisenoEditable = {
  slug: "",
  titulo: "",
  categoria: "PELICULAS",
  plantilla: "PELICULA",
  anio: null,
  descripcion: null,
  imagenUrl: null,
  paleta: ["#0d1b2a", "#1b263b", "#e07a5f", "#3d405b", "#f2cc8f", "#81b29a"],
  campos: { titulo: "Título", sinopsis: "", director: "", elenco: [] },
  destacado: false,
  activo: false,
  orden: 0,
};

export default async function EditarDiseno({ params }: PageProps<"/admin/disenos/[id]">) {
  await exigirAdmin();
  const { id } = await params;
  let diseno: DisenoEditable = NUEVO;
  if (id !== "nuevo") {
    const d = await prisma.diseno.findUnique({ where: { id } });
    if (!d) notFound();
    diseno = {
      id: d.id,
      slug: d.slug,
      titulo: d.titulo,
      categoria: d.categoria,
      plantilla: d.plantilla,
      anio: d.anio,
      descripcion: d.descripcion,
      imagenUrl: d.imagenUrl,
      paleta: d.paleta,
      campos: d.campos as Record<string, unknown>,
      destacado: d.destacado,
      activo: d.activo,
      orden: d.orden,
    };
  }
  return (
    <>
      <BarraAdmin />
      <div className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-2xl font-bold">{diseno.id ? `Editar: ${diseno.titulo}` : "Nuevo diseño"}</h1>
        <EditorDiseno inicial={diseno} />
      </div>
    </>
  );
}
