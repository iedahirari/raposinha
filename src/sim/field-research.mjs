import {normalizeTitle} from './curiosity.mjs';

const subjects={
  sound:{
    titles:['Acústica','Som'],
    question:'Por que o barulho do lago parece mudar quando chove?',
    followUp:'Será que ouço a água do mesmo jeito se voltar ao mesmo canto quando a chuva passar?'
  },
  ripples:{
    titles:['Onda mecânica','Tensão superficial'],
    question:'Por que as gotas formam ondas na superfície do lago?',
    followUp:'As ondulações chegam do mesmo jeito aos juncos e à vitória-régia?'
  },
  shade:{
    titles:['Sombra','Refração'],
    question:'Por que a luz muda tanto de um canto do lago para outro?',
    followUp:'O canto sombreado de manhã continua na sombra mais tarde?'
  },
  canopy:{
    titles:['Escoamento superficial','Chuva'],
    question:'O que acontece com as gotas de chuva que caem na copa de uma árvore?',
    followUp:'Vou reparar se as gotas começam a atravessar a copa assim que a chuva cai ou só depois de um tempo.'
  },
  seeds:{
    titles:['Dispersão de sementes','Germinação'],
    question:'O que pode acontecer com uma semente quando um animal a carrega para outro lugar?',
    followUp:'Será que vejo brotos nos cantos onde ficam sementes esquecidas?'
  },
  roots:{
    titles:['Raiz','Serapilheira'],
    question:'O que muda no chão da floresta quando ele está coberto de folhas e capim?',
    followUp:'Vou comparar o chão que fica coberto perto das raízes com o chão aberto.'
  },
  fruit:{
    titles:['Frugivoria','Dispersão de sementes'],
    question:'O que os animais fazem com as frutas que encontram no chão da floresta?',
    followUp:'O que fica perto do arbusto depois que as frutas caem?'
  }
};

const animalSubjects={frog:'ripples',fish:'shade',bird:'canopy',squirrel:'seeds',mouse:'roots',opossum:'fruit'};
const hasTopic=(research,topic)=>research.pending?.topic===topic||
  research.findings.some(finding=>finding.topic===topic)||research.skipped?.includes(topic);

function queue(state,subject,context,observation,noticedAt,question=subjects[subject].question) {
  const research=state.research??={findings:[]};
  const topic=`field:${subject}:${context}`;
  if(hasTopic(research,topic)||(research.fieldQuestions??[]).some(entry=>entry.topic===topic)) return;
  research.fieldQuestions=[...(research.fieldQuestions??[]),{topic,subject,question,observation,noticedAt}].slice(-24);
}

export function noticeFieldStudy(state,episode) {
  if(!episode?.result||!['chuva','depois da chuva','seco'].includes(episode.weather)) return;
  queue(state,'sound',`margem-${episode.weather}`,
    `Conferi ${episode.place}. ${episode.observed} ${episode.result}`,episode.time,
    episode.weather==='depois da chuva'?'Por que ainda ouço a água depois que a chuva para?':
      episode.weather==='seco'?'Por que ainda ouço o lago mesmo quando não está chovendo?':undefined);
}

export function noticeCanopy(state,observation) {
  if(!observation?.outcome) return;
  const {name,strength,outcome,time,revision}=observation;
  const weather=strength==='chuva'?'a chuva':`a chuva ${strength}`;
  queue(state,'canopy',revision?'mudança-na-proteção':outcome,
    revision??`Em ${name}, durante ${weather}, ${outcome==='seco'?'fiquei seca':'as gotas me alcançaram'}.`,time,
    revision?'Por que a mesma copa me protegeu numa chuva e deixou passar gotas na outra?':
      outcome==='molhado'?'Como as gotas conseguem atravessar uma copa de árvore?':undefined);
}

export function noticeResearchConversation(state,conversation,companion,time) {
  const {topic,turns}=conversation;
  const kind=state.animals?.[companion]?.kind;
  const subject=topic==='shared-lake'?'sound':animalSubjects[kind];
  if(!subject||!['shared-lake','shared-doubt','field-discovery','study-comparison','study-follow-up'].includes(topic)) return;
  const heard=turns?.find(turn=>turn.speaker!=='Raposinha');
  if(!heard?.text) return;
  const fox=turns.find(turn=>turn.speaker==='Raposinha');
  const observation=[heard,fox].filter(Boolean).map(({speaker,text})=>`${speaker} disse “${text}”`).join(' ');
  // A primeira conversa sobre o lago e a comparação com outra condição abrem perguntas distintas.
  const context=topic==='shared-lake'?
    (fox?.text?.startsWith('Será que')?'conversa-inicial':'comparação-em-conversa'):`${kind}-${topic}`;
  const question=topic==='shared-doubt'&&heard.text.endsWith('?')?heard.text:
    context==='comparação-em-conversa'?'Por que as gotas às vezes encobrem o barulho que ouvimos na margem?':undefined;
  queue(state,subject,context,observation,time,question);
}

export function nextFieldResearch(state) {
  const research=state.research;
  if(!research.fieldHistoryChecked) {
    for(const event of (state.conversationHistory??[]).slice(-30)) noticeResearchConversation(state,event,event.companion,event.time);
    for(const episode of [...(state.investigation?.recent??[])].reverse()) noticeFieldStudy(state,episode);
    const canopy=state.reflections?.rain?.branches.find(branch=>branch.kind==='copa');
    for(const observation of [...(canopy?.observations??[])].reverse()) noticeCanopy(state,observation);
    research.fieldHistoryChecked=true;
  }
  const alreadyRead=new Set([...(research.read??[]),...research.findings.map(finding=>finding.title)].map(normalizeTitle));
  const recentlyStudied=new Set(research.findings.filter(finding=>finding.subject&&
    state.time-(finding.learnedAt??0)<1800).map(finding=>finding.subject));

  const entry=research.fieldQuestions?.filter(question=>!recentlyStudied.has(question.subject)&&!hasTopic(research,question.topic))
    .sort((a,b)=>b.noticedAt-a.noticedAt)[0];
  if(!entry) return null;
  research.fieldQuestions=research.fieldQuestions.filter(question=>question!==entry);
  const {titles}=subjects[entry.subject];
  const title=titles.find(title=>!alreadyRead.has(normalizeTitle(title)))??titles[0];
  return {...entry,title};
}

export function fieldResearchSource(pending) {
  const subject=subjects[pending.subject];
  if(!pending.topic?.startsWith(`field:${pending.subject}:`)||!subject?.titles?.includes(pending.title)) return null;
  return {title:pending.title,question:pending.question,followUp:subject.followUp};
}
