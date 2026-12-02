import {mammalObservation,mammals,mammalSites} from './mammals.mjs';
import {learnHabitat,predictHabitat} from './fauna-learning.mjs';
import {birdPerch} from './cabin-life.mjs';
import {habitatEvidence,reflectOnHabitat} from './reflection-tree.mjs';
import {distance,inPond,walkable} from './navigation.mjs';

const sites={
  frog:[
    {id:'folha',name:'a vitória-régia',x:2.65,y:.071,z:3.42},
    {id:'juncos',name:'o canto dos juncos',x:3.3,y:.055,z:4.34}
  ],
  fish:[
    {id:'sombra',name:'o fundo sombreado',x:4.3,y:.045,z:4.02},
    {id:'claridade',name:'a água mais aberta',x:5.4,y:.055,z:2.55}
  ],
  bird:[
    {id:'poleiro-coberto',name:'o poleiro junto à copa',x:6.4,y:.22,z:4.9},
    {id:'poleiro-aberto',name:'o poleiro perto da margem',x:2.18,y:.26,z:4.65}
  ],
  fox:[
    {id:'margem-aberta',name:'a margem aberta',x:1.5,z:3.5},
    {id:'margem-protegida',name:'o canto protegido da margem',x:3.5,z:5}
  ]
};

const questions={
  frog:'Em qual canto do lago consigo descansar quando a água se mexe?',
  fish:'Onde encontro sombra quando a luz muda?',
  bird:'Onde consigo pousar sem que as gotas me alcancem?',
  fox:'Será que a chuva mudou o barulho da água neste canto?'
};

function conditions(state) {
  const {phase,rain}=state.perception??{};
  const wet=rain===true?'chuva':rain===false&&state.time-(state.lastRainTick??-Infinity)<=120?
    'depois da chuva':rain===false?'seco':'desconhecido';
  return {phase,wet};
}

export function activeRipples(state) {
  const {wet}=conditions(state);
  return wet==='chuva'?sites.frog[0]:wet==='depois da chuva'?sites.frog[1]:null;
}

function studySites(kind,state,water,buildings,position) {
  if(mammals[kind]) return mammalSites(kind,position,buildings,water);
  if(kind==='bird') {
    const gardens=buildings.filter(b=>b.type==='horta'&&distance(b,position)<=4.5).map(b=>{
      const id=`horta:${b.x}:${b.z}`;
      return {id,name:b.name,garden:b,x:b.x,y:.22,z:b.z+1};
    });
    const sheltered=buildings.filter(building=>building.type==='birdhouse').map((house,index)=>({
      ...birdPerch(house),sheltered:true,id:index===0?'casa-dos-passaros':`abrigo:${house.x}:${house.z}`,
      name:house.name
    }));
    return [...sites.bird,...sheltered,...gardens].filter(p=>distance(p,position)<=6&&
      (p.sheltered||walkable(p.x,p.z,buildings,water)));
  }
  if(!water) return [];
  if(kind==='fox') return sites.fox.filter(p=>distance(p,state)<=6&&walkable(p.x,p.z,buildings,true));
  return sites[kind].filter(p=>inPond(p.x,p.z)&&(kind!=='frog'||distance(p,position)<=2.65));
}

function studyCondition(kind,wet,perception) {
  return kind==='bird'&&wet==='chuva'&&perception.rainStrength?
    `chuva ${perception.rainStrength}`:wet;
}

const describeConditions=(phase,condition)=>condition==='desconhecido'?`Horário: ${phase}.`:`Horário: ${phase}. Tempo: ${condition}.`;

