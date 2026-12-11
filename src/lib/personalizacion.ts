import { z } from "zod";
import { parsearCampos, type DisenoVista } from "./plantillas";
import type { Plantilla } from "@/generated/prisma/enums";

/**
 * Personalización del cliente en la ficha: textos de la plantilla y una paleta
 * alternativa. Se guarda en ItemPedido.opciones junto con la variante, y con eso
 * se regenera el archivo de impresión.
 */

export const PALETAS = {
  original: "Original",
  monocromo: "Monocromo",
  calida: "Cálida",
  fria: "Fría",
} as const;
export type NombrePaleta = keyof typeof PALETAS;
export const nombrePaletaSchema = z.enum(Object.keys(PALETAS) as [NombrePaleta, ...NombrePaleta[]]);

function hexAHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return [h, s, l];
}

function hslAHex(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return `#${[f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("")}`;
}

/** Lleva el tono hacia `destino` (grados) manteniendo luz y saturación: así el diseño conserva sus contrastes. */
function virarHacia(hex: string, destino: number, fuerza = 0.75): string {
  const [h, s, l] = hexAHsl(hex);
  if (s < 0.08) return hex; // grises, blancos y negros quedan igual
  let delta = ((destino - h + 540) % 360) - 180;
  delta *= fuerza;
  return hslAHex((h + delta + 360) % 360, s, l);
}

/** Paleta resultante de una opción. Es determinística: el servidor la recalcula y no confía en la del navegador. */
export function aplicarPaleta(original: string[], nombre: NombrePaleta): string[] {
  switch (nombre) {
    case "original":
      return original;
    case "monocromo":
      return original.map((c) => {
        const [, , l] = hexAHsl(c);
        return hslAHex(0, 0, l);
      });
    case "calida":
      return original.map((c) => virarHacia(c, 25));
    case "fria":
      return original.map((c) => virarHacia(c, 210));
  }
}

/** Lo que el cliente puede cambiar de un diseño (además de medida, terminación y marco). */
export type Personalizacion = { campos: Record<string, unknown>; paleta: NombrePaleta };

/**
 * Valida la personalización contra la plantilla del diseño y devuelve la vista para
 * dibujar el póster. Tira si los campos no cumplen el esquema de la plantilla.
 */
export function vistaPersonalizada(
  d: { plantilla: Plantilla; paleta: string[]; imagenUrl?: string | null },
  p: Personalizacion,
): DisenoVista {
  return {
    plantilla: d.plantilla,
    campos: parsearCampos(d.plantilla, p.campos),
    paleta: aplicarPaleta(d.paleta, p.paleta),
    imagenUrl: d.imagenUrl,
  } as DisenoVista;
}

/** Etiquetas de los campos editables de cada plantilla, en el orden en que se muestran. */
export const ETIQUETAS_CAMPOS: Record<Plantilla, { campo: string; etiqueta: string; lista?: boolean; max: number }[]> = {
  PELICULA: [
    { campo: "titulo", etiqueta: "Título", max: 80 },
    { campo: "sinopsis", etiqueta: "Bajada o frase propia", max: 400 },
    { campo: "director", etiqueta: "Dirigida por", max: 80 },
    { campo: "elenco", etiqueta: "Elenco (uno por línea)", lista: true, max: 60 },
  ],
  BANDA: [
    { campo: "nombre", etiqueta: "Banda", max: 60 },
    { campo: "titulo", etiqueta: "Disco, show o canción", max: 80 },
    { campo: "lugar", etiqueta: "Lugar", max: 80 },
    { campo: "fecha", etiqueta: "Fecha", max: 40 },
    { campo: "detalle", etiqueta: "Temas o formación (uno por línea)", lista: true, max: 60 },
  ],
  DEPORTE: [
    { campo: "local", etiqueta: "Local", max: 40 },
    { campo: "visitante", etiqueta: "Visitante", max: 40 },
    { campo: "resultado", etiqueta: "Resultado", max: 40 },
    { campo: "competencia", etiqueta: "Competencia", max: 80 },
    { campo: "estadio", etiqueta: "Estadio", max: 80 },
    { campo: "fecha", etiqueta: "Fecha", max: 40 },
    { campo: "formacion", etiqueta: "Formación (uno por línea)", lista: true, max: 40 },
  ],
};

/** true si el cliente cambió algún texto respecto de los valores del diseño. */
export function textosCambiados(base: Record<string, unknown>, campos: Record<string, unknown>): boolean {
  return JSON.stringify(base) !== JSON.stringify({ ...base, ...campos });
}
