import { describe, expect, it } from "vitest";
import { buscarVariante, nombreVariante, precioDesde, type VarianteTienda } from "./variantes";

const variantes: VarianteTienda[] = [
  { id: "a", medida: "M30X40", terminacion: "LAMINA", colorMarco: "NINGUNO", precio: 25000 },
  { id: "b", medida: "M30X40", terminacion: "ENMARCADO", colorMarco: "NEGRO", precio: 52000 },
  { id: "c", medida: "M30X40", terminacion: "ENMARCADO", colorMarco: "BLANCO", precio: 52000 },
  { id: "d", medida: "M45X60", terminacion: "LAMINA", colorMarco: "NINGUNO", precio: 38000 },
];

describe("buscarVariante", () => {
  it("ignora el color de marco en una lámina", () => {
    expect(buscarVariante(variantes, { medida: "M30X40", terminacion: "LAMINA", colorMarco: "NEGRO" })?.id).toBe("a");
  });
  it("encuentra el marco pedido", () => {
    expect(buscarVariante(variantes, { medida: "M30X40", terminacion: "ENMARCADO", colorMarco: "BLANCO" })?.id).toBe("c");
  });
  it("cae al primer marco disponible si el color no existe", () => {
    expect(buscarVariante(variantes, { medida: "M30X40", terminacion: "ENMARCADO", colorMarco: "MADERA" })?.id).toBe("b");
  });
  it("devuelve undefined si la medida no tiene esa terminación", () => {
    expect(buscarVariante(variantes, { medida: "M45X60", terminacion: "ENMARCADO", colorMarco: "NEGRO" })).toBeUndefined();
  });
});

describe("nombreVariante y precioDesde", () => {
  it("arma el nombre legible", () => {
    expect(nombreVariante({ medida: "M45X60", terminacion: "ENMARCADO", colorMarco: "MADERA" })).toBe(
      "45 x 60 cm · Enmarcado · marco madera natural",
    );
    expect(nombreVariante({ medida: "M30X40", terminacion: "LAMINA", colorMarco: "NINGUNO" })).toBe("30 x 40 cm · Solo lámina");
  });
  it("toma el precio más bajo", () => {
    expect(precioDesde(variantes)).toBe(25000);
    expect(precioDesde([])).toBeNull();
  });
});
