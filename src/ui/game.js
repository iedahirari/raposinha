import {mammals} from '../sim/mammals.mjs';
import {faunaPose} from '../sim/fauna.mjs';
import {mammalParts} from './mammal-models.mjs?v=olhos-e-localizacao-1';
import {wildFruitColors} from '../sim/wild-fruit.mjs';
import {foodSearchHunger,sleepEnergy,urgentFatigue,urgentHunger} from '../sim/fox-needs.mjs';
import {foxHome} from '../sim/cabin-life.mjs';
import {cloudConfigured,openCloud} from '../cloud/cloud.mjs?v=arquivo-1';
import {validateVoice} from '../../supabase/functions/fox-voice/voice.mjs?v=voz-1';
import {researchAtComputer} from '../../supabase/functions/advance-fox/research.mjs?v=duvidas-novas-1';
import {applyCareAction,canPlaceBuilding,replayCareActions} from './care-progress.mjs?v=novos-bichos-1';
import {makeClearingUI,projectPoint} from './clearing-ui.mjs';
import {makeConversationPanel} from './conversations.mjs?v=arvores-e-redes-1';
import {fetchSuzanoWeather,suzanoLight,suzanoTime} from '../sim/suzano.mjs?v=reflexao-1';
import {loadWorldRenderer} from './fox-renderer.mjs?v=olhos-e-localizacao-1';
import {hasPond,pond} from '../sim/navigation.mjs?v=clareira-2';
import {groupActivities,lastComputerUse,makeNotebook} from './notebook.mjs?v=novos-bichos-1';
import {advance,distance,fresh,mapRadius,seedSpots,trees,upgrade,worldBuildings} from '../sim/simulation.mjs?v=novos-bichos-1';

const canvas=document.querySelector('canvas');
const ctx=canvas.getContext('2d',{alpha:false});
let drawWorldModel;
loadWorldRenderer().then(draw=>{drawWorldModel=draw;}).catch(()=>{});
const notice=document.querySelector('#notice');
const satiety=document.querySelector('#satiety');
const satietyStatus=document.querySelector('#satiety-status');
const energy=document.querySelector('#energy');
const energyStatus=document.querySelector('#energy-status');
const action=document.querySelector('#action');
const computerStatus=document.querySelector('#computer-status');
const buildButtons=[...document.querySelectorAll('[data-build]')];
const feed=document.querySelector('#feed');
const play=document.querySelector('#play');
const cameraButton=document.querySelector('#camera-mode');
const keyboardHelp=document.querySelector('#keyboard-help');
const saveKey='raposa-de-pedra-v1';
let state=fresh(Date.now()),localSave=null;
try {
  const original=localStorage.getItem(saveKey);
  const saved=JSON.parse(original);
  if(saved&&Number.isFinite(saved.savedAt)&&Array.isArray(saved.buildings)) {
    state=upgrade(saved);
    localSave=original;
  }
} catch {}
let cloud,revision=null,owner=false,busy=false,publishing=false,savePending=false,lastVoiceEvent=null,asking=false;
const pendingCareActions=[];
let careSession,careSequence=0;
let publishProgress;
const ui=makeClearingUI(enterClearing);
const canCare=()=>ui.entered&&owner&&revision!==null&&!busy;
let returning=false,savedAbsences=[];
const visual={x:state.x,z:state.z,angle:state.angle};
const notebook=makeNotebook(()=>state,()=>returning,()=>{keys.clear();ui.completeTip('notebook');},
  ()=>revision===null?null:owner?'owner':'visitor',()=>savedAbsences);
const refreshConversations=makeConversationPanel(document.querySelector('#forest-chat'),
  text=>cloud.speak(text),before=>cloud.olderConversations(before));

let noticeTimer;
function announce(message) {
  clearTimeout(noticeTimer);
  notice.hidden=false;
  notice.textContent=message;
  if(!returning) noticeTimer=setTimeout(()=>{notice.hidden=true;},6000);
}

function catchUp() {
  const now=Date.now();
  if(!canCare() || returning || publishing || now-state.savedAt<15000) return;
  returning=true;
  keys.clear();
  notebook.refresh();
  announce('Descobrindo o que a raposinha fez enquanto você estava fora…');
  let worker;
  function finish(result) {
    worker?.terminate();
    state=result.state;
    Object.assign(visual,{x:state.x,z:state.z,angle:state.angle});
    returning=false;

    const entries=result.summary.entries??[];
    state.absences=[{...result.summary,entries,seconds:result.seconds,at:now},...(state.absences??[])].slice(0,5);
    const highlight=entries.find(event=>['semente','lugar','encontro'].includes(event.type))??entries[0];
    announce(highlight?.message ?? 'Veja no caderninho o resumo da sua ausência.');
    updateStatus();
    save();
  }
  function fallback() {
    const summary={meals:0,naps:0,seeds:0,entries:[],learned:[]};
    const seconds=advance(state,now,null,summary);
    finish({state,summary,seconds});
  }
  try {
    worker=new Worker(new URL('../workers/return-worker.mjs?v=novos-bichos-1',import.meta.url),{type:'module'});
    worker.onmessage=event=>finish(event.data);
    worker.onerror=fallback;
    worker.postMessage({state,now});
  } catch {
    fallback();
  }
}
const camera={x:state.x,z:state.z,zoom:1,mode:'third'};
const yaw=.61;
const sy=Math.sin(yaw),cy=Math.cos(yaw);
const views={
  third:{pitch:-.29,back:5.7,height:2.15},
  overhead:{pitch:-.68,back:0,height:0}
};
const keys=new Set();
const directions={
  KeyW:[0,1],ArrowUp:[0,1],KeyS:[0,-1],ArrowDown:[0,-1],
  KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]
};
let buildType=null;

function viewScale() {
  return Math.min(canvas.clientWidth/15,canvas.clientHeight/12)*camera.zoom;
}

function cameraView() {
  const perspective=camera.mode==='third';
  const {pitch,back,height}=views[camera.mode];
  return {
    x:camera.x-(perspective?sy*back:0),
    z:camera.z-(perspective?cy*back:0),
    y:height,
    sp:Math.sin(pitch),cp:Math.cos(pitch),
    focal:perspective?Math.min(canvas.clientHeight*.90,canvas.clientWidth*1.1)*camera.zoom:viewScale(),
    perspective
  };
}

// Ponto do toque/clique em coordenadas do canvas, desfazendo o giro de 90° do celular em pé.
function canvasPoint(event) {
  if(document.documentElement.hasAttribute('data-rotated'))
    return {x:event.clientY,y:canvas.clientHeight-event.clientX};
  const bounds=canvas.getBoundingClientRect();
  return {x:event.clientX-bounds.left,y:event.clientY-bounds.top};
}

