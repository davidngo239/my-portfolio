import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { createTitleWord } from './title-geometry.js';
const font=new FontLoader().parse(JSON.parse(readFileSync(new URL('./assets/studio-title.typeface.json',import.meta.url),'utf8')));
test('3D title has finite centered geometry and front/side material groups',()=>{
  for(const text of ['BEYOND','THE ORDINARY']){
    const word=createTitleWord(font,text,.64);
    try{
      assert.equal(word.letters.length,text.replaceAll(' ','').length);assert.ok(word.width>0);
      for(const letter of word.letters){
        assert.ok([...letter.geometry.attributes.position.array].every(Number.isFinite));
        assert.ok(letter.x+letter.geometry.boundingBox.min.x>=-word.width/2-.001);
        assert.ok(letter.x+letter.geometry.boundingBox.max.x<=word.width/2+.001);
        assert.ok(letter.geometry.groups.some(group=>group.materialIndex===0));
        assert.ok(letter.geometry.groups.some(group=>group.materialIndex===1));
      }
    }finally{word.letters.forEach(letter=>letter.geometry.dispose());}
  }
});
