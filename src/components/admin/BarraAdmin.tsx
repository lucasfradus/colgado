import Link from "next/link";
import { salir } from "@/app/admin/acciones";

export function BarraAdmin() {
  return (
    <header className="border-b bg-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 text-sm">
        <Link href="/admin" className="font-black uppercase">
          Colgado admin
        </Link>
        <Link href="/admin/pedidos" className="hover:underline">
          Pedidos
        </Link>
        <Link href="/admin" className="hover:underline">
          Diseños
        </Link>
        <Link href="/admin/precios" className="hover:underline">
          Precios y medidas
        </Link>
        <Link href="/" className="hover:underline" target="_blank">
          Ver tienda
        </Link>
        <form action={salir} className="ml-auto">
          <button className="text-neutral-500 hover:text-black">Salir</button>
        </form>
      </div>
    </header>
  );
}
