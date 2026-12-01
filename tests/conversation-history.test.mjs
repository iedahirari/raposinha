import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,record,upgrade} from '../src/sim/simulation.mjs';
import {recentConversations} from '../src/ui/conversations.mjs';

const epoch=Date.parse('2026-12-01T01:30:00Z');

test('conversations survive rotating event lists and reload with their dates',()=>{
  const state=fresh(epoch);
  for(let turn=1;turn<=15;turn++) {
    state.time=turn;
    record(state,`Conversa ${turn}`,'conversa',null,{at:epoch+turn*1000});
  }
  for(let index=0;index<60;index++) record(state,`Atividade ${index}`);
  assert(!state.events.some(e=>e.type==='conversa'));
  const loaded=upgrade(JSON.parse(JSON.stringify(state)));
  assert.equal(loaded.conversationHistory.length,15);
  assert.equal(recentConversations(loaded).length,12);
  assert.equal(recentConversations(loaded,24)[0].at,epoch+1000);
});

test('legacy conversation records merge without duplicates and keep verified timestamps',()=>{
  const state=fresh(epoch+40_000);
  state.time=40;
  const event={time:10,message:'Vi frutas.',type:'conversa'};
  state.events=[{...event,at:epoch+10_000,foxLine:'Você viu frutas?'}];
  state.absences=[{entries:[event,{...event,time:20,message:'A água estava calma.'}],learned:[]}];
  state.conversationHistory=[{...event,at:epoch+8_500,estimatedAt:true}];
  const saved=upgrade(state);
  assert.deepEqual(saved.conversationHistory.map(e=>[e.at,e.estimatedAt,e.foxLine]),[
    [epoch+10_000,undefined,'Você viu frutas?'],[epoch+20_000,true,undefined]
  ]);
});

test('loading a compacted snapshot does not put archived conversations back in the live history',()=>{
  const state=fresh(epoch);
  const older={time:1,type:'conversa',message:'Conversa arquivada'};
  const newer={time:2,type:'conversa',message:'Conversa recente'};
  state.hasConversationArchive=true;
  state.events=[older];
  state.conversationHistory=[newer];
  assert.deepEqual(recentConversations(upgrade(state)).map(item=>item.message),[newer.message]);
});
