const memoryWindow=240;
const retryAfter=40;

export function remember(state,place,outcome) {
  state.memoryGraph??={};
  const edges=state.memoryGraph[place]??=[];
  edges.unshift({outcome,time:state.time});
  if(edges.length>8) edges.pop();
}

export function foodMemory(state,place) {
  const edges=state.memoryGraph?.[place]??[];
  const last=edges[0];
  let score=0;
  for(const {outcome,time} of edges) {
    const weight=Math.max(0,1-(state.time-time)/memoryWindow);
    if(outcome==='frutas') score+=5*weight;
    if(outcome==='vazia') score-=18*weight;
  }
  return {score,blocked:last?.outcome==='vazia'&&state.time-last.time<retryAfter,
    foundFruit:edges.some(edge=>edge.outcome==='frutas')};
}

export function lastEmptyGarden(state,except) {
  let latest;
  for(const [id,edges] of Object.entries(state.memoryGraph??{})) {
    const observed=edges[0];
    if(id===except||!state.memory[id]||observed?.outcome!=='vazia'||state.time-observed.time>=retryAfter) continue;
    if(!latest||observed.time>latest.time) latest={name:state.memory[id].name,time:observed.time};
  }
  return latest?.name;
}