function groundAt(event) {
  const {x,y}=canvasPoint(event);
  const view=cameraView();
  const horizontal=(x-canvas.clientWidth/2)/view.focal;
  const vertical=(canvas.clientHeight/2-y)/view.focal;
  const {cp,sp}=view;
  if(view.perspective) {
    const downward=sp+vertical*cp;
    if(downward>=-.001) return null;
    const depth=-view.y/downward,forward=depth*(cp-vertical*sp);
    return {x:view.x+horizontal*depth*cy+forward*sy,z:view.z-horizontal*depth*sy+forward*cy};
  }
  const forward=-vertical/sp;
  return {x:view.x+horizontal*cy+forward*sy,z:view.z-horizontal*sy+forward*cy};
}

function toggleCamera() {
  camera.mode=camera.mode==='third'?'overhead':'third';
  camera.zoom=1;
  cameraButton.setAttribute('aria-pressed',String(camera.mode==='overhead'));
  cameraButton.textContent=camera.mode==='third'?'Vista de cima':'Vista baixa';
  announce(camera.mode==='overhead'?'Vista de cima.':'Vista baixa da clareira.');
}
cameraButton.onclick=toggleCamera;
const foxButton=document.querySelector('#fox-menu');
const foxPanel=document.querySelector('#fox-panel');
const activities=document.querySelector('#fox-activities');
let activitySignature='';
function showFoxMenu(open) {
  foxPanel.hidden=!open;
  foxButton.setAttribute('aria-expanded',String(open));
}
foxButton.onclick=()=>showFoxMenu(foxPanel.hidden);
function focusPlace(place,zoom=camera.zoom) {
  camera.x=place.x;
  camera.z=place.z;
  camera.zoom=zoom;
  showFoxMenu(false);
  foxButton.focus({preventScroll:true});
}
document.querySelector('#focus-fox').onclick=()=>focusPlace(state);
document.querySelector('#focus-computer').onclick=()=>focusPlace(foxHome);
document.querySelector('#focus-stone-den').onclick=()=>{
  const den=worldBuildings(state).find(place=>place.stone);
  if(den) focusPlace(den);
};
let nextBirdShelter=0;
document.querySelector('#focus-birds').onclick=()=>{
  const shelters=worldBuildings(state).filter(place=>place.type==='birdhouse');
  const shelter=shelters[nextBirdShelter++%shelters.length];
  focusPlace(shelter);
  announce(shelter.name);
};
const findAnimals=document.querySelector('#find-animals');
const animalHours={mouse:'ao entardecer',squirrel:'durante o dia',opossum:'ao escurecer'};
const animalButtons=[...findAnimals.querySelectorAll('[data-locate-animal]')].map(button=>({
  button,kind:button.dataset.locateAnimal,status:document.getElementById(button.getAttribute('aria-describedby'))
}));
let visibleFauna;
function showAnimalLocations(animals,time) {
  visibleFauna={animals,time};
  if(foxPanel.hidden||!findAnimals.open) return;
  for(const {kind,status} of animalButtons) {
    const animal=animals.find(item=>item.kind===kind);
    const label=animal&&!animalIsResting(animal)?'Em atividade':`Recolhido · costuma sair ${animalHours[kind]}`;
    if(status.textContent!==label) status.textContent=label;
  }
}
function animalIsResting(animal) {
  const phase=state.perception?.phase??suzanoLight(Date.now()).phase;
  return animal.resting??!mammals[animal.kind].phases.includes(phase);
}
for(const {button,kind} of animalButtons) {
  button.onclick=()=>{
    const fauna=visibleFauna??{animals:state.animals,time:state.time};
    const animal=fauna.animals.find(item=>item.kind===kind);
    const active=animal&&!animalIsResting(animal);
    const place=active?faunaPose(animal,fauna.time):mammals[kind].sites[0];
    focusPlace(place,active?1.75:1.25);
    announce(active?`Área onde está ${button.textContent}.`:
      `${button.textContent} está recolhido e costuma sair ${animalHours[kind]}.`);
  };
}

const filters=[...document.querySelectorAll('[data-filter]')];
for(const button of filters) button.onclick=()=>{
  for(const filter of filters) {
    const selected=filter===button;
    filter.setAttribute('aria-pressed',String(selected));
    document.getElementById(filter.dataset.filter).hidden=!selected;
  }
};

function save() {
  if(canCare()&&publishProgress) void publishProgress();
}

// Quando a raposinha chega ao computador, o navegador da dona busca o artigo na hora,
// sem esperar o próximo ciclo do servidor (que continua cuidando disso com o jogo fechado).
// O navegador não pode trocar o User-Agent, então a consulta vai só com o sinal de tempo limite.
let researching=false;
const browserFetch=(url,{signal,redirect}={})=>fetch(url,{signal,redirect});
function researchNow() {
  const pending=state.research?.pending;
  if(researching||!canCare()||returning||!pending?.atComputer||Date.now()<(pending.retryAt??0)) return;
  researching=true;
  const snapshot=state;
  researchAtComputer(snapshot,Date.now(),browserFetch).then(done=>{
    if(!done||state!==snapshot) return;
    const finding=snapshot.research.findings[0];
    announce(`A raposinha terminou a pesquisa: ${finding.question}`);
    updateStatus();
    notebook.refresh();
    save();
  }).catch(()=>{}).finally(()=>{researching=false;});
}

function queueCareAction(details) {
  careSession??=crypto.randomUUID();
  const action={...details,session:careSession,sequence:++careSequence,at:state.savedAt};
  if(!applyCareAction(state,action)) return false;
  pendingCareActions.push(action);
  return true;
}

function updateNeed(meter,status,value,active,copy,unit,urgentAt,lowAt) {
  const severity=value<=urgentAt?'urgent':value<=lowAt?'low':'good';
  meter.low=urgentAt;
  meter.high=lowAt;
  const description=active||copy[severity];
  meter.value=value;
  meter.parentElement.dataset.severity=severity;
  const label=`${description} · ${Math.round(value)}% ${unit}`.trim();
  status.textContent=label;
  meter.setAttribute('aria-valuetext',label);
}

