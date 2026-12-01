import {distance} from './navigation.mjs';

const waitSeconds=12;
const repeatAfter=90;

export function meetingContext(state) {
  const {phase,rain}=state.perception;
  if(rain===true) state.lastRainTick=state.time;
  const weather=rain===true?'chuva':rain===false&&state.time-(state.lastRainTick??-Infinity)<=120?
    'depois da chuva':'';
  return weather?`${phase} · ${weather}`:phase;
}

export function rememberMeeting(animal,pose,context,time) {
  const notes=animal.meetingMemory??=[];
  const awaiting=animal.meetingWait;
  const expected=awaiting?.context===context&&distance(awaiting.point,pose)<=1.5?awaiting:undefined;
  let note=expected?notes.find(entry=>entry.id===expected.id):
    notes.find(entry=>entry.context===context&&distance(entry.point,pose)<=1.5);
  if(!note) {
    note={id:time,context,point:{x:pose.x,y:pose.y,z:pose.z},hits:0,misses:0};
    notes.push(note);
  }
  note.hits++;
  note.last=time;
  if(expected) {
    animal.lastMeetingWait={time,context,found:true};
    delete animal.meetingWait;
  }
}

export function expectedMeeting(animal,context,time,reachable) {
  if(!context||time<(animal.nextMeetingWait??0)) return null;
  let best=null;
  let confidence=.62;
  for(const note of animal.meetingMemory??[]) {
    if(note.context!==context||note.hits<2||!reachable(note.point)) continue;
    const chance=(note.hits+1)/(note.hits+note.misses+2);
    if(chance>confidence) {
      confidence=chance;
      best=note;
    }
  }
  return best;
}

export function beginMeetingWait(animal,note) {
  animal.meetingWait={id:note.id,context:note.context,point:note.point,until:animal.arrive+waitSeconds};
  animal.nextMeetingWait=animal.meetingWait.until+repeatAfter;
}

export function continueMeetingWait(animal,context,time,startled) {
  const wait=animal.meetingWait;
  if(!wait||!context) return false;
  if(!startled&&wait.context===context) {
    if(time<wait.until) return true;
    const note=animal.meetingMemory?.find(entry=>entry.id===wait.id);
    if(note) note.misses++;
    animal.lastMeetingWait={time,context,found:false};
  }
  delete animal.meetingWait;
  return false;
}
