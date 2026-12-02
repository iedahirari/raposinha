import {suzanoLight} from './suzano.mjs';
import {distance,pond} from './navigation.mjs';

export function daylightAt(time) {
  const hour=(9+time/18)%24;
  const light=Math.max(0,Math.sin((hour-6)*Math.PI/12));
  const phase=hour<5||hour>=19?'noite':hour<7?'amanhecer':hour<17?'dia':'entardecer';
  return {light,phase};
}

const traceCell=({x,z})=>`${Math.floor(x)}:${Math.floor(z)}`;

export function hasOwnTrail(state,position) {
  const cell=traceCell(position);
  return Boolean(state.traces?.some(trace=>trace.cell===cell&&state.time-trace.time>=4&&
    state.time-trace.time<=150));
}

export function perceive(state,water,timestamp) {
  const {light,phase}=Number.isFinite(timestamp)?suzanoLight(timestamp):daylightAt(state.time);
  const cell=traceCell(state);
  const ownTrail=cell!==state.traceCell&&hasOwnTrail(state,state);
  const weather=state.suzanoWeather;
  const recent=weather&&Number.isFinite(timestamp)&&timestamp>=weather.observedAt&&
    timestamp-weather.observedAt<=3600000;
  const cloud=recent?weather.cloud:0;
  return {phase,light:light*(1-cloud*.32),ownTrail,rain:recent?weather.rain:undefined,
    rainStrength:recent&&weather.rain?weather.rainStrength:undefined,hearsWater:water&&distance(state,pond)<=5.5};
}

export function rememberStep(state) {
  const cell=traceCell(state);
  if(cell===state.traceCell) return;
  state.traceCell=cell;
  state.traces=[{cell,time:state.time},...(state.traces??[]).filter(trace=>trace.cell!==cell)].slice(0,24);
}

export function animalCue(state,pose) {
  if(pose.y>.5||distance(state,pose)>(.8+state.curiosity*.009)*(.52+.48*state.perception.light)) {
    return null;
  }
  return 'visão';
}
