import {fresh} from '../src/sim/simulation.mjs';
import {shareCompany,talkToFoxWithTurns} from '../src/sim/social.mjs';
import {enrichAnimalEncounter} from '../supabase/functions/advance-fox/animal-question.mjs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {enrichDialogue} from '../supabase/functions/advance-fox/gemini-dialogue.mjs';
import {synthesizeSpeech} from '../supabase/functions/fox-speech/inworld.mjs';
import {conversationLines,recentConversations} from '../src/ui/conversations.mjs';

test('Gemini enriches a real conversation and keeps the animal reply and original record',async t=>{
  const event={time:1,type:'conversa',
    message:'Perguntei ao pássaro se tinha visto comida. Ele respondeu: “Ainda não vi frutas por aqui hoje.”'};
  const saved={events:[event],absences:[{entries:[{...event}]}]};
  const original=event.message;
  const fala='Você viu frutinhas por aqui?';
  const fetch=t.mock.method(globalThis,'fetch',async (url,{body,headers})=>{
    assert.match(url,/gemini-3\.5-flash-lite:generateContent$/u);
    assert.equal(headers['x-goog-api-key'],'test-key');
    assert.equal(JSON.parse(JSON.parse(body).contents[0].parts[0].text).relato,original);
    return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({fala})}]}}]});
  });
  await enrichDialogue(saved,1,60_000,'test-key');
  assert.equal(fetch.mock.callCount(),0);
  await enrichDialogue(saved,0,60_000,'test-key');
  await enrichDialogue(saved,0,120_000,'test-key');
  assert.equal(fetch.mock.callCount(),1);
  assert.equal(event.message,original);
  const [latest]=recentConversations(saved);
  assert.deepEqual(conversationLines(latest.message,latest.foxLine),[
    {speaker:'Raposinha',text:fala},
    {speaker:'Pássaro',text:'Ainda não vi frutas por aqui hoje.'}
  ]);
});

test('Inworld sends short dialogue as MP3 and rejects oversized text before calling the API',async t=>{
  const fetch=t.mock.method(globalThis,'fetch',async (url,{body,headers})=>{
    assert.equal(url,'https://api.inworld.ai/tts/v1/voice');
    assert.equal(headers.Authorization,'Basic test-key');
    assert.deepEqual(JSON.parse(body),{
      text:'Oi, raposinha!',voiceId:'Ashley',modelId:'inworld-tts-2-flash',audioConfig:{audioEncoding:'MP3'}
    });
    return Response.json({audioContent:'SUQz'});
  });
  assert.equal(await synthesizeSpeech('x'.repeat(401),'test-key','Ashley'),null);
  assert.equal(fetch.mock.callCount(),0);
  assert.equal(await synthesizeSpeech('Oi, raposinha!','test-key','Ashley'),'SUQz');
  assert.equal(fetch.mock.callCount(),1);
});

test('Gemini rephrases the fox question while the animal discovery stays intact',async t=>{
  const turns=[{speaker:'Liri',text:'A água estava agitada.'},
    {speaker:'Raposinha',text:'Será que vou perceber a mesma coisa?'}];
  const event={time:2,type:'conversa',topic:'field-discovery',message:'Liri contou o que observou.',
    sharedQuestion:'Será que a água está mais calma por aqui?',turns};
  const fala='Será que vou sentir isso também?';
  const pensamento='Será que acho um canto com a água mais calma?';
  t.mock.method(globalThis,'fetch',async ()=>Response.json({
    candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({fala,pensamento})}]}}]
  }));
  await enrichDialogue({events:[event]},1,60_000,'test-key');
  assert.deepEqual(conversationLines(event.message,event.foxLine,event.turns,event.sharedQuestion),[
    {speaker:'Liri',text:`Fiquei pensando: ${pensamento} A água estava agitada.`},{speaker:'Raposinha',text:fala}
  ]);
});

