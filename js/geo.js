// Only reviewed rules resolve a district. Directory text is for humans, not a classifier.
export function normalizeText(value = '') {
  return String(value).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

// Cancillería, lista-sedes-datos.csv, circunscripcion, keyed by sede_id.
const districts = {
  CLANG: 'AK AZ CA HI ID MT NV OR UT WA WY AS GU MP',
  CHOUS: 'TX NM CO AR OK LA', CATLA: 'AL SC GA KY MS TN',
  CCHIC: 'IL IN IA KS MI MN MO NE ND SD OH WI', CMIAM: 'FL PR VI',
  CNYOR: 'NY CT NJ ME RI NH MA VT', EEEUU: 'DC MD VA WV DE NC PA',
};
const us = new Map(Object.entries(districts).flatMap(([id,codes]) => codes.split(' ').map(code => [code,id])));
export const usOffice = code => us.get(code);
const stateNames = new Map(Object.entries({
  "alaska": "AK",
  "alabama": "AL",
  "arkansas": "AR",
  "american samoa": "AS",
  "arizona": "AZ",
  "california": "CA",
  "colorado": "CO",
  "connecticut": "CT",
  "district of columbia": "DC",
  "delaware": "DE",
  "florida": "FL",
  "georgia": "GA",
  "guam": "GU",
  "hawaii": "HI",
  "iowa": "IA",
  "idaho": "ID",
  "illinois": "IL",
  "indiana": "IN",
  "kansas": "KS",
  "kentucky": "KY",
  "louisiana": "LA",
  "massachusetts": "MA",
  "maryland": "MD",
  "maine": "ME",
  "michigan": "MI",
  "minnesota": "MN",
  "missouri": "MO",
  "commonwealth of the northern mariana islands": "MP",
  "mississippi": "MS",
  "montana": "MT",
  "north carolina": "NC",
  "north dakota": "ND",
  "nebraska": "NE",
  "new hampshire": "NH",
  "new jersey": "NJ",
  "new mexico": "NM",
  "nevada": "NV",
  "new york": "NY",
  "ohio": "OH",
  "oklahoma": "OK",
  "oregon": "OR",
  "pennsylvania": "PA",
  "puerto rico": "PR",
  "rhode island": "RI",
  "south carolina": "SC",
  "south dakota": "SD",
  "tennessee": "TN",
  "texas": "TX",
  "utah": "UT",
  "virginia": "VA",
  "united states virgin islands": "VI",
  "vermont": "VT",
  "washington": "WA",
  "wisconsin": "WI",
  "west virginia": "WV",
  "wyoming": "WY"
}));
const names = new Map([...stateNames, ...Object.entries({
  'nueva york':'NY', 'nuevo mexico':'NM', 'nueva jersey':'NJ', 'hawai':'HI',
  'washington dc':'DC', 'washington d c':'DC', 'washington state':'WA',
  'estado de washington':'WA', 'samoa americana':'AS', 'islas marianas del norte':'MP',
  'marianas del norte':'MP', 'islas virgenes estadounidenses':'VI', 'carolina del norte':'NC',
  'carolina del sur':'SC', 'luisiana':'LA', 'virginia occidental':'WV',
})]);
const reviewed = {
  CLANG: ['atolón johnston','atolón midway','isla wake','arrecife kingman','isla jarvis','isla baker','isla howland','atolón palmyra'],
  CBARC: ['Barcelona','Cataluña','Valencia','Comunidad Valenciana','Alicante','Zaragoza','Aragón','Girona','Andorra'],
  CCADI: ['Málaga','Cádiz','Sevilla','Granada','Andalucía'],
  CMADR: ['Madrid','Murcia','Salamanca','Valladolid','Cáceres','Badajoz'],
  CMALL: ['Palma, España','Mallorca','Palma de Mallorca','Ibiza','Menorca','Islas Baleares'],
  CTENE: ['Canarias','Tenerife','Gran Canaria'], CVIGO: ['Galicia','La Coruña','Vigo'],
  CLOND: ['Londres','London','Manchester','Liverpool','Bristol','Edimburgo','Glasgow','Belfast','Cardiff'],
  CSIDN:['Sídney','Sydney','Melbourne','Canberra','Brisbane','Perth','Adelaida','Adelaide'],
  ENZEL:['Wellington','Auckland','Christchurch'], CMDEO:['Montevideo','Canelones'],
  CMREA:['Montreal','Ottawa','Quebec','Halifax'], CTORO:['Toronto','Winnipeg'],
  CGVAN:['Vancouver','Calgary','Edmonton','Victoria, Columbia Británica'],
  CMILA:['Milán','Milano','Venecia','Venezia','Turín','Torino','Génova','Genoa','Bolonia','Bologna','Verona'],
  CROMA:['Roma','Rome','Florencia','Firenze','Nápoles','Napoli','Pisa','Malta','Palermo, Italia'],
  EFRAN:['París','Lyon','Marsella','Marseille','Niza','Nice','Bordeaux','Burdeos','Toulouse','Mónaco'],
  EPORT:['Lisboa','Lisbon','Oporto','Porto','Faro'], CHAMB:['Hamburgo','Hamburg','Bremen'],
  EALEM:['Berlín','Potsdam'], CFRAN:['Frankfurt','Fráncfort','Múnich','Munich','Stuttgart'],
  CBONN:['Bonn','Düsseldorf','Colonia, Alemania','Köln'], ETRIA:['Viena','Vienna','Wien','Salzburgo'],
  EPBAJ:['Ámsterdam','La Haya','Rotterdam','Utrecht'], EIRLA:['Dublín','Cork'],
  EJAPO:['Tokio','Tokyo','Osaka','Kioto'], EBELG:['Bruselas','Brussels','Amberes'],
  ESUIZ:['Ginebra','Geneva','Berna','Bern','Zúrich','Lausana','Basilea'],
  CMEXI:['México, México','Ciudad de México','CDMX','Mexico City','Monterrey'], CPCAR:['Playa del Carmen','Cancún'],
  CPABL:['São Paulo','San Pablo'], CRIOJ:['Río de Janeiro'], CRECI:['Recife','Fortaleza'],
  CSIGO:['Santiago de Chile','Santiago, Chile'], CVALP:['Valparaíso','Viña del Mar'],
  CCONC:['Concepción, Chile'], CAREN:['Punta Arenas'], CMALD:['Punta del Este','Maldonado'],
  EBRAS:['Brasilia'], CGTEL:['Tel Aviv','Herzliya'], CASUN:['Departamento Central, Paraguay'],
  CTARI:['Tarija'], CYACU:['Yacuiba'], CCEST:['Ciudad del Este'], CENCA:['Encarnación'],
  CSHAN:['Shanghái'], CHONG:['Hong Kong','Macao'], CGMUM:['Mumbai','Bombay'], EINDI:['Nueva Delhi','New Delhi'],
  ECORE:['Seúl','Seoul'], EEARB:['Dubái','Abu Dabi','Abu Dhabi'], ECOLO:['Bogotá','Medellín','Cartagena de Indias'],
  ERICA:['San José, Costa Rica'], CLIMA:['Lima, Perú'], CJOHA:['Johannesburgo','Ciudad del Cabo','Pretoria'],
};
// Reviewed against circunscripcion, not deduced from a count of offices.
export const nationwide = new Set(('CLOND CSIDN ENZEL EFRAN EPORT EIRLA EJAPO EBELG ESUIZ ETRIA ECORE EEARB ECOLO ERICA CJOHA '+
  'EANGO EARAB EARGE EARME EAZER EBARB EBULG ECHES ECUBA EDINA EDOMI EEGIP EETIO EFILI EFINL EGREC EGUAT EGUYA EHOND EISIA EJAMA EKENY ELBNO EMARR EMSIA ENICA ENORU EPBAJ EPNMA EPOLO EQATR ERUMA ESALV ESERB ESING ESUEC ESURI ETAIL ETRIN EUNGR EVIET').split(' '));
const countries = new Intl.DisplayNames(['es-AR'],{type:'region'});
const english = new Intl.DisplayNames(['en'],{type:'region'});
export const countryName = o => countries.of(o.countryCode);
const usSuffix = / (?:ee uu|eeuu|usa|us|estados unidos(?: de america)?|united states(?: of america)?)$/;
const cache = new WeakMap();
function index(cities) {
  if (!cache.has(cities)) {
    const items = new Map();
    for (const [name,codes] of Object.entries(cities)) {
      const key = normalizeText(name);
      const entry = items.get(key) || {name,codes: new Set()};
      for (const code of codes) entry.codes.add(code);
      items.set(key,entry);
    }
    cache.set(cities,items);
  }
  return cache.get(cities);
}

function countryKeys(o) {
  return [countryName(o),o.country,english.of(o.countryCode)].map(normalizeText);
}
const aliases = new Map(Object.entries({ 'ee uu':'US', eeuu:'US', usa:'US', us:'US', 'uk':'GB', 'united states of america':'US', 'holanda':'NL', 'nueva zelandia':'NZ' }));
export function filterOffices(query,offices,region = '') {
  const key = normalizeText(query);
  const country = aliases.get(key) || offices.find(o=>countryKeys(o).includes(key))?.countryCode;
  return offices.filter(o => (!region || o.region === region) && (!key || (country
    ? country === o.countryCode
    : normalizeText([o.id,o.name,o.city,o.cityEn,...countryKeys(o),o.jurisdiction,o.region].join(' ')).includes(key))));
}

export function resolve(query,offices,cities) {
  const q = normalizeText(query).replace(/^(?:vivo en|resido en|me mude a) /,'');
  const result = (verified=null,candidates=[],choices=[],label='') => ({verified,candidates,choices,label});
  const match = (id,label) => {
    const office = offices.find(o => o.id === id && o.jurisdiction);
    return office ? result(office,[],[],label) : result();
  };
  if (!q || q.length>110) return result();
  if (['luxemburgo','luxembourg','luxemburgo luxemburgo'].includes(q)) return match('EBELG','Luxemburgo');
  if (['natal brasil','natal brazil','natal rio grande do norte brasil'].includes(q)) return match('CRECI','Natal, Brasil');
  const key = q.replace(usSuffix,'');
  const inUS = key !== q;
  if (key==='washington') return result(null,[],['Washington State','Washington, D.C.']);
  if (key==='georgia' && !inUS) return result(null,[],['Georgia, Estados Unidos']);
  if (names.has(key)) return match(usOffice(names.get(key)),`${names.get(key)}, EE. UU.`);
  if (inUS && us.has(key.toUpperCase())) return match(usOffice(key.toUpperCase()),`${key.toUpperCase()}, EE. UU.`);
  if (['sf','sf bay area','bay area','san francisco bay area','sf ca'].includes(key)) return match('CLANG','San Francisco, CA');
  if (!inUS) {
    const byCountry = offices.filter(o => aliases.get(q)===o.countryCode || countryKeys(o).includes(q));
    if (byCountry.length) {
      const district=byCountry.filter(o=>nationwide.has(o.id));
      return district.length===1 ? match(district[0].id,countryName(district[0])) : result(null,byCountry);
    }
    // Without the place index an apparently unique city can be a US homonym.
    if (!index(cities).size && !offices.some(o=>countryKeys(o).some(c=>q.endsWith(' '+c)))) return result();
    if (q==='san jose') return result(null,[],suggestions(query,offices,cities));
    for (const [id,places] of Object.entries(reviewed)) {
      const office=offices.find(o => o.id===id);
      if (!office) continue;
      for (const place of places) {
        const name=normalizeText(place);
        if (q===name && !place.includes(',') && !['madrid','london','sydney'].includes(q)) {
          const usPlace=index(cities).get(q);
          if(usPlace && !/[áéíóúñ]/i.test(query)) return result(null,[],[
            `${place}, ${countryName(office)}`,...[...usPlace.codes].map(c=>`${usPlace.name}, ${c}`),
          ]);
        }
        if (q===name || (!['andorra','malta','monaco'].includes(name) && !place.includes(',') && countryKeys(office).some(c => q===`${name} ${c}`))) {
          return match(id,['andorra','malta','monaco'].includes(name) || place.includes(',') ? place : `${place}, ${countryName(office)}`);
        }
      }
    }
  }
  const locs=index(cities);
  // A state suffix must belong to that actual place. Never match arbitrary substrings.
  for (let i=key.lastIndexOf(' ');i>0;i=key.lastIndexOf(' ',i-1)) {
    const suffix=key.slice(i+1);
    const code=names.get(suffix) || suffix.toUpperCase();
    const place=locs.get(key.slice(0,i));
    if (place?.codes.has(code)) return match(usOffice(code),`${place.name}, ${code}, EE. UU.`);
  }
  const byCity = inUS ? [] : offices.filter(o => o.countryCode!=='US' && [o.city,o.cityEn].filter(Boolean).some(city=>{
    const name=normalizeText(city);
    return name===q || countryKeys(o).some(c=>q===`${name} ${c}`);
  }));
  if (byCity.length) {
    const single=byCity.filter(o=>nationwide.has(o.id));
    if (single.length===1 && (q!==normalizeText(single[0].city) || !locs.has(q)) && q!=='san jose') {
      return match(single[0].id,`${single[0].city}, ${countryName(single[0])}`);
    }
    return result(null,byCity);
  }
  const place=locs.get(key);
  if (!place) return result();
  const choices=[...place.codes].map(code=>`${place.name}, ${code}`);
  if (choices.length===1 && (inUS || ['san francisco','seattle'].includes(key))) {
    return match(usOffice([...place.codes][0]),`${choices[0]}, EE. UU.`);
  }
  return result(null,[],choices);
}

export function suggestions(query, offices, cities) {
  const q=normalizeText(query).replace(/^(?:vivo en|resido en|me mude a) /,'');
  if (q.length<2) return [];
  if (q==='sf') return ['San Francisco, CA'];
  const items=new Map();
  const add = label => {
    if (label==='Washington, DC' && items.has('washington d c')) return;
    const k=normalizeText(label);
    if (k.startsWith(q) && !items.has(k)) items.set(k,label);
  };
  for (const o of offices) {
    if (o.id==='EBELG') add('Luxemburgo, Luxemburgo');
    if (o.id==='CRECI') add('Natal, Brasil');
    add(countryName(o));
    if (o.countryCode!=='US') {
      add(`${o.city}, ${countryName(o)}`);
      if (o.cityEn) add(`${o.cityEn}, ${countryName(o)}`);
    }
  }
  for (const [id,labels] of Object.entries(reviewed)) {
    const o=offices.find(item=>item.id===id);
    if (!o) continue;
    for(const label of labels) add(label.includes(',') || ['Andorra','Mónaco','Malta'].includes(label) ? label : `${label}, ${countryName(o)}`);
  }
  add('Los Ángeles, CA');
  for (const label of ['San Francisco, CA','San Diego, CA','Washington State','Washington, D.C.','Georgia, Estados Unidos']) add(label);
  for (const name of stateNames.keys()) if (!['georgia','washington'].includes(name)) add(name.replace(/\b\w/g,c=>c.toUpperCase()));
  const exact=index(cities).get(q);
  if (exact) for (const code of exact.codes) add(`${exact.name}, ${code}`);
  const limit=Math.max(8,items.size);
  for (const [k,place] of index(cities)) {
    if (items.size>=limit) break;
    if (k.startsWith(q) || q.startsWith(`${k} `)) for(const code of place.codes) add(`${place.name}, ${code}`);
  }
  return [...items.values()].slice(0,limit);
}

// Even/odd crossing includes polygon holes. These simplified boundaries only suggest
// a state for the user to confirm, never auto-set a residence from GPS.
function contains(rings, x, y) {
  let inside=false;
  for (const ring of rings) {
    for (let i=1;i<ring.length;i++) {
      const [a,b]=ring[i-1], [c,d]=ring[i];
      if ((b>y)!==(d>y) && x < (c-a)*(y-b)/(d-b)+a) inside=!inside;
    }
  }
  return inside;
}
export function areaLabel(code,name) {
  return `${code==='WA' ? 'Washington State' : name}, EE. UU.`;
}
export function suggestArea({latitude:y,longitude:x,accuracy},states) {
  if (![x,y,accuracy].every(Number.isFinite) || Math.abs(x)>180 || Math.abs(y)>90 || accuracy<0 || accuracy>5000) return null;
  const dy=(accuracy+1000)/110000, dx=dy/Math.cos(y*Math.PI/180);
  const matches=Object.entries(states).filter(([,s])=>contains(s.rings,x,y));
  if (matches.length!==1) return null;
  const [code,{name,rings}]=matches[0];
  for (const offsetX of [-dx,0,dx]) for(const offsetY of [-dy,0,dy]) {
    if(!contains(rings,x+offsetX,y+offsetY)) return null;
  }
  return {code,name,label:areaLabel(code,name)};
}