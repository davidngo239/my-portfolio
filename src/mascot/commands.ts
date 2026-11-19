export const mascotTricks = [
  { id:'wave', label:'Vẫy tay', detail:'Chào bạn bằng cánh tay bé xíu', duration:2400, pose:'HOVERED', message:'Ê bạn ơi! Mình ở đây nè!' },
  { id:'dance', label:'Quẩy một bài', detail:'Lắc lư, đổi chân và nhún theo nhịp', duration:5000, pose:'RUNNING', message:'Sàn này là của Bii!' },
  { id:'bow', label:'Cúi chào', detail:'Chào khán giả thật trịnh trọng', duration:2200, pose:'IDLE', message:'Xin nhận một tràng pháo tay ạ.' },
  { id:'spin', label:'Xoay như chong chóng', detail:'Quay một vòng rồi choáng váng', duration:3000, pose:'HOVERED', message:'Ủa… ai xoay cả website vậy?' },
  { id:'backflip', label:'Lộn mèo', detail:'Lấy đà rồi nhào ngược trên không', duration:2600, pose:'JUMPING', message:'Đừng thử ở nhà. À, mình đang ở nhà bạn mà.' },
  { id:'cartwheel', label:'Bánh xe tí hon', detail:'Lăn ngang một vòng rồi đứng dậy', duration:2800, pose:'JUMPING', message:'Giao hàng bằng đường lăn!' },
  { id:'handstand', label:'Trồng chuối', detail:'Đứng bằng tay, chân đung đưa', duration:4200, pose:'CLIMBING', message:'Nhìn đời từ một góc khác.' },
  { id:'pushups', label:'Chống đẩy', detail:'Tập thể dục, run tay ở hiệp cuối', duration:5000, pose:'CRAWLING', message:'Một… hai… thôi đếm tới đây được rồi.' },
  { id:'play_dead', label:'Giả chết', detail:'Đổ người, nằm im rồi hé mắt', duration:4200, pose:'SLEEPING', message:'Bii.exe đã ngừng làm việc. Đùa thôi!' },
  { id:'peekaboo', label:'Ú òa', detail:'Nấp sau chiếc hộp rồi ló đầu ra', duration:4500, pose:'HOVERED', message:'Không thấy mình đâu nha… Ú ÒA!' },
  { id:'juggle', label:'Tung ba quả bóng', detail:'Ba quả bóng bay quanh hai tay', duration:6000, pose:'HOVERED', message:'Một tay code, một tay… ủa hết tay rồi.' },
  { id:'magic', label:'Làm phép', detail:'Vung đũa, biến ra một chòm sao', duration:4500, pose:'HOVERED', message:'Úm ba la! Bug biến thành… một con bug khác.' },
  { id:'celebrate', label:'Ăn mừng', detail:'Giơ tay, nhún chân giữa pháo giấy', duration:4000, pose:'HOVERED', message:'Yêêê! Thắng cả sự lười biếng!' },
  { id:'heart', label:'Thả tim', detail:'Ôm tim rồi gửi một chùm tim nhỏ', duration:3800, pose:'SITTING', message:'Tặng bạn. Không thu phí vận chuyển.' },
  { id:'shy', label:'Chọc cho ngại', detail:'Đỏ mặt, che mặt và lắc đầu', duration:3200, pose:'SITTING', message:'Đừng nhìn nữa… ngại thiệt đó.' },
  { id:'laugh', label:'Cù lét', detail:'Cười rung cả người, nước mắt tí hon', duration:3400, pose:'SITTING', message:'Há há! Nhột! Nhột mà!' },
  { id:'tantrum', label:'Giận dỗi', detail:'Dậm chân, phồng má rồi nguôi giận', duration:3500, pose:'WALKING_RIGHT', message:'Hứ! Giận bạn tận… ba giây.' },
  { id:'sleep', label:'Ru ngủ', detail:'Cuộn người và thả những chữ z', duration:6000, pose:'SLEEPING', message:'Cho mình ngủ đúng năm phút… zzz' },
  { id:'high_five', label:'Đập tay!', detail:'Giơ tay chờ bạn chạm để ăn mừng', duration:12000, pose:'HOVERED', message:'Chạm vào bàn tay phía trên mình nhé!' },
  { id:'follow_pointer', label:'Dụ Bii chạy theo', detail:'Đi theo con trỏ trong bề mặt đang đứng', duration:12000, pose:'WALKING_RIGHT', message:'Bạn đi đâu? Cho mình theo với!' },
  { id:'catch_star', label:'Đuổi ngôi sao', detail:'Chạm sao để Bii chạy đến bắt', duration:15000, pose:'RUNNING', message:'Bắt được sao là có quà! Chạm ngôi sao đi.' },
] as const;
export const movementActions = [
  { id:'stand_still', label:'Đứng im', detail:'Giữ nguyên vị trí cho đến khi được cho đi lại.' },
  { id:'resume_movement', label:'Đi lại', detail:'Cho Bii tự đi khám phá tiếp.' },
] as const;
export const mascotActionCatalog = [
  ...mascotTricks,
  ...movementActions,
  { id:'say', label:'Nói', detail:'Hiện lời thoại từ trường text.' },
  { id:'move_to', label:'Đi đến', detail:'Đi đến targetId từ mascot.targets, hoặc tọa độ x và y.' },
].map(({ id, label, detail }) => ({ id, label, detail, name:`mascot.${id}` }));
export type TrickId = typeof mascotTricks[number]['id'];
export type MascotCommand = { action: TrickId; durationMs?: number } | { action:'say'; text:string; durationMs?:number } |
  { action:'stand_still' | 'resume_movement' } |
  { action:'move_to'; targetId:string } | { action:'move_to'; x:number; y:number };
