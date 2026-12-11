"use client";

import { useSyncExternalStore } from "react";
import { carritoServidor, leerCarrito, suscribirCarrito } from "@/lib/carrito";

/** Ítems del carrito (localStorage). En el servidor y en el primer render, vacío. */
export function useCarrito() {
  return useSyncExternalStore(suscribirCarrito, leerCarrito, carritoServidor);
}
