# Colgado

Tienda online de cuadros minimalistas de películas, bandas y deporte.
Etapa 1 del plan: base del sitio, catálogo, panel de diseños y precios, y medición.
Etapa 2: personalización (textos y paleta), carrito, checkout como invitado, pago con
Mercado Pago, página del pedido, seguimiento, pedidos en el admin y compra medida desde el servidor.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind 4 · Prisma 7 + PostgreSQL · Railway.

## Levantarlo en local

Requisitos: Node 22 y PostgreSQL 16.

```bash
npm install
cp .env.example .env        # completar DATABASE_URL, ADMIN_PASSWORD y ADMIN_SESSION_SECRET
npx prisma migrate dev      # crea las tablas
npm run db:seed             # variantes y 12 diseños de ejemplo
npm run dev                 # http://localhost:3000
```

En Linux/cloud, `bash scripts/cloud-setup.sh` hace todo lo anterior salvo `npm run dev`.

Panel: http://localhost:3000/admin (contraseña de `ADMIN_PASSWORD`).

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run lint` / `npm run typecheck` / `npm test` | Chequeos (los corre CI en cada PR) |
| `npm run build && npm start` | Build y servidor de producción |
| `npm run db:migrate` | Nueva migración tras cambiar `prisma/schema.prisma` |
| `npm run db:seed` | Datos iniciales (idempotente, no pisa precios ni diseños editados) |

## Estructura

```
prisma/              schema, migraciones y seed
src/proxy.ts         guardia del admin + cookies de atribución (UTM)
src/app/(tienda)/    inicio, catálogo, ficha (/cuadros/[slug]), carrito, checkout, pedido, seguimiento e info/legales
src/app/api/webhooks/mercadopago  avisos de pago de Mercado Pago
src/app/admin/       login, pedidos (estado, archivo de impresión), diseños (con preview en vivo) y precios
src/app/feed/google  feed de Merchant Center
src/components/poster/  plantillas de póster (película, banda, deporte) y marco
src/lib/             catálogo, variantes y precios, plantillas, personalización, carrito, pedidos,
                     envíos (tarifa provisoria), Mercado Pago, conversiones, analytics, atribución, sesión admin
docs/medicion.md     eventos y configuración de GTM / GA4 / Meta
```

Los pósters se diseñan sobre 900x1200 (igual que el generador original) y se dibujan con
unidades `cqw`, así escalan a cualquier tamaño con las mismas proporciones. El archivo de
impresión de 3600x4800 a 300 DPI lo genera el servicio de render de la etapa 2.

## Compra y pagos

- El carrito vive en el navegador (localStorage). El servidor recalcula precios, envío y
  personalización en cada paso: nunca usa los montos que manda el navegador.
- El pedido se crea en `PENDIENTE_PAGO` y pasa a `PAGADO` cuando Mercado Pago confirma el pago,
  por el webhook (`/api/webhooks/mercadopago`) o cuando el cliente vuelve a `/pedido/[acceso]`.
- Sin `MP_ACCESS_TOKEN`, con `MP_SIMULADO=si` el checkout lleva a un **pago simulado** para probar
  todo el circuito. Sin token y sin simulado, el checkout avisa que el pago online no está habilitado.
- Para probar con Mercado Pago de verdad: credenciales de prueba (`TEST-...`) y una tarjeta de prueba.
  En producción, configurar el webhook en *Tus integraciones → Webhooks* con la URL
  `https://<dominio>/api/webhooks/mercadopago`, evento *Pagos*, y cargar `MP_WEBHOOK_SECRET`.
- El envío se cotiza con una tabla provisoria por zona y peso (`src/lib/envios.ts`) hasta la etapa 3.
- **Archivo de impresión**: en el detalle del pedido, *Descargar PNG 300 DPI* pide al servicio de
  render (`render/`, servicio aparte en Railway) que capture `/impresion/[itemId]` a 4x: PNG de
  3600x4800 marcado a 300 DPI. Se genera a pedido desde las opciones guardadas, no hace falta guardarlo.
  Configuración en `render/README.md`.
- **Emails** por Resend (`RESEND_API_KEY`, `EMAIL_REMITENTE`): confirmación al aprobarse el pago y
  aviso con el seguimiento la primera vez que el pedido pasa a *Despachado*. Sin clave, se loguean.

## Deploy en Railway

1. Nuevo proyecto en Railway → *Deploy from GitHub repo* → `colgado`. Sumar una base **PostgreSQL**.
2. Variables del servicio: `DATABASE_URL=${{Postgres.DATABASE_URL}}`, `NEXT_PUBLIC_SITE_URL`,
   `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `NEXT_PUBLIC_WHATSAPP`, `NEXT_PUBLIC_GTM_ID`, y para cobrar
   `MP_ACCESS_TOKEN` + `MP_WEBHOOK_SECRET` (ver `.env.example`).
   Las `NEXT_PUBLIC_*` se incrustan en el build: si cambian, hay que redeployar.
3. Build con el Dockerfile, `prisma migrate deploy` antes de cada deploy y healthcheck en `/api/health`.
   Railway no lee `railway.json` en proyectos nuevos: esa configuración está cargada a mano en el servicio.
4. Primera vez: cargar los datos iniciales con `railway run npm run db:seed`.
5. Con el dominio final: `INDEXAR=si`, Search Console y Merchant Center (ver `docs/medicion.md`).
