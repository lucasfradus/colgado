import http from "node:http";
import { chromium } from "playwright";
import { conDPI } from "./png.js";

/**
 * Servicio de render de Colgado.
 *
 * POST /render  { "url": "<página de impresión firmada>" }  (Authorization: Bearer RENDER_TOKEN)
 *   → PNG de 3600x4800 a 300 DPI: el elemento #poster (900x1200) capturado a 4x.
 * GET /health → 200
 *
 * Variables: RENDER_TOKEN (obligatoria), ORIGENES_PERMITIDOS (orígenes separados por coma
 * que se pueden abrir, ej. "https://colgado.com.ar,http://web.railway.internal:8080"), PORT y
 * CHROMIUM_PATH (opcional, para usar un Chromium ya instalado).
 */

const TOKEN = process.env.RENDER_TOKEN;
const ORIGENES = (process.env.ORIGENES_PERMITIDOS ?? "").split(",").map((s) => s.trim().replace(/\/$/, "")).filter(Boolean);
const PORT = Number(process.env.PORT ?? 8080);
const ESCALA = 4;

if (!TOKEN) {
  console.error("Falta RENDER_TOKEN");
  process.exit(1);
}

let navegador;
async function browser() {
  if (!navegador || !navegador.isConnected()) navegador = await chromium.launch({ args: ["--no-sandbox"], executablePath: process.env.CHROMIUM_PATH || undefined });
  return navegador;
}

// De a un render por vez: cada uno usa ~300 MB de memoria a 4x.
let cola = Promise.resolve();
function enCola(tarea) {
  const r = cola.then(tarea, tarea);
  cola = r.catch(() => {});
  return r;
}

async function renderizar(url) {
  const b = await browser();
  const ctx = await b.newContext({ viewport: { width: 900, height: 1200 }, deviceScaleFactor: ESCALA });
  try {
    const page = await ctx.newPage();
    // Si falla un estilo, una fuente o una imagen, el archivo saldría mal: mejor no entregarlo.
    const fallas = [];
    page.on("requestfailed", (r) => fallas.push(`${r.url()} (${r.failure()?.errorText})`));
    page.on("response", (r) => r.status() >= 400 && r.url() !== url && fallas.push(`${r.url()} (${r.status()})`));
    const res = await page.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
    if (!res || !res.ok()) throw new Error(`La página respondió ${res?.status()}`);
    await page.evaluate(() => document.fonts.ready);
    // Las imágenes del póster (si hay) tienen que estar cargadas.
    await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 15_000 });
    if (fallas.length) throw new Error(`No cargaron recursos de la página: ${fallas.slice(0, 3).join(", ")}`);
    const png = await page.locator("#poster").screenshot({ type: "png", animations: "disabled" });
    return conDPI(png, 300);
  } finally {
    await ctx.close();
  }
}

function permitida(url) {
  try {
    const u = new URL(url);
    return ORIGENES.includes(u.origin) && u.pathname.startsWith("/impresion/");
  } catch {
    return false;
  }
}

async function leerJSON(req) {
  let cuerpo = "";
  for await (const parte of req) {
    cuerpo += parte;
    if (cuerpo.length > 10_000) throw new Error("Cuerpo demasiado grande");
  }
  return JSON.parse(cuerpo || "{}");
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") return res.writeHead(200).end("ok");
  if (req.method !== "POST" || req.url !== "/render") return res.writeHead(404).end();
  if (req.headers.authorization !== `Bearer ${TOKEN}`) return res.writeHead(401).end("No autorizado");
  try {
    const { url } = await leerJSON(req);
    if (!permitida(url)) return res.writeHead(400).end("URL no permitida");
    const inicio = Date.now();
    const png = await enCola(() => renderizar(url));
    console.log(`render ok ${png.length} bytes en ${Date.now() - inicio} ms`);
    res.writeHead(200, { "Content-Type": "image/png", "Content-Length": png.length }).end(png);
  } catch (e) {
    console.error("render falló", e);
    res.writeHead(500).end(String(e?.message ?? e).slice(0, 200));
  }
});

server.listen(PORT, () => console.log(`render escuchando en :${PORT}; orígenes: ${ORIGENES.join(", ") || "(ninguno)"}`));
process.on("SIGTERM", async () => {
  server.close();
  await navegador?.close();
  process.exit(0);
});
