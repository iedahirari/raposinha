import {normalizeTitle} from './curiosity.mjs';

const readingsByKind={
  frog:new Set(['frog','rain','lake','cloud']),
  bird:new Set(['bird','rain','cloud','fruit','seed']),
  fish:new Set(['fish','lake','rain','cloud']),
  mouse:new Set(['mouse','seed','rain']),
  squirrel:new Set(['squirrel','seed','fruit']),
  opossum:new Set(['opossum','fruit','rain'])
};
const sharedWords=/\b(?:chuva|nuvem|nuvens|orvalho|condensacao|evaporacao|precipitacao)\b/u;
const wordsByKind={
  frog:/\b(?:anfibios?|anura|sapos?|girinos?|metamorfose|lagos?|lagoas?|jacintos?|correnteza)\b/u,
  bird:/\b(?:aves?|passaros?|ninhos?|penas?|sementes?|frutos?|frutas?|polinizacao|migracao de aves)\b/u,
  fish:/\b(?:peixes?|branquias?|algas?|lagoas?|lagos?|peixes de agua doce|nascente|sombra)\b/u,
  mouse:/\b(?:roedores?|sementes?|raizes|capim)\b/u,
  squirrel:/\b(?:esquilos?|sementes?|caxingueles?|arvores|frutos?)\b/u,
  opossum:/\b(?:gambas?|marsupiais|frutos?|frutas?|olfato)\b/u
};

export function relevantReading(kind,finding) {
  if(readingsByKind[kind]?.has(finding.topic)) return true;
  if(!finding.topic?.startsWith('wiki:')) return false;
  const title=normalizeTitle(finding.title);
  if(/^(?:aeroport|aerodrom|aviacao|aviao)/u.test(title)) return false;
  return sharedWords.test(title)||Boolean(wordsByKind[kind]?.test(title));
}

function questionFor(kind,episode) {
  const what={
    frog:episode.good?'a água continua calma':'a água fica mais tranquila',
    fish:episode.good?'a sombra continua aqui':'aparece um pouco de sombra',
    bird:episode.good?'o abrigo ainda protege minhas penas':'aquele poleiro fica melhor para pousar',
    mouse:episode.good?'o capim continua me cobrindo':'encontro mais cobertura perto das raízes',
    squirrel:episode.good?'ainda reconheço a raiz onde guardei sementes':'acho uma raiz melhor para guardar sementes',
    opossum:episode.good?'ainda consigo farejar frutas maduras aqui':'encontro alguma fruta caída aqui'
  }[kind];
  return `Se o tempo ou a luz mudarem, será que ${what}?`;
}

export function askAboutObservation(state,animal,index,speaker,episode,reading) {
  const study=animal.investigation;
  if(!study||study.conversation||!episode?.context||!episode.result) return null;
  const question=questionFor(animal.kind,episode);
  const doubts=(state.reflections??={}).sharedDoubts??=[];
  if(doubts.some(doubt=>doubt.companion===index&&doubt.question===question&&doubt.context===episode.context&&
    doubt.place===episode.place)) return null;
  const thread={question,place:episode.place,context:episode.context,time:state.time,prior:episode.result};
  study.conversation=thread;
  doubts.unshift({companion:index,name:speaker,...thread,...(reading?{reading}:{})});
  doubts.length=Math.min(doubts.length,24);
  return question;
}

export function answerObservation(state,animal,index,speaker) {
  const study=animal.investigation;
  const thread=study?.conversation;
  if(!thread) return null;
  const result=study.recent?.find(episode=>episode.place===thread.place&&episode.context!==thread.context&&
    episode.time>thread.time&&episode.result);
  if(!result) return null;
  delete study.conversation;
  const doubt=state.reflections?.sharedDoubts?.find(entry=>entry.companion===index&&entry.time===thread.time&&
    entry.question===thread.question);
  const comparison=result.revision??`Voltei a ${result.place} em outro momento. Antes anotei: “${thread.prior}” Dessa vez: “${result.result}”`;
  if(doubt) doubt.followUp={time:result.time,result:comparison};
  return [
    {speaker,text:`Lembra da minha pergunta? ${thread.question}`},
    {speaker:'Raposinha',text:'Lembro. Você conseguiu voltar lá e comparar?'},
    {speaker,text:comparison}
  ];
}

export function lessonDialogue(state,animal,index,speaker,lesson) {
  const episode=animal.investigation?.recent?.find(item=>!item.garden&&item.context)??animal.investigation?.discovery;
  const question=askAboutObservation(state,animal,index,speaker,episode,lesson.subject);
  const interest={
    frog:'Quero descobrir se isso muda alguma coisa na água perto da vitória-régia. O que eu poderia observar?',
    bird:'Será que eu consigo perceber algo assim quando pousar ou voar? Por onde eu começaria?',
    fish:'O que eu conseguiria observar daqui de baixo para entender melhor?',
    mouse:'Quero ver se encontro sementes nos cantos de capim mais alto.',
    squirrel:'Vou olhar as raízes para descobrir onde consigo guardar sementes.',
    opossum:'Posso farejar os arbustos quando a clareira escurecer?'
  }[animal.kind];
  const reply={
    frog:'Podemos comparar o que faz a água se mexer em dois cantos do lago.',
    bird:'Podemos comparar o que você percebe num poleiro aberto e num abrigo.',
    fish:'Posso olhar da margem enquanto você observa como a luz muda debaixo da água.',
    mouse:'Posso olhar da trilha e comparar o capim dos dois lados.',
    squirrel:'Podemos comparar as raízes ao pé de árvores diferentes.',
    opossum:'Eu também posso procurar frutos maduros quando estiver por perto.'
  }[animal.kind];
  const introduction=`Li no computador da toca sobre ${lesson.subject}: ${lesson.fact}`;
  const response=episode?`${episode.result} ${question??'Quero comparar isso com o que observei aqui.'}`:interest;
  return [{speaker:'Raposinha',text:introduction},{speaker,text:response},{speaker:'Raposinha',text:reply}];
}

export function compareObservations(animal,friend,speaker) {
  const recent=animal.investigation?.recent??[];
  for(const [index,after] of recent.entries()) {
    if(after.garden||!after.context||!after.result||!after.observed||typeof after.good!=='boolean') continue;
    const before=recent.slice(index+1).find(item=>item.place===after.place&&item.context!==after.context&&
      item.result&&item.observed&&typeof item.good==='boolean'&&item.good!==after.good);
    if(!before) continue;
    const key=JSON.stringify([after.place,before.context,before.good,after.context,after.good]);
    if(friend.sharedComparisons?.includes(key)) continue;
    friend.sharedComparisons=[key,...(friend.sharedComparisons??[])].slice(0,24);
    return [
      {speaker,text:`Voltei a ${after.place} com condições diferentes. ${before.result} Nesta vez, ${after.result[0].toLowerCase()+after.result.slice(1)}`},
      {speaker:'Raposinha',text:'O que mudou entre as duas visitas?'},
      {speaker,text:`Na primeira eu anotei “${before.observed}” Na segunda, “${after.observed}” Quero comparar de novo quando voltar lá.`}
    ];
  }
  return null;
}
