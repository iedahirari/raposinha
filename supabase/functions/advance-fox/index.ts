import {createClient} from 'npm:@supabase/supabase-js@2.98.0';
import {runUnattended} from './progress.mjs';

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

  const state=runUnattended(data.state,Date.now());
  if(!state) return Response.json({advanced:false,reason:'recent-save'});
  const result=await table().update({state,revision:data.revision+1})
    .eq('id',1).eq('revision',data.revision).select('revision').maybeSingle();
  if(result.error) {
    console.error('Failed to update the fox snapshot',result.error.code);
    return new Response(null,{status:502});
  }
  return Response.json({advanced:Boolean(result.data)});
});
