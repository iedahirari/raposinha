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
// Curiosidade aberta: cada artigo lido traz ligações para outros assuntos ("leads").
// Quando nada da clareira desperta uma dúvida nova, ela escolhe a próxima entre essas
// ligações, preferindo o que combina com os interesses dela. Não há lista fixa nem pausa.
const interestWords=['raposa','sapo','anfíbio','pássaro','ave','ninho','peixe','água','lago','rio','chuva','nuvem',
  'lua','estrela','noite','sol','fruta','fruto','semente','planta','árvore','folha','flor','floresta','animal',
  'inseto','vento','céu','terra','mata','bicho','toca','olfato','cheiro','som','canto'];

export function interests(state) {
  const words=new Set(interestWords);
  for(const finding of state.research?.findings??[])
    for(const word of (finding.title??'').toLowerCase().split(/[\s-]+/u)) if(word.length>3) words.add(word);
  return [...words];
}

function hash(text) {
  let value=2166136261;
  for(const letter of text) value=Math.imul(value^letter.codePointAt(0),16777619)>>>0;
  return value/4294967296;
}

export function nextLead(state) {
  const research=state.research;
  const seen=new Set([...(research?.findings??[]).map(finding=>finding.title?.toLowerCase()),
    ...(research?.read??[]).map(title=>title.toLowerCase()),
    ...(research?.skipped??[]).map(topic=>String(topic).replace(/^wiki:/u,'').toLowerCase())]);
  const likes=interests(state);
  let best=null;
  for(const finding of research?.findings??[]) for(const lead of finding.leads??[]) {
    if(seen.has(lead.toLowerCase())) continue;
    const name=lead.toLowerCase();
    const parts=name.split(/[\s-]+/u);
    const score=likes.filter(word=>parts.some(part=>part.startsWith(word.slice(0,5)))).length+hash(lead+state.time)*.9;
    if(!best||score>best.score) best={lead,from:finding.title,score};
  }
  return best;
}

export function wonder(state) {
  const research=state.research??={findings:[]};
  if(research.pending) return null;
  const done=new Set([...research.findings.map(finding=>finding.topic),...(research.skipped??[])]);
  const topic=curiosities.find(([id,when])=>!done.has(id)&&when(state))?.[0];
  if(topic) {
    noticeResearch(state,topic);
    return research.pending?.topic===topic?{topic,question:research.pending.question}:null;
  }
  const lead=nextLead(state);
  if(!lead) return null;
  research.pending={topic:`wiki:${lead.lead}`,title:lead.lead,open:true,from:lead.from,
    question:`O que é ${lead.lead}?`,noticedAt:state.time};
  return {topic:research.pending.topic,question:research.pending.question,from:lead.from};
}

export function noticeResearch(state,topic) {
  const research=state.research??={findings:[]};
  if(!researchTopics[topic]||research.pending||research.findings.some(finding=>finding.topic===topic)||
    research.skipped?.includes(topic)) return;
  research.pending={topic,question:researchTopics[topic].question,noticedAt:state.time};
}
