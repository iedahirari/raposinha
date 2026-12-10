const weather={chuva:'durante a chuva','depois da chuva':'depois da chuva',seco:'sem chuva'};
const periods={dia:'durante o dia',noite:'à noite',amanhecer:'ao amanhecer',entardecer:'ao entardecer'};

export function compareLake(episode,history) {
  if(!Object.hasOwn(weather,episode?.weather)||typeof episode.good!=='boolean') return null;
  const candidates=history.filter(past=>past&&past.time<episode.time&&typeof past.good==='boolean');
  const samePoint=candidates.find(past=>past.place===episode.place&&Object.hasOwn(weather,past.weather)&&past.weather!==episode.weather&&past.good!==episode.good);
  const otherPoint=candidates.find(past=>past.place!==episode.place&&past.weather===episode.weather&&past.good!==episode.good);
  const past=samePoint??otherPoint;
  if(!past) return null;
  const describe=visit=>`${visit.place} ${weather[visit.weather]} (${visit.good?'mais barulho':'menos barulho'})`;
  if(samePoint) return {
    id:['tempo',episode.place,...[past.weather,episode.weather].sort()],
    observation:`Comparei ${describe(past)} com ${describe(episode)}.`,
    question:`Por que ouvi a água de um jeito ${weather[past.weather]} e de outro ${weather[episode.weather]}, na mesma margem?`,
    followUp:'Quero escutar no mesmo lugar nas duas condições, pelo mesmo tempo, para ver se o contraste aparece outra vez.',
    title:'Som'
  };
  return {
    id:['lugar',episode.weather,...[past.place,episode.place].sort()],
    observation:`Escutei ${describe(past)} e ${describe(episode)}.`,
    question:`Por que ${past.place} e ${episode.place} soaram tão diferentes ${weather[episode.weather]}?`,
    followUp:'Vou comparar os dois pontos de novo e reparar se há plantas ou pedras entre mim e a água.',
    title:'Acústica'
  };
}

export function compareListening(phase,heard,checks) {
  if(!periods[phase]||typeof heard!=='boolean') return null;
  const past=Object.keys(checks??{}).find(period=>periods[period]&&period!==phase&&
    ['água','escuta sem água'].includes(checks[period]?.outcome)&&(checks[period].outcome==='água')!==heard);
  if(!past) return null;
  const heardAt=heard?phase:past;
  const quietAt=heard?past:phase;
  return {
    id:['horário',heardAt,quietAt],
    observation:`Na margem, ouvi a água ${periods[heardAt]} e não consegui ouvi-la ${periods[quietAt]}.`,
    question:`Por que consegui ouvir a água ${periods[heardAt]} e ${periods[quietAt]} não?`,
    followUp:'Se eu voltar ao mesmo ponto nos dois horários, quero reparar no vento e nos outros sons em volta.',
    title:'Acústica'
  };
}

export function compareFruit(name,phase,found,visits) {
  const past=visits.find(visit=>['frutas','vazia'].includes(visit.outcome)&&periods[visit.phase]&&
    (visit.outcome==='frutas')!==found);
  if(!past||!periods[phase]) return null;
  const hadFruit=found?phase:past.phase;
  const empty=found?past.phase:phase;
  const observation=`Encontrei frutas em ${name} ${periods[hadFruit]} e encontrei esse mesmo lugar vazio ${periods[empty]}.`;
  return {
    id:['frutas',name,hadFruit,empty],
    observation,
    question:hadFruit===empty?`O que pode fazer as frutas de ${name} sumirem entre duas visitas no mesmo horário?`:
      `Em ${name}, será que é o horário ou o intervalo entre as visitas que muda quantas frutas encontro?`,
    followUp:'Vou comparar duas visitas ao mesmo arbusto e lembrar se eu ou algum animal já tinha passado por lá.',
    title:'Fruto'
  };
}
