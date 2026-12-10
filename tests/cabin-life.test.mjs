import assert from 'node:assert/strict';
import test from 'node:test';
import {birdPerch,foxHome,nextLead,noticeResearch,wonder} from '../src/sim/cabin-life.mjs';
import {fresh,tick,upgrade,worldBuildings} from '../src/sim/simulation.mjs';
import {stepFauna} from '../src/sim/fauna.mjs';
import {distance,hasPond,makeGrid,route,walkable} from '../src/sim/navigation.mjs';
import {researchAtComputer} from '../supabase/functions/advance-fox/research.mjs';
import {noticeFieldStudy,noticeResearchConversation,noticeTrail} from '../src/sim/field-research.mjs';

test('the existing cabin hosts birds and stays in the saved world',()=>{
  const state=fresh(0);
  const cabin={type:'toca',name:'toca de madeira',x:-3,z:3};
  state.buildings.push(cabin);
  const buildings=worldBuildings(state);
  const house=buildings.find(item=>item.type==='birdhouse');
  assert.deepEqual({x:house.x,z:house.z},{x:cabin.x,z:cabin.z});
  assert.deepEqual(state.buildings,[cabin]);
  assert.equal(buildings.filter(item=>item.type==='toca').length,2);
  assert.ok(buildings.includes(foxHome));
  const perch=birdPerch(house);
  for(let i=0;i<600;i++) stepFauna(state.animals,i,state,true,buildings);
  assert.ok(state.animals.some(animal=>animal.kind==='bird'&&
    [animal.to,...(animal.recent??[])].some(point=>point.y===perch.y)));
});

test('only a question taken to the computer can produce a sourced result',async ()=>{
  const state=fresh(0);
  Object.assign(state,foxHome);
  noticeResearch(state,'frog');
  let calls=0;
  const get=async url=>{
    if(url.includes('/w/api.php')) return Response.json({});
    calls++;
    assert.equal(url,'https://pt.wikipedia.org/api/rest_v1/page/summary/Anura');
    return Response.json({type:'standard',extract:'Anura é uma ordem de anfíbios.'});
  };
  assert.equal(await researchAtComputer(state,100,get),false);
  assert.equal(calls,0);
  for(let i=0;i<5;i++) tick(state);
  assert.equal(state.research.pending.atComputer,true);
  assert.equal(await researchAtComputer(state,100,get),true);
  assert.equal(state.research.pending,undefined);
  assert.equal(state.research.findings[0].url,'https://pt.wikipedia.org/wiki/Anura');
  const note=`Pesquisei na toca: ${state.research.findings[0].question}`;
  assert.equal(state.events[0].type,'pesquisa');
  assert.equal(state.knowledge.includes(note),false);
  state.knowledge.push(note);
  assert.equal(upgrade(state).knowledge.includes(note),false);
  assert.equal(state.research.findings.length,1);
  noticeResearch(state,'frog');
  assert.equal(await researchAtComputer(state,200,get),false);
  assert.equal(calls,1);
});

test('an unavailable source keeps the question queued and backs off',async ()=>{
  const state=fresh(0);
  noticeResearch(state,'bird');
  state.research.pending.atComputer=true;
  assert.equal(await researchAtComputer(state,100,async()=>new Response('',{status:503})),false);
  let called=false;
  await researchAtComputer(state,101,async()=>{called=true;});
  assert.equal(called,false);
  assert.equal(state.research.findings.length,0);
});

test('new experiences keep raising questions right after a research is done',()=>{
  const state=fresh(0);
  state.perception={...state.perception,phase:'noite',rain:false};
  assert.equal(wonder(state).topic,'fox');
  assert.equal(state.research.pending.topic,'fox');
  assert.equal(wonder(state),null);
  delete state.research.pending;
  state.research.findings.push({topic:'fox',title:'Raposa-vermelha',learnedAt:state.time});
  assert.equal(wonder(state).topic,'moon');
});

