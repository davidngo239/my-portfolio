export const isCompactViewport=(width,height)=>width<1024&&(width<=height||height>500);

export function readExhibitSlot(element, workspace) {
  if (!element?.offsetWidth || !element.offsetHeight) return null;
  let top = 0;
  let left = 0;
  for (let node = element; node && node !== workspace; node = node.offsetParent) {
    top += node.offsetTop;
    left += node.offsetLeft;
  }
  return { width: element.offsetWidth, height: element.offsetHeight, top, left };
}
