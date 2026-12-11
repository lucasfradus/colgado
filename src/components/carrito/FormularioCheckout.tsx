"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCarrito } from "./useCarrito";
import { useLineas } from "./useLineas";
import { MiniaturaCuadro } from "./MiniaturaCuadro";
import { cotizarEnvioCarrito, iniciarCompra } from "@/app/(tienda)/acciones";
import { enviarEventoEcommerce } from "@/lib/analytics";
import { formatearPrecio } from "@/lib/variantes";
import { PROVINCIAS, normalizarCP, type OpcionEnvio } from "@/lib/envios";
import { CLAVE_CONSENTIMIENTO } from "@/components/Medicion";

const CONDICIONES = [
  { valor: "CONSUMIDOR_FINAL", nombre: "Consumidor final" },
  { valor: "MONOTRIBUTO", nombre: "Monotributista" },
  { valor: "RESPONSABLE_INSCRIPTO", nombre: "Responsable inscripto" },
  { valor: "EXENTO", nombre: "Exento" },
] as const;

function consentimiento(): "aceptado" | "rechazado" | null {
  try {
    const c = localStorage.getItem(CLAVE_CONSENTIMIENTO);
    return c === "aceptado" || c === "rechazado" ? c : null;
  } catch {
    return null;
  }
}

const input = "w-full rounded-lg border border-black/15 bg-white px-3 py-2.5";

function Campo({ etiqueta, children, className = "" }: { etiqueta: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium">{etiqueta}</span>
      {children}
    </label>
  );
}

