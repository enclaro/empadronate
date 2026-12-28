// GeoNames cities500, CC BY 4.0. See scripts/sync_world.py. No remote geocoder.
import { normalizeText, countryName, nationwide, usOffice } from './geo.js';

export const readWorld = async bytes => {
  const stream=new Blob([bytes]).stream();
  const raw=bytes[0]===31 && bytes[1]===139 ? stream.pipeThrough(new DecompressionStream('gzip')) : stream;
  const data=await new Response(raw).json();
  if (!data.shards?.lu || !data.regions || !data.centers || !data.countries) throw Error('Índice incompleto');
  return data;
};

export function worldIndex(data) {
  const labels=new Map(Object.keys(data.countries).map(cc=>[cc,countryName({countryCode:cc})]));
  const areas=[];
  for (const [key,region] of Object.entries(data.regions)) {
    const [cc,admin]=key.split('.');
    if (!byRegion[cc] || (cc==='CA'&&admin==='08') || !ruleFor(byRegion[cc],admin)) continue;
    const country=labels.get(cc);
    areas.push({cc,admin,name:region,region,country,label:`${region}, ${country}`,sub:`Región · ${country}`,isArea:true});
  }
  for (const [cc,country] of labels) areas.push({cc,country,name:country,label:country,sub:'País o territorio',isArea:true});
  // Keep canonical labels and jurisdiction keys unchanged in either language.
  const regionsEn=new Intl.DisplayNames(['en'],{type:'region'});
  const extra=areas.map(a=>[a.region?[normalizeText(a.name)]:[normalizeText(a.name),normalizeText(regionsEn.of(a.cc))],a]);
  let last, rows;
  return function searchPlaces(value,limit=18) {
    let q=normalizeText(value).replace(/^(?:vivo en|resido en|me mude a) /,'');
    if (q.length<2 || q.length>110) return [];
    if (q==='sf') q='san francisco ca';
    const key=Array.from(q).slice(0,2).join('');
    const areasFound=extra.filter(([names])=>names.some(n=>n.startsWith(q))).map(([,a])=>a);
    if (!Object.hasOwn(data.shards,key)) return areasFound.slice(0,limit);
    if (last!==key) {
      last=key;
      rows=data.shards[key].split('\n').map(line=>{
        const [name,cc,admin,lat,lon,...aliases]=line.split('\t');
        const region=cc==='LU' && admin==='LU' ? countryName({countryCode:cc}) : data.regions[cc+'.'+admin] || data.regions[cc+'.'+admin.split('-')[0]] || '';
        const country=labels.get(cc) || cc, code=cc==='US'?admin:null;
        const label=code==='DC'&&name==='Washington, D.C.'?name:`${name}, ${code||country}`;
        const sub=cc==='LU'&&name==='Luxemburgo'?'Luxemburgo · Europa':[region,code?'EE. UU.':country].filter((a,i,l)=>a&&l.indexOf(a)===i).join(' · ');
        const names=[name,...aliases].map(normalizeText);
        const place={label,name,cc,admin,code,region,country,sub,point:[+lat,+lon]};
        return {place,names};
      });
    }
    // Population order within each group. Keep Luxembourg visible when a
    // smaller homonym matches an intermediate keystroke (Luxem, Germany).
    const exact=[],prefix=[],seen=new Set();
    for(const {place:p,names} of rows) {
      let rank=0;
      for (const n of names) {
        if(n===q){rank=2;break;}
        if(n.startsWith(q)) rank=1;
        if(q.startsWith(n+' ')) {
          const suffix=q.slice(n.length+1);
          const variants=[p.cc,p.country,data.countries[p.cc],p.region,p.region+' '+p.country,p.code];
          if(variants.some(v=>v&&normalizeText(v).startsWith(suffix))) {rank=2;break;}
        }
      }
      if(!rank)continue;
      const id=p.cc+'|'+p.admin+'|'+names[0];
      if(seen.has(id))continue;
      seen.add(id);
      if(rank===2 || (p.cc==='LU' && p.name==='Luxemburgo' && q.startsWith('luxem'))) exact.push(p);
      else if(prefix.length<limit)prefix.push(p);
      if(exact.length>=limit)break;
    }
    const others=areasFound.filter(a=>!exact.concat(prefix).some(p=>p.cc===a.cc&&normalizeText(p.name)===normalizeText(a.name)));
    const priority=others.filter(a=>normalizeText(a.name)===q||(!a.region&&normalizeText(regionsEn.of(a.cc))===q));
    const sorted=[...priority,...exact,...prefix,...others.filter(a=>!priority.includes(a))];
    const labelsSeen=new Set();
    return sorted.slice(0,limit).map(place=>{
      if(labelsSeen.has(place.label) && place.region) return {...place,label:`${place.name}, ${place.region}, ${place.country}`};
      labelsSeen.add(place.label);
      return place;
    });
  };
}

