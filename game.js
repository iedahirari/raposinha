import {advance,distance,fresh,mapRadius,reward,seedSpots,trees,upgrade,walkable,wildlife} from './simulation.mjs';

const canvas=document.querySelector('canvas');
const ctx=canvas.getContext('2d',{alpha:false});
const start=document.querySelector('#start');
const notice=document.querySelector('#notice');
const journal=document.querySelector('#journal');
const needs=document.querySelector('#needs');
const action=document.querySelector('#action');
const returnNote=document.querySelector('#return');
const aim=document.querySelector('#aim');
const nearby=document.querySelector('#nearby');
const saveKey='raposa-de-pedra-v1';
let state=fresh(Date.now());
try {
  const saved=JSON.parse(localStorage.getItem(saveKey));
  if(saved && Number.isFinite(saved.savedAt) && Array.isArray(saved.buildings)) state=upgrade(saved);
} catch {}
let returning=false;
const visual={x:state.x,z:state.z,angle:state.angle};

let noticeTimer;
function announce(message) {
  clearTimeout(noticeTimer);
  notice.hidden=false;
  notice.textContent=message;
  if(!returning) noticeTimer=setTimeout(()=>{notice.hidden=true;},6000);
}

function catchUp() {
  const now=Date.now();
  if(returning || now-state.savedAt<15000) return;
  returning=true;
  start.disabled=true;
  keys.clear();
  announce('Descobrindo o que a raposinha fez enquanto você estava fora…');
  let worker;
  function finish(result) {
    worker?.terminate();
    state=result.state;
    Object.assign(visual,{x:state.x,z:state.z,angle:state.angle});
    returning=false;
    start.disabled=false;
    const {meals,naps,seeds}=result.summary;
    const highlight=state.events.find(event=>event.time>state.time-result.seconds && event.type==='semente')
      ?? state.events.find(event=>event.time>state.time-result.seconds);
    returnNote.textContent=`Enquanto você estava fora · Refeições: ${meals} · Cochilos: ${naps} · Sementes: ${seeds}`;
    announce(highlight?.message ?? 'Veja no diário o resumo da sua ausência.');
    updateStatus();
    save();
  }
  function fallback() {
    const summary={meals:0,naps:0,seeds:0};
    const seconds=advance(state,now,null,summary);
    finish({state,summary,seconds});
  }
  try {
    worker=new Worker(new URL('./return-worker.mjs',import.meta.url),{type:'module'});
    worker.onmessage=event=>finish(event.data);
    worker.onerror=fallback;
    worker.postMessage({state,now});
  } catch {
    fallback();
  }
}
const player={x:-3,z:-3.5,yaw:.61,pitch:-.2};
const keys=new Set();

function save() {
  try {
    localStorage.setItem(saveKey,JSON.stringify(state));
  } catch {
    announce('O navegador bloqueou o salvamento da clareira.');
  }
}

