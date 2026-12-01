const animalNames=new Map([
  ['o sapinho','Sapinho'],
  ['um pássaro','Pássaro'],
  ['um peixe','Peixe']
]);

export function conversationLines(message,foxLine,turns,sharedQuestion) {
  if(Array.isArray(turns)&&turns.length&&turns.every(turn=>typeof turn?.speaker==='string'&&typeof turn.text==='string')) {
    return turns.map((turn,index)=>{
      if(turn.speaker==='Raposinha'&&typeof foxLine==='string'&&foxLine.trim()) return {...turn,text:foxLine};
      if(index===0&&turn.speaker!=='Raposinha'&&typeof sharedQuestion==='string'&&sharedQuestion.trim()) {
        return {...turn,text:`Fiquei pensando: ${sharedQuestion} ${turn.text}`};
      }
      return turn;
    });
  }
  const reply=message.match(/^(.+?)(?:\s*Ele respondeu:|:) “([^”]+)”$/u);
  if(!reply) return [{speaker:'Raposinha',text:message}];
  const [,narration,text]=reply;
  const greeting=narration.match(/^Cumprimentei (.+)\.$/u);
  const animal=greeting?animalNames.get(greeting[1]):
    /^(Perguntei ao pássaro |O pássaro me chamou para avisar$)/u.test(narration)?'Pássaro':null;
  if(!animal) return [{speaker:'Raposinha',text:message}];
  return [
    {speaker:'Raposinha',text:typeof foxLine==='string'&&foxLine.trim()?foxLine:
      narration.endsWith('.')?narration:`${narration}.`},
    {speaker:animal,text}
  ];
}

export function recentConversations(state) {
  const byEvent=new Map();
  for(const events of [state.events,...(state.absences??[]).map(session=>session.entries)]) {
    for(const event of events??[]) {
      if(event.type==='conversa'&&typeof event.message==='string') {
        const key=JSON.stringify([event.time,event.message]);
        if(!byEvent.has(key)||event.foxLine) byEvent.set(key,event);
      }
    }
  }
  return [...byEvent.values()].sort((a,b)=>a.time-b.time).slice(-12);
}

export function makeConversationPanel(panel,speak) {
  const list=panel.querySelector('ol');
  const empty=panel.querySelector('p');
  const player=panel.querySelector('audio');
  const status=panel.querySelector('[role="status"]');
  let loading=false;
  let signature;
  function scrollToLatest() {
    list.scrollTop=list.scrollHeight;
  }
  panel.addEventListener('toggle',()=>{
    if(panel.open) scrollToLatest();
  });
  async function play(lines) {
    if(loading) return;
    loading=true;
    status.textContent='Preparando o áudio…';
    try {
      const {audio}=await speak(lines.map(line=>line.text).join(' ').slice(0,400));
      if(typeof audio!=='string'||!/^[A-Za-z0-9+/]+={0,2}$/u.test(audio)) throw new Error('Áudio inválido');
      player.src=`data:audio/mpeg;base64,${audio}`;
      player.hidden=false;
      status.textContent='';
      await player.play().catch(()=>{status.textContent='Toque em reproduzir para ouvir.';});
    } catch {
      status.textContent='O áudio está indisponível agora.';
    } finally {
      loading=false;
    }
  }
  return (state,canListen=false)=>{
    const entries=recentConversations(state);
    const next=JSON.stringify([canListen,entries]);
    if(next===signature) return;
    signature=next;
    const previousTop=list.scrollTop;
    const atEnd=list.scrollHeight-previousTop-list.clientHeight<12;
    list.replaceChildren(...entries.map(event=>{
      const item=document.createElement('li');
      const lines=conversationLines(event.message,event.foxLine,event.turns,event.sharedQuestion);
      for(const {speaker,text} of lines) {
        const line=document.createElement('div');
        line.className=speaker==='Raposinha'?'chat-line fox-line':'chat-line';
        const label=document.createElement('strong');
        label.textContent=speaker;
        const content=document.createElement('span');
        content.textContent=text;
        line.append(label,content);
        item.append(line);
      }
      if(canListen) {
        const button=document.createElement('button');
        button.type='button';
        button.textContent='Ouvir';
        button.className='chat-listen';
        button.addEventListener('click',()=>void play(lines));
        item.append(button);
      }
      return item;
    }));
    list.hidden=!entries.length;
    empty.hidden=entries.length>0;
    if(atEnd) scrollToLatest();
    else list.scrollTop=previousTop;
  };
}
