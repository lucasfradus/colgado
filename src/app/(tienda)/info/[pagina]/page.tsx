import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PAGINAS_INFO, paginaInfo } from "@/lib/info";

export function generateStaticParams() {
  return PAGINAS_INFO.map((p) => ({ pagina: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/info/[pagina]">): Promise<Metadata> {
  const p = paginaInfo((await params).pagina);
  return p ? { title: p.titulo, description: p.descripcion, alternates: { canonical: `/info/${p.slug}` } } : {};
}

export default async function PaginaInfoPage({ params }: PageProps<"/info/[pagina]">) {
  const p = paginaInfo((await params).pagina);
  if (!p) notFound();
  return (
    <article className="prosa mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-4xl font-black tracking-tight">{p.titulo}</h1>
      {p.secciones.map((s, i) => (
        <section key={i}>
          {s.titulo && <h2>{s.titulo}</h2>}
          {s.parrafos.map((t, j) => (
            <p key={j}>{t}</p>
          ))}
        </section>
      ))}
    </article>
  );
}
