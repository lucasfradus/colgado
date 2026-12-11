"use client";

import { enviarEvento } from "@/lib/analytics";
import { linkWhatsapp } from "@/lib/site";

export function BotonWhatsapp({
  mensaje,
  ubicacion,
  className = "inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 font-semibold text-white",
  children = "Escribinos por WhatsApp",
}: {
  mensaje: string;
  ubicacion: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const href = linkWhatsapp(mensaje);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className={className}
      onClick={() => enviarEvento("click_whatsapp", { ubicacion })}
    >
      {children}
    </a>
  );
}
