import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_ADMIN, tokenValido } from "./admin-sesion";

/** Cada página y server action del admin la llama: el proxy es solo un chequeo optimista. */
export async function exigirAdmin() {
  const token = (await cookies()).get(COOKIE_ADMIN)?.value;
  if (!(await tokenValido(token))) redirect("/admin/login");
}
