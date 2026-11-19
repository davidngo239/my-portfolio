import { clamp, mascotConfig, type MascotState } from './config.ts';
import { landing, type Platform, type Connection } from './platforms.ts';
import { surfaceTop,surfaceSide,surfaceCrest } from './paint.ts';
export class MascotEngine {
  x = 100; y = 100; vx = 0; vy = 0; facing = 1;
  state: MascotState = 'FALLING';
  support: string | null = null;
  target: Platform | null = null;
  destination = 100;
  until = 0;
  autonomous = true;
  climbCompletions = 0;
  failedAttempts = { serial:0, targetId:'', count:0 };
  private attempt: string | null = null;
  private failedAttempt() {
    if(!this.attempt)return;
    this.failedAttempts={serial:this.failedAttempts.serial+1,targetId:this.attempt,count:this.failedAttempts.targetId===this.attempt?this.failedAttempts.count+1:1};this.attempt=null;
  }
  private reached(id:string){if(this.attempt===id){this.attempt=null;this.failedAttempts={...this.failedAttempts,count:0};}else this.failedAttempt();}
  handholds: {x:number;y:number}[] | null = null;
  private walkingTo: string | null = null;
  private manualX: number | null = null;
  private climbSide = -1;
  private pullStart = 0;
  private climbX = 0;
  private climbY = 0;
  private catching = false;
  private approachSide = -1;
  private recent: string[] = [];
  private lastSupport: string | null = null;
  private descendingTo: Platform | null = null;
  private departed: string | null = null;
  private viewportWidth = Infinity;
  private random: () => number;
  private config: typeof mascotConfig;
  constructor(random = Math.random, config = mascotConfig) { this.random = random; this.config = config; }
  private grip(target: Platform, side: number) {
    const hand=surfaceSide(target,clamp(this.y-52,target.top,target.bottom-.1),side);
    return clamp((hand?.x??(side < 0 ? target.left : target.right)) + side * 24, 24, Math.max(24, this.viewportWidth - 24));
  }
  private hold(target:Platform,y:number) {
    const first=surfaceSide(target,clamp(y,target.top,target.bottom-.1),this.climbSide);
    if(!first||Math.abs(first.x-this.x)>60||Math.abs(first.y-(this.y-32))>68)return false;
    const second=surfaceSide(target,Math.min(target.bottom-.1,first.y+12),this.climbSide);
    this.handholds=[first,second&&Math.abs(second.x-this.x)<=60?second:first];return true;
  }
  cancelIntent() {
    this.manualX = null;this.walkingTo=null;
    if (this.support) { this.target = null; this.descendingTo = null; this.vx = 0; this.state = 'IDLE'; this.until = 0; }
  }
  walkTo(x: number) { this.manualX = x; }
  seek(id: string, platforms: Platform[], graph: Map<string, Connection[]>) {
    if (this.support === id) return 'arrived';
    if (this.target || !this.support) return 'moving';
    const source = platforms.find(platform=>platform.id===this.support);
    if (!source || !platforms.some(platform=>platform.id===id)) return 'unreachable';
    const queue = [{ id:source.id, first:null as Connection | null }], seen = new Set([source.id]);
    for (let index=0; index<queue.length; index++) {
      for (const link of graph.get(queue[index].id) || []) {
        if (seen.has(link.target.id)) continue;
        const first = queue[index].first || link;
        if (link.target.id === id) { this.takeLink(first,source); return 'moving'; }
        seen.add(link.target.id); queue.push({id:link.target.id,first});
      }
    }
    return 'unreachable';
  }
  private takeLink(link: Connection, support: Platform) {
    if (link.kind === 'jump') { this.jump(link.target); return; }
    if(link.kind==='walk'){this.walkingTo=link.target.id;this.target=link.target;this.state='WALKING_RIGHT';return;}
    const side = link.kind === 'descend'
      ? link.target.left - support.left + Math.abs(this.x - support.left) * .1 <= support.right - link.target.right + Math.abs(this.x - support.right) * .1 ? -1 : 1
      : this.x < (link.target.left + link.target.right) / 2 ? -1 : 1;
    this.approachSide = side;
    this.descendingTo = link.kind === 'descend' ? link.target : null;
    this.target = link.kind === 'descend' ? support : link.target;
    this.destination = this.grip(this.target,side); this.state = 'WALKING_RIGHT';
  }
  frame(now: number, reduced = false) {
    const frames = this.config.character.frames[this.state];
    if (reduced) return frames[0];
    if (this.state === 'HANGING') {
      if (this.descendingTo) return frames[Math.max(0, frames.length - 1 - Math.floor((now - this.pullStart) / .325))];
      const elapsed = now - this.pullStart - (this.config.platforms.enableEdgeHanging ? .45 : 0);
      return frames[elapsed < 0 ? 0 : Math.min(frames.length - 1, 1 + Math.floor(elapsed / .325))];
    }
    return frames[Math.floor(now / .18) % frames.length];
  }
  release() { this.attempt=null;this.support = null; this.target = null; this.handholds=null;this.walkingTo=null;this.descendingTo = null; this.departed = null; this.catching = false; this.vx = 0; this.vy = 0; this.state = 'FALLING'; }
  jump(target: Platform) {
    this.attempt=target.top<this.y-16?target.id:null;
    this.handholds=null;this.walkingTo=null;
    this.departed = this.support;
    this.target = target;
    this.descendingTo = null; this.catching = false;
    const margin=Math.min(8,(target.right-target.left)/2),end = clamp(this.x, target.left + margin, target.right - margin);
    if (target.top > this.y + 16) {
      this.vx = (end - this.x) / Math.sqrt(2 * (target.top - this.y) / this.config.movement.gravity);
      this.vy = 0; this.support = null; this.state = 'FALLING'; return;
    }
    const speed = Math.min(this.config.movement.jumpSpeed, Math.sqrt(2 * this.config.movement.gravity * (Math.max(0, this.y - target.top) + 20)));
    const seconds = (speed + Math.sqrt(Math.max(0, speed * speed + 2 * this.config.movement.gravity * (target.top - this.y)))) / this.config.movement.gravity;
    this.vx = (end - this.x) / seconds;
    this.vy = -speed;
    this.support = null; this.state = 'JUMPING';
  }
  climb(target: Platform, side: number) {
    this.attempt=target.id;
    this.target = target; this.climbSide = side;
    this.descendingTo = null;
    this.catching = false;
    this.facing = Math.sign((side < 0 ? target.left : target.right) - this.x) || -side; this.vx = 0; this.vy = 0;
    this.support = null; this.state = 'CLIMBING';
  }
  private descend(now: number) {
    this.climbSide = this.approachSide; this.facing = -this.climbSide;
    this.climbX = this.x; this.climbY = this.y; this.pullStart = now;
    this.support = null; this.vx = 0; this.vy = 0; this.state = 'HANGING';
  }
  private reach(target: Platform, side: number) {
    this.attempt=target.id;
    this.departed = this.support;
    const gripX = this.grip(target, side);
    const rise = Math.max(24, this.y - target.bottom - 40);
    const speed = Math.min(this.config.movement.jumpSpeed, Math.sqrt(2 * this.config.movement.gravity * (rise + 12)));
    const seconds = (speed + Math.sqrt(Math.max(0, speed * speed - 2 * this.config.movement.gravity * rise))) / this.config.movement.gravity;
    this.target = target; this.approachSide = side; this.catching = true;
    this.vx = (gripX - this.x) / seconds; this.vy = -speed;
    this.support = null; this.state = 'JUMPING';
  }
  step(dt: number, now: number, platforms: Platform[], graph: Map<string, Connection[]>, width: number, height: number, reduced = false) {
    if (dt > .05) {
      const duration = Math.min(dt, .25);
      for (let elapsed = 0; elapsed < duration; elapsed += .05) {
        const delta = Math.min(.05, duration - elapsed);
        this.step(delta, now - duration + elapsed + delta, platforms, graph, width, height, reduced);
      }
      return;
    }
    this.viewportWidth = width;
    this.x = clamp(this.x, 24, Math.max(24, width - 24));
    const floorY=platforms.find(p=>p.id==='floor')?.top??height-4;
    this.y = clamp(this.y, 64, Math.max(64, floorY));
    if (['DRAGGING', 'HOVERED', 'CHATTING', 'SPEAKING', 'HIDDEN'].includes(this.state)) return;
    if (this.support && this.support !== this.lastSupport) {
      this.recent = [...this.recent.filter(id => id !== this.support), this.support].slice(-12);
      this.lastSupport = this.support;
    }
    if (this.target) {
      const updated = platforms.find(p => p.id === this.target!.id);
      if (updated) this.target = updated;
      else if (this.support) { this.target = null; this.until = 0; this.state = 'IDLE'; }
      else { this.release(); return; }
    }
    const support = platforms.find(p => p.id === this.support),level=support?surfaceTop(support,this.x):null;
    if (this.support && level===null) this.release();
    else if(support?.paint&&level!==null&&Math.abs(level-this.y)>12){
      if(level<this.y){this.climb(support,this.facing<0?1:-1);}else this.release();
    }
    else if (level!==null) this.y = level;
    if(reduced&&this.support){this.state='IDLE';return;}
    if(reduced&&this.handholds)return;
    if (this.state === 'CLIMBING' || this.state === 'HANGING') {
      const target = platforms.find(p => p.id === this.target?.id);
      if (!target) { this.release(); return; }
      this.target = target;
      if (this.descendingTo) {
        const goal = platforms.find(p => p.id === this.descendingTo!.id);
        if (!goal) { this.release(); return; }
        this.descendingTo = goal;
        const gripX = this.grip(target, this.climbSide);
        this.facing = Math.sign((this.climbSide < 0 ? target.left : target.right) - gripX) || -this.climbSide;
        if (this.state === 'HANGING') {
          const t = clamp((now - this.pullStart) / .65, 0, 1);
          this.x = this.climbX + (gripX - this.climbX) * t;
          this.y = target.top + 52 * t;
          if (t === 1) this.state = 'CLIMBING';
        } else {
          const bottom = Math.min(goal.top + 52, floorY);
          this.x = gripX; this.y = Math.min(bottom, this.y + dt * 47);
          if (this.y >= bottom) {
            if (goal.id === 'floor') { this.support = goal.id; this.target = null; this.descendingTo = null; this.state = 'IDLE'; this.until = now + .6; }
            else this.jump(goal);
          }
        }
        if(this.state==='CLIMBING'||this.state==='HANGING'){if(!this.hold(target,this.state==='HANGING'?target.top:this.y-52)){this.failedAttempt();this.release();}}
        return;
      }
      if (this.state === 'CLIMBING') {
        const grip=this.grip(target,this.climbSide);
        this.x+=Math.sign(grip-this.x)*Math.min(Math.abs(grip-this.x),dt*140);
        if (this.y > target.top + 52) this.y = Math.max(target.top + 52, this.y - dt * 47);
        if (this.y <= target.top + 52) {
          this.state = 'HANGING'; this.pullStart = now; this.climbX = this.x; this.climbY = this.y;
        }
      } else {
        const t = clamp((now - this.pullStart - (this.config.platforms.enableEdgeHanging ? .45 : 0)) / .65, 0, 1);
        const crest=surfaceCrest(target,this.climbX-this.climbSide*24);
        if(!crest){this.failedAttempt();this.release();return;}
        this.x = this.climbX + (crest.x - this.climbX) * t;
        this.y = this.climbY + (crest.y - this.climbY) * t;
        if (t === 1) { this.reached(target.id);this.support = target.id; this.state = 'IDLE'; this.target = null;this.handholds=null; this.climbCompletions++; this.until = now + .5;return; }
      }
      if(!this.hold(target,this.state==='HANGING'?target.top:this.y-52)){this.failedAttempt();this.release();}
      else this.facing=Math.sign(this.handholds![0].x-this.x)||this.facing;
      return;
    }
    if (!this.support) {
      const oldY = this.y;
      this.vy += this.config.movement.gravity * dt;
      this.y += this.vy * dt; this.x += this.vx * dt;
      this.facing = Math.sign(this.vx) || this.facing;
      this.state = this.vy < 0 ? 'JUMPING' : 'FALLING';
      const launch = platforms.find(p => p.id === this.departed);
      const launchTop=launch?surfaceTop(launch,this.x):null;
      if (launch && (launchTop===null || oldY > launchTop + 1 || this.y < launchTop - 1)) this.departed = null;
      if (this.catching && this.target) {
        const gripX = this.grip(this.target, this.approachSide);
        if (Math.abs(this.x - gripX) < 10 && this.y - 52 <= this.target.bottom && this.y >= this.target.top + 24) {
          this.climb(this.target, this.approachSide); return;
        }
      }
      const hit = this.vy >= 0 && landing(platforms.filter(p => p.id !== this.departed), this.x, oldY, this.y);
      if (hit) { this.reached(hit.id);this.y = hit.top; this.support = hit.id; this.vy = 0; this.vx = 0; this.target = null; this.departed = null; this.catching = false; this.state = 'IDLE'; this.until = now + .6; }
      return;
    }
    this.handholds=null;
    if(this.walkingTo&&this.target){
      const goal=this.target,crest=surfaceCrest(goal,this.x);
      if(!crest){this.release();return;}
      const destination=crest.x,distance=destination-this.x;
      this.facing=Math.sign(distance)||this.facing;this.x+=this.facing*Math.min(Math.abs(distance),this.config.movement.speed*dt);
      const top=surfaceTop(goal,this.x);if(top!==null){this.support=goal.id;this.y=top;this.target=null;this.walkingTo=null;this.state='IDLE';this.until=now+.2;}return;
    }
    if (!this.autonomous && !this.target) {
      this.state = 'IDLE';
      if (this.manualX !== null) {
        const destination = clamp(this.manualX, Math.max(24,support!.left+8), Math.min(width-24,support!.right-8));
        const distance = destination-this.x;
        if (Math.abs(distance)>3) { this.facing = Math.sign(distance); this.x += this.facing*Math.min(Math.abs(distance),this.config.movement.speed*1.6*dt); this.state = 'RUNNING'; }
      }
      return;
    }
    if (!this.target && now >= this.until) {
      const choice = this.random();
      const links = (graph.get(this.support) || []).filter(link=>this.failedAttempts.count<3||link.target.id!==this.failedAttempts.targetId);
      const score = (link: Connection) => {
        const visited = this.recent.indexOf(link.target.id);
        return (visited < 0 ? 0 : 10000 + visited * 100) + (link.kind === 'climb' ? 0 : link.kind === 'descend' ? 1000 : 2000) +
          (link.target.bottom - link.target.top > 200 ? 750 : 0) +
          Math.min(Math.abs(this.x - link.target.left), Math.abs(this.x - link.target.right));
      };
      if (links.length) {
        const ranked=[...links].sort((a,b)=>score(a)-score(b));
        const choices=ranked.filter(link=>score(link)<=score(ranked[0])+170);
        const link=choices[Math.floor(this.random()*choices.length)];
        this.takeLink(link,support!);
        if (link.kind === 'jump') return;
      } else if (choice > .82) {
        this.state = choice > .94 ? 'SLEEPING' : 'SITTING'; this.until = now + 3 + this.random() * 3; return;
      } else {
        this.target = null;
        this.destination = clamp(support!.left + 12 + this.random() * Math.max(0, support!.right - support!.left - 24), 32, width - 32);
      }
      this.until = now + 3 + this.random() * 3;
      this.state = this.target ? 'WALKING_RIGHT' : choice < .15 ? 'RUNNING' : choice > .7 ? 'CRAWLING' : 'WALKING_RIGHT';
    }
    if (['IDLE', 'SITTING', 'SLEEPING'].includes(this.state)) return;
    if (this.target) {
      this.destination = this.grip(this.target, this.approachSide);
      const distance = Math.abs(this.destination - this.x);
      const leaving = this.destination < this.x ? this.x - 4 <= support!.left : this.x + 4 >= support!.right;
      if (distance < 4 || leaving) {
        if (this.descendingTo) this.descend(now);
        else if (distance <= 32 && this.y - 52 <= this.target.bottom && this.y >= this.target.top + 16) this.climb(this.target, this.approachSide);
        else this.reach(this.target, this.approachSide);
        return;
      }
    }
    if (Math.abs(this.destination - this.x) < 4) {
      this.state = 'IDLE'; this.until = now + 1; return;
    }
    this.facing = Math.sign(this.destination - this.x);
    const speed = this.config.movement.speed * (this.state === 'RUNNING' ? 1.8 : this.state === 'CRAWLING' ? .45 : 1);
    this.x += this.facing * Math.min(Math.abs(this.destination - this.x), speed * dt);
    if (!['RUNNING', 'CRAWLING'].includes(this.state)) this.state = this.facing < 0 ? 'WALKING_LEFT' : 'WALKING_RIGHT';
  }
}
