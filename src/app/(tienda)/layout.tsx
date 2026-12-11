import { Encabezado } from "@/components/Encabezado";
import { Pie } from "@/components/Pie";
import { NoScriptGTM, ScriptsMedicion } from "@/components/Medicion";
import { BannerCookies } from "@/components/BannerCookies";

/** Layout de la tienda pública. La medición va solo acá: el panel admin no se mide. */
export default function TiendaLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <ScriptsMedicion />
      <NoScriptGTM />
      <Encabezado />
      <main>{children}</main>
      <Pie />
      <BannerCookies />
    </>
  );
}
