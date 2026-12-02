import assert from 'node:assert/strict';
import {test} from 'node:test';
import {fresh,tick,upgrade,worldBuildings} from '../src/sim/simulation.mjs';
import {chooseIdentity,isTrustedFriend,shareCompany,talkToFoxWithTurns as talkToFox,teachFriend} from '../src/sim/social.mjs';
import {conversationLines} from '../src/ui/conversations.mjs';
import {birdPerch} from '../src/sim/cabin-life.mjs';
import {finishInvestigation,planInvestigation,startInvestigation} from '../src/sim/investigation.mjs';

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
  const reunion=upgrade(JSON.parse(JSON.stringify(restored)));
  reunion.time=120;
  shareCompany(reunion,0);
  reunion.time=240;
  shareCompany(reunion,0);
  reunion.time=360;
  shareCompany(reunion,0);
  const friendly=talkToFox(reunion,0);
  const name=identities[0].name;
  assert.equal(friendly.turns[0].speaker,name);
  assert(friendly.turns.every(turn=>!turn.text.includes(name)));
  reunion.time=440;
  assert.equal(talkToFox(reunion,0),null);
  reunion.animals[0].lastMeetingWait={time:435,context:'dia',found:true};
  const waiting=talkToFox(reunion,0);
  assert.equal(waiting.turns[0].speaker,name);
  assert(waiting.turns.every(turn=>!turn.text.includes(name)));
  reunion.time=520;
  reunion.perception={rain:true};
  const rain=talkToFox(reunion,0);
  assert.equal(rain.turns[1].speaker,name);
  assert(rain.turns.every(turn=>!turn.text.includes(name)));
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
  fox.hunger=60;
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


test('trust values varied encounters and preserves existing friendships',()=>{
  const state=fresh(42);
  state.perception={phase:'dia',rain:false,hearsWater:true};
  assert.equal(shareCompany(state,0,'margem do lago'),false);
  state.time=60;
  shareCompany(state,0,'margem do lago');
  state.time=120;
  shareCompany(state,0,'margem do lago');
  assert.equal(state.social.friends[0].trust,1);
  assert.equal(isTrustedFriend(state.social.friends[0]),false);
  state.time=180;
  shareCompany(state,0,'clareira:0:0');
  assert.equal(state.social.friends[0].trust,3);
  state.time=240;
  state.perception.phase='noite';
  assert.equal(shareCompany(state,0,'clareira:0:0'),true);
  assert.equal(isTrustedFriend(upgrade(structuredClone(state)).social.friends[0]),true);
  assert.equal(isTrustedFriend({meetings:3}),true);
});

test('a friend compares the lake with a real earlier observation after loading',()=>{
  let state=fresh(42);
  state.perception={phase:'dia',rain:false,hearsWater:true};
  shareCompany(state,0,'margem do lago');
  talkToFox(state,0);
  state.time=80;
  shareCompany(state,0,'margem do lago');
  assert.equal(talkToFox(state,0).topic,'shared-lake');
  state=upgrade(structuredClone(state));
  state.time=160;
  shareCompany(state,0,'margem do lago');
  assert.equal(talkToFox(state,0),null);
  state.time=240;
  state.perception={phase:'dia',rain:true,hearsWater:false};
  state.social.friends[0].talkedAboutRain=true;
  shareCompany(state,0,'margem do lago');
  const comparison=talkToFox(state,0);
  assert.equal(comparison.topic,'shared-lake');
  assert.equal(comparison.turns[0].speaker,state.animals[0].identity.name);
  assert.match(comparison.turns[0].text,/Da outra vez estava sem chuva/);
  state.time=320;
  shareCompany(state,0,'margem do lago');
  assert.equal(talkToFox(state,0),null);
});

test('friends learn what the fox read at the cabin computer, once per topic',()=>{
  const state=fresh(42);
  state.research={findings:[{topic:'rain',title:'Chuva',question:'Como se formam as gotas de chuva?',
    summary:'Chuva é a queda de gotas de água. Ela acontece quando o vapor condensa.',url:'https://pt.wikipedia.org/wiki/Chuva',at:1}]};
  shareCompany(state,1);
  talkToFox(state,1);
  state.time=200;
  shareCompany(state,1);
  const lesson=talkToFox(state,1);
  assert.equal(lesson.topic,'cabin-teach');
  assert.match(lesson.turns[0].text,/a chuva: Chuva é a queda de gotas de água\.$/);
  assert.deepEqual(state.animals[1].lessons.map(item=>item.topic),['rain']);
  state.time=400;
  shareCompany(state,1);
  assert.notEqual(talkToFox(state,1)?.topic,'cabin-teach');
  assert.equal(state.animals[1].lessons.length,1);
});

test('friends keep at most 30 recent lessons but never forget the clearing ones',()=>{
  const state=fresh(42);
  const animal=state.animals[1];
  const friend={name:'Limi',meetings:5};
  state.research={findings:[{topic:'rain',title:'Chuva',summary:'Chuva cai.'}]};
  teachFriend(state,animal,friend);
  for(let i=0;i<40;i++) {
    state.research.findings.unshift({topic:`wiki:Ave ${i}`,title:`Ave ${i}`,summary:'Algo.'});
    teachFriend(state,animal,friend);
  }
  assert.equal(animal.lessons.length,31);
  assert(animal.lessons.some(lesson=>lesson.topic==='rain'));
  assert.equal(animal.lessons.at(-1).topic,'wiki:Ave 39');
});

