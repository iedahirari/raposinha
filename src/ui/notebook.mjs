import {faunaName} from '../sim/mammals.mjs';
import {isTrustedFriend} from '../sim/social.mjs';
import {preference,rememberPreference} from './clearing-ui.mjs';

const thoughts={
  'Explorando':'Vou dar uma volta e ver o que encontro na clareira.',
  'Farejando':'Tem alguma coisa escondida por aqui. Vou seguir o cheiro.',
  'Procurando frutas':'Estou com fome. Vou procurar um lugar onde já encontrei frutas.',
  'Comendo':'Essas frutas estavam gostosas!',
  'Procurando abrigo':'Estou cansada. Acho que está na hora de procurar um abrigo.',
  'Dormindo':'Quando eu acordar, quero explorar mais um pouco.',
  'Brincando':'É bom brincar quando você está por perto.',
  'Cumprimentando você':'Que bom que você chegou. Vou dar um oi!',
  'Indo te cumprimentar':'Olha quem está ali! Vou chegar mais perto.',
  'Descansando':'Vou ficar por aqui e descansar um pouco.'
};
const date=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'});

export function lastComputerUse(research) {
  const at=research?.findings?.[0]?.at;
  if(Number.isFinite(at)) return `Última pesquisa concluída em ${date.format(at)}.`;
  if(research?.pending?.atComputer) return 'A raposinha chegou ao computador. A consulta está em andamento.';
  return 'A raposinha ainda não concluiu uma pesquisa.';
}

function element(tag,text,className) {
  const node=document.createElement(tag);
  if(text) node.textContent=text;
  if(className) node.className=className;
  return node;
}

function researchStatus(pending) {
  if(!pending.atComputer) return 'Ela quer voltar à toca para pesquisar.';
  if(Number.isFinite(pending.retryAt)) return `A consulta à fonte falhou. Nova tentativa a partir de ${date.format(pending.retryAt)}.`;
  return 'Ela já chegou ao computador. O servidor roda a cada cinco minutos.';
}

function searchText(value) {
  return (value??'').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR');
}

function researchEntry(finding,details,expanded) {
  const {question,title,at,summary,from,url,observation,observed,followUp}=finding;
  const item=details(JSON.stringify(['research',at,question]),question||title,expanded);
  item.className='notebook-result';
  if(Number.isFinite(at)) {
    const timestamp=element('time',date.format(at));
    timestamp.dateTime=new Date(at).toISOString();
    item.firstElementChild.append(' ',timestamp);
  }
  if(title&&title!==question) item.append(element('h4',title));
  if(observation) item.append(element('h4','O que despertou a dúvida'),element('p',observation));
  item.append(element('p',summary));
  if(/^https:\/\/pt\.wikipedia\.org\/wiki\/[^\s]+$/u.test(url)) {
    const link=element('a',`Ler sobre ${title} na Wikipédia`);
    link.href=url;
    link.target='_blank';
    link.rel='noopener noreferrer';
    item.append(link);
  }
  if(from) item.append(element('p',`A pergunta surgiu após ler sobre ${from}.`));
  if(followUp?.question) item.append(element('h4','Nova dúvida'),element('p',followUp.question));
  if(observed) item.append(element('p',`Depois, na clareira: ${observed}`,'notebook-observed'));
  return item;
}

function researchSections(research,details,query,reportCount) {
  const nodes=[];
  const {pending,findings=[]}=research??{};
  if(pending) {
    const queued=element('section',null,'notebook-section notebook-pending');
    queued.append(element('h4','Pesquisa pendente'),element('p',pending.question,'notebook-question'),
      element('p',researchStatus(pending)));
    if(pending.observation) queued.append(element('h4','O que despertou a dúvida'),element('p',pending.observation));
    if(pending.from) queued.append(element('p',`A pergunta surgiu após ler sobre ${pending.from}.`));
    nodes.push(queued);
  }
  const words=query.split(/\s+/u).filter(Boolean);
  const matches=findings.filter(item=>{
    const text=searchText([item.question,item.title,item.summary,item.from,item.observation,item.observed,item.followUp?.question].join(' '));
    return words.every(word=>text.includes(word));
  });
  reportCount(words.length?`${matches.length} de ${findings.length} pesquisas concluídas`:
    `${findings.length} ${findings.length===1?'pesquisa concluída':'pesquisas concluídas'}`);
  const results=element('section',null,'notebook-section');
  results.append(element('h4','Pesquisas concluídas'));
  if(matches.length) {
    for(const [index,finding] of matches.entries()) results.append(researchEntry(finding,details,index===0));
  } else {
    results.append(element('p',words.length?'Nenhuma pesquisa corresponde à busca.':
      'Os resultados aparecem aqui quando a raposinha conclui uma pesquisa.','notebook-empty'));
  }
  nodes.push(results);
  return nodes;
}

