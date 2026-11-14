// Fibonacci positions avoid random layout changes when entering the AI exhibit.
export function automationGraph(count=48) {
  const nodes=Array.from({length:count},(_,i)=>{
    const y=1-(i/(count-1))*2,r=Math.sqrt(1-y*y),angle=i*Math.PI*(3-Math.sqrt(5));
    return [Math.cos(angle)*r*1.9,y*1.9,Math.sin(angle)*r*1.9];
  });
  const edges=nodes.flatMap((_,i)=>[[i,(i+1)%count],[i,(i+7)%count]]);
  return {nodes,edges};
}