export type CommandSource = 'ai' | 'user' | 'default';
export interface CommandResult { id:string; status:'completed'|'cancelled'|'timeout'|'unreachable'|'busy'; reason?:string }
export interface MascotTarget { id:string; type:string; left:number; right:number; top:number; bottom:number }
export interface ActiveCommand { id:string; command:MascotCommand; source:CommandSource; elapsed:number; duration:number; started:boolean; interacted:boolean }
const actions = new Set<string>(mascotActionCatalog.map(action=>action.id));
export function validateCommand(input: unknown): MascotCommand {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Lệnh phải là một object.');
  const command = input as Record<string, unknown>;
  if (typeof command.action !== 'string' || !actions.has(command.action)) throw new TypeError('Hành động không được hỗ trợ.');
  const allowed = command.action === 'move_to' ? ['action','targetId','x','y'] : command.action === 'say' ? ['action','text','durationMs'] : command.action === 'stand_still' || command.action === 'resume_movement' ? ['action'] : ['action','durationMs'];
  if (Object.keys(command).some(key=>!allowed.includes(key))) throw new TypeError('Lệnh có trường không được hỗ trợ.');
  if (command.durationMs !== undefined && (typeof command.durationMs !== 'number' || !Number.isInteger(command.durationMs) || command.durationMs < 1000 || command.durationMs > 20000)) throw new TypeError('Thời lượng phải từ 1000 đến 20000 ms.');
  if (command.action === 'say' && (typeof command.text !== 'string' || !command.text.trim() || command.text.length > 200)) throw new TypeError('Lời nói phải từ 1 đến 200 ký tự.');
  if (command.action === 'move_to') {
    const named = typeof command.targetId === 'string' && command.targetId.length > 0 && command.targetId.length <= 80;
    const point = typeof command.x === 'number' && Number.isFinite(command.x) && command.x >= 0 && command.x <= 20000 && typeof command.y === 'number' && Number.isFinite(command.y) && command.y >= 0 && command.y <= 20000;
    if (!(named && command.x === undefined && command.y === undefined) && !(point && command.targetId === undefined)) throw new TypeError('Chọn targetId hoặc một điểm x, y hợp lệ.');
  }
  return { ...command } as MascotCommand;
}
export class MascotCommandController {
  private active: ActiveCommand | null = null;
  private resolve: ((result: CommandResult)=>void) | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private serial = 0;
  private listeners = new Set<()=>void>();
  private available: ((command:MascotCommand)=>boolean) | null = null;
  holding = false;
  private targets: (()=>MascotTarget[]) = ()=>[];
  connect(available: (command:MascotCommand)=>boolean, targets: ()=>MascotTarget[]) {
    if (this.available) throw new Error('Mascot controller đã được kết nối.');
    this.available = available; this.targets = targets;
    return () => { this.stop('unmounted'); this.available = null; this.targets = ()=>[]; };
  }
  subscribe(listener: ()=>void) { this.listeners.add(listener); return ()=>{this.listeners.delete(listener);}; }
  current() { return this.active; }
  getStatus() { return this.active ? { id:this.active.id, mode:'controlled', action:this.active.command.action, source:this.active.source } : this.holding ? { mode:'holding', action:'stand_still' } : { mode:'default' }; }
  getTargets() { return this.targets().map(target=>({...target})); }
  run(input:unknown, source:CommandSource = 'ai'): Promise<CommandResult> {
    let command: MascotCommand;
    try { command = validateCommand(input); } catch (error) { return Promise.reject(error); }
    if (!this.available?.(command)) return Promise.reject(new Error('Bii đang bận tương tác hoặc không có trên trang này.'));
    const id = `bii-${++this.serial}`;
    if (this.active?.source === 'user' && source !== 'user') return Promise.resolve({ id, status:'busy', reason:'user_has_control' });
    if (command.action === 'stand_still' || command.action === 'resume_movement') {
      this.stop('replaced');
      this.holding = command.action === 'stand_still';
      this.notify();
      return Promise.resolve({ id, status:'completed' });
    }
    if (this.holding) return Promise.resolve({ id, status:'busy', reason:'standing_still' });
    this.stop('replaced');
    const trick = mascotTricks.find(item=>item.id===command.action);
    const duration = command.action === 'move_to' ? 60000 : command.durationMs ?? trick?.duration ?? 3500;
    this.active = { id, command, source, duration, elapsed:0, started:false, interacted:false };
    const result = new Promise<CommandResult>(resolve=>{this.resolve=resolve;});
    this.timer = setTimeout(()=>this.finish('timeout','deadline'),command.action === 'move_to' ? duration : duration + 20000);
    this.notify(); return result;
  }
  advance(milliseconds:number, ready:boolean) {
    if (!this.active || !ready) return;
    this.active.started = true;
    this.active.elapsed += Math.max(0,Math.min(milliseconds,250));
    if (this.active.elapsed >= this.active.duration) this.finish(['high_five','catch_star'].includes(this.active.command.action) && !this.active.interacted ? 'timeout' : 'completed');
  }
  interact() { if (this.active) { this.active.interacted = true; this.active.elapsed = Math.max(0,this.active.duration-2200); this.notify(); } }
  finish(status:CommandResult['status'], reason?:string) {
    if (!this.active) return;
    const result = { id:this.active.id,status,...(reason ? {reason} : {}) };
    clearTimeout(this.timer); this.timer = undefined; this.active = null;
    const resolve = this.resolve; this.resolve = null; this.notify(); resolve?.(result);
  }
  stop(reason='stopped') { this.finish('cancelled',reason); }
  private notify() { this.listeners.forEach(listener=>listener()); }
}
export const mascotCommands = new MascotCommandController();
export const mascotToolDefinition = {
  name:'control_mascot', description:'Điều khiển Bii. stand_still giữ nguyên vị trí đến khi gọi resume_movement. Lấy targetId mới từ getTargets trước khi di chuyển.',
  parameters:{ type:'object', additionalProperties:false, required:['action'], properties:{
    action:{ type:'string',enum:[...actions],description:'stand_still giữ Bii tại chỗ. resume_movement cho Bii tự đi lại. Hai hành động này chỉ nhận trường action.' }, durationMs:{type:'integer',minimum:1000,maximum:20000,description:'Chỉ dùng cho trò biểu diễn hoặc say.'},
    targetId:{type:'string',maxLength:80,description:'Dùng riêng với move_to; ID từ getTargets, không phải CSS selector.'}, x:{type:'number',minimum:0,maximum:20000,description:'Điểm trong viewport; dùng cùng y thay cho targetId.'}, y:{type:'number',minimum:0,maximum:20000}, text:{type:'string',minLength:1,maxLength:200,description:'Chỉ dùng với say; hiển thị như văn bản thường.'},
  } },
};
export interface MascotBridge {
  run(command:MascotCommand):Promise<CommandResult>;
  stop():boolean;
  getStatus():ReturnType<MascotCommandController['getStatus']>;
  getTargets():MascotTarget[];
  listActions():string[];
  getToolDefinition():typeof mascotToolDefinition;
}
declare global { interface Window { biiMascot?:MascotBridge } }
