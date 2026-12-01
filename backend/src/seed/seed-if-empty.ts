import { PrismaClient } from '@prisma/client';
import { seedAdventDays, syncAdventIcons } from './advent-data';

/**
 * Se ejecuta en cada arranque de producción (`npm run start:prod`).
 * - Tabla vacía: siembra los 24 días.
 * - Tabla con datos: no toca versículos ni retos; sólo sincroniza la imagen (`icon`)
 *   de cada día. Participantes y progreso (DayProgress) nunca se modifican.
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
    const updated = await syncAdventIcons(prisma);
    console.log(
      updated > 0
        ? `[seed] advent_days ya tiene ${count} días; se actualizaron las imágenes de ${updated}.`
        : `[seed] advent_days ya tiene ${count} días; imágenes al día, no se modifica nada.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error('[seed] Error al sembrar:', e);
  process.exit(1);
});
