import {clearMammalTrail,faunaNeedsWater,mammalKinds,mammals,mammalSites} from './mammals.mjs';
import {decisionInputs} from './fauna-learning.mjs';
import {birdPerch} from './cabin-life.mjs';
import {novelty} from './development.mjs';
import {estimate,newModel,train} from './forecast.mjs';
import {beginMeetingWait,continueMeetingWait,expectedMeeting} from './meeting-memory.mjs';
import {cancelInvestigation,finishInvestigation,planInvestigation,startInvestigation} from './investigation.mjs';
import {distance,inPond,pond,walkable} from './navigation.mjs';

const leaf={x:2.65,y:.071,z:3.42};
const perches=[
  {x:2.18,y:.26,z:4.65},
  {x:-3.4,y:.20,z:2.35},
  {x:4.75,y:.27,z:-1.15},
  {x:6.4,y:.22,z:4.9}
];
const pointInLake=angle=>({x:pond.x+Math.cos(angle)*1.4,y:.055,z:pond.z+Math.sin(angle)*.97});

export function newFauna(time,seed) {
  const animal=(kind,point,index,next)=>({kind,seed:(seed^Math.imul(index+1,0x9e3779b1))>>>0,
    from:point,to:point,start:time,arrive:time,next:time+next,angle:kind==='frog'?-2.25:0});
  return [
    animal('frog',leaf,0,5),
    ...[0,1,2].map((index)=>animal('bird',perches[index],index+1,3+index*4)),
    ...[0,1,2].map(index=>animal('fish',pointInLake(index*2.1),index+4,index)),
    ...mammalKinds.map((kind,index)=>animal(kind,mammals[kind].sites[0],index+7,4+index*3))
  ];
}

export function restoreFauna(animals,time,seed) {
  if(!animals) return newFauna(time,seed);
  const missing=mammalKinds.filter(kind=>!animals.some(animal=>animal.kind===kind));
  if(!missing.length) return animals;
  const newcomers=newFauna(time,seed).filter(animal=>missing.includes(animal.kind));
  return [...animals,...newcomers];
}

function random(animal) {
  animal.seed=(Math.imul(animal.seed,1664525)+1013904223)>>>0;
  return animal.seed/4294967296;
}

function lakePoint(angle,radius,y) {
  return {x:pond.x+Math.cos(angle)*pond.rx*radius,y,z:pond.z+Math.sin(angle)*pond.rz*radius};
}

function familiarCompany(animal,point,animals,time,fox) {
  const nearFox=distance(point,fox);
  if(animal.acquaintances?.fox?.visits>=3&&nearFox>=.9&&nearFox<=1.6&&
    ['Investigando um movimento','Observando a clareira'].includes(fox.action)) return true;
  return animals.some((other,id)=>other!==animal&&
    animal.acquaintances?.[id]?.visits>=2&&distance(point,faunaPose(other,time))<1);
}

function closeDecision(animal,time,animals,startled,fox) {
  const decision=animal.pendingDecision;
  if(!decision) return;
  const company=familiarCompany(animal,animal.to,animals,time,fox);
  const payoff=startled?0:decision.rest?
    ((animal.energy??1)>decision.inputs[2] ? .9 : .55):
    (company ? .95 : .65);
  train(animal.model,decision.inputs,payoff);
  delete animal.pendingDecision;
}

function pickDestination(animal,fox,buildings,startled,animals,time,water) {
  const {kind,to,recent=[]}=animal;
  let best;
  const houses=kind==='bird'?buildings.filter(place=>place.type==='birdhouse'):[];
  const mammal=mammals[kind];
  const landmarks=mammal?mammalSites(kind,to,buildings,water):[];
  for(let i=0;i<9;i++) {
    const angle=random(animal)*Math.PI*2;
    let point;
    if(kind==='fish') {
      point=lakePoint(angle,.16+random(animal)*.71,.044+random(animal)*.019);
    } else if(kind==='frog') {
      const habitat=random(animal);
      point=i===0?leaf:habitat<.32?lakePoint(angle,.55+random(animal)*.28,.045):
        lakePoint(angle,1.22+random(animal)*.31,0);
    } else if(mammal) {
      const range=.8+random(animal)*3.6;
      point=landmarks[i]??{x:to.x+Math.cos(angle)*range,y:.02,z:to.z+Math.sin(angle)*range};
      if(startled&&kind==='squirrel'&&point.sheltered) point={...point,y:1.6};
      if(!clearMammalTrail(to,point,buildings,water)) continue;
    } else {
      const range=1.6+random(animal)*7;
      point={x:to.x+Math.cos(angle)*range,y:.02,z:to.z+Math.sin(angle)*range};
      if(i===0) point=perches[Math.floor(random(animal)*perches.length)];
      if(houses[i-1]) point={...birdPerch(houses[i-1]),sheltered:true};
    }
    const gap=distance(point,to);
    if(gap<.38||kind==='frog'&&gap>2.65) continue;
    if(kind!=='fish'&&point.y<1&&!inPond(point.x,point.z)&&!walkable(point.x,point.z,buildings,true)) continue;
    if((mammal||kind==='bird')&&inPond(point.x,point.z)) continue;
    const safe=distance(point,fox);
    if(startled&&safe<=distance(to,fox)) continue;
    const familiar=recent.some(visited=>distance(point,visited)<.65);
    const company=familiarCompany(animal,point,animals,time,fox);
    const inputs=decisionInputs(animal,point,fox,company,false);
    const learned=startled?0:(estimate(animal.model,inputs)-.5)*2.5;
    const score=random(animal)*2+learned+(startled?0:novelty(animal,point)*.7)+(!startled&&company?.8:0)-Number(familiar)*1.25+
      (startled?Math.min(safe,4):Math.min(safe,2)*.25);
    const lessons=new Set((animal.lessons??[]).map(item=>item.topic));
    const perch=point.sheltered&&!startled;
    // O que aprendeu com a raposinha: pássaros buscam a casa (ninho), ainda mais na chuva;
    // o sapinho que aprendeu sobre a água prefere ficar nela.
    const taught=(perch&&lessons.has('bird')?.6:0)+(perch&&lessons.has('rain')&&fox.perception?.rain?1.5:0)+
      (kind==='frog'&&lessons.has('frog')&&point.y>0?.5:0);
    const preferred=score+taught+(perch?1.1+(1-(animal.energy??1))*2:0)+
      (mammal&&startled&&point.sheltered?2:0);
    if(!best||preferred>best.score) best={point,score:preferred,inputs};
  }
  return best;
}