const foodCopy={good:'Saciada',low:'Com fome',urgent:'Muita fome'};
const energyCopy={good:'Descansada',low:'Cansada',urgent:'Exausta'};
function updateStatus() {
  ui.role(owner,revision!==null,busy||returning);
  action.textContent=state.action??'Explorando a clareira';
  computerStatus.textContent=lastComputerUse(state.research);
  const foodAction=['Comendo','Procurando frutas','Correndo para buscar frutas'].includes(state.action)?state.action:null;
  const restAction=['Dormindo','Procurando abrigo','Descansando'].includes(state.action)?state.action:null;
  updateNeed(satiety,satietyStatus,100-state.hunger,foodAction,foodCopy,'de saciedade',100-urgentHunger,100-foodSearchHunger);
  updateNeed(energy,energyStatus,state.energy,restAction,energyCopy,'',urgentFatigue,sleepEnergy(state.perception?.phase));
  document.querySelector('#profile-affinity').textContent=`${Math.round(state.affinity)}%`;
  document.querySelector('#profile-seeds').textContent=state.seeds;
  document.querySelector('#profile-places').textContent=Object.values(state.memory).filter(place=>place.uses>0).length;
  const recent=groupActivities(state.journal).slice(0,5);
  const signature=JSON.stringify(recent);
  if(signature!==activitySignature) {
    activitySignature=signature;
    activities.replaceChildren(...recent.map(message=>{
      const row=document.createElement('li');
      row.textContent=message;
      return row;
    }));
  }
  listen();
  notebook.refresh();
  refreshConversations(state,owner);
}

// The fox voices a thought only on new weather or meeting events, and only for its owner.
async function listen(){
  const e=state.events?.[0];
  if(!e||e===lastVoiceEvent||!['clima','encontro'].includes(e.type)||!cloud||!owner||asking) return;
  lastVoiceEvent=e; asking=true;
  const memories=state.events.slice(0,12).map(m=>({id:`${m.type}@${m.time}`,text:m.message}));
  const perception=`${e.message} Agora estou: ${state.action}.`;
  try{
    const voice=validateVoice(await cloud.ask({event:e.type,perception,memories}),memories);
    if(voice) state.thoughts=[{time:e.time,message:voice.texto,reason:'voz'},...(state.thoughts??[])].slice(0,10);
  }catch{}finally{asking=false;}
}

const buildMenu=document.querySelector('#build-menu');
const buildOptions=document.querySelector('#build-options');
const foxCard=document.querySelector('#fox-card');
const buildPreview=document.querySelector('#build-preview');
let foxTarget,buildPointer,suppressClick=0;
function showBuildMenu(open) {
  buildOptions.hidden=!open;
  buildMenu.setAttribute('aria-expanded',String(open));
}
buildMenu.onclick=()=>{foxCard.hidden=true;showBuildMenu(buildOptions.hidden);};
document.querySelector('#close-fox-card').onclick=()=>{foxCard.hidden=true;};
for(const button of foxCard.querySelectorAll('[data-fox-care]')) {
  button.onclick=()=>{care(button.dataset.foxCare==='play');foxCard.hidden=true;};
}
document.querySelector('#call-fox').onclick=()=>{
  if(!canCare()||returning) return;
  const point={x:camera.x,z:camera.z};
  if(distance(state,point)>6) {announce('Chegue mais perto para chamar a raposinha.');return;}
  queueCareAction({call:point});
  announce(state.activity?.kind==='greeting'?'A raposinha respondeu com um gesto.':
    state.callTarget?'A raposinha ouviu o chamado.':'A raposinha está ocupada agora.');
  updateStatus();
  save();
};

function selectBuild(type) {
  if(type==='horta'&&buildType!==type&&state.seeds<1) {
    announce('Você precisa de 1 semente para fazer uma horta.');
    return;
  }
  buildType=buildType===type?null:type;
  canvas.classList.toggle('placing',Boolean(buildType));
  for(const button of buildButtons) button.setAttribute('aria-pressed',String(button.dataset.build===buildType));
  if(buildType) announce('Escolha um lugar no chão para colocar '+(buildType==='toca'?'a toca.':'a horta.'));
  else buildPointer=null;
}

function care(playing) {
  if(!canCare()||returning) return;
  if(state.action==='Dormindo') {
    announce('A raposinha está dormindo.');return;
  }
  if(playing&&(state.energy<=25||state.hunger>=80)) {
    announce('A raposinha precisa descansar ou comer antes de brincar.');return;
  }
  if(!playing&&state.hunger<=8) {announce('A raposinha está saciada.');return;}
  queueCareAction({playing});
  ui.completeTip('care');
  announce(playing?'A raposinha deu um pulinho.':'A raposinha comeu uma fruta.');
  updateStatus();
  save();
}

feed.onclick=()=>care(false);
play.onclick=()=>care(true);
for(const button of buildButtons) button.onclick=()=>{if(canCare()&&!returning) selectBuild(button.dataset.build);};
canvas.addEventListener('click',event=>{
  if(!ui.entered||returning||performance.now()<suppressClick) return;
  const screen=canvasPoint(event);
  if(canCare()&&!buildType&&foxTarget&&Math.hypot(screen.x-foxTarget.x,screen.y-foxTarget.y)<=foxTarget.radius) {
    foxCard.hidden=!foxCard.hidden;
    showBuildMenu(false);
    return;
  }
  foxCard.hidden=true;
  const point=groundAt(event);
  if(!point) return;
  if(canCare()&&buildType) {
    const x=Math.round(point.x),z=Math.round(point.z);
    const spot={x,z};
    if(!canPlaceBuilding(state,spot)) {
      announce('Escolha um espaço livre na clareira.');
      return;
    }
    const den=buildType==='toca';
    if(!queueCareAction({building:{x,z,type:buildType,name:den?'toca de madeira':'horta de frutas'}})) {
      announce('Você precisa de 1 semente para fazer uma horta.');
      return;
    }
    showBuildMenu(false);
    updateStatus();
    selectBuild(buildType);
    announce(den?'Toca instalada.':'Horta instalada.');
    save();
    return;
  }
  if(Math.abs(point.x)>=mapRadius||Math.abs(point.z)>=mapRadius) return;
  ui.completeTip('camera');
  camera.x=point.x;
  camera.z=point.z;
});

const zoomBy=factor=>{camera.zoom=Math.max(.72,Math.min(1.8,camera.zoom*factor));};
canvas.addEventListener('wheel',event=>{
  if(!ui.entered||event.ctrlKey||event.metaKey) return;
  ui.completeTip('zoom');
  event.preventDefault();
  zoomBy(Math.exp(-event.deltaY*.0015));
},{passive:false});