export function planInvestigation(actor,kind,position,state,water,buildings) {
  if(state.time<(actor.investigation?.next??0)||actor.investigation?.pending) return null;
  const {phase,wet}=conditions(state);
  if(kind==='fox'&&(!state.shore||wet==='desconhecido')) return null;
  const condition=studyCondition(kind,wet,state.perception);
  const context=`${phase}|${condition}`;
  let best=null;
  for(const point of studySites(kind,state,water,buildings,position)) {
    const memory=habitatEvidence(actor.investigation,point,context);
    const age=memory?state.time-memory.last:0;
    const estimate=memory?memory.good/memory.visits:0;
    const last=memory?.lastResult;
    const remembered=kind!=='fox'&&!point.garden&&typeof last==='boolean'?
      (estimate+Number(last))/2:estimate;
    const thread=actor.investigation?.conversation;
    const revisitBonus=thread?.place===point.name&&thread.context!==context?1.5:0;
    const score=revisitBonus+(memory?remembered+.25/Math.sqrt(memory.visits)+Math.min(.35,age/3600):1.5)
      +(kind==='fox'?0:(predictHabitat(actor,point,state)-.5)*.24)-distance(point,position)*.035;
    if(!best||score>best.score) best={point,context,score,expected:memory?remembered>=.5:null};
  }
  if(!best) return null;
  const observed=describeConditions(phase,condition);
  return {...best,kind,observed,question:best.point.garden?'Será que ainda há frutas neste lugar?':(mammals[kind]?.question??questions[kind]),intention:`Vou conferir ${best.point.name}.`};
}

export function startInvestigation(actor,plan,time) {
  const study=actor.investigation??={places:{},recent:[]};
  study.next=time+150;
  study.pending=plan;
}

export function cancelInvestigation(actor) {
  if(actor.investigation?.pending) delete actor.investigation.pending;
}

function outcome(actor,plan,state,wet) {
  const {kind,point}=plan;
  if(mammals[kind]) return mammalObservation(actor,point,state);
  if(kind==='frog') {
    const restless=activeRipples(state)?.id===point.id;
    return {good:!restless,result:restless?'A água estava agitada. Vou tentar outro canto.':
      'A água estava calma. É um bom lugar para descansar.'};
  }
  if(kind==='fish') {
    const shade=point.id==='sombra'||wet==='chuva'||state.perception.light<.45;
    return {good:shade,result:shade?'Encontrei sombra aqui.':'Aqui ainda estava claro demais para descansar.'};
  }
  if(point.garden) {
    const good=(state.stores[point.id]??0)<=state.time;
    return {good,result:good?`Vi frutas em ${point.name}.`:`Passei por ${point.name} e não vi frutas.`};
  }
  if(kind==='bird') {
    const good=point.sheltered||point.id==='casa-dos-passaros'||wet!=='chuva'||
      (point.id==='poleiro-coberto'&&state.perception.rainStrength!=='forte');
    return {good,result:good?'Encontrei um bom lugar para pousar.':'As gotas chegavam até o poleiro.'};
  }
  const loud=point.id==='margem-aberta'?wet==='chuva':wet==='depois da chuva';
  return {good:loud,result:loud?'A água fazia mais barulho aqui.':'A água fazia um barulho mais baixo aqui.'};
}

export function finishInvestigation(actor,position,state) {
  const study=actor.investigation;
  const plan=study?.pending;
  if(!plan||distance(position,plan.point)>.8) return null;
  delete study.pending;
  const {phase,wet}=conditions(state);
  const condition=studyCondition(plan.kind,wet,state.perception);
  const context=`${phase}|${condition}`;
  const key=`${context}|${plan.point.id}`;
  const {good,result}=outcome(actor,plan,state,wet);
  const memory=study.places[key]??={visits:0,good:0};
  const changed=memory.visits>0&&memory.lastResult!==good;
  const discovery=!memory.visits||changed;
  memory.visits++;
  memory.good+=Number(good);
  memory.last=state.time;
  memory.lastResult=good;
  const episode={time:state.time,...(plan.point.garden?{garden:true}:{}),observed:describeConditions(phase,condition),question:plan.question,intention:plan.intention,
    place:plan.point.name,result,expected:context===plan.context?plan.expected:null,good,context,condition,weather:wet};
  if(plan.kind!=='fox') {
    learnHabitat(actor,plan.point,state,good);
    if(!plan.point.garden) reflectOnHabitat(study,plan.point,episode,discovery);
  }
  study.recent.unshift(episode);
  study.recent.length=Math.min(8,study.recent.length);
  if(discovery) study.discovery=episode;
  if(good&&plan.point.garden) actor.foodNews={id:plan.point.id,garden:plan.point.garden,seen:state.time};
  return {episode,discovery};
}
