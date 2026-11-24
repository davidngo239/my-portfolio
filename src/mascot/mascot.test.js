import test from 'node:test';
import assert from 'node:assert/strict';
import { mascotConfig, routeAllowed, canExplore } from './config.ts';
import { MascotEngine } from './engine.ts';
import { navigationGraph, landing, DOMPlatforms } from './platforms.ts';
import { abortable, chatTextParts, demoChatProvider } from './chat.ts';

test('chat formats assistant emphasis and code while leaving HTML as text', () => {
  assert.deepEqual(chatTextParts('**Chào** `Bii` <img> **'), [
    { kind: 'bold', text: 'Chào' }, { kind: 'text', text: ' ' },
    { kind: 'code', text: 'Bii' }, { kind: 'text', text: ' <img> **' },
  ]);
});
import { monitorChatProvider } from './monitor-chat.js';
import { fitChatLayout, placePlayPanel, readChatLayout, resizeChatLayout, saveChatLayout } from './chat-layout.js';

test('play panel opens above its launcher and fits the space available on mobile', () => {
  assert.deepEqual(placePlayPanel({ top: 810, right: 1354 }, 1366, 944),
    { left: 1002, top: 74, width: 352, height: 728 });
  assert.deepEqual(placePlayPanel({ top: 550, right: 378 }, 390, 684),
    { left: 26, top: 8, width: 352, height: 534 });
});

test('a saved chat box fits inside a smaller viewport after reload', () => {
  assert.deepEqual(fitChatLayout({ left: 490, top: 680, width: 420, height: 510 }, 390, 844),
    { left: 8, top: 326, width: 374, height: 510 });
});

test('resizing from the northwest keeps the opposite corner fixed within size limits', () => {
  const box = { left: 100, top: 100, width: 350, height: 400 };
  assert.deepEqual(resizeChatLayout(box, 'nw', -200, 300, 800, 600),
    { left: 8, top: 320, width: 442, height: 180 });
  assert.deepEqual(resizeChatLayout(box, 'e', 700, 300, 800, 600),
    { left: 100, top: 100, width: 692, height: 400 });
});

test('unpinning clears geometry and ignores layouts saved by older versions without a pin', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let stored = null;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: () => stored, setItem: (_key, value) => { stored = value; }, removeItem: () => { stored = null; },
  } });
  t.after(() => { if (original) Object.defineProperty(globalThis, 'localStorage', original); else delete globalThis.localStorage; });
  const layout = { left: 20, top: 30, width: 400, height: 450, pinned: true };
  saveChatLayout(layout);
  assert.deepEqual(readChatLayout(), layout);
  saveChatLayout(null);
  assert.equal(stored, null);
  stored = JSON.stringify({ ...layout, pinned: false });
  assert.equal(readChatLayout(), null);
  assert.equal(stored, null);
});

test('a fresh Bii provider restores only the saved conversation for the assigned agent', async t => {
  const id = 'a8d2ae4d-215e-496c-9de0-623658587f8d';
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => key === 'bii-chat-conversation:site:agent' ? id : null,
  } });
  t.after(() => { if (previous) Object.defineProperty(globalThis, 'localStorage', previous); else delete globalThis.localStorage; });
  const request = async path => {
    if (path.endsWith('/website-connect')) return Response.json({ sites: [{ _id: 'site', verifiedAt: true, autoAgentId: 'agent' }] });
    if (path.endsWith('/agents/agent')) return Response.json({ name: 'Bii agent', roleSnapshot: { name: 'Studio assistant' } });
    if (path.includes('/conversations?')) return Response.json([{ id: 'other', agentId: 'agent' }, { id, agentId: 'agent' }]);
    assert.equal(path, `/api/v1/chat/conversations/${id}/messages`);
    return Response.json([{ content: 'Chào', response: 'Chào bạn', status: 'completed' }]);
  };
  const provider = monitorChatProvider('site', request), signal = new AbortController().signal;
  assert.deepEqual(await provider.profile(signal), { name: 'Bii agent', role: 'Studio assistant' });
  let messages;
  assert.equal(await provider.restoreHistory(signal, rows => { messages = rows; }), false);
  assert.deepEqual(messages, [{ role: 'user', content: 'Chào' }, { role: 'assistant', content: 'Chào bạn' }]);
});

