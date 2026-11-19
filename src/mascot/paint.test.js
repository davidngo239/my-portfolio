import test from 'node:test';
import assert from 'node:assert/strict';
import { ink,paintBounds,surfaceTop,surfaceSide,PaintedGeometry } from './paint.ts';
import { landing } from './platforms.ts';
import { navigationGraph } from './platforms.ts';
import { savePosition,restorePosition } from './continuity.ts';
import { MascotEngine } from './engine.ts';
function mask(width,height,pixel){return {width,height,alpha:Uint8Array.from({length:width*height},(_,i)=>pixel(i%width,Math.floor(i/width))?255:0),left:0,top:0,sx:1,sy:1,clip:{left:0,right:width,top:0,bottom:height}};}

test('walking across overlapping silhouettes does not wait forever in an empty column',()=>{
  const sourcePaint=mask(60,30,()=>true),goalPaint=mask(100,30,x=>x<10||x>80);
  for(const paint of [sourcePaint,goalPaint]){paint.left=150;paint.top=200;paint.clip={left:0,right:800,top:0,bottom:600};}
  const source={id:'source',...paintBounds(sourcePaint),paint:sourcePaint},goal={id:'goal',...paintBounds(goalPaint),paint:goalPaint};
  const floor={id:'floor',left:0,right:800,top:596,bottom:600},platforms=[floor,source,goal],graph=navigationGraph(platforms),pet=new MascotEngine();
  pet.x=195;pet.y=200;pet.support='source';pet.autonomous=false;
  assert.equal(pet.seek('goal',platforms,graph),'moving');
  for(let i=0;i<120&&pet.support!=='goal';i++)pet.step(1/60,i/60,platforms,graph,800,600);
  assert.equal(pet.support,'goal');assert.ok(pet.x<180);
});
test('transparent image padding and empty glyph columns cannot support the mascot',()=>{
  const paint=mask(40,20,(x,y)=>x>=5&&x<=8&&y>=3&&y<=15),surface={...paintBounds(paint),paint};
  assert.deepEqual(paintBounds(paint),{left:5,right:9,top:3,bottom:16});
  assert.equal(surfaceTop(surface,6),3);assert.equal(surfaceTop(surface,30),null);
  assert.equal(landing([{id:'image',...surface}],30,0,20),undefined);
});

test('descending from a lower painted contour leaves the launch surface and reaches the floor',()=>{
  const paint=mask(100,80,(x,y)=>y>=(x<40?0:40));paint.left=150;paint.top=200;paint.clip={left:0,right:800,top:0,bottom:600};
  const launch={id:'contour',...paintBounds(paint),paint},floor={id:'floor',left:0,right:800,top:596,bottom:600};
  const pet=new MascotEngine();pet.x=220;pet.y=240;pet.support=launch.id;pet.autonomous=false;
  pet.jump(floor);
  pet.step(1/60,0,[floor,launch],new Map(),800,600);
  assert.equal(pet.support,null);assert.ok(pet.y>240);
  for(let i=1;i<120;i++)pet.step(1/60,i/60,[floor,launch],new Map(),800,600);
  assert.equal(pet.support,'floor');
});
test('hand contact follows the painted silhouette instead of its bounding box',()=>{
  const paint=mask(20,20,(x,y)=>y>=2&&y<=17&&x>=Math.floor(y/3)&&x<=18-Math.floor(y/4)),surface={...paintBounds(paint),paint};
  const upper=surfaceSide(surface,3,-1),lower=surfaceSide(surface,15,-1);
  assert.equal(upper.x,1);assert.equal(lower.x,5);
  for(const point of [upper,lower])assert.equal(ink(paint,Math.floor(point.x),Math.floor(point.y)),true);
});
test('clipping and a disconnected transparent band provide no hand hold',()=>{
  const paint=mask(20,30,(_x,y)=>y<5||y>24),surface={...paintBounds(paint),paint};
  assert.equal(surfaceSide(surface,15,-1),null);
  paint.clip={left:4,right:12,top:0,bottom:30};assert.deepEqual(paintBounds(paint),{left:4,right:12,top:0,bottom:30});
});
test('an explicitly selected empty div still has no painted surface',()=>{
  const original={document:globalThis.document,HTMLImageElement:globalThis.HTMLImageElement,getComputedStyle:globalThis.getComputedStyle,innerWidth:globalThis.innerWidth,innerHeight:globalThis.innerHeight};
  try{
    globalThis.document={createElement:()=>({getContext:()=>null})};globalThis.HTMLImageElement=class{};globalThis.innerWidth=800;globalThis.innerHeight=600;
    globalThis.getComputedStyle=()=>({backgroundColor:'rgba(0,0,0,0)',borderTopWidth:'0px',borderRightWidth:'0px',borderBottomWidth:'0px',borderLeftWidth:'0px'});
    const element={parentElement:null,getBoundingClientRect:()=>({left:100,right:600,top:100,bottom:500,width:500,height:400})};
    assert.deepEqual(new PaintedGeometry().masks(element,()=>true),[]);
  }finally{for(const [key,value]of Object.entries(original)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}}
});
test('reload recovery preserves the current position instead of the spawn corner',()=>{
  const values=new Map(),storage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};
  savePosition(storage,{x:635,y:312,facing:-1},1000,800,1000);
  assert.deepEqual(restorePosition(storage,1000,800,1100),{x:635,y:312,facing:-1});
  assert.deepEqual(restorePosition(storage,500,400,1100),{x:317.5,y:156,facing:-1});
  assert.equal(restorePosition(storage,500,400,1802000),null);
  assert.equal(restorePosition({getItem:()=>'{bad',setItem(){}},800,600),null);
});
test('reduced motion never resets a settled character to a fixed corner',()=>{
  const floor={id:'floor',left:0,right:800,top:596,bottom:600},pet=new MascotEngine();pet.x=600;pet.y=596;pet.support='floor';
  pet.step(.05,1,[floor],new Map(),800,600,true);
  assert.equal(pet.x,600);assert.equal(pet.y,596);
});
test('every climbing hand touches paint as the silhouette changes width',()=>{
  const paint=mask(60,100,(x,y)=>x>=10+Math.floor(y/8)&&x<=49-Math.floor(y/12));paint.left=150;paint.top=200;paint.clip={left:0,right:800,top:0,bottom:600};
  const object={id:'person',...paintBounds(paint),paint},floor={id:'floor',left:0,right:800,top:350,bottom:360},pet=new MascotEngine();
  pet.x=146;pet.y=340;pet.climb(object,-1);
  let contacts=0;
  for(let t=0;t<3;t+=1/60){pet.step(1/60,t,[floor,object],new Map(),800,600);if(pet.handholds){contacts++;for(const hand of pet.handholds){const x=Math.floor(hand.x-paint.left),y=Math.floor(hand.y-paint.top);assert.equal(ink(paint,x,y),true);}}}
  assert.ok(contacts>60);
});
test('walking into a steep painted contour climbs instead of teleporting to its top',()=>{
  const paint=mask(60,120,(x,y)=>x<25?y>95:y>10);paint.left=150;paint.top=100;paint.clip={left:0,right:800,top:0,bottom:600};
  const object={id:'silhouette',...paintBounds(paint),paint},floor={id:'floor',left:0,right:800,top:596,bottom:600},pet=new MascotEngine();
  pet.x=170;pet.y=196;pet.support=object.id;pet.autonomous=false;pet.walkTo(200);
  pet.step(.05,0,[floor,object],new Map(),800,600);
  assert.ok(pet.y>180);assert.ok(['CLIMBING','FALLING'].includes(pet.state));
});
