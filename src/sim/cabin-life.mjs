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
  rain:{title:'Chuva',question:'Como se formam as gotas de chuva?',subject:'a chuva'},
  fish:{title:'Peixe',question:'Como os peixes respiram debaixo d’água?',subject:'os peixes'},
  fox:{title:'Raposa-vermelha',question:'Outras raposas também gostam de andar à noite?',subject:'as raposas'},
  moon:{title:'Lua',question:'Por que a Lua muda de forma no céu?',subject:'a Lua'},
  seed:{title:'Semente',question:'Como uma semente vira uma planta?',subject:'as sementes'},
  fruit:{title:'Fruto',question:'Por que as frutas não aparecem o tempo todo?',subject:'as frutas'},
  lake:{title:'Lago',question:'De onde vem a água do lago?',subject:'os lagos'},
  cloud:{title:'Nuvem',question:'Do que são feitas as nuvens?',subject:'as nuvens'}
};

// Coisas da vida na clareira que despertam a curiosidade da raposinha. Cada assunto é
// pesquisado uma vez; quando um termina, outro pode surgir depois de um intervalo.
const curiosities=[
  ['fox',state=>state.perception?.phase==='noite'],
  ['moon',state=>state.perception?.phase==='noite'&&!state.perception?.rain&&(state.suzanoWeather?.cloud??0)<.5],
  ['seed',state=>(state.seeds??0)>0],
  ['fruit',state=>Object.values(state.memoryGraph??{}).some(edges=>edges[0]?.outcome==='vazia')],
  ['lake',state=>Boolean(state.shore)],
  ['cloud',state=>(state.suzanoWeather?.cloud??0)>=.7]
];
export const curiosityPause=7200;

export function wonder(state) {
  const research=state.research??={findings:[]};
  if(research.pending) return null;
  const last=Math.max(-Infinity,...research.findings.map(finding=>finding.learnedAt??-Infinity));
  if(state.time-last<curiosityPause) return null;
  const done=new Set([...research.findings.map(finding=>finding.topic),...(research.skipped??[])]);
  const topic=curiosities.find(([id,when])=>!done.has(id)&&when(state))?.[0];
  if(!topic) return null;
  noticeResearch(state,topic);
  return research.pending?.topic===topic?topic:null;
}

export function noticeResearch(state,topic) {
  const research=state.research??={findings:[]};
  if(!researchTopics[topic]||research.pending||research.findings.some(finding=>finding.topic===topic)||
    research.skipped?.includes(topic)) return;
  research.pending={topic,question:researchTopics[topic].question,noticedAt:state.time};
}
