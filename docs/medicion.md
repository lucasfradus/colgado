# Medición

Todo pasa por **Google Tag Manager**. El código solo carga GTM, maneja el consentimiento
y empuja eventos al `dataLayer`; las etiquetas de GA4, Meta, Google Ads, Clarity y TikTok
se configuran dentro del contenedor, sin deploy.

## Qué hace el código

| Pieza | Dónde |
| --- | --- |
| Snippet de GTM + Consent Mode v2 (todo denegado por defecto) | `src/components/Medicion.tsx` |
| Banner de cookies: guarda la elección y hace `gtag('consent','update')` | `src/components/BannerCookies.tsx` |
| Eventos al dataLayer (esquema de ecommerce de GA4) | `src/lib/analytics.ts` |
| Atribución primer/último toque en cookies propias (`colgado_pt`, `colgado_ut`, 90 días) | `src/proxy.ts`, `src/lib/atribucion.ts` |

El panel `/admin` no carga GTM.

## Eventos

| Evento | Cuándo | Datos | En Meta |
| --- | --- | --- | --- |
| `view_item_list` | Inicio y catálogo | `ecommerce.items[]`, `item_list_name` | — |
| `search` | Búsqueda en el catálogo | `search_term` | `Search` |
| `select_item` | Click en un diseño | `ecommerce.items[0]` | — |
| `view_item` | Abrir una ficha | `ecommerce.items[0]` (con variante y precio), `value` | `ViewContent` |
| `personalizar` | Cambiar medida, terminación o marco | `opcion`, `valor`, `item_id`, `precio` | `CustomizeProduct` |
| `click_whatsapp` | Botón de WhatsApp | `ubicacion` (ficha, pie) | `Contact` |
| `consentimiento` | Elección en el banner | `consentimiento` | — |

Los de ecommerce van precedidos de `{ ecommerce: null }` como pide GA4. Moneda: ARS.

Etapa 2 suma `add_to_cart`, `begin_checkout`, `add_shipping_info`, `add_payment_info` y
`purchase`. La compra se manda además **desde el servidor** cuando Mercado Pago confirma
el pago: GA4 Measurement Protocol y Meta Conversions API, con el mismo `event_id` que el
evento del navegador para que Meta no la cuente dos veces. El pedido guarda las cookies
de atribución en `Pedido.atribucion`.

## Configuración de GTM (una vez, cuando estén las cuentas)

1. Crear el contenedor web y cargar `NEXT_PUBLIC_GTM_ID` en Railway (es variable de build: redeploy).
2. En *Admin → Configuración del contenedor* activar **Consent Overview**.
3. **GA4**: etiqueta *Google tag* con el ID `G-…`, disparador *Initialization - All Pages*.
   Etiqueta *GA4 Event* con nombre `{{Event}}` y "Enviar datos de ecommerce" desde el dataLayer,
   disparada por un evento personalizado con regex `^(view_item_list|select_item|view_item|search|personalizar|click_whatsapp)$`.
4. **Meta Pixel**: plantilla de la galería (por ejemplo la oficial de Meta o la de Simo Ahava),
   `PageView` en todas las páginas y un tag por evento según la tabla de arriba. Para
   `ViewContent` mapear `content_ids` = `ecommerce.items.0.item_id`, `value`, `currency`.
   Requiere `ad_storage`.
5. **Google Ads**: *Conversion Linker* en todas las páginas; las conversiones se crean en la etapa 2 (compra).
6. **Clarity**: plantilla de la galería con el ID del proyecto. Requiere `analytics_storage`.
7. **TikTok Pixel**: solo si se pautan campañas ahí.
8. Publicar y verificar con *Vista previa* de GTM y DebugView de GA4.

## Search Console y Merchant Center

- Search Console: verificar el dominio por DNS (o con `GOOGLE_SITE_VERIFICATION`) y enviar `/sitemap.xml`.
- Merchant Center: feed en `/feed/google` (un ítem por diseño y variante). Solo incluye diseños con
  `imagenUrl`; cuando exista el servicio de render (etapa 2) cada diseño tendrá su imagen generada.
- `robots.txt` bloquea todo salvo que `INDEXAR=si` (así el sitio de prueba no aparece en Google).
