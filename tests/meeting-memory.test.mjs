import assert from 'node:assert/strict';
import {test} from 'node:test';
import {newFauna,stepFauna} from '../src/sim/fauna.mjs';
import {meetingContext,rememberMeeting,expectedMeeting,beginMeetingWait,continueMeetingWait} from '../src/sim/meeting-memory.mjs';
import {perceive} from '../src/sim/perception.mjs';
import {fresh} from '../src/sim/simulation.mjs';

test('o sapinho volta a um ponto familiar e corrige a expectativa depois de esperar em vão',()=>{
  const frog=newFauna(0,42)[0];
  const point=frog.to;
  const context='dia · depois da chuva';
  rememberMeeting(frog,point,context,1);
  assert.equal(expectedMeeting(frog,context,10,()=>true),null);
  rememberMeeting(frog,point,context,60);
  const restored=JSON.parse(JSON.stringify(frog));
  restored.seed=123456789;
  restored.acquaintances={fox:{visits:3}};
  assert.equal(expectedMeeting(restored,'dia',120,()=>true),null);
  stepFauna([restored],120,{x:-5,z:-3,action:'Explorando'},true,[],context);
  assert.deepEqual(restored.meetingWait.point,point);
  assert.equal(continueMeetingWait(restored,context,restored.arrive,false),true);
  const deadline=restored.meetingWait.until;
  assert.equal(continueMeetingWait(restored,context,deadline,false),false);
  assert.equal(restored.meetingMemory[0].misses,1);
  assert.equal(expectedMeeting(restored,context,deadline+200,()=>true),null);
});

test('o reencontro reforça a lembrança e uma mudança de contexto cancela a espera sem contar falta',()=>{
  const animal=newFauna(0,42)[0];
  const point=animal.to;
  rememberMeeting(animal,point,'noite',1);
  rememberMeeting(animal,point,'noite',60);
  const note=expectedMeeting(animal,'noite',120,()=>true);
  animal.arrive=122;
  beginMeetingWait(animal,note);
  rememberMeeting(animal,point,'noite',123);
  assert.equal(note.hits,3);
  assert.equal(animal.lastMeetingWait.found,true);
  animal.arrive=250;
  beginMeetingWait(animal,note);
  assert.equal(continueMeetingWait(animal,'amanhecer',252,false),false);
  assert.equal(note.misses,0);
});

test('chuva futura e clima desconhecido não geram experiência de pós-chuva',()=>{
  const state=fresh(0);
  state.suzanoWeather={observedAt:1000,rain:true,cloud:1};
  state.perception=perceive(state,true,500);
  assert.equal(meetingContext(state),state.perception.phase);
  state.perception=perceive(state,true,1000);
  assert(meetingContext(state).endsWith('· chuva'));
  state.suzanoWeather={observedAt:1500,rain:false,cloud:1};
  state.time=1;
  state.perception=perceive(state,true,1500);
  assert(meetingContext(state).endsWith('· depois da chuva'));
  state.perception=perceive(state,true,3601501);
  assert.equal(meetingContext(state),state.perception.phase);
});
