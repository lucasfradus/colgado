"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Poster } from "@/components/poster/Poster";
import { guardarDiseno } from "@/app/admin/acciones";
import { CATEGORIAS, HEX, camposBanda, camposDeporte, camposPelicula, type DisenoVista } from "@/lib/plantillas";
import type { Categoria, Plantilla } from "@/generated/prisma/enums";

export type DisenoEditable = {
  id?: string;
  slug: string;
  titulo: string;
  categoria: Categoria;
  plantilla: Plantilla;
  anio: number | null;
  descripcion: string | null;
  imagenUrl: string | null;
  paleta: string[];
  campos: Record<string, unknown>;
  destacado: boolean;
  activo: boolean;
  orden: number;
};

type Campo = { clave: string; etiqueta: string; tipo: "texto" | "parrafo" | "lista" };

/** Formulario de cada plantilla. "lista" se edita como una línea por elemento. */
const FORMULARIOS: Record<Plantilla, Campo[]> = {
  PELICULA: [
    { clave: "titulo", etiqueta: "Título en el póster", tipo: "texto" },
    { clave: "sinopsis", etiqueta: "Sinopsis", tipo: "parrafo" },
    { clave: "director", etiqueta: "Director", tipo: "texto" },
    { clave: "elenco", etiqueta: "Elenco (uno por línea)", tipo: "lista" },
  ],
  BANDA: [
    { clave: "nombre", etiqueta: "Banda", tipo: "texto" },
    { clave: "titulo", etiqueta: "Disco, show o canción", tipo: "texto" },
    { clave: "lugar", etiqueta: "Lugar", tipo: "texto" },
    { clave: "fecha", etiqueta: "Fecha", tipo: "texto" },
    { clave: "detalle", etiqueta: "Temas o formación (uno por línea)", tipo: "lista" },
  ],
  DEPORTE: [
    { clave: "local", etiqueta: "Local", tipo: "texto" },
    { clave: "visitante", etiqueta: "Visitante", tipo: "texto" },
    { clave: "resultado", etiqueta: "Resultado", tipo: "texto" },
    { clave: "competencia", etiqueta: "Competencia", tipo: "texto" },
    { clave: "estadio", etiqueta: "Estadio", tipo: "texto" },
    { clave: "fecha", etiqueta: "Fecha", tipo: "texto" },
    { clave: "formacion", etiqueta: "Formación (uno por línea)", tipo: "lista" },
  ],
};

const ESQUEMAS = { PELICULA: camposPelicula, BANDA: camposBanda, DEPORTE: camposDeporte };

const input = "mt-1 w-full rounded border border-black/20 bg-white px-3 py-2 text-sm";

