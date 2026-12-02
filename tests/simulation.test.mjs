import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,upgrade,advance,tick,stepSeconds,walkable} from '../src/sim/simulation.mjs';

const hour=3_600_000;
const midday=Date.UTC(2026,11,1,15);
const night=Date.UTC(2026,11,2,2);
const snapshot=state=>JSON.parse(JSON.stringify(state));

test('a mesma semente produz o mesmo dia', () => {
  const a=fresh(123), b=fresh(123);
  advance(a,123+hour);
  advance(b,123+hour);
  assert.deepEqual(snapshot(a),snapshot(b));
});

test('sementes diferentes levam a caminhos diferentes', () => {
  const a=fresh(1), b=fresh(2);
  advance(a,1+hour);
  advance(b,2+hour);
  assert.notDeepEqual([a.x,a.z,a.rng],[b.x,b.z,b.rng]);
});

test('advance conta os passos e move o savedAt', () => {
  const state=fresh(0);
  const seconds=advance(state,10*60_000);
  assert.equal(seconds,600);
  assert.equal(state.savedAt,10*60_000);
  assert.equal(stepSeconds,.5);
});

test('advance ignora relógio voltando no tempo', () => {
  const state=fresh(hour);
  assert.equal(advance(state,0),0);
  assert.equal(state.savedAt,0);
});

test('a raposinha fica dentro da clareira e com valores válidos', () => {
  const state=fresh(7);
  for(let step=0;step<20_000;step++) {
    tick(state);
    assert.ok(Number.isFinite(state.x)&&Number.isFinite(state.z),`posição inválida no passo ${step}`);
  }
  assert.ok(walkable(state.x,state.z,state.buildings,true),`fora da área andável: ${state.x},${state.z}`);
  for(const key of ['hunger','energy']) {
    assert.ok(state[key]>=0&&state[key]<=100,`${key} fora de 0..100: ${state[key]}`);
  }
});

test('upgrade migra um save sem versão para a versão 3', () => {
  const legacy={savedAt:5000,x:0,z:1,angle:0,hunger:30,energy:80,seeds:0,time:0,
    action:'Explorando',buildings:[],journal:['Acordei na clareira.']};
  const state=upgrade(legacy);
  assert.equal(state.version,3);
  assert.equal(state.rng,5000);
  assert.ok(Object.keys(state.memory).length>0);
  assert.deepEqual(state.stores,{});
});

test('upgrade renomeia a rocha abrigada de saves v2', () => {
  const saved=snapshot(fresh(5));
  saved.version=2;
  saved.journal.push('Cochilei na rocha abrigada.');
  saved.events.push({time:1,type:'interação',message:'Voltei para a rocha abrigada.'});
  const state=upgrade(saved);
  assert.equal(state.version,3);
  const text=JSON.stringify([state.journal,state.events]);
  assert.ok(!text.includes('rocha abrigada'),text);
});

test('upgrade é estável depois de salvar e carregar', () => {
  const state=fresh(9);
  advance(state,9+hour);
  const once=upgrade(snapshot(state));
  const twice=upgrade(snapshot(once));
  assert.deepEqual(snapshot(twice),snapshot(once));
});

test('só procura frutas com fome e interrompe uma busca antiga se já estiver saciada',()=>{
  const fox=Object.assign(fresh(night),{x:-5,z:3,hunger:40,
    rustle:{x:-5,z:3,until:20,fruit:true}});
  tick(fox,null,null,night);
  assert.notEqual(fox.activity?.kind,'eat');
  assert.notEqual(fox.activity?.kind,'stalk');

  Object.assign(fox,{x:-4,z:3,hunger:70,activity:null});
  tick(fox,null,null,night);
  assert.equal(fox.activity?.kind,'eat');

  fox.hunger=8;
  tick(fox,null,null,night);
  assert.notEqual(fox.activity?.kind,'eat');
  assert.equal(fox.events.some(event=>event.type==='refeição'),false);

  fox.activity={kind:'pounce',cue:fox.rustle,id:'capim:-5:3',until:fox.time};
  tick(fox,null,null,night);
  assert.notEqual(fox.activity?.kind,'pounce');
  assert.equal(fox.events.some(event=>event.type==='refeição'),false);
});

test('o mesmo nível de cansaço pede sono durante o dia, mas permite atividade à noite',()=>{
  const scenario=at=>Object.assign(fresh(at),{x:5,z:-4,energy:55,hunger:30});
  const dayFox=scenario(midday),nightFox=scenario(night);
  tick(dayFox,null,null,midday);
  tick(nightFox,null,null,night);
  assert.equal(dayFox.action,'Dormindo');
  assert.notEqual(nightFox.action,'Dormindo');

  const energy=dayFox.energy;
  const hunger=dayFox.hunger;
  for(let step=1;step<=600;step++) tick(dayFox,null,null,midday+step*500);
  assert.equal(dayFox.action,'Dormindo');
  assert.ok(dayFox.energy>energy);
  assert.ok(dayFox.hunger-hunger<1);

  dayFox.hunger=92;
  tick(dayFox,null,null,midday+601*500);
  assert.notEqual(dayFox.action,'Dormindo');
});

test('no relógio de Suzano a fome aumenta aos poucos depois de uma refeição',()=>{
  const fox=Object.assign(fresh(night),{x:-5,z:3,hunger:70,energy:98,suzanoClock:true});
  advance(fox,night+500);
  assert.equal(fox.hunger,8);
  advance(fox,night+5*60_000);
  assert.ok(fox.hunger>8&&fox.hunger<10);
  assert.equal(fox.events.filter(event=>event.type==='refeição').length,1);
});
