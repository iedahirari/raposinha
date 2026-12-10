import {faunaNeedsWater,mammals} from './mammals.mjs';
import {originalBush,wildFruitPatches} from './wild-fruit.mjs';
import {retireUnrelatedResearch} from './curiosity.mjs';
import {isDayRest,isFoodSearch,isHungry,needsAfterStep,sleepEnergy,urgentFatigue,urgentHunger} from './fox-needs.mjs';
import {hearShelterObservation,observeShelter,rainQuestion,restoreRainQuestion,shelterWeight} from './reflection-tree.mjs';
import {birdhouse,cabinBuildings,foxHome as home,noticeResearch,wonder} from './cabin-life.mjs';
import {noticeCanopy,noticeFieldStudy,noticeFruitComparison,noticeListeningComparison,noticeResearchConversation,noticeTrail} from './field-research.mjs';
import {learnSurroundings,novelty} from './development.mjs';
import * as social from './social.mjs';
import {learnFruit,predictFruit} from './forecast.mjs';
import {animalCue,hasOwnTrail,perceive,rememberStep} from './perception.mjs';
import {faunaPose,newFauna,restoreFauna,stepFauna} from './fauna.mjs';
import {foodMemory,fruitPattern,lastEmptyGarden,remember,shoreId,shoreMemory} from './memory.mjs';
import {distance,hasPond,inPond,makeGrid,route,trees,walkable} from './navigation.mjs';
import {meetingContext,rememberMeeting} from './meeting-memory.mjs';
import {cancelInvestigation,finishInvestigation,planInvestigation,startInvestigation} from './investigation.mjs';
import {collectConversationHistory} from './conversation-history.mjs';
const {foodHint,friendName,isTrustedFriend,noticeFood,shareCompany,socializeFauna,talkToFox}=social;
export {distance,mapRadius,trees,walkable} from './navigation.mjs';

export const stepSeconds=.5;

export const wildlife=[originalBush,home];
export function worldBuildings(state) {
  const occupied=[...wildlife,...cabinBuildings(state.buildings)];
  return [...occupied,...wildFruitPatches(occupied)];
}
const identity={species:'raposa',capabilities:['farejar','correr','observar','descansar']};
const clamp=value=>Math.max(0,Math.min(100,value));
const key=({type,x,z})=>`${type}:${x}:${z}`;
const access=b=>({x:b.x,z:b.z+(b.type==='horta'?1:b.stone?.5:0)});
export const seedSpots=[[-3,6],[3,5],[8,-7],[-10,0],[0,-10],[6,7],[-3,-5],[11,1]];
const grids=new WeakMap();

export function fresh(now) {
  return upgrade({savedAt:now,x:0,z:1,angle:0,hunger:26,energy:82,seeds:0,time:0,
    action:'Explorando',buildings:[],journal:['Acordei na clareira.']});
}

const seedDiscovery='Farejei e encontrei uma semente na clareira.';
const discoveryTypes=new Set(['semente','lugar','encontro','clima']);
const isKnowledge=event=>discoveryTypes.has(event.type)||event.type==='aprendizado';

const legacyEncounters={
  frog:['Conheci o sapinho. Ele pula entre a margem e a vitória-régia.','Vou ficar quietinha para observar o sapinho.'],
  bird:['Conheci os pássaros. Eles voam pela clareira e pousam para descansar.','Vou parar um pouquinho para observar os pássaros.'],
  fish:['Conheci os peixes. Eles nadam pertinho da margem do lago.','Vi peixes na água! Vou observar daqui da margem.']
};
const legacyFaunaMessages=new Set(Object.values(legacyEncounters).flat());
const foxMessage=message=>!legacyFaunaMessages.has(message);
const foxEvent=event=>event.type!=='animal'&&foxMessage(event.message);

function uniqueKnowledge(events,seen=new Set()) {
  return events.filter(event=>{
    if(!isKnowledge(event)) return true;
    if(seen.has(event.message)) return false;
    seen.add(event.message);
    return true;
  });
}

export function upgrade(saved) {
  const state=upgradeWorld(saved);
  restoreRainQuestion(state);
  retireUnrelatedResearch(state.research);
  const absences=state.absences??[];
  const history=[...state.events,...(state.discoveries??[]),...absences.flatMap(absence=>absence.entries)].filter(foxEvent);
  if(state.seeds>0&&!history.some(event=>event.type==='semente')) {
    history.push({time:0,type:'semente',message:seedDiscovery});
  }
  const researchNotes=new Set((state.research?.findings??[]).map(finding=>`Pesquisei na toca: ${finding.question}`));
  const knowledge=new Set([...history.filter(isKnowledge).map(event=>event.message),
    ...absences.flatMap(absence=>absence.learned??[]).filter(foxMessage)]);
  const savedKnowledge=[...(state.knowledge??[]).filter(foxMessage),...knowledge];
  const seen=new Set();
  const thoughtMessages=new Set();
  return {...state,forestDiary:1,identity,traces:state.traces??[],animals:restoreFauna(state.animals,state.time,state.rng),knowledge:[...new Set(savedKnowledge.filter(message=>!researchNotes.has(message)))],
    action:state.action==='Observando os bichinhos'?'Observando a clareira':state.action,
    thoughts:state.thoughts?.filter(thought=>{
      if(!foxEvent(thought)||thoughtMessages.has(thought.message)) return false;
      thoughtMessages.add(thought.message);
      return true;
    }),
    discoveries:uniqueKnowledge([...(state.discoveries??[]),...history]
      .filter(event=>foxEvent(event)&&discoveryTypes.has(event.type)).sort((a,b)=>a.time-b.time))
      .sort((a,b)=>b.time-a.time),
    events:uniqueKnowledge(state.events.filter(foxEvent)),
    conversationHistory:collectConversationHistory(state),
    journal:state.journal.filter((message,index,journal)=>foxMessage(message)&&
      (!knowledge.has(message)||journal.indexOf(message)===index)),
    absences:(state.forestDiary===1?absences:[]).slice().reverse().map(absence=>{
      const learned=(absence.learned??[]).filter(message=>{
        if(!foxMessage(message)||seen.has(message)) return false;
        seen.add(message);
        return true;
      });
      return {...absence,learned,entries:uniqueKnowledge(absence.entries.filter(foxEvent),seen)};
    }).reverse()};
}

