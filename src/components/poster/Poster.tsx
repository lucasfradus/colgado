import type { CSSProperties, ReactNode } from "react";
import type { CamposBanda, CamposDeporte, CamposPelicula, DisenoVista } from "@/lib/plantillas";
import { px, tamanoTitulo } from "./medidas";

/**
 * Póster de una plantilla, en proporción 3:4. Es el mismo diseño minimalista del
 * generador (papel claro, título en Inter Black, tira de paleta abajo).
 * Componente de servidor y de cliente: no usa hooks, así sirve para la grilla,
 * la ficha y la preview del admin.
 */

const PAPEL = "#F4F3EF";
const TINTA = "#111111";
const GRIS = "#8a8a86";

export function Poster({ vista, className = "", titulo }: { vista: DisenoVista; className?: string; titulo?: string }) {
  return (
    <div
      className={`relative w-full overflow-hidden ${className}`}
      style={{ containerType: "inline-size", aspectRatio: "3 / 4", background: PAPEL, color: TINTA }}
      role="img"
      aria-label={titulo ? `Póster de ${titulo}` : undefined}
    >
      <div
        className="absolute inset-0 flex flex-col"
        style={{ padding: `${px(64)} ${px(60)} ${px(52)}`, fontFamily: "var(--font-poster)", WebkitFontSmoothing: "antialiased" }}
      >
        {vista.plantilla === "PELICULA" && <Pelicula c={vista.campos} paleta={vista.paleta} imagenUrl={vista.imagenUrl} />}
        {vista.plantilla === "BANDA" && <Banda c={vista.campos} paleta={vista.paleta} imagenUrl={vista.imagenUrl} />}
        {vista.plantilla === "DEPORTE" && <Deporte c={vista.campos} paleta={vista.paleta} imagenUrl={vista.imagenUrl} />}
        <TiraPaleta paleta={vista.paleta} />
      </div>
    </div>
  );
}

function Titulo({ texto, base = 96 }: { texto: string; base?: number }) {
  const t = tamanoTitulo(texto, base);
  return (
    <h2
      style={{
        fontWeight: 900,
        textTransform: "uppercase",
        fontSize: px(t),
        lineHeight: 0.9,
        letterSpacing: "-0.035em",
        marginLeft: "-0.04em",
        overflowWrap: "anywhere",
      }}
    >
      {texto}
    </h2>
  );
}

function Etiqueta({ children }: { children: ReactNode }) {
  return (
    <div style={{ fontSize: px(10.5), fontWeight: 500, color: GRIS, letterSpacing: "0.02em", marginBottom: px(5) }}>{children}</div>
  );
}

function Figura({ children, imagenUrl, style }: { children?: ReactNode; imagenUrl?: string | null; style?: CSSProperties }) {
  return (
    <figure className="relative overflow-hidden" style={{ flex: "1 1 auto", minHeight: 0, margin: `${px(34)} 0 ${px(30)}`, ...style }}>
      {imagenUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- la imagen puede ser de cualquier origen cargado en el admin
        <img src={imagenUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        children
      )}
    </figure>
  );
}

function TiraPaleta({ paleta }: { paleta: string[] }) {
  return (
    <div className="grid" style={{ flex: "0 0 auto", marginTop: px(28), height: px(26), gridTemplateColumns: `repeat(${paleta.length || 1}, 1fr)` }}>
      {paleta.map((c, i) => (
        <div key={i} style={{ background: c }} />
      ))}
    </div>
  );
}

const color = (paleta: string[], i: number) => paleta[i % Math.max(paleta.length, 1)] ?? "#999";

/* ---------- Películas: igual que el generador, con una composición de color si no hay foto ---------- */

