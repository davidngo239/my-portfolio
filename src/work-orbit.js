export const WORK_PHOTO_COUNT=12;

export function workOrbitPose(index,turn) {
  const angle=(index-2)*Math.PI*2/WORK_PHOTO_COUNT+turn;
  return {
    x:Math.sin(angle)*6.2,y:Math.cos(angle)*.3-.05,z:(Math.cos(angle)-1)*4.5,
    rotationY:Math.sin(angle)*.65,rotationZ:-Math.sin(angle)*.04,
  };
}
