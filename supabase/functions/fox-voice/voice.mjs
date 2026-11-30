// Shared by the edge function and the game: never trust the model's reply as is.
export const voiceKinds=['pergunta','fala','hipotese'];
export const maxText=160;

export function validateVoice(reply,memories=[]) {
  if(!reply||!voiceKinds.includes(reply.tipo)||typeof reply.texto!=='string') return null;
  const texto=reply.texto.replace(/\s+/g,' ').trim().slice(0,maxText);
  if(!texto) return null;
  const known=new Set(memories.map(memory=>memory.id));
  const memorias=[...new Set(Array.isArray(reply.memorias)?reply.memorias:[])].filter(id=>known.has(id));
  // A hypothesis must lean on something the fox really remembers.
  if(reply.tipo==='hipotese'&&!memorias.length) return null;
  return {tipo:reply.tipo,texto,memorias};
}
