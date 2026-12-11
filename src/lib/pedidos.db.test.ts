/**
 * Circuito de compra contra la base (necesita DATABASE_URL con migraciones y seed:
 * `bash scripts/cloud-setup.sh` en local, y CI lo prepara antes de los tests).
 */
import { afterAll, describe, expect, it, vi } from "vitest";
import { prisma } from "./prisma";
import { checkoutSchema, crearPedido, registrarPago, armarLineas } from "./pedidos";

vi.mock("./conversiones", async (original) => ({
  ...(await original<typeof import("./conversiones")>()),
  enviarCompraServidor: vi.fn().mockResolvedValue([]),
}));
const { enviarCompraServidor } = await import("./conversiones");

const hayBase = Boolean(process.env.DATABASE_URL);
const email = `test-${Date.now()}@colgado.test`;

async function datosCheckout() {
  const v = await prisma.variante.findFirstOrThrow({ where: { medida: "M30X40", terminacion: "ENMARCADO", colorMarco: "NEGRO" } });
  return checkoutSchema.parse({
    email,
    nombre: "Ana Prueba",
    telefono: "1155551234",
    documento: "30.123.456",
    condicionIva: "CONSUMIDOR_FINAL",
    direccion: { calle: "Corrientes", numero: "1234", localidad: "CABA", provincia: "Ciudad Autónoma de Buenos Aires", codigoPostal: "1043" },
    envioId: "andreani-domicilio",
    items: [{ slug: "blade-runner", varianteId: v.id, cantidad: 2, campos: { titulo: "Nuestra película" }, paleta: "fria" }],
    consentimiento: "aceptado",
  });
}

describe.skipIf(!hayBase)("compra", () => {
  afterAll(async () => {
    const cliente = await prisma.cliente.findUnique({ where: { email } });
    if (cliente) {
      const pedidos = await prisma.pedido.findMany({ where: { clienteId: cliente.id }, select: { id: true } });
      await prisma.pago.deleteMany({ where: { pedidoId: { in: pedidos.map((p) => p.id) } } });
      await prisma.pedido.deleteMany({ where: { clienteId: cliente.id } });
      await prisma.cliente.delete({ where: { id: cliente.id } });
    }
  });

  it("recalcula precios y personalización en el servidor", async () => {
    const d = await datosCheckout();
    const { lineas, invalidos } = await armarLineas([...d.items, { ...d.items[0], slug: "no-existe" }]);
    expect(invalidos).toEqual([1]);
    expect(lineas[0].opciones.campos.titulo).toBe("Nuestra película");
    expect(lineas[0].opciones.campos.director).toBe("Ridley Scott"); // lo no editado queda del diseño
    expect(lineas[0].opciones.paletaNombre).toBe("fria");
    expect(lineas[0].subtotal).toBe(lineas[0].precioUnitario * 2);
  });

  it("crea el pedido, lo marca pagado una sola vez y mide la compra una vez", async () => {
    const d = await datosCheckout();
    const { pedido } = await crearPedido(d, { atribucion: null, medicion: { consentimiento: "aceptado" } });
    expect(pedido.estado).toBe("PENDIENTE_PAGO");
    expect(pedido.total).toBe(pedido.subtotal + pedido.costoEnvio);
    expect(pedido.costoEnvio).toBeGreaterThan(0);

    const pago = { id: "999000111", status: "approved", external_reference: pedido.id, transaction_amount: pedido.total, payment_method_id: "visa", date_approved: new Date().toISOString() };

    // Un pago aprobado por menos del total no marca el pedido.
    expect(await registrarPago({ ...pago, id: "999000110", transaction_amount: pedido.total - 1 })).toEqual({ pedidoId: pedido.id, pagado: false });

    expect(await registrarPago(pago)).toEqual({ pedidoId: pedido.id, pagado: true });
    // El webhook repetido no vuelve a marcar ni a medir.
    expect(await registrarPago(pago)).toEqual({ pedidoId: pedido.id, pagado: false });

    const final = await prisma.pedido.findUniqueOrThrow({ where: { id: pedido.id }, include: { pagos: true } });
    expect(final.estado).toBe("PAGADO");
    expect(final.conversionEnviadaEn).not.toBeNull();
    expect(final.pagos).toHaveLength(2);
    expect(enviarCompraServidor).toHaveBeenCalledTimes(1);

    // Devolución antes del despacho.
    await registrarPago({ ...pago, status: "refunded" });
    expect((await prisma.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).estado).toBe("DEVUELTO");
  });

  it("rechaza un envío que no corresponde al código postal", async () => {
    const d = await datosCheckout();
    await expect(crearPedido({ ...d, envioId: "inventado" }, { atribucion: null, medicion: { consentimiento: null } })).rejects.toThrow(/envío/);
  });
});
