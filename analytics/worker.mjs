const origin='https://empadronate.com';
const keys=new Set();
for(const [k,v] of Object.entries({
e:'visit start dni_change dni_current postal roll where unresolved appointment mail_booking mail_inquiry calendar petition directory',
source:'x whatsapp instagram facebook google direct other',
city:'san_francisco seattle los_angeles miami new_york madrid barcelona london paris berlin brussels sydney rome toronto montevideo santiago other',
office:'CALEG CANTO CAREN CASUN CATLA CBARC CBEIJ CBELO CBONN CCADI CCEST CCHIC CCOCH CCOLO CCONC CCURI CENCA CFBEN CFDIG CFLOR CFRAN CGEST CGMUM CGPAZ CGTEL CGUAN CGUAY CGVAN CHAMB CHONG CHOUS CJOHA CLANG CLIMA CLOND CMADR CMALD CMALL CMDEO CMEXI CMIAM CMILA CMREA CNYOR CPABL CPAYS CPCAR CPMON CRECI CRIOJ CROMA CSBAH CSCRS CSHAN CSIDN CSIGO CSLTO CTARI CTENE CTORO CURUG CVALP CVIGO CVILL CYACU EALEM EANGO EARAB EARGE EARME EASIR EAUST EAZER EBANG EBARB EBELG EBOLV EBRAS EBULG ECANA ECHES ECHIN ECOLO ECORE ECUBA EDINA EDOMI EEARB EECUA EEEUU EEGIP EESPA EETIO EFILI EFINL EFRAN EFRUS EGREC EGUAT EGUYA EHAIT EHILE EHOND EINDI EIRAN EIRLA EISIA EISRA EITAL EJAMA EJAPO EKENY EKUWA ELBIA ELBNO EMARR EMEXI EMOZA EMSIA ENICA ENIGE ENORU ENZEL EPAKI EPARA EPBAJ EPERU EPNMA EPOLO EPORT EQATR ERICA ERUMA ERUNI ESAFR ESALV ESENE ESERB ESING ESSED ESUEC ESUIZ ESURI ETAIL ETRIA ETRIN ETUNE ETURQ EUCRA EUNGR EURUG EVENE EVIET REPAL'}))for(const id of v.split(' '))keys.add(k+':'+id);
export default {async fetch(r,{DB}){
 const h=r.headers,reply=status=>new Response(null,{status,headers:{'Access-Control-Allow-Origin':origin,'Cache-Control':'no-store'}});
 if(r.url!=='https://counts.empadronate.com/v1/count'||r.method!=='POST'||h.get('origin')!==origin)return reply(404);
 const ua=h.get('user-agent')||'';
 if(h.get('sec-gpc')==='1'||h.get('dnt')==='1'||/bot|crawler|spider|headless|preview/i.test(ua))return reply(204);
 if(!/^text\/plain(;|$)/i.test(h.get('content-type'))||!/^([1-9]|[12][0-9]|3[0-2])$/.test(h.get('content-length'))||h.has('content-encoding'))return reply(400);
 try{
 const body=await r.text();if(!keys.has(body))return reply(400);
 const rows=[body.split(':')];
 if(body==='e:visit'){
 const country=r.cf?.country;
 if(/^[A-Z]{2}$/.test(country)&&country!=='XX')rows.push(['country',country]);
 rows.push(['device',/ipad|tablet|android(?!.*mobile)/i.test(ua)?'tablet':/mobile|iphone|android/i.test(ua)?'mobile':/windows|macintosh|linux/i.test(ua)?'desktop':'other']);
 }
 await DB.batch(rows.map(([kind,key])=>DB.prepare(`INSERT INTO totals VALUES(date('now'),?,?,1) ON CONFLICT(day,kind,key) DO UPDATE SET n=n+1`).bind(kind,key)));
 return reply(204);
 }catch{return reply(503)}
}};
