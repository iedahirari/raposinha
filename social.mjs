import {faunaPose} from './fauna.mjs';
import {distance} from './navigation.mjs';

const names={frog:'o sapinho',bird:'um pássaro',fish:'um peixe'};
export const friendName=animal=>names[animal.kind];

function meet(animal,id,time) {
  animal.acquaintances??={};
  const previous=animal.acquaintances[id];
  if(previous&&time-previous.last<25) return previous.visits;
  const visits=(previous?.visits??0)+1;
  animal.acquaintances[id]={visits,last:time};
  return visits;
}

export function socializeFauna(animals,time,water) {
  if(time%2!==0) return;
  const nearby=animals.flatMap((animal,id)=>water||animal.kind==='bird'?
    [{animal,id,pose:faunaPose(animal,time)}]:[]);
  for(const [index,a] of nearby.entries()) {
    for(const b of nearby.slice(index+1)) {
      if(Math.abs(a.pose.y-b.pose.y)>.55||distance(a.pose,b.pose)>1) continue;
      meet(a.animal,b.id,time);
      meet(b.animal,a.id,time);
    }
  }
}

export function shareCompany(state,index) {
  const animal=state.animals[index];
  state.social??={company:55,friends:{}};
  const previous=state.social.friends[index];
  if(previous&&state.time-previous.last<45) return false;
  const meetings=(previous?.meetings??0)+1;
  state.social.friends[index]={meetings,last:state.time,atShore:previous?.atShore??false};
  state.social.company=Math.min(100,state.social.company+(meetings>=3?32:18));
  meet(animal,'fox',state.time);
  return meetings===3;
}
