/**
 * Sesión del panel admin: una cookie firmada con HMAC-SHA256.
 * Usa Web Crypto para funcionar igual en el proxy y en el servidor.
 *
 * v1 tiene un solo usuario (Lucas) con ADMIN_PASSWORD. Si mañana hay más gente
 * en el panel, se reemplaza por usuarios en la base.
 */
export const COOKIE_ADMIN = "colgado_admin";
export const DURACION_SESION_SEG = 60 * 60 * 24 * 14; // 14 días

const enc = new TextEncoder();

function secreto(): string {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("Falta ADMIN_SESSION_SECRET (mínimo 32 caracteres)");
  return s;
}

async function hmac(datos: string, clave: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(clave), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const firma = await crypto.subtle.sign("HMAC", key, enc.encode(datos));
  return Buffer.from(firma).toString("base64url");
}

function igualesEnTiempoConstante(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function crearToken(ahoraMs = Date.now(), clave = secreto()): Promise<string> {
  const vence = Math.floor(ahoraMs / 1000) + DURACION_SESION_SEG;
  const datos = `admin.${vence}`;
  return `${datos}.${await hmac(datos, clave)}`;
}

export async function tokenValido(token: string | undefined, ahoraMs = Date.now(), clave?: string): Promise<boolean> {
  if (!token) return false;
  const partes = token.split(".");
  if (partes.length !== 3 || partes[0] !== "admin") return false;
  const vence = Number(partes[1]);
  if (!Number.isFinite(vence) || vence * 1000 < ahoraMs) return false;
  let k: string;
  try {
    k = clave ?? secreto();
  } catch {
    return false;
  }
  return igualesEnTiempoConstante(partes[2], await hmac(`admin.${partes[1]}`, k));
}

/** Compara la contraseña ingresada con ADMIN_PASSWORD sin filtrar el largo por tiempos. */
export async function passwordCorrecta(ingresada: string): Promise<boolean> {
  const real = process.env.ADMIN_PASSWORD;
  if (!real) return false;
  const k = secreto();
  return igualesEnTiempoConstante(await hmac(ingresada, k), await hmac(real, k));
}