// Pinça com dois dedos ajusta o zoom (a distância entre os dedos não muda com o giro da tela).
const touches=new Map();
let pinch=0,dragStart;
const spread=()=>{const [a,b]=[...touches.values()];return Math.hypot(a.x-b.x,a.y-b.y);};
canvas.addEventListener('pointerdown',event=>{
  if(!ui.entered||event.pointerType!=='touch') return;
  canvas.setPointerCapture(event.pointerId);
  if(!touches.size) dragStart=canvasPoint(event);
  if(buildType) buildPointer=event;
  touches.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(touches.size===2) pinch=spread();
});
canvas.addEventListener('pointermove',event=>{
  if(buildType) buildPointer=event;
  if(!touches.has(event.pointerId)) return;
  touches.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(touches.size===2&&pinch) {
    const now=spread();
    if(now>0) zoomBy(now/pinch);
    pinch=now;
    dragStart=null;
    suppressClick=performance.now()+350;
    ui.completeTip('zoom');
  } else if(dragStart&&touches.size===1&&!buildType) {
    const point=canvasPoint(event);
    const dx=point.x-dragStart.x,dy=point.y-dragStart.y;
    if(Math.hypot(dx,dy)<8) return;
    const scale=4/cameraView().focal;
    camera.x=Math.max(-mapRadius,Math.min(mapRadius,camera.x+(-dx*cy+dy*sy)*scale));
    camera.z=Math.max(-mapRadius,Math.min(mapRadius,camera.z+(dx*sy+dy*cy)*scale));
    dragStart=point;
    suppressClick=performance.now()+350;
    ui.completeTip('camera');
  }
});
for(const type of ['pointerup','pointercancel','pointerleave']) canvas.addEventListener(type,event=>{
  if(touches.delete(event.pointerId)&&(!dragStart||performance.now()<suppressClick)) suppressClick=performance.now()+350;
  if(touches.size<2) pinch=0;
  if(event.type==='pointerleave') buildPointer=null;
});

