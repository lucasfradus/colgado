import { describe, expect, it } from "vitest";
import { crearToken, tokenValido } from "./admin-sesion";

const CLAVE = "x".repeat(40);

describe("sesión admin", () => {
  it("acepta un token recién creado", async () => {
    const t = await crearToken(Date.now(), CLAVE);
    expect(await tokenValido(t, Date.now(), CLAVE)).toBe(true);
  });
  it("rechaza un token vencido", async () => {
    const t = await crearToken(Date.now() - 30 * 86400_000, CLAVE);
    expect(await tokenValido(t, Date.now(), CLAVE)).toBe(false);
  });
  it("rechaza un token adulterado o con otra clave", async () => {
    const t = await crearToken(Date.now(), CLAVE);
    const [, vence, firma] = t.split(".");
    expect(await tokenValido(`admin.${Number(vence) + 999}.${firma}`, Date.now(), CLAVE)).toBe(false);
    expect(await tokenValido(t, Date.now(), "y".repeat(40))).toBe(false);
    expect(await tokenValido(undefined, Date.now(), CLAVE)).toBe(false);
  });
});
