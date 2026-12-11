"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCarrito } from "./useCarrito";
import { useLineas } from "./useLineas";
import { MiniaturaCuadro } from "./MiniaturaCuadro";
import { cambiarCantidad, guardarCarrito, MAX_CANTIDAD } from "@/lib/carrito";
import { formatearPrecio } from "@/lib/variantes";
import { PALETAS } from "@/lib/personalizacion";
import { enviarEventoEcommerce } from "@/lib/analytics";
import { cotizarEnvioCarrito } from "@/app/(tienda)/acciones";
import type { OpcionEnvio } from "@/lib/envios";

export function VistaCarrito() {
  const items = useCarrito();
  const { lineas, invalidos, cargando } = useLineas(items);
  const subtotal = lineas.reduce((t, l) => t + l.subtotal, 0);
  const [cp, setCp] = useState("");
  const [envios, setEnvios] = useState<OpcionEnvio[] | null>(null);

  const medido = useRef(false);
  useEffect(() => {
    if (medido.current || cargando || !lineas.length) return;
    medido.current = true;
    enviarEventoEcommerce("view_cart", { value: subtotal, items: lineas.map((l) => l.item) });
  }, [cargando, lineas, subtotal]);

  function cantidad(indice: number, nueva: number) {
    const l = lineas.find((x) => x.indice === indice);
    if (l && nueva < l.cantidad) {
      const quitados = l.cantidad - Math.max(nueva, 0);
      enviarEventoEcommerce("remove_from_cart", { value: l.precioUnitario * quitados, items: [{ ...l.item, quantity: quitados }] });
    }
    guardarCarrito(cambiarCantidad(items, indice, nueva));
    setEnvios(null);
  }

  async function cotizar(e: React.FormEvent) {
    e.preventDefault();
    setEnvios(await cotizarEnvioCarrito(items, cp));
  }

  if (!items.length) {
    return (
      <div className="py-16 text-center">
        <p className="text-lg">Tu carrito está vacío.</p>
        <Link href="/catalogo" className="mt-6 inline-block rounded-full bg-tinta px-6 py-3 font-semibold text-white">
          Ver catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 md:grid-cols-[1.6fr_1fr]">
      <div>
        {invalidos.length > 0 && (
          <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            {invalidos.length === 1 ? "Un cuadro del carrito ya no está disponible." : `${invalidos.length} cuadros del carrito ya no están disponibles.`}{" "}
            <button className="underline" onClick={() => guardarCarrito(items.filter((_, i) => !invalidos.includes(i)))}>
              Quitarlos
            </button>
          </div>
        )}
        <ul className="divide-y divide-black/10 border-y border-black/10">
          {lineas.map((l) => (
            <li key={l.indice} className="flex gap-4 py-5">
              <MiniaturaCuadro vista={l.vista} terminacion={l.seleccion.terminacion} colorMarco={l.seleccion.colorMarco} titulo={l.titulo} />
              <div className="flex flex-1 flex-col">
                <div className="flex justify-between gap-3">
                  <div>
                    <Link href={`/cuadros/${l.slug}`} className="font-bold uppercase hover:underline">
                      {l.titulo}
                    </Link>
                    <p className="text-sm text-neutral-600">{l.variante}</p>
                    {items[l.indice]?.paleta !== "original" && (
                      <p className="text-sm text-neutral-600">Paleta {PALETAS[items[l.indice].paleta].toLowerCase()}</p>
                    )}
                  </div>
                  <p className="font-semibold tabular-nums">{formatearPrecio(l.subtotal)}</p>
                </div>
                <div className="mt-auto flex items-center gap-3 pt-3 text-sm">
                  <div className="inline-flex items-center rounded-full border border-black/15">
                    <button className="px-3 py-1" aria-label="Uno menos" onClick={() => cantidad(l.indice, l.cantidad - 1)}>
                      −
                    </button>
                    <span className="w-6 text-center tabular-nums">{l.cantidad}</span>
                    <button className="px-3 py-1 disabled:opacity-30" aria-label="Uno más" disabled={l.cantidad >= MAX_CANTIDAD} onClick={() => cantidad(l.indice, l.cantidad + 1)}>
                      +
                    </button>
                  </div>
                  <button className="text-neutral-500 underline hover:text-black" onClick={() => cantidad(l.indice, 0)}>
                    Quitar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        {cargando && !lineas.length && <p className="py-8 text-center text-neutral-500">Cargando…</p>}
      </div>

      <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm">
        <div className="flex justify-between text-lg font-semibold">
          <span>Subtotal</span>
          <span className="tabular-nums">{formatearPrecio(subtotal)}</span>
        </div>
        <form onSubmit={cotizar} className="mt-5">
          <label htmlFor="cp" className="text-sm font-medium">
            Calculá el envío
          </label>
          <div className="mt-1 flex gap-2">
            <input id="cp" inputMode="numeric" placeholder="Código postal" value={cp} onChange={(e) => setCp(e.target.value)} className="w-full rounded-lg border border-black/15 px-3 py-2" />
            <button className="rounded-lg border border-black/15 px-4 font-medium hover:border-tinta">Calcular</button>
          </div>
        </form>
        {envios && (
          <ul className="mt-3 space-y-1 text-sm">
            {envios.length === 0 && <li className="text-red-700">Revisá el código postal.</li>}
            {envios.map((o) => (
              <li key={o.id} className="flex justify-between">
                <span>
                  {o.nombre} <span className="text-neutral-500">({o.plazo})</span>
                </span>
                <span className="tabular-nums">{formatearPrecio(o.precio)}</span>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/checkout"
          aria-disabled={!lineas.length}
          className={`mt-6 flex w-full justify-center rounded-full bg-tinta px-6 py-3.5 font-semibold text-white ${!lineas.length ? "pointer-events-none opacity-40" : ""}`}
        >
          Iniciar compra
        </Link>
        <p className="mt-3 text-center text-xs text-neutral-500">Pagás con Mercado Pago: tarjeta, débito o dinero en cuenta.</p>
      </aside>
    </div>
  );
}
