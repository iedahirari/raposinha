import {advance,callFox,distance,reward,walkable,worldBuildings} from '../sim/simulation.mjs?v=comparar-experiencias-1';
import {hasPond} from '../sim/navigation.mjs?v=clareira-2';

export function canPlaceBuilding(state,spot) {
  const buildings=worldBuildings(state);
  return distance(state,spot)>=1.2&&walkable(spot.x,spot.z)&&(!hasPond(buildings)||hasPond([spot]))&&
    buildings.every(building=>distance(building,spot)>=(building.stone||building.type==='birdhouse'?2.35:2));
}

export function applyCareAction(state,action) {
  const applied=state.appliedCareActions??={};
  if((applied[action.session]??0)>=action.sequence) return true;
  applied[action.session]=action.sequence;
  if(action.building) {
    const spot=action.building;
    if(state.buildings.some(building=>building.x===spot.x&&building.z===spot.z&&building.type===spot.type)) return true;
    if(!canPlaceBuilding(state,spot)) return false;
    if(spot.type==='horta') {
      if(state.seeds<1) return false;
      state.seeds--;
    }
    state.buildings.push(spot);
  } else if(action.call) {
    callFox(state,action.call);
  } else {
    reward(state,action.playing);
  }
  return true;
}

export function replayCareActions(state,actions,through) {
  let rejectedBuilding=false;
  for(const action of actions) {
    advance(state,Math.max(state.savedAt,action.at));
    if(!applyCareAction(state,action)) rejectedBuilding=true;
  }
  advance(state,Math.max(state.savedAt,through));
  return rejectedBuilding;
}
