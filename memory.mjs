const memoryWindow=240;
const retryAfter=40;

export function remember(state,place,outcome,context={}) {
  state.memoryGraph??={};
  const edges=state.memoryGraph[place]??=[];
  edges.unshift({outcome,time:state.time,phase:state.perception?.phase,...context});
  if(edges.length>8) edges.pop();
}

export function foodMemory(state,place) {
  const edges=state.memoryGraph?.[place]??[];
  const last=edges[0];
  let score=0;
  let evidence;
  for(const {outcome,time} of edges) {
    const weight=Math.max(0,1-(state.time-time)/memoryWindow);
    if(weight>0&&!evidence&&(outcome==='frutas'||outcome==='vazia')) evidence={outcome,time};
    if(outcome==='frutas') score+=5*weight;
    if(outcome==='vazia') score-=18*weight;
  }
  return {score,blocked:last?.outcome==='vazia'&&state.time-last.time<retryAfter,
    evidence};
}

export function lastEmptyGarden(state,except) {
  let latest;
  for(const [id,edges] of Object.entries(state.memoryGraph??{})) {
    const observed=edges[0];
    if(id===except||!state.memory[id]||observed?.outcome!=='vazia'||state.time-observed.time>=retryAfter) continue;
    if(!latest||observed.time>latest.time) latest={place:id,name:state.memory[id].name,time:observed.time,outcome:observed.outcome};
  }
  return latest;
}

export const shoreId='margem do lago';

export function shoreMemory(state) {
  const experiences=state.memoryGraph?.[shoreId]??[];
  const phase=state.perception?.phase;
  const wildlife=experiences.find(edge=>edge.outcome==='encontro'&&edge.phase===phase&&
    state.time-edge.time<Math.max(memoryWindow,864));
  const lastVisit=experiences.find(edge=>edge.outcome==='água');
  return {evidence:wildlife??lastVisit,score:wildlife?state.curiosity*.12:0};
}

export function fruitPattern(state,place,phase) {
  const visits=(state.memoryGraph?.[place]??[]).filter(visit=>visit.phase&&
    (visit.outcome==='frutas'||visit.outcome==='vazia'));
  const recent=visits.filter(visit=>visit.phase===phase).slice(0,2);
  const disrupted=visits.find(visit=>{
    if(visit.phase===phase||visit.outcome!=='vazia') return false;
    const samples=visits.filter(item=>item.phase===visit.phase);
    return samples[0]===visit&&samples.slice(1,3).length===2&&
      samples.slice(1,3).every(item=>item.outcome==='frutas');
  });
  return {recent,disrupted};
}
