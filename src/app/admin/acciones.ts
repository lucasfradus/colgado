"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { COOKIE_ADMIN, DURACION_SESION_SEG, crearToken, passwordCorrecta } from "@/lib/admin-sesion";
import { exigirAdmin } from "@/lib/admin-guard";
import { paletaSchema, parsearCampos } from "@/lib/plantillas";
import { Categoria, Plantilla } from "@/generated/prisma/enums";

export async function ingresar(form: FormData) {
  const password = String(form.get("password") ?? "");
  if (!(await passwordCorrecta(password))) redirect("/admin/login?error=1");
  (await cookies()).set(COOKIE_ADMIN, await crearToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: DURACION_SESION_SEG,
  });
  redirect("/admin");
}

export async function salir() {
  (await cookies()).delete({ name: COOKIE_ADMIN, path: "/admin" });
  redirect("/admin/login");
}

const disenoSchema = z.object({
  id: z.string().optional(),
  slug: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "El slug va en minúsculas, con guiones y sin acentos"),
  titulo: z.string().min(1).max(120),
  categoria: z.enum(Categoria),
  plantilla: z.enum(Plantilla),
  anio: z.number().int().min(1800).max(2100).nullable(),
  descripcion: z.string().max(1000).nullable(),
  imagenUrl: z.url().nullable(),
  paleta: paletaSchema,
  campos: z.unknown(),
  destacado: z.boolean(),
  activo: z.boolean(),
  orden: z.number().int(),
});

export type ResultadoGuardar = { ok: true; id: string } | { ok: false; error: string };

export async function guardarDiseno(datos: z.input<typeof disenoSchema>): Promise<ResultadoGuardar> {
  await exigirAdmin();
  const r = disenoSchema.safeParse(datos);
  if (!r.success) return { ok: false, error: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join(" · ") };
  const { id, ...d } = r.data;
  let campos;
  try {
    campos = parsearCampos(d.plantilla, d.campos);
  } catch (e) {
    return { ok: false, error: `Campos de la plantilla inválidos: ${e instanceof z.ZodError ? e.issues.map((i) => i.path.join(".")).join(", ") : e}` };
  }
  const repetido = await prisma.diseno.findFirst({ where: { slug: d.slug, NOT: id ? { id } : undefined }, select: { id: true } });
  if (repetido) return { ok: false, error: "Ya hay otro diseño con ese slug" };

  const guardado = id
    ? await prisma.diseno.update({ where: { id }, data: { ...d, campos } })
    : await prisma.diseno.create({ data: { ...d, campos } });
  revalidatePath("/", "layout");
  return { ok: true, id: guardado.id };
}

export async function alternarDiseno(id: string, campo: "activo" | "destacado") {
  await exigirAdmin();
  const d = await prisma.diseno.findUniqueOrThrow({ where: { id }, select: { activo: true, destacado: true } });
  await prisma.diseno.update({ where: { id }, data: { [campo]: !d[campo] } });
  revalidatePath("/", "layout");
}

const varianteSchema = z.object({
  precio: z.coerce.number().int().min(0),
  pesoGramos: z.coerce.number().int().min(0),
  largoCm: z.coerce.number().int().min(0),
  anchoCm: z.coerce.number().int().min(0),
  altoCm: z.coerce.number().int().min(0),
});

export async function guardarPrecios(form: FormData) {
  await exigirAdmin();
  const variantes = await prisma.variante.findMany({ select: { id: true } });
  await prisma.$transaction(
    variantes.map((v) => {
      const datos = varianteSchema.parse({
        precio: form.get(`${v.id}.precio`),
        pesoGramos: form.get(`${v.id}.pesoGramos`),
        largoCm: form.get(`${v.id}.largoCm`),
        anchoCm: form.get(`${v.id}.anchoCm`),
        altoCm: form.get(`${v.id}.altoCm`),
      });
      return prisma.variante.update({ where: { id: v.id }, data: { ...datos, activa: form.get(`${v.id}.activa`) === "on" } });
    }),
  );
  revalidatePath("/", "layout");
  redirect("/admin/precios?ok=1");
}