test('curiosity stays open: links from what she read become the next questions',async ()=>{
  const state=fresh(0);
  state.perception={...state.perception,phase:'dia',rain:false};
  state.time=2000;
  state.research={findings:[],read:[]};
  assert.equal(wonder(state),null);
  state.research.findings.push({topic:'frog',title:'Anura',learnedAt:0,leads:['Bolsa de valores','Girino','Anfíbio']});
  const idea=wonder(state);
  assert.equal(idea.from,'Anura');
  assert(['Girino','Anfíbio'].includes(state.research.pending.title));
  assert.equal(state.research.pending.open,true);
  const title=state.research.pending.title;
  state.research.pending.atComputer=true;
  const urls=[];
  const get=async url=>{
    urls.push(url);
    if(url.includes('/w/api.php')) return Response.json({query:{pages:{1:{links:[{title:'Metamorfose'},{title:'Lista de anfíbios'},{title:'1758'}]}}}});
    return Response.json({type:'standard',title,extract:`${title} é um assunto da natureza.`});
  };
  assert.equal(await researchAtComputer(state,10,get),true);
  assert.equal(state.research.findings[0].question,`Qual é a relação entre “Anura” e “${title}”?`);
  assert.equal(state.research.findings[0].from,'Anura');
  assert.deepEqual(state.research.findings[0].leads,['Metamorfose']);
  assert.deepEqual(state.research.findings[0].followUp,{
    title:'Metamorfose',question:`Qual é a relação entre “${title}” e “Metamorfose”?`});
  assert.equal(state.thoughts[0].message,state.research.findings[0].followUp.question);
  assert(urls[1].includes('origin=*'));
  assert(!nextLead(state).lead.match(new RegExp(`^${title}$`)));
});

test('a source that keeps failing is set aside so the next question can come',async ()=>{
  const state=fresh(0);
  noticeResearch(state,'lake');
  state.research.pending.atComputer=true;
  const broken=async()=>new Response('',{status:503});
  for(const now of [0,2e6,4e6]) await researchAtComputer(state,now,broken);
  assert.equal(state.research.pending,undefined);
  assert.deepEqual(state.research.skipped,['lake']);
  noticeResearch(state,'lake');
  assert.equal(state.research.pending,undefined);
});

test('a link that redirects is read once, and a page outside Wikipedia is refused',async ()=>{
  const state=fresh(0);
  state.research={findings:[],pending:{topic:'wiki:Anfíbios',title:'Anfíbios',open:true,question:'O que é Anfíbios?',atComputer:true}};
  const get=async url=>url.includes('/w/api.php')?Response.json({}):
    Response.json({type:'standard',title:'Anfíbio',extract:'Anfíbio é um vertebrado.'});
  assert.equal(await researchAtComputer(state,10,get),true);
  assert.deepEqual(state.research.read,['Anfíbio','Anfíbios']);
  state.research.findings[0].leads=['Anfíbios','Girino'];
  assert.equal(nextLead(state).lead,'Girino');
  state.research.pending={topic:'wiki:Girino',title:'Girino',open:true,question:'O que é Girino?',atComputer:true};
  const away=async()=>{const response=Response.json({type:'standard',extract:'x'});Object.defineProperty(response,'url',{value:'https://example.com/x'});return response;};
  assert.equal(await researchAtComputer(state,20,away),false);
  assert.equal(state.research.pending.failures,1);
});

test('breaks a chain of related airports and uses earlier nature readings to recover',async ()=>{
  const state=fresh(0);
  const airport={topic:'wiki:Aeroporto Internacional de Rio Branco',title:'Aeroporto Internacional de Rio Branco',
    leads:['Aeroporto Internacional de Salvador'],learnedAt:0};
  const clouds={topic:'cloud',title:'Nuvem',learnedAt:0};
  state.research={findings:[airport,clouds],pending:{open:true,atComputer:true,
    topic:'wiki:Aeroporto Internacional de Salvador',title:'Aeroporto Internacional de Salvador',from:airport.title}};
  assert.equal(await researchAtComputer(state,100,()=>assert.fail('The old branch must be set aside')),false);
  assert.equal(state.research.pending,undefined);
  assert.deepEqual(state.research.findings,[airport,clouds]);
  assert.equal(wonder(state).from,'Nuvem');
});

test('varies themes after two related readings and keeps a question learned in the clearing',()=>{
  const state=fresh(0);
  state.research={findings:[
    {topic:'wiki:Girino',title:'Girino',learnedAt:0,leads:['Metamorfose']},
    {topic:'frog',title:'Anura',learnedAt:0,leads:['Metamorfose']},
    {topic:'cloud',title:'Nuvem',learnedAt:0}
  ],pending:{topic:'wiki:Condensação',open:true,title:'Condensação',from:'Nuvem',atComputer:true}};
  assert.equal(nextLead(state).from,'Nuvem');
  noticeResearch(state,'rain');
  assert.equal(state.research.pending.topic,'wiki:Condensação');
  delete state.research.pending;
  assert.equal(wonder(state).topic,'rain');
});

