import test from 'node:test';
import assert from 'node:assert/strict';
import { getVisitorId,fetchVisitorCount } from './visitors.js';

const id='c49e75d6-cb57-4c84-a4cd-2a6b0e4d79db';
test('reloads reuse the saved browser ID',()=>{
  const values=new Map(),storage={getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)};
  let generated=0;
  const generate=()=>{generated++;return id;};
  assert.equal(getVisitorId(storage,generate),id);
  assert.equal(getVisitorId(storage,generate),id);
  assert.equal(generated,1);
});
test('blocked storage does not create a visitor',()=>{
  const storage={getItem(){throw new Error('Blocked');}};
  assert.equal(getVisitorId(storage,()=>id),null);
});
test('corrupt stored IDs are replaced',()=>{
  let saved='invalid';
  const storage={getItem:()=>saved,setItem:(_key,value)=>{saved=value;}};
  assert.equal(getVisitorId(storage,()=>id),id);
  assert.equal(saved,id);
});
test('registration posts only the visitor ID; read-only requests do not increment',async()=>{
  for(const visitorId of [id,null]){
    const count=await fetchVisitorCount('/www/visitors',visitorId,async(url,options)=>{
      assert.equal(url,'/www/visitors');
      assert.equal(options.method,visitorId?'POST':'GET');
      assert.equal(options.credentials,'omit');
      assert.deepEqual(options.body?JSON.parse(options.body):null,visitorId?{visitorId}:null);
      return {ok:true,json:async()=>({data:{domain:'example.com',visitors:42}})};
    });
    assert.equal(count,42);
  }
});
test('API failures and invalid counts are rejected',async()=>{
  await assert.rejects(fetchVisitorCount('/visitors',id,async()=>({ok:false})));
  for(const visitors of [-1,1.2,'42',null,Number.MAX_SAFE_INTEGER+1]){
    await assert.rejects(fetchVisitorCount('/visitors',id,async()=>({ok:true,json:async()=>({data:{visitors}})})));
  }
});
