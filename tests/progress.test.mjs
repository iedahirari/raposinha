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

test('a recuperação processa no máximo 30 minutos sem saltar passos', () => {
  const state=runUnattended(save(0),5*60*minute);
  assert(state.savedAt>=5*minute&&state.savedAt<=30*minute);
  assert.equal(state.time,state.savedAt/1000);
  assert.equal(state.absences[0].seconds,state.time);
  assert.equal(state.suzanoClock,true);
});

test('execuções no mesmo dia somam na mesma ausência', () => {
  const first=runUnattended(save(0),60*minute);
  const second=runUnattended(first,60*minute);
  assert(second.savedAt>first.savedAt);
  assert.equal(second.absences[0].seconds,second.time);
  assert.equal(second.absences.length,first.absences.length);
});

test('não altera o save original', () => {
  const original=save(0);
  const copy=JSON.stringify(original);
  runUnattended(original,60*minute);
  assert.equal(JSON.stringify(original),copy);
});
