import {distance,hasPond,walkable} from './navigation.mjs';
import {nextResearchLead,normalizeTitle,retireUnrelatedResearch} from './curiosity.mjs';
import {nextFieldResearch} from './field-research.mjs';

export const foxHome={type:'toca',name:'toca da clareira',x:5,z:-4};
const fallback={x:-7,z:5};

export function birdhouse(buildings) {
  const {x,z}=buildings.find(place=>place.type==='toca')??fallback;
  return {type:'birdhouse',name:'casa dos pássaros',x,z};
}

const shelterSites=[
  {type:'toca',name:'toca de pedra',stone:true,spots:[[-10,-9],[-11,-7],[-8,-10],[-12,-11]]},
  {type:'birdhouse',name:'abrigo dos pássaros da encosta',spots:[[10,-7],[11,-8],[9,-9]]},
  {type:'birdhouse',name:'abrigo dos pássaros do bosque',spots:[[-12,11],[-10,12],[-12,9]]},
  {type:'birdhouse',name:'abrigo dos pássaros do campo',spots:[[8,11],[6,11],[9,12]]}
].map(({spots,...place})=>spots.map(([x,z])=>({...place,x,z})));

export function cabinBuildings(owned) {
  const house=birdhouse(owned);
  const places=[house,...owned.filter(place=>place.type!=='toca'||place.x!==house.x||place.z!==house.z)];
  for(const options of shelterSites) {
    // Escolhe um ponto vizinho quando uma construção de um salvamento anterior ocupa o terreno.
    const free=options.find(spot=>walkable(spot.x,spot.z)&&hasPond([spot])&&
      [foxHome,...places].every(place=>distance(spot,place)>=2.35));
    if(free) places.push(free);
  }
  return places;
}

export const birdPerch=house=>({x:house.x,y:1.34,z:house.z-.61});

export const researchTopics={
  frog:{title:'Anura',question:'O que a internet conta sobre os sapos e sua relação com a água?',subject:'os sapos e a água'},
  bird:{title:'Ninho',question:'Como os pássaros usam os ninhos?',subject:'os ninhos'},
  rain:{title:'Chuva',question:'Como se formam as gotas de chuva?',subject:'a chuva'},
  fish:{title:'Peixe',question:'Como os peixes respiram debaixo d’água?',subject:'os peixes'},
  mouse:{title:'Roedor',question:'O que os ratos-do-mato procuram no chão da floresta?',subject:'os roedores'},
  squirrel:{title:'Sciurus aestuans',question:'Por que o caxinguelê guarda sementes perto das árvores?',subject:'o caxinguelê'},
  opossum:{title:'Didelphis',question:'Por que os gambás saem quando escurece?',subject:'os gambás'},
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
export {nextResearchLead as nextLead};

function completedTopics(research) {
  const read=new Set((research.read??[]).map(normalizeTitle));
  return new Set([...research.findings.map(finding=>finding.topic),...(research.skipped??[]),
    ...Object.keys(researchTopics).filter(topic=>read.has(normalizeTitle(researchTopics[topic].title)))]);
}

export function wonder(state) {
  const research=state.research??={findings:[]};
  retireUnrelatedResearch(research);
  if(research.pending) return null;
  const done=completedTopics(research);
  const topic=(research.observedTopics??[]).find(id=>!done.has(id))??
    curiosities.find(([id,when])=>!done.has(id)&&when(state))?.[0];
  if(topic) {
    noticeResearch(state,topic);
    return research.pending?.topic===topic?{topic,question:research.pending.question}:null;
  }
  const observation=nextFieldResearch(state);
  if(observation) {
    research.pending=observation;
    return observation;
  }
  const lead=nextResearchLead(state);
  if(!lead) return null;
  research.pending={topic:`wiki:${lead.lead}`,title:lead.lead,open:true,from:lead.from,
    question:lead.question,noticedAt:state.time};
  return {topic:research.pending.topic,question:research.pending.question,from:lead.from};
}

export function noticeResearch(state,topic) {
  const research=state.research??={findings:[]};
  if(!Object.hasOwn(researchTopics,topic)||research.findings.some(finding=>finding.topic===topic)||
    research.skipped?.includes(topic)||(research.read??[]).includes(researchTopics[topic].title)) return;
  retireUnrelatedResearch(research);
  if(research.pending) {
    if(research.pending.topic!==topic) {
      research.observedTopics??=[];
      if(!research.observedTopics.includes(topic)) research.observedTopics.push(topic);
    }
    return;
  }
  research.observedTopics=research.observedTopics?.filter(id=>id!==topic);
  research.pending={topic,question:researchTopics[topic].question,noticedAt:state.time};
}
