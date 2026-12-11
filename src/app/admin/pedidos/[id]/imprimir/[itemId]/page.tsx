import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { exigirAdmin } from "@/lib/admin-guard";
import { Poster } from "@/components/poster/Poster";
import { ANCHO_DISENO } from "@/components/poster/medidas";
import { vistaDeItem } from "@/lib/pedidos";

export const dynamic = "force-dynamic";

/**
 * El póster de un ítem a su tamaño de diseño (900x1200), sin nada alrededor. Es lo que
 * captura el servicio de render a 4x para el PNG de 3600x4800 a 300 DPI. Mientras ese
 * servicio no exista, sirve para revisar el pedido o imprimir a PDF desde el navegador.
 */
export default async function ArchivoImpresion({ params }: PageProps<"/admin/pedidos/[id]/imprimir/[itemId]">) {
  await exigirAdmin();
  const { id, itemId } = await params;
  const item = await prisma.itemPedido.findFirst({ where: { id: itemId, pedidoId: id }, include: { diseno: true } });
  if (!item) notFound();
  return (
    <div id="poster" style={{ width: ANCHO_DISENO }}>
      <Poster vista={vistaDeItem(item.opciones)} titulo={item.diseno.titulo} />
    </div>
  );
}
