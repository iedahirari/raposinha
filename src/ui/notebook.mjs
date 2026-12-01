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
const date=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short',timeZone:'America/Sao_Paulo'});

export function lastComputerUse(research) {
  const at=research?.findings?.[0]?.at;
  if(Number.isFinite(at)) return `Última pesquisa concluída em ${date.format(at)}.`;
  if(research?.pending?.atComputer) return 'A raposinha chegou ao computador. A consulta está em andamento.';
  return 'A raposinha ainda não concluiu uma pesquisa.';
}

function element(tag,text) {
  const node=document.createElement(tag);
  if(text) node.textContent=text;
  return node;
}

function list(items) {
  const node=element('ul');
  for(const item of items) node.append(element('li',item));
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
    const openDetails=renderedPage===page?[...content.querySelectorAll('details')].map(node=>node.open):[];
    renderedPage=page;
    content.replaceChildren(element('h3',titles[page]));
    if(page==='thoughts') {
      const phase=state.perception?.phase;
      if(phase&&state.identity) content.append(element('p',`Raposa · ${phase}`));
      content.append(element('blockquote',state.thoughts?.[0]?.message??thoughts[state.action]??thoughts.Explorando));
      if(state.thoughts?.length>1) {
        const earlier=element('details');
        earlier.open=openDetails[0]??false;
        earlier.append(element('summary','Pensamentos anteriores'),list(state.thoughts.slice(1).map(thought=>thought.message)));
        content.append(earlier);
      }
      if(state.social) content.append(element('p',state.social.company<40?
        'Está com vontade de companhia.':'Está à vontade na clareira.'));
      content.append(element('p',`Afinidade com você · ${state.affinity}%`));
      const recent=element('details');
      recent.open=openDetails[state.thoughts?.length>1?1:0]??false;
      recent.append(element('summary','Atividades recentes'),list(groupActivities(state.journal)));
      content.append(recent);
    } else if(page==='discoveries') {
      content.append(element('p',`Sementes encontradas · ${state.seeds}`));
      for(const [label,types,clue] of groups) {
        const messages=discoveries.filter(event=>types.includes(event.type)).map(event=>event.message);
        if(label==='Natureza'&&state.rainExperience&&!discoveries.some(event=>event.type==='clima'))
          messages.push('Percebi a chuva na clareira.');
        content.append(element('h4',label),messages.length?list(new Set(messages)):element('p',clue));
        if(label==='Animais') {
          const companions=Object.values(state.social?.friends??{}).filter(friend=>friend.name);
          if(companions.length) content.append(list(companions.map(friend=>
            isTrustedFriend(friend)?`Gosto de passar um tempo com ${friend.name}.`:
              `Estou começando a conhecer ${friend.name}.`)));
        }
      }
      const others=discoveries.filter(event=>!groups.some(([,types])=>types.includes(event.type)));
      if(others.length) content.append(element('h4','Outros achados'),list(new Set(others.map(event=>event.message))));
    } else if(page==='learning') {
      const visits=new Map();
      for(const place of learned) {
        const use=place.type==='toca'?'dormir':'encontrar frutas';
        const note=`Aprendi que posso ${use} aqui: ${place.name}.`;
        visits.set(note,(visits.get(note)??0)+place.uses);
      }
      const notes=[...visits].map(([note,count])=>`${note} Visitas úteis: ${count}.`);
      for(const [id,edges] of Object.entries(state.memoryGraph??{})) {
        if(state.memory[id]&&edges[0]?.outcome==='vazia') {
          notes.push(`Na última visita, não encontrei frutas no local: ${state.memory[id].name}.`);
        }
      }
      if(state.shore) notes.push(`Aprendi o caminho até a margem do lago. Visitas: ${state.shore.visits}.`);
      content.append(notes.length?list(new Set(notes)):element('p','Quando eu usar um abrigo ou achar comida, vou lembrar do lugar.'));
      if(largestModel) {
        const details=element('details');
        details.open=openDetails[0]??false;
        details.append(element('summary','Detalhes'),element('p',`Maior rede de previsão · ${largestModel} neurônios`));
        content.append(details);
      }
    } else if(page==='research') {
      const {pending,findings=[]}=state.research??{};
      content.append(element('p',lastComputerUse(state.research)));
      if(pending) content.append(element('h4',pending.question),element('p',pending.atComputer?
        'A raposinha já chegou à toca. A consulta está pendente no servidor.':
        'A raposinha quer investigar isso quando voltar à toca.'));
      if(!pending&&!findings.length) content.append(element('p','As perguntas que a raposinha levar ao computador vão aparecer aqui.'));
      for(const finding of findings) {
        const article=element('article');
        article.append(element('h4',finding.question),element('p',date.format(finding.at)),element('p',finding.summary));
        if(/^https:\/\/pt\.wikipedia\.org\/wiki\/[^\s]+$/u.test(finding.url)) {
          const link=element('a',`Ler a fonte: ${finding.title}`);
          link.href=finding.url;
          link.target='_blank';
          link.rel='noopener noreferrer';
          article.append(link);
        }
        if(finding.observed) article.append(element('p',`Depois, na clareira: ${finding.observed}`));
        content.append(article);
      }
    } else {
      if(returning) content.append(element('p','Reunindo as atividades da sua ausência…'));
      if(letter) content.append(element('p',date.format(letter.at)),list(letter.messages));
      const diary=element('details');
      diary.open=openDetails[0]??false;
      diary.append(element('summary','Abrir diário completo'));
      if(!absences.length && !returning) content.append(element('p','Ao voltar depois de ficar fora, você poderá ler o que fiz na clareira.'));
      for(const [index,absence] of absences.entries()) {
        const session=element('details');
        session.open=openDetails[index+1]??(index===0);
        session.append(element('summary',`${date.format(absence.at)} · ${elapsed(absence.seconds)} simulados`));
        session.append(element('p',`Refeições: ${absence.meals} · Cochilos: ${absence.naps} · Sementes: ${absence.seeds}`));
        if(absence.learned?.length) {
          session.append(element('h4','O que aprendi'),list(absence.learned));
        }
        if(absence.entries?.length) session.append(list(groupActivities(absence.entries.map(event=>event.message))));
        else if(!absence.learned?.length) session.append(element('p','Passeei pela clareira nesse período.'));
        diary.append(session);
      }
      if(absences.length) content.append(diary);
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
