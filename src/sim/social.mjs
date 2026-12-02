import {faunaName,faunaNeedsWater,mammals} from './mammals.mjs';
import {answerObservation,askAboutObservation,compareObservations,lessonDialogue,relevantReading} from './animal-dialogue.mjs';
import {isHungry} from './fox-needs.mjs';
import {faunaPose} from './fauna.mjs';
import {distance} from './navigation.mjs';
import {researchTopics} from './cabin-life.mjs';

const names={frog:'o sapinho',bird:'um pássaro',fish:'um peixe'};
export const friendName=animal=>names[animal.kind]??mammals[animal.kind]?.name;
const origins=['da vitória-régia do lago','do poleiro perto da margem',
  'do poleiro perto do arbusto silvestre','do poleiro perto da toca',
  'do lado leste do lago','do lado sul do lago','do lado norte do lago'];
const firstSounds=['Lu','Li','Na','Mi','Ta','Aru'];
const lastSounds=['ma','ri','lu','na','mi','vi','ra'];

export function chooseIdentity(animals,index) {
  const animal=animals[index];
  if(animal.identity) return animal.identity;
  const concepts=animal.worldLearning?.concepts??{};
  const inspiration=['água','árvores','grama','chuva'].sort((a,b)=>
    (concepts[b]?.visits??0)-(concepts[a]?.visits??0)).find(cue=>concepts[cue]?.visits>0);
  const place=origins[index]??mammals[animal.kind]?.origin??'da clareira';
  let preference=animal.seed>>>0;
  for(const letter of inspiration??place) preference=(Math.imul(preference,31)+letter.codePointAt(0))>>>0;
  const count=firstSounds.length*lastSounds.length;
  const used=new Set(animals.map(other=>other.identity?.name));
  for(let offset=0;offset<count;offset++) {
    const choice=(preference+offset)%count;
    const name=firstSounds[Math.floor(choice/lastSounds.length)]+lastSounds[choice%lastSounds.length];
    if(!used.has(name)) return animal.identity={name,origin:place,inspiration};
  }
}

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
  const nearby=animals.flatMap((animal,id)=>water||!faunaNeedsWater(animal.kind)?
    [{animal,id,pose:faunaPose(animal,time)}]:[]);
  for(const [index,a] of nearby.entries()) {
    for(const b of nearby.slice(index+1)) {
      if(Math.abs(a.pose.y-b.pose.y)>.55||distance(a.pose,b.pose)>1) continue;
      meet(a.animal,b.id,time);
      meet(b.animal,a.id,time);
    }
  }
}

export function isTrustedFriend(friend) {
  return (friend?.trust??(friend?.meetings>=3?4:friend?.meetings??0))>=4;
}

export function shareCompany(state,index,place) {
  const animal=state.animals[index];
  state.social??={company:55,friends:{}};
  const previous=state.social.friends[index];
  if(previous&&state.time-previous.last<45) return false;
  const meetings=(previous?.meetings??0)+1;
  const {phase,rain,hearsWater}=state.perception??{};
  const moment=place?{place,phase,rain,hearsWater}:undefined;
  const previousMoment=previous?.lastMoment;
  const different=moment&&previousMoment&&(moment.place!==previousMoment.place||
    moment.rain!==previousMoment.rain||moment.phase!==previousMoment.phase);
  const earned=!previous||different||state.time-previous.last>=120;
  const trust=(previous?.trust??(isTrustedFriend(previous)?4:previous?.meetings??0))+
    (earned?(different?2:1):0);
  const friend={...previous,meetings,trust,last:state.time,lastMoment:moment??previousMoment,
    atShore:Boolean(previous?.atShore||place==='margem do lago')};
  state.social.friends[index]=friend;
  state.social.company=Math.min(100,state.social.company+(isTrustedFriend(friend)?32:18));
  meet(animal,'fox',state.time);
  if(state.time>=animal.arrive) animal.next=Math.max(animal.next??state.time,state.time+3);
  return !isTrustedFriend(previous)&&isTrustedFriend(friend);
}

const newsLifetime=90;

