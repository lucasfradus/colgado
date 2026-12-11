/**
 * Datos iniciales: variantes (medidas, terminaciones y marcos) y diseños de ejemplo.
 * Idempotente (upsert por clave única): se puede correr las veces que haga falta.
 *
 * Los PRECIOS y PESOS son provisorios: Lucas los ajusta desde /admin/precios cuando
 * tenga cotizados marco, impresión y embalaje. Los diseños son tipográficos (sin fotos
 * con licencia) para poder arrancar mientras se resuelven las licencias de imágenes.
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import type { Categoria, ColorMarco, Medida, Plantilla, Terminacion } from "../src/generated/prisma/enums";
import { parsearCampos } from "../src/lib/plantillas";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

type V = { medida: Medida; terminacion: Terminacion; colorMarco: ColorMarco; precio: number; pesoGramos: number; largoCm: number; anchoCm: number; altoCm: number };

const VARIANTES: V[] = [
  { medida: "M30X40", terminacion: "LAMINA", colorMarco: "NINGUNO", precio: 24900, pesoGramos: 300, largoCm: 45, anchoCm: 8, altoCm: 8 },
  ...(["NEGRO", "BLANCO", "MADERA"] as const).map((c) => ({
    medida: "M30X40" as const, terminacion: "ENMARCADO" as const, colorMarco: c, precio: 54900, pesoGramos: 1600, largoCm: 40, anchoCm: 50, altoCm: 6,
  })),
  { medida: "M45X60", terminacion: "LAMINA", colorMarco: "NINGUNO", precio: 34900, pesoGramos: 400, largoCm: 50, anchoCm: 10, altoCm: 10 },
  ...(["NEGRO", "BLANCO", "MADERA"] as const).map((c) => ({
    medida: "M45X60" as const, terminacion: "ENMARCADO" as const, colorMarco: c, precio: 79900, pesoGramos: 3200, largoCm: 56, anchoCm: 71, altoCm: 7,
  })),
];

type D = { slug: string; categoria: Categoria; plantilla: Plantilla; titulo: string; anio?: number; descripcion?: string; paleta: string[]; campos: object; destacado?: boolean };

const DISENOS: D[] = [
  {
    slug: "blade-runner", categoria: "PELICULAS", plantilla: "PELICULA", titulo: "Blade Runner", anio: 1982, destacado: true,
    descripcion: "Los Ángeles, 2019. El clásico de ciencia ficción de Ridley Scott en un cuadro minimalista.",
    paleta: ["#0d1b2a", "#1b263b", "#e07a5f", "#3d405b", "#f2cc8f", "#81b29a"],
    campos: { titulo: "Blade Runner", sinopsis: "En un Los Ángeles lluvioso y superpoblado, un ex policía recibe una última misión: encontrar a cuatro replicantes que escaparon de las colonias.", director: "Ridley Scott", elenco: ["Harrison Ford", "Rutger Hauer", "Sean Young", "Daryl Hannah"] },
  },
  {
    slug: "paris-texas", categoria: "PELICULAS", plantilla: "PELICULA", titulo: "Paris, Texas", anio: 1984, destacado: true,
    paleta: ["#2a9d8f", "#e9c46a", "#e76f51", "#c1440e", "#264653", "#f4a261"],
    campos: { titulo: "Paris, Texas", sinopsis: "Un hombre aparece caminando en el desierto después de cuatro años de ausencia e intenta reconstruir los lazos con su hijo.", director: "Wim Wenders", elenco: ["Harry Dean Stanton", "Nastassja Kinski", "Dean Stockwell"] },
  },
  {
    slug: "in-the-mood-for-love", categoria: "PELICULAS", plantilla: "PELICULA", titulo: "In the Mood for Love", anio: 2000,
    paleta: ["#5c0f14", "#9b1d20", "#d4a373", "#3a0c0f", "#1f1f1f", "#e9d8a6"],
    campos: { titulo: "In the Mood for Love", sinopsis: "Hong Kong, 1962. Dos vecinos descubren que sus parejas los engañan y empiezan una amistad que los desborda.", director: "Wong Kar-wai", elenco: ["Tony Leung", "Maggie Cheung"] },
  },
  {
    slug: "nueve-reinas", categoria: "PELICULAS", plantilla: "PELICULA", titulo: "Nueve Reinas", anio: 2000, destacado: true,
    paleta: ["#283618", "#606c38", "#dda15e", "#bc6c25", "#fefae0", "#99582a"],
    campos: { titulo: "Nueve Reinas", sinopsis: "Dos estafadores se cruzan en una estación de servicio y en un solo día arman el golpe de sus vidas: unas estampillas falsas.", director: "Fabián Bielinsky", elenco: ["Ricardo Darín", "Gastón Pauls", "Leticia Brédice"] },
  },
  {
    slug: "soda-stereo-river-1997", categoria: "BANDAS", plantilla: "BANDA", titulo: "Soda Stereo · El último concierto", anio: 1997, destacado: true,
    paleta: ["#111111", "#2b2b2b", "#e63946", "#f1faee", "#a8dadc", "#457b9d"],
    campos: { nombre: "Soda Stereo", titulo: "El último concierto", lugar: "Estadio River Plate, Buenos Aires", fecha: "20.09.1997", detalle: ["En la ciudad de la furia", "Sobredosis de TV", "Nada personal", "Persiana americana", "Té para tres", "De música ligera"] },
  },
  {
    slug: "los-redondos-chateau-2001", categoria: "BANDAS", plantilla: "BANDA", titulo: "Los Redondos · Chateau 2001", anio: 2001,
    paleta: ["#1d3557", "#14213d", "#fca311", "#e5e5e5", "#000000", "#ffb703"],
    campos: { nombre: "Los Redondos", titulo: "El último show", lugar: "Estadio Chateau Carreras, Córdoba", fecha: "04.08.2001", detalle: ["Indio Solari", "Skay Beilinson", "Semilla Bucciarelli", "Walter Sidotti", "Sergio Dawi"] },
  },
  {
    slug: "queen-wembley-1986", categoria: "BANDAS", plantilla: "BANDA", titulo: "Queen · Live at Wembley", anio: 1986,
    paleta: ["#3c096c", "#240046", "#ff9e00", "#ffd60a", "#10002b", "#e0aaff"],
    campos: { nombre: "Queen", titulo: "Live at Wembley", lugar: "Wembley Stadium, Londres", fecha: "12.07.1986", detalle: ["One Vision", "Under Pressure", "Bohemian Rhapsody", "Radio Ga Ga", "We Will Rock You", "We Are the Champions"] },
  },
  {
    slug: "the-beatles-abbey-road", categoria: "BANDAS", plantilla: "BANDA", titulo: "The Beatles · Abbey Road", anio: 1969,
    paleta: ["#023047", "#219ebc", "#8ecae6", "#ffb703", "#fb8500", "#f1faee"],
    campos: { nombre: "The Beatles", titulo: "Abbey Road", lugar: "EMI Studios, Londres", fecha: "26.09.1969", detalle: ["Come Together", "Something", "Maxwell's Silver Hammer", "Oh! Darling", "Octopus's Garden", "I Want You", "Here Comes the Sun", "Because"] },
  },
  {
    slug: "argentina-francia-2022", categoria: "DEPORTE", plantilla: "DEPORTE", titulo: "Argentina vs Francia · Final 2022", anio: 2022, destacado: true,
    descripcion: "La final del Mundial de Qatar 2022 en Lusail: el partido que ganamos por penales.",
    paleta: ["#3e7c3b", "#356b32", "#75aadb", "#ffffff", "#f6b40e", "#0a2a5e"],
    campos: { local: "Argentina", visitante: "Francia", resultado: "3 - 3  (4-2 pen.)", competencia: "Final · Copa del Mundo 2022", estadio: "Estadio Lusail", fecha: "18.12.2022", formacion: ["E. Martínez", "Molina", "Romero", "Otamendi", "Tagliafico", "De Paul", "Fernández", "Mac Allister", "Di María", "Messi", "Álvarez"] },
  },
  {
    slug: "argentina-inglaterra-1986", categoria: "DEPORTE", plantilla: "DEPORTE", titulo: "Argentina vs Inglaterra · 1986", anio: 1986,
    paleta: ["#2d6a4f", "#40916c", "#75aadb", "#ffffff", "#d00000", "#081c15"],
    campos: { local: "Argentina", visitante: "Inglaterra", resultado: "2 - 1", competencia: "Cuartos de final · México 1986", estadio: "Estadio Azteca", fecha: "22.06.1986", formacion: ["Pumpido", "Cuciuffo", "Brown", "Ruggeri", "Olarticoechea", "Giusti", "Batista", "Enrique", "Burruchaga", "Maradona", "Valdano"] },
  },
  {
    slug: "boca-real-madrid-2000", categoria: "DEPORTE", plantilla: "DEPORTE", titulo: "Boca vs Real Madrid · Tokio 2000", anio: 2000,
    paleta: ["#1b4332", "#2d6a4f", "#003f88", "#fdc500", "#ffffff", "#00296b"],
    campos: { local: "Boca", visitante: "Real Madrid", resultado: "2 - 1", competencia: "Copa Intercontinental 2000", estadio: "Estadio Nacional de Tokio", fecha: "28.11.2000", formacion: ["Córdoba", "Ibarra", "Bermúdez", "Traverso", "Matellán", "Battaglia", "Serna", "Basualdo", "Riquelme", "Delgado", "Palermo"] },
  },
  {
    slug: "river-boca-madrid-2018", categoria: "DEPORTE", plantilla: "DEPORTE", titulo: "River vs Boca · Madrid 2018", anio: 2018,
    paleta: ["#2b9348", "#55a630", "#e63946", "#ffffff", "#1d3557", "#f1faee"],
    campos: { local: "River", visitante: "Boca", resultado: "3 - 1", competencia: "Final · Copa Libertadores 2018", estadio: "Santiago Bernabéu", fecha: "09.12.2018", formacion: ["Armani", "Montiel", "Maidana", "Pinola", "Casco", "Ponzio", "Palacios", "Pity Martínez", "Fernández", "E. Pérez", "Pratto"] },
  },
];

async function main() {
  for (const v of VARIANTES) {
    await prisma.variante.upsert({
      where: { medida_terminacion_colorMarco: { medida: v.medida, terminacion: v.terminacion, colorMarco: v.colorMarco } },
      // No pisa precios ya ajustados desde el admin.
      update: {},
      create: v,
    });
  }
  for (const [i, d] of DISENOS.entries()) {
    const campos = parsearCampos(d.plantilla, d.campos); // valida contra la plantilla
    const datos = { ...d, campos, orden: i, destacado: d.destacado ?? false };
    await prisma.diseno.upsert({ where: { slug: d.slug }, update: {}, create: datos });
  }
  console.log(`Seed listo: ${VARIANTES.length} variantes, ${DISENOS.length} diseños.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
