import {normalizeTitle} from './curiosity.mjs';
import {compareFruit,compareLake,compareListening} from './research-comparisons.mjs';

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
  trail:{
    titles:['Olfato'],
    question:'Como reconheço um lugar pelo cheiro do meu próprio rastro?',
    followUp:'Quero voltar ao mesmo canto mais tarde e ver se ainda reconheço meu rastro.'
  },
  fruit:{
    titles:['Frugivoria','Dispersão de sementes','Fruto'],
    question:'O que os animais fazem com as frutas que encontram no chão da floresta?',
    followUp:'O que fica perto do arbusto depois que as frutas caem?'
  }
};

const animalSubjects={frog:'ripples',fish:'shade',bird:'canopy',squirrel:'seeds',mouse:'roots',opossum:'fruit'};
const hasTopic=(research,topic)=>research.pending?.topic===topic||
  research.findings.some(finding=>finding.topic===topic)||research.skipped?.includes(topic);

function queue(state,subject,context,observation,noticedAt,question=subjects[subject].question,comparison) {
  const research=state.research??={findings:[]};
  const topic=`field:${subject}:${context}`;
  if(hasTopic(research,topic)||(research.fieldQuestions??[]).some(entry=>entry.topic===topic)) return;
  const sameQuestion=entry=>entry.subject===subject&&entry.question===question;
  if(research.findings.some(sameQuestion)||(research.fieldQuestions??[]).some(sameQuestion)) return;
  research.fieldQuestions=[...(research.fieldQuestions??[]),{topic,subject,question,observation,noticedAt,...(comparison?{comparison}:{})}].slice(-24);
}

function noticeComparison(state,subject,result,time) {
  if(!result) return;
  const {id,title,followUp,question,observation}=result;
  queue(state,subject,`comparação-${id.map(normalizeTitle).join('|')}`,observation,time,question,{title,followUp});
}

export function noticeTrail(state) {
  const {ownTrail,rain}=state.perception;
  if(!ownTrail) return;
  if(typeof rain==='boolean') {
    state.trailPerceptions??={};
    state.trailPerceptions[Number(rain)]=state.time;
    if(state.trailPerceptions[Number(!rain)]!==undefined) {
      noticeComparison(state,'trail',{
        id:['rastro','chuva-e-seco'],
        observation:'Reconheci um rastro meu em duas ocasiões: numa visita com chuva e em outra sem chuva.',
        question:'Será que meu rastro dura o mesmo tempo quando chove e quando o chão está seco?',
        followUp:'Vou tentar reconhecer o rastro mais tarde no mesmo caminho e comparar quanto tempo passou.',
        title:'Olfato'
      },state.time);
      return;
    }
  }
  queue(state,'trail','primeiro-rastro','Voltei a um ponto por onde já tinha passado e reconheci meu rastro.',state.time);
}

export function noticeFruitComparison(state,place,name,found) {
  noticeComparison(state,'fruit',compareFruit(name,state.perception.phase,found,state.memoryGraph?.[place]??[]),state.time);
}

export function noticeListeningComparison(state,phase,heard,time=state.time) {
  noticeComparison(state,'sound',compareListening(phase,heard,state.shoreChecks),time);
}

export function noticeFieldStudy(state,episode,history=state.investigation?.recent??[]) {
  if(!episode?.result||!['chuva','depois da chuva','seco'].includes(episode.weather)) return;
  noticeComparison(state,'sound',compareLake(episode,history),episode.time);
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
  if(typeof heard?.text!=='string'||!heard.text.trim()) return;
  const fox=turns.find(turn=>turn.speaker==='Raposinha');
  const observation=[heard,fox].filter(Boolean).map(({speaker,text})=>`${speaker} disse “${text}”`).join(' ');
  // A primeira conversa sobre o lago e a comparação com outra condição abrem perguntas distintas.
  const context=topic==='shared-lake'?
    (fox?.text?.startsWith('Será que')?'conversa-inicial':'comparação-em-conversa'):
    topic==='shared-doubt'?`${kind}-dúvida-${normalizeTitle(heard.text).slice(0,160)}`:`${kind}-${topic}`;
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
  if(!research.comparisonsRestored) {
    const history=state.investigation?.recent??[];
    for(const episode of history) noticeFieldStudy(state,episode,history);
    for(const [phase,check] of Object.entries(state.shoreChecks??{})) {
      if(['água','escuta sem água'].includes(check.outcome)) noticeListeningComparison(state,phase,check.outcome==='água',check.time);
    }
    for(const [place,memory] of Object.entries(state.memory??{})) {
      const [last,...visits]=state.memoryGraph?.[place]??[];
      if(memory.type==='horta'&&['frutas','vazia'].includes(last?.outcome)) {
        noticeComparison(state,'fruit',compareFruit(memory.name,last.phase,last.outcome==='frutas',visits),last.time);
      }
    }
    research.comparisonsRestored=true;
  }
  const alreadyRead=new Set([...(research.read??[]),...research.findings.map(finding=>finding.title)].map(normalizeTitle));
  const recentlyStudied=new Set(research.findings.filter(finding=>finding.subject&&
    state.time-(finding.learnedAt??0)<1800).map(finding=>finding.subject));

  const entry=research.fieldQuestions?.filter(question=>!recentlyStudied.has(question.subject)&&!hasTopic(research,question.topic))
    .sort((a,b)=>Number(Boolean(b.comparison))-Number(Boolean(a.comparison))||b.noticedAt-a.noticedAt)[0];
  if(!entry) return null;
  research.fieldQuestions=research.fieldQuestions.filter(question=>question!==entry);
  const {titles}=subjects[entry.subject];
  const title=entry.comparison?.title??titles.find(title=>!alreadyRead.has(normalizeTitle(title)))??titles[0];
  return {...entry,title};
}

export function fieldResearchSource(pending) {
  const subject=subjects[pending.subject];
  if(!pending.topic?.startsWith(`field:${pending.subject}:`)||!subject?.titles?.includes(pending.title)) return null;
  return {title:pending.title,question:pending.question,followUp:pending.comparison?.followUp??subject.followUp};
}
