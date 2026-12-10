import { EvidenceType, PrismaClient } from '@prisma/client';

/**
 * Datos editables del calendario (equivalente a `advientoData`).
 * r = cita, v = versículo, c = reto, e = tipo de evidencia, i = imagen de la ventana
 * (ruta pública del frontend: frontend/public/days/<día>.png se sirve como /days/<día>.png).
 * Los pasajes siguen la narración de la Navidad (Lucas 1–2, Mateo 2, Isaías 9:6, Juan 3:16).
 * Al cambiar textos o imágenes, el arranque de producción los sincroniza solo.
 */
/** Ruta pública de la imagen de cada ventana. */
export const dayImage = (day: number) => `/days/${day}.png`;

export const advientoData: {
  r: string;
  v: string;
  c: string;
  e: EvidenceType;
  i: string;
}[] = [
  {
    i: dayImage(1),
    e: 'TEXT',
    r: 'Lucas 1:26–29',
    v: 'Al sexto mes del embarazo de Elisabet, Dios envía al ángel Gabriel a Nazaret, en Galilea, donde vive una joven virgen llamada María, comprometida con José, descendiente de David. El ángel la saluda anunciándole que es muy favorecida y que el Señor está con ella; María se turba ante estas palabras y reflexiona sobre el significado de aquel saludo.',
    c: 'Manda un mensaje contando qué entiendes por Adviento.',
  },
  {
    i: dayImage(2),
    e: 'TEXT',
    r: 'Lucas 1:30',
    v: 'El ángel la calma diciéndole que no tenga miedo, pues ha encontrado gracia delante de Dios.',
    c: 'Haz tu examen de conciencia y confiésate (puedes hacerlo después de la misa de 19:00 en Irpavi). Cuéntanos brevemente cómo lo viviste o confirma que lo hiciste.',
  },
  {
    i: dayImage(3),
    e: 'PHOTO',
    r: 'Lucas 1:31',
    v: 'Le anuncia que quedará encinta y dará a luz un hijo, a quien deberá llamar Jesús.',
    c: 'Manda una foto de cómo quieres vivir este Adviento.',
  },
  {
    i: dayImage(4),
    e: 'PHOTO',
    r: 'Lucas 1:32–33',
    v: 'Le explica que será grande, será llamado Hijo del Altísimo, recibirá de Dios el trono de su antepasado David, reinará sobre el pueblo de Israel para siempre y su reino no tendrá fin.',
    c: 'Llega puntual: manda una selfie o foto al llegar a la reunión o actividad.',
  },
  {
    i: dayImage(5),
    e: 'PHOTO',
    r: 'Lucas 1:38',
    v: 'María responde con humildad y obediencia aceptando ser la sierva del Señor y pidiendo que se cumpla en ella todo lo anunciado.',
    c: 'Reza un rosario o un denario; manda una foto si asististe al rosario de hombres o un screenshot al terminar el rosario de la página: https://mirosarioaunclick.netlify.app/',
  },
  {
    i: dayImage(6),
    e: 'PHOTO',
    r: 'Lucas 2:1',
    v: 'Por aquellos días, el emperador César Augusto promulga un decreto ordenando levantar un censo en todo el mundo romano.',
    c: 'Asiste a misa formal y tómate una selfie en la puerta de la iglesia a la que asistas.',
  },
  {
    i: dayImage(7),
    e: 'TEXT',
    r: 'Lucas 2:3',
    v: 'Todos los habitantes viajan hacia su ciudad de origen para inscribirse.',
    c: 'Escribe un acto de humildad que puedas practicar hoy.',
  },
  {
    i: dayImage(8),
    e: 'TEXT',
    r: 'Lucas 2:4–5',
    v: 'José sube desde Nazaret, en Galilea, hasta Belén en Judea —la ciudad de David, por pertenecer a su familia y linaje— para empadronarse junto con María, su prometida, quien ya estaba esperando un hijo.',
    c: 'Hoy celebramos la Inmaculada Concepción de María. Lee Lucas 1,26–38 y escribe cuál fue el «sí» de María y qué te enseña en tu día a día.',
  },
  {
    i: dayImage(9),
    e: 'PHOTO',
    r: 'Lucas 2:6',
    v: 'Estando ambos en Belén, se cumple el tiempo para que María dé a luz.',
    c: 'Lleva a misa a un exodista no muy activo y vívanla juntos (manda una foto juntos en la iglesia o al salir de misa).',
  },
  {
    i: dayImage(10),
    e: 'PHOTO',
    r: 'Lucas 2:7',
    v: 'Da a luz a su hijo primogénito, lo envuelve en pañales y lo acuesta en un pesebre porque no encuentran alojamiento en el mesón.',
    c: 'Comparte una foto de tu comunidad o tu iglesia.',
  },
  {
    i: dayImage(11),
    e: 'TEXT',
    r: 'Lucas 2:8',
    v: 'En esa misma comarca hay unos pastores que pasan la noche a la intemperie turnándose para vigilar sus rebaños.',
    c: 'Escribe con tus palabras qué te enseña el versículo de hoy.',
  },
  {
    i: dayImage(12),
    e: 'AUDIO',
    r: 'Lucas 2:9',
    v: 'Un ángel del Señor se les aparece de repente y la gloria de Dios los envuelve con su resplandor, llenándolos de gran temor.',
    c: 'Graba un mensaje de paz para alguien con quien quieras reconciliarte.',
  },
  {
    i: dayImage(13),
    e: 'TEXT',
    r: 'Lucas 2:10',
    v: 'El ángel les pide que no teman y les anuncia una buena noticia que traerá inmensa alegría a todo el pueblo.',
    c: 'Escribe cómo puedes compartir tu mesa con alguien esta semana.',
  },
  {
    i: dayImage(14),
    e: 'PHOTO',
    r: 'Lucas 2:11',
    v: 'Les comunica que ese mismo día, en la ciudad de David, les ha nacido un Salvador, que es Cristo el Señor.',
    c: 'Elabora un adorno hecho a mano y comparte la foto.',
  },
  {
    i: dayImage(15),
    e: 'PHOTO',
    r: 'Lucas 2:12',
    v: 'Les indica la señal para reconocerlo: encontrarán al bebé envuelto en pañales y acostado en un pesebre.',
    c: 'Arma o visita un pesebre y toma una foto.',
  },
  {
    i: dayImage(16),
    e: 'TEXT',
    r: 'Lucas 2:13–14',
    v: 'Al instante se une al ángel una multitud de los ejércitos celestiales que alaba a Dios proclamando gloria en las alturas y paz en la tierra para quienes gozan de su favor.',
    c: 'Escribe qué regalo le ofrecerías hoy a Jesús.',
  },
  {
    i: dayImage(17),
    e: 'TEXT',
    r: 'Lucas 2:16',
    v: 'Los pastores van de prisa a Belén y encuentran a María y a José, junto con el niño recostado en el pesebre.',
    c: 'Escribe algo que quieras dejar atrás este año.',
  },
  {
    i: dayImage(18),
    e: 'AUDIO',
    r: 'Lucas 2:17',
    v: 'Después de verlo, difunden entre todos lo que se les había revelado acerca de aquel niño.',
    c: 'Graba un agradecimiento para alguien que te cuida.',
  },
  {
    i: dayImage(19),
    e: 'TEXT',
    r: 'Lucas 2:20',
    v: 'Los pastores vuelven a sus labores glorificando y alabando a Dios por todo lo que habían visto y oído, comprobando que todo era tal como el ángel se lo había dicho.',
    c: 'Escribe sobre una ocasión en que te sentiste protegido.',
  },
  {
    i: dayImage(20),
    e: 'TEXT',
    r: 'Mateo 2:1',
    v: 'Tras nacer Jesús en Belén de Judea durante el reinado de Herodes, unos sabios procedentes del oriente llegan a Jerusalén.',
    c: 'Escribe a quién quieres mostrarle el amor de Dios esta Navidad y cómo.',
  },
  {
    i: dayImage(21),
    e: 'PHOTO',
    r: 'Mateo 2:10',
    v: 'Al volver a contemplar la estrella que habían visto salir, se llenan de una profunda alegría.',
    c: 'Haz una estrella de papel y comparte una foto.',
  },
  {
    i: dayImage(22),
    e: 'PHOTO',
    r: 'Mateo 2:11',
    v: 'Al entrar en la casa, ven al niño con su madre María; se arrodillan para adorarlo, abren sus cofres y le entregan obsequios de oro, incienso y mirra.',
    c: 'Envuelve un regalo para alguien que lo necesite y toma una foto.',
  },
  {
    i: dayImage(23),
    e: 'AUDIO',
    r: 'Isaías 9:6',
    v: 'Anuncio profético sobre un niño que nos nace y un hijo que se nos da, sobre cuyos hombros descansará la autoridad y que recibirá nombres que exaltan su sabiduría admirable, su poder divino, su paternidad eterna y su reinado de paz.',
    c: 'Graba un mensaje de cariño para tu familia.',
  },
  {
    i: dayImage(24),
    e: 'TEXT',
    r: 'Juan 3:16',
    v: 'Síntesis del propósito de la venida de Jesús: Dios amó tanto al mundo que entregó a su único Hijo para que nadie que crea en él se pierda, sino que alcance la vida eterna.',
    c: 'Escribe qué significa para ti que Jesús haya nacido.',
  },
];

