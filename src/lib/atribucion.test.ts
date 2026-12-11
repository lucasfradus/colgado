import { describe, expect, it } from "vitest";
import { detectarToque, leerToque, serializarToque } from "./atribucion";

const AHORA = new Date("2026-12-11T12:00:00Z");
const toque = (url: string, ref: string | null = null) => detectarToque(new URL(url), ref, "colgado.com.ar", AHORA);

describe("detectarToque", () => {
  it("toma los UTM", () => {
    const t = toque("https://colgado.com.ar/cuadros/x?utm_source=Instagram&utm_medium=paid_social&utm_campaign=navidad");
    expect(t).toMatchObject({ fuente: "instagram", medio: "paid_social", campania: "navidad", landing: "/cuadros/x" });
  });
  it("reconoce un click de Google Ads sin UTM", () => {
    expect(toque("https://colgado.com.ar/?gclid=abc")).toMatchObject({ fuente: "google", medio: "cpc", clickId: { tipo: "gclid", valor: "abc" } });
  });
  it("clasifica buscadores, redes y referentes", () => {
    expect(toque("https://colgado.com.ar/", "https://www.google.com.ar/")).toMatchObject({ fuente: "google", medio: "organic" });
    expect(toque("https://colgado.com.ar/", "https://l.instagram.com/?u=x")).toMatchObject({ fuente: "instagram", medio: "social" });
    expect(toque("https://colgado.com.ar/", "https://blog.ejemplo.com/nota")).toMatchObject({ fuente: "blog.ejemplo.com", medio: "referral" });
  });
  it("ignora la navegación interna y las visitas directas", () => {
    expect(toque("https://colgado.com.ar/catalogo", "https://colgado.com.ar/")).toBeNull();
    expect(toque("https://colgado.com.ar/catalogo", "https://www.colgado.com.ar/")).toBeNull();
    expect(toque("https://colgado.com.ar/catalogo")).toBeNull();
  });
});

describe("serializar y leer", () => {
  it("ida y vuelta", () => {
    const t = toque("https://colgado.com.ar/?utm_source=meta&utm_medium=cpc")!;
    expect(leerToque(serializarToque(t))).toEqual(t);
  });
  it("devuelve null con basura", () => {
    expect(leerToque("%%%")).toBeNull();
    expect(leerToque("{}")).toBeNull();
    expect(leerToque(undefined)).toBeNull();
  });
});

describe("referente propio con puerto", () => {
  it("no toma como externo al mismo sitio cuando el host trae puerto", () => {
    expect(detectarToque(new URL("http://localhost:3000/checkout"), "http://localhost:3000/carrito", "localhost:3000")).toBeNull();
  });
});
