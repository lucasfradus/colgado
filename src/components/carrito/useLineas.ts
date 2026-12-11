"use client";

import { useEffect, useState } from "react";
import { cotizarCarrito, type LineaCarrito } from "@/app/(tienda)/acciones";
import type { ItemCarrito } from "@/lib/carrito";

/** Precios y vistas del carrito, siempre calculados por el servidor. */
export function useLineas(items: ItemCarrito[]) {
  const [estado, setEstado] = useState<{ clave: string; lineas: LineaCarrito[]; invalidos: number[] } | null>(null);
  const clave = JSON.stringify(items);
  useEffect(() => {
    let vigente = true;
    if (!items.length) return;
    cotizarCarrito(items).then((r) => vigente && setEstado({ clave, ...r }));
    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la clave resume los ítems
  }, [clave]);
  if (!items.length) return { cargando: false, lineas: [], invalidos: [] };
  // Mientras llega la cotización nueva se muestra la anterior (evita parpadeo al cambiar cantidades).
  return { cargando: estado?.clave !== clave, lineas: estado?.lineas ?? [], invalidos: estado?.invalidos ?? [] };
}
