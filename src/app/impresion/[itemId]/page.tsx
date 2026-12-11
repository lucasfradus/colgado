import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { firmaImpresionValida } from "@/lib/impresion";
import { vistaDeItem } from "@/lib/pedidos";
import { Poster } from "@/components/poster/Poster";
import { ANCHO_DISENO } from "@/components/poster/medidas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Página que captura el servicio de render: solo el póster, a 900x1200, sin la tienda
 * alrededor ni medición. Requiere la firma temporal que arma src/lib/impresion.ts.
 */
export default async function Impresion({ params, searchParams }: PageProps<"/impresion/[itemId]">) {
  const { itemId } = await params;
  const { vence, firma } = await searchParams;
  if (!firmaImpresionValida(itemId, vence, firma)) notFound();
  const item = await prisma.itemPedido.findUnique({ where: { id: itemId }, include: { diseno: true } });
  if (!item) notFound();
  return (
    <div id="poster" style={{ width: ANCHO_DISENO, margin: 0 }}>
      <Poster vista={vistaDeItem(item.opciones)} titulo={item.diseno.titulo} />
    </div>
  );
}
