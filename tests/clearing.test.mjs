import assert from 'node:assert/strict';
import test from 'node:test';
import {callFox,fresh,tick} from '../src/sim/simulation.mjs';
import {applyCareAction} from '../src/ui/care-progress.mjs';
import {returnLetter} from '../src/ui/notebook.mjs';

test('only a new valid garden costs a seed, including after replay',()=>{
  const state=fresh(0);
  state.seeds=1;
  const apply=(sequence,building)=>applyCareAction(state,{session:'owner',sequence,building});
  const garden={type:'horta',x:-2,z:4};
  assert.equal(apply(1,{...garden,x:0,z:100}),false);
  assert.equal(state.seeds,1);
  assert.equal(apply(2,garden),true);
  assert.equal(apply(2,garden),true);
  assert.equal(apply(3,garden),true);
  assert.equal(state.seeds,0);
  assert.equal(state.buildings.length,1);
  assert.equal(apply(4,{type:'horta',x:-2,z:-4}),false);
  assert.equal(apply(5,{type:'toca',x:-2,z:-4}),true);
});

test('a call respects sleep and hunger and only close friends approach',()=>{
  const state=fresh(0);
  const point={x:-3,z:1};
  callFox(state,point);
  assert.equal(state.activity.kind,'greeting');
  assert.equal(state.callTarget,undefined);
  const friend=Object.assign(fresh(0),{affinity:70,suzanoClock:false});
  callFox(friend,point);
  tick(friend);
  assert.equal(friend.activity.kind,'greet');
  const hungry=Object.assign(fresh(0),{affinity:70,hunger:90});
  callFox(hungry,point);
  assert.equal(hungry.callTarget,undefined);
  const sleeping=Object.assign(fresh(0),{affinity:70,action:'Dormindo'});
  callFox(sleeping,point);
  assert.equal(sleeping.callTarget,undefined);
});

test('letters summarize saved activity and keep the same marker when the same story is resaved',()=>{
  const session={serverDay:10,at:100,entries:[
    {type:'refeição',message:'Comi frutas.'},
    {type:'encontro',message:'Vi o sapinho.'},
    {type:'encontro',message:'Vi o sapinho.'},
    {type:'clima',message:'Ouvi a chuva.'}
  ],learned:['Achei abrigo.']};
  const letter=returnLetter([session]);
  assert.deepEqual(letter.messages,['Vi o sapinho.','Ouvi a chuva.','Achei abrigo.']);
  assert.equal(returnLetter([{...session,at:102}]).key,letter.key);
  assert.equal(returnLetter([{at:103,entries:[]}]),null);
});
