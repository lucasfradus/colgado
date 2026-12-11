"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { exigirAdmin } from "@/lib/admin-guard";
import { EstadoPedido } from "@/generated/prisma/enums";
import { avisarDespacho } from "@/lib/emails";

const cambioSchema = z.object({
  estado: z.enum(EstadoPedido),
  tracking: z.string().trim().max(80).optional(),
});

/** Cambio manual de estado. Al despachar se guarda el número de seguimiento (las etiquetas automáticas llegan en la etapa 3). */
export async function cambiarEstado(id: string, form: FormData) {
  await exigirAdmin();
  const { estado, tracking } = cambioSchema.parse({ estado: form.get("estado"), tracking: form.get("tracking") || undefined });
  const pedido = await prisma.pedido.findUniqueOrThrow({ where: { id }, select: { envioElegido: true, costoEnvio: true, despachadoEn: true } });
  await prisma.pedido.update({
    where: { id },
    data: { estado, despachadoEn: estado === "DESPACHADO" && !pedido.despachadoEn ? new Date() : undefined },
  });
  if (tracking) {
    const elegido = pedido.envioElegido as { transportista?: "ANDREANI" | "CORREO_ARGENTINO" } | null;
    const transportista = elegido?.transportista ?? "ANDREANI";
    await prisma.envio.upsert({
      where: { pedidoId: id },
      create: { pedidoId: id, transportista, tracking, estado: "despachado", costo: pedido.costoEnvio },
      update: { tracking },
    });
  }
  // El aviso sale una vez, la primera vez que el pedido pasa a despachado.
  if (estado === "DESPACHADO" && !pedido.despachadoEn) await avisarDespacho(id);
  revalidatePath("/admin/pedidos");
  revalidatePath(`/admin/pedidos/${id}`);
}
