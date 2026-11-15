import { WORK_PHOTO_COUNT,workOrbitPose } from './work-orbit.js';
import { credentialOffset,credentialTarget,credentialPose,credentialTransitionPose } from './credential-carousel.js';
import { mobileExhibitLayout,isCompactViewport } from './mobile-layout.js';
import { swipeStep } from './journey.js';
import { existsSync } from 'node:fs';
import { documentProjection,documentCssTransform } from './document-framing.js';
import { filterSceneHits } from './scene-interaction.js';
import { contactPayload,sendContact,socialLinks } from './contact.js';
import { automationGraph } from './work-network.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { wheelStep,transitionOffset,viewOpacity,CREDENTIAL_SCREEN,TIMELINE_STOPS,workTransitionPose } from './journey.js';
import { galleryLayout,GALLERY_CARD_COUNT } from './timeline-layout.js';
import { galleryPhotos } from './personal-content.js';
import { credentialExhibits } from './credential-art.js';
test('one wheel gesture produces one complete step even with trackpad momentum',()=>{
  const s={lastAt:-Infinity,lockedUntil:0,total:0,blocked:false};
  assert.equal(wheelStep(s,15,0),0);assert.equal(wheelStep(s,20,10),1);
  for(let t=30;t<1500;t+=30)assert.equal(wheelStep(s,70*Math.exp(-t/170),t),0);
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

test('milestones use seven distinct supplied photographs and document bounds',()=>{
 assert.equal(credentialExhibits.length,7);
 assert.equal(new Set(credentialExhibits.map(item=>item.image)).size,7);
 for(const item of credentialExhibits){
   assert.ok(item.title&&item.issuer&&item.year);
   assert.ok(existsSync(new URL('../public'+item.image,import.meta.url)));
   assert.ok(item.aspect>1&&item.aspect<2);
   assert.equal(item.crop.length,4);
   assert.ok(item.crop.flat().every(v=>v>=0&&v<=1));
 }
 assert.equal(credentialExhibits.find(item=>item.title.includes('Startup')).title,'Second Prize - Startup Idea Competition');
 assert.ok(credentialExhibits.every(item=>!item.image.includes('20210204')));
});

test('paper projection maps all crop corners exactly and CSS reverses it at any frame size',()=>{
 const corners=[[0,0],[1,0],[1,1],[0,1]];
 for(const item of credentialExhibits){
   const matrix=documentProjection(item.crop).elements;
   corners.forEach(([x,y],i)=>{
     const w=matrix[2]*x+matrix[5]*y+matrix[8];
     assert.ok(Math.abs((matrix[0]*x+matrix[3]*y+matrix[6])/w-item.crop[i][0])<1e-9);
     assert.ok(Math.abs((matrix[1]*x+matrix[4]*y+matrix[7])/w-item.crop[i][1])<1e-9);
   });
   for(const width of [320,780]){
     const height=width/item.aspect;
     const css=documentCssTransform(item.crop,width,height).slice(9,-1).split(',').map(Number);
     item.crop.forEach(([u,v],i)=>{
       const x=u*width,y=v*height,w=css[3]*x+css[7]*y+css[15];
       assert.ok(Math.abs((css[0]*x+css[4]*y+css[12])/w-corners[i][0]*width)<1e-6);
       assert.ok(Math.abs((css[1]*x+css[5]*y+css[13])/w-corners[i][1]*height)<1e-6);
     });
   }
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
 assert.equal(socialLinks.length,5);assert.ok(socialLinks.every(link=>new URL(link.url).protocol==='https:'));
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

test('scene picking rejects hidden ancestors and objects belonging to another chapter',()=>{
 const root={visible:true,userData:{interactionScreen:2},parent:null};
 const object={visible:true,userData:{},parent:root};
 const hit={object};
 assert.equal(filterSceneHits([hit],{current:1}).length,0);
 assert.equal(filterSceneHits([hit],{current:2}).length,1);
 root.visible=false;assert.equal(filterSceneHits([hit],{current:2}).length,0);root.visible=true;
 const direct={current:2,transition:{from:1,to:2,blend:.2}};
 assert.equal(filterSceneHits([hit],direct).length,0);
 direct.transition.blend=.7;assert.equal(filterSceneHits([hit],direct).length,1);
 assert.equal(filterSceneHits([{object:{visible:true,parent:null}}],{current:2}).length,0);
});

test('work transitions fade out and in while travelling in opposite directions',()=>{
 const t={from:2,to:2,workFrom:0,workTo:1,blend:0};
 assert.equal(workTransitionPose(t).opacity,1);
 t.blend=.25;const out=workTransitionPose(t);assert.ok(out.opacity>0&&out.opacity<1&&out.x<0&&out.z<0);
 t.blend=.5;assert.equal(workTransitionPose(t).opacity,0);
 t.blend=.75;const incoming=workTransitionPose(t);assert.equal(incoming.opacity,out.opacity);assert.ok(incoming.x>0);
 t.blend=1;assert.deepEqual(workTransitionPose(t),{opacity:1,x:0,z:0,rotationY:0,scale:1});
 t.blend=.25;assert.equal(workTransitionPose({...t,workFrom:1,workTo:0}).x,-out.x);
 assert.equal(workTransitionPose(t,false).opacity,1);
});

test('mobile exhibits leave room for copy and controls across phone and tablet sizes',()=>{
 for(const [width,height] of [[320,568],[375,667],[390,844],[430,932],[768,1024]]){
   const layout=mobileExhibitLayout(width,height);
   assert.ok(layout.workWidth<=width*.86+1e-6);
   assert.ok(layout.workTop>=218);
   assert.ok(layout.workTop+layout.workHeight+104<=height-128);
   assert.ok(layout.certificateBottom+12+88<=height-128);
   assert.ok(layout.certificateScale>0&&layout.certificateScale<=.4);
 }
});
test('chapter swipes require a deliberate vertical gesture, preserving horizontal gallery drags',()=>{
 assert.equal(swipeStep(0,90),1);assert.equal(swipeStep(10,-90),-1);
 assert.equal(swipeStep(80,70),0);assert.equal(swipeStep(200,80),0);
 assert.equal(swipeStep(0,55),0);assert.equal(swipeStep(0,0),0);
});

test('tablet portrait and phone landscape use the same layout decision throughout the scene',()=>{
 assert.equal(isCompactViewport(768,1024),true);
 assert.equal(isCompactViewport(390,844),true);
 assert.equal(isCompactViewport(844,390),false);
 assert.equal(isCompactViewport(667,375),false);
 assert.equal(isCompactViewport(1024,768),false);
});

test('notch and home-indicator insets keep exhibit copy above the transport',()=>{
 for(const [width,height,top,bottom] of [[375,667,44,34],[390,844,47,34],[430,932,59,34]]){
   const layout=mobileExhibitLayout(width,height,top,bottom);
   assert.ok(layout.workTop>=218+top);
   assert.ok(layout.workTop+layout.workHeight+104<=height-128-bottom);
   assert.ok(layout.certificateBottom+100<=height-128-bottom);
 }
});

test('credential carousel wraps indefinitely in either direction and selects the nearest matching document',()=>{
 const count=7;
 for(const position of [-1001,-8,-1,0,6,7,1001]){
   const front=((position%count)+count)%count;
   assert.equal(credentialOffset(front,position,count),0);
   for(let index=0;index<count;index++){
     const target=credentialTarget(position,index,count);
     assert.ok(Math.abs(target-position)<=count/2);
     assert.equal(((target%count)+count)%count,index);
   }
 }
 for(let step=0;step<28;step++)assert.equal(credentialOffset(step%count,step,count),0);
 assert.equal(credentialOffset(0,6.9,count),credentialOffset(0,-.1,count));
});
test('credential deck overlaps vertically in a compact footprint and keeps the selected document in front',()=>{
 const front=credentialPose(0),left=credentialPose(-1),right=credentialPose(1);
 assert.ok(front.z===0);assert.ok(left.z<front.z&&right.z<front.z);
 assert.ok(left.y<0&&right.y>0);assert.ok(Math.abs(left.x-right.x)<4.45);
 assert.equal(credentialPose(3).visible,false);
 const poses=[-2,-1,0,1,2].map(credentialPose);
 const width=Math.max(...poses.map(p=>p.x+2.3*p.scale))-Math.min(...poses.map(p=>p.x-2.3*p.scale));
 const height=Math.max(...poses.map(p=>p.y+1.85*p.scale))-Math.min(...poses.map(p=>p.y-1.85*p.scale));
 assert.ok(width/height<1.5);
});

test('credential transitions lift the incoming card and recess the departing card, then settle exactly',()=>{
 const state={from:0,to:1,value:.5,blend:.5};
 const incoming=credentialTransitionPose(1,state,7),outgoing=credentialTransitionPose(0,state,7);
 assert.ok(incoming.z<0&&incoming.rotationX<0&&incoming.y>credentialPose(.5).y);
 assert.ok(outgoing.z<0&&outgoing.z>-.55&&outgoing.opacity===1&&outgoing.rotationY<0);
 const reduced=credentialTransitionPose(1,state,7,false);
 assert.equal(reduced.rotationX,0);assert.equal(reduced.opacity,1);
 const settled=credentialTransitionPose(1,{...state,value:1,blend:1},7);
 assert.equal(settled.opacity,1);assert.equal(settled.rotationX,0);assert.ok(settled.z===0);
 const reverse=credentialTransitionPose(0,{from:1,to:0,value:.5,blend:.5},7);
 assert.ok(reverse.z<0&&reverse.rotationY<0);
});

test('departing credentials never dive behind their destination and reappear on the final frame',()=>{
 for(const [from,to] of [[0,1],[1,0],[6,7],[0,-1],[0,3]]){
   const outgoingIndex=((from%7)+7)%7,incomingIndex=((to%7)+7)%7;
   let previousOut=0,previousIn=credentialPose(credentialOffset(incomingIndex,from,7)).z;
   for(let step=0;step<=100;step++){
     const blend=step/100,ease=blend*blend*(3-2*blend),value=from+(to-from)*ease;
     const state={from,to,blend,value};
     const outgoing=credentialTransitionPose(outgoingIndex,state,7),incoming=credentialTransitionPose(incomingIndex,state,7);
     assert.ok(outgoing.z<=previousOut+1e-9);assert.ok(incoming.z>=previousIn-1e-9);
     assert.equal(outgoing.opacity,1);assert.equal(incoming.opacity,1);
     previousOut=outgoing.z;previousIn=incoming.z;
   }
 }
});

test('Work keeps its curved upright gallery and closes the same row into an unlimited loop',()=>{
 const front=workOrbitPose(2,0);assert.ok(front.z===0);assert.equal(front.x,0);
 assert.ok(WORK_PHOTO_COUNT>5);
 for(let index=0;index<WORK_PHOTO_COUNT;index++){
   const initial=workOrbitPose(index,.3);
   for(const turn of [-100,1,100]){
     const repeated=workOrbitPose(index,.3+turn*Math.PI*2);
     for(const key of ['x','y','z','rotationY','rotationZ'])assert.ok(Math.abs(initial[key]-repeated[key])<1e-9);
   }
   assert.ok(initial.z<=0&&initial.z>=-9);
   assert.ok(Math.abs((initial.x/6.2)**2+((initial.z+4.5)/4.5)**2-1)<1e-9);
 }
 const end=workOrbitPose(WORK_PHOTO_COUNT,0),start=workOrbitPose(0,0);
 assert.ok(Math.abs(end.x-start.x)<1e-9&&Math.abs(end.z-start.z)<1e-9);
});

test('sustained wheel input progresses without requiring an artificial pause',()=>{
 const state={lastAt:-Infinity,lockedUntil:0,total:0,blocked:false},steps=[];
 for(let time=0;time<=2880;time+=80)if(wheelStep(state,70,time))steps.push(time);
 assert.deepEqual(steps,[0,960,1920,2880]);
});
test('an intentional wheel reversal interrupts the lock while minor trackpad noise does not',()=>{
 const state={lastAt:-Infinity,lockedUntil:0,total:0,blocked:false};
 assert.equal(wheelStep(state,100,0),1);
 assert.equal(wheelStep(state,-3,40),0);
 assert.equal(wheelStep(state,-100,80),-1);
 assert.equal(wheelStep(state,100,120),1);
});

test('small continuous trackpad packets still advance after the current view transition',()=>{
 const state={lastAt:-Infinity,lockedUntil:0,total:0,blocked:false},steps=[];
 for(let time=0;time<=3300;time+=16)if(wheelStep(state,5,time))steps.push(time);
 assert.deepEqual(steps,[80,1120,2160,3200]);
});
test('a deliberate reversal can accumulate from small trackpad packets',()=>{
 const state={lastAt:-Infinity,lockedUntil:0,total:0,blocked:false};
 assert.equal(wheelStep(state,100,0),1);
 for(let i=1;i<=5;i++)assert.equal(wheelStep(state,-5,i*16),0);
 assert.equal(wheelStep(state,-5,96),-1);
});