test('a reading without useful links still raises a question tied to that learning',async ()=>{
  const state=fresh(0);
  state.research={findings:[],pending:{topic:'wiki:Orvalho',title:'Orvalho',open:true,atComputer:true}};
  const get=async url=>Response.json(url.includes('/w/api.php')?{}:
    {type:'standard',title:'Orvalho',extract:'O orvalho se forma pela condensação de vapor de água.'});
  assert.equal(await researchAtComputer(state,100,get),true);
  assert.match(state.research.findings[0].followUp.question,/observar no céu.*Orvalho/);
  assert.equal(state.research.pending,undefined);
});

test('learning where fruit grows also produces a follow-up about the clearing',()=>{
  const state=Object.assign(fresh(0),{x:-5,z:3,hunger:75,energy:95});
  tick(state);
  assert.equal(state.learningQuestions[0].question,'Em que horas encontro mais frutas em arbusto silvestre?');
  assert.match(state.learningQuestions[0].message,/arbusto silvestre/);
});

test('the stone den stays distant, reachable and clear of existing builds and the pond',()=>{
  const state=fresh(0);
  const defaultDen=worldBuildings(state).find(place=>place.stone);
  const existing={...defaultDen,type:'horta',name:'horta antiga',stone:false};
  state.buildings.push(existing);
  const places=worldBuildings(state);
  const den=places.find(place=>place.stone);
  assert.ok(places.includes(existing));
  assert.ok(distance(den,existing)>=2.35);
  assert.ok(distance(den,foxHome)>10);
  assert.ok(hasPond(places));
  const entrance={x:den.x,z:den.z+.5};
  assert.ok(walkable(entrance.x,entrance.z,places,true));
  assert.equal(walkable(den.x+.9,den.z,places,true),false);
  assert.deepEqual(route(makeGrid(places),state,entrance).at(-1),entrance);
});

test('the fox discovers the den nearby and learns to sleep there',()=>{
  const noon=Date.UTC(2026,11,2,15);
  const state=fresh(noon);
  const den=worldBuildings(state).find(place=>place.stone);
  const id=`toca:${den.x}:${den.z}`;
  assert.equal(state.memory[id],undefined);
  Object.assign(state,{x:den.x,z:den.z+4,energy:55,hunger:20});
  for(let i=0;i<180&&state.action!=='Dormindo';i++) tick(state,null,null,noon+i*500);
  assert.equal(state.memory[id].uses,1);
  assert.equal(state.action,'Dormindo');
  assert.ok(distance(state,den)<1);
  assert.equal(state.memoryGraph[id][0].outcome,'descanso');
});

test('birds use the dispersed shelters as distinct flight destinations',()=>{
  const state=fresh(42);
  const places=worldBuildings(state);
  const houses=places.filter(place=>place.type==='birdhouse');
  assert.equal(houses.length,4);
  for(const [index,house] of houses.entries()) {
    assert.ok(houses.slice(index+1).every(other=>distance(house,other)>7));
  }
  const perches=houses.map(birdPerch);
  const visited=new Set();
  Object.assign(state,{action:'Dormindo',x:0,z:-1,perception:{rain:true,rainStrength:'forte'}});
  for(let time=0;time<600;time++) {
    stepFauna(state.animals,time,state,true,places);
    for(const bird of state.animals.filter(item=>item.kind==='bird'&&item.arrive<=time)) {
      const index=perches.findIndex(point=>distance(point,bird.to)<.01&&point.y===bird.to.y);
      if(index>=0) visited.add(index);
    }
  }
  assert.equal(visited.size,4);
});

