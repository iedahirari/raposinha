export async function synthesizeSpeech(text,key,voiceId) {
  if(typeof text!=='string'||!text.trim()||text.length>400) return null;
  const response=await fetch('https://api.inworld.ai/tts/v1/voice',{
    method:'POST',
    headers:{Authorization:`Basic ${key}`,'Content-Type':'application/json'},
    signal:AbortSignal.timeout(10000),
    body:JSON.stringify({text,voiceId,modelId:'inworld-tts-2-flash',audioConfig:{audioEncoding:'MP3'}})
  });
  if(!response.ok) {
    console.warn('Inworld speech HTTP status',response.status);
    return null;
  }
  const {audioContent}=await response.json();
  return typeof audioContent==='string'&&audioContent.length>0&&audioContent.length<=1_000_000&&
    /^[A-Za-z0-9+/]+={0,2}$/u.test(audioContent)?audioContent:null;
}
