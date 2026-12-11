import { afterEach, describe, expect, it } from "vitest";
import { cotizarEnvio, normalizarCP, pesoKg, zonaDeCP } from "./envios";

describe("envíos", () => {
  afterEach(() => {
    delete process.env.ENVIO_TARIFAS;
  });

  it("normaliza códigos postales de 4 dígitos y CPA", () => {
    expect(normalizarCP("1414")).toBe("1414");
    expect(normalizarCP(" c1414abc ")).toBe("1414");
    expect(normalizarCP("X5000")).toBe("5000");
    expect(normalizarCP("14")).toBeNull();
    expect(normalizarCP("abcd")).toBeNull();
  });

  it("asigna zonas", () => {
    expect(zonaDeCP("1414")).toBe("AMBA");
    expect(zonaDeCP("1900")).toBe("AMBA");
    expect(zonaDeCP("5000")).toBe("CENTRO");
    expect(zonaDeCP("4000")).toBe("NORTE");
    expect(zonaDeCP("9410")).toBe("PATAGONIA");
  });

  it("redondea el peso para arriba", () => {
    expect(pesoKg([{ pesoGramos: 300, cantidad: 1 }])).toBe(1);
    expect(pesoKg([{ pesoGramos: 1600, cantidad: 2 }])).toBe(4);
  });

  it("cotiza las dos opciones con la tabla por defecto", () => {
    const o = cotizarEnvio("1414", [{ pesoGramos: 1600, cantidad: 1 }]);
    expect(o.map((x) => x.id)).toEqual(["andreani-domicilio", "correo-domicilio"]);
    expect(o[0].precio).toBe(7400); // 6500 + 900 * (2 - 1)
    expect(cotizarEnvio("nada", [{ pesoGramos: 1, cantidad: 1 }])).toEqual([]);
  });

  it("toma las tarifas de ENVIO_TARIFAS", () => {
    const t = { base: 1000, porKg: 0 };
    const zonas = { AMBA: t, CENTRO: t, NORTE: t, PATAGONIA: t };
    process.env.ENVIO_TARIFAS = JSON.stringify({ ANDREANI: zonas, CORREO_ARGENTINO: zonas });
    expect(cotizarEnvio("5000", [{ pesoGramos: 5000, cantidad: 1 }]).map((x) => x.precio)).toEqual([1000, 1000]);
  });
});
