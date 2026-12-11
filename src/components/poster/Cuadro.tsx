import type { ReactNode } from "react";
import type { ColorMarco, Terminacion } from "@/generated/prisma/enums";
import { MARCOS } from "@/lib/variantes";

/** Dibuja el marco elegido alrededor del póster, para ver el cuadro terminado y no solo la lámina. */
export function Cuadro({
  terminacion,
  colorMarco,
  children,
}: {
  terminacion: Terminacion;
  colorMarco: ColorMarco;
  children: ReactNode;
}) {
  const marco = terminacion === "ENMARCADO" ? MARCOS[colorMarco].color : null;
  if (!marco) {
    return <div className="shadow-[0_18px_40px_-18px_rgba(0,0,0,.45)]">{children}</div>;
  }
  const madera = colorMarco === "MADERA";
  // El contenedor de afuera define el ancho de referencia: el marco mide 4,2% del cuadro.
  return (
    <div style={{ containerType: "inline-size" }}>
    <div
      style={{
        padding: "4.2cqw",
        background: madera ? `linear-gradient(135deg, #c99a68, ${marco} 45%, #a8784a)` : marco,
        boxShadow:
          "0 30px 50px -22px rgba(0,0,0,.55), inset 0 0 0 1px rgba(255,255,255,.08), inset 0 -2px 4px rgba(0,0,0,.25), inset 0 2px 3px rgba(255,255,255,.15)",
      }}
    >
      <div style={{ boxShadow: "inset 0 0 0 1px rgba(0,0,0,.08), 0 0 6px rgba(0,0,0,.25)" }}>{children}</div>
    </div>
    </div>
  );
}
