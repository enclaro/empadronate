import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {guide} from '../js/booking.js';
import {resolve,suggestions} from '../js/geo.js';
import {routes} from '../js/routes.js';
const load=name=>JSON.parse(readFileSync(new URL(`../data/${name}.json`,import.meta.url)));
const offices=load('consulates'),cities=load('cities');
const lookup=text=>resolve(text,offices,cities).verified;
test('resident city, not nearest embassy or language',()=>{
  for (const [city,id] of Object.entries({
    'Vivo en Ottawa, Canadá':'CMREA','Vivo en Londres':'CLOND','París, Francia':'EFRAN',
    'Vivo en San Francisco, CA':'CLANG','Roma, Italia':'CROMA','Milán':'CMILA',
    'Toronto, Canadá':'CTORO','Vancouver, Canadá':'CGVAN','Vancouver, WA':'CLANG','Berlín':'EALEM','Viena, Austria':'ETRIA','Madrid':'CMADR',
    'Montevideo, Uruguay':'CMDEO','Canberra':'CSIDN','Sydney, Australia':'CSIDN',
    'Barcelona, España':'CBARC','Ciudad de México':'CMEXI','Lisboa':'EPORT','Tokio':'EJAPO',
    'San José, Costa Rica':'ERICA','Portland, ME':'CNYOR','San Diego, TX':'CHOUS'
  })) assert.equal(lookup(city)?.id,id,city);
  for (const city of ['San José','Vancouver','Ottawa','España','San Francisco, Argentina','Vivo en Madrid y en Londres','Ottawa, KS, Canadá','un DNI 12345678','Washington','Portland','Toronto, Italia']) assert.equal(lookup(city),null,city);
});
test('country alone only with reviewed nationwide rule',()=>{
  for(const [q,id] of Object.entries({'Francia':'EFRAN','Alemania':null,'Chile':null,'Australia':'CSIDN','Canadá':null,'Reino Unido':'CLOND','México':null}))assert.equal(lookup(q)?.id??null,id,q);
});
test('every local handoff has a source and no free-form booking targets',()=>{
  for(const [id,r] of Object.entries(routes)) {
    const office=offices.find(x=>x.id===id);
    assert.ok(office?.jurisdiction,id);
    assert.equal(new URL(r.source).hostname,id.toLowerCase()+'.cancilleria.gob.ar');
    assert.equal(r.checked,id==='EBELG'?'2026-12-25':'2026-12-21');
    const g=guide('argentina',office);
    assert.equal(g.primary.url,r.booking || r.source,id);
    if(r.booking) assert.match(r.booking,/^https:\/\/turnos\.argentina\.gob\.ar\/turnos\/seleccionTurno\/\d+\/pais\/\d+\/prov\/\d+\/loc\/\d+(?:\/pda\/\d+)?$/);
    for(const key of ['unknown','abroad_same','transit']) assert.notEqual(guide(key,office).primary.url,g.primary.url);
    assert.match(guide('argentina',office,'past').text,/no garantiza/);
    assert.equal(guide('argentina',office,'ended').primary.url,'https://www.electoral.gob.ar/nuevo/');
  }
  assert.match(guide('argentina',lookup('Madrid')).primary.url,/cmadr.*cita/);
  assert.match(guide('argentina',lookup('Londres')).primary.url,/clond.*cambio/);
  assert.match(guide('argentina',lookup('Toronto, Canadá')).steps.join(' '),/correo/);
  assert.match(guide('argentina',lookup('Barcelona')).primary.url,/2724/);
});
test('autocomplete preserves qualified choices, including late and absent data',()=>{
  assert.equal(resolve('Vancouver',offices,{}).verified,null);
  assert.equal(resolve('Vancouver, Canadá',offices,{}).verified?.id,'CGVAN');
  assert.equal(resolve('San José',offices,cities).choices.length,6);
  assert.equal(resolve('San José',offices,cities).verified,null);
  assert.equal(suggestions('SF',offices,cities)[0],'San Francisco, CA');
  assert.ok(suggestions('Portland',offices,cities).includes('Portland, OR'));
  assert.ok(suggestions('Portland',offices,cities).includes('Portland, ME'));
  assert.equal(suggestions('Washington',offices,cities).filter(q=>q.startsWith('Washington, D')).length,1);
});
