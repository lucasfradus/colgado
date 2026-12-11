import { test } from "node:test";
import assert from "node:assert/strict";
import { conDPI, infoPNG, pngDePrueba } from "./png.js";

test("marca el PNG a 300 DPI", () => {
  const original = pngDePrueba();
  assert.equal(infoPNG(original).dpi, null);
  const marcado = conDPI(original, 300);
  assert.deepEqual(infoPNG(marcado), { ancho: 1, alto: 1, dpi: 300 });
});

test("reemplaza un pHYs existente en vez de duplicarlo", () => {
  const dos = conDPI(conDPI(pngDePrueba(), 72), 300);
  assert.equal(infoPNG(dos).dpi, 300);
  assert.equal(dos.toString("latin1").split("pHYs").length - 1, 1);
});

test("rechaza lo que no es PNG", () => {
  assert.throws(() => conDPI(Buffer.from("hola")));
});
