/**
 * Límite de pedidos por ventana en memoria (una instancia en Railway alcanza para la v1).
 * Frena abusos simples del checkout; no es una defensa distribuida.
 */
const ventanas = new Map<string, { desde: number; cuenta: number }>();

export function permitir(clave: string, limite: number, ventanaMs: number, ahora = Date.now()): boolean {
  const v = ventanas.get(clave);
  if (!v || ahora - v.desde > ventanaMs) {
    ventanas.set(clave, { desde: ahora, cuenta: 1 });
    if (ventanas.size > 5000) {
      for (const [k, x] of ventanas) if (ahora - x.desde > ventanaMs) ventanas.delete(k);
    }
    return true;
  }
  v.cuenta++;
  return v.cuenta <= limite;
}

export function ipDe(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "desconocida";
}
