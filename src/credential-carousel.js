export function credentialOffset(index,position,count) {
  return ((index-position+count/2)%count+count)%count-count/2;
}

export function credentialTarget(position,index,count) {
  return position+credentialOffset(index,position,count);
}

export function credentialPose(offset) {
  const distance=Math.abs(offset);
  return {
    x:offset*.76,y:Math.sin(offset*1.15)*1.0,z:-distance*.55,
    rotationY:-offset*.035,rotationZ:offset*.035,
    scale:1-Math.min(distance,2.5)*.065,visible:distance<2.5,
  };
}

export function credentialTransitionPose(index,state,count,motion=true) {
  const pose={...credentialPose(credentialOffset(index,state.value,count)),rotationX:0,opacity:1};
  if(state.blend>=1||state.from===state.to)return pose;
  const wave=Math.sin(Math.PI*state.blend),direction=Math.sign(state.to-state.from);
  const incoming=credentialOffset(index,Math.round(state.to),count)===0;
  const outgoing=credentialOffset(index,Math.round(state.from),count)===0;
  if(incoming||outgoing){
    const from=credentialPose(credentialOffset(index,state.from,count)).z;
    const to=credentialPose(credentialOffset(index,state.to,count)).z;
    const ease=state.blend*state.blend*(3-2*state.blend);
    pose.z=from+(to-from)*ease;
  }
  if(incoming){
    if(motion){pose.y+=wave*.45;pose.rotationX=-wave*.12;pose.rotationY+=wave*direction*.2;pose.scale*=1+wave*.03;}
  }else if(outgoing){
    if(motion)pose.rotationY-=wave*direction*.12;
  }
  return pose;
}
