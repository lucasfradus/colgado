import type { Metadata } from "next";
import { buscarPedido } from "../acciones";

export const metadata: Metadata = { title: "Seguimiento de pedido", description: "Consultá el estado de tu pedido con el número y tu email." };

export default async function Seguimiento({ searchParams }: PageProps<"/seguimiento">) {
  const { error } = await searchParams;
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="text-3xl font-black tracking-tight uppercase">Seguí tu pedido</h1>
      <p className="mt-2 text-neutral-600">Ingresá el número de pedido (está en el email de compra) y el email con el que compraste.</p>
      {error && (
        <p className="mt-4 rounded bg-red-50 p-3 text-sm text-red-800" role="alert">
          {error === "limite" ? "Demasiados intentos. Probá de nuevo en unos minutos." : "No encontramos un pedido con esos datos."}
        </p>
      )}
      <form action={buscarPedido} className="mt-6 space-y-3">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Número de pedido</span>
          <input name="numero" required inputMode="numeric" className="w-full rounded-lg border border-black/15 bg-white px-3 py-2.5" />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Email</span>
          <input name="email" type="email" required className="w-full rounded-lg border border-black/15 bg-white px-3 py-2.5" />
        </label>
        <button className="w-full rounded-full bg-tinta px-6 py-3 font-semibold text-white">Buscar</button>
      </form>
    </div>
  );
}
