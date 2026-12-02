import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,upgrade,advance,tick,stepSeconds,walkable,worldBuildings} from '../src/sim/simulation.mjs';

import {distance,hasPond,makeGrid,route} from '../src/sim/navigation.mjs';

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

test('six wild plants are reachable and an old building keeps its original site',()=>{
  const fox=fresh(2);
  const first=worldBuildings(fox).find(place=>place.wildFruit&&place.name.includes('amoreira'));
  assert.ok(!fox.memory[`horta:${first.x}:${first.z}`]);
  const existing={type:'horta',name:'horta plantada',x:first.x,z:first.z};
  fox.buildings.push(existing);
  const places=worldBuildings(fox);
  const plants=places.filter(place=>place.wildFruit);
  assert.equal(plants.length,6);
  assert.ok(places.includes(existing));
  assert.ok(distance(plants.find(place=>place.name===first.name),existing)>=2);
  assert.ok(hasPond(places));
  const grid=makeGrid(places);
  for(const plant of plants) {
    const entrance={x:plant.x,z:plant.z+1};
    assert.ok(walkable(entrance.x,entrance.z,places,true));
    assert.deepEqual(route(grid,fox,entrance).at(-1),entrance);
  }
});

test('a hungry fox follows the scent and one wild plant regrows on its own schedule',()=>{
  const fox=fresh(night);
  const plants=worldBuildings(fox).filter(place=>place.wildFruit);
  const plant=plants.find(place=>place.name.includes('pitangueira'));
  const id=`horta:${plant.x}:${plant.z}`;
  Object.assign(fox,{x:plant.x,z:plant.z-4.5,energy:95,hunger:10});
  tick(fox,null,null,night);
  assert.equal(fox.memory[id],undefined);
  Object.assign(fox,{x:plant.x,z:plant.z-4.5,hunger:90,activity:null});
  tick(fox,null,null,night+500);
  assert.match(fox.events.find(event=>event.message.includes(plant.name)).message,/Farejei/);
  for(let i=2;i<80&&fox.action!=='Comendo';i++) tick(fox,null,null,night+i*500);
  assert.equal(fox.action,'Comendo');
  assert.equal(fox.stores[id],fox.time+plant.regrowsIn);
  for(const other of plants.filter(place=>place!==plant)) assert.equal(fox.stores[`horta:${other.x}:${other.z}`],undefined);
  const readyAt=fox.stores[id];
  Object.assign(fox,{x:plant.x,z:plant.z+1,time:readyAt-.5,hunger:90,activity:null});
  tick(fox,null,null,night+readyAt*1000);
  assert.equal(fox.stores[id],readyAt+plant.regrowsIn);
});

test('an old save receives three autonomous mammals without moving animal identities',()=>{
  const state=fresh(night);
  state.animals=state.animals.slice(0,7);
  state.animals[1].identity={name:'Mira'};
  state.social={company:55,friends:{1:{name:'Mira',meetings:3}}};
  const restored=upgrade(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(restored.animals.slice(0,7),state.animals);
  assert.deepEqual(restored.animals.slice(7).map(animal=>animal.kind),['mouse','squirrel','opossum']);
  assert.equal(restored.social.friends[1].name,'Mira');
  assert.deepEqual(upgrade(JSON.parse(JSON.stringify(restored))).animals,restored.animals);
});

test('the mouse hunt records the escape without an animal meal',()=>{
  const state=fresh(night);
  const index=state.animals.findIndex(animal=>animal.kind==='mouse');
  const mouse=state.animals[index];
  state.time=10;
  const cue={x:mouse.to.x,z:mouse.to.z,until:25,prey:index};
  Object.assign(state,{x:mouse.to.x-.8,z:mouse.to.z,hunger:65,energy:82,rustle:cue,
    activity:{kind:'pounce',cue,id:'capim:rato',until:10.5}});
  Object.assign(mouse,{start:10,arrive:13,next:30,from:mouse.to});
  tick(state,null,null,night);
  assert.ok(state.events.some(event=>event.type==='caça'&&event.message.includes('disparou')));
  assert.equal(state.events.some(event=>event.type==='refeição'),false);
  assert.ok(state.hunger>=65);
  assert.ok(state.animals[index].fleeUntil>state.time);
});
