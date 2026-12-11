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
| `personalizar` | Cambiar medida, terminación, marco, paleta o un texto | `opcion` (medida, terminacion, colorMarco, paleta, texto), `valor`, `item_id`, `precio` | `CustomizeProduct` |
| `add_to_cart` | "Agregar al carrito" en la ficha | `ecommerce.items[0]` (con `quantity`), `value` | `AddToCart` |
| `view_cart` | Abrir el carrito | `ecommerce.items[]`, `value` | — |
| `remove_from_cart` | Bajar la cantidad o quitar un cuadro | `ecommerce.items[0]`, `value` | — |
| `begin_checkout` | Abrir el checkout | `ecommerce.items[]`, `value` | `InitiateCheckout` |
| `add_shipping_info` | Elegir una opción de envío | `ecommerce.items[]`, `value`, `shipping_tier` | — |
| `add_payment_info` | "Pagar con Mercado Pago" | `ecommerce.items[]`, `value` (con envío), `payment_type` | `AddPaymentInfo` |
| `purchase` | Página del pedido, cuando está pagado (una vez por pedido) | `ecommerce.transaction_id` (número de pedido), `value`, `shipping`, `items[]`; `event_id` | `Purchase` |
| `click_whatsapp` | Botón de WhatsApp | `ubicacion` (ficha, pie) | `Contact` |
| `consentimiento` | Elección en el banner | `consentimiento` | — |

Los de ecommerce van precedidos de `{ ecommerce: null }` como pide GA4. Moneda: ARS.

### La compra desde el servidor

Cuando Mercado Pago confirma el pago (webhook o vuelta del cliente), `src/lib/conversiones.ts`
manda la misma compra desde el servidor, una sola vez por pedido (`Pedido.conversionEnviadaEn`):

| Destino | Variables | Deduplicación con el navegador |
| --- | --- | --- |
| GA4 Measurement Protocol | `GA4_MEASUREMENT_ID`, `GA4_API_SECRET` | mismo `transaction_id` (número de pedido) y `client_id` de la cookie `_ga` |
| Meta Conversions API | `META_PIXEL_ID`, `META_CAPI_TOKEN` (opcional `META_TEST_EVENT_CODE`) | mismo `event_id` (`compra-<número>`) que el Pixel |

- Solo se manda si el cliente **aceptó las cookies** en el banner (el checkout guarda la elección
  en `Pedido.medicion` junto con `_ga`, `_fbp`, `_fbc`, IP y user agent).
- Sin variables, no hace nada. Los errores se loguean y nunca frenan el pedido.
- El pedido guarda las cookies de atribución (primer y último toque) en `Pedido.atribucion`;
  el admin las muestra en el detalle de cada pedido.

## Configuración de GTM (una vez, cuando estén las cuentas)

1. Crear el contenedor web y cargar `NEXT_PUBLIC_GTM_ID` en Railway (es variable de build: redeploy).
2. En *Admin → Configuración del contenedor* activar **Consent Overview**.
3. **GA4**: etiqueta *Google tag* con el ID `G-…`, disparador *Initialization - All Pages*.
   Etiqueta *GA4 Event* con nombre `{{Event}}` y "Enviar datos de ecommerce" desde el dataLayer,
   disparada por un evento personalizado con regex
   `^(view_item_list|select_item|view_item|search|personalizar|click_whatsapp|add_to_cart|view_cart|remove_from_cart|begin_checkout|add_shipping_info|add_payment_info|purchase)$`.
4. **Meta Pixel**: plantilla de la galería (por ejemplo la oficial de Meta o la de Simo Ahava),
   `PageView` en todas las páginas y un tag por evento según la tabla de arriba. Para
   `ViewContent` mapear `content_ids` = `ecommerce.items.0.item_id`, `value`, `currency`.
   En `Purchase` mapear además **Event ID** = variable de capa de datos `event_id`, así Meta
   deduplica con la Conversions API. Requiere `ad_storage`.
5. **Google Ads**: *Conversion Linker* en todas las páginas y una conversión de compra disparada por
   `purchase`, con valor `ecommerce.value`, moneda ARS e ID de transacción `ecommerce.transaction_id`.
6. **Clarity**: plantilla de la galería con el ID del proyecto. Requiere `analytics_storage`.
7. **TikTok Pixel**: solo si se pautan campañas ahí.
8. Publicar y verificar con *Vista previa* de GTM y DebugView de GA4.

## Search Console y Merchant Center

- Search Console: verificar el dominio por DNS (o con `GOOGLE_SITE_VERIFICATION`) y enviar `/sitemap.xml`.
- Merchant Center: feed en `/feed/google` (un ítem por diseño y variante). Solo incluye diseños con
  `imagenUrl`; cuando exista el servicio de render (etapa 2) cada diseño tendrá su imagen generada.
- `robots.txt` bloquea todo salvo que `INDEXAR=si` (así el sitio de prueba no aparece en Google).
