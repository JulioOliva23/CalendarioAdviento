-- Correo obligatorio y único en participants.
-- Migración segura: no falla aunque existan filas sin correo, con correo vacío o repetido.

-- 1) Normaliza los correos existentes (trim + minúsculas) y trata '' como sin correo.
UPDATE "participants" SET "email" = NULLIF(LOWER(TRIM("email")), '');

-- 2) Correos repetidos: se conserva el participante más antiguo; los demás reciben un
--    marcador único (no se borra nada, el progreso sigue asociado a su participante).
WITH ranked AS (
  SELECT "id", ROW_NUMBER() OVER (PARTITION BY "email" ORDER BY "createdAt", "id") AS rn
  FROM "participants"
  WHERE "email" IS NOT NULL
)
UPDATE "participants" p
SET "email" = 'sin-correo+' || p."id" || '@adviento.invalid'
FROM ranked r
WHERE p."id" = r."id" AND r.rn > 1;

-- 3) Participantes sin correo: marcador único. Al entrar desde su dispositivo la app les pide
--    su correo real y lo guarda en este mismo registro (conservan su avance).
UPDATE "participants"
SET "email" = 'sin-correo+' || "id" || '@adviento.invalid'
WHERE "email" IS NULL;

-- 4) Ahora sí: NOT NULL + índice único.
ALTER TABLE "participants" ALTER COLUMN "email" SET NOT NULL;
CREATE UNIQUE INDEX "participants_email_key" ON "participants"("email");
