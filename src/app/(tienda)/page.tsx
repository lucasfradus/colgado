import Link from "next/link";
import { destacadosPorCategoria, variantesActivas } from "@/lib/catalogo";
import { CATEGORIAS } from "@/lib/plantillas";
import { precioDesde } from "@/lib/variantes";
import { itemDeDiseno } from "@/lib/analytics";
import { TarjetaDiseno } from "@/components/TarjetaDiseno";
import { MedirLista } from "@/components/MedirLista";
import { Poster } from "@/components/poster/Poster";
import { Cuadro } from "@/components/poster/Cuadro";
import type { Categoria } from "@/generated/prisma/enums";

export const dynamic = "force-dynamic";

export default async function Inicio() {
  const [grupos, variantes] = await Promise.all([destacadosPorCategoria(4), variantesActivas()]);
  const desde = precioDesde(variantes);
  const portada = [...grupos.values()].flat()[0];
  const items = [...grupos.values()].flat().map((d, i) => itemDeDiseno(d, { index: i, lista: "Inicio", precio: desde }));

  return (
    <>
      <MedirLista lista="Inicio" items={items} />
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2">
        <div>
          <h1 className="text-5xl leading-[0.95] font-black tracking-tight uppercase sm:text-6xl">
            Lo que te marcó,
            <br />
            colgado en tu pared.
          </h1>
          <p className="mt-5 max-w-md text-lg text-neutral-600">
            Cuadros minimalistas de películas, bandas y partidos inolvidables. En 30x40 o 45x60, con o sin marco, con envío a todo el país.
          </p>
          <Link href="/catalogo" className="mt-8 inline-block rounded-full bg-tinta px-6 py-3 font-semibold text-white">
            Elegí el tuyo
          </Link>
        </div>
        {portada && (
          <div className="mx-auto w-full max-w-sm rotate-1">
            <Cuadro terminacion="ENMARCADO" colorMarco="NEGRO">
              <Poster vista={portada.vista} titulo={portada.titulo} />
            </Cuadro>
          </div>
        )}
      </section>

      {(Object.keys(CATEGORIAS) as Categoria[]).map((cat) => {
        const disenos = grupos.get(cat);
        if (!disenos?.length) return null;
        const c = CATEGORIAS[cat];
        return (
          <section key={cat} className="mx-auto max-w-6xl px-4 py-10">
            <div className="mb-6 flex items-end justify-between">
              <div>
                <h2 className="text-3xl font-black tracking-tight uppercase">{c.nombre}</h2>
                <p className="text-neutral-600">{c.bajada}</p>
              </div>
              <Link href={`/catalogo?categoria=${c.slug}`} className="text-sm font-semibold underline underline-offset-4">
                Ver todos
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
              {disenos.map((d, i) => (
                <TarjetaDiseno key={d.slug} d={d} precioDesde={desde} index={i} lista="Inicio" />
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}
