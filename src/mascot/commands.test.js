import test from 'node:test';
import assert from 'node:assert/strict';
import { MascotCommandController, mascotToolDefinition, mascotTricks, movementActions, validateCommand } from './commands.ts';
import { createBiiAdapter } from '../website-connect/bii-adapter.js';
import { MascotEngine } from './engine.ts';
import { navigationGraph } from './platforms.ts';
import { MascotPerformer } from './performance.ts';
import { mascotConfig } from './config.ts';
import { readFileSync } from 'node:fs';
import { watchLeaveIntent } from './leave-intent.ts';
function setup(t) {
  const controller=new MascotCommandController();
  t.after(controller.connect(()=>true,()=>[{id:'floor',type:'floor',left:0,right:800,top:510,bottom:530}]));
  return controller;
}
test('Website Connect advertises each game and movement action by its shared name', async () => {
  const executed = [];
  const adapter = createBiiAdapter(() => ({
    getToolDefinition: () => mascotToolDefinition,
    run: async input => { executed.push(validateCommand(input)); return { status: 'completed' }; },
  }));
  const advertised = adapter.actions();
  assert.ok(advertised.length <= 30);
  const { result } = await adapter.execute('mascot.actions');
  for (const { id, label } of [...mascotTricks, ...movementActions]) {
    const name = `mascot.${id}`;
    assert.ok(advertised.includes(name));
    assert.equal(result.catalog.find(action => action.name === name)?.label, label);
    assert.equal((await adapter.execute(name, {})).state, 'completed');
    assert.deepEqual(executed.at(-1), { action: id });
  }
  await assert.rejects(adapter.execute('mascot.wave', { action: 'stand_still' }), /Invalid Bii action/);
});
test('stand still freezes the current position until movement is resumed', async t => {
  const controller = setup(t), pet = new MascotEngine(() => .5);
  const performer = new MascotPerformer(pet, controller);
  const floor = { id: 'floor', left: 0, right: 800, top: 510, bottom: 530 };
  pet.y = 510; pet.support = 'floor';
  assert.equal((await controller.run({ action: 'stand_still' })).status, 'completed');
  performer.step(.05, 10000, [floor], new Map(), 800, 600, 0, false, false, true);
  assert.equal(pet.x, 100);
  assert.equal((await controller.run({ action: 'wave' })).reason, 'standing_still');
  await controller.run({ action: 'resume_movement' });
  performer.step(.05, 10050, [floor], new Map(), 800, 600, 0, false, false, true);
  assert.ok(pet.x > 100);
});
test('catalog has distinct named tricks and rejects arbitrary input',()=>{
  assert.equal(new Set(mascotTricks.map(t=>t.id)).size,21);
  for(const command of [null,[],{action:'eval',code:'alert(1)'},{action:'wave',source:'user'},{action:'wave',durationMs:Infinity},{action:'say',text:'x'.repeat(201)},{action:'move_to',x:NaN,y:1},{action:'move_to',targetId:'floor',x:1,y:1}])assert.throws(()=>validateCommand(command));
  assert.deepEqual(validateCommand({action:'move_to',targetId:'floor'}),{action:'move_to',targetId:'floor'});
});
test('command completes and control returns to default; hover pauses its active duration',async t=>{
  const controller=setup(t),result=controller.run({action:'wave',durationMs:1000});
  controller.advance(5000,false);assert.equal(controller.current().elapsed,0);
  for(let i=0;i<4;i++)controller.advance(250,true);
  assert.equal((await result).status,'completed');assert.deepEqual(controller.getStatus(),{mode:'default'});
});
test('a user can interrupt AI; AI cannot replace the user interaction',async t=>{
  const controller=setup(t),ai=controller.run({action:'dance'}),user=controller.run({action:'wave'},'user');
  assert.equal((await ai).reason,'replaced');
  assert.equal((await controller.run({action:'spin'})).status,'busy');
  assert.equal(controller.getStatus().source,'user');controller.stop('dragging');
  assert.equal((await user).reason,'dragging');
});
test('latest AI command replaces the previous one; targets are detached snapshots',async t=>{
  const controller=setup(t),first=controller.run({action:'dance'}),second=controller.run({action:'say',text:'<img src=x onerror=alert(1)>'});
  assert.equal((await first).status,'cancelled');assert.equal(controller.current().command.text,'<img src=x onerror=alert(1)>');
  const targets=controller.getTargets();targets[0].id='changed';assert.equal(controller.getTargets()[0].id,'floor');
  controller.stop();await second;
});
test('hard deadline releases control even before the character has settled',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const controller=setup(t),result=controller.run({action:'move_to',targetId:'floor'});
  t.mock.timers.tick(60001);assert.equal((await result).status,'timeout');assert.equal(controller.current(),null);
});
test('unmount cancels a pending command, disconnects targets and rejects future calls',async()=>{
  const controller=new MascotCommandController(),disconnect=controller.connect(()=>true,()=>[]),result=controller.run({action:'dance'});
  disconnect();assert.equal((await result).reason,'unmounted');assert.deepEqual(controller.getTargets(),[]);
  await assert.rejects(controller.run({action:'wave'}));
});
test('interactive tricks wait for the user, then finish their reward animation',async t=>{
  const controller=setup(t),result=controller.run({action:'high_five'});
  controller.interact();for(let i=0;i<9;i++)controller.advance(250,true);
  assert.equal((await result).status,'completed');
});
test('controlled movement reuses the climb graph and returns to autonomous movement',()=>{
  const floor={id:'floor',left:0,right:800,top:510,bottom:530},card={id:'card',left:150,right:300,top:380,bottom:500};
  const heading={id:'heading',left:180,right:290,top:250,bottom:270};
  const platforms=[floor,card,heading],graph=navigationGraph(platforms),pet=new MascotEngine(()=>.5);
  pet.y=510;pet.support='floor';pet.autonomous=false;let arrived=false,climbed=false;
  for(let t=0;t<15;t+=1/60){
    if(pet.seek('heading',platforms,graph)==='arrived'){arrived=true;break;}
    pet.step(1/60,t,platforms,graph,800,600);if(pet.state==='CLIMBING')climbed=true;
  }
  assert.equal(arrived,true);assert.equal(climbed,true);assert.equal(pet.seek('missing',platforms,graph),'unreachable');
  pet.cancelIntent();pet.autonomous=true;pet.step(.05,20,platforms,graph,800,600);assert.notEqual(pet.state,'IDLE');
});
test('all configured poses fit in the local character atlas',()=>{
  const atlas=readFileSync(new URL('../../public/mascot/bii-atlas.svg',import.meta.url),'utf8');
  const count=[...atlas.matchAll(/<g transform=/g)].length;
  for(const frames of [...Object.values(mascotConfig.character.frames),...Object.values(mascotConfig.character.tricks)])for(const frame of frames)assert.ok(Number.isInteger(frame)&&frame>=0&&frame<count);
});
test('left-facing sprites counter-mirror only the chest print so BII remains readable',()=>{
  const right=readFileSync(new URL('../../public/mascot/bii-atlas.svg',import.meta.url),'utf8');
  const left=readFileSync(new URL('../../public/mascot/bii-atlas-left.svg',import.meta.url),'utf8');
  assert.equal([...left.matchAll(/aria-label="BII"/g)].length,25);
  assert.equal(left.replaceAll('translate(64 0) scale(-1 1) ',''),right);
  assert.match(mascotConfig.character.mirroredAtlas,/bii-atlas-left\.svg/);
});
test('idle entertainment is optional and never requests AI inference',t=>{
  const controller=setup(t),pet=new MascotEngine(),performer=new MascotPerformer(pet,controller);
  const floor={id:'floor',left:0,right:800,top:510,bottom:530};pet.support='floor';pet.y=510;pet.state='IDLE';pet.until=Infinity;
  performer.step(.05,0,[floor],navigationGraph([floor]),800,600,100,false,false,false);
  performer.step(.05,30000,[floor],navigationGraph([floor]),800,600,100,false,false,false);assert.equal(controller.current(),null);
  performer.step(.05,30001,[floor],navigationGraph([floor]),800,600,100,false,false,true);assert.equal(controller.getStatus().source,'default');
  controller.stop();
});

