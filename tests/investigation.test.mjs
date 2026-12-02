import {test} from 'node:test';
import assert from 'node:assert/strict';
import {activeRipples,finishInvestigation,planInvestigation,startInvestigation} from '../src/sim/investigation.mjs';
import {fresh,tick,upgrade,wildlife,worldBuildings} from '../src/sim/simulation.mjs';
import {shareCompany,talkToFoxWithTurns} from '../src/sim/social.mjs';

function visit(actor,state,kind,position) {
  const plan=planInvestigation(actor,kind,position,state,true,wildlife);
  startInvestigation(actor,plan,state.time);
  assert.equal(finishInvestigation(actor,{x:10,z:10},state),null);
  return {point:plan.point,...finishInvestigation(actor,plan.point,state)};
}

test('the frog compares two spots and changes its preference after observed rain',()=>{
  const state=fresh(42);
  state.perception={phase:'dia',rain:true};
  state.time=100;
  const frog=state.animals[0];
  const first=visit(frog,state,'frog',frog.to);
  assert.equal(first.point.id,activeRipples(state).id);
  assert.equal(first.episode.good,false);
  assert(first.episode.question&&first.episode.intention&&first.episode.result);
  state.time=260;
  const second=visit(frog,state,'frog',first.point);
  assert.equal(second.point.id,'juncos');
  assert.equal(second.episode.good,true);
  const saved=upgrade(JSON.parse(JSON.stringify(state)));
  saved.time=420;
  const remembered=planInvestigation(saved.animals[0],'frog',first.point,saved,true,wildlife);
  assert.equal(remembered.point.id,'juncos');
  assert.equal(remembered.expected,true);
  saved.perception.rain=false;
  saved.lastRainTick=420;
  assert.equal(activeRipples(saved).id,'juncos');
  const afterRain=visit(saved.animals[0],saved,'frog',second.point);
  assert.equal(afterRain.episode.good,false);
  assert.match(afterRain.episode.context,/depois da chuva/);
  assert.match(afterRain.episode.revision,/calma.*depois da chuva.*agitada/u);
});

test('birds verify real fruit availability and fish learn where there is shade',()=>{
  const state=fresh(42);
  state.perception={phase:'dia',rain:false,light:1};
  const bird=state.animals[1];
  const gardenId='horta:-5:2';
  const gardenPosition={x:-5,z:3};
  state.time=10;
  state.stores[gardenId]=100;
  assert.equal(visit(bird,state,'bird',gardenPosition).episode.good,false);
  assert.equal(bird.foodNews,undefined);
  state.time=200;
  assert.equal(visit(bird,state,'bird',gardenPosition).episode.good,true);
  assert.equal(bird.foodNews.id,gardenId);

  const fish=state.animals[4];
  const first=visit(fish,state,'fish',{x:5.4,z:2.55});
  assert.equal(first.episode.good,false);
  state.time=360;
  assert.equal(visit(fish,state,'fish',first.point).episode.good,true);
});

test('an animal discovery reaches the public conversation only when shared',()=>{
  const state=fresh(42);
  state.perception={phase:'dia',rain:true};
  state.time=100;
  const frog=state.animals[0];
  visit(frog,state,'frog',frog.to);
  assert.equal(state.events.length,0);
  shareCompany(state,0);
  const introduction=talkToFoxWithTurns(state,0);
  assert.match(introduction.turns[0].text,/De onde/);
  state.time=180;
  shareCompany(state,0);
  const dialogue=talkToFoxWithTurns(state,0);
  assert.equal(dialogue.topic,'field-discovery');
  assert.match(dialogue.turns[0].text,/agitada/);
  assert.equal(dialogue.turns[1].speaker,'Raposinha');
  state.time=260;
  assert.notEqual(talkToFoxWithTurns(state,0)?.topic,'field-discovery');
});

test('the fox investigates through the normal simulation and records its own result',()=>{
  const now=Date.parse('2026-11-30T15:00:00Z');
  const state=fresh(now);
  Object.assign(state,{x:1.5,z:3.5,hunger:12,energy:97,shore:{next:1000},observeAfter:1000,
    suzanoWeather:{observedAt:now,rain:false,cloud:0}});
  for(let i=0;i<12;i++) tick(state,null,null,now+i*500);
  assert(state.investigation.recent.some(episode=>episode.place==='a margem aberta'));
  assert(state.events.some(event=>event.type==='aprendizado'&&event.message.includes('barulho')));
});

