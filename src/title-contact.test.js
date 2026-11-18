import test from 'node:test';
import assert from 'node:assert/strict';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { Mesh,PerspectiveCamera } from 'three';
import { readFileSync } from 'node:fs';
import { createTitleWord } from './title-geometry.js';
import { projectedLetter } from './title-contact.js';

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
