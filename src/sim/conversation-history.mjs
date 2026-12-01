export function collectConversationHistory(state) {
  const history=new Map();
  const sources=state.hasConversationArchive?[state.conversationHistory]:[
    ...(state.absences??[]).map(session=>session.entries),
    state.events,
    state.conversationHistory
  ];
  for(const events of sources) {
    for(const event of events??[]) {
      if(event.type!=='conversa'||typeof event.message!=='string'||!Number.isFinite(event.time)) continue;
      const key=JSON.stringify([event.time,event.message]);
      const previous=history.get(key);
      const merged=previous?{...previous,...event}:event;
      if(previous?.foxLine&&!event.foxLine) {
        merged.foxLine=previous.foxLine;
        merged.sharedQuestion=previous.sharedQuestion??event.sharedQuestion;
      }
      if(previous&&!previous.estimatedAt&&previous.at&&event.estimatedAt) {
        merged.at=previous.at;
        delete merged.estimatedAt;
      }
      history.set(key,merged);
    }
  }
  return [...history.values()].sort((a,b)=>a.time-b.time).map(event=>{
    if(Number.isFinite(event.at)||!Number.isFinite(state.time)||!Number.isFinite(state.savedAt)) return event;
    const at=state.savedAt-(state.time-event.time)*1000;
    return at>0?{...event,at,estimatedAt:true}:event;
  });
}
