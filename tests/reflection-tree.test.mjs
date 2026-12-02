import assert from 'node:assert/strict';
import test from 'node:test';
import {fresh,tick,upgrade} from '../src/sim/simulation.mjs';
import {hearShelterObservation,shelterWeight} from '../src/sim/reflection-tree.mjs';

const now=Date.parse('2026-12-02T12:00:00Z');
const canopy={x:8,z:2,type:'copa',index:1,name:'sombra da árvore em (7, 2)'};
const place='copa:8:2';

function checkCanopy(state,rainStrength) {
  Object.assign(state,{
    x:canopy.x,z:canopy.z,
    suzanoWeather:{observedAt:now,cloud:.7,rain:true,rainStrength},
    activity:{kind:'shelter',id:place,b:canopy,to:canopy,path:[],index:0,reason:{}}
  });
  tick(state,null,null,now);
}

test('a stronger rain can change a conclusion and affect shelter choice after reloading',()=>{
  let state=fresh(now);
  checkCanopy(state,'leve');
  const observations=()=>state.reflections.rain.branches[1].observations;
  assert.equal(observations()[0].outcome,'seco');
  assert.equal(observations()[0].revision,undefined);
  state=upgrade(JSON.parse(JSON.stringify(state)));
  checkCanopy(state,'forte');
  assert.deepEqual(observations().map(item=>[item.strength,item.outcome]),[['forte','molhado'],['leve','seco']]);
  assert.match(observations()[0].revision,/Da outra vez.*fiquei seca.*chuva leve.*chuva forte.*gotas me alcançaram/u);
  assert.ok(state.thoughts.some(thought=>thought.message===observations()[0].revision));
  const visits=state.memoryGraph[place];
  const strongest=shelterWeight(state,visits);
  assert.ok(strongest<shelterWeight(state,[{weather:'chuva',rainStrength:'forte',outcome:'seco'}]));
  state.perception.rainStrength='leve';
  assert.ok(shelterWeight(state,visits)>strongest);
  checkCanopy(state,'forte');
  assert.equal(observations().length,2);
});

test('saved shelter observations and the bird’s report retain their separate origins',()=>{
  const old=fresh(now);
  old.rainExperience={time:10,phase:'dia'};
  old.memoryGraph={[place]:[{time:12,intention:'shelter',weather:'chuva',outcome:'seco'}]};
  const state=upgrade(old);
  const study={context:'dia|chuva',place:'o poleiro perto da margem',result:'As gotas chegavam ao poleiro aberto.'};
  hearShelterObservation(state,'Mira',study);
  hearShelterObservation(state,'Mira',study);
  const [,tree,bird]=state.reflections.rain.branches;
  assert.deepEqual(tree.observations.map(item=>[item.source,item.time]),[['observação',12]]);
  assert.deepEqual(bird.observations.map(item=>[item.source,item.report]),[['Mira',study.result]]);
});
