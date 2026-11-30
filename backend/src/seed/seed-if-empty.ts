import { PrismaClient } from '@prisma/client';
import { seedAdventDays } from './advent-data';

/**
 * Se ejecuta en cada arranque de producción (`npm run start:prod`).
 * Sólo siembra si la tabla advent_days está vacía, así el primer deploy carga los
 * 24 días y los siguientes no tocan el contenido (ni lo duplican).
 */
async function main() {
  const prisma = new PrismaClient();
  try {
    const count = await prisma.adventDay.count();
    if (count > 0) {
      console.log(`[seed] advent_days ya tiene ${count} días; no se siembra.`);
      return;
    }
    const n = await seedAdventDays(prisma);
    console.log(`[seed] Tabla vacía: se sembraron ${n} días.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error('[seed] Error al sembrar:', e);
  process.exit(1);
});
