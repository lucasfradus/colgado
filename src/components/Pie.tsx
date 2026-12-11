import Link from "next/link";
import { SITE } from "@/lib/site";
import { PAGINAS_INFO } from "@/lib/info";
import { BotonWhatsapp } from "./BotonWhatsapp";

export function Pie() {
  return (
    <footer className="mt-24 border-t border-black/10">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-3">
        <div>
          <div className="text-xl font-black uppercase">Colgado</div>
          <p className="mt-2 text-sm text-neutral-600">{SITE.bajada}. Hechos en Argentina, con envío a todo el país.</p>
        </div>
        <nav className="flex flex-col gap-2 text-sm">
          {PAGINAS_INFO.map((p) => (
            <Link key={p.slug} href={`/info/${p.slug}`} className="hover:underline">
              {p.titulo}
            </Link>
          ))}
          <Link href="/seguimiento" className="hover:underline">
            Seguí tu pedido
          </Link>
        </nav>
        <div className="flex flex-col items-start gap-3 text-sm">
          <BotonWhatsapp mensaje="Hola! Tengo una consulta sobre los cuadros de Colgado" ubicacion="pie" />
          <a href={`mailto:${SITE.email}`} className="hover:underline">
            {SITE.email}
          </a>
          <a href={SITE.instagram} className="hover:underline" target="_blank" rel="noopener">
            Instagram
          </a>
          {/* Botón de arrepentimiento: obligatorio y visible (Res. 424/2020 de la Secretaría de Comercio Interior). */}
          <Link href="/info/arrepentimiento" className="mt-2 rounded border border-tinta px-3 py-1.5 font-semibold">
            Botón de arrepentimiento
          </Link>
        </div>
      </div>
      <div className="border-t border-black/10 py-4 text-center text-xs text-neutral-500">
        © {new Date().getFullYear()} Colgado. Todos los derechos reservados.
      </div>
    </footer>
  );
}
