import { z } from "zod";
import { nombrePaletaSchema } from "./personalizacion";

/**
 * Carrito del navegador. Vive en localStorage: no hace falta cuenta ni base para
 * armarlo. El servidor nunca confía en los precios ni en las vistas que manda el
 * navegador: recibe solo diseño, variante, cantidad y personalización, y recalcula todo
 * (ver src/lib/pedidos.ts).
 */

export const MAX_CANTIDAD = 10;
export const MAX_ITEMS = 20;

export const itemCarritoSchema = z.object({
  slug: z.string().min(1).max(80),
  varianteId: z.string().min(1).max(40),
  cantidad: z.number().int().min(1).max(MAX_CANTIDAD),
  campos: z.record(z.string(), z.unknown()),
  paleta: nombrePaletaSchema,
});
export type ItemCarrito = z.infer<typeof itemCarritoSchema>;
export const carritoSchema = z.array(itemCarritoSchema).max(MAX_ITEMS);

/** Dos ítems iguales (mismo diseño, variante y personalización) se suman en una línea. */
export function claveItem(i: Omit<ItemCarrito, "cantidad">): string {
  return JSON.stringify([i.slug, i.varianteId, i.paleta, i.campos]);
}

export function agregarItem(items: ItemCarrito[], nuevo: ItemCarrito): ItemCarrito[] {
  const clave = claveItem(nuevo);
  const existe = items.find((i) => claveItem(i) === clave);
  if (existe) {
    return items.map((i) => (i === existe ? { ...i, cantidad: Math.min(MAX_CANTIDAD, i.cantidad + nuevo.cantidad) } : i));
  }
  return [...items, nuevo].slice(-MAX_ITEMS);
}

export function cambiarCantidad(items: ItemCarrito[], indice: number, cantidad: number): ItemCarrito[] {
  if (cantidad <= 0) return items.filter((_, i) => i !== indice);
  return items.map((it, i) => (i === indice ? { ...it, cantidad: Math.min(MAX_CANTIDAD, cantidad) } : it));
}

/* ---------- Store en localStorage, para useSyncExternalStore ---------- */

const CLAVE = "colgado_carrito";
const EVENTO = "colgado:carrito";
const VACIO: ItemCarrito[] = [];
let cache: { raw: string | null; items: ItemCarrito[] } = { raw: null, items: VACIO };

export function leerCarrito(): ItemCarrito[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(CLAVE);
  } catch {
    return VACIO;
  }
  if (raw === cache.raw) return cache.items;
  let items = VACIO;
  if (raw) {
    try {
      const r = carritoSchema.safeParse(JSON.parse(raw));
      if (r.success) items = r.data;
    } catch {}
  }
  cache = { raw, items };
  return items;
}

export function guardarCarrito(items: ItemCarrito[]) {
  try {
    if (items.length) localStorage.setItem(CLAVE, JSON.stringify(items));
    else localStorage.removeItem(CLAVE);
  } catch {}
  window.dispatchEvent(new Event(EVENTO));
}

export function suscribirCarrito(cb: () => void) {
  const onStorage = (e: StorageEvent) => e.key === CLAVE && cb();
  window.addEventListener(EVENTO, cb);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENTO, cb);
    window.removeEventListener("storage", onStorage);
  };
}

export const carritoServidor = () => VACIO;
