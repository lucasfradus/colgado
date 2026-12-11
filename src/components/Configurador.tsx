"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Poster } from "./poster/Poster";
import { Cuadro } from "./poster/Cuadro";
import { BotonWhatsapp } from "./BotonWhatsapp";
import { enviarEvento, enviarEventoEcommerce, itemDeDiseno } from "@/lib/analytics";
import { MARCOS, MEDIDAS, TERMINACIONES, buscarVariante, formatearPrecio, nombreVariante, type Seleccion, type VarianteTienda } from "@/lib/variantes";
import type { DisenoVista } from "@/lib/plantillas";
import { ETIQUETAS_CAMPOS, PALETAS, aplicarPaleta, type NombrePaleta } from "@/lib/personalizacion";
import { agregarItem, guardarCarrito, leerCarrito } from "@/lib/carrito";
import type { Categoria, ColorMarco, Medida, Terminacion } from "@/generated/prisma/enums";

type Props = {
  diseno: { slug: string; titulo: string; categoria: Categoria };
  vista: DisenoVista;
  variantes: VarianteTienda[];
};

/**
 * Ficha: el cliente elige medida, terminación y marco, personaliza textos y paleta, y ve
 * el cuadro terminado con su precio. Lo que ve es lo que se imprime (mismo componente Poster).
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

  const [campos, setCampos] = useState<Record<string, unknown>>(() => ({ ...vista.campos }));
  const [paleta, setPaleta] = useState<NombrePaleta>("original");
  const [agregado, setAgregado] = useState(false);
  const vistaActual = useMemo(
    () => ({ ...vista, campos, paleta: aplicarPaleta(vista.paleta, paleta) }) as DisenoVista,
    [vista, campos, paleta],
  );
  const etiquetas = ETIQUETAS_CAMPOS[vista.plantilla];
  // El primer campo de cada plantilla (título, banda, local) es obligatorio; en deporte también el visitante.
  const obligatorios = vista.plantilla === "DEPORTE" ? ["local", "visitante"] : [etiquetas[0].campo];
  const faltaTexto = obligatorios.some((c) => !String(campos[c] ?? "").trim());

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

  function cambiarCampo(campo: string, valor: string, lista?: boolean) {
    setCampos((c) => ({ ...c, [campo]: lista ? valor.split("\n").slice(0, 16) : valor }));
  }

  function medirTexto(campo: string) {
    enviarEvento("personalizar", { opcion: "texto", valor: campo, item_id: diseno.slug, precio: variante?.precio });
  }

  function elegirPaleta(p: NombrePaleta) {
    setPaleta(p);
    enviarEvento("personalizar", { opcion: "paleta", valor: p, item_id: diseno.slug, precio: variante?.precio });
  }

  function agregarAlCarrito() {
    if (!variante || faltaTexto) return;
    // Las listas se guardan sin renglones vacíos (en pantalla se dejan para poder escribir).
    const limpios = Object.fromEntries(
      Object.entries(campos).map(([k, v]) => [k, Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : v]),
    );
    guardarCarrito(agregarItem(leerCarrito(), { slug: diseno.slug, varianteId: variante.id, cantidad: 1, campos: limpios, paleta }));
    enviarEventoEcommerce("add_to_cart", {
      value: variante.precio,
      items: [{ ...itemDeDiseno(diseno, { seleccion: sel, precio: variante.precio }), quantity: 1 }],
    });
    setAgregado(true);
  }

  const boton = (activo: boolean) =>
    `rounded-lg border px-4 py-2.5 text-sm font-medium transition ${activo ? "border-tinta bg-tinta text-white" : "border-black/15 bg-white hover:border-tinta"}`;

  // El 45x60 se ve más grande en la pared que el 30x40.
  const anchoPreview = sel.medida === "M45X60" ? "max-w-[22rem]" : "max-w-[17rem]";

  return (
    <div className="grid gap-10 md:grid-cols-[1.1fr_1fr]">
      <div className="flex min-h-[34rem] items-center justify-center rounded-2xl bg-[#e9e6df] px-6 py-12 md:sticky md:top-24 md:self-start">
        <div className={`w-full transition-all duration-300 ${anchoPreview}`}>
          <Cuadro terminacion={sel.terminacion} colorMarco={sel.colorMarco}>
            <Poster vista={vistaActual} titulo={diseno.titulo} />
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

        <fieldset className="mt-6">
          <legend className="mb-2 text-sm font-semibold">Paleta</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(PALETAS) as NombrePaleta[]).map((p) => (
              <button key={p} type="button" className={`${boton(paleta === p)} flex items-center gap-2`} onClick={() => elegirPaleta(p)}>
                <span className="flex h-3 overflow-hidden rounded-sm">
                  {aplicarPaleta(vista.paleta, p).map((c, i) => (
                    <span key={i} className="w-2" style={{ background: c }} />
                  ))}
                </span>
                {PALETAS[p]}
              </button>
            ))}
          </div>
        </fieldset>

        <details className="mt-6 rounded-xl border border-black/10 bg-white">
          <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">Personalizar textos</summary>
          <div className="space-y-3 px-4 pb-4">
            <p className="text-xs text-neutral-500">Cambiá lo que quieras: un título, una fecha, una frase propia. La preview se actualiza al instante.</p>
            {etiquetas.map(({ campo, etiqueta, lista, max }) => {
              const valor = campos[campo];
              const comun = {
                id: `campo-${campo}`,
                className: "w-full rounded-lg border border-black/15 px-3 py-2 text-sm",
                onBlur: () => medirTexto(campo),
              };
              return (
                <label key={campo} htmlFor={`campo-${campo}`} className="block">
                  <span className="mb-1 block text-xs font-medium text-neutral-600">{etiqueta}</span>
                  {lista ? (
                    <textarea {...comun} rows={4} value={Array.isArray(valor) ? valor.join("\n") : ""} onChange={(e) => cambiarCampo(campo, e.target.value, true)} />
                  ) : campo === "sinopsis" ? (
                    <textarea {...comun} rows={3} maxLength={max} value={String(valor ?? "")} onChange={(e) => cambiarCampo(campo, e.target.value)} />
                  ) : (
                    <input {...comun} maxLength={max} value={String(valor ?? "")} onChange={(e) => cambiarCampo(campo, e.target.value)} />
                  )}
                </label>
              );
            })}
            <button type="button" className="text-xs underline" onClick={() => setCampos({ ...vista.campos })}>
              Volver a los textos originales
            </button>
          </div>
        </details>

        <button
          type="button"
          onClick={agregarAlCarrito}
          disabled={!variante || faltaTexto}
          className="mt-8 inline-flex w-full items-center justify-center rounded-full bg-tinta px-6 py-3.5 font-semibold text-white disabled:opacity-40"
        >
          Agregar al carrito
        </button>
        {faltaTexto && <p className="mt-2 text-sm text-red-700">Completá el título para poder agregarlo.</p>}
        {agregado && (
          <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-900" role="status">
            ¡Listo! Lo sumamos al carrito.{" "}
            <Link href="/carrito" className="font-semibold underline">
              Ir al carrito
            </Link>
          </p>
        )}
        <BotonWhatsapp
          ubicacion="ficha"
          mensaje={`Hola! Tengo una consulta sobre el cuadro "${diseno.titulo}" en ${nombreVariante(sel)}.`}
          className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-black/15 px-6 py-3 text-sm font-medium hover:border-tinta"
        >
          ¿Dudas? Escribinos por WhatsApp
        </BotonWhatsapp>

        <ul className="mt-6 space-y-1 text-sm text-neutral-600">
          <li>Impresión de alta calidad en papel mate, 300 DPI.</li>
          <li>Envíos a todo el país por Andreani y Correo Argentino.</li>
          <li>Pagá con tarjeta, débito o dinero en cuenta de Mercado Pago.</li>
        </ul>
      </div>
    </div>
  );
}
