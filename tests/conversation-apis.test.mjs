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
