import { CanvasTexture,SRGBColorSpace } from 'three';

export function artwork(logo, ai) {
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=1280;
  const c=canvas.getContext('2d');c.scale(2,2);
  const bg=c.createLinearGradient(0,0,1024,640);
  bg.addColorStop(0,ai?'#101f2b':'#161823');bg.addColorStop(1,ai?'#14252a':'#262132');
  c.fillStyle=bg;c.fillRect(0,0,1024,640);
  c.strokeStyle=ai?'#78cdd418':'#ddbe8d12';c.lineWidth=1;
  for(let x=48;x<1024;x+=48){c.beginPath();c.moveTo(x,0);c.lineTo(x,640);c.stroke();}
  for(let y=48;y<640;y+=48){c.beginPath();c.moveTo(0,y);c.lineTo(1024,y);c.stroke();}
  c.strokeStyle=ai?'#7bcbd344':'#e4bd7444';c.strokeRect(30,30,964,580);
  c.fillStyle=ai?'#a6dfe3':'#ddc4a3';c.font='18px sans-serif';c.fillText(ai?'02 / IN DEVELOPMENT':'01 / PERSONAL PLATFORM',65,85);
  if(ai){
    c.fillStyle='#eff6f6';c.font='600 58px sans-serif';c.fillText('AI AUTOMATION',65,185);
    c.fillStyle='#8cb3c0';c.font='21px sans-serif';c.fillText('Intelligence, connected to action.',67,230);
    const nodes=[{x:70,label:'DATA'},{x:422,label:'AGENT'},{x:774,label:'ACTION'}];
    c.strokeStyle='#86d9d9';c.lineWidth=2;c.shadowBlur=16;c.shadowColor='#71cddd';
    for(let i=0;i<2;i++){c.beginPath();c.moveTo(nodes[i].x+180,382);c.bezierCurveTo(nodes[i].x+255,382,nodes[i+1].x-70,382,nodes[i+1].x,382);c.stroke();}
    c.shadowBlur=0;
    nodes.forEach(({x,label},i)=>{c.fillStyle=i===1?'#244a50':'#142f3a';c.fillRect(x,335,180,94);c.strokeStyle=i===1?'#b7f0e2':'#497b88';c.strokeRect(x,335,180,94);c.fillStyle='#d5eeee';c.font='500 21px sans-serif';c.textAlign='center';c.fillText(label,x+90,390);});
    c.textAlign='left';c.fillStyle='#91b8c1';c.font='17px sans-serif';c.fillText('PERSONAL PROJECT  /  WORK IN PROGRESS',65,565);
  }else{
    c.drawImage(logo,75,175,245,245);
    c.fillStyle='#f5efe7';c.font='600 63px sans-serif';c.fillText('ANH DEV',365,265);
    c.fillStyle='#fab45a';c.fillText('CAPITAL',365,340);
    c.fillStyle='#b5aabf';c.font='21px sans-serif';c.fillText('SIMULATION  /  RESEARCH  /  NOTES',365,399);
    c.strokeStyle='#d7b57a66';c.beginPath();c.moveTo(65,490);c.lineTo(959,490);c.stroke();
    c.fillStyle='#d8bc94';c.font='23px sans-serif';c.fillText('anhdevcapital.com',65,555);
    c.fillStyle='#8f8599';c.font='17px sans-serif';c.textAlign='right';c.fillText('A continuing personal project',959,555);
  }
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;return texture;
}