function Pelicula({ c, paleta, imagenUrl }: { c: CamposPelicula; paleta: string[]; imagenUrl?: string | null }) {
  return (
    <>
      <header style={{ flex: "0 0 auto" }}>
        <Titulo texto={c.titulo} />
        {c.sinopsis && (
          <p style={{ marginTop: px(22), maxWidth: "68%", fontSize: px(12.5), lineHeight: 1.5, color: "#2b2b2b" }}>{c.sinopsis}</p>
        )}
      </header>
      <Figura imagenUrl={imagenUrl} style={{ background: color(paleta, 0) }}>
        <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, ${color(paleta, 0)} 0%, ${color(paleta, 1)} 100%)` }} />
        <div
          className="absolute rounded-full"
          style={{ width: "38%", aspectRatio: "1", left: "50%", top: "58%", transform: "translate(-50%, -50%)", background: color(paleta, 2) }}
        />
        <div className="absolute inset-x-0 bottom-0" style={{ height: "30%", background: color(paleta, 3) }} />
        <div className="absolute inset-x-0 bottom-0" style={{ height: "12%", background: color(paleta, 4) }} />
      </Figura>
      <footer className="flex items-end justify-between" style={{ flex: "0 0 auto", gap: px(40) }}>
        <div>
          <Etiqueta>Dirigida por</Etiqueta>
          <div style={{ fontSize: px(17), fontWeight: 700, letterSpacing: "-0.01em", whiteSpace: "nowrap" }}>{c.director}</div>
        </div>
        <div style={{ maxWidth: "62%", textAlign: "right", fontSize: px(12), lineHeight: 1.55, fontWeight: 500, color: "#1d1d1d" }}>
          {c.elenco.map((n, i) => (
            <span key={i}>
              {i > 0 && <span style={{ color: "#9a9a96" }}> · </span>}
              {n}
            </span>
          ))}
        </div>
      </footer>
    </>
  );
}

/* ---------- Bandas: disco de vinilo con la paleta y la lista de temas ---------- */

function Banda({ c, paleta, imagenUrl }: { c: CamposBanda; paleta: string[]; imagenUrl?: string | null }) {
  return (
    <>
      <header style={{ flex: "0 0 auto" }}>
        <Titulo texto={c.nombre} />
        {c.titulo && <p style={{ marginTop: px(18), fontSize: px(22), fontWeight: 500, letterSpacing: "-0.01em" }}>{c.titulo}</p>}
      </header>
      <Figura imagenUrl={imagenUrl} style={{ background: color(paleta, 5) }}>
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="relative rounded-full"
            style={{
              height: "86%",
              aspectRatio: "1",
              background: `repeating-radial-gradient(circle, ${color(paleta, 0)} 0 ${px(3)}, ${color(paleta, 1)} ${px(3)} ${px(6)})`,
            }}
          >
            <div
              className="absolute rounded-full"
              style={{ inset: "33%", background: color(paleta, 2), boxShadow: `0 0 0 ${px(14)} ${color(paleta, 3)}` }}
            />
            <div className="absolute rounded-full" style={{ inset: "48.5%", background: PAPEL }} />
          </div>
        </div>
      </Figura>
      <footer className="flex items-end justify-between" style={{ flex: "0 0 auto", gap: px(40) }}>
        <div>
          <Etiqueta>{c.lugar || " "}</Etiqueta>
          <div style={{ fontSize: px(17), fontWeight: 700, whiteSpace: "nowrap" }}>{c.fecha}</div>
        </div>
        <ol
          style={{ columnCount: c.detalle.length > 6 ? 2 : 1, columnGap: px(24), fontSize: px(11.5), lineHeight: 1.55, fontWeight: 500, maxWidth: "62%" }}
        >
          {c.detalle.map((t, i) => (
            <li key={i} style={{ breakInside: "avoid" }}>
              <span style={{ color: "#9a9a96", fontVariantNumeric: "tabular-nums" }}>{String(i + 1).padStart(2, "0")} </span>
              {t}
            </li>
          ))}
        </ol>
      </footer>
    </>
  );
}

/* ---------- Deporte: marcador grande y la cancha dibujada con la paleta ---------- */

function Deporte({ c, paleta, imagenUrl }: { c: CamposDeporte; paleta: string[]; imagenUrl?: string | null }) {
  const linea = `${px(3)} solid rgba(255,255,255,.85)`;
  return (
    <>
      <header style={{ flex: "0 0 auto" }}>
        {c.competencia && <Etiqueta>{c.competencia}</Etiqueta>}
        <Titulo texto={`${c.local} ${c.visitante}`} base={84} />
        {c.resultado && (
          <p style={{ marginTop: px(16), fontSize: px(40), fontWeight: 900, letterSpacing: "-0.02em", fontVariantNumeric: "tabular-nums" }}>
            {c.resultado}
          </p>
        )}
      </header>
      <Figura imagenUrl={imagenUrl}>
        <div
          className="absolute inset-0"
          style={{
            background: `repeating-linear-gradient(90deg, ${color(paleta, 0)} 0 12.5%, ${color(paleta, 1)} 12.5% 25%)`,
          }}
        />
        <div className="absolute" style={{ inset: "7%", border: linea }}>
          <div className="absolute inset-y-0 left-1/2" style={{ borderLeft: linea }} />
          <div
            className="absolute rounded-full"
            style={{ width: "24%", aspectRatio: "1", left: "50%", top: "50%", transform: "translate(-50%, -50%)", border: linea }}
          />
          <div className="absolute left-0" style={{ top: "28%", bottom: "28%", width: "14%", border: linea, borderLeft: 0 }} />
          <div className="absolute right-0" style={{ top: "28%", bottom: "28%", width: "14%", border: linea, borderRight: 0 }} />
        </div>
        <div
          className="absolute rounded-full"
          style={{ width: "3.5%", aspectRatio: "1", left: "62%", top: "40%", background: color(paleta, 2), boxShadow: `0 0 0 ${px(3)} #fff` }}
        />
      </Figura>
      <footer className="flex items-end justify-between" style={{ flex: "0 0 auto", gap: px(40) }}>
        <div>
          <Etiqueta>{c.estadio || " "}</Etiqueta>
          <div style={{ fontSize: px(17), fontWeight: 700, whiteSpace: "nowrap" }}>{c.fecha}</div>
        </div>
        <div style={{ maxWidth: "62%", textAlign: "right", fontSize: px(12), lineHeight: 1.55, fontWeight: 500 }}>
          {c.formacion.map((n, i) => (
            <span key={i}>
              {i > 0 && <span style={{ color: "#9a9a96" }}> · </span>}
              {n}
            </span>
          ))}
        </div>
      </footer>
    </>
  );
}
