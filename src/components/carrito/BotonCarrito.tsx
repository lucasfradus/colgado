"use client";

import Link from "next/link";
import { useCarrito } from "./useCarrito";

export function BotonCarrito() {
  const items = useCarrito();
  const cantidad = items.reduce((t, i) => t + i.cantidad, 0);
  return (
    <Link href="/carrito" className="relative inline-flex items-center gap-1.5 rounded-full border border-black/15 px-3 py-2 hover:border-tinta" aria-label={`Carrito, ${cantidad} cuadros`}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M6 7h12l-1 13H7L6 7Z" />
        <path d="M9 7a3 3 0 0 1 6 0" />
      </svg>
      <span className="tabular-nums">{cantidad}</span>
    </Link>
  );
}
