// The lookup and the postal application are different services. Neither opens on a timer.
const rollOpen=false;
const requestPost='https://x.com/gminoprio/status/2136577036072501479';
function rollNotice(now=new Date()){
 return argentina.format(now)<'2027-04-01'
  ? pair('La consulta oficial está cerrada. La Cámara Nacional Electoral prevé publicar el padrón provisorio en abril de 2027.', 'The official lookup is closed. The National Electoral Chamber (CNE) expects to publish the provisional electoral roll in April 2027.')
  : pair('Todavía no verificamos la apertura de la consulta de 2027. Revisá los avisos de la Cámara Nacional Electoral.', 'We haven’t confirmed whether the 2027 lookup is open. Check the notices from the National Electoral Chamber (CNE).');
}
function rollButton(){
 button(dock,pair('Estado del padrón', 'Electoral roll status'),e=>{
  const checkEn=area?'Compare the office listed with '+(area.id==='CLANG'?'Los Angeles (CLANG)':cityEn(area))+'.':'Check which consulate is listed.';
  const check=area?'Compará la sede con '+(area.id==='CLANG'?'Los Ángeles (CLANG)':area.city)+'.':'Revisá el consulado que figura.';
  send(e,'instructions',labelOf(e.currentTarget),[
   pair('Esperá a que se habilite la consulta. Cuando abra, elegí «Argentinos en el exterior» en Distrito. '+check, 'Once the lookup opens, choose “Argentinos en el exterior” (Argentines abroad) under “Distrito” (district). '+checkEn),
   pair('Estoy trabajando para que puedas consultar el padrón desde acá. Si querés, reposteá mi pedido para darle visibilidad.', 'I’m working to make the electoral roll searchable here. You can repost my request to help spread the word.')
  ]);
 });
}
function askVotingCity(e){send(e,'place',pair('¿Dónde voto?', 'Where do I vote?'),pair('¿Qué ciudad figura en tu DNI? Solo la ciudad.', 'What city is on your DNI? Just the city.'),'vote')}
function voteResult(place,o){
 if(place.cc==='AR'){
  chosen='residentAR';tell(pair('Si tu DNI dice Argentina, no figurás como residente en el exterior por esa dirección. Para actualizarla, volvé al inicio y elegí «No».', 'An address in Argentina on your DNI won’t register you as living abroad. To update it, go back to the start and choose “No”.'));return;
 }
 if(!o){tell(pair('No pude confirmar tu jurisdicción. Probá otra localidad o consultá a Cancillería. No elijas por cercanía.', 'I couldn’t confirm your consular district. Try another town or contact the Foreign Ministry. Don’t choose by distance.'));return}
 const la=o.id==='CLANG';
 const code=la?' (CLANG).':'.';
 tell(pair('Por tu domicilio, te corresponde '+officeName(o)+code, 'Based on your address, your office is '+officeNameEn(o)+code));
 tell(pair('Esto no confirma tu inscripción. Antes de viajar, verificá dónde votás en el padrón definitivo.', 'This does not confirm your registration. Before travelling, check your polling place on the final electoral roll.'));
 details(pair('¿Por qué esa sede?', 'Why this office?'),pair('La jurisdicción depende del domicilio del DNI, no de la distancia ni de dónde lo tramitaste.', 'Your district depends on the address on your DNI, not on distance or where you applied.'),la?links.juris:o.website);
}
function postalWindow(election=SITE_CONFIG.calendar.election){
 const prior=days=>new Date(Date.parse(election)-days*86400000).toISOString().slice(0,10);
 return {start:prior(150),end:prior(120)};
}
function postalGuide(now){return postalCopy(now).map(local)}
function postalCopy(now=new Date()){
 const {start,end}=postalWindow(),today=argentina.format(now);
 const range=`Del ${display.format(new Date(start))} al ${display.format(new Date(end))} (fechas estimadas).`;
 const action=today>end?'El plazo estimado ya pasó. Confirmá las fechas con la CNE.':
  `${range} ${today<start?'Cuando abra, completá':'Verificá si ya está disponible y completá'} el formulario de voto postal de la CNE.`;
 const dateEn=new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'UTC'});
 const rangeEn=`${dateEn.format(new Date(start))} to ${dateEn.format(new Date(end))} (estimated dates).`;
 const actionEn=today>end?'The estimated deadline has passed. Confirm the dates with the CNE.':
  `${rangeEn} ${today<start?'When registration opens, complete':'Check whether registration is open and complete'} the CNE postal voting form.`;
 return [pair('Necesitás 16 años o más, figurar en el padrón del exterior y tener domicilio exterior en el DNI al menos 180 días antes de la elección.', 'You must be at least 16, be on the overseas electoral roll and have an address abroad on your DNI at least 180 days before the election.'),pair(action,actionEn),
  pair('Si te inscribís por correo, no podés votar en persona en esa elección.', 'If you register to vote by mail, you cannot vote in person in that election.')];
}
function postalButton(){button(dock,pair('Votar por correo', 'Vote by mail'),e=>send(e,'postal',labelOf(e.currentTarget),postalCopy()))}
function postalReminder(){
 const {start,end}=postalWindow();
 if(argentina.format(new Date())>=start)return;
 const date=s=>s.replaceAll('-','');
 const data=en=>['BEGIN:VCALENDAR','VERSION:2.0',en?'PRODID:-//Empadronate//Guide 2027//EN':'PRODID:-//Empadronate//Guia 2027//ES','BEGIN:VEVENT',
  'UID:voto-postal-'+date(start)+'@empadronate.com','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z',
  'DTSTART;VALUE=DATE:'+date(start),en?'SUMMARY:Check postal voting (estimated date)':'SUMMARY:Consultar voto por correo (fecha estimada)',
  en?'DESCRIPTION:Check whether CNE registration is open.\\n':'DESCRIPTION:Verificá en la CNE si abrió la inscripción.\\n',
  en?' Estimated deadline: '+end+'. This is not registration.':' Plazo estimado hasta '+end+'. No es una inscripción.',
  'URL:'+links.faq,'BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:PT9H',en?'DESCRIPTION:Check postal voting with the CNE':'DESCRIPTION:Consultar voto postal en la CNE','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
 const calendar=en=>'data:text/calendar;charset=utf-8,'+encodeURIComponent(data(en));
 const a=external(dock,pair('Descargar recordatorio (.ics)', 'Download reminder (.ics)'),pair(calendar(false),calendar(true)));
 a.removeAttribute('target');bind(a,pair('Revisar-voto-postal-2027.ics','Check-postal-voting-2027.ics'),'download');
}
function voteControls(){
 if(stage==='voting'){
  if(chosen!=='residentAR'){
   postalButton();rollButton();
   if(!area)external(dock,pair('Directorio de Cancillería', 'Foreign Ministry directory'),links.dir);
  }
  button(dock,pair('Elegir otra ciudad', 'Choose another city'),()=>back.click());
 }
 if(stage==='instructions'){
  if(argentina.format(new Date())>='2027-04-01')external(dock,pair('Avisos de la CNE', 'CNE notices'),links.cne);
  external(dock,pair('Ver el pedido en X para repostear', 'View and repost the request on X'),requestPost);
 }
 if(stage==='postal'){
  button(dock,pair('¿Cómo envío mi voto?', 'How do I mail my ballot?'),e=>send(e,'packet',labelOf(e.currentTarget),[
   pair('1. Marcá la Boleta Única de Papel, doblala y cerrá el sobre de resguardo con la boleta adentro.', '1. Mark the paper ballot (Boleta Única de Papel), fold it and seal it in the secrecy envelope.'),
   pair('2. Completá y firmá a mano la declaración jurada de identidad. Ponela junto al sobre cerrado en el sobre de devolución.', '2. Fill in and sign the identity declaration by hand. Put it in the return envelope together with the sealed secrecy envelope.'),
   pair('3. Cerrá el sobre de devolución y mandalo sin cargo. Tiene que llegar a la sede a más tardar el último día hábil local antes de la elección. No alcanza con despacharlo ese día.', '3. Seal the return envelope and mail it free of charge. It must reach the office by the last local business day before the election. Mailing it that day is not enough.')
  ]));
  postalReminder();
 }
 if(['postal','packet'].includes(stage))external(dock,pair('CNE · preguntas 11 a 18', 'CNE · questions 11–18'),links.faq);
 if(stage==='instructions')button(dock,pair('Volver a la guía', 'Back to the guide'),()=>back.click());
}