test('quando está saciada, a raposinha ouve uma dica sem pedir comida',()=>{
  const fox=Object.assign(fresh(33),{hunger:40,time:100});
  const birdIndex=1;
  shareCompany(fox,birdIndex);
  const garden={type:'horta',name:'arbusto silvestre',x:-5,z:2};
  fox.animals[birdIndex].foodNews={id:'horta:-5:2',garden,seen:99};
  const conversation=talkToFox(fox,birdIndex);
  assert.notEqual(conversation.topic,'food-question');
  assert.equal(conversation.turns[1].text,'Vou me lembrar desse lugar.');
});

test('a relevant reading leads to a shared question and the animal revisits it after restoration',()=>{
  let state=fresh(42);
  const index=1;
  state.time=200;
  state.perception={phase:'dia',rain:false,light:1};
  state.research={findings:[
    {topic:'wiki:Aeroporto de Rio Branco',title:'Aeroporto de Rio Branco',summary:'Um aeroporto.'},
    {topic:'rain',title:'Chuva',summary:'A chuva cai em gotas.'}
  ]};
  shareCompany(state,index);
  Object.assign(state.social.friends[index],{name:'Mira',meetings:3,talkedAsFriends:true});
  const house=worldBuildings(state).find(place=>place.type==='birdhouse');
  const perch=birdPerch(house);
  const bird=state.animals[index];
  const first=planInvestigation(bird,'bird',perch,state,true,[house]);
  startInvestigation(bird,first,state.time);
  finishInvestigation(bird,perch,state);
  delete bird.investigation.discovery;
  bird.investigation.reflection.question='Onde pouso durante a chuva?';
  state.reflections={sharedDoubts:[{companion:index,question:'Onde pouso durante a chuva?'}]};

  const dialogue=talkToFox(state,index);
  assert.equal(dialogue.topic,'cabin-teach');
  assert.deepEqual(dialogue.turns.map(turn=>turn.speaker),['Raposinha','Mira','Raposinha']);
  assert.match(dialogue.turns[1].text,/bom lugar para pousar.*abrigo ainda protege minhas penas/);
  assert.deepEqual(bird.lessons.map(lesson=>lesson.topic),['rain']);
  assert.equal(state.reflections.sharedDoubts[0].followUp,undefined);
  assert.equal(conversationLines(dialogue.message,'Linha revisada.',dialogue.turns)[2].text,dialogue.turns[2].text);

  state=upgrade(JSON.parse(JSON.stringify(state)));
  state.time=800;
  state.perception={phase:'dia',rain:true,rainStrength:'forte',light:.6};
  const revisiting=state.animals[index];
  const revisit=planInvestigation(revisiting,'bird',perch,state,true,[house]);
  assert.equal(revisit.point.name,first.point.name);
  startInvestigation(revisiting,revisit,state.time);
  finishInvestigation(revisiting,perch,state);
  const response=talkToFox(state,index);
  assert.equal(response.topic,'study-follow-up');
  assert.match(response.turns[0].text,/Lembra da minha pergunta/);
  assert.equal(response.turns[2].speaker,'Mira');
  assert.equal(state.reflections.sharedDoubts[0].followUp.time,800);
  assert.equal(revisiting.investigation.conversation,undefined);
});

test('unsolicited fruit news is shared only once per harvest even across different birds',()=>{
  const state=Object.assign(fresh(42),{time:100,hunger:20});
  const garden={type:'horta',name:'arbusto silvestre',x:-5,z:2};
  const id='horta:-5:2';
  shareCompany(state,1);
  state.animals[1].foodNews={id,garden,seen:99};
  assert.match(talkToFox(state,1).turns[0].text,/Vi frutas/);

  state.time=300;
  shareCompany(state,2);
  state.animals[2].foodNews={id,garden,seen:299};
  assert.match(talkToFox(state,2).turns[0].text,/Como você gosta de ser chamado/);

  state.time=500;
  state.stores[id]=490;
  state.animals[2].foodNews={id,garden,seen:499};
  assert.match(talkToFox(state,2).turns[0].text,/Vi frutas/);
});

test('the fox can meet a bird on a covered perch when nearby',()=>{
  const now=Date.UTC(2026,11,2,15);
  const state=fresh(now);
  const house=worldBuildings(state).find(place=>place.name.includes('encosta'));
  const perch={...birdPerch(house),sheltered:true};
  Object.assign(state,{x:perch.x+1.75,z:perch.z,hunger:20,energy:95});
  Object.assign(state.animals[1],{from:perch,to:perch,start:0,arrive:0,next:100});
  for(let i=0;i<10;i++) tick(state,null,null,now+i*500);
  assert.ok(state.events.some(event=>event.type==='conversa'&&event.companion===1));
});

test('a fish compares its own observations in conversation once',()=>{
  const state=Object.assign(fresh(42),{time:360});
  const index=4;
  shareCompany(state,index);
  Object.assign(state.social.friends[index],{name:'Nami',meetings:2});
  const fish=state.animals[index];
  const place='a curva do lago';
  fish.investigation={recent:[
    {place,context:'entardecer|seco',observed:'Horário: entardecer.',result:'Encontrei sombra aqui.',good:true},
    {place,context:'dia|seco',observed:'Horário: dia.',result:'Estava claro demais.',good:false}
  ]};
  const first=talkToFox(state,index);
  assert.equal(first.topic,'study-comparison');
  assert.match(first.turns[0].text,/Estava claro demais.*encontrei sombra/i);
  assert.match(first.turns[2].text,/dia.*entardecer/);
  state.time=450;
  assert.notEqual(talkToFox(state,index)?.topic,'study-comparison');
});