/** Inserta o actualiza los 24 días (idempotente). */
export async function seedAdventDays(prisma: PrismaClient): Promise<number> {
  if (advientoData.length !== 24) {
    throw new Error(`advientoData debe tener 24 días (tiene ${advientoData.length})`);
  }
  for (const [index, d] of advientoData.entries()) {
    const day = index + 1;
    const data = {
      reference: d.r,
      verse: d.v,
      challenge: d.c,
      evidenceType: d.e,
      icon: d.i,
    };
    await prisma.adventDay.upsert({
      where: { day },
      update: data,
      create: { day, ...data },
    });
  }
  return advientoData.length;
}

/**
 * Días cuyo tipo de evidencia se FUERZA en cada arranque, aunque ya haya evidencias enviadas
 * (la salvaguarda normal no cambia el tipo de un día con evidencias).
 * TEMPORAL: el día 6 pasó de AUDIO a PHOTO el mismo 6 de diciembre el día 8 se asegura en TEXT
 * (Inmaculada Concepción) y el día 9 en PHOTO. Cuando ya no haga falta, deja este objeto vacío ({}).
 */
export const FORCED_EVIDENCE_TYPES: Partial<Record<number, EvidenceType>> = { 6: 'PHOTO', 8: 'TEXT', 9: 'PHOTO' };

