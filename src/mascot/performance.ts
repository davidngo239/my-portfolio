import { clamp, mascotConfig, type MascotState } from './config.ts';
import { mascotTricks, type MascotCommandController, type TrickId } from './commands.ts';
import { type MascotEngine } from './engine.ts';
import { type Platform, type Connection } from './platforms.ts';
export class MascotPerformer {
  private seenClimbs = 0;
  private arrivalPending = false;
  private arrivalId: string | null = null;
  private arrivalIndex = -1;
  private seenFailure = 0;
  private complaint: 'sad'|'tantrum'|null = null;
  private reactionId: string|null = null;
  private reactionText = '';
  private sadId: string|null = null;
  private id: string | null = null;
  private targetId: string | null = null;
  private chasing = false;
  private starX = 0;
  private nextIdle = 0;
  private pet: MascotEngine;
  private controller: MascotCommandController;
  constructor(pet: MascotEngine, controller: MascotCommandController) { this.pet=pet;this.controller=controller;this.seenClimbs=pet.climbCompletions; }
  interact() {
    if (this.controller.current()?.command.action==='catch_star') this.chasing=true;
    else if (this.controller.current()?.command.action==='high_five') this.controller.interact();
  }
  leave() {
    if(this.controller.current())return;
    void this.controller.run({action:'wave',durationMs:4000},'default').catch(()=>{});
    const active=this.controller.current();if(active){this.reactionId=active.id;this.reactionText='Ơ, bạn đi rồi hả? Lần sau quay lại chơi với Bii nha!';}
  }
  step(dt:number,now:number,platforms:Platform[],graph:Map<string,Connection[]>,width:number,height:number,pointerX:number,reduced:boolean,paused:boolean,allowIdle:boolean) {
    if(paused || this.controller.holding)return null;
    const pet=this.pet, controller=this.controller;
    let active=controller.current();
    const failure=pet.failedAttempts;
    if(failure.serial!==this.seenFailure){
      this.seenFailure=failure.serial;
      if(failure.count>=3&&(failure.count===3||failure.count%2===1))this.complaint=failure.count%4===1?'tantrum':'sad';
      if(failure.count>=3&&active?.command.action==='move_to'){controller.finish('unreachable','repeated_failed_attempts');active=null;}
    }
    if(this.complaint&&!active&&!paused&&pet.support){
      const mood=this.complaint;this.complaint=null;
      void controller.run({action:mood==='sad'?'shy':'tantrum',durationMs:5000},'default').catch(()=>{});active=controller.current();
      if(active){this.reactionId=active.id;this.sadId=mood==='sad'?active.id:null;this.reactionText=mood==='sad'?'Huhu… nhảy mãi không tới! Bạn kéo thả mình lên chỗ đó giúp với!':'Hứ! Nhảy hoài vẫn hụt! Chân ngắn có lỗi gì đâu… kéo mình lên giúp đi!';}
    }
    if(pet.climbCompletions!==this.seenClimbs){this.seenClimbs=pet.climbCompletions;this.arrivalPending=true;}
    if(this.arrivalPending&&!active&&!paused&&pet.support&&pet.support!=='floor'){
      this.arrivalPending=false;
      void controller.run({action:'tantrum',durationMs:3500},'default').catch(()=>{});
      active=controller.current();
      if(active){this.arrivalId=active.id;this.arrivalIndex=(this.arrivalIndex+1)%3;}
    }
    if ((active?.id||null)!==this.id) {
      this.id=active?.id||null;this.targetId=null;this.chasing=false;this.nextIdle=now+25000;
      pet.cancelIntent();pet.autonomous=!active;
      if (active && active.command.action!=='move_to' && !pet.support) pet.release();
      const support=platforms.find(p=>p.id===pet.support);
      this.starX=clamp(pet.x+(pet.x<width/2?100:-100),Math.max(32,support?.left||32),Math.min(width-32,support?.right||width-32));
    }
    if (!this.nextIdle) this.nextIdle=now+25000;
    if (!active) {
      pet.autonomous=true;pet.step(dt,now/1000,platforms,graph,width,height,reduced);
      if (allowIdle && !paused && !reduced && pet.support && now>=this.nextIdle && ['IDLE','SITTING','SLEEPING'].includes(pet.state)) {
        this.nextIdle=now+25000;
        const tricks:TrickId[]=['wave','bow','juggle','magic','laugh','heart'];
        void controller.run({action:tricks[Math.floor(Math.random()*tricks.length)]},'default').catch(()=>{});
      }
      return null;
    }
    pet.autonomous=false;
    const command=active.command,definition=mascotTricks.find(item=>item.id===command.action);
    if (command.action==='move_to') {
      if (!this.targetId) {
        this.targetId='targetId' in command ? command.targetId : [...platforms].sort((a,b)=>
          Math.hypot(clamp(command.x,a.left,a.right)-command.x,a.top-command.y)-Math.hypot(clamp(command.x,b.left,b.right)-command.x,b.top-command.y))[0]?.id||null;
      }
      if (reduced && (this.targetId!==pet.support || ('x' in command && Math.abs(command.x-pet.x)>4))) controller.finish('unreachable','reduced_motion');
      else if (!paused) {
        if (!this.targetId || !platforms.some(p=>p.id===this.targetId)) controller.finish('unreachable','target_missing');
        else {
          const result=pet.seek(this.targetId,platforms,graph);
          if (result==='arrived') {
            if ('x' in command) {
              const target=platforms.find(p=>p.id===this.targetId)!;
              const x=clamp(command.x,Math.max(24,target.left+8),Math.min(width-24,target.right-8));
              pet.walkTo(x);if(Math.abs(pet.x-x)<4)controller.finish('completed');
            } else controller.finish('completed');
          }
          else if (result==='unreachable') controller.finish('unreachable','no_path');
        }
      }
      pet.step(dt,now/1000,platforms,graph,width,height,reduced);
      controller.advance(dt*1000,!paused);
      return {action:'move_to',frame:pet.frame(now/1000,reduced),text:'Đi thám hiểm chỗ mới nào!',ready:true,starX:this.starX,chasing:false};
    }
    if (!paused && command.action==='follow_pointer') pet.walkTo(pointerX);
    if (!paused && command.action==='catch_star' && this.chasing && !active.interacted) {
      pet.walkTo(this.starX);
      if (reduced || Math.abs(pet.x-this.starX)<10) { controller.interact();pet.cancelIntent(); }
    }
    pet.step(dt,now/1000,platforms,graph,width,height,reduced);
    const ready=!!pet.support;
    controller.advance(dt*1000,ready&&!paused);
    const action=active.interacted?'celebrate':active.id===this.sadId?'sad':command.action;
    const pose:MascotState=active.interacted?'HOVERED':command.action==='say'?'SPEAKING':definition?.pose||'IDLE';
    const frame=ready && (active.interacted || !['follow_pointer','catch_star'].includes(command.action))
      ? ({HOVERED:[16,17],SITTING:[14],SLEEPING:[15],CLIMBING:[6,7,8],CRAWLING:[12,13],RUNNING:[1,3],WALKING_RIGHT:[1,3],IDLE:[0],JUMPING:[4],SPEAKING:[16,0]} as Partial<Record<MascotState,number[]>>)[pose]||[0] : null;
    const special=mascotConfig.character.tricks[action as TrickId];
    return {
      action:ready?action:'settling',frame:ready&&special?special[reduced?0:Math.floor(active.elapsed/180)%special.length]:frame?frame[reduced?0:Math.floor(active.elapsed/180)%frame.length]:pet.frame(now/1000,reduced),
      text:!ready?'Đợi mình tìm chỗ đứng đã nhé…':active.interacted?'Yê! Bạn thắng rồi!':active.id===this.reactionId?this.reactionText:active.id===this.arrivalId?['Hừ! Leo muốn xỉu luôn! Đừng reload nữa nha!','Mới bò lên được đó! Ai làm mình rớt là giận thiệt á!','Tới rồi! Chân ngắn mà bắt leo cao quá vậy trời!'][this.arrivalIndex]:command.action==='say'?command.text:command.action==='catch_star'&&this.chasing?'Đứng lại, ngôi sao! Bii tới đây!':definition?.message||'',
      ready,starX:this.starX,chasing:this.chasing,
    };
  }
}