test('autonomous movement and finite reactions keep looping for ten minutes on uneven paint',t=>{
  const controller=setup(t),floor={id:'floor',left:0,right:800,top:510,bottom:530};
  const paint={width:100,height:80,left:150,top:300,sx:1,sy:1,clip:{left:0,right:800,top:0,bottom:600},alpha:Uint8Array.from({length:8000},(_,i)=>Math.floor(i/100)>=(i%100<40?0:40)?255:0)};
  const contour={id:'contour',left:150,right:250,top:300,bottom:380,paint},platforms=[floor,contour],graph=navigationGraph(platforms);
  let seed=1;
  const pet=new MascotEngine(()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)),performer=new MascotPerformer(pet,controller);
  pet.y=510;
  let lastX=pet.x,lastY=pet.y,lastMoved=0,reactions=0;
  for(let i=0;i<12000;i++){
    const now=i*.05,visual=performer.step(.05,now*1000,platforms,graph,800,600,0,false,false,true);
    if(visual)reactions++;
    if(Math.hypot(pet.x-lastX,pet.y-lastY)>2){lastX=pet.x;lastY=pet.y;lastMoved=now;}
    assert.ok(now-lastMoved<15,`stuck at ${now}s in ${pet.state}`);
    assert.ok(Number.isFinite(pet.x)&&Number.isFinite(pet.y));
  }
  assert.ok(reactions>0);assert.ok(pet.climbCompletions>1);
});
test('following a pointer stays on its supported surface',()=>{
  const floor={id:'floor',left:0,right:800,top:510,bottom:530},ledge={id:'ledge',left:150,right:300,top:380,bottom:400};
  const pet=new MascotEngine();pet.support='ledge';pet.x=200;pet.y=380;pet.autonomous=false;pet.walkTo(10000);
  for(let t=0;t<5;t+=.05)pet.step(.05,t,[floor,ledge],navigationGraph([floor,ledge]),800,600);
  assert.equal(pet.support,'ledge');assert.ok(pet.x<=292);pet.cancelIntent();pet.step(.05,6,[floor,ledge],navigationGraph([floor,ledge]),800,600);assert.equal(pet.state,'IDLE');
});
test('each trick runs through the real performer, stops, and restores autonomy',async t=>{
  const controller=setup(t),pet=new MascotEngine(),performer=new MascotPerformer(pet,controller);
  const floor={id:'floor',left:0,right:800,top:510,bottom:530};pet.support='floor';pet.y=510;
  let now=0;
  for(const trick of mascotTricks){
    const result=controller.run({action:trick.id,durationMs:1000},'user');
    const visual=performer.step(.05,now,[floor],navigationGraph([floor]),800,600,200,false,false,false);
    assert.equal(visual.action,trick.id);assert.ok(Number.isFinite(visual.frame));assert.equal(pet.autonomous,false);
    for(let i=0;i<5;i++){now+=250;performer.step(.25,now,[floor],navigationGraph([floor]),800,600,200,false,false,false);}
    assert.ok(['completed','timeout'].includes((await result).status));
    performer.step(.05,now+50,[floor],navigationGraph([floor]),800,600,200,false,false,false);assert.equal(pet.autonomous,true);
  }
});
test('a pose settles through physics before its timer starts',async t=>{
  const controller=setup(t),pet=new MascotEngine(),performer=new MascotPerformer(pet,controller);
  const floor={id:'floor',left:0,right:800,top:510,bottom:530};pet.x=100;pet.y=200;
  const result=controller.run({action:'dance'});
  const visual=performer.step(.05,1,[floor],navigationGraph([floor]),800,600,100,false,false,false);
  assert.equal(visual.ready,false);assert.equal(controller.current().elapsed,0);assert.equal(pet.state,'FALLING');
  controller.stop();await result;
});
test('coordinate commands actually walk within the resolved platform',async t=>{
  const controller=setup(t),pet=new MascotEngine(),performer=new MascotPerformer(pet,controller);
  const floor={id:'floor',left:0,right:800,top:510,bottom:530},platforms=[floor],graph=navigationGraph(platforms);
  pet.support='floor';pet.x=100;pet.y=510;
  const result=controller.run({action:'move_to',x:500,y:510});
  for(let i=0;i<150&&controller.current();i++)performer.step(.05,i*50,platforms,graph,800,600,0,false,false,false);
  assert.equal((await result).status,'completed');assert.ok(Math.abs(pet.x-500)<5);
});
test('a move to the floor can descend a tall gap instead of reporting no path',async t=>{
  const controller=setup(t),pet=new MascotEngine(),performer=new MascotPerformer(pet,controller);
  const floor={id:'floor',left:0,right:800,top:510,bottom:530},ledge={id:'ledge',left:150,right:300,top:120,bottom:140};
  const platforms=[floor,ledge],graph=navigationGraph(platforms);pet.support='ledge';pet.x=200;pet.y=120;
  const result=controller.run({action:'move_to',x:260,y:510});
  for(let i=0;i<150&&controller.current();i++)performer.step(.05,i*50,platforms,graph,800,600,0,false,false,false);
  assert.equal((await result).status,'completed');assert.equal(pet.support,'floor');assert.ok(Math.abs(pet.x-260)<5);
});
test('reduced motion rejects travel but keeps the star interaction playable',async t=>{
  const controller=setup(t),pet=new MascotEngine(),performer=new MascotPerformer(pet,controller);
  const floor={id:'floor',left:0,right:800,top:510,bottom:530},platforms=[floor],graph=navigationGraph(platforms);
  pet.support='floor';pet.x=48;pet.y=510;
  const travel=controller.run({action:'move_to',x:500,y:510});performer.step(.05,0,platforms,graph,800,600,0,true,false,false);
  assert.equal((await travel).reason,'reduced_motion');
  const star=controller.run({action:'catch_star'});performer.step(.05,1,platforms,graph,800,600,0,true,false,false);performer.interact();
  performer.step(.05,51,platforms,graph,800,600,0,true,false,false);assert.equal(controller.current().interacted,true);
  controller.stop();await star;
});
test('finishing a climb triggers one grumpy speech and tantrum, then resumes exploring',t=>{
  const controller=setup(t),pet=new MascotEngine(),performer=new MascotPerformer(pet,controller);
  const floor={id:'floor',left:0,right:800,top:510,bottom:530},card={id:'card',left:150,right:300,top:380,bottom:500},platforms=[floor,card],graph=navigationGraph(platforms);
  pet.x=126;pet.y=500;pet.climb(card,-1);
  let visual,now=0;
  for(;now<5000&&!controller.current();now+=50)visual=performer.step(.05,now,platforms,graph,800,600,0,false,false,false);
  assert.equal(pet.climbCompletions,1);assert.equal(controller.current().command.action,'tantrum');
  visual=performer.step(.05,now,platforms,graph,800,600,0,false,false,false);
  assert.equal(visual.action,'tantrum');assert.match(visual.text,/Đừng reload/);assert.equal(visual.frame,21);
  for(let i=0;i<75;i++)performer.step(.05,now+=50,platforms,graph,800,600,0,false,false,false);
  assert.equal(controller.current(),null);assert.equal(pet.autonomous,true);
});
test('the arrival reaction waits for user control and does not run on a reload fall',async t=>{
  const controller=setup(t),pet=new MascotEngine(),performer=new MascotPerformer(pet,controller);
  const floor={id:'floor',left:0,right:800,top:510,bottom:530},card={id:'card',left:150,right:300,top:380,bottom:500},platforms=[floor,card],graph=navigationGraph(platforms);
  pet.x=100;pet.y=200;
  for(let i=0;i<20;i++)performer.step(.05,i*50,platforms,graph,800,600,0,false,false,false);
  assert.equal(pet.climbCompletions,0);assert.equal(controller.current(),null);
  const user=controller.run({action:'wave'},'user');pet.climbCompletions++;pet.support='card';pet.x=200;pet.y=380;
  performer.step(.05,1100,platforms,graph,800,600,0,false,false,false);assert.equal(controller.current().command.action,'wave');
  controller.stop();await user;
  const visual=performer.step(.05,1200,platforms,graph,800,600,0,true,false,false);
  assert.equal(visual.action,'tantrum');assert.match(visual.text,/Leo/);
});
test('three real missed jumps ask for help; five become grumpy; an ordinary fall is not a failure',t=>{
  const controller=setup(t),pet=new MascotEngine(),performer=new MascotPerformer(pet,controller);
  const floor={id:'floor',left:0,right:800,top:510,bottom:530},goal={id:'goal',left:200,right:280,top:380,bottom:400};
  const platforms=[floor,{...goal,left:600,right:680}],graph=navigationGraph(platforms);let now=0,visual;
  pet.autonomous=false;pet.x=200;pet.y=510;pet.support='floor';
  for(let attempt=1;attempt<=5;attempt++){
    pet.jump(goal);
    for(let i=0;i<100&&!pet.support;i++)pet.step(.05,now+=.05,platforms,graph,800,600);
    assert.equal(pet.failedAttempts.count,attempt);
    visual=performer.step(.05,now*1000,platforms,graph,800,600,0,false,false,false);
    if(attempt===3){assert.equal(visual.action,'sad');assert.match(visual.text,/kéo thả/);controller.stop();}
    else if(attempt===5){assert.equal(visual.action,'tantrum');assert.match(visual.text,/kéo mình lên/);controller.stop();}
    else assert.equal(controller.current(),null);
    pet.cancelIntent();pet.autonomous=false;pet.x=200;pet.y=510;pet.support='floor';
  }
  pet.release();for(let i=0;i<30;i++)pet.step(.05,now+=.05,[floor],new Map(),800,600);
  assert.equal(pet.failedAttempts.count,5);
});
test('exit intent is debounced, ignores local/new-tab links and cleans up',()=>{
  const handlers=new Map();let calls=0,time=0;
  const root={location:{href:'https://portfolio.test/',origin:'https://portfolio.test'},addEventListener:(name,fn)=>handlers.set(name,fn),removeEventListener:name=>handlers.delete(name)};
  const stop=watchLeaveIntent(root,()=>calls++,()=>time);
  handlers.get('mouseout')({relatedTarget:{},clientY:0});assert.equal(calls,0);
  handlers.get('mouseout')({relatedTarget:null,clientY:300});assert.equal(calls,0);
  handlers.get('mouseout')({relatedTarget:null,clientY:0});assert.equal(calls,1);
  handlers.get('mouseout')({relatedTarget:null,clientY:0});assert.equal(calls,1);
  time=21000;
  const hover=(href,target='')=>handlers.get('mouseover')({target:{closest:()=>({href,target,hasAttribute:()=>false})}});
  hover('https://portfolio.test/#about');hover('https://other.test/','_blank');assert.equal(calls,1);
  hover('https://other.test/');assert.equal(calls,2);stop();assert.equal(handlers.size,0);
});
test('command changes during hover preserve the pause until interaction ends',async t=>{
  const floor={id:'floor',left:0,right:800,top:510,bottom:530};
  const controller=setup(t),pet=new MascotEngine(),performer=new MascotPerformer(pet,controller);
  pet.support='floor';pet.x=200;pet.y=510;pet.state='HOVERED';
  const command=controller.run({action:'wave'},'user');
  performer.step(.05,0,[floor],new Map(),800,600,0,false,true,false);
  assert.equal(pet.state,'HOVERED');assert.equal(pet.x,200);assert.equal(controller.current().elapsed,0);
  controller.stop();await command;
  pet.state='IDLE';
  performer.step(.05,100,[floor],new Map(),800,600,0,false,false,false);
  assert.equal(pet.autonomous,true);assert.notEqual(pet.state,'HOVERED');
});

test('farewell speech uses a wave without replacing a user game',async t=>{
  const controller=setup(t),pet=new MascotEngine(),performer=new MascotPerformer(pet,controller);
  const floor={id:'floor',left:0,right:800,top:510,bottom:530};pet.support='floor';pet.y=510;
  const user=controller.run({action:'dance'},'user');performer.leave();assert.equal(controller.current().command.action,'dance');controller.stop();await user;
  performer.leave();const visual=performer.step(.05,1,[floor],new Map(),800,600,0,false,false,false);
  assert.equal(visual.action,'wave');assert.match(visual.text,/quay lại/);
});
