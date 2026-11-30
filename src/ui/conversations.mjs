const animalNames=new Map([
  ['o sapinho','Sapinho'],
  ['um pássaro','Pássaro'],
  ['um peixe','Peixe']
]);

export function conversationLines(message) {
  const reply=message.match(/^(.+?)(?:\s*Ele respondeu:|:) “([^”]+)”$/u);
  if(!reply) return [{speaker:'Raposinha',text:message}];
  const [,narration,text]=reply;
  const greeting=narration.match(/^Cumprimentei (.+)\.$/u);
  const animal=greeting?animalNames.get(greeting[1]):
    /^(Perguntei ao pássaro |O pássaro me chamou para avisar$)/u.test(narration)?'Pássaro':null;
  if(!animal) return [{speaker:'Raposinha',text:message}];
  return [
    {speaker:'Raposinha',text:narration.endsWith('.')?narration:`${narration}.`},
    {speaker:animal,text}
  ];
}

export function recentConversations(state) {
  const byEvent=new Map();
  for(const events of [state.events,...(state.absences??[]).map(session=>session.entries)]) {
    for(const event of events??[]) {
      if(event.type==='conversa'&&typeof event.message==='string') {
        byEvent.set(JSON.stringify([event.time,event.message]),event);
      }
    }
  }
  return [...byEvent.values()].sort((a,b)=>a.time-b.time).slice(-12);
}

export function makeConversationPanel(panel) {
  const list=panel.querySelector('ol');
  const empty=panel.querySelector('p');
  let signature;
  function scrollToLatest() {
    list.scrollTop=list.scrollHeight;
  }
  panel.addEventListener('toggle',()=>{
    if(panel.open) scrollToLatest();
  });
  return state=>{
    const entries=recentConversations(state);
    const next=JSON.stringify(entries);
    if(next===signature) return;
    signature=next;
    const previousTop=list.scrollTop;
    const atEnd=list.scrollHeight-previousTop-list.clientHeight<12;
    list.replaceChildren(...entries.map(event=>{
      const item=document.createElement('li');
      for(const {speaker,text} of conversationLines(event.message)) {
        const line=document.createElement('div');
        line.className=speaker==='Raposinha'?'chat-line fox-line':'chat-line';
        const label=document.createElement('strong');
        label.textContent=speaker;
        const content=document.createElement('span');
        content.textContent=text;
        line.append(label,content);
        item.append(line);
      }
      return item;
    }));
    list.hidden=!entries.length;
    empty.hidden=entries.length>0;
    if(atEnd) scrollToLatest();
    else list.scrollTop=previousTop;
  };
}
