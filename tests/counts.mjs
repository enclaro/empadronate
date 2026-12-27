import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from '../analytics/worker.mjs';
const db=new DatabaseSync(':memory:');db.exec(readFileSync('analytics/schema.sql','utf8'));
const DB={prepare(sql){return {bind(...params){return ()=>db.prepare(sql).run(...params)}}},batch(q){q.forEach(run=>run())}};
const origin='https://empadronate.com';
function send(body,headers={},path='/v1/count'){
  const request=new Request('https://counts.empadronate.com'+path,{method:body?'POST':'GET',headers:{origin,'user-agent':'Android Mobile','content-length':String(body?.length||0),...headers},body});
  request.cf={country:'US'};return worker.fetch(request,{DB});
}
const rows=()=>db.prepare('SELECT * FROM totals').all();
test('first visit trims expired daily totals, not the cutoff day',()=>{
 const d=new DatabaseSync(':memory:');d.exec(readFileSync('analytics/schema.sql','utf8'));
 d.exec(`INSERT INTO totals VALUES(date('now','-90 days'),'source','direct',3),(date('now','-89 days'),'e','roll',1),(date('now'),'e','visit',1)`);
 assert.deepEqual(d.prepare('select key from totals order by day').all().map(r=>r.key),['roll','visit']);d.close();
});
test('no reads, identifiers, arbitrary labels, cross-origin or private requests',async()=>{
 for(const args of [[],['e:visit',{origin:'null'}],['e:visit',{origin:origin+'.other'}],['e:visit',{dnt:'1'}],['e:start',{'sec-gpc':'1'}],['e:visit',{},'/v1/count?a=1'],['e:start',{'content-type':'application/json'}],['city:raw'],['office:ABCDE'],['e:visit:ar'],['e:visit\n'],['source:https://x.com'],['source:abc'],['country:US'],['device:desktop'],['city:'+('a'.repeat(70))]]){const r=await send(...args);assert.equal(await r.text(),'');assert.notEqual(r.status,500)}
 assert.deepEqual(rows(),[]);
});
test('aggregate UTC counters only, valid offices, no combined dimensions',async()=>{
 const offices=JSON.parse(readFileSync('data/consulates.json'));for(const body of ['e:visit','e:visit','source:x','city:seattle','e:mail_inquiry',...offices.map(o=>'office:'+o.id)]){const r=await send(body);assert.equal(r.status,204);assert.equal(r.headers.get('Access-Control-Allow-Origin'),origin)}
 assert.equal(rows().length,offices.length+6);for(const row of rows()){assert.deepEqual(Object.keys(row),['day','kind','key','n']);assert.equal(row.day,new Date().toISOString().slice(0,10));assert.equal(row.n,['visit','US','mobile'].includes(row.key)?2:1)}
});
