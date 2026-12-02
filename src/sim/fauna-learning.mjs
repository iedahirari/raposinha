import {estimate,newModel,train} from './forecast.mjs';
import {distance,mapRadius} from './navigation.mjs';

const phases=['amanhecer','dia','entardecer','noite'];

export function decisionInputs(animal,point,fox,company,rest,study=false) {
  const {phase,rain,rainStrength,light}=fox.perception??{};
  return [point.x/mapRadius,point.z/mapRadius,animal.energy??1,Number(company),
    Math.min(1,distance(point,fox)/4),Number(rest),1,
    ...phases.map(value=>Number(value===phase)),light??0,
    rain?rainStrength==='forte'?1:.55:0,Number(study),Number(Boolean(point.sheltered))];
}

// Reutiliza os pesos do animal. O indicador de investigação distingue um
// resultado observado de uma decisão de movimento ou de descanso.
function habitatInputs(animal,point,fox) {
  return decisionInputs(animal,point,fox,false,false,true);
}

export function predictHabitat(animal,point,fox) {
  if(!animal.habitatVisits) return .5;
  return estimate(animal.model,habitatInputs(animal,point,fox));
}

export function learnHabitat(animal,point,fox,good) {
  animal.model??=newModel();
  train(animal.model,habitatInputs(animal,point,fox),Number(good));
  animal.habitatVisits=(animal.habitatVisits??0)+1;
}
