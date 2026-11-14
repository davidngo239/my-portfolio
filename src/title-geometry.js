import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

export function createTitleWord(font, text, size) {
  let cursor=0;
  const letters=[...text].flatMap(character=>{
    if(character===' '){cursor+=font.data.glyphs[character].ha/font.data.resolution*size;return [];}
    const geometry=new TextGeometry(character,{font,size,depth:size*.14,curveSegments:8,bevelEnabled:true,bevelThickness:size*.025,bevelSize:size*.017,bevelSegments:3});
    geometry.computeBoundingBox();
    const width=geometry.boundingBox.max.x-geometry.boundingBox.min.x;
    geometry.center();
    const x=cursor+width/2;
    cursor+=font.data.glyphs[character].ha/font.data.resolution*size+size*.035;
    return [{geometry,x}];
  });
  const width=letters.at(-1).x+letters.at(-1).geometry.boundingBox.max.x;
  letters.forEach(letter=>{letter.x-=width/2;});
  return {letters,width};
}
