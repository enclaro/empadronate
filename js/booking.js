import { SITE_CONFIG } from './config.js';
import { routes } from './routes.js';

const argentina = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Argentina/Buenos_Aires' });
const display = new Intl.DateTimeFormat('es-AR',{ dateStyle:'long', timeZone:'UTC' });
export function countdown(now = new Date(), calendar = SITE_CONFIG.calendar) {
  const { status, confirmation, election, cutoff } = calendar;
  if (status !== 'projected' && !(status === 'confirmed' && /^https:\/\/(www\.)?(electoral|argentina|boletinoficial)\.gob\.ar\//.test(confirmation))) {
    throw new Error('Falta la fuente oficial del cronograma');
  }
  const today = argentina.format(now);
  const delta = (Date.parse(cutoff) - Date.parse(today)) / 86400000;
  const phase = today > election ? 'ended' : delta < 0 ? 'past' : delta === 0 ? 'today' : 'before';
  const label = status === 'projected' ? 'Fecha estimada' : 'Fecha confirmada';
  return { phase, status, label, days: Math.max(0, delta),
    ordinaryCutoff: calendar.ordinaryCutoff && display.format(new Date(calendar.ordinaryCutoff)),
    cutoff: display.format(new Date(cutoff)), election: display.format(new Date(election)) };
}
const links = SITE_CONFIG.officialLinks;
const link = (label,url) => ({label,url});
const cne = link('Voto en el exterior · CNE',links.ext);
const padron = link('Consultar el padrón',links.padron);
// Guidance, never an assertion of individual eligibility, registration or availability.
export function guide(status, office, phase = 'before') {
  if (!status) return null;
  if (phase === 'ended') return {
    title:'Revisá la información electoral vigente', text:'Ya pasó la fecha de referencia de esta guía para 2027.',
    steps:[], primary:link('Cámara Nacional Electoral',links.cne), secondary:padron,
  };
  if (status === 'transit') return {
    title:'Estar de viaje no te habilita a votar en un consulado',
    text:'Si vivís en Argentina y solo estás de paso, no cambies el domicilio del DNI por el viaje.',
    steps:['Consultá dónde figurás en el padrón. Si tenés que justificar la ausencia, hacelo dentro de los 60 días posteriores a la elección con comprobantes de que estabas fuera del país.'],
    primary:cne, secondary:link('Registro de infractores',links.transit),
  };
  if (status === 'abroad_same' || status === 'unknown') return {
    title:status === 'unknown' ? 'Mirá el domicilio de tu DNI' : 'No necesitás turno por domicilio',
    text:status === 'unknown'
      ? 'Si no es donde vivís, volvé y elegí «No». Si está actualizado, consultá el padrón.'
      : 'Si cumplís los requisitos, la incorporación es automática. Confirmá tu sede en el padrón cuando la CNE habilite la consulta de 2027.',
    steps:['En Distrito, elegí «Argentinos en el exterior».','Para votar por correo, además tenés que inscribirte ante la CNE.'],
    primary:padron, secondary:link('Errores u omisiones · CNE',links.reclamos),
  };
  if (!['abroad_old','argentina'].includes(status)) return null;
  const text = phase==='before'
    ? 'Pedí un nuevo DNI. Para el padrón cuenta el cambio registrado, no la fecha del turno.'
    : 'Llegó o pasó la fecha de referencia. Actualizar el DNI ahora no garantiza que entres en el padrón de 2027. Consultá tu situación con la CNE.';
  if (!office) return {
    title:'Buscá la sede que corresponde a tu domicilio', text,
    steps:['Usá la ciudad y el estado donde vivís, no tu ubicación de paso. Si no podemos identificar la jurisdicción, confirmala en Cancillería antes de viajar.'],
    primary:link('Buscar mi sede','#buscador'), secondary:link('Directorio de Cancillería',links.dir),
  };
  const route=Object.hasOwn(routes,office.id) ? routes[office.id] : null;
  if (route) {
    const label={direct:'Pedir turno oficial',portal:'Ver turnos en la sede',
      email:'Ver cómo pedir turno por correo',instructions:'Ver instrucciones de la sede'}[route.kind];
    return { title:office.name, text,
      steps:[route.note || 'Revisá los requisitos de DNI de la sede. Confirmá cómo pedir turno antes de ir.',
        'El trámite es presencial. Después, comprobá que el cambio figure en el padrón.'],
      primary:link(label,route.booking || route.source),
      secondary:route.booking ? link('Instrucciones de la sede',route.source)
        : route.details ? link('Requisitos del DNI',route.details) : link('Ficha de la sede',office.website),
    };
  }
  if (office.id !== 'CLANG') return {
    title:office.name, text,
    steps:['Confirmá en la ficha oficial dónde se tramita el DNI, cómo pedir turno y qué llevar. No verificamos la turnera de esta sede.',
      'El trámite es personal y presencial. La asignación del turno es gratuita; el nuevo DNI tiene costo. Después, verificá el padrón.'],
    primary:link('Ver ficha en Cancillería',office.website), secondary:link('Requisitos generales',links.generic),
  };
  return {
    title:'Cambio de domicilio en Los Ángeles', text,
    steps:[
      'Pedí un turno por persona. Es gratis y presencial.',
      'Llevá la precarga impresa y completa, DNI, partida de nacimiento y comprobante de domicilio.',
      'El DNI cuesta USD 15 más recargo. Podés pedir el envío a San Francisco.',
    ], primary:link('Pedir turno en Los Ángeles',links.turnos), secondary:link('Requisitos y acceso alternativo',links.dni),
  };
}