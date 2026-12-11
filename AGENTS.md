# Colgado — notas para agentes

- Next.js 16: hay cambios grandes respecto de versiones anteriores (`proxy.ts` en lugar de
  middleware, `params`/`searchParams` son Promises, `PageProps<"/ruta">` global). Antes de
  escribir código, leer la guía que corresponda en `node_modules/next/dist/docs/`.
- Idioma del código, la UI y los commits: español rioplatense.
- Chequeos antes de un PR: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- Sesión cloud: `bash scripts/cloud-setup.sh` deja Postgres local, migraciones y seed listos.
- Montos en pesos enteros (Int). Las opciones de personalización del pedido se guardan como
  JSON para poder regenerar el archivo de impresión.
- Eventos de medición: seguir el esquema de GA4 y documentar cada evento nuevo en `docs/medicion.md`.
