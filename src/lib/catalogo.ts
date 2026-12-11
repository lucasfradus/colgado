import { prisma } from "./prisma";
import { aVista } from "./plantillas";
import type { Categoria } from "@/generated/prisma/enums";
import type { VarianteTienda } from "./variantes";

export type FiltrosCatalogo = { categoria?: Categoria; decada?: number; q?: string };

const camposTarjeta = {
  id: true,
  slug: true,
  titulo: true,
  categoria: true,
  plantilla: true,
  anio: true,
  campos: true,
  paleta: true,
  imagenUrl: true,
} as const;

export async function listarDisenos(filtros: FiltrosCatalogo = {}) {
  const q = filtros.q?.trim();
  const disenos = await prisma.diseno.findMany({
    where: {
      activo: true,
      categoria: filtros.categoria,
      anio: filtros.decada ? { gte: filtros.decada, lt: filtros.decada + 10 } : undefined,
      OR: q
        ? [
            { titulo: { contains: q, mode: "insensitive" } },
            { descripcion: { contains: q, mode: "insensitive" } },
          ]
        : undefined,
    },
    orderBy: [{ destacado: "desc" }, { orden: "asc" }, { titulo: "asc" }],
    select: camposTarjeta,
  });
  return disenos.map((d) => ({ ...d, vista: aVista(d) }));
}

export async function destacadosPorCategoria(porCategoria = 4) {
  const todos = await listarDisenos();
  const grupos = new Map<Categoria, typeof todos>();
  for (const d of todos) {
    const g = grupos.get(d.categoria) ?? [];
    if (g.length < porCategoria) g.push(d);
    grupos.set(d.categoria, g);
  }
  return grupos;
}

export async function decadasDisponibles(categoria?: Categoria): Promise<number[]> {
  const filas = await prisma.diseno.findMany({
    where: { activo: true, categoria, anio: { not: null } },
    select: { anio: true },
    distinct: ["anio"],
  });
  return [...new Set(filas.map((f) => Math.floor(f.anio! / 10) * 10))].sort((a, b) => a - b);
}

export async function obtenerDiseno(slug: string) {
  const d = await prisma.diseno.findFirst({ where: { slug, activo: true } });
  return d ? { ...d, vista: aVista(d) } : null;
}

export async function variantesActivas(): Promise<VarianteTienda[]> {
  return prisma.variante.findMany({
    where: { activa: true },
    select: { id: true, medida: true, terminacion: true, colorMarco: true, precio: true },
    orderBy: [{ medida: "asc" }, { terminacion: "asc" }, { colorMarco: "asc" }],
  });
}
