"use client";

import { useEffect, useState } from "react";
import { Poster } from "./poster/Poster";
import { Cuadro } from "./poster/Cuadro";
import { BotonWhatsapp } from "./BotonWhatsapp";
import { enviarEvento, enviarEventoEcommerce, itemDeDiseno } from "@/lib/analytics";
import { MARCOS, MEDIDAS, TERMINACIONES, buscarVariante, formatearPrecio, nombreVariante, type Seleccion, type VarianteTienda } from "@/lib/variantes";
import type { DisenoVista } from "@/lib/plantillas";
import type { Categoria, ColorMarco, Medida, Terminacion } from "@/generated/prisma/enums";

type Props = {
  diseno: { slug: string; titulo: string; categoria: Categoria };
  vista: DisenoVista;
  variantes: VarianteTienda[];
};

/**
 * Ficha: el cliente elige medida, terminación y marco y ve el cuadro terminado con su precio.
 * La compra online llega en la etapa 2; mientras tanto el botón arma el pedido por WhatsApp.
 */
export function Configurador({ diseno, vista, variantes }: Props) {
  const medidas = (Object.keys(MEDIDAS) as Medida[]).filter((m) => variantes.some((v) => v.medida === m));
  const [sel, setSel] = useState<Seleccion>(() => {
    const inicial = variantes.find((v) => v.terminacion === "ENMARCADO") ?? variantes[0];
    return inicial
      ? { medida: inicial.medida, terminacion: inicial.terminacion, colorMarco: inicial.colorMarco }
      : { medida: "M30X40", terminacion: "LAMINA", colorMarco: "NINGUNO" };
  });
  const variante = buscarVariante(variantes, sel);
  const terminaciones = (Object.keys(TERMINACIONES) as Terminacion[]).filter((t) =>
    variantes.some((v) => v.medida === sel.medida && v.terminacion === t),
  );
  const marcos = variantes.filter((v) => v.medida === sel.medida && v.terminacion === "ENMARCADO").map((v) => v.colorMarco);

  useEffect(() => {
    enviarEventoEcommerce("view_item", {
      value: variante?.precio,
      items: [itemDeDiseno(diseno, { seleccion: sel, precio: variante?.precio })],
    });
    // Solo al abrir la ficha.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [diseno.slug]);

  function cambiar(opcion: keyof Seleccion, valor: string) {
    const nueva = { ...sel, [opcion]: valor } as Seleccion;
    if (nueva.terminacion === "ENMARCADO" && nueva.colorMarco === "NINGUNO") {
      nueva.colorMarco = variantes.find((v) => v.medida === nueva.medida && v.terminacion === "ENMARCADO")?.colorMarco ?? "NEGRO";
    }
    const v = buscarVariante(variantes, nueva);
    if (v && nueva.terminacion === "ENMARCADO") nueva.colorMarco = v.colorMarco;
    setSel(nueva);
    enviarEvento("personalizar", { opcion, valor, item_id: diseno.slug, precio: v?.precio });
  }

  const boton = (activo: boolean) =>
    `rounded-lg border px-4 py-2.5 text-sm font-medium transition ${activo ? "border-tinta bg-tinta text-white" : "border-black/15 bg-white hover:border-tinta"}`;

  // El 45x60 se ve más grande en la pared que el 30x40.
  const anchoPreview = sel.medida === "M45X60" ? "max-w-[22rem]" : "max-w-[17rem]";

  return (
    <div className="grid gap-10 md:grid-cols-[1.1fr_1fr]">
      <div className="flex min-h-[34rem] items-center justify-center rounded-2xl bg-[#e9e6df] px-6 py-12">
        <div className={`w-full transition-all duration-300 ${anchoPreview}`}>
          <Cuadro terminacion={sel.terminacion} colorMarco={sel.colorMarco}>
            <Poster vista={vista} titulo={diseno.titulo} />
          </Cuadro>
        </div>
      </div>

      <div>
        <h1 className="text-4xl font-black tracking-tight uppercase">{diseno.titulo}</h1>
        <p className="mt-3 text-3xl font-semibold">{variante ? formatearPrecio(variante.precio) : "Sin stock"}</p>
        <p className="text-sm text-neutral-500">{nombreVariante(sel)}</p>

        <fieldset className="mt-8">
          <legend className="mb-2 text-sm font-semibold">Medida</legend>
          <div className="flex flex-wrap gap-2">
            {medidas.map((m) => (
              <button key={m} type="button" className={boton(sel.medida === m)} onClick={() => cambiar("medida", m)}>
                {MEDIDAS[m].nombre}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="mt-6">
          <legend className="mb-2 text-sm font-semibold">Terminación</legend>
          <div className="flex flex-wrap gap-2">
            {terminaciones.map((t) => (
              <button key={t} type="button" className={boton(sel.terminacion === t)} onClick={() => cambiar("terminacion", t)}>
                {TERMINACIONES[t].nombre}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm text-neutral-500">{TERMINACIONES[sel.terminacion].detalle}</p>
        </fieldset>

        {sel.terminacion === "ENMARCADO" && marcos.length > 0 && (
          <fieldset className="mt-6">
            <legend className="mb-2 text-sm font-semibold">Color del marco: {MARCOS[sel.colorMarco].nombre}</legend>
            <div className="flex gap-3">
              {marcos.map((c: ColorMarco) => (
                <button
                  key={c}
                  type="button"
                  title={MARCOS[c].nombre}
                  aria-label={MARCOS[c].nombre}
                  aria-pressed={sel.colorMarco === c}
                  onClick={() => cambiar("colorMarco", c)}
                  className={`h-10 w-10 rounded-full border-2 ${sel.colorMarco === c ? "border-tinta ring-2 ring-tinta ring-offset-2 ring-offset-papel" : "border-black/15"}`}
                  style={{ background: MARCOS[c].color ?? undefined }}
                />
              ))}
            </div>
          </fieldset>
        )}

        <div className="mt-10 rounded-xl border border-black/10 bg-white p-5">
          <p className="font-semibold">La compra online llega muy pronto.</p>
          <p className="mt-1 text-sm text-neutral-600">Mientras tanto, pedilo por WhatsApp y te pasamos el link de pago de Mercado Pago.</p>
          <BotonWhatsapp
            ubicacion="ficha"
            mensaje={`Hola! Quiero el cuadro "${diseno.titulo}" en ${nombreVariante(sel)}${variante ? ` (${formatearPrecio(variante.precio)})` : ""}.`}
            className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-tinta px-6 py-3 font-semibold text-white"
          >
            Pedirlo por WhatsApp
          </BotonWhatsapp>
        </div>

        <ul className="mt-6 space-y-1 text-sm text-neutral-600">
          <li>Impresión de alta calidad en papel mate, 300 DPI.</li>
          <li>Envíos a todo el país por Andreani y Correo Argentino.</li>
          <li>Pagá con tarjeta, débito o dinero en cuenta de Mercado Pago.</li>
        </ul>
      </div>
    </div>
  );
}
