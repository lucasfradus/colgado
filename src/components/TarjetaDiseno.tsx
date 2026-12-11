"use client";

import Link from "next/link";
import { Poster } from "./poster/Poster";
import { enviarEventoEcommerce, itemDeDiseno } from "@/lib/analytics";
import { formatearPrecio } from "@/lib/variantes";
import type { DisenoVista } from "@/lib/plantillas";
import type { Categoria } from "@/generated/prisma/enums";

export type DisenoTarjeta = { slug: string; titulo: string; categoria: Categoria; anio: number | null; vista: DisenoVista };

export function TarjetaDiseno({ d, precioDesde, index, lista }: { d: DisenoTarjeta; precioDesde: number | null; index: number; lista: string }) {
  return (
    <Link
      href={`/cuadros/${d.slug}`}
      className="group block"
      onClick={() =>
        enviarEventoEcommerce("select_item", { item_list_name: lista, items: [itemDeDiseno(d, { index, lista, precio: precioDesde })] })
      }
    >
      <div className="bg-white p-[6%] shadow-sm transition group-hover:shadow-lg">
        <Poster vista={d.vista} titulo={d.titulo} className="shadow-[0_6px_14px_-8px_rgba(0,0,0,.4)]" />
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <h3 className="font-semibold leading-tight">{d.titulo}</h3>
        {d.anio && <span className="text-sm text-neutral-500">{d.anio}</span>}
      </div>
      {precioDesde != null && <p className="text-sm text-neutral-600">Desde {formatearPrecio(precioDesde)}</p>}
    </Link>
  );
}
