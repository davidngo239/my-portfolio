// Stable scattered positions: near photographs and tiny distant photographs share one world.
const anchors = [[.73,.82,4],[.37,.12,0],[.04,.42,-8],[.9,.65,-4],[.55,.34,-20],[.8,.23,-15],[.25,.75,-9],[.16,.21,-19],[.62,.6,-7],[.92,.36,-24],[.43,.84,-22],[.7,.1,-28],[.08,.78,-31],[.3,.36,-35],[.52,.13,-43],[.85,.83,-37],[.12,.54,-48],[.63,.42,-52],[.4,.56,-57],[.74,.68,-63],[.2,.9,-68],[.96,.16,-72],[.58,.92,-76],[.02,.2,-79],[.34,.65,-84],[.85,.49,-90],[.46,.28,-96]];
export const GALLERY_CARD_COUNT = anchors.length * 6;

export function galleryCloudDepth(baseDepth, history, lane) {
  const far = -92;
  const span = 126;
  const speed = 6.5 + (lane % 3) * .85;
  const offset = baseDepth - history * speed - far;
  return far + ((offset % span + span) % span);
}

export function galleryLayout(aspect) {
  return Array.from({length:GALLERY_CARD_COUNT},(_,index)=>{
    const [u,v,z]=anchors[index%anchors.length],batch=Math.floor(index/anchors.length);
    const depth=z+batch*36;
    const height=2*Math.tan(40*Math.PI/360)*Math.max(18,11.5-depth);
    const scale=aspect<.8?.55:1;
    return {x:(u-.5)*height*aspect,y:(.5-v)*height,z:depth,width:(.68+(index%5)*.09)*scale,height:(.88+(index%5)*.12)*scale};
  });
}
