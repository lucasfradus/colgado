# Servicio de render

Genera el archivo de impresión de cada cuadro: abre la página `/impresion/[itemId]` de la
tienda (con una firma que vence a los 5 minutos), captura el póster de 900x1200 a 4x y
devuelve un PNG de **3600x4800 a 300 DPI** (30x40 o 45x60 cm según cómo se imprima).

La tienda lo usa desde el admin: *Pedidos → pedido → Descargar PNG 300 DPI*.

## En Railway

1. En el proyecto `colgado`: *New → GitHub repo → colgado*, y en el servicio nuevo
   *Settings → Root directory* = `render` (usa este Dockerfile).
2. Variables del servicio de render:
   - `RENDER_TOKEN`: una clave al azar (`openssl rand -base64 32`).
   - `ORIGENES_PERMITIDOS`: `http://web.railway.internal:8080` (y el dominio público si se usa).
   - Sin dominio público: la tienda le habla por la red privada.
3. Variables del servicio web (la tienda):
   - `RENDER_URL=http://render.railway.internal:8080` (el nombre interno del servicio).
   - `RENDER_TOKEN`: la misma clave.
   - `RENDER_ORIGEN=http://web.railway.internal:8080`: así el render abre la tienda por la red privada.
4. Memoria: alcanza con 1 GB (hace un render por vez).

## En local

```bash
cd render
npm install
npx playwright install chromium
RENDER_TOKEN=local ORIGENES_PERMITIDOS=http://localhost:3000 PORT=4000 npm start
```

Y en el `.env` de la tienda: `RENDER_URL=http://localhost:4000` y `RENDER_TOKEN=local`.
