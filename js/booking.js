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
// Keep the module's plain Spanish API for callers outside the interactive guide.
export function guide(status, office, phase = 'before', t = es => es) {
  const cne = link(t('Voto en el exterior · CNE', 'Voting abroad · CNE'),links.ext);
  const padron = link(t('Consultar el padrón', 'Check the electoral roll'),links.padron);
  // Guidance, never an assertion of individual eligibility, registration or availability.
  if (!status) return null;
  if (phase === 'ended') return {
    title:t('Revisá la información electoral vigente', 'Check the latest election information'), text:t('Ya pasó la fecha de referencia de esta guía para 2027.', 'The reference date for this 2027 guide has passed.'),
    steps:[], primary:link(t('Cámara Nacional Electoral', 'National Electoral Chamber (CNE)'),links.cne), secondary:padron,
  };
  if (status === 'transit') return {
    title:t('Estar de viaje no te habilita a votar en un consulado', 'Travelling abroad doesn’t make you eligible to vote at a consulate'),
    text:t('Si vivís en Argentina y solo estás de paso, no cambies el domicilio del DNI por el viaje.', 'If you live in Argentina and are just visiting, don’t change your DNI address for the trip.'),
    steps:['Consultá dónde figurás en el padrón. Si tenés que justificar la ausencia, hacelo dentro de los 60 días posteriores a la elección con comprobantes de que estabas fuera del país.'],
    primary:cne, secondary:link(t('Registro de infractores', 'Register of voting violations'),links.transit),
  };
  if (status === 'abroad_same' || status === 'unknown') return {
    title:status === 'unknown' ? t('Mirá el domicilio de tu DNI', 'Check the address on your DNI') : t('No necesitás turno por domicilio', 'You don’t need an appointment to update your address'),
    text:status === 'unknown'
      ? t('Si no es donde vivís, volvé y elegí «No». Si está actualizado, consultá el padrón.', 'If it’s not where you live, go back and choose “No”. If it’s current, check the electoral roll.')
      : t('Si cumplís los requisitos, la incorporación es automática. Confirmá tu sede en el padrón cuando la CNE habilite la consulta de 2027.', 'Registration is automatic if you qualify. Confirm your polling place when the CNE opens the 2027 electoral roll lookup.'),
    steps:['En Distrito, elegí «Argentinos en el exterior».','Para votar por correo, además tenés que inscribirte ante la CNE.'],
    primary:padron, secondary:link(t('Errores u omisiones · CNE', 'Errors or omissions · CNE'),links.reclamos),
  };
  if (!['abroad_old','argentina'].includes(status)) return null;
  const text = phase==='before'
    ? t('Pedí un nuevo DNI. Para el padrón cuenta el cambio registrado, no la fecha del turno.', 'Request a new DNI. What counts for the electoral roll is the registered change, not the appointment date.')
    : t('Llegó o pasó la fecha de referencia. Actualizar el DNI ahora no garantiza que entres en el padrón de 2027. Consultá tu situación con la CNE.', 'The reference date is today or has passed. Updating your DNI now doesn’t guarantee inclusion on the 2027 electoral roll. Check with the CNE.');
  if (!office) return {
    title:t('Buscá la sede que corresponde a tu domicilio', 'Find the office for your address'), text,
    steps:['Usá la ciudad y el estado donde vivís, no tu ubicación de paso. Si no podemos identificar la jurisdicción, confirmala en Cancillería antes de viajar.'],
    primary:link(t('Buscar mi sede', 'Find my office'),'#buscador'), secondary:link(t('Directorio de Cancillería', 'Foreign Ministry directory'),links.dir),
  };
  const route=Object.hasOwn(routes,office.id) ? routes[office.id] : null;
  if (route) {
    const label={direct:t('Pedir turno oficial', 'Book an official appointment'),portal:t('Ver turnos en la sede', 'View available appointments'),
      email:t('Ver cómo pedir turno por correo', 'How to book by email'),instructions:t('Ver instrucciones de la sede', 'View consular instructions')}[route.kind];
    return { title:office.name, text,
      steps:[route.note || 'Revisá los requisitos de DNI de la sede. Confirmá cómo pedir turno antes de ir.',
        'El trámite es presencial. Después, comprobá que el cambio figure en el padrón.'],
      primary:link(label,route.booking || route.source),
      secondary:route.booking ? link(t('Instrucciones de la sede', 'Consular instructions'),route.source)
        : route.details ? link(t('Requisitos del DNI', 'DNI requirements'),route.details) : link(t('Ficha de la sede', 'Office details'),office.website),
    };
  }
  if (office.id !== 'CLANG') return {
    title:office.name, text,
    steps:['Confirmá en la ficha oficial dónde se tramita el DNI, cómo pedir turno y qué llevar. No verificamos la turnera de esta sede.',
      'El trámite es personal y presencial. La asignación del turno es gratuita; el nuevo DNI tiene costo. Después, verificá el padrón.'],
    primary:link(t('Ver ficha en Cancillería', 'View Foreign Ministry listing'),office.website), secondary:link(t('Requisitos generales', 'General requirements'),links.generic),
  };
  return {
    title:'Cambio de domicilio en Los Ángeles', text,
    steps:[
      'Pedí un turno por persona. Es gratis y presencial.',
      'Llevá la precarga impresa y completa, DNI, partida de nacimiento y comprobante de domicilio.',
      'El DNI cuesta USD 15 más recargo. Podés pedir el envío a San Francisco.',
    ], primary:link(t('Pedir turno en Los Ángeles', 'Book in Los Angeles'),links.turnos), secondary:link(t('Requisitos y acceso alternativo', 'Requirements and alternative access'),links.dni),
  };
}