test('Bii chat targets the verified site agent and reuses a turn after an uncertain send', async () => {
  const submitted = [];
  const request = async (path, options) => {
    const body = options.body && JSON.parse(options.body);
    if (path.endsWith('/website-connect')) return Response.json({ sites: [
      { _id: 'different-site', verifiedAt: true, autoAgentId: 'different-agent' },
      { _id: 'bii-site', verifiedAt: true, autoAgentId: 'bii-agent' },
    ] });
    if (path.endsWith('/chat/conversations')) {
      assert.deepEqual(body, { kind: 'agent', agentId: 'bii-agent' });
      return Response.json({ id: 'bii-conversation', agentId: 'bii-agent' });
    }
    assert.equal(path, '/api/v1/chat/messages');
    submitted.push(body);
    if (submitted.length === 1) throw new Error('Connection lost');
    return Response.json({ id: body.id, status: 'completed', response: 'Bii đã kết nối.' });
  };
  const provider = monitorChatProvider('bii-site', request);
  const signal = new AbortController().signal, history = [];
  await assert.rejects(provider.sendMessage('Chào', history, signal), /Connection lost/);
  assert.equal(await provider.sendMessage('Chào', history, signal), 'Bii đã kết nối.');
  assert.deepEqual(submitted[0], submitted[1]);
  assert.equal(submitted[0].content, 'Chào');

});

test('Bii replies with the local demo if Website Connect is missing or disabled', async t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    coolkitsAgentWeb: {
      async getProfile() {
        throw Object.assign(new Error('Website connection is not enabled'), { status: 404 });
      },
    },
  } });
  t.after(() => { if (previous) Object.defineProperty(globalThis, 'window', previous); else delete globalThis.window; });
  const provider = monitorChatProvider('site', async path => {
    assert.equal(path, '/api/v1/website-connect');
    return Response.json({ sites: [] });
  });
  const signal = new AbortController().signal;
  assert.equal(await provider.profile(signal), undefined);
  assert.equal(await provider.restoreHistory(signal, () => assert.fail('Unexpected history')), undefined);
  assert.match(await provider.sendMessage('Chào', [], signal), /demo/);
});

test('Bii replies with the demo when the local Monitor proxy fails before chat starts', async () => {
  const provider = monitorChatProvider('site', async path => {
    assert.equal(path, '/api/v1/website-connect');
    return new Response('Bad Gateway', { status: 502 });
  });
  assert.match(await provider.sendMessage('Chào', [], new AbortController().signal), /demo/);
});

