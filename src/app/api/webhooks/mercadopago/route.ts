import { NextResponse, type NextRequest } from "next/server";
import { firmaValida, mpConfigurado } from "@/lib/mercadopago";
import { procesarPagoMP } from "@/lib/pedidos";
import { ipDe, permitir } from "@/lib/rate-limit";

/**
 * Notificaciones de Mercado Pago (webhooks). Solo nos interesan los pagos: con el id se
 * consulta el pago a la API (nunca se confía en el cuerpo) y se actualiza el pedido.
 * Mismo criterio que el webhook de ClicNet: firma obligatoria en producción.
 */
export async function POST(request: NextRequest) {
  if (!permitir(`webhook-mp:${ipDe(request.headers)}`, 120, 60_000)) {
    return NextResponse.json({ error: "Demasiados pedidos" }, { status: 429 });
  }
  if (!mpConfigurado()) return NextResponse.json({ ok: true, ignorado: "sin credenciales" });

  let body: { type?: string; action?: string; data?: { id?: string | number } } = {};
  try {
    body = await request.json();
  } catch {}
  const q = request.nextUrl.searchParams;
  const tipo = body.type ?? q.get("type") ?? q.get("topic");
  const dataId = String(q.get("data.id") ?? body.data?.id ?? q.get("id") ?? "");
  if (tipo !== "payment" || !/^\d{1,20}$/.test(dataId)) {
    return NextResponse.json({ ok: true, ignorado: tipo ?? "sin tipo" });
  }

  const secreto = process.env.MP_WEBHOOK_SECRET;
  if (secreto) {
    const ok = firmaValida({
      xSignature: request.headers.get("x-signature"),
      xRequestId: request.headers.get("x-request-id"),
      dataId,
      secreto,
    });
    if (!ok) {
      console.warn("[MP webhook] firma inválida", dataId);
      return NextResponse.json({ error: "Firma inválida" }, { status: 401 });
    }
  } else if (process.env.NODE_ENV === "production") {
    console.error("[MP webhook] falta MP_WEBHOOK_SECRET: notificación rechazada");
    return NextResponse.json({ error: "Webhook sin configurar" }, { status: 401 });
  }

  try {
    const r = await procesarPagoMP(dataId);
    console.log("[MP webhook] pago", dataId, r);
  } catch (e) {
    // 500 = MP reintenta más tarde.
    console.error("[MP webhook] error procesando el pago", dataId, e);
    return NextResponse.json({ error: "Error interno" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
