/**
 * Eventos al dataLayer de Google Tag Manager. GTM los reparte a GA4, Meta Pixel,
 * Google Ads, Clarity y TikTok según las etiquetas configuradas (ver docs/medicion.md).
 *
 * Los eventos de ecommerce siguen el esquema de GA4 (view_item, add_to_cart, purchase...),
 * así GTM los mapea directo y para Meta se traducen a ViewContent, AddToCart, Purchase.
 */
import { CATEGORIAS } from "./plantillas";
import { nombreVariante, type Seleccion } from "./variantes";
import type { Categoria } from "@/generated/prisma/enums";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export type ItemGA4 = {
  item_id: string;
  item_name: string;
  item_brand: string;
  item_category: string;
  item_variant?: string;
  price?: number;
  quantity?: number;
  index?: number;
  item_list_name?: string;
};

export function itemDeDiseno(
  d: { slug: string; titulo: string; categoria: Categoria },
  extra: { seleccion?: Seleccion; precio?: number | null; index?: number; lista?: string } = {},
): ItemGA4 {
  const item: ItemGA4 = {
    item_id: d.slug,
    item_name: d.titulo,
    item_brand: "Colgado",
    item_category: CATEGORIAS[d.categoria].nombre,
  };
  if (extra.seleccion) item.item_variant = nombreVariante(extra.seleccion);
  if (extra.precio != null) item.price = extra.precio;
  if (extra.index != null) item.index = extra.index;
  if (extra.lista) item.item_list_name = extra.lista;
  return item;
}

export function enviarEvento(evento: string, datos: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: evento, ...datos });
}

/** Evento de ecommerce: limpia el objeto anterior como pide GA4 para no mezclar ítems. */
export function enviarEventoEcommerce(
  evento: string,
  ecommerce: { items: ItemGA4[]; value?: number; item_list_name?: string; shipping_tier?: string; payment_type?: string },
) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ ecommerce: null });
  window.dataLayer.push({ event: evento, ecommerce: { currency: "ARS", ...ecommerce } });
}
