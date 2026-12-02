import {collectConversationHistory} from '../sim/conversation-history.mjs';

const animalNames=new Map([
  ['o sapinho','Sapinho'],
  ['um pássaro','Pássaro'],
  ['um peixe','Peixe']
]);

export function conversationLines(message,foxLine,turns,sharedQuestion,animalQuestion) {
  if(Array.isArray(turns)&&turns.length&&turns.every(turn=>typeof turn?.speaker==='string'&&typeof turn.text==='string')) {
    const firstFoxTurn=turns.findIndex(turn=>turn.speaker==='Raposinha');
    const lines=turns.map((turn,index)=>{
      if(index===firstFoxTurn&&typeof foxLine==='string'&&foxLine.trim()) return {...turn,text:foxLine};
      if(index===0&&turn.speaker!=='Raposinha'&&typeof sharedQuestion==='string'&&sharedQuestion.trim()) {
        return {...turn,text:`Fiquei pensando: ${sharedQuestion} ${turn.text}`};
      }
      return turn;
    });
    if(typeof animalQuestion?.text==='string'&&lines.some(turn=>turn.speaker===animalQuestion.speaker&&turn.speaker!=='Raposinha'))
      lines.push(animalQuestion);
    return lines;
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

export function recentConversations(state,count=12) {
  return (state.conversationHistory??collectConversationHistory(state)).slice(-count);
}

const clock=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'});

export function makeConversationPanel(panel,speak,readOlder) {
  const list=panel.querySelector('ol');
  const empty=panel.querySelector('p');
  const player=panel.querySelector('audio');
  const status=panel.querySelector('[role="status"]');
  const older=panel.querySelector('.chat-older');
  let loading=false,loadingOlder=false,archiveExhausted=false;
  let loadedHistory=[],previousLive=[];
  let signature;
  let count=12,latestState,latestCanListen;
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
  function key(event) {
    return JSON.stringify([event.time,event.message]);
  }

  function combine(olderEntries,recentEntries) {
    const unique=new Map([...olderEntries,...recentEntries].map(event=>[key(event),event]));
    return [...unique.values()].sort((a,b)=>a.time-b.time||
      (a.message<b.message?-1:a.message>b.message?1:0));
  }

  older?.addEventListener('click',async()=>{
    if(loadingOlder||!latestState) return;
    const height=list.scrollHeight;
    const top=list.scrollTop;
    const history=combine(loadedHistory,previousLive);
    if(history.length<count+12&&latestState.hasConversationArchive&&readOlder&&!archiveExhausted&&history.length) {
      loadingOlder=true;
      older.disabled=true;
      try {
        const page=await readOlder(history[0]);
        loadedHistory=combine(page,loadedHistory);
        archiveExhausted=page.length<12;
        status.textContent='';
      } catch {
        status.textContent='Não consegui carregar as conversas anteriores. Tente novamente.';
        return;
      } finally {
        loadingOlder=false;
        older.disabled=false;
      }
    }
    count+=12;
    render(latestState,latestCanListen);
    list.scrollTop=top+list.scrollHeight-height;
    if(older.hidden) list.focus();
  });
  function render(state,canListen=false) {
    latestState=state;
    latestCanListen=canListen;
    const live=state.conversationHistory??collectConversationHistory(state);
    if(state.hasConversationArchive&&live.length&&previousLive.length&&count>12) {
      const oldest=live[0];
      const displaced=previousLive.filter(event=>event.time<oldest.time||
        event.time===oldest.time&&event.message<oldest.message);
      if(displaced.length) loadedHistory=combine(loadedHistory,displaced);
    }
    previousLive=live.slice();
    const history=loadedHistory.length?combine(loadedHistory,live):live;
    const entries=history.slice(-count);
    if(older) older.hidden=history.length<=count&&!(state.hasConversationArchive&&!archiveExhausted&&readOlder);
    const next=JSON.stringify([canListen,entries]);
    if(next===signature) return;
    signature=next;
    const previousTop=list.scrollTop;
    const atEnd=list.scrollHeight-previousTop-list.clientHeight<12;
    list.replaceChildren(...entries.map(event=>{
      const item=document.createElement('li');
      if(Number.isFinite(event.at)) {
        const date=new Date(event.at);
        if(Number.isFinite(date.valueOf())) {
          const time=document.createElement('time');
          time.className='chat-time';
          time.dateTime=date.toISOString();
          time.textContent=clock.format(date);
          time.title=event.estimatedAt?'Horário estimado da clareira em Suzano':'Horário da clareira em Suzano';
          item.append(time);
        }
      }
      const lines=conversationLines(event.message,event.foxLine,event.turns,event.sharedQuestion,event.animalQuestion);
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
  }
  return render;
}
