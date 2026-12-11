/**
 * Páginas informativas y legales. BORRADORES: revisar con el abogado/contador antes
 * de lanzar (datos fiscales, plazos reales de envío y política de cambios).
 */
import { SITE } from "./site";

export type PaginaInfo = { slug: string; titulo: string; descripcion: string; secciones: { titulo?: string; parrafos: string[] }[] };

export const PAGINAS_INFO: PaginaInfo[] = [
  {
    slug: "como-comprar",
    titulo: "Cómo comprar",
    descripcion: "Elegí tu diseño, medida y marco, pagá con Mercado Pago y recibilo en tu casa.",
    secciones: [
      {
        parrafos: [
          "1. Elegí un diseño del catálogo: películas, bandas o deporte.",
          "2. En la ficha elegí la medida (30x40 o 45x60 cm), si lo querés solo lámina o enmarcado, y el color del marco. Si querés, cambiá los textos (un título, una fecha, una frase propia) y la paleta de colores. La vista previa te muestra el cuadro terminado.",
          "3. Agregalo al carrito y, en el checkout, completá tus datos y la dirección. Ahí elegís el envío por Andreani o Correo Argentino.",
          "4. Pagá con Mercado Pago: tarjeta de crédito o débito, dinero en cuenta o cuotas.",
          "5. Te mandamos la factura por email y, cuando lo despachamos, el número de seguimiento. También podés ver el estado en \"Seguí tu pedido\".",
        ],
      },
      { titulo: "¿Dudas?", parrafos: [`Escribinos por WhatsApp o a ${SITE.email} y te ayudamos a elegir.`] },
    ],
  },
  {
    slug: "envios",
    titulo: "Envíos",
    descripcion: "Enviamos a todo el país por Andreani y Correo Argentino.",
    secciones: [
      {
        parrafos: [
          "Enviamos a todo el país por Andreani y Correo Argentino. El costo y el plazo se calculan en el checkout con tu código postal, y elegís la opción que prefieras.",
          "Cada cuadro se imprime y se arma a pedido: lo despachamos dentro de los 3 a 5 días hábiles desde que se acredita el pago.",
          "Los cuadros viajan con frente de acrílico y embalaje reforzado. Si llega dañado, mandanos una foto dentro de las 48 horas y lo reponemos sin costo.",
        ],
      },
    ],
  },
  {
    slug: "cambios-y-devoluciones",
    titulo: "Cambios y devoluciones",
    descripcion: "Política de cambios, devoluciones y garantía de los cuadros.",
    secciones: [
      {
        parrafos: [
          "Si el cuadro llega con un defecto de impresión o dañado por el envío, lo cambiamos sin costo. Avisanos dentro de las 48 horas de recibirlo con una foto del problema.",
          "Para diseños del catálogo sin personalizar podés arrepentirte de la compra dentro de los 10 días corridos desde que lo recibís (ver Botón de arrepentimiento). El cuadro tiene que estar sin uso y en su embalaje.",
          "Los cuadros personalizados con textos o fotos propias se hacen según tus indicaciones, por lo que no admiten devolución salvo defecto (art. 1116 del Código Civil y Comercial).",
        ],
      },
    ],
  },
  {
    slug: "arrepentimiento",
    titulo: "Botón de arrepentimiento",
    descripcion: "Revocá tu compra dentro de los 10 días corridos desde que recibiste el producto.",
    secciones: [
      {
        parrafos: [
          "Tenés derecho a revocar la compra dentro de los 10 días corridos desde que recibiste el producto, sin dar explicaciones (art. 34 de la Ley 24.240 y Resolución 424/2020).",
          `Para hacerlo, escribinos a ${SITE.email} o por WhatsApp con tu número de pedido y el email de la compra. En 24 horas te mandamos un código de identificación del trámite y los pasos para la devolución, sin costo para vos.`,
          "Te devolvemos el total por el mismo medio de pago apenas recibimos el cuadro.",
        ],
      },
    ],
  },
  {
    slug: "terminos",
    titulo: "Términos y condiciones",
    descripcion: "Condiciones de uso del sitio y de compra en Colgado.",
    secciones: [
      {
        parrafos: [
          "Este sitio es operado por Colgado (datos fiscales a completar: razón social, CUIT y domicilio). Al comprar aceptás estos términos.",
          "Los precios están expresados en pesos argentinos e incluyen IVA. El envío se cotiza y se suma en el checkout.",
          "Las imágenes de la vista previa son una representación fiel del diseño; puede haber leves diferencias de color según la pantalla.",
          "Si personalizás un cuadro con textos o fotos propias, declarás tener derecho a usarlos.",
        ],
      },
    ],
  },
  {
    slug: "privacidad",
    titulo: "Política de privacidad",
    descripcion: "Qué datos guardamos, para qué los usamos y cómo ejercer tus derechos.",
    secciones: [
      {
        parrafos: [
          "Guardamos los datos que nos das al comprar (nombre, email, teléfono, DNI o CUIT y dirección) solo para procesar el pedido, facturarlo y enviarlo.",
          "Usamos cookies propias para recordar de dónde llegaste al sitio, y cookies de Google y Meta para medir visitas y anuncios, solo si las aceptás en el banner.",
          `Podés pedir acceso, rectificación o eliminación de tus datos escribiendo a ${SITE.email} (Ley 25.326). La Agencia de Acceso a la Información Pública es el órgano de control.`,
        ],
      },
    ],
  },
];

export function paginaInfo(slug: string) {
  return PAGINAS_INFO.find((p) => p.slug === slug);
}
