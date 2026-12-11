import Link from "next/link";
import { CATEGORIAS } from "@/lib/plantillas";
import { BotonCarrito } from "./carrito/BotonCarrito";

export function Encabezado() {
  return (
    <header className="sticky top-0 z-40 border-b border-black/10 bg-papel/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="text-2xl font-black tracking-tight uppercase">
          Colgado
        </Link>
        <nav className="flex items-center gap-5 text-sm font-medium">
          {Object.values(CATEGORIAS).map((c) => (
            <Link key={c.slug} href={`/catalogo?categoria=${c.slug}`} className="hidden hover:underline sm:inline">
              {c.nombre}
            </Link>
          ))}
          <Link href="/catalogo" className="rounded-full bg-tinta px-4 py-2 text-white">
            Ver catálogo
          </Link>
          <BotonCarrito />
        </nav>
      </div>
    </header>
  );
}
