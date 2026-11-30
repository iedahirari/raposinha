import {advance} from './simulation.mjs';

self.onmessage=({data:{state,now}})=>{
  const summary={meals:0,naps:0,seeds:0,entries:[]};
  const seconds=advance(state,now,null,summary);
  self.postMessage({state,summary,seconds});
};