function upgradeWorld(saved) {
  if(saved.version===3) return saved;
  if(saved.version===2) {
    const rename=text=>text.replaceAll('rocha abrigada',home.name);
    const renameEvent=event=>({...event,message:rename(event.message)});
    const id=key(home);
    if(saved.memory[id]?.name==='rocha abrigada') saved.memory[id].name=home.name;
    if(saved.activity?.id===id&&saved.activity.b?.name==='rocha abrigada') saved.activity.b.name=home.name;
    return {...saved,version:3,journal:saved.journal.map(rename),events:saved.events.map(renameEvent),
      thoughts:saved.thoughts?.map(renameEvent),discoveries:saved.discoveries?.map(renameEvent),
      absences:saved.absences?.map(absence=>({...absence,entries:absence.entries.map(renameEvent),
        learned:absence.learned?.map(rename)}))};
  }
  return {...saved,version:3,affinity:20,curiosity:65,rng:(saved.savedAt>>>0)||1,
    memory:Object.fromEntries(wildlife.map(b=>[key(b),{x:b.x,z:b.z,type:b.type,name:b.name,uses:0}])),
    events:[],stores:{},activity:null,greetAfter:0,seedReady:seedSpots.map(()=>0)};
}

export function record(state,message,type='interação',summary=null,details={}) {
  const event={time:state.time,type,message,...details};
  if(isKnowledge(event)) {
    if(state.knowledge.includes(message)) return;
    state.knowledge.push(message);
  }
  if(type==='aprendizado'&&details.question) {
    state.learningQuestions=[{message,question:details.question},...(state.learningQuestions??[])].slice(0,24);
    addThought(state,details.question,{learning:message});
  }
  if(type==='aprendizado' && summary?.learned) summary.learned.push(message);
  else if(summary?.entries) {
    summary.entries.unshift(event);
    if(summary.entries.length>12) summary.entries.pop();
  }
  if(discoveryTypes.has(type)) state.discoveries.unshift(event);
  if(type==='conversa') (state.conversationHistory??=[]).push(event);
  state.journal.unshift(message);
  state.journal.length=Math.min(state.journal.length,12);
  state.events.unshift(event);
  state.events.length=Math.min(state.events.length,40);
}

function random(state) {
  state.rng=(Math.imul(state.rng,1664525)+1013904223)>>>0;
  return state.rng/4294967296;
}

function discover(state,buildings,summary) {
  for(const b of buildings) {
    const id=key(b);
    if(state.memory[id]) continue;
    const gap=distance(state,b);
    const scented=b.wildFruit&&isHungry(state)&&gap<=5.6&&(state.stores[id]??0)<=state.time;
    if(gap<=3.5||scented) {
      state.memory[id]={...b,uses:0};
      const message=scented?`Farejei frutas e encontrei ${b.name}.`:
        `Encontrei um lugar novo na clareira: ${b.name}.`;
      record(state,message,'lugar',summary);
    }
  }
}

export function callFox(state,point) {
  if(!Number.isFinite(point.x)||!Number.isFinite(point.z)||distance(state,point)>6||
    state.action==='Dormindo'||state.hunger>=75||state.energy<=30||state.time<state.greetAfter) return;
  state.activity=null;
  if(state.affinity>=55&&distance(state,point)>1.45) {
    state.callTarget={...point,until:state.time+14};
  } else {
    state.angle=Math.atan2(point.x-state.x,point.z-state.z);
    state.greetAfter=state.time+24;
    delete state.callTarget;
    state.activity={kind:'greeting',until:state.time+2};
    state.action='Cumprimentando você';
  }
}

export function reward(state,play) {
  if(state.action==='Dormindo'||(play?(state.energy<=25||state.hunger>=80):state.hunger<=8)) return;
  state.affinity=clamp(state.affinity+(play?7:4));
  if(play) {
    state.energy=clamp(state.energy-5);
    state.activity={kind:'play',until:state.time+2};
    state.action='Brincando';
    record(state,'Brinquei com você na clareira.');
  } else {
    state.hunger=clamp(state.hunger-32);
    record(state,'Ganhei uma fruta de você.');
    state.activity={kind:'chew',until:state.time+1.5};
    state.action='Comendo';
  }
}

const servesNeed=(kind,need)=>need==='eat'?isFoodSearch(kind):need==='sleep'&&kind==='sleep';

