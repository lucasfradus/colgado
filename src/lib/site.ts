/** Datos de la marca y del sitio. Lo configurable va por variables de entorno. */
export const SITE = {
  nombre: "Colgado",
  bajada: "Cuadros de cine, música y deporte",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  /** Número en formato internacional sin "+" ni espacios, ej. 5491112345678 */
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP ?? "",
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hola@colgado.com.ar",
  instagram: "https://www.instagram.com/colgado.ar",
};

export function linkWhatsapp(mensaje: string): string | null {
  if (!SITE.whatsapp) return null;
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(mensaje)}`;
}
