-- AlterTable
ALTER TABLE "day_progress" ADD COLUMN "streakLostAt" TIMESTAMP(3);

-- Datos existentes: los días ya perdidos (con vida descontada y sin completar) de quienes
-- hoy están en 0 vidas quedan marcados como «racha rota».
UPDATE "day_progress" dp
SET "streakLostAt" = dp."lifeLostAt"
FROM "participants" p
WHERE dp."participantId" = p."id"
  AND p."lives" = 0
  AND dp."lifeLostAt" IS NOT NULL
  AND dp."completedAt" IS NULL;
