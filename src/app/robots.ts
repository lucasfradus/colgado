import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  // Fuera de producción (sitio de prueba en Railway) no se indexa nada.
  if (process.env.INDEXAR !== "si") return { rules: { userAgent: "*", disallow: "/" } };
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api"] }, sitemap: `${SITE.url}/sitemap.xml` };
}
