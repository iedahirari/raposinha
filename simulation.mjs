export const stepSeconds = 0.5;
export const mapRadius = 14;
export const trees = [[-8,3],[7,2],[-5,-8],[5,-9],[9,-4],[-9,-5],[2,10],[-6,8],[10,8]];
const spot = (x,z) => ({x,z});
export const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export const wildlife = [
  {type:'horta',name:'arbusto silvestre',x:-5,z:2},
  {type:'toca',name:'rocha abrigada',x:5,z:-4}
];

export function fresh(now) {
  return {savedAt:now,x:0,z:1,angle:0,hunger:26,energy:82,seeds:0,time:0,
    action:'Explorando',target:null,buildings:[],journal:['Acordei na clareira.']};
}

export function record(state,message) {
  state.journal.unshift(message);
  state.journal.length = Math.min(state.journal.length,12);
}

export function walkable(x,z) {
  return Math.abs(x)<mapRadius-.4 && Math.abs(z)<mapRadius-.4 &&
    trees.every(([tx,tz])=>Math.hypot(x-tx,z-tz)>.69);
}

export function tick(state,player=null) {
  state.time += stepSeconds;
  state.hunger = Math.min(100,state.hunger+.32);
  if(state.action==='Dormindo' && state.energy<95) {
    state.energy = Math.min(100,state.energy+3);
    return;
  }

  state.energy = Math.max(0,state.energy-.23);
  const needs = state.energy<33?'toca':state.hunger>56?'horta':null;
  const destinations = [...state.buildings,...wildlife];
  let target = needs && destinations.filter(s=>s.type===needs)
    .sort((a,b)=>distance(a,state)-distance(b,state))[0];
  if(target) {
    state.action = needs==='toca'?'Procurando abrigo':'Procurando frutas';
  } else if(player && distance(player,state)<5 && distance(player,state)>1.25 && state.time%30<18) {
    state.action = 'Seguindo você';
    target = player;
  } else {
    state.action = 'Explorando';
    state.target ??= spot(Math.random()*23-11.5,Math.random()*23-11.5);
    if(!walkable(state.target.x,state.target.z)) state.target=spot(0,0);
    target = state.target;
  }

  const remaining=distance(state,target);
  if(remaining<.55) {
    if(needs==='toca') {
      state.action='Dormindo';
      record(state,'Dormi em '+target.name+'.');
    } else if(needs==='horta') {
      state.hunger=8;
      record(state,'Comi frutas em '+target.name+'.');
    } else if(target===state.target) {
      state.target=null;
      if(Math.random()<.4) {
        state.seeds++;
        record(state,'Farejei uma semente na clareira.');
      }
    }
    return;
  }
  const angle=Math.atan2(target.x-state.x,target.z-state.z);
  for(const offset of [0,.65,-.65,1.2,-1.2,1.65,-1.65]) {
    const direction=angle+offset;
    const x=state.x+.48*Math.sin(direction);
    const z=state.z+.48*Math.cos(direction);
    if(walkable(x,z)) {
      Object.assign(state,{x,z,angle:direction});
      break;
    }
  }
}

export function advance(state,now,player=null) {
  const steps=Math.min(172800,Math.floor((now-state.savedAt)/(stepSeconds*1000)));
  for(let i=0;i<steps;i++) tick(state,player);
  if(steps>0) state.savedAt=now;
  return Math.max(0,steps)*stepSeconds;
}
