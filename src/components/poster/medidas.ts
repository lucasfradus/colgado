/**
 * El póster se diseña sobre 900x1200 px, igual que el generador (que renderiza a 4x =
 * 3600x4800 para imprimir). En la web se dibuja con unidades cqw: 1 px de diseño = 1/9 cqw,
 * así escala a cualquier ancho manteniendo exactamente las proporciones.
 */
export const ANCHO_DISENO = 900;
export const ALTO_DISENO = 1200;

export const px = (n: number) => `${+(n / 9).toFixed(4)}cqw`;

/**
 * Tamaño del título para que entre en 2 líneas y ninguna palabra desborde.
 * Aproximación por ancho medio de glifo (Inter Black en mayúsculas ≈ 0.68 em),
 * así se resuelve en el servidor sin medir el DOM.
 */
export function tamanoTitulo(texto: string, base = 96, ancho = 780, min = 40, lineas = 2): number {
  const palabras = texto.trim().split(/\s+/);
  const larga = Math.max(...palabras.map((p) => p.length), 1);
  const total = texto.trim().length || 1;
  const porPalabra = ancho / (larga * 0.68);
  const porLineas = (ancho * lineas) / (total * 0.68 * 1.08);
  return Math.max(min, Math.min(base, Math.floor(porPalabra), Math.floor(porLineas)));
}