test('the animal question is based on a shared encounter and survives in the chat',async t=>{
  const event={time:200,at:60_000,type:'conversa',topic:'study-comparison',message:'Mira comparou o poleiro.',
    turns:[{speaker:'Mira',text:'Quando a chuva apertou, a água chegou ao poleiro.'},
      {speaker:'Raposinha',text:'O que mudou na segunda visita?'}]};
  const recent={...event};
  const state={conversationHistory:[event],events:[recent],animals:[{thoughts:['Memória individual.']}]};
  const question='Será que fico seca nesse mesmo poleiro quando a chuva é leve?';
  const fetch=t.mock.method(globalThis,'fetch',async(url,{body,headers})=>{
    assert.match(url,/generativelanguage/u);
    assert.equal(headers['x-goog-api-key'],'test-gemini');
    const input=JSON.parse(JSON.parse(body).contents[0].parts[0].text);
    assert.deepEqual(input,{animal:'Mira',conversa:event.turns});
    return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({question})}]}}]});
  });
  assert.equal(await enrichAnimalEncounter(state,210,80_000,{gemini:'test-gemini'}),true);
  assert.equal(event.message,'Mira comparou o poleiro.');
  assert.deepEqual(recent.animalQuestion,{speaker:'Mira',text:question});
  assert.deepEqual(conversationLines(event.message,undefined,event.turns,undefined,event.animalQuestion),
    [...event.turns,{speaker:'Mira',text:question}]);
  assert.equal(await enrichAnimalEncounter(state,210,400_000,{gemini:'test-gemini'}),false);
  assert.equal(fetch.mock.callCount(),1);
});

test('OpenAI is the fallback when Gemini fails, and private thoughts produce no request',async t=>{
  const fetch=t.mock.method(globalThis,'fetch',async (url,{body,headers})=>{
    if(url.includes('googleapis')) return new Response(null,{status:503});
    assert.equal(url,'https://api.openai.com/v1/responses');
    assert.equal(headers.Authorization,'Bearer test-openai');
    assert.equal(JSON.parse(body).store,false);
    assert.match(JSON.parse(body).input,/sombra/);
    return Response.json({status:'completed',output:[{type:'message',content:
      [{type:'output_text',text:JSON.stringify({question:'A sombra muda quando o sol baixa?'})}]}]});
  });
  const event={time:2,type:'conversa',topic:'study-follow-up',message:'Nami falou sobre sombra.',
    turns:[{speaker:'Nami',text:'Aqui tem sombra no fim do dia.'}]};
  assert.equal(await enrichAnimalEncounter({events:[],animals:[{investigation:{}}]},1,120_000,
    {gemini:'test',openai:'test-openai'}),false);
  assert.equal(fetch.mock.callCount(),0);
  assert.equal(await enrichAnimalEncounter({events:[event]},1,120_000,{gemini:'test',openai:'test-openai'}),true);
  assert.equal(fetch.mock.callCount(),2);
  assert.deepEqual(event.animalQuestion,{speaker:'Nami',text:'A sombra muda quando o sol baixa?'});
});

test('all three new animals are eligible for the shared conversation APIs',async t=>{
  const mock=t.mock.method(globalThis,'fetch',async(url,{body})=>{
    const value=JSON.parse(body);
    const input=url.includes('googleapis')?JSON.parse(value.contents[0].parts[0].text):JSON.parse(value.input);
    assert.match(input.conversa[0].text,/horário|sementes|frutas/);
    const question='O que muda por aqui quando escurece?';
    return url.includes('googleapis')?
      Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify({question})}]}}]}):
      Response.json({status:'completed',output:[{type:'message',content:[
        {type:'output_text',text:JSON.stringify({question})}
      ]}]});
  });
  for(const [index,kind] of ['mouse','squirrel','opossum'].entries()) {
    const state=fresh(0);
    state.time=100;
    const animalIndex=index+7;
    const animal=state.animals[animalIndex];
    assert.equal(animal.kind,kind);
    shareCompany(state,animalIndex);
    const friend=state.social.friends[animalIndex];
    Object.assign(friend,{name:`Amigo ${index+1}`,meetings:2});
    animal.investigation={reflection:{question:'Onde encontro sementes ou frutas nesse horário?'}};
    const dialogue=talkToFoxWithTurns(state,animalIndex);
    assert.equal(dialogue.topic,'shared-doubt');
    const event={...dialogue,type:'conversa',time:state.time,companion:animalIndex};
    state.conversationHistory=[event];
    const keys=index===1?{openai:'test'}:{gemini:'test'};
    assert.equal(await enrichAnimalEncounter(state,0,120_000,keys),true);
    assert.equal(event.animalQuestion.speaker,friend.name);
    assert.ok(event.animalQuestion.text);
  }
  assert.equal(mock.mock.callCount(),3);
});