const floor = { id:'floor',left:0,right:800,top:510,bottom:530 };
const card = { id:'card',left:150,right:300,top:380,bottom:500 };
const advance = (pet, seconds, platforms = [floor, card], start = 0) => {
  for(let t=0;t<seconds;t+=1/60) pet.step(1/60,start+t,platforms,navigationGraph(platforms),800,600);
};
test('one character, complete local animation map, exact hover copy and safe navigation defaults', () => {
  assert.equal(mascotConfig.hoverMessage,'Bạn muốn gì? Click đi!');
  assert.equal(mascotConfig.navigation.autoNavigateBetweenRoutes,false);
  assert.match(mascotConfig.character.atlas,/^\/mascot\//);
  assert.equal(Object.keys(mascotConfig.character.frames).length,16);
  assert.notDeepEqual(mascotConfig.character.frames.CLIMBING,mascotConfig.character.frames.IDLE);
});
test('route exclusions override explicit allowlist; unknown routes stay disabled', () => {
  assert.equal(routeAllowed('/'),true); assert.equal(routeAllowed('/login'),false);
  assert.equal(routeAllowed('/',{allowedRoutes:['/'],excludedRoutes:['/']}),false);
});
test('autonomous navigation respects chat, user tasks, modals, hidden tabs and recent input', () => {
  const doc={hidden:false,querySelector:()=>null};
  assert.equal(canExplore(doc,false,0,20000),true);
  assert.equal(canExplore(doc,true,0,20000),false);
  assert.equal(canExplore(doc,false,10000,20000),false);
  assert.equal(canExplore({...doc,hidden:true},false,0,20000),false);
  assert.equal(canExplore({...doc,querySelector:()=>({})},false,0,20000),false);
});
test('falling lands on first crossed surface, with no underside collisions', () => {
  assert.equal(landing([floor,card],200,300,540).id,'card');
  assert.equal(landing([floor,card],200,400,500),undefined);
  const pet=new MascotEngine(()=>.9);pet.x=200;pet.y=250;
  advance(pet,.6);assert.equal(pet.support,'card');assert.equal(pet.y,380);
});
test('graph distinguishes hand-reachable climbs, jumps and unreachable surfaces', () => {
  const far={id:'far',left:650,right:750,top:80,bottom:100};
  const graph=navigationGraph([floor,card,far]);
  assert.equal(graph.get('floor').find(e=>e.target.id==='card').kind,'climb');
  assert.equal(graph.get('card').find(e=>e.target.id==='floor').kind,'jump');
  assert.equal(graph.get('card').find(e=>e.target.id==='far'),undefined);
});

test('autonomy randomly chooses between comparable routes instead of always taking the first',()=>{
  const left={id:'left',left:150,right:230,top:380,bottom:500},right={id:'right',left:270,right:350,top:380,bottom:500};
  const platforms=[floor,left,right],graph=navigationGraph(platforms);
  const targets=[0,.99].map(random=>{
    const pet=new MascotEngine(()=>random);pet.x=250;pet.y=510;pet.support='floor';
    pet.step(.05,0,platforms,graph,800,600);
    return pet.target?.id;
  });
  assert.deepEqual(targets,['left','right']);
});

test('autonomy chooses a different route after repeatedly missing the same destination',()=>{
  const other={...card,id:'other',left:340,right:420},platforms=[floor,card,other],pet=new MascotEngine(()=>0);
  pet.x=250;pet.y=510;pet.support='floor';pet.failedAttempts={serial:3,targetId:'card',count:3};
  pet.step(.05,0,platforms,navigationGraph(platforms),800,600);
  assert.equal(pet.target?.id,'other');
});
test('walk, run, crawl, sit and sleep all have deterministic entry paths', () => {
  for(const [choice,state] of [[.65,'WALKING_RIGHT'],[.1,'RUNNING'],[.75,'CRAWLING'],[.9,'SITTING'],[.99,'SLEEPING']]) {
    const pet=new MascotEngine(()=>choice);pet.support='floor';pet.y=510;
    pet.step(.03,1,[floor],navigationGraph([floor]),800,600);
    assert.equal(pet.state,state);
  }
});
test('ballistic jump rises and lands on intended supported element', () => {
  const pet=new MascotEngine(()=>.9);pet.x=200;pet.y=510;pet.support='floor';pet.jump(card);
  advance(pet,.3);assert.ok(pet.y<floor.top);assert.equal(pet.state,'JUMPING');
  advance(pet,.7,[floor,card],.3);assert.equal(pet.support,'card');assert.equal(pet.y,380);
});
test('climbing grips the boundary, hangs, then pulls onto the top', () => {
  const pet=new MascotEngine(()=>.9);pet.y=510;pet.climb(card,-1);
  advance(pet,1);assert.equal(pet.state,'CLIMBING');assert.equal(pet.x,126);
  const seen=new Set(),frames=new Set();
  for(let t=1;t<4;t+=1/60){pet.step(1/60,t,[floor,card],navigationGraph([floor,card]),800,600);seen.add(pet.state);frames.add(pet.frame(t));if(pet.support==='card')break;}
  assert.ok(seen.has('HANGING'));assert.equal(pet.support,'card');assert.equal(pet.y,380);assert.ok(pet.x>=card.left);
  for(const pose of [9,10,11])assert.ok(frames.has(pose));
});
test('removed platforms trigger falling during standing, climbing and hanging', () => {
  for(const state of ['IDLE','CLIMBING','HANGING']) {
    const pet=new MascotEngine();pet.x=200;pet.y=380;pet.state=state;
    if(state==='IDLE')pet.support='card';else pet.target=card;
    pet.step(.03,1,[floor],navigationGraph([floor]),800,600);
    assert.equal(pet.state,'FALLING');assert.equal(pet.support,null);
  }
});
test('user interaction freezes autonomy; drag release restores physics; reduced motion rests', () => {
  const pet=new MascotEngine();pet.x=200;pet.y=220;
  for(const state of ['DRAGGING','HOVERED','CHATTING','SPEAKING','HIDDEN']) {
    pet.state=state;advance(pet,.2);assert.equal(pet.x,200);assert.equal(pet.y,220);
  }
  pet.release();advance(pet,1);assert.ok(pet.support);
  pet.step(.03,3,[floor],navigationGraph([floor]),800,600,true);
  for(let i=1;i<=60;i++)pet.step(1/60,3+i/60,[floor],navigationGraph([floor]),800,600,true);
  assert.equal(pet.state,'IDLE');assert.equal(pet.x,200);assert.equal(pet.y,510);
});
test('geometry updates move supported mascot with the platform', () => {
  const pet=new MascotEngine();pet.support='card';pet.x=200;pet.y=380;pet.until=100;
  pet.step(.03,1,[floor,{...card,top:350}],navigationGraph([floor,card]),800,600);
  assert.equal(pet.y,350);
});
// Synthetic solid surfaces for graph/physics; painted DOM eligibility is tested separately.
const studioSurfaces = [
  {id:'floor',left:0,right:1264,top:733,bottom:749},
  {id:'intro',left:670,right:1201,top:120,bottom:688},
  {id:'caption',left:821,right:1050,top:411,bottom:433},
  {id:'bio-1',left:734,right:1137,top:445,bottom:466},
  {id:'bio-2',left:724,right:1146,top:469,bottom:490},
  {id:'bio-3',left:790,right:1080,top:492,bottom:513},
  {id:'about-button',left:806,right:908,top:543,bottom:591},
  {id:'work-button',left:932,right:1064,top:543,bottom:591},
  {id:'scroll-cue',left:560,right:704,top:726,bottom:758},
];
test('near-floor controls do not create a repeated jump destination',()=>{
  const links=navigationGraph(studioSurfaces).get('floor');
  assert.equal(links.some(link=>link.target.id==='scroll-cue'),false);
  assert.equal(links.find(link=>link.target.id==='about-button').kind,'climb');
  assert.equal(links.find(link=>link.target.id==='intro').kind,'climb');
});
test('autonomy explores a connected graph and descends without forced climb commands',()=>{
  for(const seed of [1,2,3]){
    let n=seed;
    const pet=new MascotEngine(()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296));
    pet.y=733;
    const graph=navigationGraph(studioSurfaces),visits=new Set(),states=new Map();
    let descended=false,previousY=pet.y;
    for(let t=0;t<120;t+=1/60){
      pet.step(1/60,t,studioSurfaces,graph,1264,823);
      if(pet.support)visits.add(pet.support);
      if(pet.state==='CLIMBING'&&pet.y>previousY)descended=true;
      states.set(pet.state,(states.get(pet.state)||0)+1);previousY=pet.y;
      assert.ok(Number.isFinite(pet.x)&&Number.isFinite(pet.y));
    }
    for(const id of ['intro','caption','bio-1','bio-2','bio-3','about-button','work-button']) assert.ok(visits.has(id),`${seed}: did not explore ${id}`);
    assert.equal(descended,true);
    assert.ok(states.get('CLIMBING') > (states.get('JUMPING')||0)*3);
  }
});
test('approaching a distant climb keeps its destination until arrival',()=>{
  const pet=new MascotEngine(()=>.5);pet.y=733;
  const platforms=[studioSurfaces[0],studioSurfaces[1]],graph=navigationGraph(platforms);
  for(let t=0;t<6;t+=1/60)pet.step(1/60,t,platforms,graph,1264,823);
  assert.equal(pet.target?.id,'intro');assert.ok(pet.x>450);
});
test('a downward transfer leaves its launch surface instead of landing on itself',()=>{
  const pet=new MascotEngine();pet.x=900;pet.y=411;pet.support='caption';
  pet.jump(studioSurfaces[3]);
  pet.step(1/60,0,studioSurfaces,navigationGraph(studioSurfaces),1264,823);
  assert.equal(pet.support,null);assert.equal(pet.state,'FALLING');assert.ok(pet.y>411);
});
test('a missed jump can recover onto its original floor',()=>{
  const pet=new MascotEngine(()=>.9);pet.x=200;pet.y=510;pet.support='floor';
  pet.jump(card);
  // The target moves out of the flight path after takeoff.
  advance(pet,2,[floor,{...card,left:600,right:700}]);assert.equal(pet.support,'floor');
});
test('a full-width section can be climbed and descended without sticking at viewport boundaries',()=>{
  const section={id:'section',left:0,right:800,top:200,bottom:510};
  const platforms=[floor,section],graph=navigationGraph(platforms),pet=new MascotEngine(()=>.5);
  pet.y=510;
  let reached=false,returned=false;
  for(let t=0;t<25;t+=1/60){
    pet.step(1/60,t,platforms,graph,800,600);
    if(pet.support==='section')reached=true;
    if(reached&&pet.support==='floor')returned=true;
    assert.ok(pet.x>=0&&pet.x<=800);
  }
  assert.equal(reached,true);assert.equal(returned,true);
});
test('climbing speed is preserved at low frame rates using bounded physics steps',()=>{
  const fast=new MascotEngine(),slow=new MascotEngine(),platforms=[floor,card],graph=navigationGraph(platforms);
  for(const pet of [fast,slow]){pet.y=510;pet.climb(card,-1);}
  for(let i=1;i<=60;i++)fast.step(1/60,i/60,platforms,graph,800,600);
  for(let i=1;i<=5;i++)slow.step(.2,i*.2,platforms,graph,800,600);
  assert.equal(slow.state,'CLIMBING');assert.ok(Math.abs(slow.y-fast.y)<.001);assert.ok(Math.abs(slow.y-463)<.001);
});
test('demo is explicit, local, abortable and accepts unsafe text without executing it',async()=>{
  assert.match(demoChatProvider.label,/Demo/);
  const signal=new AbortController().signal;
  assert.match(await demoChatProvider.sendMessage('hello',[],signal),/demo/);
  assert.match(await demoChatProvider.sendMessage('<script>alert(1)</script>',[],signal),/demo/);
  const controller=new AbortController();controller.abort();
  await assert.rejects(demoChatProvider.sendMessage('hello',[],controller.signal));
});
test('cancellation unblocks a stalled provider and consumes late failures',async()=>{
  const controller=new AbortController();
  const pending=abortable(new Promise(()=>{}),controller.signal);controller.abort(new Error('cancelled'));
  await assert.rejects(pending,/cancelled/);
  await assert.rejects(abortable(Promise.reject(new Error('late')),controller.signal),/cancelled/);
  assert.equal(await abortable(Promise.resolve('ok'),new AbortController().signal),'ok');
});
test('DOM detector caches candidates, remeasures on scroll/mutation, ignores mascot mutations, cleans up',async()=>{
  const original={};for(const key of ['window','document','Element','HTMLImageElement','innerWidth','innerHeight','getComputedStyle','ResizeObserver','MutationObserver'])original[key]=globalThis[key];
  const events=new Map(),observers=[];let mutation,queryCount=0,top=200,excluded=false;
  class FakeElement {
    parentElement=null;
    closest(){return excluded;}
    matches(){return true;}
    getBoundingClientRect(){return {left:50,right:250,top,bottom:top+20,width:200,height:20};}
  }
  const element=new FakeElement();
  const root={querySelectorAll:()=>{queryCount++;return [element];},addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
  try {
    globalThis.Element=FakeElement;globalThis.HTMLImageElement=class{};globalThis.innerWidth=800;globalThis.innerHeight=600;globalThis.getComputedStyle=()=>({display:'block',visibility:'visible',opacity:'1',backgroundColor:'rgb(255,255,255)',borderTopWidth:'0px',borderRightWidth:'0px',borderBottomWidth:'0px',borderLeftWidth:'0px'});
    globalThis.window={addEventListener:(name,fn)=>events.set(name,fn),removeEventListener:name=>events.delete(name)};
    globalThis.document={createElement:()=>({getContext:()=>null})};
    globalThis.ResizeObserver=class {constructor(){observers.push(this);}observe(){}disconnect(){this.disconnected=true;}};
    globalThis.MutationObserver=class {constructor(fn){mutation=fn;observers.push(this);}observe(){}disconnect(){this.disconnected=true;}};
    const detector=new DOMPlatforms(root);detector.scan(800,600);
    assert.equal(detector.platforms.length,2);assert.equal(detector.dirty,false);
    top=180;events.get('scroll')();assert.equal(detector.dirty,true);detector.scan(800,600);
    assert.equal(detector.platforms[1].top,180);assert.equal(queryCount,1);
    top=60;events.get('scroll')();detector.scan(800,600);
    assert.equal(detector.platforms[1].top,64);
    mutation([{type:'childList',target:element}]);detector.scan(800,600);assert.equal(queryCount,2);
    excluded=true;mutation([{type:'attributes',target:element}]);assert.equal(detector.dirty,false);
    detector.dirty=true;detector.scan(800,600);assert.equal(detector.platforms.length,1);
    detector.destroy();assert.equal(events.size,0);assert.ok(observers.every(o=>o.disconnected));
  } finally {for(const [key,value] of Object.entries(original)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}}
});
