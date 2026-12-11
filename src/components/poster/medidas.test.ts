import { describe, expect, it } from "vitest";
import { tamanoTitulo } from "./medidas";

describe("tamanoTitulo", () => {
  it("usa el tamaño base con títulos cortos", () => {
    expect(tamanoTitulo("Alien")).toBe(96);
  });
  it("achica títulos largos sin bajar del mínimo", () => {
    const t = tamanoTitulo("The Good, the Bad and the Ugly");
    expect(t).toBeLessThan(96);
    expect(t).toBeGreaterThanOrEqual(40);
    expect(tamanoTitulo("Supercalifragilisticoespialidoso de verdad")).toBe(40);
  });
});