function list(items) {
  const node=element('ul');
  for(const item of items) node.append(element('li',item));
  return node;
}

// Linha de resumo no topo de cada página: "Sementes 4 · Amigos 2".
function chips(pairs) {
  const node=element('ul',null,'notebook-chips');
  for(const [label,value] of pairs) {
    const chip=element('li');
    chip.append(element('span',label),element('strong',String(value)));
    node.append(chip);
  }
  return node;
}

// Seção com título, contagem opcional e um texto para quando ainda não há nada.
function section(title,items,empty) {
  const node=element('section',null,'notebook-section');
  const unique=[...new Set(items)];
  node.append(element('h4',unique.length?`${title} · ${unique.length}`:title));
  if(unique.length) node.append(list(unique));
  else if(empty) node.append(element('p',empty,'notebook-empty'));
  return node;
}


// O que sabemos de cada amigo: quem é, de onde veio, como está a amizade e o que aprendeu com a raposinha.
function friendList(companions) {
  const node=element('ul',null,'notebook-friends');
  for(const friend of companions) {
    const item=element('li');
    const kind=faunaName(friend.animal?.kind);
    item.append(element('strong',kind?`${friend.name}, ${kind}`:friend.name));
    const facts=[];
    if(friend.origin) facts.push(`Veio ${friend.origin}.`);
    facts.push(isTrustedFriend(friend)?'Gosta de passar um tempo com a raposinha.':'Está começando a conhecer a raposinha.');
    if(friend.atShore) facts.push('Já se encontraram na margem do lago.');
    item.append(element('p',facts.join(' ')));
    const lessons=friend.animal?.lessons??[];
    if(lessons.length) item.append(element('p',`Aprendeu com a raposinha: ${lessons.map(lesson=>lesson.subject).join(', ')}.`,'notebook-observed'));
    node.append(item);
  }
  return node;
}

export function groupActivities(messages) {
  const counts=new Map();
  for(const message of messages) counts.set(message,(counts.get(message)??0)+1);
  return [...counts].map(([message,count])=>count>1?`${message} · ${count} vezes`:message);
}

function elapsed(seconds) {
  const minutes=Math.floor(seconds/60);
  if(!minutes) return `${Math.floor(seconds)} s`;
  const hours=Math.floor(minutes/60);
  return hours?`${hours} h ${minutes%60} min`:`${minutes} min`;
}

const groups=[
  ['Lugares',['lugar'],'Um caminho novo pode levar a comida ou abrigo.'],
  ['Animais',['encontro','companhia'],'Um encontro da raposinha pode virar amizade.'],
  ['Natureza',['clima','semente','natureza'],'Vale observar o que muda com o tempo.']
];

export function returnLetter(absences) {
  const meaningful=['lugar','encontro','companhia','clima','semente','natureza'];
  for(const session of absences) {
    const notable=(session.entries??[]).filter(event=>meaningful.includes(event.type));
    const ordinary=(session.entries??[]).filter(event=>!meaningful.includes(event.type));
    const messages=[...new Set([...notable.map(event=>event.message),...(session.learned??[]),
      ...ordinary.map(event=>event.message)].filter(Boolean))].slice(0,3);
    if(messages.length&&Number.isFinite(session.at)) return {at:session.at,messages,key:JSON.stringify([session.serverDay??session.at,messages])};
  }
  return null;
}