test('saved clearing conversations reopen research on a known subject without repeating the same question',async ()=>{
  const state=fresh(0);
  state.time=3000;
  state.animals=[{kind:'fish'}];
  state.research={findings:[{topic:'lake',title:'Lago',leads:['Antonio Gramsci']}],
    skipped:['fox','moon','seed','fruit','cloud'],read:['Lago','Nascente','Ciclo hidrológico','Acústica']};
  state.conversationHistory=[{time:2900,topic:'shared-lake',companion:0,turns:[
    {speaker:'Mimi',text:'Da outra vez estava sem chuva. Você ainda ouve o lago com essas gotas?'},
    {speaker:'Raposinha',text:'Dessa vez eu mal ouço a água daqui.'}
  ]}];

  assert.equal(nextLead(state),null);
  const idea=wonder(state);
  assert.match(idea.question,/gotas.*barulho/);
  assert.match(idea.observation,/Mimi.*sem chuva/);
  assert.equal(idea.title,'Som');
  assert.equal(state.research.pending.atComputer,undefined);

  state.research.pending.atComputer=true;
  const get=async url=>{
    assert.match(url,/summary\/Som$/);
    return Response.json({type:'standard',title:'Som',extract:'Som é uma onda mecânica.'});
  };
  assert.equal(await researchAtComputer(state,10,get),true);
  const [finding,history]=state.research.findings;
  assert.equal(history.title,'Lago');
  assert.equal(finding.observation,idea.observation);
  assert.match(finding.followUp.question,/mesmo canto.*chuva passar/);

  state.time+=1801;
  noticeResearchConversation(state,state.conversationHistory[0],0,state.time);
  assert.equal(wonder(state),null);
});

test('new encounters can lead to research while the fox still has a different pending question',()=>{
  const state=fresh(0);
  state.animals=[{kind:'fish'},{kind:'squirrel'}];
  noticeResearch(state,'rain');
  const question='O que acontece se eu esquecer onde enterrei uma semente?';
  noticeResearchConversation(state,{topic:'shared-doubt',turns:[{speaker:'Iúna',text:question}]},1,20);
  assert.equal(wonder(state),null);
  delete state.research.pending;
  assert.equal(wonder(state).question,question);
  assert.equal(state.research.pending.subject,'seeds');
  assert.equal(state.research.pending.title,'Dispersão de sementes');
});

test('a new field comparison can use an already read source without duplicating the question',()=>{
  const state=fresh(0);
  state.research={findings:[],read:['Acústica','Som']};
  noticeFieldStudy(state,{place:'a margem aberta',observed:'Tempo: depois da chuva.',
    time:30,weather:'depois da chuva',result:'A água fazia mais barulho aqui.'});
  const pending=wonder(state);
  assert.match(pending.question,/depois que a chuva para/);
  assert.equal(pending.title,'Acústica');
});

test('saved visits with different outcomes produce a new question and a way to check it',async ()=>{
  const state=fresh(0);
  state.time=4500;
  state.research={findings:[{topic:'field:sound:margem-seco',title:'Acústica',subject:'sound',learnedAt:100}],fieldHistoryChecked:true};
  state.investigation={recent:[
    {time:4000,place:'a margem aberta',weather:'seco',result:'Mais quieto',good:false},
    {time:2000,place:'a margem aberta',weather:'chuva',result:'Mais alto',good:true}
  ]};
  const idea=wonder(state);
  assert.match(idea.question,/durante a chuva.*sem chuva.*mesma margem/);
  assert.match(idea.observation,/chuva.*mais barulho.*sem chuva.*menos barulho/);
  idea.atComputer=true;
  assert.equal(await researchAtComputer(state,1,async url=>{
    assert.match(url,/summary\/Som$/);
    return Response.json({type:'standard',title:'Som',extract:'Som é uma onda mecânica.'});
  }),true);
  assert.match(state.research.findings[0].followUp.question,/nas duas condições/);
  assert.equal(state.research.findings[1].title,'Acústica');
  const reversed={...state.investigation.recent[1],time:5000};
  noticeFieldStudy(state,reversed,state.investigation.recent);
  assert.ok(!state.research.fieldQuestions.some(entry=>entry.topic===idea.topic));
});

test('a repeated sighting only reopens a question when a meaningful condition differs',()=>{
  const state=fresh(0);
  state.perception={phase:'dia',rain:false,ownTrail:true};
  noticeTrail(state);
  const initial=state.research.fieldQuestions[0];
  noticeTrail(state);
  assert.deepEqual(state.research.fieldQuestions,[initial]);
  state.perception.rain=true;
  noticeTrail(state);
  assert.match(wonder(state).question,/rastro dura.*chove/);
});

test('different questions from the same animal can both be remembered',()=>{
  const state=fresh(0);
  state.animals=[{kind:'fish'}];
  for(const text of ['Onde a luz desaparece quando escurece?','A sombra muda quando o céu está nublado?']) {
    noticeResearchConversation(state,{topic:'shared-doubt',turns:[{speaker:'Mimi',text}]},0,state.time);
  }
  assert.equal(state.research.fieldQuestions.length,2);
  assert.notEqual(state.research.fieldQuestions[0].topic,state.research.fieldQuestions[1].topic);
});
