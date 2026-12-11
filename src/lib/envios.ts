import { z } from "zod";

/**
 * Cotizador de envíos.
 *
 * PROVISORIO hasta la etapa 3: mientras no haya cuentas de Andreani y MiCorreo, el
 * precio sale de una tabla por zona y peso. La etapa 3 reemplaza `cotizarEnvio` por las
 * APIs reales; el checkout y el pedido no cambian (guardan la opción elegida tal cual).
 *
 * Los precios se pueden ajustar sin deploy con la variable ENVIO_TARIFAS (JSON con la
 * misma forma que TARIFAS_POR_DEFECTO).
 */

export type Zona = "AMBA" | "CENTRO" | "NORTE" | "PATAGONIA";

export type OpcionEnvio = {
  id: string;
  transportista: "ANDREANI" | "CORREO_ARGENTINO";
  nombre: string;
  /** Plazo estimado en días hábiles después del despacho. */
  plazo: string;
  precio: number;
};

type Tarifa = { base: number; porKg: number };
type TablaTarifas = Record<"ANDREANI" | "CORREO_ARGENTINO", Record<Zona, Tarifa>>;

const TARIFAS_POR_DEFECTO: TablaTarifas = {
  ANDREANI: {
    AMBA: { base: 6500, porKg: 900 },
    CENTRO: { base: 9500, porKg: 1300 },
    NORTE: { base: 11500, porKg: 1600 },
    PATAGONIA: { base: 13500, porKg: 1900 },
  },
  CORREO_ARGENTINO: {
    AMBA: { base: 5900, porKg: 800 },
    CENTRO: { base: 8500, porKg: 1100 },
    NORTE: { base: 10000, porKg: 1400 },
    PATAGONIA: { base: 12000, porKg: 1700 },
  },
};

const PLAZOS: Record<"ANDREANI" | "CORREO_ARGENTINO", Record<Zona, string>> = {
  ANDREANI: { AMBA: "1 a 3 días hábiles", CENTRO: "3 a 5 días hábiles", NORTE: "4 a 7 días hábiles", PATAGONIA: "5 a 8 días hábiles" },
  CORREO_ARGENTINO: { AMBA: "2 a 4 días hábiles", CENTRO: "4 a 7 días hábiles", NORTE: "5 a 9 días hábiles", PATAGONIA: "6 a 10 días hábiles" },
};

const tarifaSchema = z.object({ base: z.number().int().min(0), porKg: z.number().int().min(0) });
const zonasSchema = z.object({ AMBA: tarifaSchema, CENTRO: tarifaSchema, NORTE: tarifaSchema, PATAGONIA: tarifaSchema });
const tablaSchema = z.object({ ANDREANI: zonasSchema, CORREO_ARGENTINO: zonasSchema });

function tarifas(): TablaTarifas {
  const raw = process.env.ENVIO_TARIFAS;
  if (!raw) return TARIFAS_POR_DEFECTO;
  try {
    return tablaSchema.parse(JSON.parse(raw));
  } catch {
    console.error("[envios] ENVIO_TARIFAS inválido, uso la tabla por defecto");
    return TARIFAS_POR_DEFECTO;
  }
}

/** Código postal argentino: 4 dígitos o CPA (A1234ABC). Devuelve los 4 dígitos o null. */
export function normalizarCP(cp: string): string | null {
  const limpio = cp.trim().toUpperCase().replace(/\s+/g, "");
  const m = /^[A-Z]?(\d{4})([A-Z]{3})?$/.exec(limpio);
  return m ? m[1] : null;
}

/** Zona aproximada por el código postal de 4 dígitos. */
export function zonaDeCP(cp4: string): Zona {
  const n = Number(cp4);
  if (n >= 1000 && n <= 1999) return "AMBA"; // CABA y conurbano (1900 La Plata incluido)
  if (n >= 8300) return "PATAGONIA"; // Neuquén, Río Negro, Chubut, Santa Cruz, Tierra del Fuego
  if ((n >= 3000 && n <= 3699) || (n >= 4000 && n <= 4799)) return "NORTE"; // NEA y NOA
  return "CENTRO";
}

export type Paquete = { pesoGramos: number; cantidad: number };

/** Peso total en kg, redondeado para arriba. */
export function pesoKg(paquetes: Paquete[]): number {
  const gramos = paquetes.reduce((t, p) => t + p.pesoGramos * p.cantidad, 0);
  return Math.max(1, Math.ceil(gramos / 1000));
}

export function cotizarEnvio(cp: string, paquetes: Paquete[]): OpcionEnvio[] {
  const cp4 = normalizarCP(cp);
  if (!cp4 || !paquetes.length) return [];
  const zona = zonaDeCP(cp4);
  const kg = pesoKg(paquetes);
  const t = tarifas();
  // Redondeo a $100 para que el precio se lea limpio.
  const precio = (x: Tarifa) => Math.round((x.base + x.porKg * (kg - 1)) / 100) * 100;
  return [
    {
      id: "andreani-domicilio",
      transportista: "ANDREANI",
      nombre: "Andreani a domicilio",
      plazo: PLAZOS.ANDREANI[zona],
      precio: precio(t.ANDREANI[zona]),
    },
    {
      id: "correo-domicilio",
      transportista: "CORREO_ARGENTINO",
      nombre: "Correo Argentino a domicilio",
      plazo: PLAZOS.CORREO_ARGENTINO[zona],
      precio: precio(t.CORREO_ARGENTINO[zona]),
    },
  ];
}

export const PROVINCIAS = [
  "Ciudad Autónoma de Buenos Aires",
  "Buenos Aires",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
] as const;
