import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fresh,tick,upgrade} from '../src/sim/simulation.mjs';
import {chooseIdentity,shareCompany,talkToFoxWithTurns as talkToFox} from '../src/sim/social.mjs';
import {conversationLines} from '../src/ui/conversations.mjs';

test('animals choose individual names, remember their origin and keep identity after saving',()=>{
  const state=fresh(42);
  state.animals[0].worldLearning={concepts:{água:{visits:6},grama:{visits:2}}};
  const identities=state.animals.map((_,index)=>chooseIdentity(state.animals,index));
  assert.equal(new Set(identities.map(identity=>identity.name)).size,state.animals.length);
  assert.equal(identities[0].inspiration,'água');
  const restored=upgrade(JSON.parse(JSON.stringify(state)));
  restored.animals[0].seed+=45;
  assert.deepEqual(chooseIdentity(restored.animals,0),identities[0]);
  shareCompany(restored,0);
  const introduction=talkToFox(restored,0);
  assert.equal(restored.social.friends[0].name,identities[0].name);
  assert.match(introduction.turns[0].text,/De onde/);
  assert(introduction.turns[1].text.includes(identities[0].origin));
  assert.deepEqual(conversationLines(introduction.message,undefined,introduction.turns),introduction.turns);
  assert.equal(talkToFox(restored,0),null);
  restored.time=80;
  shareCompany(restored,0);
  restored.time=160;
  shareCompany(restored,0);
  assert.equal(talkToFox(restored,0).turns[0].speaker,identities[0].name);
  restored.time=240;
  assert.match(talkToFox(restored,0).turns[1].text,/água/);
});

test('a completed contact creates a public conversation and guidance gets a response only once',()=>{
  const fox=fresh(42);
  Object.assign(fox,{x:1.48,z:3.6});
  for(let i=0;i<4;i++) tick(fox);
  const event=fox.events.find(item=>item.type==='conversa');
  assert.equal(event.companion,0);
  assert.equal(event.turns[1].speaker,fox.animals[0].identity.name);
  assert.equal(fox.memoryGraph['margem do lago'][0].companion,0);

  const birdIndex=1;
  fox.hunger=40;
  fox.time=100;
  shareCompany(fox,birdIndex);
  const bird=fox.animals[birdIndex];
  const garden={type:'horta',name:'arbusto silvestre',x:-5,z:2};
  bird.foodNews={id:'horta:-5:2',garden,seen:99};
  assert.equal(talkToFox(fox,birdIndex).topic,'food-question');
  assert.equal(fox.foodTips['horta:-5:2'].from,birdIndex);
  fox.time=170;
  talkToFox(fox,birdIndex);
  fox.time=250;
  fox.memoryGraph['pistas:1']=[{time:150,outcome:'confirmada',intention:'check-tip'}];
  assert.match(talkToFox(fox,birdIndex).turns[0].text,/Obrigada/);
  fox.time=330;
  assert.doesNotMatch(talkToFox(fox,birdIndex).message,/Obrigada/);
});
