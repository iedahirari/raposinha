const branches=[
  {kind:'toca',intention:'Voltar à toca e observar se fico seca.'},
  {kind:'copa',intention:'Comparar a proteção da copa em chuvas diferentes.'},
  {kind:'pássaro',intention:'Ouvir o que os pássaros perceberam nos poleiros.'}
];

const weatherNames={forte:'chuva forte',leve:'chuva leve',chuva:'chuva'};
const weatherKey=perception=>perception.rainStrength??'chuva';

export function rainQuestion(state) {
  state.reflections??={};
  return state.reflections.rain??={
    question:'Onde fico seca quando chove na clareira?',
    branches:branches.map(branch=>({...branch,observations:[]}))
  };
}

export function shelterWeight(state,visits) {
  const matching=visits.filter(visit=>visit.weather==='chuva'&&visit.rainStrength===state.perception.rainStrength);
  const observations=matching.length?matching:visits;
  const dry=observations.filter(visit=>visit.outcome==='seco').length;
  const estimate=(dry+1)/(observations.length+2);
  // Keep the most recent result for this intensity ahead of a contradictory older pattern.
  return matching.length?(estimate+Number(matching[0].outcome==='seco'))/2:estimate;
}

export function observeShelter(state,place,kind,name,outcome,previous) {
  const reflection=rainQuestion(state);
  const branch=reflection.branches.find(item=>item.kind===kind);
  const strength=weatherKey(state.perception);
  const latest=branch.observations.find(item=>item.place===place&&item.strength===strength);
  if(latest?.outcome===outcome) return null;

  const before=latest??branch.observations.find(item=>item.place===place)??previous;
  const observation={place,name,strength,outcome,source:'observação',time:state.time};
  branch.observations=[observation,...branch.observations.filter(item=>
    item.place!==place||item.strength!==strength)].slice(0,6);
  const now=outcome==='seco'?'fiquei seca':'as gotas me alcançaram';
  if(before&&before.outcome!==outcome) {
    const then=before.outcome==='seco'?'fiquei seca':'as gotas me alcançaram';
    const oldWeather=weatherNames[before.strength??before.rainStrength??'chuva'];
    const safeDen=reflection.branches[0].observations.some(item=>item.strength===strength&&item.outcome==='seco');
    const next=kind==='copa'&&outcome==='molhado'?
      (safeDen?' Vou voltar à toca que já me abrigou nessa chuva.':' Vou procurar outro abrigo nessa chuva.'):
      '';
    observation.revision=`Da outra vez em ${name}, ${then} com ${oldWeather}. Nesta visita, com ${weatherNames[strength]}, ${now}.${next}`;
    return observation.revision;
  }
  return `Conferi ${name} durante a ${weatherNames[strength]} e ${now}.`;
}

export function hearShelterObservation(state,name,study) {
  const rain=study?.weather==='chuva'||study?.context?.endsWith('|chuva');
  if(!rain||!['poleiro','casa dos pássaros'].some(place=>study.place?.includes(place))) return;
  const branch=rainQuestion(state).branches.find(item=>item.kind==='pássaro');
  const observation={name:study.place,report:study.result,source:name,time:state.time};
  if(branch.observations.some(item=>item.source===name&&item.name===study.place&&item.report===study.result)) return;
  branch.observations=[observation,...branch.observations].slice(0,6);
}

export function restoreRainQuestion(state) {
  if(state.reflections?.rain||!state.rainExperience) return;
  const reflection=rainQuestion(state);
  for(const branch of reflection.branches.slice(0,2)) {
    const memories=Object.entries(state.memoryGraph??{}).flatMap(([place,edges])=>{
      const [kind,x,z]=place.split(':');
      if(kind!==branch.kind) return [];
      const name=state.memory?.[place]?.name??(kind==='copa'?`sombra da árvore em (${Number(x)-1}, ${z})`:'uma toca');
      return edges.filter(edge=>edge.intention==='shelter'&&['seco','molhado'].includes(edge.outcome))
        .map(edge=>({place,name,strength:edge.rainStrength??'chuva',outcome:edge.outcome,source:'observação',time:edge.time}));
    }).sort((a,b)=>b.time-a.time);
    const seen=new Set();
    for(const item of memories) {
      const id=JSON.stringify([item.place,item.strength]);
      if(seen.has(id)) continue;
      branch.observations.push(item);
      seen.add(id);
      if(branch.observations.length===6) break;
    }
  }
}

// Cada lugar é um ramo. As condições separam visitas em horários e climas
// diferentes, preservando a última visita para comparar mudanças.
export function habitatEvidence(study,point,context) {
  return study?.reflection?.branches?.[point.id]?.conditions?.[context]??
    study?.places?.[`${context}|${point.id}`];
}

export function reflectOnHabitat(study,point,episode,discovery) {
  const reflection=study.reflection??={question:episode.question,branches:{}};
  const branch=reflection.branches[point.id]??={
    name:point.name,
    question:'O que encontro se voltar aqui?',
    last:study.recent.find(item=>item.place===point.name)
  };
  const before=branch.last;
  const conditions=branch.conditions??={};
  const history=study.places[`${episode.context}|${point.id}`];
  conditions[episode.context]={visits:history.visits,good:history.good,last:episode.time,lastResult:episode.good};
  if(discovery&&typeof before?.good==='boolean'&&before.good!==episode.good) {
    const oldCondition=before.condition??before.context?.split('|')[1]??'tempo desconhecido';
    const lowerFirst=text=>text[0].toLowerCase()+text.slice(1);
    const conditions=oldCondition===episode.condition?['','']:[` (${oldCondition})`,` (${episode.condition})`];
    episode.revision=`Fui conferir ${point.name} de novo. Na visita anterior${conditions[0]}, ${lowerFirst(before.result)} Nesta visita${conditions[1]}, ${lowerFirst(episode.result)}`;
  }
  branch.last={time:episode.time,good:episode.good,condition:episode.condition,result:episode.result};
  if(episode.revision) branch.revision=episode.revision;
}