// Reviewed circunscripciones, not a classifier over free-form address strings.
const byRegion={
  CN:{CBEIJ:'22 10 05 03 12 18 26 21 28 24 08 25 11 29 15 13 33 19 09 32 14 06 20',CSHAN:'23 01 04 02',CGUAN:'30 07 31 16'},
  IN:{CGMUM:'16',EINDI:'28 36 26 40 25 29 24 23 22 21 20 31 18 17 35 14 13 12 11 10 09 33 07 05 34 03 30 02 01 37 38 39 41 52'},
  BR:{CRECI:'02 06 13 17 20 22 30',EBRAS:'07 01 24 25 14 29 04',CBELO:'15',CFLOR:'26',CPABL:'27 11',CRIOJ:'21 08',CSBAH:'05 28 31 16 03'},
  ES:{CMADR:'29 54 39 59 32 27 57 31 55-SG 55-AV 55-SA 55-VA 55-SO 55-BU 55-P',CVIGO:'58 34 55-LE 55-ZA',CBARC:'52 56 60',CCADI:'51 CE ML',CTENE:'53',CMALL:'07'},
  CA:{CGVAN:'02 01 12 13',CMREA:'10 07 04 09 05 08-OTT',CTORO:'08 03 11 14'},
  IT:{CMILA:'12 19 08 09 17 20 06 05',CROMA:'01 02 03 04 14 07 10 11 13 15 16 18'},
  DE:{CBONN:'07 08 09',CFRAN:'01 02 05',CHAMB:'04 03 06 10 12',EALEM:'16 11 13 14 15'},
  CL:{CANTO:'16 15 03 05',CAREN:'10',CCONC:'11 06 04 18',CPMON:'14 02 17',CVALP:'07 01',CSIGO:'12 08'},
  UY:{CCOLO:'04 16 06',CFBEN:'12 17 05',CMALD:'09 14',CMDEO:'10 02 03 07 08 19',CPAYS:'11 18',CSLTO:'15 01 13'},
  MX:{CPCAR:'23 31 04',CMEXI:'01 02 03 05 06 07 08 09 10 11 12 13 14 15 16 17 18 19 20 21 22 24 25 26 27 28 29 30 32'}
};
const crossBorder={CLANG:'GU AS MP',CMIAM:'PR VI',EBELG:'LU BE',CBARC:'AD',CROMA:'MT SM AL',CHONG:'HK MO',CLIMA:'PE',CGTEL:'IL CY',CPCAR:'BZ',CLOND:'JE GG IM',CSIDN:'PG VU FJ SB',CJOHA:'BW MW MU NA ZM ZW SZ LS',EINDI:'LK MV NP BT',EARAB:'BH OM YE',EASIR:'SY JO',EBARB:'DM KN LC',EBULG:'MK',EDINA:'GL FO',EEGIP:'SD',EETIO:'DJ',EFILI:'PW',EFINL:'EE LV',EFRAN:'MC',EHAIT:'HT',EIRAN:'IR',EISIA:'TL',EJAMA:'AG',EJAPO:'MH FM',EKENY:'BI KM ER MG CD RW SC SO TZ UG',EKUWA:'KW',EMOZA:'MZ',EMSIA:'BN',ENORU:'IS',ENZEL:'WS',EPAKI:'PK AF TJ',EPOLO:'LT',EPORT:'CV',ERUMA:'MD',ESUIZ:'LI',ETAIL:'KH MM LA',ETRIA:'SK SI',ETRIN:'GD VC',ETUNE:'TN MR',EUCRA:'UA',EUNGR:'BA HR ME',EVENE:'VE',EFRUS:'BY KZ KG TM UZ'};
function ruleFor(table,code) {
  return Object.entries(table||{}).find(([,codes])=>codes.split(' ').includes(code))?.[0];
}
function km(a,b){
  if(!a||!b)return null;
  const rad=Math.PI/18000, lat=(b[0]-a[0])*rad,lon=(b[1]-a[1])*rad;
  const h=Math.sin(lat/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin(lon/2)**2;
  return Math.round(12742*Math.asin(Math.sqrt(Math.min(1,h))));
}
export function worldDistrict(place,offices,data) {
  const {cc,admin,point,name}=place;
  const local=offices.filter(o=>o.countryCode===cc && o.jurisdiction);
  const national=local.filter(o=>nationwide.has(o.id));
  let id=cc==='US'?usOffice(admin):ruleFor(byRegion[cc],admin)||ruleFor(crossBorder,cc);
  if (cc==='BR' && admin==='18') id=({curitiba:'CCURI','foz do iguacu':'CFDIG',cascavel:'CFDIG',toledo:'CFDIG'})[normalizeText(name)];
  if (cc==='BR' && admin==='23' && normalizeText(name)==='porto alegre') id='CALEG';
  if (!id && national.length===1)id=national[0].id;
  const verified=offices.find(o=>o.id===id && o.jurisdiction)||null;
  const distance=o=>km(point,data.centers[o.id]);
  // A distance can suggest whom to ask, never transfer jurisdiction.
  const nearest=verified||local.filter(o=>distance(o)!=null && !/^No tiene/i.test(o.jurisdiction)).sort((a,b)=>distance(a)-distance(b))[0]||null;
  return {verified,nearest,km:nearest?distance(nearest):null,label:place.label,candidates:local,choices:[]};
}
