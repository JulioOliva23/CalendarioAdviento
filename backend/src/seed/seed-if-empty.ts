import { PrismaClient } from '@prisma/client';
import { enforceForcedEvidenceTypes, seedAdventDays, syncAdventContent } from './advent-data';

/**
 * Se ejecuta en cada arranque de producción (`npm run start:prod`).
 * - Tabla vacía: siembra los 24 días.
 * - Tabla con datos: sincroniza cita, texto, reto, imagen y tipo de evidencia de cada día con
 *   advent-data.ts (sólo los que cambiaron; el tipo, sólo si nadie envió evidencia ese día).
 *   Los días editados desde /admin2 (`customizedByAdmin`) se conservan tal cual.
 *   Participantes y progreso (DayProgress) nunca se modifican.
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
    const { updated, missing, typeChanged, typeBlocked, customized } = await syncAdventContent(prisma);
    if (customized.length)
      console.log(`[seed] Días editados desde /admin2 (se conservan, no se sincronizan): ${customized.join(', ')}.`);
    for (const f of await enforceForcedEvidenceTypes(prisma)) {
      console.log(
        `[seed] Día ${f.day} forzado a ${f.type}${f.typeChanged ? ' (tipo actualizado)' : ' (ya lo tenía)'}; ` +
          (f.cleared.length
            ? `se limpiaron ${f.cleared.length} evidencias de otro tipo para que se reenvíen: ` +
              f.cleared.map((c) => `${c.participant} (${c.previousType})`).join(', ')
            : 'ninguna evidencia que limpiar.'),
      );
    }
    if (typeChanged.length)
      console.log(`[seed] Tipo de evidencia actualizado en los días: ${typeChanged.join(', ')}.`);
    if (typeBlocked.length)
      console.warn(
        `[seed] AVISO: no se cambió el tipo de evidencia de los días ${typeBlocked.join(', ')} porque ya tienen evidencias enviadas.`,
      );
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
