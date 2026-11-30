import assert from 'node:assert/strict';
import test from 'node:test';
import {maxText,validateVoice} from '../supabase/functions/fox-voice/voice.mjs';

const memories=[{id:'clima@1',text:'Começou a chover.'},{id:'encontro@2',text:'Vi um sapo.'}];

test('rejects an unknown kind or empty text',()=>{
  assert.equal(validateVoice({tipo:'grito',texto:'Oi',memorias:[]},memories),null);
  assert.equal(validateVoice({tipo:'fala',texto:'   ',memorias:[]},memories),null);
  assert.equal(validateVoice(null,memories),null);
});

test('keeps only known memory ids, once each',()=>{
  const voice=validateVoice({tipo:'pergunta',texto:'Por que chove?',
    memorias:['clima@1','clima@1','inventado@9']},memories);
  assert.deepEqual(voice.memorias,['clima@1']);
});

test('a hypothesis needs a real memory',()=>{
  assert.equal(validateVoice({tipo:'hipotese',texto:'O sapo gosta de chuva.',memorias:['inventado@9']},memories),null);
  assert.ok(validateVoice({tipo:'hipotese',texto:'O sapo gosta de chuva.',memorias:['encontro@2','clima@1']},memories));
});

test('trims spaces and cuts long text',()=>{
  assert.equal(validateVoice({tipo:'fala',texto:'  Que   frio!  ',memorias:[]},memories).texto,'Que frio!');
  assert.equal(validateVoice({tipo:'fala',texto:'a'.repeat(500),memorias:[]},memories).texto.length,maxText);
});
