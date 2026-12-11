import { describe, expect, it } from "vitest";
import { firmaImpresionValida, firmarImpresion } from "./impresion";

const K = "x".repeat(40);

describe("firma de la página de impresión", () => {
  it("vale para el ítem firmado y hasta que vence", () => {
    const ahora = Date.now();
    const { vence, firma } = firmarImpresion("item1", ahora, K);
    expect(firmaImpresionValida("item1", String(vence), firma, ahora, K)).toBe(true);
    expect(firmaImpresionValida("item2", String(vence), firma, ahora, K)).toBe(false);
    expect(firmaImpresionValida("item1", String(vence + 1), firma, ahora, K)).toBe(false);
    expect(firmaImpresionValida("item1", String(vence), firma, (vence + 1) * 1000, K)).toBe(false);
    expect(firmaImpresionValida("item1", undefined, undefined, ahora, K)).toBe(false);
  });
});