function choose(state,player,grid,water,urgentNeed) {
  const candidates=[];
  const day=isDayRest(state.perception.phase);
  const active=['entardecer','noite'].includes(state.perception.phase);
  const house=birdhouse(state.buildings);
  const usedByBirds=place=>place.type==='birdhouse'||(place.x===house.x&&place.z===house.z);
  const pending=state.research?.pending;
  if(pending&&!pending.atComputer&&state.hunger<65&&state.energy>32) {
    // Dúvidas da clareira têm prioridade; as que vêm de leituras entram no meio das outras atividades.
    candidates.push({kind:'research',topic:pending.topic,to:access(home),score:(pending.open?52:state.perception.rain?61:88)-distance(state,home)*1.2});
  }
  for(const [id,b] of Object.entries(state.memory)) {
    if(usedByBirds(b)) continue;
    const kind=b.type==='toca'?'sleep':'eat';
    if(kind==='eat'?!isHungry(state):state.energy>sleepEnergy(state.perception.phase)) continue;
    const need=kind==='eat'?state.hunger:100-state.energy;
    const memory=kind==='eat'?foodMemory(state,id):null;
    if(memory?.blocked) continue;
    const tip=kind==='eat'?foodHint(state,id):null;
    const prediction=kind==='eat'?predictFruit(state,id):undefined;
    const forecastScore=prediction?Math.min(1,prediction.visits/6)*(prediction.probability-.5)*24:0;
    const pattern=kind==='eat'?fruitPattern(state,id,prediction.phase):undefined;
    const testing=pattern?.disrupted&&pattern.recent.length<2;
    const reliable=pattern?.recent.length===2&&pattern.recent.every(visit=>visit.outcome==='frutas');
    const evidence=kind==='eat'?memory.evidence:state.memoryGraph?.[id]?.find(edge=>edge.outcome==='descanso');
    candidates.push({kind,id,b,to:access(b),reason:{need,place:id,evidence,prediction,tip,test:testing?pattern.disrupted:undefined,
      reconsidered:kind==='eat'?lastEmptyGarden(state,id):undefined},
      score:need*1.35+(kind==='sleep'&&day?24:0)+Math.min(b.uses,6)*3+(b.stone&&!b.uses?14:0)+(memory?.score??0)+forecastScore+(tip?.weight??0)+(reliable?7:0)+(testing&&need<85?5:0)-distance(state,b)*1.45});
  }
  if(state.perception.rain&&state.hunger<75&&state.energy>15&&state.time>=(state.shelterAfter??0)) {
    const options=[...Object.values(state.memory).filter(place=>place.type==='toca'&&!usedByBirds(place)),
      ...trees.map(([x,z],index)=>({type:'copa',name:`sombra da árvore em (${x}, ${z})`,x:x+1,z,index}))];
    for(const b of options) {
      const id=key(b);
      const gap=distance(state,b);
      const visits=state.memoryGraph?.[id]?.filter(edge=>edge.intention==='shelter')??[];
      if((b.type==='copa'&&gap>6&&!visits.length)||gap>18) continue;
      const learned=shelterWeight(state,visits);
      candidates.push({kind:'shelter',id,b,to:access(b),reason:{place:id,evidence:visits[0]},
        score:66+learned*35+(visits.length?0:6)-gap*2});
    }
  }
  const obstacles=worldBuildings(state);
  const den=obstacles.find(place=>place.stone);
  if(den&&!state.memory[key(den)]&&distance(state,den)<=6&&state.energy>32&&!isHungry(state)) {
    candidates.push({kind:'scout-den',to:access(den),score:80-distance(state,den)});
  }
  if(state.energy>38&&state.hunger<50) {
    const study=planInvestigation(state,'fox',state,state,water,obstacles);
    const heardRecently=state.time-(state.lastWaterStory??-Infinity)<120;
    if(study) candidates.push({kind:'field-study',study,to:study.point,score:66+state.curiosity*.06+(heardRecently?8:0)});
  }
  if(day&&state.energy>sleepEnergy(state.perception.phase)&&state.energy<76&&!isHungry(state)&&state.time>=(state.restAfter??0)) {
    for(const [x,z] of trees) {
      const to={x:x+1,z};
      const gap=distance(state,to);
      if(gap>5||!walkable(to.x,to.z,obstacles,water)) continue;
      candidates.push({kind:'shade',to,score:72-state.energy*.25-gap*2});
    }
  }
  const cue=state.rustle;
  if(active&&cue&&state.time<cue.until&&isHungry(state)&&state.energy>urgentFatigue&&distance(state,cue)<=6&&
      (!Number.isInteger(cue.prey)||state.hunger<urgentHunger)) {
    const id=`capim:${cue.x}:${cue.z}`;
    const last=state.memoryGraph?.[id]?.[0];
    candidates.push({kind:'stalk',id,to:{x:cue.x,z:cue.z},cue,
      score:61+state.curiosity*.12+(Number.isInteger(cue.prey)?24:0)+(last?.outcome==='fruta caída'?10:0)});
  }
  if(player && distance(state,player)<6 && state.time>=state.greetAfter) {
    candidates.push({kind:'greet',to:{x:player.x,z:player.z},score:player===state.callTarget?130:37+state.affinity*.43});
  }
  seedSpots.forEach(([x,z],id)=>{
    if(state.seedReady[id]<=state.time && distance(state,{x,z})<=4)
      candidates.push({kind:'sniff',id,to:{x,z},score:40+state.curiosity*.3});
  });
  if(water && (state.perception.hearsWater||state.shore) && state.time>=(state.shore?.next??8)) {
    const memory=shoreMemory(state);
    const phase=state.perception.phase;
    const past=state.memoryGraph?.[shoreId]??[];
    const previous=past.find(visit=>visit.outcome==='água'&&visit.phase&&visit.phase!==phase);
    const checked=state.shoreChecks?.[phase]||past.some(visit=>visit.outcome==='água'&&visit.phase===phase);
    const wantsCompany=state.social?.company<40&&
      Object.values(state.social.friends).some(friend=>isTrustedFriend(friend)&&friend.atShore);
    const question=previous&&!checked&&state.energy>32&&state.hunger<65?
      {phase,previousPhase:previous.phase,time:previous.time}:undefined;
    candidates.push({kind:'shore',to:{x:2,z:4},score:34+memory.score+(question?state.curiosity*.24:0)+(wantsCompany?19:0),
      reason:{need:state.curiosity,place:shoreId,evidence:memory.evidence,
        phase:state.perception.phase,hearsWater:state.perception.hearsWater,question,wantsCompany}});
  }
  if(state.hunger<60&&state.energy>35&&state.time>=(state.seekAnimalAfter??0)) {
    for(const [animalIndex,animal] of state.animals.entries()) {
      if(!water&&faunaNeedsWater(animal.kind)) continue;
      const pose=faunaPose(animal,state.time);
      const gap=distance(state,pose);
      const range=animal.kind==='fish'?2.5*state.perception.light:3.4;
      if(animal.resting||pose.y>.55||gap<1.25||gap>range) continue;
      const fraction=(gap-.95)/gap;
      const to={x:state.x+(pose.x-state.x)*fraction,z:state.z+(pose.z-state.z)*fraction};
      if(walkable(to.x,to.z,obstacles,water)) {
        const friend=state.social?.friends[animalIndex];
        if(state.time-(friend?.last??-Infinity)<45) continue;
        const meetings=friend?.meetings??0;
        candidates.push({kind:'investigate',animalIndex,to,score:45+state.curiosity*.25-gap*3+
          (meetings===0?8:0)+(isTrustedFriend(friend)&&state.social.company<45?12:0)+(100-(state.social?.company??55))*.11});
      }
    }
  }
  const priority=task=>servesNeed(task.kind,urgentNeed)?150:0;
  candidates.sort((a,b)=>(b.score+priority(b))-(a.score+priority(a)));
  const exploration=[];
  for(let attempt=0;attempt<4;attempt++) {
    const to={x:random(state)*25-12.5,z:random(state)*25-12.5};
    exploration.push({kind:'explore',to,knownTrail:hasOwnTrail(state,to)});
  }
  if(active) {
    const trail=(state.traces??[]).find(trace=>state.time-trace.time>18&&state.time-trace.time<150&&
      distance(state,{x:Number(trace.cell.split(':')[0])+.5,z:Number(trace.cell.split(':')[1])+.5})>2);
    if(trail) {
      const [x,z]=trail.cell.split(':').map(Number);
      candidates.push({kind:'patrol',to:{x:x+.5,z:z+.5}});
    }
  }
  exploration.sort((a,b)=>novelty(state,b.to)-novelty(state,a.to)||
    (state.perception.ownTrail?Number(a.knownTrail)-Number(b.knownTrail):0));
  candidates.push(...exploration);
  for(const c of candidates) {
    const path=route(grid,state,c.to);
    if(path && distance(path.at(-1),c.to)<.8)
      return {...c,path,index:0,needAtSelection:urgentNeed};
  }
  return null;
}