// No celular, o primeiro toque pede tela cheia e trava em paisagem onde o navegador deixa (Android).
// No iPhone, que não permite travar, o giro feito pelo CSS continua valendo.
const coarse=matchMedia('(pointer: coarse)');
function enterClearing(){
  if(!coarse.matches||!document.documentElement.hasAttribute('data-rotated')) return;
  if(!document.fullscreenEnabled||document.fullscreenElement||!screen.orientation?.lock) return;
  document.documentElement.requestFullscreen({navigationUI:'hide'})
    .then(()=>screen.orientation.lock('landscape'))
    .catch(()=>{});
}
document.addEventListener('keyup',event=>keys.delete(event.code));
window.addEventListener('blur',()=>keys.clear());
document.addEventListener('keydown',event=>{
  if(!ui.entered || notebook.isOpen() || event.target.closest?.('input, textarea, select') || returning || event.altKey || event.ctrlKey || event.metaKey) return;
  if(directions[event.code]) {
    event.preventDefault();
    keys.add(event.code);
    ui.completeTip('camera');
  }
  if(event.repeat) return;
  if(event.code==='KeyC') toggleCamera();
  if(canCare()&&event.code==='Digit1') selectBuild('toca');
  if(canCare()&&event.code==='Digit2') selectBuild('horta');
  if(event.code==='KeyE') care(false);
  if(event.code==='KeyF') care(true);
  if(event.code==='Escape') {
    if(keyboardHelp.open) {
      keyboardHelp.open=false;
      keyboardHelp.querySelector('summary').focus();
    } else if(buildType) selectBuild(buildType);
    else if(!buildOptions.hidden) showBuildMenu(false);
    else if(!foxCard.hidden) foxCard.hidden=true;
    else if(!foxPanel.hidden) foxButton.click();
  }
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

const roundProfile=[[-1,0],[-.72,.69],[-.1,1],[.55,.82],[.88,.45],[1,0]];
const rockProfile=[[-1,0],[-.87,.72],[-.27,1],[.58,.83],[.92,.46],[1,0]];
const pineProfile=[[-1,0],[-.74,1],[-.42,.84],[1,0]];
const woodProfile=[[-1,1],[.1,.75],[1,.48],[1,0]];
const rings=new Map();

function form(list,x,y,z,w,h,d,colors,angle=0,profile=roundProfile,sides=9,lean=0) {
  if(!rings.has(sides)) rings.set(sides,Array.from({length:sides},(_,i)=>{
    const t=i*2*Math.PI/sides;
    return [Math.cos(t),Math.sin(t)];
  }));
  const c=Math.cos(angle),s=Math.sin(angle);
  const vertices=profile.map(([height,radius])=>rings.get(sides).map(([a,b])=>{
    const dx=a*w*.5*radius+height*lean,dz=b*d*.5*radius;
    return [x+dx*c+dz*s,y+height*h*.5,z-dx*s+dz*c];
  }));
  for(let row=1;row<vertices.length;row++) {
    for(let i=0;i<sides;i++) {
      const next=(i+1)%sides,lower=vertices[row-1],upper=vertices[row];
      const shape=[lower[i],upper[i],upper[next],lower[next]];
      if(profile[row-1][1]===0) shape.pop();
      if(profile[row][1]===0) shape.splice(2,1);
      const [a,b,c]=shape;
      const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
      const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
      const normal=[nx,ny,nz];
      const light=(-nx*.52+ny*.77-nz*.37)/(Math.hypot(...normal)||1);
      const shade=Math.min(colors.length-1,Math.max(0,Math.floor((light*.5+.5)*colors.length)));
      list.push({vertices:shape,color:colors[shade],normal});
    }
  }
}

const grass=['#759256','#7c9b5a','#82a15e','#89a664'];
for(let x=-mapRadius;x<mapRadius;x++) for(let z=-mapRadius;z<mapRadius;z++) {
  const patch=Math.sin(x*.37+z*.31)+Math.cos(z*.62-x*.22);
  const color=grass[Math.min(3,Math.floor(patch+2))];
  terrain.push({color,layer:0,vertices:[[x,0,z],[x+1,0,z],[x+1,0,z+1],[x,0,z+1]]});
}
const path=[[-6.2,-8],[-5.3,-6.5],[-4,-4.8],[-2.6,-3.4],[-1.6,-1.7],[-.4,-.8],[1,-1],[2.3,-1.8],[3.5,-2.7],[5,-4]];
const edges=path.map(([x,z],i)=>{
  const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
  const dx=b[0]-a[0],dz=b[1]-a[1],width=(.83+.14*Math.sin(i*1.7))/Math.hypot(dx,dz);
  return [[x-dz*width,.002,z+dx*width],[x+dz*width,.002,z-dx*width]];
});
for(let i=1;i<edges.length;i++) {
  terrain.push({color:i%3===0?'#baa183':'#c2a889',layer:.5,
    vertices:[edges[i-1][0],edges[i-1][1],edges[i][1],edges[i][0]]});
}

function shadow(list,x,z,radiusX,radiusZ) {
  const vertices=[];
  for(let i=0;i<8;i++) {
    const angle=i*Math.PI/4;
    vertices.push([x+Math.cos(angle)*radiusX,0,z+Math.sin(angle)*radiusZ]);
  }
  list.push({vertices,color:'rgba(37,47,34,.30)',layer:1});
}
const bark=['#473c32','#685440','#876c4f','#a58a64'];
const canopy=['#284d3f','#3b6950','#568159','#79a568','#a2b97a'];
const limestone=['#4e5553','#686e66','#858879','#a3a58e','#c0baa0'];
const moss=['#466746','#648751','#87a960','#a4be76'];
function rock(list,x,z,w,h,d,angle) {
  form(list,x,h*.47,z,w,h,d,limestone,angle,rockProfile,6,.08);
  form(list,x,h*.83,z,w*.74,h*.32,d*.81,moss,angle,rockProfile,6,.05);
}
function tree(x,z,scale,angle) {
  shadow(terrain,x+.4,z+.3,1.25*scale,.78*scale);
  form(terrain,x,1.48*scale,z,.63*scale,2.96*scale,.63*scale,bark,angle,woodProfile,6,.08);
  for(let i=0;i<3;i++) {
    const width=(2.55-i*.65)*scale;
    form(terrain,x+.12*i, (2.26+i*.65)*scale,z-.13*i,width,
      (1.48-i*.07)*scale,width*.84,canopy,angle+i*.31,pineProfile,6,.11);
  }
}
trees.forEach(([x,z],i)=>tree(x,z,i===2?1.48:.88+(i%3)*.16,i*.51));
for(const [x,z] of [[-14.7,-9],[-10,14.7],[14.7,-11],[14.7,11],[-14.7,8],[4,14.8]]) tree(x,z,1.35,x*.42);
for(const [x,z,w,h,d] of [[9,-4,1.6,1.1,1.25],[9.65,-4.35,.96,.7,.81],[8.34,-4.4,.76,.49,.72],
  [-4.95,-6.3,.63,.34,.48],[2.5,-.82,.45,.28,.49],[-2.1,-.28,.57,.38,.5],[7.3,-6.7,1.21,.86,.99],
  [-7.5,-3.4,1.6,1.27,1.24],[-8.2,-3.7,1.1,.78,1.08],
  [6,15.4,4.8,3.5,2.8],[8.8,15.5,4.3,4.5,3],[11.6,15.5,3.7,2.8,3],[14.3,15.6,4.5,4.4,3]]) rock(terrain,x,z,w,h,d,x*.8);
for(const [x,z] of [[-3.85,-3.2],[-2.15,-3.8],[-1.83,-.36],[1.45,-.23],[2.05,-1.08],
  [3.1,-3.14],[4.1,-2.03],[-5,-2.3],[-5.8,2.8],[6.8,4.4],[8.2,-4.5]]) {
  for(let i=0;i<5;i++) {
    const angle=i*2.4+x;
    const dx=Math.cos(angle)*.22,dz=Math.sin(angle)*.22;
    terrain.push({color:moss[i%3+1],vertices:[[x+dx-.06,.01,z+dz],[x+dx+.06,.01,z+dz],
      [x+dx*2.15,.22+(i%3)*.08,z+dz*2.15]]});
  }
}

const pondRim=Array.from({length:22},(_,i)=>{
  const angle=i*Math.PI*2/22;
  return [Math.cos(angle),Math.sin(angle),1+Math.sin(i*2.3)*.07];
});
const pondOutline=(size,y)=>pondRim.map(([x,z,r])=>[
  pond.x+x*pond.rx*r*size,y,pond.z+z*pond.rz*r*size
]);
const shoreFaces=[
  {layer:.53,color:'#988762',vertices:pondOutline(1.24,.004)},
  {layer:.55,color:'#5eaaa7',vertices:pondOutline(1.035,.008)},
  {layer:.56,color:'#478e97',vertices:pondOutline(.79,.012)}
];
for(let i=0;i<13;i++) {
  const t=i*2.399, x=pond.x+Math.cos(t)*pond.rx*1.18,z=pond.z+Math.sin(t)*pond.rz*1.18;
  if(i%3===0) rock(shoreFaces,x,z,.47+.05*i,.33,.42,t);
  else for(let blade=0;blade<4;blade++) {
    const offset=blade*.072-.10;
    shoreFaces.push({color:moss[1+(blade%3)],vertices:[
      [x+offset,.015,z],[x+offset+.058,.015,z],[x+offset*1.8,.35+(blade%2)*.14,z+.16]
    ]});
  }
}
const bloom=['#ab7967','#ce9880','#e8bd93','#f2d39d'];
for(const [x,z] of [[-3.7,-2.4],[-2.7,-2.5],[-4.2,1.8],[-4.5,2.3],[1.6,-2.1],[2.5,-2.7],[4.4,-3.3]]) {
  form(terrain,x,.15,z,.075,.29,.08,moss,0,woodProfile,5);
  form(terrain,x,.29,z,.26,.15,.24,bloom,x,roundProfile,6);
}
function drawPond(scene) {
  const phase=performance.now()/880;
  for(let i=0;i<9;i++) {
    const x=pond.x+Math.sin(i*4)*1.38,z=pond.z+Math.cos(i*3)*.97;
    const length=.25+.17*Math.sin(i+phase);
    scene.push({layer:.57,color:'rgba(214,246,231,.46)',vertices:[
      [x-length,.018,z],[x,.018,z-.03],[x+length,.018,z],[x,.018,z+.026]
    ]});
  }
}

function structure(list,{x,z,type,stone,wildFruit},hasFruit=true) {
  shadow(list,x+.3,z+.15,1.1,.8);
  if(wildFruit) {
    const color='#'+wildFruitColors[wildFruit].toString(16).padStart(6,'0');
    for(const [dx,y,dz,radius] of [[-.47,.37,-.08,.42],[.04,.58,-.02,.50],[.49,.37,.02,.41],[.09,.37,.34,.37]]) {
      form(list,x+dx,y,z+dz,radius*2,radius*1.6,radius*2,canopy,dx,roundProfile,7);
      if(hasFruit) {
        for(const [bx,by,bz] of [[-.15,.11,.35],[.14,.19,.32],[.06,.34,-.18],[-.12,.12,-.34]])
          form(list,x+dx+bx*radius/.45,y+by*radius/.45,z+dz+bz*radius/.45,.15,.15,.15,[color],0,roundProfile,5);
      }
    }
  } else if(stone) {
    box(list,x,.5,z-.68,1.2,1,.38,limestone);
    for(const side of [-1,1]) rock(list,x+side*.79,z,.62,1.18,1.65,side*.13);
    form(list,x,1.17,z,2.34,.79,1.88,limestone,0,rockProfile,8);
    form(list,x-.12,1.52,z,.98,.31,1.04,moss,.16,rockProfile,7);
  } else if(type==='toca') {
    const walls=['#956044','#b47d55'];
    box(list,x-.7,.58,z,.36,1.16,1.42,walls);
    box(list,x+.7,.58,z,.36,1.16,1.42,walls);
    box(list,x,1.25,z,1.95,.36,1.8,['#60483b','#594439','#75523e','#9e7550','#b78b56']);
    box(list,x,.045,z-.78,1.14,.09,.37,bark);
    box(list,x,1.47,z,1.66,.14,1.67,canopy);
    if(x===foxHome.x&&z===foxHome.z) {
      box(list,x,.22,z+.47,1,.44,.36,['#693e2b']);
      box(list,x,.66,z+.54,.57,.39,.12,['#263c3e']);
      box(list,x,.66,z+.472,.49,.31,.025,['#799e8e']);
      box(list,x,.46,z+.35,.35,.035,.14,['#ccbb8e']);
    }
  } else if(type==='birdhouse') {
    for(const side of [-.35,.35]) box(list,x+side,.46,z,.15,.92,.18,bark);
    box(list,x,1.26,z,.89,.70,.77,['#b48a5c']);
    form(list,x,1.38,z-.39,.33,.34,.054,['#30271f'],0,roundProfile,8);
    box(list,x,1.29,z-.55,.84,.09,.41,['#d1a16d']);
    box(list,x,1.67,z,1.13,.17,1.05,canopy);
  } else {
    box(list,x,.10,z,1.7,.20,1.45,bark);
    box(list,x,.21,z,1.42,.035,1.22,['#684e35']);
    for(const edge of [-.68,.68]) box(list,x,.23,z+edge,1.72,.13,.10,bark);
    for(const offset of [-.5,0,.5]) {
      form(list,x+offset,.35,z,.47,.38,.77,canopy,offset,roundProfile,6);
      if(hasFruit) form(list,x+offset,.55,z-.1,.21,.21,.22,['#995f3d','#ac6e44','#cf884f','#e6b86d','#f4cf8a'],offset,roundProfile,6);
    }
  }
}


const stone=['#465759','#607476','#7d9290','#a3afa0','#c3c9b4'];
const copper=['#894d39','#a36646','#bd7a50','#d49a68','#e5b480'];
const cream=['#a6a98f','#bbbda1','#c9c5aa','#e3dac0','#f0e3c5'];
const earProfile=[[-1,.34],[-.66,1],[.06,.71],[1,0]];
const dark=['#273a39'];
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function fox(list) {
  const sleeping=state.action==='Dormindo';
  const greeting=state.action==='Cumprimentando você';
  const time=performance.now();
  const hop=!reducedMotion.matches && state.action==='Brincando'?Math.max(0,Math.sin(time/65))*.16:0;
  const sniff=state.action==='Farejando' ? .25 : 0;
  const chewing=state.action==='Comendo';
  const headDown=chewing?(reducedMotion.matches?.13:.13+Math.sin(time/68)*.035):sleeping?.16:state.energy<=27?.10:sniff;
  const wag=greeting&&!reducedMotion.matches?Math.sin(time/73)*.45:0;
  const c=Math.cos(visual.angle),s=Math.sin(visual.angle);
  shadow(list,visual.x,visual.z,.53,.44);
  function part(x,y,z,w,h,d,color,turn=0,profile=roundProfile,sides=8,lean=0) {
    form(list,visual.x+x*c+z*s,y+hop,visual.z-x*s+z*c,w,h,d,color,visual.angle+turn,profile,sides,lean);
  }
  part(0,sleeping ? .26 : .43,0,.65,.56,.99,stone);
  part(0,.62-headDown,.38,.64,.56,.60,stone);
  part(0,.50-headDown,.68,.39,.25,.42,cream);
  part(0,.52-headDown,.90,.14,.12,.12,dark);
  for(const x of [-.21,.21]) {
    const side=Math.sign(x);
    const earTurn=side*(greeting ? .36 : .11);
    part(x,.97-headDown,.40,.24,sleeping ? .20 : .41,.18,copper,earTurn,earProfile,5,side*.059);
    part(x,.97-headDown,.484,.13,sleeping ? .11 : .24,.06,cream,earTurn,earProfile,5,side*.045);
    part(side*.255,.67-headDown,.60,.116,sleeping ? .027 : .13,.10,dark);
    for(const z of [-.29,.26]) part(x,sleeping ? .075 : .14,z,.19,sleeping ? .13 : .28,.24,stone);
  }
  if(sleeping) {
    part(.32,.16,-.28,.22,.20,.65,copper,-.55);
    part(.32,.19,.04,.21,.18,.25,cream,.2);
  } else {
    part(-wag*.26,.43,-.69,.32,.34,.69,copper,wag);
    part(-wag*.47,.42,-.92,.27,.28,.45,copper,wag);
    part(-wag*.62,.43,-1.09,.20,.21,.26,cream,wag);
  }
}

const seedMeshes=seedSpots.map(([x,z])=>{
  const faces=[];
  form(faces,x,.10,z,.15,.20,.15,['#98663b','#d19955','#f5ce83'],0,rockProfile,5);
  return faces;
});

const structureMeshes=new WeakMap();
function getStructureMesh(place,ready) {
  let meshes=structureMeshes.get(place);
  if(!meshes) {
    meshes=new Map();
    structureMeshes.set(place,meshes);
  }
  if(!meshes.has(ready)) {
    const faces=[];
    structure(faces,place,ready);
    meshes.set(ready,faces);
  }
  return meshes.get(ready);
}

let projectedTerrain;
let terrainView=[];

function draw() {
  const width=canvas.clientWidth,height=canvas.clientHeight;
  const scale=Math.min(devicePixelRatio||1,1.5);
  const pixelsWide=Math.round(width*scale),pixelsHigh=Math.round(height*scale);
  if(canvas.width!==pixelsWide||canvas.height!==pixelsHigh) {
    canvas.width=pixelsWide;
    canvas.height=pixelsHigh;
  }
  ctx.setTransform(scale,0,0,scale,0,0);
  const {light}=suzanoLight(Date.now());
  const daylight=light*(1-(weather?.cloud??0)*.32);
  const sky=ctx.createLinearGradient(0,0,0,height);
  sky.addColorStop(0,daylight>.25?'#76b6c2':'#435473');
  sky.addColorStop(.67,daylight>.25?'#c4dfd4':'#9c9aa3');
  sky.addColorStop(1,'#f4d6a0');
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,width,height);
  const view=cameraView();
  const showFox=revision!==null;
  foxTarget=showFox?projectPoint(view,visual,width,height,sy,cy):null;
  const ground=buildType&&canCare()&&!returning&&buildPointer&&groundAt(buildPointer);
  const spot=ground&&{x:Math.round(ground.x),z:Math.round(ground.z)};
  const preview=spot&&projectPoint(view,spot,width,height,sy,cy,0);
  buildPreview.hidden=!preview;
  if(preview) {
    buildPreview.style.left=preview.x+'px';
    buildPreview.style.top=preview.y+'px';
    buildPreview.dataset.valid=String(canPlaceBuilding(state,spot)&&(buildType!=='horta'||state.seeds>0));
  }
  ui.cue(state,foxTarget,performance.now());
  if(!foxTarget||!canCare()||returning) foxCard.hidden=true;
  if(!foxCard.hidden) {
    const half=foxCard.offsetWidth/2+8;
    foxCard.style.left=Math.max(half,Math.min(width-half,foxTarget.x))+'px';
    foxCard.style.top=Math.max(60,foxTarget.y-foxTarget.radius)+'px';
  }
  const places=worldBuildings(state);
  const water=hasPond(places);
  const model=drawWorldModel?.({view,width,height,sy,cy,visual,state,pond,time:performance.now(),
    water,places,seeds:seedSpots,daylight,showFox,readOnly:!canCare()||returning,onFauna:showAnimalLocations});
  if(model) {
    // Match the existing controls' right-facing projection.
    ctx.save();
    ctx.translate(width,0);
    ctx.scale(-1,1);
    ctx.drawImage(model,0,0,width,height);
    ctx.restore();
    if(daylight<1) {
      ctx.fillStyle=`rgba(39,47,83,${(1-daylight)*.22})`;
      ctx.fillRect(0,0,width,height);
    }
    return;
  }
  showAnimalLocations(state.animals,state.time);
  const scene=[];
  if(water) drawPond(scene);
  for(const place of places) {
    const {type,x,z}=place;
    const ready=(state.stores[`${type}:${x}:${z}`]??0)<=state.time;
    scene.push(...getStructureMesh(place,ready));
  }
  seedMeshes.forEach((faces,index)=>{
    if(state.seedReady[index]<=state.time) scene.push(...faces);
  });
  for(const animal of state.animals) {
    if(!mammals[animal.kind]||animal.resting) continue;
    const pose=faunaPose(animal,state.time);
    const c=Math.cos(pose.angle),s=Math.sin(pose.angle);
    for(const [x,y,z,w,h,d,color] of mammalParts(animal.kind)) {
      const paint='#'+color.toString(16).padStart(6,'0');
      form(scene,pose.x+x*c+z*s,pose.y+y,pose.z+z*c-x*s,w,h,d,[paint],pose.angle,roundProfile,6);
    }
  }
  if(showFox) fox(scene);
  const {focal,sp,cp}=view;
  const viewKey=[view.x,view.y,view.z,focal,sp,width,height,water];
  function project(faces) {
    const projected=[];
    for(const face of faces) {
      if(face.normal) {
        const [nx,ny,nz]=face.normal;
        const [x,y,z]=face.vertices[0];
        const facing=view.perspective?(view.x-x)*nx+(view.y-y)*ny+(view.z-z)*nz:
          -sy*cp*nx-sp*ny-cy*cp*nz;
        if(facing<=0) continue;
      }
      let vertices=face.vertices.map(([x,y,z])=>{
        x-=view.x;
        y-=view.y;
        z-=view.z;
        const forward=x*sy+z*cy;
        return [x*cy-z*sy,y*cp-forward*sp,forward*cp+y*sp];
      });
      if(view.perspective) {
        const near=.12;
        const clipped=[];
        vertices.forEach((a,i)=>{
          const b=vertices[(i+1)%vertices.length];
          if(a[2]>=near) clipped.push(a);
          if((a[2]>=near)!==(b[2]>=near)) {
            const t=(near-a[2])/(b[2]-a[2]);
            clipped.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,near]);
          }
        });
        vertices=clipped;
      }
      if(vertices.length<3) continue;
      const depth=vertices.reduce((sum,p)=>sum+p[2],0)/vertices.length;
      const points=vertices.map(([x,y,z])=>{
        const scale=view.perspective?focal/z:focal;
        return [width/2+x*scale,height/2-y*scale];
      });
      if(points.every(p=>p[0]<-1)||points.every(p=>p[0]>width+1)||
        points.every(p=>p[1]<-1)||points.every(p=>p[1]>height+1)) continue;
      projected.push({depth,points,color:face.color,layer:face.layer??2});
    }
    return projected;
  }
  if(!projectedTerrain||viewKey.some((value,i)=>value!==terrainView[i])) {
    projectedTerrain=project(water?[...terrain,...shoreFaces]:terrain);
    terrainView=viewKey;
  }
  const projected=[...projectedTerrain,...project(scene)];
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
  const shade=(1-daylight)*.28;
  if(shade) {
    ctx.fillStyle=`rgba(39,47,83,${shade})`;
    ctx.fillRect(0,0,width,height);
  }
}

