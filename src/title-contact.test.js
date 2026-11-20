import test from 'node:test';
import assert from 'node:assert/strict';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { Mesh,PerspectiveCamera,BoxGeometry,InstancedMesh,Group,MeshBasicMaterial,Matrix4 } from 'three';
import { readFileSync } from 'node:fs';
import { createTitleWord } from './title-geometry.js';
import { projectedLetter,publishTitleContacts,titleContacts,clearTitleContacts } from './title-contact.js';

test('scene contacts preserve mesh/instance identities, bounded masks and viewport scale',()=>{
  const original={document:globalThis.document,innerWidth:globalThis.innerWidth,innerHeight:globalThis.innerHeight};
  const geometry=new BoxGeometry(),material=new MeshBasicMaterial(),mesh=new InstancedMesh(geometry,material,2);
  try{
    globalThis.innerWidth=1600;globalThis.innerHeight=1000;
    globalThis.document={createElement:()=>{const canvas={width:0,height:0};canvas.getContext=()=>({scale(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},getImageData:()=>({data:new Uint8Array(canvas.width*canvas.height*4).fill(255)})});return canvas;}};
    const attributes=new Map(),canvas={clientWidth:800,clientHeight:600,hasAttribute:key=>attributes.has(key),setAttribute:(key,value)=>attributes.set(key,value),removeAttribute:key=>attributes.delete(key),dispatchEvent(){},getBoundingClientRect:()=>({left:50,top:30,right:1650,bottom:1230,width:1600,height:1200})};
    const camera=new PerspectiveCamera(35,800/600,.1,40);camera.position.z=3;camera.updateMatrixWorld();
    mesh.setMatrixAt(0,new Matrix4().makeTranslation(-.6,0,0));mesh.setMatrixAt(1,new Matrix4().makeTranslation(.6,0,0));mesh.updateMatrixWorld();
    const backdrop=new Group(),icons=new Group(),icon=new Mesh(geometry,material),moon=new Mesh(geometry,material);
    backdrop.userData.mascotContact=false;
    moon.userData.mascotContact=false;
    backdrop.add(icons);icons.add(icon);backdrop.updateMatrixWorld();moon.updateMatrixWorld();
    publishTitleContacts(canvas,[mesh,icon,moon],camera,'object');
    const first=titleContacts(canvas);
    assert.equal(first.length,2);assert.notEqual(first[0].key,first[1].key);
    assert.ok(first.every(({kind,paint})=>kind==='object'&&paint.width<=256&&paint.height<=256&&paint.sx>=2&&paint.sy>=2));
    assert.ok(first[0].paint.left<first[1].paint.left);
    publishTitleContacts(canvas,[mesh],camera,'object');
    assert.deepEqual(titleContacts(canvas).map(mask=>mask.key),first.map(mask=>mask.key));
    mesh.position.z=10;mesh.updateMatrixWorld();
    assert.equal(projectedLetter(mesh,camera,800,600).length,0);
    clearTitleContacts(canvas);assert.deepEqual(titleContacts(canvas),[]);
  }finally{
    geometry.dispose();material.dispose();
    for(const [key,value] of Object.entries(original)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}
  }
});

test('hero title contacts use each actual extruded letter and its camera projection',()=>{
  const font=new FontLoader().parse(JSON.parse(readFileSync(new URL('./assets/studio-title.typeface.json',import.meta.url),'utf8')));
  const camera=new PerspectiveCamera(35,2,.1,40);camera.position.z=12;camera.updateMatrixWorld();
  const words=['BEYOND','THE ORDINARY'].map(text=>createTitleWord(font,text,1));
  assert.equal(words.reduce((sum,word)=>sum+word.letters.length,0),17);
  for(const word of words)for(const letter of word.letters){
    const mesh=new Mesh(letter.geometry);mesh.position.x=letter.x;mesh.updateMatrixWorld();
    const triangles=projectedLetter(mesh,camera,800,400);
    assert.equal(triangles.length,letter.geometry.attributes.position.count/3);
    assert.ok(triangles.flat().every(point=>Number.isFinite(point.x)&&Number.isFinite(point.y)));
    const x=triangles[0][0].x;mesh.position.x+=1;mesh.updateMatrixWorld();
    assert.ok(projectedLetter(mesh,camera,800,400)[0][0].x>x);
    letter.geometry.dispose();
  }
});
