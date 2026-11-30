import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh} from '../src/sim/simulation.mjs';
import {runUnattended} from '../supabase/functions/advance-fox/progress.mjs';

const minute=60_000;
const save=now=>JSON.parse(JSON.stringify(fresh(now)));

test('não roda com menos de um minuto ou save inválido', () => {
  assert.equal(runUnattended(save(0),30_000),null);
  assert.equal(runUnattended(null,minute*5),null);
  assert.equal(runUnattended({savedAt:'x'},minute*5),null);
});

test('cada execução simula no máximo 10 minutos', () => {
  const state=runUnattended(save(0),5*60*minute);
  assert.equal(state.savedAt,10*minute);
  assert.equal(state.absences[0].seconds,600);
  assert.equal(state.suzanoClock,true);
});

test('execuções no mesmo dia somam na mesma ausência', () => {
  const first=runUnattended(save(0),60*minute);
  const second=runUnattended(first,60*minute);
  assert.equal(second.savedAt,20*minute);
  assert.equal(second.absences[0].seconds,1200);
  assert.equal(second.absences.length,first.absences.length);
});

test('não altera o save original', () => {
  const original=save(0);
  const copy=JSON.stringify(original);
  runUnattended(original,60*minute);
  assert.equal(JSON.stringify(original),copy);
});
