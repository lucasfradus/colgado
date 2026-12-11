/**
 * Google Tag Manager con Consent Mode v2. Todo lo demás (GA4, Meta Pixel, Google Ads,
 * Clarity, TikTok) se configura dentro del contenedor de GTM, sin tocar código.
 *
 * El consentimiento arranca denegado y se actualiza con la elección guardada o con el
 * banner (BannerCookies). GTM respeta esos permisos en cada etiqueta.
 */
const CLAVE_CONSENTIMIENTO = "colgado_consentimiento";

export function ScriptsMedicion() {
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID;
  if (!gtmId) return null;
  const consentimiento = `
window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments);}
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500});
gtag('set','ads_data_redaction',true);
try{var c=localStorage.getItem('${CLAVE_CONSENTIMIENTO}');if(c==='aceptado'){gtag('consent','update',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'});}}catch(e){}
`;
  const gtm = `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(gtmId)});`;
  return (
    <>
      <script id="consentimiento-default" dangerouslySetInnerHTML={{ __html: consentimiento }} />
      <script id="gtm" dangerouslySetInnerHTML={{ __html: gtm }} />
    </>
  );
}

export function NoScriptGTM() {
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID;
  if (!gtmId) return null;
  return (
    <noscript>
      <iframe
        src={`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(gtmId)}`}
        height="0"
        width="0"
        style={{ display: "none", visibility: "hidden" }}
      />
    </noscript>
  );
}

export { CLAVE_CONSENTIMIENTO };
