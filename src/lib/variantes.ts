import type { ColorMarco, Medida, Terminacion } from "@/generated/prisma/enums";

export const MEDIDAS: Record<Medida, { nombre: string; cm: [number, number] }> = {
  M30X40: { nombre: "30 x 40 cm", cm: [30, 40] },
  M45X60: { nombre: "45 x 60 cm", cm: [45, 60] },
};

export const TERMINACIONES: Record<Terminacion, { nombre: string; detalle: string }> = {
  LAMINA: { nombre: "Solo lámina", detalle: "Impresión en papel fotográfico mate, lista para enmarcar" },
  ENMARCADO: { nombre: "Enmarcado", detalle: "Marco de madera con frente de acrílico, listo para colgar" },
};

export const MARCOS: Record<ColorMarco, { nombre: string; color: string | null }> = {
  NINGUNO: { nombre: "Sin marco", color: null },
  NEGRO: { nombre: "Negro", color: "#161616" },
  BLANCO: { nombre: "Blanco", color: "#f2f1ec" },
  MADERA: { nombre: "Madera natural", color: "#b98a5a" },
};

/** Lo mínimo de una variante que necesita la tienda (sale de la base). */
export type VarianteTienda = {
  id: string;
  medida: Medida;
  terminacion: Terminacion;
  colorMarco: ColorMarco;
  precio: number;
};

export type Seleccion = { medida: Medida; terminacion: Terminacion; colorMarco: ColorMarco };

export function nombreVariante(v: Seleccion): string {
  const partes = [MEDIDAS[v.medida].nombre, TERMINACIONES[v.terminacion].nombre];
  if (v.terminacion === "ENMARCADO") partes.push(`marco ${MARCOS[v.colorMarco].nombre.toLowerCase()}`);
  return partes.join(" · ");
}

/**
 * Busca la variante de una selección. Una lámina no tiene marco: el color se ignora.
 * Si piden enmarcado sin color, toma el primero disponible.
 */
export function buscarVariante(variantes: VarianteTienda[], sel: Seleccion): VarianteTienda | undefined {
  if (sel.terminacion === "LAMINA") {
    return variantes.find((v) => v.medida === sel.medida && v.terminacion === "LAMINA");
  }
  return (
    variantes.find((v) => v.medida === sel.medida && v.terminacion === "ENMARCADO" && v.colorMarco === sel.colorMarco) ??
    variantes.find((v) => v.medida === sel.medida && v.terminacion === "ENMARCADO")
  );
}

export function precioDesde(variantes: VarianteTienda[]): number | null {
  if (!variantes.length) return null;
  return Math.min(...variantes.map((v) => v.precio));
}

const ARS = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });
export function formatearPrecio(pesos: number): string {
  return ARS.format(pesos);
}
