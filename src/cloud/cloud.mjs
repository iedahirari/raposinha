import {supabaseUrl,supabasePublishableKey} from './supabase-config.mjs?v=2';

export const cloudConfigured=Boolean(supabaseUrl&&supabasePublishableKey);

export async function openCloud() {
  const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.98.0/+esm');
  const client=createClient(supabaseUrl,supabasePublishableKey,{auth:{persistSession:false}});
  const check=result=>{
    if(result.error) throw result.error;
    return result.data;
  };
  const row=()=>client.from('fox_progress');

  return {
    async isOwner() {
      const {session}=check(await client.auth.getSession());
      return session?check(await client.rpc('is_fox_owner')):false;
    },
    async signIn(email,password) {
      check(await client.auth.signInWithPassword({email,password}));
    },
    async signOut() {
      check(await client.auth.signOut({scope:'local'}));
    },
    async read() {
      return check(await row().select('revision,state').eq('id',1).maybeSingle());
    },
    async olderConversations(before) {
      const rows=check(await client.rpc('older_fox_conversations',{
        before_time:before.time,before_message:before.message
      }));
      return rows.map(row=>row.event).reverse();
    },
    async publish(state,revision) {
      const data={state,revision:revision===null?1:revision+1};
      const query=revision===null?row().insert({id:1,...data}):
        row().update(data).eq('id',1).eq('revision',revision);
      const saved=check(await query.select('revision,has_archive:state->hasConversationArchive').maybeSingle());
      return saved;
    },
    async ask(body) {
      return check(await client.functions.invoke('fox-voice',{body}));
    },
    async speak(text) {
      return check(await client.functions.invoke('fox-speech',{body:{text}}));
    }
  };
}
