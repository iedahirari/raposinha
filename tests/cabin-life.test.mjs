import assert from 'node:assert/strict';
import test from 'node:test';
import {birdPerch,foxHome,noticeResearch} from '../src/sim/cabin-life.mjs';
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
