import {advance,upgrade} from '../../../src/sim/simulation.mjs';

const minute=60_000;
const maxBatch=30*minute;
const slice=5*minute;
const dayLength=24*60*minute;

export function runUnattended(saved,now) {
  if(!saved||!Number.isFinite(saved.savedAt)||now-saved.savedAt<minute) return null;
  const state=upgrade(structuredClone(saved));
  state.suzanoClock=true;
  const through=Math.min(now,state.savedAt+maxBatch);
  const start=performance.now();
  while(through-state.savedAt>=500) {
    const summary={meals:0,naps:0,seeds:0,entries:[],learned:[]};
    const seconds=advance(state,Math.min(through,state.savedAt+slice),null,summary);
    const [latest,...older]=state.absences;
    const day=Math.floor(state.savedAt/dayLength);
    const previous=latest?.serverDay===day?latest:null;
    const session={serverDay:day,at:state.savedAt,seconds:seconds+(previous?.seconds??0),
      meals:summary.meals+(previous?.meals??0),naps:summary.naps+(previous?.naps??0),
      seeds:summary.seeds+(previous?.seeds??0),
      entries:[...summary.entries,...(previous?.entries??[])].slice(0,12),
      learned:[...new Set([...(previous?.learned??[]),...summary.learned])]};
    state.absences=[session,...(previous?older:state.absences)].slice(0,5);
    if(performance.now()-start>=650) break;
  }
  return state;
}
