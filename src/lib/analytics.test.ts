import { describe, expect, it } from "vitest";
import { itemDeDiseno } from "./analytics";

describe("itemDeDiseno", () => {
  it("arma el ítem de GA4 con variante y precio", () => {
    expect(
      itemDeDiseno(
        { slug: "blade-runner", titulo: "Blade Runner", categoria: "PELICULAS" },
        { seleccion: { medida: "M30X40", terminacion: "ENMARCADO", colorMarco: "NEGRO" }, precio: 52000 },
      ),
    ).toEqual({
      item_id: "blade-runner",
      item_name: "Blade Runner",
      item_brand: "Colgado",
      item_category: "Películas",
      item_variant: "30 x 40 cm · Enmarcado · marco negro",
      price: 52000,
    });
  });
});