test('each animal remembers its own investigation and only shares a revision in conversation',()=>{
  let state=fresh(42);
  state.perception={phase:'dia',rain:false,light:1};
  state.time=100;
  const fishIndex=4;
  const position={x:5.4,z:2.55};
  const first=visit(state.animals[fishIndex],state,'fish',position);
  assert.equal(first.episode.good,false);
  const previous=state.animals[fishIndex].investigation.reflection.branches.claridade.last;
  assert.equal(previous.condition,'seco');
  assert.equal(state.animals[fishIndex+1].investigation,undefined);

  state=upgrade(JSON.parse(JSON.stringify(state)));
  state.time=260;
  state.perception={phase:'dia',rain:true,rainStrength:'leve',light:.86};
  const visitAgain=visit(state.animals[fishIndex],state,'fish',position);
  assert.equal(visitAgain.point.id,'claridade');
  assert.equal(visitAgain.episode.good,true);
  assert.match(visitAgain.episode.revision,/visita anterior.*seco.*Nesta visita.*chuva.*sombra/u);
  const conditions=state.animals[fishIndex].investigation.reflection.branches.claridade.conditions;
  assert.equal(conditions['dia|seco'].lastResult,false);
  assert.equal(conditions['dia|chuva'].lastResult,true);
  assert.equal(state.animals[fishIndex].habitatVisits,2);
  assert.equal(state.animals[fishIndex+1].habitatVisits,undefined);

  assert.equal(state.events.length,0);
  assert.equal(state.conversationHistory.length,0);

  shareCompany(state,fishIndex);
  Object.assign(state.social.friends[fishIndex],{name:'Nami',meetings:2});
  const conversation=talkToFoxWithTurns(state,fishIndex);
  assert.equal(conversation.topic,'field-discovery');
  assert.equal(conversation.turns[0].text,visitAgain.episode.revision);
});

test('birds can test whether a perch and their house shelter them in stronger rain',()=>{
  const state=fresh(42);
  state.time=100;
  state.perception={phase:'dia',rain:true,rainStrength:'leve'};
  const bird=state.animals[1];
  const perch={x:6.4,z:4.9};
  assert.equal(visit(bird,state,'bird',perch).episode.good,true);
  state.time=260;
  state.perception.rainStrength='forte';
  const revisit=visit(bird,state,'bird',perch);
  assert.equal(revisit.episode.good,false);
  assert.match(revisit.episode.revision,/chuva leve.*chuva forte.*gotas/u);
  state.time=420;
  const house={type:'birdhouse',name:'casa dos pássaros',x:-3,z:3};
  const plan=planInvestigation(bird,'bird',{x:-3,z:2.39},state,true,[house]);
  assert.equal(plan.point.id,'casa-dos-passaros');
  startInvestigation(bird,plan,state.time);
  assert.equal(finishInvestigation(bird,plan.point,state).episode.good,true);
});

test('a doubt shared with the fox keeps its source and can receive a later observation',()=>{
  let state=fresh(42);
  state.perception={phase:'dia',rain:false,light:1};
  state.time=100;
  state.research={findings:[{topic:'cloud',title:'Nuvem'},{topic:'lake',title:'Lago'}]};
  const fishIndex=4;
  const fish=state.animals[fishIndex];
  const plan=planInvestigation(fish,'fish',fish.to,state,true,wildlife);
  startInvestigation(fish,plan,state.time);
  assert.equal(state.reflections?.sharedDoubts,undefined);
  shareCompany(state,fishIndex);
  Object.assign(state.social.friends[fishIndex],{name:'Nami',meetings:2});
  const shared=talkToFoxWithTurns(state,fishIndex);
  assert.equal(shared.topic,'shared-doubt');
  assert.deepEqual(shared.turns[0],{speaker:'Nami',text:plan.question});
  assert.match(shared.turns[1].text,/li sobre Lago/u);
  assert.equal(state.reflections.sharedDoubts[0].reading,'Lago');
  assert.equal(talkToFoxWithTurns(state,fishIndex),null);

  state=upgrade(JSON.parse(JSON.stringify(state)));
  state.time=190;
  finishInvestigation(state.animals[fishIndex],plan.point,state);
  assert.equal(state.reflections.sharedDoubts[0].followUp,undefined);
  const later=talkToFoxWithTurns(state,fishIndex);
  assert.equal(later.topic,'field-discovery');
  assert.match(later.turns[1].text,/Lembro dessa pergunta/u);
  assert.equal(state.reflections.sharedDoubts[0].followUp.time,190);
  state.time=310;
  assert.notEqual(talkToFoxWithTurns(state,fishIndex)?.topic,'shared-doubt');
  assert.equal(state.reflections.sharedDoubts.length,1);
});

test('the new mammals learn distinct habitat branches and the squirrel finds a cached seed again',()=>{
  const state=fresh(42);
  state.perception={phase:'dia',rain:false,light:1};
  state.time=100;
  const world=worldBuildings(state);
  const actors=state.animals.slice(7);
  for(const animal of actors) {
    const plan=planInvestigation(animal,animal.kind,animal.to,state,true,world);
    assert.ok(plan.question);
    startInvestigation(animal,plan,state.time);
    const reached=finishInvestigation(animal,plan.point,state);
    assert.ok(reached.episode.result);
    assert.equal(animal.habitatVisits,1);
    assert.ok(animal.investigation.reflection.branches[plan.point.id]);
    assert.equal(state.events.length,0);
  }
  const squirrel=actors.find(animal=>animal.kind==='squirrel');
  const branch=Object.keys(squirrel.seedCaches)[0];
  state.time=300;
  state.perception.rain=true;
  const plan=planInvestigation(squirrel,'squirrel',squirrel.to,state,true,world);
  assert.equal(plan.point.id,branch);
  startInvestigation(squirrel,plan,state.time);
  const again=finishInvestigation(squirrel,plan.point,state);
  assert.match(again.episode.result,/meu esconderijo de sementes/);
  assert.equal(squirrel.seedCaches[branch].visits,2);
});
