# Colgado

Tienda online de cuadros minimalistas de películas, bandas y deporte.
Etapa 1 del plan: base del sitio, catálogo, panel de diseños y precios, y medición.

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
src/app/(tienda)/    inicio, catálogo, ficha (/cuadros/[slug]) y páginas info/legales
src/app/admin/       login, diseños (con preview en vivo) y precios
src/app/feed/google  feed de Merchant Center
src/components/poster/  plantillas de póster (película, banda, deporte) y marco
src/lib/             catálogo, variantes y precios, plantillas, analytics, atribución, sesión admin
docs/medicion.md     eventos y configuración de GTM / GA4 / Meta
```

Los pósters se diseñan sobre 900x1200 (igual que el generador original) y se dibujan con
unidades `cqw`, así escalan a cualquier tamaño con las mismas proporciones. El archivo de
impresión de 3600x4800 a 300 DPI lo genera el servicio de render de la etapa 2.

## Deploy en Railway

1. Nuevo proyecto en Railway → *Deploy from GitHub repo* → `colgado`. Sumar una base **PostgreSQL**.
2. Variables del servicio: `DATABASE_URL=${{Postgres.DATABASE_URL}}`, `NEXT_PUBLIC_SITE_URL`,
   `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `NEXT_PUBLIC_WHATSAPP`, `NEXT_PUBLIC_GTM_ID` (ver `.env.example`).
   Las `NEXT_PUBLIC_*` se incrustan en el build: si cambian, hay que redeployar.
3. `railway.json` usa el Dockerfile, corre `prisma migrate deploy` antes de cada deploy y chequea `/api/health`.
4. Primera vez: cargar los datos iniciales con `railway run npm run db:seed`.
5. Con el dominio final: `INDEXAR=si`, Search Console y Merchant Center (ver `docs/medicion.md`).
