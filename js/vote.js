// The lookup and the postal application are different services. Neither opens on a timer.
const rollOpen=false;
const requestPost='https://x.com/gminoprio/status/2136577036072501479';
function rollNotice(now=new Date()){
 return argentina.format(now)<'2027-04-01'
  ? 'La consulta oficial está cerrada. La Cámara Nacional Electoral prevé publicar el padrón provisorio en abril de 2027.'
  : 'Todavía no verificamos la apertura de la consulta de 2027. Revisá los avisos de la Cámara Nacional Electoral.';
}
function rollButton(){
 button(dock,'Estado del padrón',e=>{
  const check=area?'Compará la sede con '+(area.id==='CLANG'?'Los Ángeles (CLANG)':area.city)+'.':'Revisá el consulado que figura.';
  send(e,'instructions',e.currentTarget.textContent,[
   'Esperá a que se habilite la consulta. Cuando abra, elegí «Argentinos en el exterior» en Distrito. '+check,
   'Estoy trabajando para que puedas consultar el padrón desde acá. Si querés, reposteá mi pedido para darle visibilidad.'
  ]);
 });
}
function askVotingCity(e){send(e,'place','¿Dónde voto?','¿Qué ciudad figura en tu DNI? Solo la ciudad.','vote')}
function voteResult(place,o){
 if(place.cc==='AR'){
  chosen='residentAR';tell('Si tu DNI dice Argentina, no figurás como residente en el exterior por esa dirección. Para actualizarla, volvé al inicio y elegí «No».');return;
 }
 if(!o){tell('No pude confirmar tu jurisdicción. Probá otra localidad o consultá a Cancillería. No elijas por cercanía.');return}
 const la=o.id==='CLANG';
 tell('Por tu domicilio, te corresponde '+officeName(o)+(la?' (CLANG)':'')+'.');
 tell('Esto no confirma tu inscripción. Antes de viajar, verificá dónde votás en el padrón definitivo.');
 details('¿Por qué esa sede?','La jurisdicción depende del domicilio del DNI, no de la distancia ni de dónde lo tramitaste.',la?links.juris:o.website);
}
function postalWindow(election=SITE_CONFIG.calendar.election){
 const prior=days=>new Date(Date.parse(election)-days*86400000).toISOString().slice(0,10);
 return {start:prior(150),end:prior(120)};
}
function postalGuide(now=new Date()){
 const {start,end}=postalWindow(),today=argentina.format(now);
 const range=`Del ${display.format(new Date(start))} al ${display.format(new Date(end))} (fechas estimadas).`;
 const action=today>end?'El plazo estimado ya pasó. Confirmá las fechas con la CNE.':
  `${range} ${today<start?'Cuando abra, completá':'Verificá si ya está disponible y completá'} el formulario de voto postal de la CNE.`;
 return ['Necesitás 16 años o más, figurar en el padrón del exterior y tener domicilio exterior en el DNI al menos 180 días antes de la elección.',action,
  'Si te inscribís por correo, no podés votar en persona en esa elección.'];
}
function postalButton(){button(dock,'Votar por correo',e=>send(e,'postal',e.currentTarget.textContent,postalGuide()))}
function postalReminder(){
 const {start,end}=postalWindow();
 if(argentina.format(new Date())>=start)return;
 const date=s=>s.replaceAll('-','');
 const data=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Empadronate//Guia 2027//ES','BEGIN:VEVENT',
  'UID:voto-postal-'+date(start)+'@empadronate.com','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z',
  'DTSTART;VALUE=DATE:'+date(start),'SUMMARY:Consultar voto por correo (fecha estimada)',
  'DESCRIPTION:Verificá en la CNE si abrió la inscripción.\\n',
  ' Plazo estimado hasta '+end+'. No es una inscripción.',
  'URL:'+links.faq,'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT9H','DESCRIPTION:Consultar voto postal en la CNE','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
 const a=external(dock,'Descargar recordatorio (.ics)','data:text/calendar;charset=utf-8,'+encodeURIComponent(data));
 a.removeAttribute('target');a.download='Revisar-voto-postal-2027.ics';
}
function voteControls(){
 if(stage==='voting'){
  if(chosen!=='residentAR'){
   postalButton();rollButton();
   if(!area)external(dock,'Directorio de Cancillería',links.dir);
  }
  button(dock,'Elegir otra ciudad',()=>back.click());
 }
 if(stage==='instructions'){
  if(argentina.format(new Date())>='2027-04-01')external(dock,'Avisos de la CNE',links.cne);
  external(dock,'Ver el pedido en X para repostear',requestPost);
 }
 if(stage==='postal'){
  button(dock,'¿Cómo envío mi voto?',e=>send(e,'packet',e.currentTarget.textContent,[
   '1. Marcá la Boleta Única de Papel, doblala y cerrá el sobre de resguardo con la boleta adentro.',
   '2. Completá y firmá a mano la declaración jurada de identidad. Ponela junto al sobre cerrado en el sobre de devolución.',
   '3. Cerrá el sobre de devolución y mandalo sin cargo. Tiene que llegar a la sede a más tardar el último día hábil local antes de la elección. No alcanza con despacharlo ese día.'
  ]));
  postalReminder();
 }
 if(['postal','packet'].includes(stage))external(dock,'CNE · preguntas 11 a 18',links.faq);
 if(stage==='instructions')button(dock,'Volver a la guía',()=>back.click());
}