function finish(state,task,buildings,summary) {
  if(task.kind==='research') {
    const pending=state.research?.pending;
    if(pending&&pending.topic===task.topic&&!pending.atComputer) {
      pending.atComputer=true;
      state.angle=0;
      addThought(state,pending.question,{place:key(home)});
      state.activity={kind:'reading',until:state.time+4};
      state.action='Pesquisando na toca';
    } else state.activity=null;
    return;
  }
  const existing=task.id && buildings.find(b=>key(b)===task.id);
  if(task.kind==='field-study') {
    const result=finishInvestigation(state,state,state);
    if(!result) cancelInvestigation(state);
    if(result?.discovery) {
      const episode=result.episode;
      noticeFieldStudy(state,episode);
      const message=`Conferi ${episode.place}. ${episode.result}`;
      addThought(state,message,episode);
      record(state,message,'aprendizado',summary,{
        question:`Será que encontro o mesmo em outro ponto, longe de ${episode.place}?`});
    }
    state.activity=null;
    return;
  }
  if(task.kind==='shelter') {
    state.activity=null;
    if(!state.perception.rain||(task.b.type==='toca'&&!existing)) return;
    const {index}=task.b;
    const canopyScale=index===2?1.48:.88+(index%3)*.16;
    // shortcut: a copa tem cobertura circular aproximada, até a simulação usar a geometria do cenário.
    const shelterRadius=1.06*canopyScale*(state.perception.rainStrength==='forte'?.68:1);
    const dry=task.b.type==='toca'||shelterRadius>=distance(state,{x:task.b.x-1,z:task.b.z});
    const outcome=dry?'seco':'molhado';
    const previous=state.memoryGraph?.[task.id]?.find(edge=>edge.intention==='shelter');
    remember(state,task.id,outcome,{intention:'shelter',weather:'chuva',rainStrength:state.perception.rainStrength});
    const message=observeShelter(state,task.id,task.b.type,task.b.name,outcome,previous);
    if(message) {
      if(task.b.type==='copa') {
        const canopy=state.reflections.rain.branches.find(branch=>branch.kind==='copa');
        noticeCanopy(state,canopy.observations[0]);
      }
      addThought(state,message,{place:task.id,outcome});
      record(state,message,'reflexão',summary);
    }
    state.shelterAfter=state.time+(dry?60:20);
    if(dry) {
      state.activity={kind:'rest',until:state.time+16};
      state.action='Descansando';
    }
    return;
  }
  if(task.kind==='eat'||task.kind==='sleep') {
    if(!existing) {
      delete state.memory[task.id];
      if(state.memoryGraph) delete state.memoryGraph[task.id];
      if(state.fruitModels) delete state.fruitModels[task.id];
      record(state,`Procurei por ${task.b.name}, mas o lugar mudou.`);
    } else {
      const prediction=task.reason?.prediction;
      const empty=task.kind==='eat'&&(state.stores[task.id]??0)>state.time;
      if(task.kind==='eat') {
        const found=!empty;
        const tip=task.reason?.tip;
        if(tip) {
          const age=state.time-tip.seen;
          remember(state,`pistas:${tip.from}`,found?'confirmada':'desatualizada',
            {intention:'check-tip',place:task.id,seen:tip.seen,age});
          const message=found?`A pista do pássaro me levou a frutas em ${existing.name}.`:
            `Quando cheguei a ${existing.name}, já não havia frutas. A pista pode ter envelhecido no caminho.`;
          addThought(state,message,{place:task.id,companion:tip.from,found,age});
          record(state,message,'aprendizado',summary,{
            question:`Quanto tempo uma pista de frutas em ${existing.name} continua valendo?`});
        }
        if(tip&&state.foodTips?.[task.id]?.seen===tip.seen&&state.foodTips[task.id].from===tip.from) {
          delete state.foodTips[task.id];
        }
        learnFruit(state,task.id,found);
        reflectOnVisit(state,task,existing.name,found);
        noticeFruitComparison(state,task.id,existing.name,found);
      }
      if(empty) {
        remember(state,task.id,'vazia',{intention:'eat',expected:task.reason?.evidence?.outcome,prediction});
        record(state,`Não achei frutas em ${existing.name}. Vou procurar em outro lugar.`,'horta vazia',summary);
        state.activity=null;
        return;
      }
      remember(state,task.id,task.kind==='eat'?'frutas':'descanso',
        {intention:task.kind,expected:task.reason?.evidence?.outcome,prediction});
      const learned=++state.memory[task.id].uses===1;
      if(learned) {
        const purpose=task.kind==='eat'?'encontrar frutas':'dormir';
        const question=task.kind==='eat'?`Em que horas encontro mais frutas em ${existing.name}?`:
          `Vou conseguir descansar em ${existing.name} mesmo quando estiver chovendo?`;
        record(state,`Aprendi onde posso ${purpose}: ${existing.name}.`,'aprendizado',summary,{question});
      }
      if(task.kind==='eat') {
        state.hunger=8;
        state.stores[task.id]=state.time+(existing.regrowsIn??105);
        record(state,'Comi frutas no local: '+existing.name+'.','refeição',summary);
        if(summary) summary.meals++;
        state.activity={kind:'chew',until:state.time+1.5};
        state.action='Comendo';
        return;
      }
      state.activity={kind:'asleep'};
      state.action='Dormindo';
      record(state,'Comecei a dormir no local: '+existing.name+'.','sono',summary);
      if(summary) summary.naps++;
      return;
    }
  } else if(task.kind==='stalk'&&state.rustle?.until===task.cue?.until&&state.time<task.cue.until) {
    state.activity={kind:'pounce',cue:task.cue,id:task.id,until:state.time+.65};
    state.action='Dando um bote';
    return;
  } else if(task.kind==='shade') {
    state.activity={kind:'rest',until:state.time+8};
    state.restAfter=state.time+(state.suzanoClock?360:45);
    state.action='Descansando';
    return;
  } else if(task.kind==='shore') {
    if(!state.shore) record(state,'Descobri a margem do lago. A água faz um barulho baixinho.','lugar',summary);
    const question=task.reason?.question;
    if(!question) remember(state,shoreId,'água',{intention:'shore'});
    state.shore={visits:(state.shore?.visits??0)+1,next:state.time+85};
    state.activity={kind:'linger',until:state.time+4,question};
    state.action='Observando o lago';
    return;
  } else if(task.kind==='sniff') {
    state.seeds++;
    state.seedReady[task.id]=state.time+300;
    record(state,seedDiscovery,'semente',summary);
    if(summary) summary.seeds++;
    state.activity={kind:'sniffing',until:state.time+2};
    return;
  } else if(task.kind==='greet') {
    state.greetAfter=state.time+24;
    delete state.callTarget;
    state.activity={kind:'greeting',until:state.time+2};
    state.action='Cumprimentando você';
    record(state,'Cheguei perto de você para dar oi.');
    return;
  }
  state.activity=null;
}

