import { describe, expect, it } from "vitest";
import { agregarItem, cambiarCantidad, carritoSchema, MAX_CANTIDAD, type ItemCarrito } from "./carrito";

const item = (extra: Partial<ItemCarrito> = {}): ItemCarrito => ({
  slug: "blade-runner",
  varianteId: "v1",
  cantidad: 1,
  campos: { titulo: "Blade Runner" },
  paleta: "original",
  ...extra,
});

describe("carrito", () => {
  it("suma la cantidad si el cuadro y la personalización son iguales", () => {
    const c = agregarItem(agregarItem([], item()), item());
    expect(c).toHaveLength(1);
    expect(c[0].cantidad).toBe(2);
  });

  it("separa en otra línea si cambia la personalización", () => {
    const c = agregarItem(agregarItem([], item()), item({ paleta: "fria" }));
    expect(c).toHaveLength(2);
    expect(agregarItem(c, item({ campos: { titulo: "Otro" } }))).toHaveLength(3);
  });

  it("no pasa del máximo por línea", () => {
    const c = agregarItem([item({ cantidad: MAX_CANTIDAD })], item());
    expect(c[0].cantidad).toBe(MAX_CANTIDAD);
  });

  it("cantidad 0 quita la línea", () => {
    expect(cambiarCantidad([item(), item({ slug: "otro" })], 0, 0)).toEqual([item({ slug: "otro" })]);
  });

  it("el esquema rechaza paletas o cantidades inventadas", () => {
    expect(carritoSchema.safeParse([item({ paleta: "neon" as never })]).success).toBe(false);
    expect(carritoSchema.safeParse([item({ cantidad: 0 })]).success).toBe(false);
  });
});