export function stepFauna(animals,time,fox,water,buildings=[],context) {
  for(const animal of animals) {
    const {kind,to}=animal;
    if(!water&&faunaNeedsWater(kind)) {
      if(context) cancelInvestigation(animal);
      continue;
    }
    if(time<animal.arrive) continue;
    const mammal=mammals[kind];
    const familiar=animal.acquaintances?.fox?.visits??0;
    const startled=time<(animal.fleeUntil??0)||fox.action!=='Dormindo'&&distance(to,fox)<
      (kind==='bird'?1.45:kind==='frog'?1.05:1.25)*(familiar>=3||['Investigando um movimento','Observando a clareira'].includes(fox.action)? .5 : 1);
    if(mammal) animal.resting=Boolean(fox.perception?.phase&&!mammal.phases.includes(fox.perception.phase)&&!startled);
    if(context&&animal.investigation?.pending) {
      if(startled) cancelInvestigation(animal);
      else finishInvestigation(animal,to,fox);
    }
    if(continueMeetingWait(animal,context,time,startled)) continue;
    if(time<animal.next&&!startled) continue;
    animal.model??=newModel();
    closeDecision(animal,time,animals,startled,fox);
    const energy=animal.energy??1;
    const restInputs=decisionInputs(animal,to,fox,familiarCompany(animal,to,animals,time,fox),true);
    const restChance=Math.max(.08,Math.min(.65,.19+(estimate(animal.model,restInputs)-.5)*.45));
    const willRest=animal.resting||!startled&&(energy<.25||random(animal)<restChance);
    const meeting=!willRest&&!startled&&energy>=.45&&familiar>=2?
      expectedMeeting(animal,context,time,point=>mammal?clearMammalTrail(to,point,buildings,water):kind==='fish'?inPond(point.x,point.z):
        (kind!=='frog'||distance(point,to)<=2.65)&&
        (kind==='frog'&&inPond(point.x,point.z)||walkable(point.x,point.z,buildings,water))):null;
    const study=context&&!meeting&&!willRest&&!startled&&energy>=.4?
      planInvestigation(animal,kind,to,fox,water,buildings):null;
    const choice=meeting?{point:meeting.point,inputs:decisionInputs(animal,meeting.point,fox,true,false)}:
      study?{point:study.point,inputs:decisionInputs(animal,study.point,fox,false,false)}:
        willRest?null:pickDestination(animal,fox,buildings,startled,animals,time,water);
    if(!choice) {
      if(!startled) animal.pendingDecision={inputs:restInputs,rest:true};
      animal.energy=Math.min(1,energy+.4);
      animal.next=time+(kind==='fish'?1:3)+random(animal)*4;
      continue;
    }
    const target=choice.point;
    if(!study) animal.pendingDecision={inputs:choice.inputs,rest:false};
    const length=distance(to,target);
    const speed=(mammal?.speed??(kind==='bird'?1.5:kind==='frog'?1.65:.48))*(.82+random(animal)*.47);
    const duration=Math.max(.75,length/speed);
    animal.recent=[to,...(animal.recent??[])].slice(0,3);
    animal.energy=Math.max(0,energy-(kind==='fish'?.09:.17));
    animal.from=to;
    animal.to=target;
    animal.start=time;
    animal.arrive=time+duration;
    animal.next=animal.arrive+(kind==='fish'?.2:1.1)+random(animal)*(kind==='fish'?2.2:4.5);
    animal.angle=Math.atan2(target.x-to.x,target.z-to.z);
    animal.arc=kind==='bird'?2.6+random(animal)*1.6:kind==='frog'?
      (target.y===.045&&to.y===.045?0:.18+Math.min(length,2)*.09):mammal?.09:0;
    animal.control=kind==='fish'?lakePoint(random(animal)*Math.PI*2,.18+random(animal)*.54,.05):null;
    if(meeting) beginMeetingWait(animal,meeting);
    if(study) startInvestigation(animal,study,time);
  }
}

export function faunaPose(animal,time,still=false) {
  const progress=animal.arrive===animal.start?1:Math.max(0,Math.min(1,
    (time-animal.start)/(animal.arrive-animal.start)));
  const {from,to,kind,control}=animal;
  const remaining=1-progress;
  const position=axis=>control?
    remaining**2*from[axis]+2*remaining*progress*control[axis]+progress**2*to[axis]:
    from[axis]+(to[axis]-from[axis])*progress;
  const arc=still||progress===1?0:Math.sin(progress*Math.PI)*
    (animal.arc??(kind==='bird'?2.65:kind==='frog'?.23:0));
  const angle=control?Math.atan2(
    remaining*(control.x-from.x)+progress*(to.x-control.x),
    remaining*(control.z-from.z)+progress*(to.z-control.z)):animal.angle;
  return {x:position('x'),z:position('z'),y:position('y')+arc,angle,moving:progress<1};
}
