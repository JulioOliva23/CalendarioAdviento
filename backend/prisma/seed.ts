import { EvidenceType, PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Datos editables del calendario (equivalente a `advientoData`).
 * r = cita, v = versículo, c = reto, e = tipo de evidencia, i = ícono.
 * Los versículos y retos son de ejemplo (Reina-Valera 1909, dominio público):
 * reemplázalos por los definitivos y vuelve a ejecutar `npm run db:seed`.
 */
const advientoData: { r: string; v: string; c: string; e: EvidenceType; i: string }[] = [
  { i: '🎄', e: 'PHOTO', r: 'Isaías 9:2', v: 'El pueblo que andaba en tinieblas vió gran luz.', c: 'Decora un rincón de tu casa con una luz y comparte una foto.' },
  { i: '🙏', e: 'TEXT', r: 'Lucas 1:38', v: 'He aquí la criada del Señor; hágase á mí conforme á tu palabra.', c: 'Escribe una cosa que quieras poner en manos de Dios esta Navidad.' },
  { i: '🧦', e: 'PHOTO', r: 'Santiago 1:17', v: 'Toda buena dádiva y todo don perfecto es de lo alto.', c: 'Prepara un pequeño detalle para alguien de tu familia y tómale foto.' },
  { i: '📿', e: 'AUDIO', r: 'Filipenses 4:6', v: 'Sean notorias vuestras peticiones delante de Dios en toda oración y ruego.', c: 'Graba una oración breve por tu familia.' },
  { i: '🕯️', e: 'PHOTO', r: 'Juan 8:12', v: 'Yo soy la luz del mundo: el que me sigue, no andará en tinieblas.', c: 'Enciende una vela en familia y comparte la foto.' },
  { i: '🔔', e: 'AUDIO', r: 'Salmos 96:1', v: 'Cantad á Jehová canción nueva; cantad á Jehová, toda la tierra.', c: 'Graba un fragmento de tu villancico favorito.' },
  { i: '🫏', e: 'TEXT', r: 'Zacarías 9:9', v: 'He aquí, tu rey vendrá á ti, justo y salvador, humilde.', c: 'Escribe un acto de humildad que puedas practicar hoy.' },
  { i: '👼', e: 'TEXT', r: 'Lucas 2:10', v: 'No temáis; porque he aquí os doy nuevas de gran gozo.', c: 'Escribe una buena noticia que quieras compartir con alguien.' },
  { i: '👪', e: 'PHOTO', r: 'Mateo 1:21', v: 'Y parirá un hijo, y llamarás su nombre JESÚS.', c: 'Toma una foto con tu familia o con alguien a quien quieras.' },
  { i: '⭐', e: 'PHOTO', r: 'Mateo 2:10', v: 'Y vista la estrella, se regocijaron con muy grande gozo.', c: 'Haz una estrella de papel y comparte una foto.' },
  { i: '📖', e: 'TEXT', r: 'Salmos 119:105', v: 'Lámpara es á mis pies tu palabra, y lumbrera á mi camino.', c: 'Escribe con tus palabras qué te enseña el versículo de hoy.' },
  { i: '🕊️', e: 'AUDIO', r: 'Juan 14:27', v: 'La paz os dejo, mi paz os doy.', c: 'Graba un mensaje de paz para alguien con quien quieras reconciliarte.' },
  { i: '🍷', e: 'TEXT', r: 'Juan 6:35', v: 'Yo soy el pan de vida: el que á mí viene, nunca tendrá hambre.', c: 'Escribe cómo puedes compartir tu mesa con alguien esta semana.' },
  { i: '🔮', e: 'PHOTO', r: 'Efesios 2:10', v: 'Porque somos hechura suya, criados en Cristo Jesús para buenas obras.', c: 'Elabora un adorno hecho a mano y comparte la foto.' },
  { i: '🌾', e: 'PHOTO', r: 'Lucas 2:7', v: 'Y le envolvió en pañales, y acostóle en un pesebre.', c: 'Arma o visita un pesebre y toma una foto.' },
  { i: '👑', e: 'TEXT', r: 'Mateo 2:11', v: 'Y postrándose, le adoraron; y abriendo sus tesoros, le ofrecieron dones.', c: 'Escribe qué regalo le ofrecerías hoy a Jesús.' },
  { i: '❄️', e: 'TEXT', r: 'Isaías 1:18', v: 'Si vuestros pecados fueren como la grana, como la nieve serán emblanquecidos.', c: 'Escribe algo que quieras dejar atrás este año.' },
  { i: '🐑', e: 'AUDIO', r: 'Juan 10:11', v: 'Yo soy el buen pastor: el buen pastor su vida da por las ovejas.', c: 'Graba un agradecimiento para alguien que te cuida.' },
  { i: '🪽', e: 'TEXT', r: 'Salmos 91:11', v: 'Pues que á sus ángeles mandará cerca de ti, que te guarden en todos tus caminos.', c: 'Escribe sobre una ocasión en que te sentiste protegido.' },
  { i: '✝️', e: 'TEXT', r: 'Juan 3:16', v: 'Porque de tal manera amó Dios al mundo, que ha dado á su Hijo unigénito.', c: 'Escribe a quién quieres mostrarle el amor de Dios esta Navidad y cómo.' },
  { i: '⛪', e: 'PHOTO', r: 'Hebreos 10:25', v: 'No dejando nuestra congregación, como algunos tienen por costumbre.', c: 'Comparte una foto de tu comunidad o tu iglesia.' },
  { i: '🎁', e: 'PHOTO', r: 'Hechos 20:35', v: 'Más bienaventurada cosa es dar que recibir.', c: 'Envuelve un regalo para alguien que lo necesite y toma una foto.' },
  { i: '💜', e: 'AUDIO', r: '1 Juan 4:19', v: 'Nosotros le amamos á él, porque él nos amó primero.', c: 'Graba un mensaje de cariño para tu familia.' },
  { i: '👶', e: 'TEXT', r: 'Lucas 2:11', v: 'Que os ha nacido hoy, en la ciudad de David, un Salvador, que es CRISTO el Señor.', c: 'Escribe qué significa para ti que Jesús haya nacido.' },
];

async function main() {
  if (advientoData.length !== 24) {
    throw new Error(`advientoData debe tener 24 días (tiene ${advientoData.length})`);
  }
  for (const [index, d] of advientoData.entries()) {
    const day = index + 1;
    const data = { reference: d.r, verse: d.v, challenge: d.c, evidenceType: d.e, icon: d.i };
    await prisma.adventDay.upsert({ where: { day }, update: data, create: { day, ...data } });
  }
  console.log(`✔ ${advientoData.length} días del calendario sembrados`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
