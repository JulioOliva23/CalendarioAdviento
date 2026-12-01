import { EvidenceType, PrismaClient } from '@prisma/client';

/**
 * Datos editables del calendario (equivalente a `advientoData`).
 * r = cita, v = versículo, c = reto, e = tipo de evidencia, i = imagen de la ventana
 * (ruta pública del frontend: frontend/public/days/<día>.png se sirve como /days/<día>.png).
 * Los versículos y retos son de ejemplo (Reina-Valera 1909, dominio público):
 * reemplázalos por los definitivos y vuelve a ejecutar `npm run db:seed`.
 */
/** Ruta pública de la imagen de cada ventana. */
export const dayImage = (day: number) => `/days/${day}.png`;

export const advientoData: { r: string; v: string; c: string; e: EvidenceType; i: string }[] = [
  { i: dayImage(1), e: 'PHOTO', r: 'Isaías 9:2', v: 'El pueblo que andaba en tinieblas vió gran luz.', c: 'Decora un rincón de tu casa con una luz y comparte una foto.' },
  { i: dayImage(2), e: 'TEXT', r: 'Lucas 1:38', v: 'He aquí la criada del Señor; hágase á mí conforme á tu palabra.', c: 'Escribe una cosa que quieras poner en manos de Dios esta Navidad.' },
  { i: dayImage(3), e: 'PHOTO', r: 'Santiago 1:17', v: 'Toda buena dádiva y todo don perfecto es de lo alto.', c: 'Prepara un pequeño detalle para alguien de tu familia y tómale foto.' },
  { i: dayImage(4), e: 'AUDIO', r: 'Filipenses 4:6', v: 'Sean notorias vuestras peticiones delante de Dios en toda oración y ruego.', c: 'Graba una oración breve por tu familia.' },
  { i: dayImage(5), e: 'PHOTO', r: 'Juan 8:12', v: 'Yo soy la luz del mundo: el que me sigue, no andará en tinieblas.', c: 'Enciende una vela en familia y comparte la foto.' },
  { i: dayImage(6), e: 'AUDIO', r: 'Salmos 96:1', v: 'Cantad á Jehová canción nueva; cantad á Jehová, toda la tierra.', c: 'Graba un fragmento de tu villancico favorito.' },
  { i: dayImage(7), e: 'TEXT', r: 'Zacarías 9:9', v: 'He aquí, tu rey vendrá á ti, justo y salvador, humilde.', c: 'Escribe un acto de humildad que puedas practicar hoy.' },
  { i: dayImage(8), e: 'TEXT', r: 'Lucas 2:10', v: 'No temáis; porque he aquí os doy nuevas de gran gozo.', c: 'Escribe una buena noticia que quieras compartir con alguien.' },
  { i: dayImage(9), e: 'PHOTO', r: 'Mateo 1:21', v: 'Y parirá un hijo, y llamarás su nombre JESÚS.', c: 'Toma una foto con tu familia o con alguien a quien quieras.' },
  { i: dayImage(10), e: 'PHOTO', r: 'Mateo 2:10', v: 'Y vista la estrella, se regocijaron con muy grande gozo.', c: 'Haz una estrella de papel y comparte una foto.' },
  { i: dayImage(11), e: 'TEXT', r: 'Salmos 119:105', v: 'Lámpara es á mis pies tu palabra, y lumbrera á mi camino.', c: 'Escribe con tus palabras qué te enseña el versículo de hoy.' },
  { i: dayImage(12), e: 'AUDIO', r: 'Juan 14:27', v: 'La paz os dejo, mi paz os doy.', c: 'Graba un mensaje de paz para alguien con quien quieras reconciliarte.' },
  { i: dayImage(13), e: 'TEXT', r: 'Juan 6:35', v: 'Yo soy el pan de vida: el que á mí viene, nunca tendrá hambre.', c: 'Escribe cómo puedes compartir tu mesa con alguien esta semana.' },
  { i: dayImage(14), e: 'PHOTO', r: 'Efesios 2:10', v: 'Porque somos hechura suya, criados en Cristo Jesús para buenas obras.', c: 'Elabora un adorno hecho a mano y comparte la foto.' },
  { i: dayImage(15), e: 'PHOTO', r: 'Lucas 2:7', v: 'Y le envolvió en pañales, y acostóle en un pesebre.', c: 'Arma o visita un pesebre y toma una foto.' },
  { i: dayImage(16), e: 'TEXT', r: 'Mateo 2:11', v: 'Y postrándose, le adoraron; y abriendo sus tesoros, le ofrecieron dones.', c: 'Escribe qué regalo le ofrecerías hoy a Jesús.' },
  { i: dayImage(17), e: 'TEXT', r: 'Isaías 1:18', v: 'Si vuestros pecados fueren como la grana, como la nieve serán emblanquecidos.', c: 'Escribe algo que quieras dejar atrás este año.' },
  { i: dayImage(18), e: 'AUDIO', r: 'Juan 10:11', v: 'Yo soy el buen pastor: el buen pastor su vida da por las ovejas.', c: 'Graba un agradecimiento para alguien que te cuida.' },
  { i: dayImage(19), e: 'TEXT', r: 'Salmos 91:11', v: 'Pues que á sus ángeles mandará cerca de ti, que te guarden en todos tus caminos.', c: 'Escribe sobre una ocasión en que te sentiste protegido.' },
  { i: dayImage(20), e: 'TEXT', r: 'Juan 3:16', v: 'Porque de tal manera amó Dios al mundo, que ha dado á su Hijo unigénito.', c: 'Escribe a quién quieres mostrarle el amor de Dios esta Navidad y cómo.' },
  { i: dayImage(21), e: 'PHOTO', r: 'Hebreos 10:25', v: 'No dejando nuestra congregación, como algunos tienen por costumbre.', c: 'Comparte una foto de tu comunidad o tu iglesia.' },
  { i: dayImage(22), e: 'PHOTO', r: 'Hechos 20:35', v: 'Más bienaventurada cosa es dar que recibir.', c: 'Envuelve un regalo para alguien que lo necesite y toma una foto.' },
  { i: dayImage(23), e: 'AUDIO', r: '1 Juan 4:19', v: 'Nosotros le amamos á él, porque él nos amó primero.', c: 'Graba un mensaje de cariño para tu familia.' },
  { i: dayImage(24), e: 'TEXT', r: 'Lucas 2:11', v: 'Que os ha nacido hoy, en la ciudad de David, un Salvador, que es CRISTO el Señor.', c: 'Escribe qué significa para ti que Jesús haya nacido.' },
];

