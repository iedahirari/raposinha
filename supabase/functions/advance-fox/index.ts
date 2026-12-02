import {createClient} from 'npm:@supabase/supabase-js@2.98.0';
import {fetchSuzanoWeather} from '../../../src/sim/suzano.mjs';
import {runUnattended} from './progress.mjs';
import {reflectOnEncounter} from './reflection.mjs';
import {researchAtComputer} from './research.mjs';
import {enrichDialogue} from './gemini-dialogue.mjs';
import {enrichAnimalEncounter} from './animal-question.mjs';

Deno.serve(async request=>{
  if(request.method!=='POST') return new Response(null,{status:405});
  const secret=Deno.env.get('FOX_CRON_SECRET');
  if(!secret||request.headers.get('authorization')!==`Bearer ${secret}`) {
    return new Response(null,{status:401});
  }

  const url=Deno.env.get('SUPABASE_URL');
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!url||!key) return new Response(null,{status:503});
  const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const table=()=>client.from('fox_progress');
  const {data,error}=await table().select('revision,state').eq('id',1).maybeSingle();
  if(error) {
    console.error('Failed to read the fox snapshot',error.code);
    return new Response(null,{status:502});
  }
  if(!data) return Response.json({advanced:false,reason:'waiting-for-first-save'});

  const now=Date.now();
  if(now-data.state.savedAt<60_000) {
    return Response.json({advanced:false,reason:'recent-save'});
  }
  if(now-data.state.savedAt<=60*60_000) {
    try {data.state.suzanoWeather=await fetchSuzanoWeather();} catch {
      console.warn('Current Suzano weather unavailable');
    }
  }
  const state=runUnattended(data.state,now);
  if(!state) return Response.json({advanced:false,reason:'recent-save'});
  const researched=await researchAtComputer(state,now);
  const gemini=Deno.env.get('GEMINI_API_KEY');
  const openai=Deno.env.get('OPENAI_API_KEY');
  const handled=await enrichAnimalEncounter(state,data.state.time,now,{gemini,openai});
  if(!handled) {
    if(gemini) await enrichDialogue(state,data.state.time,now,gemini);
    else await reflectOnEncounter(state,data.state.time,now,openai);
  }
  const result=await table().update({state,revision:data.revision+1})
    .eq('id',1).eq('revision',data.revision).select('revision').maybeSingle();
  if(result.error) {
    console.error('Failed to update the fox snapshot',result.error.code);
    return new Response(null,{status:502});
  }
  return Response.json({advanced:Boolean(result.data),researched:researched&&Boolean(result.data)});
});
