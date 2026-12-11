import { z } from "zod";
import type { Categoria, Plantilla } from "@/generated/prisma/enums";

/**
 * Campos editables de cada plantilla. El pedido guarda estos valores (más medida,
 * terminación y marco) como JSON, y con eso se regenera el archivo de impresión.
 */
export const camposPelicula = z.object({
  titulo: z.string().min(1).max(80),
  sinopsis: z.string().max(400).default(""),
  director: z.string().max(80).default(""),
  elenco: z.array(z.string().max(60)).max(8).default([]),
});

export const camposBanda = z.object({
  nombre: z.string().min(1).max(60),
  titulo: z.string().max(80).default(""), // disco, show o canción
  lugar: z.string().max(80).default(""),
  fecha: z.string().max(40).default(""),
  detalle: z.array(z.string().max(60)).max(16).default([]), // lista de temas o formación
});

export const camposDeporte = z.object({
  local: z.string().min(1).max(40),
  visitante: z.string().min(1).max(40),
  resultado: z.string().max(40).default(""), // "3 - 3 (4-2 pen.)"
  competencia: z.string().max(80).default(""),
  estadio: z.string().max(80).default(""),
  fecha: z.string().max(40).default(""),
  formacion: z.array(z.string().max(40)).max(16).default([]),
});

export type CamposPelicula = z.infer<typeof camposPelicula>;
export type CamposBanda = z.infer<typeof camposBanda>;
export type CamposDeporte = z.infer<typeof camposDeporte>;

export type DisenoVista =
  | { plantilla: "PELICULA"; campos: CamposPelicula; paleta: string[]; imagenUrl?: string | null }
  | { plantilla: "BANDA"; campos: CamposBanda; paleta: string[]; imagenUrl?: string | null }
  | { plantilla: "DEPORTE"; campos: CamposDeporte; paleta: string[]; imagenUrl?: string | null };

const ESQUEMAS = { PELICULA: camposPelicula, BANDA: camposBanda, DEPORTE: camposDeporte } as const;

/** Valida los campos guardados en la base contra su plantilla. Tira si no cumplen. */
export function parsearCampos(plantilla: Plantilla, campos: unknown) {
  return ESQUEMAS[plantilla].parse(campos);
}

export function aVista(d: {
  plantilla: Plantilla;
  campos: unknown;
  paleta: string[];
  imagenUrl?: string | null;
}): DisenoVista {
  return { plantilla: d.plantilla, campos: parsearCampos(d.plantilla, d.campos), paleta: d.paleta, imagenUrl: d.imagenUrl } as DisenoVista;
}

export const HEX = /^#[0-9a-fA-F]{6}$/;
export const paletaSchema = z.array(z.string().regex(HEX)).length(6);

export const CATEGORIAS: Record<Categoria, { nombre: string; slug: string; plantilla: Plantilla; bajada: string }> = {
  PELICULAS: { nombre: "Películas", slug: "peliculas", plantilla: "PELICULA", bajada: "Los clásicos que viste mil veces" },
  BANDAS: { nombre: "Bandas", slug: "bandas", plantilla: "BANDA", bajada: "Discos y shows que marcaron época" },
  DEPORTE: { nombre: "Deporte", slug: "deporte", plantilla: "DEPORTE", bajada: "Partidos para no olvidar" },
};

export function categoriaPorSlug(slug: string | undefined): Categoria | undefined {
  return (Object.keys(CATEGORIAS) as Categoria[]).find((c) => CATEGORIAS[c].slug === slug);
}
