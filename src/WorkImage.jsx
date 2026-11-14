export function Photograph({ texture,width,height,position,name,onSelect,rotation=0,bend=0 }) {
  const aspect=texture.image.width/texture.image.height;
  const scale=aspect>width/height?[width/height/aspect,1]:[1,height/width*aspect];
  return <group position={position} rotation={[0,0,rotation]} name={name}>
    <mesh position={[0,0,-.012]}><planeGeometry args={[width+.035,height+.035,32,16]}/><meshBasicMaterial color="#8a7768" fog={false} customProgramCacheKey={()=>'frame'+bend} onBeforeCompile={shader=>{shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\ntransformed.z-=pow(position.x/${width.toFixed(4)},2.)*${bend.toFixed(4)};`);}}/></mesh>
    <mesh onClick={e=>{e.stopPropagation();onSelect({image:texture.image.currentSrc||texture.image.src||texture.image.toDataURL(),title:'Work / image detail',caption:'Project imagery · full-size preview'});}} onPointerOver={()=>{document.body.style.cursor='pointer';}} onPointerOut={()=>{document.body.style.cursor='';}}><planeGeometry args={[width,height,32,16]}/><meshBasicMaterial map={texture} toneMapped={false} fog={false} customProgramCacheKey={()=>scale.join(',')+bend} onBeforeCompile={shader=>{
      shader.uniforms.cropScale={value:scale};
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\ntransformed.z-=pow(position.x/${width.toFixed(4)},2.)*${bend.toFixed(4)};`);
      shader.fragmentShader='uniform vec2 cropScale;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
        vec4 sampledDiffuseColor=texture2D(map,(vMapUv-.5)*cropScale+.5);
        diffuseColor*=sampledDiffuseColor;
        #endif`);
    }}/></mesh>
  </group>;
}
