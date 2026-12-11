"use client";

import { useEffect } from "react";
import { guardarCarrito } from "@/lib/carrito";
import type { ItemGA4 } from "@/lib/analytics";

/**
 * Pedido pagado: vacía el carrito y manda `purchase` una sola vez por pedido (aunque
 * recargue la página). El event_id es el mismo que usa el servidor con Meta CAPI.
 */
export function CompraConfirmada({ numero, total, envio, eventId, items }: { numero: number; total: number; envio: number; eventId: string; items: ItemGA4[] }) {
  useEffect(() => {
    guardarCarrito([]);
    const clave = `colgado_compra_${numero}`;
    try {
      if (localStorage.getItem(clave)) return;
      localStorage.setItem(clave, "1");
    } catch {}
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({
      event: "purchase",
      event_id: eventId,
      ecommerce: { transaction_id: String(numero), value: total, shipping: envio, currency: "ARS", items },
    });
  }, [numero, total, envio, eventId, items]);
  return null;
}
