import { currentScreen } from './journey.js';

export function filterSceneHits(hits,progress) {
  const transition=progress.transition;
  const screen=transition&&transition.blend<1?(transition.blend<.5?transition.from:transition.to):currentScreen(progress.current);
  return hits.filter(({object})=>{
    let owner;
    for(let node=object;node;node=node.parent){
      if(node.visible===false)return false;
      if(node.userData?.interactionScreen!==undefined)owner=node.userData.interactionScreen;
    }
    return owner===screen;
  });
}

export const sceneUiSelector='header,nav,button,a,input,textarea,select,label,dialog,.project-story,.personal-profile,.connect-screen,.timeline-toolbar,.music-player';
