import {advance} from '../sim/simulation.mjs?v=clareira-v2';

self.onmessage=({data:{state,now}})=>{
  const summary={meals:0,naps:0,seeds:0,entries:[],learned:[]};
  const seconds=advance(state,now,null,summary);
  self.postMessage({state,summary,seconds});
};
