import { PrismaClient } from '@prisma/client';
import { seedAdventDays, syncAdventContent } from './advent-data';

/**
 * Se ejecuta en cada arranque de producción (`npm run start:prod`).
 * - Tabla vacía: siembra los 24 días.
 * - Tabla con datos: sincroniza cita, texto, reto e imagen de cada día con advent-data.ts
 *   (sólo los que cambiaron). Participantes y progreso (DayProgress) nunca se modifican.
 */
async function main() {
  const prisma = new PrismaClient();
  try {
    const count = await prisma.adventDay.count();
    if (count === 0) {
      const n = await seedAdventDays(prisma);
      console.log(`[seed] Tabla vacía: se sembraron ${n} días.`);
      return;
    }
    const { updated, missing } = await syncAdventContent(prisma);
    if (missing.length) console.log(`[seed] Se crearon los días que faltaban: ${missing.join(', ')}.`);
    console.log(
      updated.length
        ? `[seed] Contenido sincronizado en ${updated.length} días: ${updated.join(', ')}.`
        : `[seed] advent_days ya tiene ${count} días y el contenido está al día; no se modifica nada.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error('[seed] Error al sincronizar:', e);
  process.exit(1);
});