/** Inserta o actualiza los 24 días (idempotente). */
export async function seedAdventDays(prisma: PrismaClient): Promise<number> {
  if (advientoData.length !== 24) {
    throw new Error(`advientoData debe tener 24 días (tiene ${advientoData.length})`);
  }
  for (const [index, d] of advientoData.entries()) {
    const day = index + 1;
    const data = { reference: d.r, verse: d.v, challenge: d.c, evidenceType: d.e, icon: d.i };
    await prisma.adventDay.upsert({ where: { day }, update: data, create: { day, ...data } });
  }
  return advientoData.length;
}

/**
 * Arranque de producción con la tabla ya sembrada: sincroniza SÓLO el campo `icon`
 * de los 24 días (no toca versículos, retos, participantes ni progreso).
 * Es idempotente: sólo escribe los días cuyo valor cambió.
 */
export async function syncAdventIcons(prisma: PrismaClient): Promise<number> {
  const current = await prisma.adventDay.findMany({ select: { day: true, icon: true } });
  let updated = 0;
  for (const row of current) {
    const wanted = advientoData[row.day - 1]?.i;
    if (!wanted || row.icon === wanted) continue;
    await prisma.adventDay.update({ where: { day: row.day }, data: { icon: wanted } });
    updated++;
  }
  return updated;
}
