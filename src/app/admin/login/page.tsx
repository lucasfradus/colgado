import type { Metadata } from "next";
import { ingresar } from "../acciones";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function Login({ searchParams }: PageProps<"/admin/login">) {
  const error = (await searchParams).error;
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form action={ingresar} className="w-full max-w-xs rounded-xl bg-white p-6 shadow">
        <h1 className="text-2xl font-black uppercase">Colgado admin</h1>
        <label className="mt-6 block text-sm font-medium" htmlFor="password">
          Contraseña
        </label>
        <input id="password" name="password" type="password" required autoFocus className="mt-1 w-full rounded border border-black/20 px-3 py-2" />
        {error && <p className="mt-2 text-sm text-red-600">Contraseña incorrecta.</p>}
        <button className="mt-4 w-full rounded bg-tinta py-2 font-semibold text-white">Entrar</button>
      </form>
    </div>
  );
}