export interface ForcedDayResult {
  day: number;
  type: EvidenceType;
  typeChanged: boolean;
  /** Participantes cuya evidencia de otro tipo se limpió para que puedan reenviarla. */
  cleared: { participant: string; previousType: EvidenceType | null }[];
}

/**
 * Aplica FORCED_EVIDENCE_TYPES. Para cada día forzado:
 * - pone `evidenceType` en el tipo indicado;
 * - limpia SÓLO las evidencias de ese día con otro tipo (el versículo leído se conserva) y
 *   descuenta el punto de racha que dieron, para que no se cuente dos veces al reenviarla.
 * No toca otros días, ni vidas, ni participantes. Idempotente: si ya está todo bien, no escribe.
 */
export async function enforceForcedEvidenceTypes(prisma: PrismaClient): Promise<ForcedDayResult[]> {
  const results: ForcedDayResult[] = [];
  for (const [dayKey, type] of Object.entries(FORCED_EVIDENCE_TYPES)) {
    const day = Number(dayKey);
    if (!type || !Number.isInteger(day) || day < 1 || day > advientoData.length) continue;
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.adventDay.findUnique({
        where: { day },
        select: { evidenceType: true, customizedByAdmin: true },
      });
      // Un día editado desde /admin2 manda sobre el seed: no se fuerza ni se limpia nada.
      if (!current || current.customizedByAdmin) return null;
      const typeChanged = current.evidenceType !== type;
      if (typeChanged) await tx.adventDay.update({ where: { day }, data: { evidenceType: type } });

      const mismatched = await tx.dayProgress.findMany({
        where: { day, completedAt: { not: null }, NOT: { evidenceType: type } },
        include: { participant: { select: { id: true, name: true, streak: true } } },
      });
      for (const p of mismatched) {
        await tx.dayProgress.update({
          where: { id: p.id },
          data: {
            completedAt: null,
            evidenceType: null,
            evidenceText: null,
            evidenceData: null,
            evidenceMime: null,
          },
        });
        await tx.participant.update({
          where: { id: p.participantId },
          data: { streak: Math.max(0, p.participant.streak - 1) },
        });
      }
      return {
        day,
        type,
        typeChanged,
        cleared: mismatched.map((p) => ({ participant: p.participant.name, previousType: p.evidenceType })),
      };
    });
    if (result) results.push(result);
  }
  return results;
}

