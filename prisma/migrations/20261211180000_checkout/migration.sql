-- AlterTable
ALTER TABLE "Pago" ADD COLUMN     "estadoDetalle" TEXT,
ADD COLUMN     "medio" TEXT;

-- AlterTable
ALTER TABLE "Pedido" -- Los pedidos que ya existan reciben una clave al azar; después la genera Prisma.
ADD COLUMN     "acceso" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
ADD COLUMN     "conversionEnviadaEn" TIMESTAMP(3),
ADD COLUMN     "medicion" JSONB,
ADD COLUMN     "mpPreferenciaId" TEXT;

ALTER TABLE "Pedido" ALTER COLUMN "acceso" DROP DEFAULT;

-- CreateIndex
CREATE UNIQUE INDEX "Pedido_acceso_key" ON "Pedido"("acceso");