const encounterNotes={
  frog:'Parei perto do sapinho e acompanhei seus movimentos na beira do lago.',
  bird:'Parei perto de um pássaro pousado e fiquei olhando por um instante.',
  fish:'Na margem do lago, parei para acompanhar um peixe nadando perto de mim.',
  mouse:'Parei perto do rato-do-mato e observei como ele se move entre o capim e as raízes.',
  squirrel:'Acompanhei um caxinguelê que desceu das árvores.',
  opossum:'Encontrei um gambá caminhando devagar perto do capim.'
};

function contactPose(state,animal,water,interested=false) {
  if(!water&&faunaNeedsWater(animal.kind)) return null;
  if(animal.resting) return null;
  const pose=faunaPose(animal,state.time);
  const heard=interested&&animal.kind!=='fish'&&pose.y<=.5&&distance(state,pose)<=1.25;
  const perched=animal.kind==='bird'&&!pose.moving&&animal.to?.sheltered&&distance(state,pose)<=2;
  const nearbyMammal=mammals[animal.kind]&&pose.y<.45&&distance(state,pose)<=1.8;
  return animalCue(state,pose)||heard||perched||nearbyMammal?pose:null;
}

function observeFauna(state,water,preferred) {
  const interested=preferred!==undefined;
  if(!interested&&state.time<(state.observeAfter??0)) return false;
  for(const [index,animal] of state.animals.entries()) {
    if(interested&&index!==preferred) continue;
    if(state.time-(state.social.friends[index]?.last??-Infinity)<45) continue;
    const pose=contactPose(state,animal,water,interested);
    if(!pose) continue;
    state.angle=Math.atan2(pose.x-state.x,pose.z-state.z);
    state.action='Observando a clareira';
    state.activity={kind:'observe',animalIndex:index,interested,until:state.time+1.5};
    state.observeAfter=state.time+45;
    if(!interested) addThought(state,'Vi algo se mexer perto de mim. Vou parar e olhar melhor.',
      {phase:state.perception.phase,sense:'visão'});
    return true;
  }
  return false;
}

export function addThought(state,message,reason) {
  state.thoughts??=[];
  if(state.thoughts.some(thought=>thought.message===message)) return;
  state.thoughts=[{time:state.time,message,reason},...state.thoughts].slice(0,10);
}

const phaseLabel={amanhecer:'ao amanhecer',dia:'durante o dia',
  entardecer:'ao entardecer',noite:'à noite'};

function reflectOnVisit(state,task,name,found) {
  const phase=state.perception.phase;
  const {recent,disrupted}=fruitPattern(state,task.id,phase);
  const when=phaseLabel[phase];
  const prediction=task.reason?.prediction;
  const reason={place:task.id,phase,found,prediction,visits:recent.map(visit=>visit.time)};
  if(!found&&recent.length===2&&recent.every(visit=>visit.outcome==='frutas')) {
    addThought(state,`Eu tinha encontrado fruta em ${name} ${when} nas duas últimas visitas. Hoje estava vazia. Será que o horário mudou?`,reason);
  } else if(found&&recent[0]?.outcome==='frutas'&&recent[1]?.outcome!=='frutas') {
    const message=disrupted?
      `Já encontrei fruta em ${name} ${when} duas vezes seguidas. Vou dar preferência a esse horário.`:
      `Encontrei fruta em ${name} ${when} em duas visitas seguidas. Quero voltar nesse horário.`;
    addThought(state,message,reason);
  } else if(prediction?.visits>=6&&prediction.phase===phase&&
    (found?prediction.probability<.3:prediction.probability>.7)) {
    addThought(state,found?`Achei fruta em ${name} ${when}. Pensei que estaria vazia.`:
      `Eu esperava encontrar fruta em ${name} ${when}, mas estava vazia.`,reason);
  }
}

const impressions={
  árvores:['Senti o cheiro de uma árvore grande. Será que as outras têm o mesmo cheiro?',
    'Já encontrei árvores em lugares diferentes. Vou procurar o que muda de uma para outra.'],
  grama:['Senti grama nas patas. Como será o chão perto da água?',
    'A grama aparece em mais de um canto. Será que gosto mais dela perto da sombra?'],
  água:['Percebi a água perto de mim. Quero descobrir até onde ela vai.',
    'Percebi a água de mais de um lugar. Posso olhar de outro ponto da margem.'],
  amanhecer:['Está clareando. O que será que se mexe primeiro na floresta?'],
  entardecer:['A luz está baixando. Será que encontro os mesmos bichinhos quando escurecer?'],
  noite:['A clareira escureceu. Quero descobrir que sons consigo ouvir agora.']
};

