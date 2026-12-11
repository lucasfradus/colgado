import { describe, expect, it } from "vitest";
import { aplicarPaleta, vistaPersonalizada } from "./personalizacion";

const PALETA = ["#0d1b2a", "#1b263b", "#e07a5f", "#3d405b", "#f2cc8f", "#ffffff"];

describe("aplicarPaleta", () => {
  it("la original queda igual", () => {
    expect(aplicarPaleta(PALETA, "original")).toEqual(PALETA);
  });

  it("monocromo pasa todo a grises y conserva la luz", () => {
    const mono = aplicarPaleta(PALETA, "monocromo");
    expect(mono).toHaveLength(6);
    for (const c of mono) {
      expect(c).toMatch(/^#([0-9a-f]{2})\1\1$/);
    }
    expect(mono[5]).toBe("#ffffff");
  });

  it("cálida y fría devuelven hex válidos y no tocan blancos", () => {
    for (const nombre of ["calida", "fria"] as const) {
      const p = aplicarPaleta(PALETA, nombre);
      expect(p.every((c) => /^#[0-9a-f]{6}$/.test(c))).toBe(true);
      expect(p[5]).toBe("#ffffff");
      expect(p).not.toEqual(PALETA);
    }
  });
});

describe("vistaPersonalizada", () => {
  it("valida los textos contra la plantilla", () => {
    const d = { plantilla: "PELICULA" as const, paleta: PALETA, imagenUrl: null };
    const v = vistaPersonalizada(d, { campos: { titulo: "Nuestra primera cita" }, paleta: "fria" });
    expect(v.campos).toMatchObject({ titulo: "Nuestra primera cita", elenco: [] });
    expect(() => vistaPersonalizada(d, { campos: { titulo: "" }, paleta: "original" })).toThrow();
    expect(() => vistaPersonalizada(d, { campos: { titulo: "x".repeat(81) }, paleta: "original" })).toThrow();
  });
});
