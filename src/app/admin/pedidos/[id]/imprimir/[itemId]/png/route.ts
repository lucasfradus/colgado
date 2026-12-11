import { cookies } from "next/headers";
import { COOKIE_ADMIN, tokenValido } from "@/lib/admin-sesion";
import { prisma } from "@/lib/prisma";
import { renderConfigurado, renderizarPNG } from "@/lib/impresion";
import type { OpcionesItem } from "@/lib/pedidos";

/** Descarga el PNG de impresión (3600x4800, 300 DPI) de un ítem, generado por el servicio de render. */
export async function GET(_req: Request, ctx: RouteContext<"/admin/pedidos/[id]/imprimir/[itemId]/png">) {
  if (!(await tokenValido((await cookies()).get(COOKIE_ADMIN)?.value))) return new Response("No autorizado", { status: 401 });
  const { id, itemId } = await ctx.params;
  const item = await prisma.itemPedido.findFirst({ where: { id: itemId, pedidoId: id }, include: { pedido: true, diseno: true } });
  if (!item) return new Response("No existe", { status: 404 });
  if (!renderConfigurado()) {
    return new Response("Falta configurar el servicio de render (RENDER_URL y RENDER_TOKEN). Ver render/README.md.", { status: 503 });
  }
  try {
    const png = await renderizarPNG(item.id);
    const o = item.opciones as unknown as OpcionesItem;
    const nombre = `colgado-${item.pedido.numero}-${item.diseno.slug}-${o.medida.slice(1).toLowerCase()}.png`;
    return new Response(png, {
      headers: { "Content-Type": "image/png", "Content-Disposition": `attachment; filename="${nombre}"`, "Cache-Control": "no-store" },
    });
  } catch (e) {
    console.error("[impresion] falló el render", itemId, e);
    return new Response("El servicio de render no respondió. Probá de nuevo en un rato.", { status: 502 });
  }
}
