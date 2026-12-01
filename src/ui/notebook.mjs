import {isTrustedFriend} from '../sim/social.mjs?v=cabanas-1';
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
const titles={thoughts:'Pensamentos',discoveries:'Descobertas',learning:'Aprendizados',research:'Pesquisas na toca',away:'Carta da clareira'};
const intros={
  thoughts:'O que a raposinha está pensando agora e o que fez há pouco.',
  discoveries:'Lugares, animais e mudanças da natureza que ela encontrou.',
  learning:'O que a experiência ensinou: onde comer, onde dormir e por onde andar.',
  research:'Perguntas que ela levou ao computador da toca e o que leu.',
  away:'O que aconteceu na clareira enquanto você estava fora.'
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
  node.append(unique.length?list(unique):element('p',empty,'notebook-empty'));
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
  const content=document.querySelector('#notebook-page');
  const buttons=[...dialog.querySelectorAll('[data-page]')];
  const unread=document.querySelector('#letter-unread');
  let page='thoughts',renderedPage,signature='';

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
    if(!role) {
      content.replaceChildren(element('h3',titles[page]),element('p','O caderno aparece quando o progresso compartilhado estiver disponível.'));
      signature='';
      return;
    }
    const state=getState();
    const returning=isReturning();
    const discoveries=[...(state.discoveries??[]),...state.events.filter(event=>['clima','companhia'].includes(event.type))];
    const learned=Object.values(state.memory).filter(place=>place.uses>0);
    const models=Object.entries(state.fruitModels??{});
    const largestModel=Math.max(0,...models.map(([,model])=>model.hidden.length));
    const values={thoughts:[state.action,state.affinity,state.journal,state.thoughts,state.perception?.phase,state.identity?.species,Math.floor((state.social?.company??55)/20)],discoveries:[state.seeds,discoveries,state.rainExperience,state.social?.friends],
      learning:[learned,state.shore,state.memoryGraph,largestModel],research:state.research,away:[absences,returning]};
    const latest=JSON.stringify([page,values[page]]);
    if(latest===signature) return;
    signature=latest;
    // Guarda quais "details" estavam abertos, pelo nome, para não fechá-los a cada atualização.
    const openDetails=new Map(renderedPage===page?
      [...content.querySelectorAll('details[data-key]')].map(node=>[node.dataset.key,node.open]):[]);
    const details=(key,summary,opened=false)=>{
      const node=element('details');
      node.dataset.key=key;
      node.open=openDetails.get(key)??opened;
      node.append(element('summary',summary));
      return node;
    };
    renderedPage=page;
    content.replaceChildren(element('h3',titles[page]),element('p',intros[page],'notebook-intro'));

    if(page==='thoughts') {
      const phase=state.perception?.phase;
      content.append(element('blockquote',state.thoughts?.[0]?.message??thoughts[state.action]??thoughts.Explorando));
      const status=[['Agora',state.action||'Explorando']];
      if(phase) status.push(['Período',phase]);
      if(state.social) status.push(['Humor',state.social.company<40?'quer companhia':'à vontade']);
      status.push(['Afinidade',`${state.affinity}%`]);
      content.append(chips(status));
      const earlier=state.thoughts?.slice(1).map(thought=>thought.message)??[];
      if(earlier.length) {
        const node=details('earlier',`Pensamentos anteriores · ${earlier.length}`,true);
        node.append(list(earlier));
        content.append(node);
      }
      const activities=groupActivities(state.journal??[]);
      const recent=details('recent',`Atividades recentes · ${activities.length}`);
      recent.append(activities.length?list(activities):element('p','Ela ainda não fez nada que valha anotar.','notebook-empty'));
      content.append(recent);
    } else if(page==='discoveries') {
      const companions=Object.values(state.social?.friends??{}).filter(friend=>friend.name)
        .sort((a,b)=>Number(isTrustedFriend(b))-Number(isTrustedFriend(a)));
      content.append(chips([['Sementes',state.seeds??0],['Descobertas',new Set(discoveries.map(event=>event.message)).size],
        ['Amigos',companions.filter(isTrustedFriend).length]]));
      for(const [label,types,clue] of groups) {
        const messages=discoveries.filter(event=>types.includes(event.type)).map(event=>event.message);
        if(label==='Natureza'&&state.rainExperience&&!discoveries.some(event=>event.type==='clima'))
          messages.push('Percebi a chuva na clareira.');
        if(label==='Animais') messages.push(...companions.map(friend=>isTrustedFriend(friend)?
          `Gosto de passar um tempo com ${friend.name}.`:`Estou começando a conhecer ${friend.name}.`));
        content.append(section(label,messages,clue));
      }
      const others=discoveries.filter(event=>!groups.some(([,types])=>types.includes(event.type)));
      if(others.length) content.append(section('Outros achados',others.map(event=>event.message)));
    } else if(page==='learning') {
      const food=new Map(),rest=new Map();
      for(const place of learned) {
        const target=place.type==='toca'?rest:food;
        target.set(place.name,(target.get(place.name)??0)+place.uses);
      }
      const visits=map=>[...map].sort((a,b)=>b[1]-a[1]).map(([name,count])=>`${name} · ${count} ${count===1?'visita útil':'visitas úteis'}`);
      const empty=Object.entries(state.memoryGraph??{})
        .filter(([id,edges])=>state.memory[id]&&edges[0]?.outcome==='vazia')
        .map(([id])=>`${state.memory[id].name} estava sem frutas na última visita.`);
      const paths=state.shore?[`Caminho até a margem do lago · ${state.shore.visits} ${state.shore.visits===1?'visita':'visitas'}`]:[];
      content.append(chips([['Lugares',learned.length],['Caminhos',paths.length]]));
      content.append(section('Onde encontrar comida',visits(food),'Quando achar frutas, ela vai lembrar do lugar.'));
      content.append(section('Onde descansar',visits(rest),'Quando usar um abrigo, ela vai lembrar dele.'));
      if(empty.length) content.append(section('Para conferir de novo',empty));
      content.append(section('Caminhos',paths,'Ela ainda não aprendeu um caminho especial.'));
      if(largestModel) {
        const node=details('curious','Para curiosos');
        node.append(element('p',`Para prever onde haverá frutas, ela usa pequenas redes neurais. A maior já tem ${largestModel} neurônios e cresce quando erra demais.`));
        content.append(node);
      }
    } else if(page==='research') {
      const {pending,findings=[]}=state.research??{};
      content.append(chips([['Concluídas',findings.length],['Em andamento',pending?1:0]]));
      if(pending) {
        const box=element('section',null,'notebook-section notebook-pending');
        box.append(element('h4','Pergunta em andamento'),element('p',pending.question,'notebook-question'),
          element('p',pending.atComputer?'Ela está no computador, lendo sobre isso agora.':
            'Ela vai pesquisar isso quando voltar à toca.','notebook-empty'));
        content.append(box);
      }
      const done=element('section',null,'notebook-section');
      done.append(element('h4',findings.length?`Pesquisas concluídas · ${findings.length}`:'Pesquisas concluídas'));
      if(!findings.length) done.append(element('p','As perguntas que a raposinha levar ao computador vão aparecer aqui.','notebook-empty'));
      for(const finding of findings) {
        const article=element('article',null,'notebook-card');
        article.append(element('h5',finding.question),element('p',date.format(finding.at),'notebook-date'),element('p',finding.summary));
        if(finding.observed) article.append(element('p',`Depois, na clareira: ${finding.observed}`,'notebook-observed'));
        if(/^https:\/\/pt\.wikipedia\.org\/wiki\/[^\s]+$/u.test(finding.url)) {
          const link=element('a',`Fonte: ${finding.title} (Wikipédia)`);
          link.href=finding.url;
          link.target='_blank';
          link.rel='noopener noreferrer';
          article.append(link);
        }
        done.append(article);
      }
      content.append(done);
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
  }

  function select(next) {
    page=next;
    for(const option of buttons) option.setAttribute('aria-pressed',String(option.dataset.page===page));
    refresh();
  }
  for(const trigger of document.querySelectorAll('[data-notebook]')) trigger.onclick=()=>{
    stopPlayer();
    dialog.showModal();
    signature='';
    select(trigger.dataset.notebook);
  };
  for(const button of buttons) button.onclick=()=>select(button.dataset.page);
  return {refresh,isOpen:()=>dialog.open};
}