export function noticeFood(animals,buildings,stores,time) {
  if(time%2!==0) return;
  for(const animal of animals) {
    if(animal.kind!=='bird'&&animal.kind!=='squirrel'&&animal.kind!=='opossum') continue;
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

// A raposinha ensina aos amigos o que leu no computador da toca. Cada animal guarda as lições
// em animal.lessons, e isso muda um pouco o comportamento dele (veja fauna.mjs).
export function firstSentence(text,limit=160) {
  const sentence=(text??'').trim().split(/(?<=[.!?])\s/u)[0]??'';
  return sentence.length>limit?sentence.slice(0,limit).replace(/\s+\S*$/u,'')+'…':sentence;
}

export function teachFriend(state,animal,friend) {
  if(!friend?.name||(friend.meetings??0)<2) return null;
  const known=new Set((animal.lessons??[]).map(item=>item.topic));
  const finding=(state.research?.findings??[]).filter(item=>relevantReading(animal.kind,item))
    .slice(0,30).find(item=>!known.has(item.topic)&&firstSentence(item.summary));
  if(!finding) return null;
  const lesson={topic:finding.topic,subject:researchTopics[finding.topic]?.subject??finding.title,
    fact:firstSentence(finding.summary),time:state.time};
  // Guarda as 30 últimas lições; as da clareira (que mudam o comportamento) ficam sempre.
  const lessons=[...(animal.lessons??[]),lesson];
  animal.lessons=lessons.filter((item,index)=>researchTopics[item.topic]||index>=lessons.length-30);
  return lesson;
}

const relatedReading={frog:['lake','rain'],fish:['lake'],bird:['rain','cloud'],
  mouse:['seed','mouse'],squirrel:['seed','fruit','squirrel'],opossum:['fruit','opossum']};
const doubtReplies={
  frog:'Posso observar como a água se mexe perto da margem.',
  fish:'Da margem posso observar como a luz bate na água.',
  bird:'Também quero descobrir quais lugares protegem das gotas.',
  mouse:'Posso reparar em quais raízes ficam cobertas pelo capim.',
  squirrel:'Vou observar quais raízes têm cantinhos onde cabem sementes.',
  opossum:'Vou farejar perto dos arbustos para ver quais frutas caem ali.'
};

export function talkToFox(state,index) {
  return talkToFoxWithTurns(state,index)?.message??null;
}

export function talkToFoxWithTurns(state,index) {
  const animal=state.animals[index];
  const friend=state.social.friends[index];
  if(state.time<(friend.nextTalk??0)) return null;
  const identity=chooseIdentity(state.animals,index);
  const speaker=friend.name??faunaName(animal.kind);
  const answer=(turns,seconds,topic)=>{
    friend.nextTalk=state.time+seconds;
    return {message:turns.map(turn=>`${turn.speaker}: “${turn.text}”`).join(' '),topic,turns};
  };
  const exchange=(fox,reply,seconds=75,label=speaker,topic)=>{
    return answer([{speaker:'Raposinha',text:fox},{speaker:label,text:reply}],seconds,topic);
  };
  const asking=isHungry(state);
  const news=animal.foodNews;
  const fresh=news&&state.time-news.seen<newsLifetime;
  const results=state.memoryGraph?.[`pistas:${index}`]??[];
  const checked=fresh&&results.some(edge=>edge.place===news.id&&edge.seen===news.seen);
  const giveFoodTip=()=>{
    if(!fresh||checked||foodHint(state,news.id)) return null;
    const harvest=state.stores[news.id]??0;
    state.sharedHarvests??={};
    if(!asking&&state.sharedHarvests[news.id]===harvest) return null;
    if(asking&&friend.lastFoodTip?.id===news.id&&state.time-friend.lastFoodTip.time<180) return null;
    state.sharedHarvests[news.id]=harvest;
    friend.lastFoodTip={id:news.id,time:state.time};
    state.foodTips??={};
    state.foodTips[news.id]={seen:news.seen,from:index};
    state.memory[news.id]??={...news.garden,uses:0};
    const reply=`Vi frutas neste lugar há pouco: ${news.garden.name}.`;
    if(asking) return exchange('Você viu frutas por aqui?',reply,60,speaker,'food-question');
    return answer([{speaker,text:reply},{speaker:'Raposinha',text:'Vou me lembrar desse lugar.'}],60);
  };
  if(asking) {
    const tip=giveFoodTip();
    if(tip) return tip;
  }
  if(!friend.name&&identity) {
    if(!asking) {
      const tip=giveFoodTip();
      if(tip) return tip;
    }
    friend.name=identity.name;
    friend.origin=identity.origin;
    return exchange('Como você gosta de ser chamado? De onde você veio?',
      `Pode me chamar de ${identity.name}. Vim ${identity.origin}.`,60,identity.name);
  }
  const study=animal.investigation;
  const returned=answerObservation(state,animal,index,speaker);
  if(returned) return answer(returned,75,'study-follow-up');
  const pending=study?.pending;
  const question=study?.reflection?.question??(!pending?.point?.garden?pending?.question:undefined);
  const shared=state.reflections?.sharedDoubts?.find(doubt=>doubt.companion===index&&doubt.question===question);
  const canShareDoubt=question&&!shared&&friend.name&&friend.meetings>=2;
  const askFirst=canShareDoubt&&friend.sharedDiscoveries?.length>0;
  const discovery=study?.discovery;
  const discoveryKey=discovery&&`${discovery.context}|${discovery.place}|${discovery.good}`;
  if(!askFirst&&discovery&&friend.meetings>=2&&state.time-discovery.time<1500&&
      !(friend.sharedDiscoveries??[]).includes(discoveryKey)) {
    (friend.sharedDiscoveries??=[]).push(discoveryKey);
    const followUp=shared&&discovery.question===shared.question&&discovery.time>shared.time;
    if(followUp) shared.followUp={time:discovery.time,result:discovery.revision??discovery.result};
    const turns=[
      {speaker,text:discovery.revision??`Fui conferir ${discovery.place}. ${discovery.result}`},
      {speaker:'Raposinha',text:followUp?'Lembro dessa pergunta. Agora já temos uma observação para comparar.':
        'Será que vou perceber a mesma coisa quando passar por lá?'}
    ];
    if(!followUp&&discovery.revision) {
      const next=askAboutObservation(state,animal,index,speaker,discovery);
      if(next) turns.push({speaker,text:next});
    }
    return {...answer(turns,75,'field-discovery'),sharedQuestion:discovery.question};
  }
  if(canShareDoubt) {
    const reading=state.research?.findings.find(finding=>relatedReading[animal.kind]?.includes(finding.topic));
    const doubts=(state.reflections??={}).sharedDoubts??=[];
    doubts.unshift({companion:index,name:speaker,question,time:state.time,reading:reading?.title});
    doubts.length=Math.min(doubts.length,24);
    const reply=reading?`Eu li sobre ${reading.title} no computador. ${doubtReplies[animal.kind]}`:doubtReplies[animal.kind];
    return answer([{speaker,text:question},{speaker:'Raposinha',text:reply}],75,'shared-doubt');
  }
  if(friend.meetings>=2) {
    const comparison=compareObservations(animal,friend,speaker);
    if(comparison) return answer(comparison,75,'study-comparison');
  }
  const waiting=animal.lastMeetingWait;
  const waitingTopic=waiting&&`${waiting.context}:${waiting.found}`;
  if(waiting&&!(friend.waitingTopics??[]).includes(waitingTopic)&&state.time-waiting.time<600) {
    (friend.waitingTopics??=[]).push(waitingTopic);
    const when=waiting.context.endsWith('depois da chuva')?'depois da chuva':'nesse horário';
    return waiting.found?
      answer([{speaker,text:`Voltei a um lugar onde já encontrei você ${when}. Que bom que apareceu!`},
        {speaker:'Raposinha',text:'Que bom te ver de novo! Posso ficar um pouco por aqui.'}],75):
      answer([{speaker,text:'Esperei um pouco onde a gente já se encontrou. Como você não apareceu, segui meu caminho.'},
        {speaker:'Raposinha',text:'Dessa vez a gente se encontrou aqui. Que bom te ver.'}],75);
  }
  const report=results.find(edge=>edge.intention==='check-tip'&&edge.time>(friend.lastTipReport??-1));
  if(report) {
    friend.lastTipReport=report.time;
    return report.outcome==='confirmada'?
      exchange('Encontrei as frutas que você me contou. Obrigada pela pista!',
        'Que bom que você encontrou! Se eu vir mais frutas, eu aviso.') :
      exchange('Quando cheguei lá, já não tinha mais fruta.',
        'Entendi. Da próxima vez eu te conto há quanto tempo passei por lá.');
  }
  if(state.perception?.rain&&!friend.talkedAboutRain) {
    friend.talkedAboutRain=true;
    const reply={frog:'Gosto de ficar perto da água quando chove.',bird:'Prefiro pousar enquanto as gotas caem.',
      fish:'Daqui de baixo eu vejo as gotas mexerem com a água.',
      mouse:'Procuro as raízes onde consigo ficar ao abrigo do capim molhado.',
      squirrel:'Costumo descer quando as gotas deixam os galhos escorregadios.',
      opossum:'Com o chão molhado, presto atenção em cheiros perto dos arbustos.'};
    return exchange('O que você percebe quando chove?',reply[animal.kind]);
  }
  if(isTrustedFriend(friend)&&!friend.talkedAsFriends) {
    friend.talkedAsFriends=true;
    return answer([{speaker,text:'Que bom que você voltou. Quer ficar por aqui um pouco?'},
      {speaker:'Raposinha',text:'Quero. Gostei de ficar com você da última vez.'}],75);
  }
  const lesson=teachFriend(state,animal,friend);
  if(lesson) return answer(lessonDialogue(state,animal,index,speaker,lesson),75,'cabin-teach');
  const finding=state.research?.findings.find(item=>item.topic===animal.kind&&item.observed);
  if(finding&&isTrustedFriend(friend)&&!friend.discussedResearch) {
    friend.discussedResearch=true;
    const subject=researchTopics[animal.kind]?.subject??faunaName(animal.kind);
    const reply={frog:'Podemos ir até a margem e observar juntos.',
      bird:'Podemos olhar a entrada da casa dos pássaros quando eu pousar por lá.',
      fish:'Fique na beira do lago que eu subo pertinho da superfície.',
      mouse:'Posso te mostrar o capim que cobre as raízes.',
      squirrel:'Posso voltar ao pé da árvore onde escondi sementes.',
      opossum:'Posso te contar o que farejei perto dos frutos caídos.'}[animal.kind];
    return exchange(`Li sobre ${subject} na toca. Você me mostra o que vê aqui na clareira?`,reply,
      75,speaker,'cabin-research');
  }
  const moment=friend.lastMoment;
  if(friend.meetings>=2&&friend.last===state.time&&moment?.place==='margem do lago'&&
    typeof moment.rain==='boolean'&&typeof moment.hearsWater==='boolean'&&
    (moment.hearsWater||friend.lakeTalk)) {
    const observation=`${moment.rain}:${moment.hearsWater}`;
    const previous=friend.lakeTalk;
    const heard=previous?.heard??[];
    if(!heard.includes(observation)) {
      friend.lakeTalk={rain:moment.rain,hearsWater:moment.hearsWater,heard:[...heard,observation]};
      if(!previous) return exchange('Será que o lago faz esse mesmo barulho quando o tempo muda?',
        'Vamos ficar por aqui um pouco para escutar.',75,speaker,'shared-lake');
      const prompt=previous.rain!==moment.rain?
        (moment.rain?'Da outra vez estava sem chuva. Você ainda ouve o lago com essas gotas?':
          'Da outra vez estava chovendo. Você consegue ouvir melhor a água agora?'):
        'Lembra de quando paramos para escutar o lago? O que você ouve agora?';
      const reply=moment.hearsWater?'Daqui eu consigo ouvir a água. Vamos ficar mais um pouco.':
        'Dessa vez eu mal ouço a água daqui. Vou ficar quietinha para tentar escutar.';
      return answer([{speaker,text:prompt},{speaker:'Raposinha',text:reply}],75,'shared-lake');
    }
  }
  if(!asking) {
    const tip=giveFoodTip();
    if(tip) return tip;
  }
  if(asking&&animal.kind==='bird'&&!fresh&&state.time>=(friend.nextFoodQuestion??0)) {
    friend.nextFoodQuestion=state.time+480;
    return exchange('Você encontrou frutas enquanto voava?','Não tenho uma pista recente de frutas.',90,speaker,'food-question');
  }
  return null;
}
