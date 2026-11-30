import {createClient} from 'npm:@supabase/supabase-js@2.98.0';
import {maxText,validateVoice,voiceKinds} from './voice.mjs';

const cors={
  'Access-Control-Allow-Origin':'*',
  'Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type'
};
const reply=(body:unknown,status=200)=>body===null?new Response(null,{status,headers:cors}):
  Response.json(body,{status,headers:cors});

const instructions=`Você é a voz de uma raposinha filhote que está aprendendo sobre o mundo, como uma criança curiosa.
Fale em português do Brasil, em primeira pessoa, com frases curtas e simples (no máximo ${maxText} caracteres).
Use só o que está na percepção e nas memórias recebidas. Não invente lugares, animais ou fatos.
Escolha um tipo: "pergunta" (uma dúvida sobre o que viu), "fala" (o que sentiu ou notou) ou "hipotese" (um palpite que liga o que viu ao que lembra).
Em "memorias" coloque só os ids das memórias que você usou. Uma hipótese precisa de pelo menos uma memória.`;

const schema={
  type:'object',
  properties:{
    tipo:{type:'string',enum:voiceKinds},
    texto:{type:'string'},
    memorias:{type:'array',items:{type:'string'}}
  },
  required:['tipo','texto','memorias'],
  additionalProperties:false
};

Deno.serve(async request=>{
  if(request.method==='OPTIONS') return reply(null);
  if(request.method!=='POST') return reply(null,405);

  const url=Deno.env.get('SUPABASE_URL');
  const anon=Deno.env.get('SUPABASE_ANON_KEY');
  const openai=Deno.env.get('OPENAI_API_KEY');
  if(!url||!anon||!openai) return reply(null,503);

  // Only the fox's owner may spend OpenAI credits.
  const client=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false},
    global:{headers:{Authorization:request.headers.get('authorization')??''}}});
  const owner=await client.rpc('is_fox_owner');
  if(owner.error||owner.data!==true) return reply(null,401);

  const body=await request.json().catch(()=>null);
  if(!body||typeof body.event!=='string') return reply(null,400);
  const memories=(Array.isArray(body.memories)?body.memories:[]).slice(0,12)
    .filter((memory:any)=>typeof memory?.id==='string'&&typeof memory?.text==='string')
    .map((memory:any)=>({id:memory.id.slice(0,60),text:memory.text.slice(0,200)}));
  const input=JSON.stringify({evento:body.event.slice(0,40),
    percepcao:String(body.perception??'').slice(0,600),memorias:memories});

  const response=await fetch('https://api.openai.com/v1/responses',{
    method:'POST',
    headers:{Authorization:`Bearer ${openai}`,'Content-Type':'application/json'},
    body:JSON.stringify({
      model:Deno.env.get('OPENAI_MODEL')??'gpt-5-mini',
      instructions,
      input,
      max_output_tokens:400,
      text:{format:{type:'json_schema',name:'voz_da_raposinha',strict:true,schema}}
    })
  });
  if(!response.ok) {
    console.error('Failed to ask OpenAI',response.status);
    return reply(null,502);
  }
  const data=await response.json();
  const text=data.output?.flatMap((item:any)=>item.content??[])
    .find((part:any)=>part.type==='output_text')?.text;
  let voice=null;
  try {voice=validateVoice(JSON.parse(text),memories);} catch {}
  if(!voice) return reply(null,502);
  return reply(voice);
});
