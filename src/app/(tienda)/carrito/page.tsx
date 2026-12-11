import type { Metadata } from "next";
import { VistaCarrito } from "@/components/carrito/VistaCarrito";

export const metadata: Metadata = { title: "Carrito", robots: { index: false } };

export default function Carrito() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-8 text-3xl font-black tracking-tight uppercase">Tu carrito</h1>
      <VistaCarrito />
    </div>
  );
}
