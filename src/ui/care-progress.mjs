import {advance,distance,reward,walkable,wildlife} from '../sim/simulation.mjs?v=investigacoes-1';
import {hasPond} from '../sim/navigation.mjs?v=clareira-2';

export function canPlaceBuilding(state,spot) {
  const buildings=[...wildlife,...state.buildings];
  return walkable(spot.x,spot.z)&&(!hasPond(buildings)||hasPond([spot]))&&
    buildings.every(building=>distance(building,spot)>=2);
}

export function applyCareAction(state,action) {
  const applied=state.appliedCareActions??={};
  if((applied[action.session]??0)>=action.sequence) return true;
  applied[action.session]=action.sequence;
  if(action.building) {
    const spot=action.building;
    if(state.buildings.some(building=>building.x===spot.x&&building.z===spot.z&&building.type===spot.type)) return true;
    if(!canPlaceBuilding(state,spot)) return false;
    state.buildings.push(spot);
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
