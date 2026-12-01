import {createClient} from 'npm:@supabase/supabase-js@2.98.0';
import {synthesizeSpeech} from './inworld.mjs';

const headers={
  'Access-Control-Allow-Origin':'*',
  'Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods':'POST, OPTIONS',
  'Cache-Control':'no-store'
};

Deno.serve(async request=>{
  if(request.method==='OPTIONS') return new Response(null,{status:204,headers});
  if(request.method!=='POST') return new Response(null,{status:405,headers});
  const url=Deno.env.get('SUPABASE_URL');
  const anon=Deno.env.get('SUPABASE_ANON_KEY');
  if(!url||!anon) return new Response(null,{status:503,headers});
  const client=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false},
    global:{headers:{Authorization:request.headers.get('authorization')??''}}});
  const owner=await client.rpc('is_fox_owner');
  if(owner.error||owner.data!==true) return new Response(null,{status:401,headers});
  const key=Deno.env.get('INWORLD_API_KEY');
  if(!key) return new Response(null,{status:503,headers});
  const input=await request.json().catch(()=>null);
  if(typeof input?.text!=='string'||!input.text.trim()||input.text.length>400) {
    return new Response(null,{status:400,headers});
  }
  try {
    const voiceId=Deno.env.get('INWORLD_VOICE_ID')??'Ashley';
    const audio=await synthesizeSpeech(input.text,key,voiceId);
    if(audio) return Response.json({audio},{headers});
  } catch {
    console.warn('Inworld speech unavailable');
  }
  return new Response(null,{status:502,headers});
});