let journalSignature='';
function updateStatus() {
  action.textContent=state.action;
  needs.textContent=`Fome ${Math.round(state.hunger)}% · Energia ${Math.round(state.energy)}% · ${state.seeds} sementes · Afinidade ${state.affinity}%`;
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
  aim.hidden=!start.hidden;
  start.textContent='Voltar à clareira';
  keys.clear();
});
document.addEventListener('mousemove',event=>{
  if(!start.hidden || returning) return;
  player.yaw+=event.movementX*.0025;
  player.pitch=Math.max(-1.15,Math.min(1.15,player.pitch-event.movementY*.0025));
});
document.addEventListener('keyup',event=>keys.delete(event.code));
window.addEventListener('blur',()=>keys.clear());
document.addEventListener('keydown',event=>{
  if(!start.hidden || returning) return;
  keys.add(event.code);
  if(event.repeat) return;
  if(event.code==='Digit1'||event.code==='Digit2') {
    const x=Math.round(player.x+3*Math.sin(player.yaw));
    const z=Math.round(player.z+3*Math.cos(player.yaw));
    if(!walkable(x,z)||distance(state,{x,z})<1.2||[...wildlife,...state.buildings].some(s=>distance(s,{x,z})<2)) {
      announce('Escolha um espaço livre à sua frente.');
      return;
    }
    const den=event.code==='Digit1';
    state.buildings.push({x,z,type:den?'toca':'horta',name:den?'toca de madeira':'horta de frutas'});
    announce(den?'Toca instalada.':'Horta instalada.');
  } else if(event.code==='KeyE'||event.code==='KeyF') {
    if(distance(state,player)>2.8) {
      announce('Chegue mais perto da raposinha.');
      return;
    }
    if(event.code==='KeyE') {
      reward(state,false);
      announce('A raposinha comeu uma fruta.');
    } else {
      reward(state,true);
      announce('A raposinha deu um pulinho.');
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

const grass=['#60754b','#667b4d','#6b8050','#718452'];
const dirt=['#ac925e','#b39b68','#bb9e67'];
for(let x=-mapRadius;x<mapRadius;x++) for(let z=-mapRadius;z<mapRadius;z++) {
  const patch=Math.sin(x*.37+z*.31)+Math.cos(z*.62-x*.22);
  const variant=Math.min(3,Math.floor(patch+2));
  const centerX=x+.5,centerZ=z+.5;
  const approach=centerX<.35 && centerZ>-8 &&
    Math.abs(centerX-(centerZ*.72+Math.sin(centerZ*.38)))<.9;
  const denTrail=centerX>=0 && centerX<5.8 && Math.abs(centerZ+centerX*.78)<.85;
  const trail=approach||denTrail;
  const color=trail?dirt[Math.abs(x+z)%3]:grass[variant];
  terrain.push({color,layer:0,vertices:[[x,0,z],[x+1,0,z],[x+1,0,z+1],[x,0,z+1]]});
}
function shadow(list,x,z,radiusX,radiusZ) {
  const vertices=[];
  for(let i=0;i<8;i++) {
    const angle=i*Math.PI/4;
    vertices.push([x+Math.cos(angle)*radiusX,0,z+Math.sin(angle)*radiusZ]);
  }
  list.push({vertices,color:'rgba(37,47,34,.30)',layer:1});
}
const bark=['#73543f','#513e36','#654837','#8b6344','#a88157'];
const canopy=['#466549','#30483d','#365746','#597650','#77915d'];
function tree(x,z,scale) {
  shadow(terrain,x+.4,z+.3,1.25*scale,.78*scale);
  box(terrain,x,1.13*scale,z,.74*scale,2.26*scale,.74*scale,bark);
  box(terrain,x,2.50*scale,z,2.35*scale,1.28*scale,1.85*scale,canopy);
  box(terrain,x-.35*scale,3.19*scale,z+.08*scale,1.55*scale,.60*scale,1.48*scale,canopy);
  box(terrain,x+.63*scale,2.70*scale,z-.25*scale,1.43*scale,.77*scale,.96*scale,canopy);
}
trees.forEach(([x,z],i)=>tree(x,z,i===2?1.45:.85+(i%3)*.12));
for(const [x,z] of [[-14.7,-9],[-10,14.7],[14.7,-11],[14.7,11],[-14.7,8]]) tree(x,z,1.3);
const limestone=['#9caaa0','#667c78','#788986','#b4bdad','#c5cbb0'];
for(const [x,z,w,h] of [[9,-4,.83,.47],[9.45,-4.35,.64,.75],[8.6,-4.4,.50,.25]]) {
  box(terrain,x,h/2,z,w,h,w,limestone);
}

function structure(list,{x,z,type,name}) {
  shadow(list,x+.3,z+.15,1.1,.8);
  if(type==='toca') {
    const stone=name==='rocha abrigada';
    const walls=stone?['#737e7a','#9da9a1']:['#956044','#b47d55'];
    box(list,x-.7,.58,z,.36,1.16,1.42,walls);
    box(list,x+.7,.58,z,.36,1.16,1.42,walls);
    box(list,x,1.25,z,1.95,.36,1.8,stone?limestone:['#60483b','#594439','#75523e','#9e7550','#b78b56']);
    box(list,x,.045,z-.78,1.14,.09,.37,stone?limestone:bark);
    if(!stone) box(list,x,1.47,z,1.66,.14,1.67,canopy);
  } else {
    box(list,x,.10,z,1.7,.20,1.45,bark);
    box(list,x,.21,z,1.42,.035,1.22,['#684e35']);
    for(const edge of [-.68,.68]) box(list,x,.23,z+edge,1.72,.13,.10,bark);
    for(const offset of [-.5,0,.5]) {
      box(list,x+offset,.37,z,.42,.41,.74,['#426836','#608642']);
      box(list,x+offset,.59,z,.19,.19,.2,['#cf884f','#995f3d','#ac6e44','#e6b86d','#f4cf8a']);
    }
  }
}
wildlife.forEach(s=>structure(terrain,s));

const stone=['#74878a','#54666d','#617479','#90a4a2','#a7b6af'];
const copper=['#b8724d','#844b37','#a16143','#d38b5d','#e7ae78'];
const cream=['#c9c5aa','#a6a98f','#bbbda1','#e3dac0','#f0e3c5'];
const dark=['#273a39'];
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function fox(list) {
  const sleeping=state.action==='Dormindo';
  const greeting=state.action==='Cumprimentando você';
  const time=performance.now();
  const hop=!reducedMotion.matches && state.action==='Brincando'?Math.max(0,Math.sin(time/65))*.16:0;
  const sniff=state.action==='Farejando' ? .25 : 0;
  const headDown=sleeping ? .16 : sniff;
  const wag=greeting&&!reducedMotion.matches?Math.sin(time/73)*.45:0;
  const c=Math.cos(visual.angle),s=Math.sin(visual.angle);
  shadow(list,visual.x,visual.z,.53,.44);
  function part(x,y,z,w,h,d,color,turn=0) {
    box(list,visual.x+x*c+z*s,y+hop,visual.z-x*s+z*c,w,h,d,color,visual.angle+turn);
  }
  part(0,sleeping ? .25 : .44,0,.56,.39,.96,stone);
  part(0,.60-headDown,.44,.52,.43,.49,stone);
  part(0,.47-headDown,.74,.35,.19,.47,cream);
  part(0,.49-headDown,.99,.15,.12,.09,dark);
  for(const x of [-.19,.19]) {
    const earTurn=(x<0?-1:1)*(greeting ? .36 : .11);
    part(x,.89-headDown,.45,.16,sleeping ? .18 : .31,.16,copper,earTurn);
    part(x,.93-headDown,.54,.083,sleeping ? .075 : .17,.036,cream,earTurn);
    part(Math.sign(x)*.252,.65-headDown,.60,.026,sleeping ? .022 : .081,.10,dark);
    for(const z of [-.29,.26]) part(x,sleeping ? .07 : .15,z,.15,sleeping ? .13 : .29,.19,stone);
  }
  if(sleeping) {
    part(.32,.16,-.28,.22,.20,.65,copper,-.55);
    part(.32,.19,.04,.21,.18,.25,cream,.2);
  } else {
    part(-wag*.25,.43,-.65,.25,.26,.56,stone,wag);
    part(-wag*.47,.41,-.92,.20,.21,.36,copper,wag);
    part(-wag*.62,.40,-1.10,.17,.17,.17,cream,wag);
  }
}

function draw() {
  const width=canvas.clientWidth,height=canvas.clientHeight;
  const scale=Math.min(devicePixelRatio||1,1.5);
  const pixelsWide=Math.round(width*scale),pixelsHigh=Math.round(height*scale);
  if(canvas.width!==pixelsWide||canvas.height!==pixelsHigh) {
    canvas.width=pixelsWide;
    canvas.height=pixelsHigh;
  }
  ctx.setTransform(scale,0,0,scale,0,0);
  const sky=ctx.createLinearGradient(0,0,0,height);
  sky.addColorStop(0,'#789fa6');
  sky.addColorStop(.7,'#c4d1bd');
  sky.addColorStop(1,'#f4d6a0');
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,width,height);
  const scene=[...terrain];
  state.buildings.forEach(s=>structure(scene,s));
  seedSpots.forEach(([x,z],index)=>{
    if(state.seedReady[index]<=state.time)
      box(scene,x,.09,z,.16,.18,.16,['#98663b','#d19955','#d8ae68']);
  });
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
    if(points.every(p=>p[0]<-1)||points.every(p=>p[0]>width+1)||
      points.every(p=>p[1]<-1)||points.every(p=>p[1]>height+1)) continue;
    projected.push({depth,points,color:face.color,layer:face.layer??2});
  }
  projected.sort((a,b)=>a.layer-b.layer||b.depth-a.depth);
  for(const {points,color,depth,layer} of projected) {
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();
    ctx.strokeStyle=color;
    ctx.fillStyle=color;
    ctx.fill();
    if(layer!==1) ctx.stroke();
    const mist=layer===1?0:Math.min(.58,Math.max(0,(depth-8)*.034));
    if(mist) {
      ctx.globalAlpha=mist;
      ctx.fillStyle='#a8c2be';
      ctx.fill();
      ctx.globalAlpha=1;
    }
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
  if(walkable(x,player.z,[...wildlife,...state.buildings])) player.x=x;
  if(walkable(player.x,z,[...wildlife,...state.buildings])) player.z=z;
  const now=Date.now();
  if(!document.hidden) catchUp();
  if(!returning && !document.hidden && advance(state,now,start.hidden?player:null)) updateStatus();
  const blend=1-Math.exp(-dt*9);
  visual.x+=(state.x-visual.x)*blend;
  visual.z+=(state.z-visual.z)*blend;
  const turn=state.angle-visual.angle;
  visual.angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*blend;
  if(!returning && !document.hidden && now-lastSave>=3000) {
    save();
    lastSave=now;
  }
  nearby.hidden=!start.hidden || returning || distance(state,player)>2.8;
  draw();
  requestAnimationFrame(frame);
}
function saveBeforeLeaving() {
  if(!returning) save();
}
window.addEventListener('pagehide',saveBeforeLeaving);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) {
    keys.clear();
    saveBeforeLeaving();
  } else catchUp();
});
updateStatus();
catchUp();
if(!returning) save();
requestAnimationFrame(frame);
