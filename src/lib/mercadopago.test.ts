import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { cuerpoPreferencia, firmaValida } from "./mercadopago";

describe("firma de webhooks de MP", () => {
  const secreto = "secreto";
  const firmar = (id: string, requestId: string, ts: string) =>
    crypto.createHmac("sha256", secreto).update(`id:${id};request-id:${requestId};ts:${ts};`).digest("hex");

  it("acepta una firma correcta y rechaza las demás", () => {
    const v1 = firmar("123", "req-1", "1700000000");
    expect(firmaValida({ xSignature: `ts=1700000000,v1=${v1}`, xRequestId: "req-1", dataId: "123", secreto })).toBe(true);
    expect(firmaValida({ xSignature: `ts=1700000000,v1=${v1}`, xRequestId: "req-2", dataId: "123", secreto })).toBe(false);
    expect(firmaValida({ xSignature: `ts=1700000000,v1=${v1}`, xRequestId: "req-1", dataId: "124", secreto })).toBe(false);
    expect(firmaValida({ xSignature: null, xRequestId: "req-1", dataId: "123", secreto })).toBe(false);
    expect(firmaValida({ xSignature: "ts=1", xRequestId: "req-1", dataId: "123", secreto })).toBe(false);
  });
});

describe("preferencia de Checkout Pro", () => {
  const base = {
    pedidoId: "p1",
    acceso: "a-b-c",
    numero: 7,
    items: [{ id: "blade-runner", title: "Cuadro", quantity: 2, unit_price: 54900 }],
    costoEnvio: 7400,
    email: "a@b.com",
    nombre: "Ana",
  };

  it("en https manda webhook y auto_return", () => {
    const b = cuerpoPreferencia({ ...base, sitio: "https://colgado.com.ar" });
    expect(b.external_reference).toBe("p1");
    expect(b.notification_url).toBe("https://colgado.com.ar/api/webhooks/mercadopago?source_news=webhooks");
    expect(b.auto_return).toBe("approved");
    expect(b.back_urls.success).toBe("https://colgado.com.ar/pedido/a-b-c");
    expect(b.shipments).toEqual({ cost: 7400, mode: "not_specified" });
    expect(b.items[0].currency_id).toBe("ARS");
  });

  it("en local (http) no los manda, porque MP los rechaza", () => {
    const b = cuerpoPreferencia({ ...base, sitio: "http://localhost:3000" });
    expect(b).not.toHaveProperty("notification_url");
    expect(b).not.toHaveProperty("auto_return");
  });
});
