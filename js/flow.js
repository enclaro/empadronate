function answer(e,key){
 if(busy)return;
 const word=labelOf(e.currentTarget),phase=countdown().phase;
 const decision=key==='unknown'&&phase!=='ended';
 const page=decision?'check':key==='argentina'&&phase!=='ended'?'place':'advice';
 const info=guide(key==='later'?'unknown':key,null,phase,pair);
 let reply=page==='place'?pair('¿En qué ciudad vivís?', 'What city do you live in?'):decision?null:pair(info.title.es+'. '+info.text.es,info.title.en+'. '+info.text.en);
 if(key==='later'&&phase!=='ended')reply=pair('Cuando tengas el DNI, seguí acá para revisar el domicilio. '+rollNotice().es, 'Come back when you have your DNI to check your address. '+rollNotice().en);
 if(key==='abroad_same'&&phase!=='ended')reply=pair('Si cumplís los requisitos y registraste el domicilio a tiempo, el alta es automática, incluso si hiciste el DNI en Argentina.', 'If you qualify and registered your address in time, you’re added automatically, even if you got your DNI in Argentina.');
 if(key==='abroad_same'&&phase!=='ended')reply=[reply,rollNotice()];
 send(e,page,word,reply,key);
}
function follow(text,key){button(dock,text,e=>answer(e,key))}
function locationAgain(){button(dock,pair('Elegir otra ciudad', 'Choose another city'),e=>{if(busy)return;send(e,'place',pair('Quiero elegir otra ciudad', 'I want to choose another city'),pair('¿En qué ciudad vivís?', 'What city do you live in?'),'argentina')})}

