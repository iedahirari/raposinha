import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeGrid,route,walkable,distance,inPond,pond,mapRadius} from '../src/sim/navigation.mjs';

test('a rota liga origem e destino só por pontos andáveis', () => {
  const grid=makeGrid([]);
  const from={x:-6,z:0}, to={x:8,z:5};
  const path=route(grid,from,to);
  assert.ok(path&&path.length>1);
  assert.ok(distance(path[0],from)<1.5);
  assert.ok(distance(path.at(-1),to)<1.5);
  for(const p of path) assert.ok(walkable(p.x,p.z,[]),`ponto bloqueado ${p.x},${p.z}`);
});

test('a rota contorna o lago', () => {
  const grid=makeGrid([]);
  const path=route(grid,{x:pond.x-pond.rx-1.5,z:pond.z},{x:pond.x+pond.rx+1.5,z:pond.z});
  assert.ok(path);
  assert.ok(path.every(p=>!inPond(p.x,p.z)));
});

test('o raio do mapa limita onde se anda', () => {
  assert.equal(walkable(mapRadius+2,0,[]),false);
});
