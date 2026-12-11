import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { obtenerDiseno, variantesActivas } from "@/lib/catalogo";
import { CATEGORIAS } from "@/lib/plantillas";
import { SITE } from "@/lib/site";
import { Configurador } from "@/components/Configurador";

export const dynamic = "force-dynamic";

const diseno = cache(obtenerDiseno);

export async function generateMetadata({ params }: PageProps<"/cuadros/[slug]">): Promise<Metadata> {
  const d = await diseno((await params).slug);
  if (!d) return {};
  const desc = d.descripcion ?? `Cuadro minimalista de ${d.titulo}. En 30x40 o 45x60 cm, con o sin marco.`;
  return { title: `Cuadro ${d.titulo}`, description: desc, alternates: { canonical: `/cuadros/${d.slug}` }, openGraph: { title: d.titulo, description: desc } };
}

export default async function Ficha({ params }: PageProps<"/cuadros/[slug]">) {
  const [d, variantes] = await Promise.all([diseno((await params).slug), variantesActivas()]);
  if (!d) notFound();
  const cat = CATEGORIAS[d.categoria];
  const precios = variantes.map((v) => v.precio);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `Cuadro ${d.titulo}`,
    description: d.descripcion ?? undefined,
    sku: d.slug,
    brand: { "@type": "Brand", name: SITE.nombre },
    category: cat.nombre,
    url: `${SITE.url}/cuadros/${d.slug}`,
    offers: precios.length
      ? {
          "@type": "AggregateOffer",
          priceCurrency: "ARS",
          lowPrice: Math.min(...precios),
          highPrice: Math.max(...precios),
          offerCount: precios.length,
          availability: "https://schema.org/InStock",
        }
      : undefined,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="mb-6 text-sm text-neutral-500">
        <Link href="/catalogo" className="hover:underline">
          Catálogo
        </Link>{" "}
        /{" "}
        <Link href={`/catalogo?categoria=${cat.slug}`} className="hover:underline">
          {cat.nombre}
        </Link>
      </nav>
      <Configurador diseno={{ slug: d.slug, titulo: d.titulo, categoria: d.categoria }} vista={d.vista} variantes={variantes} />
      {d.descripcion && <p className="mt-12 max-w-2xl text-neutral-700">{d.descripcion}</p>}
    </div>
  );
}
