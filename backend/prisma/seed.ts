import { PrismaClient } from '@prisma/client';
import { seedAdventDays } from '../src/seed/advent-data';

/**
 * `npm run db:seed`: (re)carga siempre los 24 días, actualizando el contenido.
 * Edita los textos en src/seed/advent-data.ts.
 */
const prisma = new PrismaClient();

seedAdventDays(prisma)
  .then((n) => console.log(`✔ ${n} días del calendario sembrados`))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
