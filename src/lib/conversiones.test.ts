import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clientIdDeCookieGa, cuerpoGA4, cuerpoMeta, enviarCompraServidor, eventIdCompra, variantesTelefono, type CompraServidor } from "./conversiones";

const sha = (v: string) => createHash("sha256").update(v).digest("hex");

const compra = (extra: Partial<CompraServidor> = {}): CompraServidor => ({
  numero: 12,
  total: 62300,
  costoEnvio: 7400,
  pagadoEn: new Date(),
  email: " Ana@Mail.com ",
  nombre: "Ana María Pérez",
  telefono: "11 5555-1234",
  clienteId: "cli1",
  items: [{ item_id: "blade-runner", item_name: "Blade Runner", item_brand: "Colgado", item_category: "Películas", item_variant: "30 x 40 cm", price: 54900, quantity: 1 }],
  medicion: { consentimiento: "aceptado", gaClientId: "111.222", fbp: "fb.1.1.1", ip: "1.2.3.4", userAgent: "UA" },
  ...extra,
});

describe("conversiones del servidor", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("lee el client_id de la cookie _ga", () => {
    expect(clientIdDeCookieGa("GA1.1.123456789.1700000000")).toBe("123456789.1700000000");
    expect(clientIdDeCookieGa("basura")).toBeNull();
    expect(clientIdDeCookieGa(undefined)).toBeNull();
  });

  it("normaliza teléfonos argentinos", () => {
    expect(variantesTelefono("11 15 5555-1234")).toEqual(["5491155551234", "541155551234"]);
    expect(variantesTelefono("+54 9 11 5555 1234")).toEqual(["5491155551234", "541155551234"]);
  });

  it("arma el Purchase de Meta con datos hasheados y el mismo event_id del navegador", () => {
    const b = cuerpoMeta(compra());
    const e = b.data[0];
    expect(e.event_id).toBe(eventIdCompra(12));
    expect(e.user_data.em).toEqual([sha("ana@mail.com")]);
    expect(e.user_data.fn).toEqual([sha("ana")]);
    expect(e.user_data.ln).toEqual([sha("maría pérez")]);
    expect(e.user_data.fbp).toBe("fb.1.1.1");
    expect(e.custom_data).toMatchObject({ value: 62300, currency: "ARS", content_ids: ["blade-runner"], num_items: 1 });
  });

  it("arma el purchase de GA4 con el número de pedido como transaction_id", () => {
    const b = cuerpoGA4(compra());
    expect(b.client_id).toBe("111.222");
    expect(b.events[0].params).toMatchObject({ transaction_id: "12", value: 62300, shipping: 7400, currency: "ARS" });
  });

  it("no manda nada sin consentimiento", async () => {
    vi.stubEnv("GA4_MEASUREMENT_ID", "G-X");
    vi.stubEnv("GA4_API_SECRET", "s");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect(await enviarCompraServidor(compra({ medicion: { consentimiento: "rechazado" } }))).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("manda a GA4 y Meta cuando están configurados", async () => {
    vi.stubEnv("GA4_MEASUREMENT_ID", "G-X");
    vi.stubEnv("GA4_API_SECRET", "s");
    vi.stubEnv("META_PIXEL_ID", "123");
    vi.stubEnv("META_CAPI_TOKEN", "t");
    const fetch = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetch);
    expect((await enviarCompraServidor(compra())).sort()).toEqual(["ga4", "meta"]);
    expect(fetch.mock.calls.map((c) => new URL(c[0]).hostname).sort()).toEqual(["graph.facebook.com", "www.google-analytics.com"]);
  });
});