function reflectOnWorld(state,water) {
  const findings=learnSurroundings(state,'fox',state,state.perception,water,state.time);
  for(const {cue,places} of findings) {
    const message=impressions[cue]?.[places-1];
    if(message) addThought(state,message,{cue,phase:state.perception.phase,places});
  }
}

function think(state,task,water) {
  const evidence=task.reason?.evidence;
  const empty=task.reason?.reconsidered?.name;
  const test=task.reason?.test;
  // Repeating a routine doesn't produce a new observation.
  if((task.kind==='sleep'&&evidence)||(task.kind==='shore'&&evidence?.outcome==='água'&&!task.reason?.question&&!task.reason?.wantsCompany)) return;
  const ideas={
    research:()=>'Quero levar minha pergunta para o computador da toca.',
    eat:()=>task.reason?.tip?'O pássaro viu frutas em '+task.b.name+'. Vou conferir se ainda tem.':
      empty?`Encontrei ${empty} sem frutas há pouco. Vou tentar outro lugar: ${task.b.name}.`:
      test?`Da última vez, ${task.b.name} estava sem fruta ${phaseLabel[test.phase]}. Vou conferir ${phaseLabel[task.reason.prediction.phase]}.`:
      'Estou com fome. Vou procurar frutas.',
    'scout-den':()=> 'Senti cheiro de terra fresca perto das pedras. Vou ver se encontro uma passagem.',
    sleep:()=>`Estou cansada. Vou procurar abrigo no local: ${task.b.name}.`,
    shore:()=>task.reason?.wantsCompany?'Estou com vontade de companhia. Vou ver se encontro alguém que conheço na margem.':
      task.reason?.question?
      `Ouvi a água ${phaseLabel[task.reason.question.previousPhase]}. Será que consigo ouvi-la ${phaseLabel[task.reason.question.phase]} também? Vou até a margem.`:
      evidence?.outcome==='encontro'?`Lembro de ter observado um bichinho na margem nesse período (${task.reason.phase}). Vou olhar de novo.`:
      evidence||state.shore?'Lembro do barulho da água. Vou voltar à margem do lago.':
      'Quero descobrir de onde vem esse barulho de água.',
    sniff:()=> 'Senti um cheiro diferente. Vou investigar de onde vem.',
    shade:()=> 'Ainda está claro. Vou descansar num canto protegido pelas árvores.',
    shelter:()=>evidence?.outcome==='seco'?`Já fiquei seca neste abrigo: ${task.b.name}. Vou voltar para lá.`:
      `Será que as gotas chegam até este ponto? Vou conferir: ${task.b.name}.`,
    patrol:()=> 'A luz baixou. Vou conferir uma trilha por onde já passei.',
    stalk:()=>Number.isInteger(task.cue?.prey)?'Vi um rato-do-mato no capim. Vou seguir o rastro devagar.':
      'Algo mexeu no capim. Vou escutar e me aproximar devagar.',
    investigate:()=> 'Percebi movimento por perto. Quero chegar devagar e descobrir quem está ali.',
    'field-study':()=>`${task.study.question} ${task.study.intention}`,
    greet:()=> 'Vi companhia por perto. Vou chegar mais perto.',
    explore:()=>state.perception.ownTrail&&!task.knownTrail?'Reconheço meu cheiro aqui. Vou farejar outro canto.':
      state.perception.phase==='noite'?'Está escuro. Vou farejar o caminho enquanto exploro.':
      water && state.shore?'Já conheço a margem. Agora quero explorar outro canto.':
      'Quero conhecer melhor a clareira. Vou explorar outro canto.'
  };
  const message=ideas[task.kind]();
  if(message) addThought(state,message,task.study??task.reason??{phase:state.perception.phase,ownTrail:state.perception.ownTrail});
}

const labels={research:'Indo pesquisar na toca',eat:'Procurando frutas',sleep:'Procurando abrigo',explore:'Explorando',
  shade:'Procurando sombra',shelter:'Investigando um abrigo',patrol:'Patrulhando a clareira',stalk:'Espreitando no capim',
  greet:'Indo te cumprimentar',investigate:'Investigando um movimento',sniff:'Farejando',shore:'Indo à margem do lago',
  'field-study':'Investigando a água','scout-den':'Farejando'};
