import type { Metadata } from "next";
import "./globals.css";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.nombre} · ${SITE.bajada}`, template: `%s · ${SITE.nombre}` },
  description: "Cuadros minimalistas de películas, bandas y momentos del deporte. Elegí medida y marco, y te lo mandamos a todo el país.",
  openGraph: { siteName: SITE.nombre, locale: "es_AR", type: "website" },
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
