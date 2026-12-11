import zlib from "node:zlib";

/** CRC32 de PNG (polinomio estándar). */
const TABLA = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = TABLA[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const FIRMA = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * Marca la resolución del PNG (chunk pHYs) para que la imprenta lo abra a `dpi`.
 * Chrome no la escribe: sin esto el archivo se abre a 72 DPI (125 x 166 cm).
 * Reemplaza un pHYs existente o lo inserta después de IHDR.
 */
export function conDPI(png, dpi = 300) {
  if (!png.subarray(0, 8).equals(FIRMA)) throw new Error("No es un PNG");
  const porMetro = Math.round(dpi / 0.0254);
  const datos = Buffer.alloc(9);
  datos.writeUInt32BE(porMetro, 0);
  datos.writeUInt32BE(porMetro, 4);
  datos.writeUInt8(1, 8); // unidad: metro
  const tipo = Buffer.from("pHYs");
  const chunk = Buffer.alloc(12 + 9);
  chunk.writeUInt32BE(9, 0);
  tipo.copy(chunk, 4);
  datos.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(Buffer.concat([tipo, datos])), 17);

  const partes = [FIRMA];
  let i = 8;
  let insertado = false;
  while (i < png.length) {
    const largo = png.readUInt32BE(i);
    const t = png.toString("ascii", i + 4, i + 8);
    const fin = i + 12 + largo;
    if (t !== "pHYs") partes.push(png.subarray(i, fin));
    if (t === "IHDR" && !insertado) {
      partes.push(chunk);
      insertado = true;
    }
    i = fin;
  }
  return Buffer.concat(partes);
}

/** Lee ancho, alto y DPI de un PNG (para tests y verificación). */
export function infoPNG(png) {
  const ancho = png.readUInt32BE(16);
  const alto = png.readUInt32BE(20);
  let dpi = null;
  let i = 8;
  while (i < png.length) {
    const largo = png.readUInt32BE(i);
    if (png.toString("ascii", i + 4, i + 8) === "pHYs" && png.readUInt8(i + 16) === 1) {
      dpi = Math.round(png.readUInt32BE(i + 8) * 0.0254);
    }
    i += 12 + largo;
  }
  return { ancho, alto, dpi };
}

/** PNG mínimo de 1x1 para tests. */
export function pngDePrueba() {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(1, 0);
  ihdr.writeUInt32BE(1, 4);
  ihdr.writeUInt8(8, 8);
  ihdr.writeUInt8(0, 9);
  const chunk = (tipo, datos) => {
    const t = Buffer.from(tipo);
    const c = Buffer.alloc(12 + datos.length);
    c.writeUInt32BE(datos.length, 0);
    t.copy(c, 4);
    datos.copy(c, 8);
    c.writeUInt32BE(crc32(Buffer.concat([t, datos])), 8 + datos.length);
    return c;
  };
  return Buffer.concat([FIRMA, chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(Buffer.from([0, 0]))), chunk("IEND", Buffer.alloc(0))]);
}
