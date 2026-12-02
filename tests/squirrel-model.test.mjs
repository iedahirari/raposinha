import {test} from 'node:test';
import assert from 'node:assert/strict';
import {squirrelMotion,squirrelParts} from '../src/ui/squirrel-model.mjs';

const ground={x:0,y:.02,z:0};

test('the squirrel follows its travel, climb and arrival states',()=>{
  const animal={from:ground,to:{x:4,y:.02,z:1},start:0,arrive:1.5};
  const run=squirrelMotion(animal,{moving:true},.55);
  assert.equal(run.mode,'bound');
  assert.ok(run.run>.9);
  assert.notDeepEqual(squirrelParts(run),squirrelParts(squirrelMotion(animal,{moving:true},.9)));
  const still=squirrelMotion(animal,{moving:true},.55,true);
  assert.equal(still.stride,0);
  assert.equal(still.bounce,0);

  animal.to={...animal.to,y:1.6};
  const climb=squirrelMotion(animal,{moving:true},.55);
  assert.equal(climb.mode,'climb');
  assert.ok(climb.climb>.9);
  assert.equal(squirrelMotion(animal,{moving:false},1.5).run,0);
});

test('a stationary visit to roots lifts the paws and shows a seed for a few seconds',()=>{
  const animal={from:ground,to:{...ground,id:'raiz-encosta'},start:0,arrive:0};
  const held=squirrelMotion(animal,{moving:false},1);
  const after=squirrelMotion(animal,{moving:false},6);
  assert.equal(held.mode,'seed');
  assert.equal(held.seed,1);
  assert.equal(after.mode,'sit');
  assert.equal(after.seed,0);
  assert.notDeepEqual(squirrelParts(held),squirrelParts(after));
  animal.to={...ground,id:'claro-trilha'};
  assert.equal(squirrelMotion(animal,{moving:false},1).seed,0);
});
