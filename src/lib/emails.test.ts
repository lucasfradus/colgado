import { afterEach, describe, expect, it, vi } from "vitest";
import { emailCompra, emailDespacho, enviarEmail } from "./emails";

const datos = {
  numero: 15,
  acceso: "abc",
  nombre: "Ana <b>Pérez</b>",
  email: "ana@mail.com",
  total: 62300,
  costoEnvio: 7400,
  envio: "Andreani a domicilio",
  tracking: "AND123",
  items: [{ titulo: "Blade Runner", variante: "30 x 40 cm · Enmarcado", cantidad: 1, subtotal: 54900 }],
};

describe("emails", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("arma el email de compra con el detalle y escapa el HTML", () => {
    const e = emailCompra(datos);
    expect(e.asunto).toBe("Recibimos tu pago · Pedido #15");
    expect(e.clave).toBe("compra-15");
    expect(e.html).toContain("Blade Runner");
    expect(e.html).toContain("/pedido/abc");
    expect(e.html).toContain("Ana &lt;b&gt;Pérez&lt;/b&gt;".split(" ")[0]);
    expect(e.html).not.toContain("<b>Pérez</b>");
  });

  it("el de despacho lleva el seguimiento", () => {
    const e = emailDespacho(datos);
    expect(e.html).toContain("AND123");
    expect(e.texto).toContain("AND123");
  });

  it("sin clave de Resend no llama a nada", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect(await enviarEmail(emailCompra(datos))).toBe(false);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("con clave manda a Resend con idempotencia", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_x");
    vi.stubEnv("EMAIL_REMITENTE", "Colgado <hola@colgado.com.ar>");
    const fetch = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetch);
    expect(await enviarEmail(emailCompra(datos))).toBe(true);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers["Idempotency-Key"]).toBe("compra-15");
    expect(JSON.parse(init.body).to).toEqual(["ana@mail.com"]);
  });
});
