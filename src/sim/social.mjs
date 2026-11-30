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
  state.social.friends[index]={...previous,meetings,last:state.time,atShore:previous?.atShore??false};
  state.social.company=Math.min(100,state.social.company+(meetings>=3?32:18));
  meet(animal,'fox',state.time);
  return meetings===3;
}

const newsLifetime=90;

export function noticeFood(animals,buildings,stores,time) {
  if(time%2!==0) return;
  for(const animal of animals) {
    if(animal.kind!=='bird') continue;
    const pose=faunaPose(animal,time);
    const garden=buildings.find(b=>b.type==='horta'&&distance(pose,b)<=2.1);
    if(!garden) continue;
    const id=`horta:${garden.x}:${garden.z}`;
    if((stores[id]??0)>time) {
      if(animal.foodNews?.id===id) delete animal.foodNews;
    } else if(animal.foodNews?.id!==id||time-animal.foodNews.seen>=20) {
      animal.foodNews={id,garden,seen:time};
    }
  }
}

export function foodHint(state,id) {
  const news=state.foodTips?.[id];
  if(!news||state.time-news.seen>=newsLifetime) return null;
  const results=state.memoryGraph?.[`pistas:${news.from}`]??[];
  const confirmed=results.filter(edge=>edge.outcome==='confirmada').length;
  const trust=(confirmed+1)/(results.length+2);
  const freshness=1-(state.time-news.seen)/newsLifetime;
  return {...news,weight:24*trust*freshness};
}

export function talkToFox(state,index) {
  const animal=state.animals[index];
  const friend=state.social.friends[index];
  if(state.time<(friend.nextTalk??0)) return null;
  const asking=state.hunger>=35;
  const news=animal.foodNews;
  const fresh=news&&state.time-news.seen<newsLifetime;
  const checked=fresh&&state.memoryGraph?.[`pistas:${index}`]?.some(edge=>edge.place===news.id&&edge.seen===news.seen);
  if(fresh&&!checked&&!foodHint(state,news.id)) {
    state.foodTips??={};
    state.foodTips[news.id]={seen:news.seen,from:index};
    state.memory[news.id]??={...news.garden,uses:0};
    friend.nextTalk=state.time+60;
    const reply=`“Vi frutas em ${news.garden.name} há pouco.”`;
    return asking?`Perguntei ao pássaro onde tinha comida. Ele respondeu: ${reply}`:
      `O pássaro me chamou para avisar: ${reply}`;
  }
  if(asking&&animal.kind==='bird'&&!fresh) {
    friend.nextTalk=state.time+90;
    return 'Perguntei ao pássaro se tinha visto comida. Ele respondeu: “Ainda não vi frutas por aqui hoje.”';
  }
  if(!friend.nextTalk) {
    friend.nextTalk=state.time+60;
    const greeting={frog:'“Oi! Gosto de ficar perto da água.”',bird:'“Oi! Posso te avisar se vir frutas quando eu voar.”',
      fish:'“Oi! Daqui da água eu vejo você passar pela margem.”'};
    return `Cumprimentei ${friendName(animal)}. Ele respondeu: ${greeting[animal.kind]}`;
  }
  return null;
}