function moveCamera(dt) {
  let horizontal=0,forward=0;
  for(const key of keys) {
    const [x,z]=directions[key];
    horizontal+=x;
    forward+=z;
  }
  const speed=7*dt/Math.max(1,Math.hypot(horizontal,forward));
  camera.x=Math.max(-mapRadius,Math.min(mapRadius,camera.x+(horizontal*cy+forward*sy)*speed));
  camera.z=Math.max(-mapRadius,Math.min(mapRadius,camera.z+(-horizontal*sy+forward*cy)*speed));
}

const conditions=document.querySelector('#suzano-weather');
const rainLayer=document.querySelector('#suzano-rain');
let weather=null;

function showSuzano() {
  if(weather&&Date.now()-weather.observedAt>3600000) weather=null;
  const detail=weather?` · ${Math.round(weather.temperature)} °C · ${weather.label}`:'';
  conditions.textContent=`Suzano, SP · ${suzanoTime(Date.now())}${detail}`;
  rainLayer.hidden=!weather?.rain;
}

async function updateSuzanoWeather() {
  try {weather=await fetchSuzanoWeather();} catch {}
  showSuzano();
}

function syncSuzano(target=state) {
  target.suzanoClock=true;
  if(weather) target.suzanoWeather=weather;
}

showSuzano();
void updateSuzanoWeather();
setInterval(showSuzano,30000);
setInterval(updateSuzanoWeather,15*60*1000);

