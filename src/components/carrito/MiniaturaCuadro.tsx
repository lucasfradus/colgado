import { Cuadro } from "@/components/poster/Cuadro";
import { Poster } from "@/components/poster/Poster";
import type { DisenoVista } from "@/lib/plantillas";
import type { ColorMarco, Terminacion } from "@/generated/prisma/enums";

export function MiniaturaCuadro({ vista, terminacion, colorMarco, titulo }: { vista: DisenoVista; terminacion: Terminacion; colorMarco: ColorMarco; titulo: string }) {
  return (
    <div className="flex w-24 shrink-0 items-center justify-center rounded-lg bg-[#e9e6df] p-3 sm:w-28">
      <div className="w-full">
        <Cuadro terminacion={terminacion} colorMarco={colorMarco}>
          <Poster vista={vista} titulo={titulo} />
        </Cuadro>
      </div>
    </div>
  );
}
