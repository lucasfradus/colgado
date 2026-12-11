import type { Metadata } from "next";
import { FormularioCheckout } from "@/components/carrito/FormularioCheckout";

export const metadata: Metadata = { title: "Finalizar compra", robots: { index: false } };

export default function Checkout() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-8 text-3xl font-black tracking-tight uppercase">Finalizar compra</h1>
      <FormularioCheckout />
    </div>
  );
}
