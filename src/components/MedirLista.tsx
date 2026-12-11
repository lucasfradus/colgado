"use client";

import { useEffect } from "react";
import { enviarEventoEcommerce, type ItemGA4 } from "@/lib/analytics";

/** Manda view_item_list (y search, si hay búsqueda) una vez por cada lista mostrada. */
export function MedirLista({ lista, items, busqueda }: { lista: string; items: ItemGA4[]; busqueda?: string }) {
  const clave = `${lista}|${busqueda ?? ""}|${items.map((i) => i.item_id).join(",")}`;
  useEffect(() => {
    if (busqueda) window.dataLayer?.push({ event: "search", search_term: busqueda });
    enviarEventoEcommerce("view_item_list", { item_list_name: lista, items: items.slice(0, 50) });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la clave resume lista + ítems
  }, [clave]);
  return null;
}