/**
 * Arranque de producción con la tabla ya sembrada: sincroniza cita (`reference`), texto
 * (`verse`), reto (`challenge`), imagen (`icon`) y tipo de evidencia (`evidenceType`) de los
 * 24 días con `advientoData`. Nunca toca participantes ni progreso.
 * Protección: el `evidenceType` de un día sólo se cambia si nadie envió todavía evidencia
 * para ese día (si no, las evidencias guardadas no coincidirían con el nuevo tipo).
 * Días con `customizedByAdmin` (editados desde /admin2): no se tocan en absoluto.
 * Idempotente: sólo escribe los días que difieren.
 */
export async function syncAdventContent(prisma: PrismaClient): Promise<{
  updated: number[];
  missing: number[];
  typeChanged: number[];
  typeBlocked: number[];
  customized: number[];
}> {
  const rows = await prisma.adventDay.findMany();
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const withEvidence = new Set(
    (
      await prisma.dayProgress.findMany({
        where: { completedAt: { not: null } },
        distinct: ['day'],
        select: { day: true },
      })
    ).map((p) => p.day),
  );
  const result = {
    updated: [] as number[],
    missing: [] as number[],
    typeChanged: [] as number[],
    typeBlocked: [] as number[],
    customized: [] as number[],
  };

  for (const [index, d] of advientoData.entries()) {
    const day = index + 1;
    const row = byDay.get(day);
    if (!row) {
      await prisma.adventDay.create({
        data: {
          day,
          reference: d.r,
          verse: d.v,
          challenge: d.c,
          evidenceType: d.e,
          icon: d.i,
        },
      });
      result.missing.push(day);
      continue;
    }
    if (row.customizedByAdmin) {
      result.customized.push(day);
      continue;
    }
    const data: {
      reference: string;
      verse: string;
      challenge: string;
      icon: string;
      evidenceType?: EvidenceType;
    } = { reference: d.r, verse: d.v, challenge: d.c, icon: d.i };
    if (row.evidenceType !== d.e && !FORCED_EVIDENCE_TYPES[day]) {
      if (withEvidence.has(day)) {
        result.typeBlocked.push(day);
      } else {
        data.evidenceType = d.e;
        result.typeChanged.push(day);
      }
    }
    const changed =
      data.evidenceType !== undefined ||
      row.reference !== data.reference ||
      row.verse !== data.verse ||
      row.challenge !== data.challenge ||
      row.icon !== data.icon;
    if (!changed) continue;
    await prisma.adventDay.update({ where: { day }, data });
    result.updated.push(day);
  }
  return result;
}
