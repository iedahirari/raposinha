import {advance,distance,fresh,mapRadius,record,trees,walkable,wildlife} from './simulation.mjs';

const canvas=document.querySelector('canvas');
const ctx=canvas.getContext('2d');
const start=document.querySelector('#start');
const notice=document.querySelector('#notice');
const journal=document.querySelector('#journal');
const needs=document.querySelector('#needs');
const saveKey='raposa-de-pedra-v1';
let state=fresh(Date.now());
try {
  const saved=JSON.parse(localStorage.getItem(saveKey));
  if(saved && Number.isFinite(saved.savedAt) && Array.isArray(saved.buildings)) state=saved;
} catch {}
const absent=advance(state,Date.now());
if(absent>=15) notice.textContent='A raposinha viveu enquanto você estava fora. Veja o diário.';
const player={x:0,z:-5,yaw:0,pitch:-.12};
const keys=new Set();

function save() {
  try {
    localStorage.setItem(saveKey,JSON.stringify(state));
  } catch {
    notice.textContent='O navegador bloqueou o salvamento da clareira.';
  }
}

let journalSignature='';
function updateStatus() {
  needs.textContent=`${state.action} · Fome ${Math.round(state.hunger)}% · Energia ${Math.round(state.energy)}% · ${state.seeds} sementes`;
  const signature=JSON.stringify(state.journal);
  if(signature===journalSignature) return;
  journalSignature=signature;
  journal.replaceChildren(...state.journal.map(message=>{
    const item=document.createElement('li');
    item.textContent=message;
    return item;
  }));
}

start.onclick=()=>canvas.requestPointerLock();
document.addEventListener('pointerlockchange',()=>{
  start.hidden=document.pointerLockElement===canvas;
  keys.clear();
});
document.addEventListener('mousemove',event=>{
  if(!start.hidden) return;
  player.yaw+=event.movementX*.0025;
  player.pitch=Math.max(-1.15,Math.min(1.15,player.pitch-event.movementY*.0025));
});
document.addEventListener('keyup',event=>keys.delete(event.code));
window.addEventListener('blur',()=>keys.clear());
document.addEventListener('keydown',event=>{
  if(!start.hidden) return;
  keys.add(event.code);
  if(event.repeat) return;
  if(event.code==='Digit1'||event.code==='Digit2') {
    const x=Math.round(player.x+3*Math.sin(player.yaw));
    const z=Math.round(player.z+3*Math.cos(player.yaw));
    if(!walkable(x,z)||[...wildlife,...state.buildings].some(s=>distance(s,{x,z})<2)) {
      notice.textContent='Escolha um espaço livre à sua frente.';
      return;
    }
    const den=event.code==='Digit1';
    state.buildings.push({x,z,type:den?'toca':'horta',name:den?'toca de madeira':'horta de frutas'});
    notice.textContent=den?'Toca instalada.':'Horta instalada.';
  } else if(event.code==='KeyE'||event.code==='KeyF') {
    if(distance(state,player)>2.8) {
      notice.textContent='Chegue mais perto da raposinha.';
      return;
    }
    if(event.code==='KeyE') {
      state.hunger=Math.max(0,state.hunger-32);
      record(state,'Ganhei uma fruta de você.');
      notice.textContent='A raposinha comeu uma fruta.';
    } else {
      state.energy=Math.max(0,state.energy-5);
      state.action='Brincando';
      record(state,'Brinquei com você na clareira.');
      notice.textContent='A raposinha deu um pulinho.';
    }
  } else return;
  updateStatus();
  save();
});

const terrain=[];
function box(list,x,y,z,w,h,d,colors,angle=0) {
  const vertices=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]
    .map(([a,b,c])=>{
      const dx=a*w/2,dz=c*d/2;
      return [x+dx*Math.cos(angle)+dz*Math.sin(angle),y+b*h/2,z-dx*Math.sin(angle)+dz*Math.cos(angle)];
    });
  const faces=[[0,1,2,3],[5,4,7,6],[4,0,3,7],[1,5,6,2],[3,2,6,7]];
  faces.forEach((face,i)=>list.push({vertices:face.map(index=>vertices[index]),color:colors[i%colors.length]}));
}

