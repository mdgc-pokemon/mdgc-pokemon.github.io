import test from 'node:test';import assert from 'node:assert/strict';
import {createRecognitionWorkflow} from '../modules/smart-recognition/workflow.js';
import {createFixtureGateway,fixtureConfig} from './recognition-fixture.js';
const mem=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
let count=0;const wf=async (gateway=createFixtureGateway(),storage=mem())=>{const w=createRecognitionWorkflow({gateway,storage,config:fixtureConfig,accountScope:'test',uuid:()=>`nonce-${++count}`,now:()=>123});await w.init();return w};
test('pending queue contains only incomplete cards with unique images',async()=>{const w=await wf();assert.deepEqual(w.list('batch').map(x=>x.id),['001','001_alt']);assert.equal(w.list('single').length,4)});
test('exact ID opens intended variant',async()=>{const w=await wf();assert.equal(w.select('single','001_alt').id,'001_alt');assert.throws(()=>w.select('single','1'),/NOT_FOUND/)});
test('single card direct save and readback removes from queue',async()=>{const g=createFixtureGateway(),w=await wf(g);w.select('single','001');const v=await w.recognize();assert.equal(v.raw.smallType,'一般');w.confirm(v.raw);const receipt=await w.submit('single');assert.equal(receipt.results[0].ok,true);assert.equal(g.getWriteCount(),1);assert.deepEqual(w.list('batch').map(r=>r.id),['001_alt'])});
test('existing data requires explicit difference confirmation',async()=>{const g=createFixtureGateway(),w=await wf(g);w.select('single','003');const v=await w.recognize();assert.throws(()=>w.confirm(v.raw),/CONFIRM_DIFFERENCES/);w.confirm(v.raw,['hp']);await w.submit('single');assert.equal(g.getWriteCount(),1)});
test('manual invalid field rejected and no writes',async()=>{const g=createFixtureGateway(),w=await wf(g);w.select('single','001');assert.throws(()=>w.confirm({hp:0}),/INVALID_FIELDS/);assert.equal(g.getWriteCount(),0)});
test('batch confirms rows without writing and saves early',async()=>{const g=createFixtureGateway(),w=await wf(g);w.select('batch','001');w.confirm((await w.recognize()).raw);assert.equal(g.getWriteCount(),0);assert.equal(w.status().batch.confirmed,1);await w.submit('batch');assert.equal(g.getWriteCount(),1)});
test('confirmed batch restores across reload and skip stays separate',async()=>{const g=createFixtureGateway(),s=mem(),w=await wf(g,s);w.select('batch','001');w.confirm((await w.recognize()).raw);w.select('batch','001_alt');w.skip();const next=await wf(g,s);assert.equal(next.status().batch.confirmed,1);assert.equal(next.status().batch.skipped,1)});
test('partial batch retains failed item for review',async()=>{const g=createFixtureGateway({failIds:['001_alt']}),w=await wf(g);for(const id of ['001','001_alt']){w.select('batch',id);w.confirm((await w.recognize()).raw);}const r=await w.submit('batch');assert.equal(r.results.filter(r=>r.ok).length,1);assert.equal(w.status().batch.needsReview,1);assert.equal(w.list('batch').find(x=>x.id==='001_alt').status,'needs-review')});
test('lost receipt after commit can retry after reload without duplicate writes',async()=>{const g=createFixtureGateway({loseFirstReceipt:true}),s=mem(),w=await wf(g,s);w.select('single','001');w.confirm((await w.recognize()).raw);await assert.rejects(w.submit('single'),/SIMULATED_TIMEOUT/);assert.equal(g.getWriteCount(),1);const next=await wf(g,s);assert.equal(next.status().pending.mode,'single');await next.submit('single');assert.equal(g.getWriteCount(),1);assert.equal(next.status().pending,null)});
test('late recognition is discarded after selection changes',async()=>{const w=await wf(createFixtureGateway({delay:15}));w.select('single','001');const p=w.recognize();w.select('single','001_alt');assert.deepEqual(await p,{discarded:true});assert.equal(w.view().id,'001_alt');assert.equal(w.view().raw,null)});
test('missing image cannot be recognized',async()=>{const w=await wf();w.select('single','004');await assert.rejects(w.recognize(),/NO_UNIQUE_CARD_IMAGE/)});
test('cannot silently submit while another scope has draft',async()=>{const w=await wf();w.select('batch','001');w.confirm((await w.recognize()).raw);w.select('single','003');const v=await w.recognize();assert.throws(()=>w.confirm(v.raw,['hp']),/OTHER_MODE_HAS_DRAFT/);assert.equal(w.status().batch.confirmed,1)});
test('stale readback keeps pending and prevents duplicate logical request',async()=>{const g=createFixtureGateway(),realList=g.list;let corrupt=false;g.list=async()=>{const data=await realList();if(corrupt)data.records.find(r=>r.id==='001').hp=999;return data};const w=await wf(g);w.select('single','001');w.confirm((await w.recognize()).raw);corrupt=true;await assert.rejects(w.submit('single'),/READBACK_MISMATCH/);assert.equal(w.status().pending.mode,'single');corrupt=false;await w.submit('single');assert.equal(g.getWriteCount(),1)});
test('saving only current batch card leaves earlier reviewed card pending for database submission',async()=>{
 const g=createFixtureGateway(),w=await wf(g);
 for(const id of ['001','001_alt']){w.select('batch',id);w.confirm((await w.recognize()).raw)}
 const r=await w.submit('batch','001_alt');assert.deepEqual(r.results.map(x=>x.id),['001_alt']);assert.equal(w.status().batch.confirmed,1);assert.equal(g.getWriteCount(),1);
 assert.equal((await g.list()).records[0].hp,'');await w.submit('batch');assert.equal(g.getWriteCount(),2);assert.equal((await g.list()).records[0].hp,'120');
});
test('pending receipt permits direct selection and OCR of a different card; reconcile never resends',async()=>{
 const g=createFixtureGateway({loseFirstReceipt:true}),storage=mem(),w=await wf(g,storage);
 w.select('single','001');w.confirm((await w.recognize()).raw);await assert.rejects(w.submit('single'));
 const reopened=await wf(g,storage);
 assert.equal(reopened.select('single','001_alt').id,'001_alt');
 assert.equal((await reopened.recognize()).raw.bigMove,'測試水招');
 assert.ok(reopened.status().pending);assert.throws(()=>reopened.confirm({bigMove:'測試水招'}),/UNRESOLVED/);
 assert.ok((await reopened.reconcile())[0].ok);assert.equal(reopened.status().pending,null);
 assert.equal(reopened.view().id,'001_alt');assert.equal(g.getWriteCount(),1);
});
