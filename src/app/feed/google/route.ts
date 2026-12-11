import { prisma } from "@/lib/prisma";
import { CATEGORIAS } from "@/lib/plantillas";
import { nombreVariante } from "@/lib/variantes";
import { SITE } from "@/lib/site";

/**
 * Feed de productos para Google Merchant Center (RSS 2.0 con atributos g:).
 * Un ítem por diseño y variante, agrupados por diseño con item_group_id.
 * La imagen sale de /cuadros/[slug]/imagen cuando exista el servicio de render (etapa 2);
 * hasta entonces se usa imagenUrl del diseño y se saltean los que no tienen.
 */
export const dynamic = "force-dynamic";

const xml = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);

export async function GET() {
  const [disenos, variantes] = await Promise.all([
    prisma.diseno.findMany({ where: { activo: true, imagenUrl: { not: null } }, orderBy: { orden: "asc" } }),
    prisma.variante.findMany({ where: { activa: true } }),
  ]);
  const items = disenos.flatMap((d) =>
    variantes.map((v) => {
      const id = `${d.slug}-${v.medida}-${v.terminacion}-${v.colorMarco}`.toLowerCase();
      return `<item>
<g:id>${xml(id)}</g:id>
<g:item_group_id>${xml(d.slug)}</g:item_group_id>
<title>${xml(`Cuadro ${d.titulo} · ${nombreVariante(v)}`)}</title>
<description>${xml(d.descripcion ?? `Cuadro minimalista de ${d.titulo}.`)}</description>
<link>${xml(`${SITE.url}/cuadros/${d.slug}`)}</link>
<g:image_link>${xml(d.imagenUrl!)}</g:image_link>
<g:availability>in_stock</g:availability>
<g:price>${v.precio} ARS</g:price>
<g:brand>${SITE.nombre}</g:brand>
<g:condition>new</g:condition>
<g:identifier_exists>no</g:identifier_exists>
<g:google_product_category>500044</g:google_product_category>
<g:product_type>${xml(`Cuadros > ${CATEGORIAS[d.categoria].nombre}`)}</g:product_type>
<g:size>${v.medida === "M30X40" ? "30x40 cm" : "45x60 cm"}</g:size>
<g:shipping_weight>${v.pesoGramos} g</g:shipping_weight>
</item>`;
    }),
  );
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>${SITE.nombre}</title>
<link>${SITE.url}</link>
<description>${xml(SITE.bajada)}</description>
${items.join("\n")}
</channel>
</rss>`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