const publicCopy=s=>s.replaceAll('de la sede','de la oficina consular').replaceAll('en la sede','en el portal oficial').replaceAll('esta sede','esta oficina').replaceAll('la sede','la oficina consular').replaceAll('La sede','La oficina consular');
const instructionsEn=/*NOTES*/{};
const checkedContacts=/*CONTACTS*/{};
const inquiryOnly=/*INQUIRIES*/{};
const mailRequirements=/*REQS*/{};
// The directory's English column sometimes repeats the Spanish name.
const officeCitiesEn={
 CGEST:'Istanbul',CMEXI:'Mexico City',EMEXI:'Mexico City',CPABL:'São Paulo',CSBAH:'Salvador',
 EARAB:'Riyadh',ECUBA:'Havana',EIRAN:'Tehran',ESERB:'Belgrade',ETUNE:'Tunis',EASIR:'Damascus',
 EBANG:'Dhaka',EEGIP:'Cairo',EGUAT:'Guatemala City',EKUWA:'Kuwait City',EPNMA:'Panama City',
 ERUMA:'Bucharest',ETRIA:'Vienna',EUCRA:'Kyiv',CURUG:'Uruguaiana'
};
function cityEn(o){return officeCitiesEn[o.id]||o.cityEn||o.city}
function officeNameEn(o){
 return (o.type==='Embajada'?'the consular section of the Argentine Embassy in ':'the Argentine Consulate in ')+cityEn(o);
}
function officeName(o){
 return (o.type==='Embajada'?'la sección consular de la Embajada Argentina en ':'el Consulado argentino en ')+(o.id==='CLANG'?'Los Ángeles':o.city);
}
function inquiry(o){
 const booking=routes[o.id]?.kind==='email'&&!!checkedContacts[o.id];
 const address=booking?checkedContacts[o.id]:!routes[o.id]?inquiryOnly[o.id]:null;
 const subject=(booking?'Solicitud de turno':'Consulta')+' - Cambio de domicilio en el DNI - '+o.city+(o.id==='CSIGO'?' - [apellido]':'');
 const ask=booking?'Quisiera solicitar el próximo turno disponible para actualizar el domicilio de mi DNI argentino. ¿Me podrían confirmar la fecha, el horario, la documentación que debo llevar y cómo se abona el trámite?':'Quisiera actualizar el domicilio de mi DNI argentino. ¿Me podrían confirmar si realizan el trámite, cómo se pide turno y qué documentación necesito?';
 const extra=o.id==='CSIGO'?['Nombre y apellido: [completar]','DNI: [completar]','Ciudad: [completar]','Celular: [completar]','']:[];
 const body=['Buen día,','',`Me comunico con ${officeName(o)}. ${ask}`,'',...extra,'Muchas gracias por su ayuda.','Saludos,','[Nombre y apellido]'].join('\r\n');
 const subjectEn=(booking?'Appointment request':'Inquiry')+' - Address change on my DNI - '+cityEn(o)+(o.id==='CSIGO'?' - [surname]':'');
 const askEn=booking?'I would like to request the next available appointment to update the address on my Argentine DNI. Could you confirm the date, time, required documents and how to pay the fee?':'I would like to update the address on my Argentine DNI. Could you confirm whether you offer this service, how to book an appointment and which documents I need?';
 const extraEn=o.id==='CSIGO'?['Full name: [fill in]','DNI: [fill in]','City: [fill in]','Mobile: [fill in]','']:[];
 const bodyEn=['Hello,','',`I am writing to ${officeNameEn(o)}. ${askEn}`,'',...extraEn,'Thank you for your help.','Kind regards,','[Full name]'].join('\r\n');
 const mailto=(s,b)=>'mailto:'+address+'?subject='+encodeURIComponent(s)+'&body='+encodeURIComponent(b);
 const href=address?pair(mailto(subject,body),mailto(subjectEn,bodyEn)):null;
 return {booking,href,preview:pair((address?'Para: '+address+'\n':'')+'Asunto: '+subject+'\n\n'+body,
  (address?'To: '+address+'\n':'')+'Subject: '+subjectEn+'\n\n'+bodyEn)};
}
function askOffice(e){send(e,'draft',labelOf(e.currentTarget),inquiry(area).preview);thread.lastElementChild.classList.add('draft')}
function foreignResult(o,distance){
 const info=guide('argentina',o,countdown().phase,pair),msg=inquiry(o);
 tell(pair('Te corresponde '+officeName(o)+'.', 'Your address falls under '+officeNameEn(o)+'.'));
 if(countdown().phase!=='before')tell(info.text);
 if(msg.booking){
  tell(pair(mailRequirements[o.id]+(o.id==='CRECI'?' Prevé al menos dos visitas: trámite y retiro.':''),instructionsEn[o.id]));
  tell(pair('Revisá el borrador antes de enviarlo. No reserva turno.', 'Review the draft before sending. It doesn’t book an appointment.'));
 }else if(!routes[o.id]||routes[o.id].kind==='email'){
  tell(msg.href?pair('Este correo es para consultas. Preguntá cómo pedir turno antes de viajar.', 'This email is for inquiries only. Ask how to book before travelling.'):pair('No verificamos un correo para turnos. Confirmá el canal oficial antes de enviar datos.', 'We haven’t verified a booking email. Confirm the official contact method before sending any information.'));
 }else tell(pair(publicCopy(info.steps[0]),instructionsEn[o.id] || 'Check the consular office’s DNI requirements and confirm how to book before you go.'));
 details(pair('Jurisdicción y requisitos', 'Consular district and requirements'),pair('El cambio es presencial. Para el padrón cuenta el domicilio registrado, no el turno.'+distance.es, 'Apply in person. The electoral roll uses your registered address, not your appointment date.'+distance.en),routes[o.id]?.source||o.website);
}
function foreignControls(){
 const info=guide('argentina',area,countdown().phase,pair),msg=inquiry(area);
 if(msg.href)external(dock,msg.booking?pair('Pedir turno por email', 'Request an appointment by email'):pair('Consultar por email', 'Ask by email'),msg.href,'gold');
 external(dock,msg.href?pair('Ver fuente oficial', 'View official source'):pair(publicCopy(info.primary.label.es),info.primary.label.en),info.primary.url,msg.href?'secondary':'gold');
 if(!routes[area.id]||routes[area.id].kind==='email')button(dock,pair('Ver texto para copiar', 'View text to copy'),askOffice);
 else if(info.secondary)external(dock,pair(publicCopy(info.secondary.label.es),info.secondary.label.en),info.secondary.url);
}
// Do not scroll past the first instruction on short mobile screens.
function keepReplyVisible(){
 if(!['postal','packet','draft','foreign','local','voting','instructions','advice'].includes(stage))return;
 const reply=[...thread.querySelectorAll('.mine')].at(-1)?.nextElementSibling;
 if(reply){
  const delta=reply.getBoundingClientRect().top-chat.getBoundingClientRect().top-10;
  if(delta<0)chat.scrollTop+=delta;
 }
}
function domicilioDetails(){
 const previous=historyStack.at(-1);
 const old=thread.querySelector('details[data-domicilio]');
 // Back restores a child count. Drop the city disclosure from that count before moving it.
 if(old&&previous?.page==='place'&&thread.children[previous.n-1]===old){
  old.remove();
  previous.n--;
 }else if(old)return;
 if(chosen!=='argentina'||!['place','local','foreign'].includes(stage))return;
 const box=details(pair('¿Qué implica cambiar mi domicilio al exterior?', 'What changes if I register an address abroad?'),
  pair('Si registrás el cambio a tiempo y cumplís los requisitos, te incorporan al padrón del exterior. Con ese padrón, el voto es voluntario y solo para elecciones nacionales. Verificá que figures cuando se habilite la consulta.', 'If you register the change in time and qualify, you’re added to the overseas electoral roll. Voting on this roll is voluntary and only for national elections. Check that you’re listed once the lookup opens.'),links.ext);
 box.dataset.domicilio='';
 box.ontoggle=()=>{
  if(box.open&&box.getBoundingClientRect().bottom>chat.getBoundingClientRect().bottom){
   box.scrollIntoView({block:box.offsetHeight+24>chat.clientHeight?'start':'nearest'});
  }
 };
 bind(box.querySelector('a'),pair('CNE · Voto en el exterior', 'CNE · Voting abroad'));
 add(box,'p',pair('Actualizar el domicilio en el DNI no cambia por sí solo tu residencia fiscal.', 'Updating your DNI address does not, by itself, change your tax residence.'));
 external(box,pair('ARCA · Residencia fiscal', 'ARCA · Tax residence'),'https://www.arca.gob.ar/gananciasYBienes/ganancias/conceptos-basicos/residencia.asp');
 add(box,'p',pair('Si te mudás, tenés que informar el cambio de domicilio dentro de los 30 días.', 'If you move, you must report your change of address within 30 days.'));
 external(box,pair('Ley 17.671 · Art. 47', 'Law 17,671 · Article 47'),'https://www.argentina.gob.ar/normativa/nacional/ley-17671-28130/actualizacion');
 // Los Ángeles has a final turnero instruction after its two disclosures.
 if(stage==='local')box.previousElementSibling.before(box);
}
function controls(){
 domicilioDetails();
 voteControls();
 if(stage==='draft'){
  const msg=inquiry(area);
  if(msg.href)external(dock,pair('Abrir borrador en mi correo', 'Open draft in my email app'),msg.href,'gold');
  external(dock,pair('Ver canal oficial', 'View official contact details'),routes[area.id]?.source||area.website);
  button(dock,pair('Volver a las instrucciones', 'Back to instructions'),()=>back.click());
 }
 if(stage==='question')for(const [word,k] of choices)follow(word,k);
 if(stage==='check'){
  follow(pair('Sí, coincide', 'Yes, it matches'),'abroad_same');follow(pair('No, cambió', 'No, it changed'),'argentina');follow(pair('No tengo el DNI a mano', 'I don’t have my DNI handy'),'later');
 }
 if(stage==='advice'){
  const phase=countdown().phase;
  if(phase!=='ended'&&chosen==='abroad_same'){
   button(dock,pair('¿Dónde voto?', 'Where do I vote?'),askVotingCity);postalButton();rollButton();
  }else if(phase!=='ended'&&chosen==='later'){
   rollButton();follow(pair('Ya tengo el DNI', 'I have my DNI now'),'unknown');
  }else{
   const info=guide(chosen,null,phase,pair);
   external(dock,info.primary.label,info.primary.url,'gold');
   if(info.secondary)external(dock,info.secondary.label,info.secondary.url);
   if(phase!=='ended'&&chosen==='transit')follow(pair('En realidad vivo afuera', 'I actually live abroad'),'unknown');
  }
 }
 if(stage==='place')finder();
 if(stage==='local'){
  external(dock,pair('Ir al turnero oficial', 'Open official booking site'),links.turnos,'gold');external(dock,pair('Buscar turno asignado', 'Find an existing appointment'),'https://turnos.argentina.gob.ar/turnos/busquedaTurno');
 }
 if(stage==='foreign')foreignControls();
 if(stage==='unknown'&&chosen!=='residentAR')external(dock,pair('Directorio de Cancillería', 'Foreign Ministry directory'),links.dir,'gold');
 if(['foreign','local'].includes(stage))postalButton();
 if(stage==='unknown')locationAgain();
 if(['foreign','local'].includes(stage))offerShare(!!area?.shareCity&&!!(area.id==='CLANG'||routes[area.id]));
}