export const isCompactViewport=(width,height)=>width<=900&&height>=width;

export function mobileExhibitLayout(width,height,safeTop=0,safeBottom=0) {
  height-=safeTop+safeBottom;
  const workHeight=Math.min(width*.86/1.5,Math.max(96,height-450));
  const short=height<700;
  return {
    workTop:(short?218:height<780?242:270)+safeTop,
    workWidth:workHeight*1.5,
    workHeight,
    certificateCenter:(short?250:height<780?300:375)+safeTop,
    certificateScale:short?.32:.4,
    certificateBottom:(short?250:height<780?300:375)+(short?64:Math.round(height*.13))+safeTop+12,
  };
}
