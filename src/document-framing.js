import { Matrix3 } from 'three';

// Map a rectangular display to the photographed paper without changing its pixels.
export function documentProjection([p0,p1,p2,p3]) {
  const dx1=p1[0]-p2[0],dx2=p3[0]-p2[0],dx3=p0[0]-p1[0]+p2[0]-p3[0];
  const dy1=p1[1]-p2[1],dy2=p3[1]-p2[1],dy3=p0[1]-p1[1]+p2[1]-p3[1];
  const denominator=dx1*dy2-dx2*dy1;
  const g=(dx3*dy2-dx2*dy3)/denominator,h=(dx1*dy3-dx3*dy1)/denominator;
  return new Matrix3().set(p1[0]-p0[0]+g*p1[0],p3[0]-p0[0]+h*p3[0],p0[0],p1[1]-p0[1]+g*p1[1],p3[1]-p0[1]+h*p3[1],p0[1],g,h,1);
}

export function documentCssTransform(crop,width,height) {
  const m=documentProjection(crop).invert().elements;
  return `matrix3d(${[m[0],m[1]*height/width,0,m[2]/width,m[3]*width/height,m[4],0,m[5]/height,0,0,1,0,m[6]*width,m[7]*height,0,m[8]].join(',')})`;
}
