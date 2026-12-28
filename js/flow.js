function answer(e,key){
 if(busy)return;
 const word=e.currentTarget.textContent,phase=countdown().phase;
 const decision=key==='unknown'&&phase!=='ended';
 const page=decision?'check':key==='argentina'&&phase!=='ended'?'place':'advice';
 const info=guide(key==='later'?'unknown':key,null,phase);
 let reply=page==='place'?'¿En qué ciudad vivís?':decision?null:info.title+'. '+info.text;
 if(key==='later'&&phase!=='ended')reply='Cuando tengas el DNI, seguí acá para revisar el domicilio. '+rollNotice();
 if(key==='abroad_same'&&phase!=='ended')reply='Si cumplís los requisitos y registraste el domicilio a tiempo, el alta es automática, incluso si hiciste el DNI en Argentina.';
 if(key==='abroad_same'&&phase!=='ended')reply=[reply,rollNotice()];
 send(e,page,word,reply,key);
}
function follow(text,key){button(dock,text,e=>answer(e,key))}
function locationAgain(){button(dock,'Elegir otra ciudad',e=>{if(busy)return;send(e,'place','Quiero elegir otra ciudad','¿En qué ciudad vivís?','argentina')})}

const publicCopy=s=>s.replaceAll('de la sede','de la oficina consular').replaceAll('en la sede','en el portal oficial').replaceAll('esta sede','esta oficina').replaceAll('la sede','la oficina consular').replaceAll('La sede','La oficina consular');
const checkedContacts=/*CONTACTS*/{};
const inquiryOnly=/*INQUIRIES*/{};
const mailRequirements=/*REQS*/{};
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
 const href=address?'mailto:'+address+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body):null;
 return {booking,href,preview:(address?'Para: '+address+'\n':'')+'Asunto: '+subject+'\n\n'+body};
}
function askOffice(e){send(e,'draft',e.currentTarget.textContent,inquiry(area).preview);thread.lastElementChild.classList.add('draft')}
function foreignResult(o,distance){
 const info=guide('argentina',o,countdown().phase),msg=inquiry(o);
 tell('Te corresponde '+officeName(o)+'.');
 if(countdown().phase!=='before')tell(info.text);
 if(msg.booking){
  tell(mailRequirements[o.id]+(o.id==='CRECI'?' Prevé al menos dos visitas: trámite y retiro.':''));
  tell('Revisá el borrador antes de enviarlo. No reserva turno.');
 }else if(!routes[o.id]||routes[o.id].kind==='email'){
  tell(msg.href?'Este correo es para consultas. Preguntá cómo pedir turno antes de viajar.':'No verificamos un correo para turnos. Confirmá el canal oficial antes de enviar datos.');
 }else tell(publicCopy(info.steps[0]));
 details('Jurisdicción y requisitos','El cambio es presencial. Para el padrón cuenta el domicilio registrado, no el turno.'+distance,routes[o.id]?.source||o.website);
}
function foreignControls(){
 const info=guide('argentina',area,countdown().phase),msg=inquiry(area);
 if(msg.href)external(dock,msg.booking?'Pedir turno por email':'Consultar por email',msg.href,'gold');
 external(dock,msg.href?'Ver fuente oficial':publicCopy(info.primary.label),info.primary.url,msg.href?'secondary':'gold');
 if(!routes[area.id]||routes[area.id].kind==='email')button(dock,'Ver texto para copiar',askOffice);
 else if(info.secondary)external(dock,publicCopy(info.secondary.label),info.secondary.url);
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
 const box=details('¿Qué implica cambiar mi domicilio al exterior?',
  'Si registrás el cambio a tiempo y cumplís los requisitos, te incorporan al padrón del exterior. Con ese padrón, el voto es voluntario y solo para elecciones nacionales. Verificá que figures cuando se habilite la consulta.',links.ext);
 box.dataset.domicilio='';
 box.ontoggle=()=>{
  if(box.open&&box.getBoundingClientRect().bottom>chat.getBoundingClientRect().bottom){
   box.scrollIntoView({block:box.offsetHeight+24>chat.clientHeight?'start':'nearest'});
  }
 };
 box.querySelector('a').textContent='CNE · Voto en el exterior';
 add(box,'p','Actualizar el domicilio en el DNI no cambia por sí solo tu residencia fiscal.');
 external(box,'ARCA · Residencia fiscal','https://www.arca.gob.ar/gananciasYBienes/ganancias/conceptos-basicos/residencia.asp');
 add(box,'p','Si te mudás, tenés que informar el cambio de domicilio dentro de los 30 días.');
 external(box,'Ley 17.671 · Art. 47','https://www.argentina.gob.ar/normativa/nacional/ley-17671-28130/actualizacion');
 // Los Ángeles has a final turnero instruction after its two disclosures.
 if(stage==='local')box.previousElementSibling.before(box);
}
function controls(){
 domicilioDetails();
 voteControls();
 if(stage==='draft'){
  const msg=inquiry(area);
  if(msg.href)external(dock,'Abrir borrador en mi correo',msg.href,'gold');
  external(dock,'Ver canal oficial',routes[area.id]?.source||area.website);
  button(dock,'Volver a las instrucciones',()=>back.click());
 }
 if(stage==='question')for(const [word,k] of choices)follow(word,k);
 if(stage==='check'){
  follow('Sí, coincide','abroad_same');follow('No, cambió','argentina');follow('No tengo el DNI a mano','later');
 }
 if(stage==='advice'){
  const phase=countdown().phase;
  if(phase!=='ended'&&chosen==='abroad_same'){
   button(dock,'¿Dónde voto?',askVotingCity);postalButton();rollButton();
  }else if(phase!=='ended'&&chosen==='later'){
   rollButton();follow('Ya tengo el DNI','unknown');
  }else{
   const info=guide(chosen,null,phase);
   external(dock,info.primary.label,info.primary.url,'gold');
   if(info.secondary)external(dock,info.secondary.label,info.secondary.url);
   if(phase!=='ended'&&chosen==='transit')follow('En realidad vivo afuera','unknown');
  }
 }
 if(stage==='place')finder();
 if(stage==='local'){
  external(dock,'Ir al turnero oficial',links.turnos,'gold');external(dock,'Buscar turno asignado','https://turnos.argentina.gob.ar/turnos/busquedaTurno');
 }
 if(stage==='foreign')foreignControls();
 if(stage==='unknown'&&chosen!=='residentAR')external(dock,'Directorio de Cancillería',links.dir,'gold');
 if(['foreign','local'].includes(stage))postalButton();
 if(stage==='unknown')locationAgain();
 if(['foreign','local'].includes(stage))offerShare(!!area?.shareCity&&!!(area.id==='CLANG'||routes[area.id]));
}