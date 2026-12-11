import type { Metadata } from "next";
import Link from "next/link";
import { decadasDisponibles, listarDisenos, variantesActivas } from "@/lib/catalogo";
import { CATEGORIAS, categoriaPorSlug } from "@/lib/plantillas";
import { precioDesde } from "@/lib/variantes";
import { itemDeDiseno } from "@/lib/analytics";
import { TarjetaDiseno } from "@/components/TarjetaDiseno";
import { MedirLista } from "@/components/MedirLista";

export const dynamic = "force-dynamic";

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export async function generateMetadata({ searchParams }: PageProps<"/catalogo">): Promise<Metadata> {
  const cat = categoriaPorSlug(uno((await searchParams).categoria));
  const nombre = cat ? CATEGORIAS[cat].nombre : null;
  return {
    title: nombre ? `Cuadros de ${nombre.toLowerCase()}` : "Catálogo de cuadros",
    description: nombre
      ? `Cuadros minimalistas de ${nombre.toLowerCase()} en 30x40 y 45x60, con o sin marco.`
      : "Todos los cuadros de Colgado: películas, bandas y deporte.",
    alternates: { canonical: cat ? `/catalogo?categoria=${CATEGORIAS[cat].slug}` : "/catalogo" },
  };
}

export default async function Catalogo({ searchParams }: PageProps<"/catalogo">) {
  const sp = await searchParams;
  const categoria = categoriaPorSlug(uno(sp.categoria));
  const decadaTxt = uno(sp.decada);
  const decada = decadaTxt && /^\d{4}$/.test(decadaTxt) ? Number(decadaTxt) : undefined;
  const q = uno(sp.q)?.slice(0, 80);

  const [disenos, decadas, variantes] = await Promise.all([
    listarDisenos({ categoria, decada, q }),
    decadasDisponibles(categoria),
    variantesActivas(),
  ]);
  const desde = precioDesde(variantes);
  const lista = categoria ? `Catálogo ${CATEGORIAS[categoria].nombre}` : "Catálogo";

  const href = (cambios: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const base = { categoria: categoria && CATEGORIAS[categoria].slug, decada: decada?.toString(), q, ...cambios };
    for (const [k, v] of Object.entries(base)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `/catalogo?${s}` : "/catalogo";
  };

  const chip = (activo: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm font-medium ${activo ? "border-tinta bg-tinta text-white" : "border-black/15 hover:border-tinta"}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <MedirLista lista={lista} busqueda={q} items={disenos.map((d, i) => itemDeDiseno(d, { index: i, lista, precio: desde }))} />
      <h1 className="text-4xl font-black tracking-tight uppercase">{categoria ? CATEGORIAS[categoria].nombre : "Catálogo"}</h1>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Link href={href({ categoria: undefined, decada: undefined })} className={chip(!categoria)}>
          Todos
        </Link>
        {Object.values(CATEGORIAS).map((c) => (
          <Link key={c.slug} href={href({ categoria: c.slug, decada: undefined })} className={chip(categoria === categoriaPorSlug(c.slug))}>
            {c.nombre}
          </Link>
        ))}
        <form action="/catalogo" className="ml-auto flex gap-2">
          {categoria && <input type="hidden" name="categoria" value={CATEGORIAS[categoria].slug} />}
          {decada && <input type="hidden" name="decada" value={decada} />}
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Buscar película, banda, partido…"
            className="w-56 rounded-full border border-black/15 bg-white px-4 py-1.5 text-sm"
          />
        </form>
      </div>

      {decadas.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {decadas.map((d) => (
            <Link key={d} href={href({ decada: decada === d ? undefined : String(d) })} className={chip(decada === d)}>
              {`Años ${String(d).slice(2)}`}
            </Link>
          ))}
        </div>
      )}

      {disenos.length ? (
        <div className="mt-10 grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
          {disenos.map((d, i) => (
            <TarjetaDiseno key={d.slug} d={d} precioDesde={desde} index={i} lista={lista} />
          ))}
        </div>
      ) : (
        <p className="mt-16 text-center text-neutral-600">
          No encontramos cuadros con esos filtros.{" "}
          <Link href="/catalogo" className="underline">
            Ver todo el catálogo
          </Link>
        </p>
      )}
    </div>
  );
}
