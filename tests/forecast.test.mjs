import {decisionInputs,learnHabitat,predictHabitat} from '../src/sim/fauna-learning.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newModel,estimate,train} from '../src/sim/forecast.mjs';

const features=[1,0,0,1,0,.5,1];

test('um modelo novo não tem opinião', () => {
  assert.equal(estimate(newModel(),features),.5);
  assert.equal(estimate(null,features),.5);
});

test('aprende recompensas repetidas nas duas direções', () => {
  const good=newModel(), bad=newModel();
  for(let i=0;i<200;i++) {
    train(good,features,1);
    train(bad,features,0);
  }
  assert.ok(estimate(good,features)>.8,`otimista: ${estimate(good,features)}`);
  assert.ok(estimate(bad,features)<.2,`pessimista: ${estimate(bad,features)}`);
  assert.equal(good.visits,200);
});

test('padrão estável não faz a rede crescer', () => {
  const model=newModel();
  for(let i=0;i<400;i++) train(model,features,1);
  assert.equal(model.hidden.length,6);
});

test('o modelo sobrevive a JSON', () => {
  const model=newModel();
  for(let i=0;i<50;i++) train(model,features,i%3===0?1:0);
  const loaded=JSON.parse(JSON.stringify(model));
  assert.equal(estimate(loaded,features),estimate(model,features));
});

test('individual habitat learning extends old inputs and can grow past eight units',()=>{
  const fox={x:0,z:0,perception:{phase:'dia',rain:true,rainStrength:'forte',light:.3}};
  const spot={x:3,z:2,sheltered:true};
  const bird={energy:.8,model:newModel()};
  const otherBird={energy:.8,model:newModel()};
  const before=bird.model.hidden.map(weights=>weights.slice());
  learnHabitat(bird,spot,fox,true);
  assert.deepEqual(bird.model.hidden.map(weights=>weights.slice(0,7)),before);
  assert.equal(bird.model.hidden[0].length,decisionInputs(bird,spot,fox,false,false,true).length);
  for(let index=0;index<240;index++) learnHabitat(bird,spot,fox,index%2===0);
  assert.ok(bird.model.hidden.length>8);
  assert.equal(otherBird.model.hidden.length,6);
  const restored=JSON.parse(JSON.stringify(bird));
  assert.equal(predictHabitat(restored,spot,fox),predictHabitat(bird,spot,fox));
  assert.equal(restored.habitatVisits,241);
});
