export const foxHome={type:'toca',name:'toca da clareira',x:5,z:-4};
const fallback={x:-7,z:5};

export function birdhouse(buildings) {
  const {x,z}=buildings.find(place=>place.type==='toca')??fallback;
  return {type:'birdhouse',name:'casa dos pássaros',x,z};
}

export function cabinBuildings(owned) {
  const house=birdhouse(owned);
  return [house,...owned.filter(place=>place.type!=='toca'||place.x!==house.x||place.z!==house.z)];
}

export const birdPerch=house=>({x:house.x,y:1.34,z:house.z-.61});

export const researchTopics={
  frog:{title:'Anura',question:'O que a internet conta sobre os sapos e sua relação com a água?',subject:'os sapos e a água'},
  bird:{title:'Ninho',question:'Como os pássaros usam os ninhos?',subject:'os ninhos'},
  rain:{title:'Chuva',question:'Como se formam as gotas de chuva?',subject:'a chuva'}
};

export function noticeResearch(state,topic) {
  const research=state.research??={findings:[]};
  if(research.pending||research.findings.some(finding=>finding.topic===topic)) return;
  research.pending={topic,question:researchTopics[topic].question,noticedAt:state.time};
}