export function tick(state,player=null,summary=null,timestamp) {
  state.time+=stepSeconds;
  const buildings=worldBuildings(state);
  let grid=grids.get(state);
  const layout=buildings.map(key).join('|');
  if(!grid || grid.layout!==layout) {
    if(grid && state.activity?.path) state.activity=null;
    const water=hasPond(buildings);
    if(water && state.activity?.path?.some(p=>inPond(p.x,p.z))) state.activity=null;
    grid={layout,cells:makeGrid(buildings),water};
    grids.set(state,grid);
  }
  state.animals??=newFauna(state.time,state.rng);
  state.perception=perceive(state,grid.water,timestamp);
  const context=meetingContext(state);
  stepFauna(state.animals,state.time,state,grid.water,buildings,context);
  socializeFauna(state.animals,state.time,grid.water);
  noticeFood(state.animals,buildings,state.stores,state.time);
  state.social??={company:55,friends:{}};
  state.social.company=Math.max(0,state.social.company-.045);
  if(state.time%4===0) {
    for(const animal of state.animals) {
      if(grid.water||!faunaNeedsWater(animal.kind)) {
        learnSurroundings(animal,animal.kind,faunaPose(animal,state.time),state.perception,grid.water,state.time);
      }
    }
  }
  const active=['entardecer','noite'].includes(state.perception.phase);
  if(state.rustle?.until<=state.time) delete state.rustle;
  if(active&&isHungry(state)&&!state.rustle&&state.time>=(state.rustleAfter??0)) {
    state.rustleAfter=state.time+38;
    const nearby=seedSpots.filter(([x,z])=>distance(state,{x,z})<=6&&walkable(x,z,buildings,grid.water));
    const mouse=state.animals.findIndex(animal=>animal.kind==='mouse'&&!animal.resting);
    const prey=mouse>=0?faunaPose(state.animals[mouse],state.time):null;
    if(prey&&state.hunger<urgentHunger&&state.time>=(state.huntAfter??0)&&distance(state,prey)>1&&distance(state,prey)<=5.5&&
        walkable(prey.x,prey.z,buildings,grid.water)) {
      state.rustle={x:prey.x,z:prey.z,until:state.time+12,prey:mouse};
      state.huntAfter=state.time+180;
    } else if(nearby.length) {
      const [x,z]=nearby[Math.floor(random(state)*nearby.length)];
      state.rustle={x,z,until:state.time+18,fruit:random(state)<.38};
    }
  }
  let task=state.activity;
  if(task?.b?.type==='toca'&&buildings.some(place=>
    place.type==='birdhouse'&&place.x===task.b.x&&place.z===task.b.z)) state.activity=task=null;
  if(task?.kind==='shelter'&&!state.perception.rain) state.activity=task=null;
  const needs=needsAfterStep(state,task?.kind,stepSeconds,Number.isFinite(timestamp));
  state.hunger=needs.hunger;
  state.energy=needs.energy;
  if(state.callTarget&&(state.callTarget.until<=state.time||state.hunger>=75||state.energy<=30)) delete state.callTarget;
  player??=state.callTarget;
  if(needs.asleep) return;
  if(task?.kind==='asleep'||isFoodSearch(task?.kind)&&
      (!isHungry(state)||Number.isInteger(task.cue?.prey)&&state.hunger>=urgentHunger)) state.activity=task=null;
  if(state.time%4===0) reflectOnWorld(state,grid.water);
  if(state.perception.ownTrail) noticeTrail(state);
  if(state.perception.rain) {
    if(!state.reflections?.rain) {
      const reflection=rainQuestion(state);
      addThought(state,reflection.question,{sense:'chuva',phase:state.perception.phase});
    }
    noticeResearch(state,'rain');
  }
  if(state.time%30===0) {
    const idea=wonder(state);
    if(idea) addThought(state,idea.from?`Lendo sobre ${idea.from}, fiquei curiosa: ${idea.question}`:
      `Fiquei curiosa: ${idea.question}`,{sense:'curiosidade'});
  }
  if(state.perception.rain&&!state.rainExperience) {
    state.rainExperience={time:state.time,phase:state.perception.phase};
    const thought='O céu está pingando! Será que encontro um canto onde as gotas não chegam?';
    addThought(state,thought,{sense:'chuva',phase:state.perception.phase});
    record(state,'Percebi a chuva pela primeira vez e fiquei curiosa com os abrigos da clareira.','clima',summary);
  }
  if(state.perception.rain&&distance(state,home)>2) {
    const result=state.research?.findings.find(finding=>finding.topic==='rain'&&!finding.observed);
    if(result) result.observed='Vi gotas caindo na clareira depois da pesquisa.';
  }
  rememberStep(state);
  const urgent=state.hunger>=urgentHunger||state.energy<=urgentFatigue;
  const urgentNeed=urgent?(state.hunger>=urgentHunger&&(state.energy>urgentFatigue||state.hunger>=95)?'eat':'sleep'):null;
  if(task?.kind==='rest'&&task.until>state.time&&!urgent&&state.energy<76) {
    state.energy=Math.min(76,state.energy+(Number.isFinite(timestamp)?.06:.30));
  }
  if(task?.kind==='stalk'&&state.rustle?.until!==task.cue?.until) {
    addThought(state,'O capim parou de mexer. Perdi a pista e vou seguir meu caminho.',{outcome:'pista perdida'});
    state.activity=task=null;
  }
  if(task?.kind==='pounce') {
    if(state.time<task.until) return;
    const cue=state.rustle;
    if(cue?.until===task.cue.until) {
      if(Number.isInteger(cue.prey)&&state.animals[cue.prey]?.kind==='mouse') {
        const mouse=state.animals[cue.prey];
        const close=distance(state,faunaPose(mouse,state.time))<=2;
        if(close) {
          mouse.fleeUntil=state.time+5;
          mouse.next=Math.min(mouse.next,state.time);
        }
        const outcome=close?'rato-do-mato escapou':'rastro perdido';
        const message=close?'Tentei um bote, mas o rato-do-mato disparou pelo capim.':
          'Quando dei o bote, o rato-do-mato já tinha saído dali.';
        remember(state,task.id,outcome,{intention:'espreitar',companion:cue.prey});
        addThought(state,message,{outcome});
        record(state,message,'caça',summary);
        delete state.rustle;
        state.activity=null;
        return;
      }
      const outcome=cue.fruit?'fruta caída':'folha';
      remember(state,task.id,outcome,{intention:'investigar o capim'});
      delete state.rustle;
      if(cue.fruit) {
        state.hunger=clamp(state.hunger-28);
        if(summary) summary.meals++;
        record(state,'Encontrei e comi uma fruta caída no capim.','refeição',summary);
        addThought(state,'Era uma fruta caída no capim! Vale a pena farejar aqui de novo.',{place:task.id,outcome});
        state.activity={kind:'chew',until:state.time+1.5};
        state.action='Comendo';
        return;
      }
      addThought(state,'Era uma folha. O capim pode se mexer mesmo sem ter um bichinho ali.',{place:task.id,outcome});
    }
    state.activity=task=null;
  }
  if(task?.kind==='observe') {
    const animal=state.animals[task.animalIndex];
    const pose=!urgent&&animal&&contactPose(state,animal,grid.water,task.interested);
    if(pose) {
      state.angle=Math.atan2(pose.x-state.x,pose.z-state.z);
      if(state.time<task.until) return;
      const place=distance(state,{x:2,z:4})<=2?shoreId:`clareira:${Math.round(state.x/3)}:${Math.round(state.z/3)}`;
      remember(state,place,'encontro',{animal:animal.kind,companion:task.animalIndex,intention:'observe',sense:'visão'});
      addThought(state,encounterNotes[animal.kind],{phase:state.perception.phase,place,sense:'visão'});
      record(state,encounterNotes[animal.kind],'encontro',summary);
      noticeResearch(state,animal.kind);
      const result=state.research?.findings.find(finding=>finding.topic===animal.kind&&!finding.observed);
      if(result) result.observed=encounterNotes[animal.kind];
      const previousMeeting=state.social.friends[task.animalIndex]?.last;
      const becameFriends=shareCompany(state,task.animalIndex,place);
      if(previousMeeting!==state.social.friends[task.animalIndex].last) rememberMeeting(animal,pose,context,state.time);
      // A browser may have the previous social module cached during a Pages deployment.
      const conversation=(social.talkToFoxWithTurns??talkToFox)(state,task.animalIndex);
      if(conversation) {
        noticeResearchConversation(state,conversation,task.animalIndex,state.time);
        const message=conversation.message??conversation;
        if(conversation.topic==='field-discovery') {
          if(faunaNeedsWater(animal.kind)) state.lastWaterStory=state.time;
          else if(animal.kind==='bird') hearShelterObservation(state,state.social.friends[task.animalIndex].name??'Um pássaro',animal.investigation?.discovery);
          addThought(state,conversation.turns[1].text,{place,companion:task.animalIndex,heard:conversation.turns[0].text});
        } else if(['study-comparison','study-follow-up'].includes(conversation.topic)) {
          if(faunaNeedsWater(animal.kind)) state.lastWaterStory=state.time;
          addThought(state,`${conversation.turns[0].speaker} voltou ao lugar que observou. Quero comparar o que vi com o que me contou.`,
            {place,companion:task.animalIndex,heard:conversation.turns.at(-1).text});
        } else if(conversation.topic==='shared-doubt') {
          const {speaker,text:question}=conversation.turns[0];
          if(faunaNeedsWater(animal.kind)) state.lastWaterStory=state.time;
          addThought(state,`${speaker} me contou uma dúvida. ${question} Quero lembrar disso quando voltar por aqui.`,
            {place,companion:task.animalIndex,heard:question});
        } else addThought(state,message,{place,companion:task.animalIndex});
        record(state,message,'conversa',summary,
          {at:timestamp,turns:conversation.turns,companion:task.animalIndex,topic:conversation.topic,
            sharedQuestion:conversation.sharedQuestion});
      }
      if(becameFriends) {
        const name=state.social.friends[task.animalIndex].name;
        const message=`Passei um tempo com ${name??friendName(animal)} em vários encontros. Agora me sinto em casa com essa companhia.`;
        addThought(state,message,{place,companion:task.animalIndex});
        record(state,message,'companhia',summary);
      }
    }
    state.activity=task=null;
  }
  if(task?.kind==='linger'&&task.question) {
    const {phase}=task.question;
    if(!urgent&&grid.water&&state.perception.phase===phase) {
      if(state.time<task.until) return;
      const heard=state.perception.hearsWater;
      const outcome=heard?'água':'escuta sem água';
      noticeListeningComparison(state,phase,heard);
      remember(state,shoreId,outcome,{intention:'investigar',question:task.question});
      state.shoreChecks??={};
      state.shoreChecks[phase]={time:state.time,outcome};
      addThought(state,heard?
        `Parei na margem e ouvi a água ${phaseLabel[phase]} também. Quero comparar com outros horários.`:
        `Fiquei escutando na margem ${phaseLabel[phase]}, mas dessa vez não ouvi a água.`,
        {place:shoreId,phase,outcome,question:task.question});
    }
    state.activity=task=null;
  }
  if(task?.until>state.time && !urgent && task.kind!=='linger') return;
  if(!state.callTarget && !urgent && state.hunger<68 && state.energy>30 &&
    (task?.kind==='investigate'?observeFauna(state,grid.water,task.animalIndex):
      !['eat','sleep','stalk','shelter','field-study','research'].includes(task?.kind)&&observeFauna(state,grid.water))) return;
  if(task?.until>state.time && !urgent) return;
  if(!task?.path || (urgent && task.needAtSelection!==urgentNeed && !servesNeed(task.kind,urgentNeed)) ||
    (task.kind==='greet' && (!player || distance(player,task.to)>2))) task=null;
  if(task?.kind!=='field-study') cancelInvestigation(state);
  discover(state,buildings,summary);
  if(!task) {
    task=choose(state,player,grid.cells,grid.water,urgentNeed);
    if(task) {
      if(task.study) startInvestigation(state,task.study,state.time);
      think(state,task,grid.water);
      if(task.kind==='investigate') state.seekAnimalAfter=state.time+25;
      if(['sniff','stalk'].includes(task.kind)&&!urgent) task.alertUntil=state.time+1.5;
    }
  }
  state.activity=task;
  const running=task?.kind==='eat'&&state.hunger>=urgentHunger;
  state.action=running?'Correndo para buscar frutas':task?labels[task.kind]:'Descansando';
  if(!task) return;
  if(task.alertUntil>state.time&&!urgent) {
    state.angle=Math.atan2(task.to.x-state.x,task.to.z-state.z);
    state.action='Em alerta';
    return;
  }
  if(task.kind==='greet' && distance(state,player)<=1.45) {
    state.angle=Math.atan2(player.x-state.x,player.z-state.z);
    finish(state,task,buildings,summary);
    return;
  }
  while(task.index<task.path.length && distance(state,task.path[task.index])<.06) task.index++;
  const target=task.path[task.index];
  if(!target) {
    if(task.kind==='greet' && distance(state,player)>1.8) state.activity=null;
    else finish(state,task,buildings,summary);
    return;
  }
  const remaining=distance(state,target), fraction=Math.min(1,(running?.72:task.kind==='stalk'?.24:.47)/remaining);
  const dx=target.x-state.x,dz=target.z-state.z;
  state.angle=Math.atan2(dx,dz);
  state.x+=dx*fraction;
  state.z+=dz*fraction;
}

export function advance(state,now,player=null,summary=null) {
  const interval=stepSeconds*1000;
  const elapsed=Math.floor((now-state.savedAt)/interval);
  const steps=Math.max(0,Math.min(172800,elapsed));
  for(let index=0;index<steps;index++) tick(state,player,summary,state.suzanoClock?Math.max(state.savedAt,now-steps*interval)+(index+1)*interval:undefined);
  if(elapsed>172800||now<state.savedAt) state.savedAt=now;
  else state.savedAt+=steps*interval;
  return steps*stepSeconds;
}