for(let x=-mapRadius;x<mapRadius;x++) for(let z=-mapRadius;z<mapRadius;z++) {
  const color=['#778e46','#819b4c','#8aa353','#78984b'][(x*x+z*z+Math.abs(x*z*13))%4];
  terrain.push({color,vertices:[[x,0,z],[x+1,0,z],[x+1,0,z+1],[x,0,z+1]]});
}
for(const [x,z] of trees) {
  box(terrain,x,1.15,z,.74,2.3,.74,['#795036','#8d5a3c']);
  box(terrain,x,2.75,z,2.05,1.65,2.05,['#275d49','#327255','#2c6346','#3a7550','#4c8a59']);
  box(terrain,x,3.72,z,1.25,.55,1.25,['#4e8756']);
}
function structure(list,{x,z,type,name}) {
  if(type==='toca') {
    const stone=name==='rocha abrigada';
    const walls=stone?['#737e7a','#9da9a1']:['#956044','#b47d55'];
    box(list,x-.7,.58,z,.36,1.16,1.42,walls);
    box(list,x+.7,.58,z,.36,1.16,1.42,walls);
    box(list,x,1.25,z,1.85,.36,1.7,stone?walls:['#644a41','#83614f']);
  } else {
    box(list,x,.13,z,1.7,.26,1.45,['#664732','#8c5b3a']);
    for(const offset of [-.5,0,.5]) {
      box(list,x+offset,.37,z,.42,.41,.74,['#426836','#608642']);
      box(list,x+offset,.59,z,.19,.19,.2,['#e88051']);
    }
  }
}
wildlife.forEach(s=>structure(terrain,s));

function fox(list) {
  const sleeping=state.action==='Dormindo';
  const height=sleeping?-.17:state.action==='Brincando'?Math.max(0,Math.sin(performance.now()/65))*.2:0;
  const gray=['#647578','#819092','#728486','#9ba9a6','#bcc6bd'];
  const copper=['#a76548','#bd7651','#cf8962'];
  function part(x,y,z,w,h,d,color) {
    const c=Math.cos(state.angle),s=Math.sin(state.angle);
    box(list,state.x+x*c+z*s,y+height,state.z-x*s+z*c,w,h,d,color,state.angle);
  }
  part(0,.43,0,.59,.46,.92,gray);
  part(0,.65,.43,.59,.54,.49,gray);
  part(0,.53,.74,.34,.2,.27,copper);
  part(0,.6,.89,.15,.12,.08,['#253d3d']);
  for(const x of [-.2,.2]) {
    part(x,.98,.42,.15,.31,.19,copper);
    part(x,.71,.68,.076,.078,.028,['#183739']);
    for(const z of [-.26,.26]) part(x,.16,z,.17,.31,.17,gray);
  }
  part(0,.39,-.62,.29,.29,.55,copper);
}

function draw() {
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(canvas.width!==width||canvas.height!==height) {
    canvas.width=width;
    canvas.height=height;
  }
  const sky=ctx.createLinearGradient(0,0,0,height);
  sky.addColorStop(0,'#77bdbd');
  sky.addColorStop(1,'#f3dfa5');
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,width,height);
  const scene=[...terrain];
  state.buildings.forEach(s=>structure(scene,s));
  fox(scene);
  const sy=Math.sin(player.yaw),cy=Math.cos(player.yaw);
  const sp=Math.sin(player.pitch),cp=Math.cos(player.pitch);
  const focal=height*.86;
  const projected=[];
  for(const face of scene) {
    const camera=face.vertices.map(([x,y,z])=>{
      x-=player.x;
      z-=player.z;
      y-=1.58;
      const forward=x*sy+z*cy;
      return [x*cy-z*sy,y*cp-forward*sp,forward*cp+y*sp];
    });
    const clipped=[];
    camera.forEach((a,i)=>{
      const b=camera[(i+1)%camera.length];
      const near=.09;
      if(a[2]>=near) clipped.push(a);
      if((a[2]>=near)!==(b[2]>=near)) {
        const t=(near-a[2])/(b[2]-a[2]);
        clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near]);
      }
    });
    if(clipped.length<3) continue;
    const depth=clipped.reduce((sum,p)=>sum+p[2],0)/clipped.length;
    const points=clipped.map(([x,y,z])=>[width/2+x*focal/z,height/2-y*focal/z]);
    projected.push({depth,points,color:face.color});
  }
  projected.sort((a,b)=>b.depth-a.depth);
  for(const {points,color} of projected) {
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();
    ctx.strokeStyle=color;
    ctx.fillStyle=color;
    ctx.fill();
    ctx.stroke();
  }
}

let previous=performance.now();
let lastSave=Date.now();
function frame(time) {
  const dt=Math.min(.06,(time-previous)/1000);
  previous=time;
  const forward=Number(keys.has('KeyW'))-Number(keys.has('KeyS'));
  const strafe=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
  const speed=4*dt/Math.max(1,Math.hypot(forward,strafe));
  const x=player.x+(forward*Math.sin(player.yaw)+strafe*Math.cos(player.yaw))*speed;
  const z=player.z+(forward*Math.cos(player.yaw)-strafe*Math.sin(player.yaw))*speed;
  if(walkable(x,player.z)) player.x=x;
  if(walkable(player.x,z)) player.z=z;
  const now=Date.now();
  if(advance(state,now,start.hidden && now-state.savedAt<5000?player:null)) updateStatus();
  if(now-lastSave>=3000) {
    save();
    lastSave=now;
  }
  draw();
  requestAnimationFrame(frame);
}
window.addEventListener('pagehide',save);
updateStatus();
save();
requestAnimationFrame(frame);