let previous=performance.now();
let lastSave=Date.now();
function frame(time) {
  const dt=Math.min(.06,(time-previous)/1000);
  previous=time;
  if(!returning && !document.hidden) moveCamera(dt);
  const now=Date.now();
  if(!document.hidden&&canCare()) syncSuzano();
  if(!document.hidden) catchUp();
  if(canCare() && !returning && !document.hidden && advance(state,now)) updateStatus();
  researchNow();
  const blend=1-Math.exp(-dt*9);
  visual.x+=(state.x-visual.x)*blend;
  visual.z+=(state.z-visual.z)*blend;
  const turn=state.angle-visual.angle;
  visual.angle+=Math.atan2(Math.sin(turn),Math.cos(turn))*blend;
  if(!returning && !document.hidden && now-lastSave>=15000) {
    save();
    lastSave=now;
  }
  ui.role(owner,revision!==null,returning||busy);
  for(const button of buildButtons) button.disabled=returning||!canCare();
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
async function startCloud() {
  document.querySelector('#cloud-panel').hidden=false;
  const status=document.querySelector('#cloud-status');
  const login=document.querySelector('#cloud-login');
  const form=document.querySelector('#cloud-form');
  const publishButton=document.querySelector('#cloud-publish');
  const logout=document.querySelector('#cloud-logout');
  status.textContent='Buscando a raposinha compartilhada…';
  // Keep this browser's save separate until the owner imports it.
  const localState=state;
  state=fresh(Date.now());

  async function refresh() {
    const snapshot=await cloud.read();
    if(snapshot&&snapshot.revision!==revision) {
      const first=revision===null;
      state=upgrade(snapshot.state);
      savedAbsences=state.absences??[];
      syncSuzano();
      revision=snapshot.revision;
      if(first) {
        Object.assign(visual,{x:state.x,z:state.z,angle:state.angle});
        Object.assign(camera,{x:state.x,z:state.z});
        lastVoiceEvent=state.events?.[0];
      }
    }
    ui.arrival(revision===null?'empty':'ready');
    updateStatus();
    login.hidden=owner;
    logout.hidden=!owner;
    publishButton.hidden=!owner||revision!==null||!localSave;
    status.textContent=revision===null?
      (owner&&!localSave?'Abra o jogo no navegador que guarda o progresso original.':'Aguardando a primeira publicação do progresso.'):
      owner?'Você pode cuidar da raposinha.':'Modo visitante · progresso compartilhado.';
    refreshConversations(state,owner);
  }

  async function connect() {
    ui.arrival('loading');
    try {
      cloud=await openCloud();
      owner=await cloud.isOwner();
      await refresh();
    } catch {
      status.textContent='O progresso compartilhado está indisponível.';
      ui.arrival('error');
    }
  }
  ui.retry(()=>void connect());

  form.onsubmit=async event=>{
    event.preventDefault();
    if(!cloud) {await connect();if(!cloud) return;}
    const data=new FormData(form);
    busy=true;
    try {
      await cloud.signIn(data.get('email'),data.get('password'));
      owner=await cloud.isOwner();
      lastVoiceEvent=state.events?.[0];
      await refresh();
      if(!owner) status.textContent='Essa conta tem acesso de visitante.';
    } catch {
      status.textContent='Não consegui entrar. Confira o e-mail e a senha.';
    } finally {
      form.reset();
      busy=false;
    }
  };
  logout.onclick=async ()=>{
    if(publishing) return;
    if(pendingCareActions.length) {
      await publishProgress();
      if(pendingCareActions.length) return;
    }
    try {
      await cloud.signOut();
      location.reload();
    } catch {
      status.textContent='Não consegui sair. Tente novamente.';
    }
  };
  publishButton.onclick=async ()=>{
    if(busy||!owner||revision!==null||!localSave) return;
    busy=true;
    try {
      try {
        await cloud.publish(localState,null);
      } catch(error) {
        if(error.code!=='23505') throw error;
      }
      await refresh();
    } catch {
      status.textContent='Não consegui publicar agora. Confira a conexão e a conta.';
    } finally {
      busy=false;
    }
  };
  publishProgress=async ()=>{
    if(publishing) {
      savePending=true;
      return;
    }
    publishing=true;
    try {
      let rebased=false;
      do {
        savePending=false;
        const actionCount=pendingCareActions.length;
        const snapshot=state;
        const outgoing=structuredClone(snapshot);
        const saved=await cloud.publish(outgoing,revision);
        if(saved) {
          revision=saved.revision;
          if(saved.has_archive&&state===snapshot) {
            const overflow=(outgoing.conversationHistory?.length??0)-200;
            if(overflow>0) state.conversationHistory.splice(0,overflow);
            state.hasConversationArchive=true;
          }
          savedAbsences=outgoing.absences??[];
          notebook.refresh();
          pendingCareActions.splice(0,actionCount);
          status.textContent='Você pode cuidar da raposinha.';
          rebased=false;
          continue;
        }
        if(rebased) {
          status.textContent='O progresso mudou de novo no servidor. Vou tentar salvar no próximo ciclo.';
          break;
        }
        const latest=await cloud.read();
        if(!latest) throw new Error('Progresso compartilhado indisponível');
        const updated=upgrade(latest.state);
        savedAbsences=updated.absences??[];
        syncSuzano(updated);
        const rejectedBuilding=replayCareActions(updated,pendingCareActions,state.savedAt);
        state=updated;
        revision=latest.revision;
        updateStatus();
        if(rejectedBuilding) announce('O espaço ou a semente já não estão disponíveis.');
        savePending=rebased=true;
      } while(savePending&&canCare());
    } catch {
      status.textContent='Não consegui salvar agora. Vou tentar de novo enquanto esta aba estiver aberta.';
    } finally {
      publishing=false;
    }
  };

  void connect();
  setInterval(async ()=>{
    if(!cloud||document.hidden||busy||returning||publishing) return;
    try {
      if(!owner||revision===null) await refresh();
    } catch {
      status.textContent='A conexão com o progresso compartilhado foi interrompida.';
    }
  },15000);
}

updateStatus();
catchUp();
if(!returning) save();
if(cloudConfigured) startCloud();
else ui.arrival('error');
requestAnimationFrame(frame);
