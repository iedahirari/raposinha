import {test} from 'node:test';
import assert from 'node:assert/strict';
import {activeRipples,finishInvestigation,planInvestigation,startInvestigation} from '../src/sim/investigation.mjs';
import {fresh,tick,upgrade,wildlife} from '../src/sim/simulation.mjs';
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
