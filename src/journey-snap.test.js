import { contactPayload,sendContact,socialLinks } from './contact.js';
import { automationGraph } from './work-network.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { wheelStep,transitionOffset,viewOpacity,CREDENTIAL_SCREEN,TIMELINE_STOPS } from './journey.js';
import { galleryLayout,GALLERY_CARD_COUNT } from './timeline-layout.js';
import { galleryPhotos } from './personal-content.js';
import { credentialExhibits } from './credential-art.js';
test('one wheel gesture produces one complete step even with trackpad momentum',()=>{
  const s={lastAt:-Infinity,lockedUntil:0,total:0,blocked:false};
  assert.equal(wheelStep(s,15,0),0);assert.equal(wheelStep(s,20,10),1);
  for(let t=30;t<1500;t+=30)assert.equal(wheelStep(s,70,t),0);
  assert.equal(wheelStep(s,60,1800),1);assert.equal(wheelStep(s,-60,3000),-1);
});
test('successive deliberate scrolls are accepted during the previous transition',()=>{
  const state={lastAt:-Infinity,lockedUntil:0,total:0,blocked:false};
  for(let t=0;t<3600;t+=600){
    assert.equal(wheelStep(state,100,t),1);
    assert.equal(wheelStep(state,40,t+25),0);
    assert.equal(wheelStep(state,10,t+70),0);
  }
  assert.equal(wheelStep(state,-100,4000),-1);
});
test('direct menu jumps only render their source and destination views',()=>{
  const t={from:0,to:CREDENTIAL_SCREEN,blend:.5,direction:1};
  assert.equal(transitionOffset(0,CREDENTIAL_SCREEN/2,t),-.5);assert.equal(transitionOffset(CREDENTIAL_SCREEN,CREDENTIAL_SCREEN/2,t),.5);
  assert.equal(transitionOffset(3,CREDENTIAL_SCREEN/2,t),2);
});
test('scene materials fade monotonically before visibility is removed',()=>{
  assert.equal(viewOpacity(0),1);assert.equal(viewOpacity(1),0);assert.equal(viewOpacity(-1),0);
  let before=1;
  for(let offset=0;offset<=1;offset+=.01){const alpha=viewOpacity(offset);assert.ok(alpha<=before&&alpha>=0);before=alpha;}
  assert.ok(viewOpacity(.5)>.49&&viewOpacity(.5)<.51);assert.ok(viewOpacity(.95)<.01);
});
test('extended cloud gallery has local variety and photographs throughout the journey',()=>{
  assert.equal(GALLERY_CARD_COUNT,162);assert.ok(galleryPhotos.length>=30);
  assert.equal(new Set(galleryPhotos.map(p=>p.image)).size,galleryPhotos.length);
  for(const aspect of [320/740,390/844,1440/900]){
    const cards=galleryLayout(aspect);assert.equal(cards.length,GALLERY_CARD_COUNT);
    assert.ok(cards.every(c=>Object.values(c).every(Number.isFinite)));
    for(let stop=0;stop<TIMELINE_STOPS;stop++)assert.ok(cards.filter(c=>c.z-stop*12<7.5&&c.z-stop*12>-125).length>10);
    assert.ok(cards.some(c=>c.x<0)&&cards.some(c=>c.x>0));
  }
});

test('credential preview artwork is high resolution and explicitly marked as a sample',()=>{
  assert.ok(credentialExhibits.length>0);
  assert.equal(new Set(credentialExhibits.map(item=>item.image)).size,credentialExhibits.length);
  for(const item of credentialExhibits.filter(item=>item.sample)){
    const svg=decodeURIComponent(item.image.split(',')[1]);
    assert.match(svg,/width="1440"/);assert.match(svg,/NOT AN ISSUED CREDENTIAL/);
    assert.equal(item.issuer,undefined);
  }
});

test('AI exhibit graph is finite, connected and stable between visits',()=>{
 const graph=automationGraph();assert.deepEqual(graph,automationGraph());assert.equal(graph.nodes.length,48);
 assert.ok(graph.nodes.flat().every(Number.isFinite));
 const seen=new Set([0]);for(let i=0;i<48;i++)for(const [a,b] of graph.edges){if(seen.has(a))seen.add(b);}
 assert.equal(seen.size,graph.nodes.length);
 assert.ok(graph.edges.every(([a,b])=>a!==b&&a>=0&&b<48));
});

test('contact payload preserves the CV service, fixed recipient and all visitor fields',()=>{
 const payload=contactPayload({name:' A & B ',email:'visitor@example.com',subject:'Hello & cc=elsewhere@example.com',message:'Line one\nLine two + tiếng Việt',phone:'+84 123456789',to_email:'attacker@example.com'});
 assert.equal(payload.service_id,'service_lkqgi5a');assert.equal(payload.template_id,'template_2vnop2l');
 assert.equal(payload.template_params.to_email,'contact@anhdevcrypto.com');assert.equal(payload.template_params.from_name,'A & B');
 assert.equal(payload.template_params.from_phone,'+84 123456789');assert.match(payload.template_params.message,/Line two \+ tiếng Việt/);
 assert.equal(socialLinks.length,4);assert.ok(socialLinks.every(link=>new URL(link.url).protocol==='https:'));
 assert.throws(()=>contactPayload({name:' ',email:'invalid',message:'message'}));
});

test('contact submission resolves only on provider success and preserves failures',async()=>{
 const fields={name:'Visitor',email:'visitor@example.com',message:'Hello'};
 let calls=0;
 await sendContact(fields,async(url,options)=>{
  calls++;assert.equal(url,'https://api.emailjs.com/api/v1.0/email/send');assert.equal(options.method,'POST');
  assert.equal(JSON.parse(options.body).template_params.from_email,fields.email);return {ok:true,status:200};
 });assert.equal(calls,1);
 await assert.rejects(sendContact(fields,async()=>({ok:false,status:429})),/Too many/);
 await assert.rejects(sendContact(fields,async()=>({ok:false,status:400})),/could not be sent/);
 await assert.rejects(sendContact(fields,async()=>{throw new TypeError('Offline');}),/Offline/);
});
