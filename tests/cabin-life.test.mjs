import assert from 'node:assert/strict';
import test from 'node:test';
import {birdPerch,foxHome,nextLead,noticeResearch,wonder} from '../src/sim/cabin-life.mjs';
import {fresh,tick,worldBuildings} from '../src/sim/simulation.mjs';
import {stepFauna} from '../src/sim/fauna.mjs';
import {researchAtComputer} from '../supabase/functions/advance-fox/research.mjs';

test('the existing cabin hosts birds and stays in the saved world',()=>{
  const state=fresh(0);
  const cabin={type:'toca',name:'toca de madeira',x:-3,z:3};
  state.buildings.push(cabin);
  const buildings=worldBuildings(state);
  const house=buildings.find(item=>item.type==='birdhouse');
  assert.deepEqual({x:house.x,z:house.z},{x:cabin.x,z:cabin.z});
  assert.deepEqual(state.buildings,[cabin]);
  assert.equal(buildings.filter(item=>item.type==='toca').length,1);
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
  state.research={findings:['frog','bird','rain','fish','fox','moon','seed','fruit','lake','cloud']
    .map(topic=>({topic,title:topic,learnedAt:0,leads:[]}))};
  assert.equal(wonder(state),null);
  state.research.findings[0].title='Anura';
  state.research.findings[0].leads=['Bolsa de valores','Girino','Anfíbio'];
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
  assert.equal(state.research.findings[0].question,`O que é ${title}?`);
  assert.equal(state.research.findings[0].from,'Anura');
  assert.deepEqual(state.research.findings[0].leads,['Metamorfose']);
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
