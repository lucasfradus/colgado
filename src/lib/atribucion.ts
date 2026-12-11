/**
 * Atribución de primer y último toque, guardada en cookies propias desde el proxy.
 * Al crear un pedido (etapa 2) se copia a Pedido.atribucion, para ver ventas por
 * campaña sin depender solo de GA4.
 *
 * Solo se registra un toque cuando la visita trae información de canal: parámetros
 * UTM, un click id de anuncios o un referente externo. La navegación interna no pisa nada.
 */

export const COOKIE_PRIMER_TOQUE = "colgado_pt";
export const COOKIE_ULTIMO_TOQUE = "colgado_ut";
export const DURACION_COOKIE_SEG = 60 * 60 * 24 * 90; // 90 días

const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;
const CLICK_IDS = ["gclid", "gbraid", "wbraid", "fbclid", "ttclid", "msclkid"] as const;

export type Toque = {
  /** Origen normalizado: utm_source, o el dominio del referente, o la red del click id. */
  fuente: string;
  /** cpc, organic, referral, social, email... */
  medio: string;
  campania?: string;
  termino?: string;
  contenido?: string;
  clickId?: { tipo: (typeof CLICK_IDS)[number]; valor: string };
  referente?: string;
  landing: string;
  fecha: string;
};

const BUSCADORES = ["google.", "bing.", "duckduckgo.", "yahoo.", "ecosia.", "search.brave."];
const REDES: Record<string, string> = {
  "facebook.com": "facebook",
  "fb.com": "facebook",
  "instagram.com": "instagram",
  "l.instagram.com": "instagram",
  "t.co": "twitter",
  "x.com": "twitter",
  "tiktok.com": "tiktok",
  "pinterest.com": "pinterest",
  "youtube.com": "youtube",
  "wa.me": "whatsapp",
  "web.whatsapp.com": "whatsapp",
};
const RED_DE_CLICK: Record<string, string> = {
  gclid: "google",
  gbraid: "google",
  wbraid: "google",
  fbclid: "facebook",
  ttclid: "tiktok",
  msclkid: "bing",
};

function host(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

function recortar(v: string | null, max = 150): string | undefined {
  const s = v?.trim();
  return s ? s.slice(0, max) : undefined;
}

/**
 * Devuelve el toque de esta visita, o null si no trae datos de canal.
 * @param url URL completa de la página pedida
 * @param referente header Referer (puede venir vacío)
 * @param hostPropio dominio del sitio, para ignorar referentes internos
 */
export function detectarToque(url: URL, referente: string | null, hostPropio: string, ahora = new Date()): Toque | null {
  const p = url.searchParams;
  const landing = url.pathname.slice(0, 200);
  const fecha = ahora.toISOString();
  const tipoClick = CLICK_IDS.find((k) => p.get(k));
  const clickId = tipoClick ? { tipo: tipoClick, valor: p.get(tipoClick)!.slice(0, 200) } : undefined;
  const refHost = referente ? host(referente) : null;
  // x-forwarded-host puede traer el puerto (localhost:3000); el referente se compara sin él.
  const propio = hostPropio.replace(/:\d+$/, "").replace(/^www\./, "").toLowerCase();
  const refExterno = refHost && refHost !== propio && !refHost.endsWith(`.${propio}`) ? refHost : null;

  if (UTM.some((k) => p.get(k))) {
    return {
      fuente: recortar(p.get("utm_source"))?.toLowerCase() ?? (tipoClick ? RED_DE_CLICK[tipoClick] : refExterno) ?? "(no definido)",
      medio: recortar(p.get("utm_medium"))?.toLowerCase() ?? "(no definido)",
      campania: recortar(p.get("utm_campaign")),
      termino: recortar(p.get("utm_term")),
      contenido: recortar(p.get("utm_content")),
      clickId,
      referente: refExterno ?? undefined,
      landing,
      fecha,
    };
  }
  if (clickId) {
    return { fuente: RED_DE_CLICK[clickId.tipo], medio: "cpc", clickId, referente: refExterno ?? undefined, landing, fecha };
  }
  if (refExterno) {
    const red = Object.entries(REDES).find(([dominio]) => refExterno === dominio || refExterno.endsWith(`.${dominio}`));
    if (red) return { fuente: red[1], medio: "social", referente: refExterno, landing, fecha };
    if (BUSCADORES.some((b) => refExterno.includes(b))) {
      return { fuente: refExterno.split(".").find((s) => s !== "m" && s !== "l") ?? refExterno, medio: "organic", referente: refExterno, landing, fecha };
    }
    return { fuente: refExterno, medio: "referral", referente: refExterno, landing, fecha };
  }
  return null;
}

/** JSON plano: Next codifica y decodifica el valor de la cookie solo. */
export function serializarToque(t: Toque): string {
  return JSON.stringify(t);
}

export function leerToque(valor: string | undefined): Toque | null {
  if (!valor) return null;
  try {
    const t = JSON.parse(valor);
    return t && typeof t.fuente === "string" && typeof t.medio === "string" ? (t as Toque) : null;
  } catch {
    return null;
  }
}