export function makeNotebook(getState,isReturning,stopPlayer,getRole,getSavedAbsences) {
  const dialog=document.querySelector('#notebook');
  const viewport=dialog.querySelector('#notebook-page');
  const title=dialog.querySelector('#notebook-title');
  const buttons=[...dialog.querySelectorAll('[data-page]')];
  const tabs=new Map(buttons.map(button=>[button.dataset.page,button]));
  const panels=new Map(buttons.map(button=>[button.dataset.page,document.getElementById(button.getAttribute('aria-controls'))]));
  const search=dialog.querySelector('#notebook-research-search');
  const count=dialog.querySelector('#notebook-research-count');
  const unread=document.querySelector('#letter-unread');
  const scrollPositions=new Map();
  let page='thoughts',signature='',opener;

  function refresh() {
    const role=getRole();
    const absences=getSavedAbsences();
    const letter=returnLetter(absences);
    const marker=role&&'letter:'+role;
    if(marker&&letter&&dialog.open&&page==='away'&&preference(marker)!==letter.key)
      rememberPreference(marker,letter.key);
    unread.hidden=!marker||!letter||preference(marker)===letter.key;
    // O botão 📒 do canto abre direto na Carta quando há uma carta nova; senão, nos Pensamentos.
    const corner=document.querySelector('#return-letter');
    if(corner) {
      corner.dataset.notebook=unread.hidden?'thoughts':'away';
      corner.setAttribute('aria-label',unread.hidden?'Abrir caderninho':'Abrir caderninho: carta nova');
    }
    if(!dialog.open) return;
    const content=panels.get(page).querySelector('[data-notebook-content]');
    // Durante a leitura pelo teclado, a atualização do jogo espera o foco sair do conteúdo.
    if(content.contains(document.activeElement)) return;
    if(page==='research') search.disabled=!role;
    if(!role) {
      if(signature===`unavailable-${page}`) return;
      signature=`unavailable-${page}`;
      if(page==='research') count.textContent='';
      content.replaceChildren(element('p','Aguardando o progresso compartilhado da raposinha.','notebook-empty'));
      return;
    }
    const state=getState();
    const returning=isReturning();
    const discoveries=[...(state.discoveries??[]),...state.events.filter(event=>['clima','companhia'].includes(event.type))];
    const learned=Object.values(state.memory).filter(place=>place.uses>0);
    const models=Object.entries(state.fruitModels??{});
    const neurons=models.reduce((total,[,model])=>total+model.hidden.length,0);
    const query=page==='research'?searchText(search.value).trim():'';
    const values={thoughts:[state.action,state.affinity,state.journal,state.thoughts,state.perception?.phase,state.identity?.species,state.reflections?.rain,state.reflections?.sharedDoubts,Math.floor((state.social?.company??55)/20)],discoveries:[state.seeds,discoveries,state.rainExperience,state.social?.friends,state.animals?.map(animal=>animal.lessons?.length??0)],
      learning:[learned,state.shore,state.memoryGraph,neurons,state.research,state.learningQuestions],research:[state.research,query],away:[absences,returning]};
    const latest=JSON.stringify([page,values[page]]);
    if(latest===signature) return;
    signature=latest;
    // Guarda quais "details" estavam abertos, pelo nome, para não fechá-los a cada atualização.
    const scrollTop=viewport.scrollTop;
    const openDetails=new Map([...content.querySelectorAll('details[data-key]')].map(node=>[node.dataset.key,node.open]));
    const details=(key,summary,opened=false)=>{
      const node=element('details');
      node.dataset.key=key;
      node.open=openDetails.get(key)??opened;
      node.append(element('summary',summary));
      return node;
    };
    content.replaceChildren();

    if(page==='thoughts') {
      const phase=state.perception?.phase;
      content.append(element('blockquote',state.thoughts?.[0]?.message??thoughts[state.action]??thoughts.Explorando));
      const status=[['Agora',state.action||'Explorando']];
      if(phase) status.push(['Período',phase]);
      if(state.social) status.push(['Humor',state.social.company<40?'quer companhia':'à vontade']);
      status.push(['Afinidade',`${state.affinity}%`]);
      content.append(chips(status));
      const reflection=state.reflections?.rain;
      if(reflection) {
        const study=details('rain-question',reflection.question);
        const weather={leve:'chuva leve',forte:'chuva forte',chuva:'chuva'};
        for(const branch of reflection.branches) {
          study.append(element('h4',branch.intention));
          const evidence=branch.observations.map(item=>item.report?
            `${item.source}, sobre ${item.name}: ${item.report}`:
            item.revision??`Em ${item.name}, ${item.outcome==='seco'?'fiquei seca':'as gotas me alcançaram'} durante a ${weather[item.strength]}.`);
          study.append(evidence.length?list(evidence):element('p','Ainda quero investigar este caminho.','notebook-empty'));
        }
        const card=element('section',null,'notebook-section');
        card.append(element('h4','Investigações'),study);
        content.append(card);
      }
      const doubts=state.reflections?.sharedDoubts??[];
      if(doubts.length) {
        const shared=details('shared-doubts','Dúvidas que me contaram');
        const entries=element('ul');
        for(const doubt of doubts) {
          const entry=element('li');
          entry.append(element('strong',doubt.name),element('p',doubt.question));
          if(doubt.place) entry.append(element('p',doubt.place,'notebook-date'));
          if(doubt.reading) entry.append(element('p',`Lembrei da pesquisa sobre ${doubt.reading}.`));
          if(doubt.followUp) entry.append(element('p',`Depois, ${doubt.name} me contou o que observou. ${doubt.followUp.result}`));
          entries.append(entry);
        }
        shared.append(entries);
        content.append(shared);
      }
      const earlier=state.thoughts?.slice(1).map(thought=>thought.message)??[];
      if(earlier.length) {
        const node=details('earlier',`Pensamentos anteriores · ${earlier.length}`);
        node.append(list(earlier));
        content.append(node);
      }
      const activities=groupActivities(state.journal??[]);
      const recent=details('recent',`Atividades recentes · ${activities.length}`);
      recent.append(activities.length?list(activities):element('p','Ela ainda não fez nada que valha anotar.','notebook-empty'));
      content.append(recent);
    } else if(page==='discoveries') {
      const companions=Object.entries(state.social?.friends??{}).filter(([,friend])=>friend.name)
        .map(([index,friend])=>({...friend,animal:state.animals?.[index]}))
        .sort((a,b)=>Number(isTrustedFriend(b))-Number(isTrustedFriend(a)));
      content.append(chips([['Sementes',state.seeds??0],['Descobertas',new Set(discoveries.map(event=>event.message)).size],
        ['Amigos',companions.filter(isTrustedFriend).length]]));
      for(const [label,types,clue] of groups) {
        const messages=discoveries.filter(event=>types.includes(event.type)).map(event=>event.message);
        if(label==='Natureza'&&state.rainExperience&&!discoveries.some(event=>event.type==='clima'))
          messages.push('Percebi a chuva na clareira.');
        content.append(section(label,messages,label==='Animais'&&companions.length?'':clue));
        if(label==='Animais'&&companions.length) content.lastChild.append(friendList(companions));
      }
      const others=discoveries.filter(event=>!groups.some(([,types])=>types.includes(event.type)));
      if(others.length) content.append(section('Outros achados',others.map(event=>event.message)));
    } else if(page==='learning') {
      content.append(chips([['Neurônios de previsão',neurons]]));
      const items=[];
      for(const place of [...learned].sort((a,b)=>b.uses-a.uses))
        items.push(`${place.type==='toca'?'Posso descansar':'Encontro frutas'} em ${place.name}.`);
      for(const [id,edges] of Object.entries(state.memoryGraph??{}))
        if(state.memory[id]&&edges[0]?.outcome==='vazia') items.push(`Na última visita, não havia frutas em ${state.memory[id].name}.`);
      if(state.shore) items.push('Sei o caminho até a margem do lago.');
      content.append(section('Experiências na clareira',items,'Quando ela aprender algo explorando, vai aparecer aqui.'));
      const lessons=state.learningQuestions??[];
      if(lessons.length) {
        const questions=details('learning-questions',`Dúvidas que nasceram na clareira · ${lessons.length}`);
        const entries=element('ul');
        for(const lesson of lessons) {
          const item=element('li');
          item.append(element('p',lesson.message),element('strong',lesson.question));
          entries.append(item);
        }
        questions.append(entries);
        content.append(questions);
      }
      const findings=state.research?.findings??[];
      const reading=element('section',null,'notebook-section');
      reading.append(element('h4','O que aprendeu no computador'));
      if(findings.length) {
        const entries=element('ul');
        for(const finding of findings.slice(0,3)) {
          const item=element('li',null,'notebook-research');
          const excerpt=finding.summary?.split(/(?<=[.!?])\s+/u,1)[0]??'';
          item.append(element('strong',finding.title||finding.question),element('p',excerpt));
          if(finding.followUp?.question) item.append(element('p',finding.followUp.question,'notebook-observed'));
          if(finding.observed) item.append(element('p',finding.observed,'notebook-observed'));
          entries.append(item);
        }
        reading.append(entries);
      } else {
        reading.append(element('p','As primeiras leituras vão aparecer aqui.','notebook-empty'));
      }
      const browse=element('button','Ver todas as pesquisas','notebook-secondary');
      browse.type='button';
      browse.addEventListener('click',()=>{
        search.value='';
        select('research',true);
      });
      reading.append(browse);
      content.append(reading);
    } else if(page==='research') {
      content.append(...researchSections(state.research,details,query,message=>{
        if(count.textContent!==message) count.textContent=message;
      }));
    } else {
      if(returning) content.append(element('p','Reunindo as atividades da sua ausência…','notebook-empty'));
      const latestLetter=element('section',null,'notebook-section notebook-letter');
      latestLetter.append(element('h4','Carta mais recente'));
      if(letter) latestLetter.append(element('p',date.format(letter.at),'notebook-date'),list(letter.messages));
      else if(!returning) latestLetter.append(element('p','Ao voltar depois de ficar fora, você poderá ler o que ela fez na clareira.','notebook-empty'));
      content.append(latestLetter);
      if(absences.length) {
        const diary=details('diary',`Diário completo · ${absences.length} ${absences.length===1?'ausência':'ausências'}`);
        for(const [index,absence] of absences.entries()) {
          const session=details(`absence-${absence.at}`,`${date.format(absence.at)} · ${elapsed(absence.seconds)} na clareira`,index===0);
          session.append(chips([['Refeições',absence.meals],['Cochilos',absence.naps],['Sementes',absence.seeds]]));
          if(absence.learned?.length) session.append(section('O que aprendi',absence.learned));
          if(absence.entries?.length) session.append(section('O que fiz',groupActivities(absence.entries.map(event=>event.message))));
          else if(!absence.learned?.length) session.append(element('p','Passeei pela clareira nesse período.','notebook-empty'));
          diary.append(session);
        }
        content.append(diary);
      }
    }
    viewport.scrollTop=scrollTop;
  }

  function select(next,focus=false) {
    const changed=next!==page;
    if(changed) {
      scrollPositions.set(page,viewport.scrollTop);
      page=next;
      for(const [key,tab] of tabs) {
        const selected=key===page;
        tab.setAttribute('aria-selected',String(selected));
        tab.tabIndex=selected?0:-1;
        panels.get(key).hidden=!selected;
      }
    }
    if(focus) tabs.get(page).focus({preventScroll:true});
    refresh();
    if(changed||!focus) viewport.scrollTop=scrollPositions.get(page)??0;
  }

  search.addEventListener('input',refresh);
  viewport.addEventListener('scroll',()=>{
    if(dialog.open) scrollPositions.set(page,viewport.scrollTop);
  });
  for(const panel of panels.values()) panel.addEventListener('focusout',()=>queueMicrotask(refresh));
  for(const trigger of document.querySelectorAll('[data-notebook]')) trigger.onclick=()=>{
    stopPlayer();
    opener=trigger;
    dialog.showModal();
    title.focus({preventScroll:true});
    signature='';
    select(trigger.dataset.notebook);
  };
  dialog.addEventListener('close',()=>{
    opener?.focus();
  });
  for(const [index,button] of buttons.entries()) {
    button.onclick=()=>select(button.dataset.page,true);
    button.addEventListener('keydown',event=>{
      if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey) return;
      const targets={ArrowLeft:(index+buttons.length-1)%buttons.length,
        ArrowRight:(index+1)%buttons.length,Home:0,End:buttons.length-1};
      const target=targets[event.key];
      if(target===undefined) return;
      event.preventDefault();
      select(buttons[target].dataset.page,true);
    });
  }
  return {refresh,isOpen:()=>dialog.open};
}
