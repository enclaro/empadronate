import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {worldIndex,readWorld,worldDistrict} from '../js/world.js';
import {resolve} from '../js/geo.js';
const load=f=>readFileSync(new URL('../data/'+f,import.meta.url));
const db=await readWorld(load('world.gz')), offices=JSON.parse(load('consulates.json'));
const search=worldIndex(db),district=x=>worldDistrict(x,offices,db);
test('international prefixes, aliases, accented and qualified searches',()=>{
 for(const [q,cc] of Object.entries({Luxem:'LU',Luxemburgo:'LU',Luxembourg:'LU',Luxemburg:'LU','Lëtzebuerg':'LU',Natal:'BR','Natal Brasil':'BR','Natal Brazil':'BR','Natal Rio Grande do Norte':'BR','San Francisco CA':'US',Mossoro:'BR',Reykjavik:'IS',Ulaanbaatar:'MN',Katmandu:'NP'}))assert.equal(search(q)[0]?.cc,cc,q);
 assert.ok(search('Natal').some(x=>x.cc==='ID'));
 assert.equal(search('zzzzzz').length,0);
});
test('jurisdiction by selected country and administrative district, not distance',()=>{
 for(const [q,cc,id] of [['Luxem','LU','EBELG'],['Esch-sur-Alzette','LU','EBELG'],['Natal','BR','CRECI'],['Mossoró','BR','CRECI'],['Natal','ID','EISIA'],['São Paulo','BR','CPABL'],['Vancouver','CA','CGVAN'],['Vancouver','US','CLANG'],['Ottawa','CA','CMREA'],['Toronto','CA','CTORO'],['Madrid','ES','CMADR'],['Málaga','ES','CCADI'],['León','ES','CVIGO'],['Portland','US','CLANG'],['San Francisco','US','CLANG'],['San José','CR','ERICA'],['Florianopolis','BR','CFLOR'],['Roma','IT','CROMA'],['Berlín','DE','EALEM'],['Montevideo','UY','CMDEO'],['Santiago','CL','CSIGO'],['Cancun','MX','CPCAR']]){
 const x=search(q).find(x=>x.cc===cc);assert.ok(x,q);assert.equal(district(x).verified?.id,id,q+' '+cc);
 }
 const x=search('Natal')[0];assert.equal(worldDistrict(x,offices.filter(o=>o.id!=='CRECI'),db).verified,null);
 assert.equal(worldDistrict(x,offices,{...db,centers:{}}).verified.id,'CRECI');
 assert.equal(district(search('Buenos Aires')[0]).nearest,null);
 assert.equal(district(search('Buenos Aires')[0]).verified,null);
 const ambiguous=district(search('Londrina')[0]);assert.equal(ambiguous.verified,null);assert.equal(ambiguous.nearest.countryCode,'BR');
 assert.equal(resolve('Natal',offices,{}).verified,null);
 assert.equal(resolve('Natal, Brasil',offices,{}).verified.id,'CRECI');
 assert.equal(resolve('Luxemburgo',offices,{}).verified.id,'EBELG');
});