export function FormularioCheckout() {
  const items = useCarrito();
  const { lineas, cargando, invalidos } = useLineas(items);
  const subtotal = lineas.reduce((t, l) => t + l.subtotal, 0);
  const [cp, setCp] = useState("");
  const [envios, setEnvios] = useState<OpcionEnvio[] | null>(null);
  const [envioId, setEnvioId] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const envio = envios?.find((o) => o.id === envioId);
  const total = subtotal + (envio?.precio ?? 0);

  const medido = useRef(false);
  useEffect(() => {
    if (medido.current || cargando || !lineas.length) return;
    medido.current = true;
    enviarEventoEcommerce("begin_checkout", { value: subtotal, items: lineas.map((l) => l.item) });
  }, [cargando, lineas, subtotal]);

  // Cotiza cuando el código postal tiene forma válida.
  const cp4 = normalizarCP(cp);
  const clave = JSON.stringify(items);
  useEffect(() => {
    if (!cp4) return;
    let vigente = true;
    cotizarEnvioCarrito(items, cp).then((o) => {
      if (!vigente) return;
      setEnvios(o);
      setEnvioId((actual) => (o.some((x) => x.id === actual) ? actual : (o[0]?.id ?? "")));
    });
    return () => {
      vigente = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cp4 y la clave resumen lo que importa
  }, [cp4, clave]);

  function elegirEnvio(id: string) {
    setEnvioId(id);
    const o = envios?.find((x) => x.id === id);
    if (o) enviarEventoEcommerce("add_shipping_info", { value: subtotal, shipping_tier: o.nombre, items: lineas.map((l) => l.item) });
  }

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!envio) return setError("Elegí cómo querés recibirlo.");
    setError("");
    setEnviando(true);
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "");
    enviarEventoEcommerce("add_payment_info", { value: total, payment_type: "Mercado Pago", items: lineas.map((l) => l.item) });
    const r = await iniciarCompra({
      email: v("email"),
      nombre: v("nombre"),
      telefono: v("telefono"),
      documento: v("documento"),
      condicionIva: v("condicionIva"),
      direccion: {
        calle: v("calle"),
        numero: v("numero"),
        piso: v("piso"),
        localidad: v("localidad"),
        provincia: v("provincia"),
        codigoPostal: cp,
        indicaciones: v("indicaciones"),
      },
      envioId,
      items,
      consentimiento: consentimiento(),
    });
    if (!r.ok) {
      setEnviando(false);
      return setError(r.error);
    }
    window.location.assign(r.url);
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
    <form onSubmit={enviar} className="grid gap-10 md:grid-cols-[1.4fr_1fr]">
      <div className="space-y-8">
        <section>
          <h2 className="mb-3 text-lg font-bold">Tus datos</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Campo etiqueta="Email" className="sm:col-span-2">
              <input name="email" type="email" required autoComplete="email" className={input} />
            </Campo>
            <Campo etiqueta="Nombre y apellido">
              <input name="nombre" required minLength={3} maxLength={120} autoComplete="name" className={input} />
            </Campo>
            <Campo etiqueta="Teléfono">
              <input name="telefono" type="tel" required minLength={6} maxLength={40} autoComplete="tel" className={input} />
            </Campo>
            <Campo etiqueta="DNI o CUIT (para la factura)">
              <input name="documento" required inputMode="numeric" pattern="[0-9.\-\s]{7,14}" className={input} />
            </Campo>
            <Campo etiqueta="Condición frente al IVA">
              <select name="condicionIva" defaultValue="CONSUMIDOR_FINAL" className={input}>
                {CONDICIONES.map((c) => (
                  <option key={c.valor} value={c.valor}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </Campo>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">Dirección de entrega</h2>
          <div className="grid gap-3 sm:grid-cols-6">
            <Campo etiqueta="Calle" className="sm:col-span-4">
              <input name="calle" required maxLength={120} autoComplete="address-line1" className={input} />
            </Campo>
            <Campo etiqueta="Número" className="sm:col-span-2">
              <input name="numero" required maxLength={20} className={input} />
            </Campo>
            <Campo etiqueta="Piso / depto (opcional)" className="sm:col-span-2">
              <input name="piso" maxLength={40} autoComplete="address-line2" className={input} />
            </Campo>
            <Campo etiqueta="Localidad" className="sm:col-span-4">
              <input name="localidad" required maxLength={120} autoComplete="address-level2" className={input} />
            </Campo>
            <Campo etiqueta="Provincia" className="sm:col-span-4">
              <select name="provincia" required defaultValue="" className={input}>
                <option value="" disabled>
                  Elegí una
                </option>
                {PROVINCIAS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </Campo>
            <Campo etiqueta="Código postal" className="sm:col-span-2">
              <input name="cp" required value={cp} onChange={(e) => setCp(e.target.value)} autoComplete="postal-code" className={input} />
            </Campo>
            <Campo etiqueta="Indicaciones para la entrega (opcional)" className="sm:col-span-6">
              <input name="indicaciones" maxLength={300} className={input} />
            </Campo>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-bold">Envío</h2>
          {!cp4 && <p className="text-sm text-neutral-500">Completá el código postal para ver las opciones.</p>}
          {cp4 && envios?.length === 0 && <p className="text-sm text-red-700">No encontramos envíos para ese código postal.</p>}
          <div className="space-y-2">
            {envios?.map((o) => (
              <label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-lg border bg-white p-3 ${envioId === o.id ? "border-tinta" : "border-black/15"}`}>
                <input type="radio" name="envio" value={o.id} checked={envioId === o.id} onChange={() => elegirEnvio(o.id)} />
                <span className="flex-1">
                  <span className="font-medium">{o.nombre}</span>
                  <span className="block text-sm text-neutral-500">{o.plazo}, después de producirlo (3 a 5 días hábiles)</span>
                </span>
                <span className="font-semibold tabular-nums">{formatearPrecio(o.precio)}</span>
              </label>
            ))}
          </div>
        </section>
      </div>

      <aside className="h-fit rounded-2xl bg-white p-6 shadow-sm md:sticky md:top-24">
        <h2 className="mb-4 text-lg font-bold">Tu pedido</h2>
        {invalidos.length > 0 && (
          <p className="mb-3 rounded bg-amber-50 p-2 text-sm text-amber-900">
            Hay cuadros que ya no están disponibles. <Link href="/carrito" className="underline">Revisá el carrito</Link>.
          </p>
        )}
        <ul className="space-y-3">
          {lineas.map((l) => (
            <li key={l.indice} className="flex gap-3 text-sm">
              <MiniaturaCuadro vista={l.vista} terminacion={l.seleccion.terminacion} colorMarco={l.seleccion.colorMarco} titulo={l.titulo} />
              <div className="flex-1">
                <p className="font-semibold uppercase">{l.titulo}</p>
                <p className="text-neutral-600">{l.variante}</p>
                <p className="text-neutral-600">x{l.cantidad}</p>
              </div>
              <p className="tabular-nums">{formatearPrecio(l.subtotal)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-1 border-t border-black/10 pt-4 text-sm">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd className="tabular-nums">{formatearPrecio(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Envío</dt>
            <dd className="tabular-nums">{envio ? formatearPrecio(envio.precio) : "—"}</dd>
          </div>
          <div className="flex justify-between pt-2 text-lg font-bold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatearPrecio(total)}</dd>
          </div>
        </dl>
        {error && (
          <p className="mt-4 rounded bg-red-50 p-3 text-sm text-red-800" role="alert">
            {error}
          </p>
        )}
        <button
          disabled={enviando || cargando || !lineas.length || invalidos.length > 0}
          className="mt-5 w-full rounded-full bg-[#009ee3] px-6 py-3.5 font-semibold text-white disabled:opacity-50"
        >
          {enviando ? "Yendo a Mercado Pago…" : "Pagar con Mercado Pago"}
        </button>
        <p className="mt-3 text-center text-xs text-neutral-500">
          Al pagar aceptás los <Link href="/info/terminos" className="underline">términos y condiciones</Link>.
        </p>
      </aside>
    </form>
  );
}
