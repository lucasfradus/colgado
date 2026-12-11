import Link from "next/link";

export default function NoEncontrado() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-5xl font-black uppercase">404</h1>
      <p className="mt-4 text-neutral-600">Esta página se descolgó.</p>
      <Link href="/catalogo" className="mt-8 inline-block rounded-full bg-tinta px-6 py-3 font-semibold text-white">
        Ver el catálogo
      </Link>
    </div>
  );
}