export function EditorDiseno({ inicial }: { inicial: DisenoEditable }) {
  const router = useRouter();
  const [d, setD] = useState(inicial);
  const [error, setError] = useState<string | null>(null);
  const [guardadoOk, setGuardadoOk] = useState(false);
  const [pendiente, startTransition] = useTransition();

  const set = <K extends keyof DisenoEditable>(k: K, v: DisenoEditable[K]) => {
    setGuardadoOk(false);
    setD((prev) => ({ ...prev, [k]: v }));
  };
  const setCampo = (k: string, v: unknown) => set("campos", { ...d.campos, [k]: v });

  const camposOk = ESQUEMAS[d.plantilla].safeParse(d.campos);
  const paletaOk = d.paleta.length === 6 && d.paleta.every((c) => HEX.test(c));
  const vista = camposOk.success && paletaOk ? ({ plantilla: d.plantilla, campos: camposOk.data, paleta: d.paleta, imagenUrl: d.imagenUrl } as DisenoVista) : null;

  function cambiarCategoria(c: Categoria) {
    const plantilla = CATEGORIAS[c].plantilla;
    setD((prev) => ({ ...prev, categoria: c, plantilla, campos: prev.plantilla === plantilla ? prev.campos : {} }));
  }

  function guardar() {
    setError(null);
    startTransition(async () => {
      const r = await guardarDiseno({ ...d, descripcion: d.descripcion || null, imagenUrl: d.imagenUrl || null });
      if (!r.ok) return setError(r.error);
      setGuardadoOk(true);
      if (!d.id) router.replace(`/admin/disenos/${r.id}`);
      else router.refresh();
    });
  }

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-6 rounded-lg bg-white p-6 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Nombre en la tienda
            <input className={input} value={d.titulo} onChange={(e) => set("titulo", e.target.value)} />
          </label>
          <label className="text-sm font-medium">
            Slug (URL)
            <input className={input} value={d.slug} placeholder="blade-runner" onChange={(e) => set("slug", e.target.value.toLowerCase())} />
          </label>
          <label className="text-sm font-medium">
            Categoría
            <select className={input} value={d.categoria} onChange={(e) => cambiarCategoria(e.target.value as Categoria)}>
              {(Object.keys(CATEGORIAS) as Categoria[]).map((c) => (
                <option key={c} value={c}>
                  {CATEGORIAS[c].nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium">
            Año
            <input
              className={input}
              type="number"
              value={d.anio ?? ""}
              onChange={(e) => set("anio", e.target.value ? Number(e.target.value) : null)}
            />
          </label>
        </div>
        <label className="block text-sm font-medium">
          Descripción (ficha, Google y Merchant Center)
          <textarea className={input} rows={2} value={d.descripcion ?? ""} onChange={(e) => set("descripcion", e.target.value)} />
        </label>
        <label className="block text-sm font-medium">
          URL de la foto (opcional; sin foto se dibuja con la paleta)
          <input className={input} value={d.imagenUrl ?? ""} placeholder="https://…" onChange={(e) => set("imagenUrl", e.target.value)} />
        </label>

        <fieldset>
          <legend className="text-sm font-medium">Paleta (6 colores)</legend>
          <div className="mt-2 flex flex-wrap gap-3">
            {d.paleta.map((c, i) => (
              <div key={i} className="flex items-center gap-1">
                <input
                  type="color"
                  value={HEX.test(c) ? c : "#999999"}
                  onChange={(e) => set("paleta", d.paleta.map((x, j) => (j === i ? e.target.value : x)))}
                  className="h-9 w-9 cursor-pointer"
                />
                <input
                  className="w-20 rounded border border-black/20 px-2 py-1 font-mono text-xs"
                  value={c}
                  onChange={(e) => set("paleta", d.paleta.map((x, j) => (j === i ? e.target.value : x)))}
                />
              </div>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-4 border-t pt-6">
          <legend className="text-sm font-semibold">Textos del póster</legend>
          {FORMULARIOS[d.plantilla].map((f) => {
            const valor = d.campos[f.clave];
            if (f.tipo === "lista") {
              return (
                <label key={f.clave} className="block text-sm font-medium">
                  {f.etiqueta}
                  <textarea
                    className={input}
                    rows={4}
                    value={Array.isArray(valor) ? valor.join("\n") : ""}
                    onChange={(e) => setCampo(f.clave, e.target.value.split("\n").map((s) => s.trim()).filter(Boolean))}
                  />
                </label>
              );
            }
            return (
              <label key={f.clave} className="block text-sm font-medium">
                {f.etiqueta}
                {f.tipo === "parrafo" ? (
                  <textarea className={input} rows={3} value={String(valor ?? "")} onChange={(e) => setCampo(f.clave, e.target.value)} />
                ) : (
                  <input className={input} value={String(valor ?? "")} onChange={(e) => setCampo(f.clave, e.target.value)} />
                )}
              </label>
            );
          })}
        </fieldset>

        <div className="flex flex-wrap items-center gap-6 border-t pt-6 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={d.activo} onChange={(e) => set("activo", e.target.checked)} /> Visible en la tienda
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={d.destacado} onChange={(e) => set("destacado", e.target.checked)} /> Destacado en el inicio
          </label>
          <label className="flex items-center gap-2">
            Orden
            <input type="number" className="w-20 rounded border border-black/20 px-2 py-1" value={d.orden} onChange={(e) => set("orden", Number(e.target.value))} />
          </label>
        </div>

        {error && <p className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <div className="flex items-center gap-4">
          <button onClick={guardar} disabled={pendiente} className="rounded bg-tinta px-6 py-2 font-semibold text-white disabled:opacity-50">
            {pendiente ? "Guardando…" : "Guardar"}
          </button>
          {guardadoOk && <span className="text-sm text-green-700">Guardado.</span>}
        </div>
      </div>

      <div className="lg:sticky lg:top-6 lg:self-start">
        <div className="text-sm font-medium text-neutral-500">Vista previa</div>
        <div className="mt-2 bg-white p-4 shadow-sm">
          {vista ? <Poster vista={vista} /> : <p className="p-8 text-center text-sm text-neutral-500">Completá los campos obligatorios para ver la preview.</p>}
        </div>
      </div>
    </div>
  );
}
