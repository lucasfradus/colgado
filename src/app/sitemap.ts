import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { CATEGORIAS } from "@/lib/plantillas";
import { PAGINAS_INFO } from "@/lib/info";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const disenos = await prisma.diseno.findMany({ where: { activo: true }, select: { slug: true, editadoEn: true } });
  return [
    { url: SITE.url, changeFrequency: "daily", priority: 1 },
    { url: `${SITE.url}/catalogo`, changeFrequency: "daily", priority: 0.9 },
    ...Object.values(CATEGORIAS).map((c) => ({ url: `${SITE.url}/catalogo?categoria=${c.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...disenos.map((d) => ({ url: `${SITE.url}/cuadros/${d.slug}`, lastModified: d.editadoEn, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...PAGINAS_INFO.map((p) => ({ url: `${SITE.url}/info/${p.slug}`, changeFrequency: "monthly" as const, priority: 0.3 })),
  ];
}
