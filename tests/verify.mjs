import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as geo from '../js/geo.js';
import * as flow from '../js/booking.js';
import { SITE_CONFIG } from '../js/config.js';
const data = name => JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url)));
const offices = data('consulates');
test('only active embassies and consulates have directory entries', () => {
  assert.equal(offices.length,154);
  assert.equal(new Set(offices.map(o=>o.id)).size, offices.length);
  assert.equal(offices.find(o=>o.id==='CLANG').countryCode,'US');
  assert.ok(!offices.some(o=>['ELUCI','CLOSA','DIGAC','ENAUN'].includes(o.id)));
  for (const o of offices) {
    assert.ok(o.name && o.country && o.city && o.region && o.type);
    assert.ok(o.jurisdiction === null || o.jurisdiction.length > 0);
    assert.equal(o.website,`https://www.cancilleria.gob.ar/es/representaciones/${o.id.toLowerCase()}`);
    assert.ok(!('turnosUrl' in o || 'email' in o));
  }
  assert.equal(offices.find(o=>o.id==='EESPA').jurisdiction,null);
});test('source files pin the LA pilot independently of any office coordinates',()=>{
  const cities=data('cities');
  assert.deepEqual(cities['San Francisco'],['CA']);
  assert.ok(cities.Portland.includes('OR') && cities.Portland.includes('ME'));
  assert.equal(Object.keys(data('states')).length,56);
  assert.equal(data('sources').counts.offices,offices.length);
});test('calendar is projected; no invented end-of-day time, boundaries in Argentina',()=>{
  const c=SITE_CONFIG.calendar;
  assert.equal(c?.status,'projected');
  assert.equal(c.confirmation,null);
  assert.equal(c.election,'2027-10-24');
  assert.equal(c.cutoff,'2027-04-17');
  assert.equal(c.ordinaryCutoff,'2027-04-27');
  assert.equal((Date.parse(c.election)-Date.parse(c.ordinaryCutoff))/86400000,180);
  assert.equal(new Date(c.election).getUTCDay(),0);
  assert.equal((Date.parse(c.election)-Date.parse(c.cutoff))/86400000,190);
  assert.equal(flow.countdown(new Date('2027-04-17T02:59:59Z')).days,1);
  assert.equal(flow.countdown(new Date('2027-04-17T03:00:00Z')).phase,'today');
  assert.equal(flow.countdown(new Date('2027-04-18T03:00:00Z')).phase,'past');
  assert.equal(flow.countdown(new Date('2027-10-25T03:00:00Z')).phase,'ended');
  assert.throws(()=>flow.countdown(new Date(),{...c,status:'confirmed'}));
  assert.match(flow.countdown(new Date('2027-02-01'),{...c,status:'confirmed',confirmation:'https://www.electoral.gob.ar/'}).label,/confirmad/i);
});const cities=data('cities'), states=data('states');
const lookup=q=>geo.resolve(q,offices,cities);
test('routing uses jurisdiction, never rankings, city prefixes or US code collisions',()=>{
  assert.equal(typeof geo.resolve,'function');
  for(const [q,id] of Object.entries({
    'San Francisco':'CLANG','San Francisco, CA':'CLANG','SF Bay Area':'CLANG',
    'San Francisco, California, USA':'CLANG','Los Ángeles, CA':'CLANG',
    'San Diego, TX':'CHOUS','Seattle':'CLANG','Guam':'CLANG','Samoa Americana':'CLANG',
    'Hawái':'CLANG','Washington State':'CLANG','Washington, D.C.':'EEEUU',
    'Austin, Texas':'CHOUS','Miami, FL':'CMIAM','Atlanta, GA':'CATLA','Nueva York':'CNYOR',
    'Colorado':'CHOUS','Illinois':'CCHIC','Portland, ME':'CNYOR','Oregon':'CLANG',
    'Málaga, España':'CCADI','Valencia, España':'CBARC','Andorra':'CBARC',
    'Madrid':'CMADR','Mallorca':'CMALL','Londres':'CLOND','Sydney':'CSIDN'
  })) assert.equal(lookup(q).verified?.id,id,q);
  for (const q of ['San','San Francisco, Argentina','CA','Washington','Portland','San José','London, ZZ','USA','España','zzzzz','<script>','Perú','Georgia','Nueva','__proto__'])
    assert.equal(lookup(q).verified,null,q);
  assert.equal(lookup('España').candidates.length,7);
  assert.equal(lookup('EE. UU.').candidates.length,7);
  assert.ok(lookup('Portland').choices.includes('Portland, OR'));
  assert.equal(lookup('San Francisco, Córdoba').candidates.length,0);
  assert.equal(lookup('San Francisco, CA').verified.website,'https://www.cancilleria.gob.ar/es/representaciones/clang');
  for(const code of Object.keys(states)) assert.ok(geo.usOffice(code),code);
});
test('offline position only suggests an area, no nearest office outside US',()=>{
  assert.equal(typeof geo.suggestArea,'function');
  for(const [latitude,longitude,expected] of [[37.7749,-122.4194,'CA'],[34.05,-118.24,'CA'],[47.6,-122.33,null],[47.6,-122.31,'WA'],[32.52,-117.03,null],[49.28,-123.12,null],[0,0,null],[0,190,null],[NaN,0,null]]){
    assert.equal(geo.suggestArea({latitude,longitude,accuracy:50},states)?.code??null,expected);
  }
  assert.equal(geo.suggestArea({latitude:37.77,longitude:-122.4,accuracy:80000},states),null);
});test('guide routes by DNI, not by booking intent or location alone',()=>{
  assert.equal(typeof flow.guide,'function');
  const la=lookup('San Francisco').verified,links=SITE_CONFIG.officialLinks;
  assert.equal(flow.guide('',la),null);
  assert.equal(flow.guide('abroad_same',la).primary.url,links.padron);
  assert.equal(flow.guide('abroad_same',null).primary.url,links.padron);
  assert.equal(flow.guide('transit',la).primary.url,links.ext);
  assert.equal(flow.guide('unknown',la).primary.url,links.padron);
  for(const key of ['argentina','abroad_old']) {
    const change=flow.guide(key,la);
    assert.equal(change.primary.url,'https://turnos.argentina.gob.ar/turnos/seleccionTurno/2809/pais/28/prov/70/loc/2878/pda/3612');
    assert.equal(change.secondary.url,links.dni);
    assert.match(change.steps.join(' '),/precarga/i);
    assert.match(change.steps.join(' '),/comprobante/);
    assert.equal(flow.guide(key,null).primary.url,'#buscador');
    assert.equal(flow.guide(key,lookup('Madrid').verified).primary.url,'https://cmadr.cancilleria.gob.ar/es/1-obtener-cita-para-para-tramitar-dni-y-pasaportes-snt');
    assert.match(flow.guide(key,la,'past').text,/no garantiza/);
  }
  assert.equal(flow.guide('argentina',la,'ended').primary.url,links.cne);
  assert.equal(SITE_CONFIG.explainerVideo,null);
});
test('country filtering excludes Puerto España and state suggestions round-trip',()=>{
  assert.equal(geo.filterOffices('España',offices).length,7);
  assert.ok(geo.filterOffices('España',offices).every(o=>o.countryCode==='ES'));
  assert.equal(lookup('Washington State, EE. UU.').verified.id,'CLANG');
  assert.equal(lookup('London, CA').verified.id,'CLANG');
  assert.equal(lookup('London, United Kingdom').verified.id,'CLOND');
  assert.equal(lookup('Washington, DC, USA').verified.id,'EEEUU');
  assert.ok(geo.suggestions('London',offices,cities).includes('London, Reino Unido'));
  const la=geo.suggestions('Los Angeles',offices,cities).map(geo.normalizeText);
  assert.equal(new Set(la).size,la.length);
  for (const [code,area] of Object.entries(states)) {
    const q=geo.areaLabel(code,area.name);
    assert.equal(lookup(q).verified?.id,geo.usOffice(code),q);
  }
});
