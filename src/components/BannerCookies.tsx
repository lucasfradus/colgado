"use client";

import Link from "next/link";
import { useSyncExternalStore, useState } from "react";
import { enviarEvento } from "@/lib/analytics";

const CLAVE = "colgado_consentimiento";

type Gtag = (...args: unknown[]) => void;

function leer(): string | null {
  try {
    return localStorage.getItem(CLAVE);
  } catch {
    return "error";
  }
}

export function BannerCookies() {
  // null en el servidor: el banner solo aparece en el cliente si no hay elección guardada.
  const guardado = useSyncExternalStore(
    () => () => {},
    leer,
    () => "servidor",
  );
  const [cerrado, setCerrado] = useState(false);
  if (cerrado || guardado !== null) return null;

  function elegir(aceptado: boolean) {
    try {
      localStorage.setItem(CLAVE, aceptado ? "aceptado" : "rechazado");
    } catch {}
    const permiso = aceptado ? "granted" : "denied";
    const gtag = (window as unknown as { gtag?: Gtag }).gtag;
    gtag?.("consent", "update", {
      ad_storage: permiso,
      ad_user_data: permiso,
      ad_personalization: permiso,
      analytics_storage: permiso,
    });
    enviarEvento("consentimiento", { consentimiento: aceptado ? "aceptado" : "rechazado" });
    setCerrado(true);
  }

  return (
    <div className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-xl bg-tinta p-4 text-sm text-white shadow-2xl sm:flex sm:items-center sm:gap-4">
      <p className="flex-1 text-neutral-200">
        Usamos cookies para medir visitas y mejorar los anuncios.{" "}
        <Link href="/info/privacidad" className="underline">
          Más info
        </Link>
      </p>
      <div className="mt-3 flex gap-2 sm:mt-0">
        <button onClick={() => elegir(false)} className="rounded-lg px-3 py-2 text-neutral-300 hover:text-white">
          Rechazar
        </button>
        <button onClick={() => elegir(true)} className="rounded-lg bg-white px-4 py-2 font-semibold text-tinta">
          Aceptar
        </button>
      </div>
    </div>
  );
}
