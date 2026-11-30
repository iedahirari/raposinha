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
const titles={thoughts:'Pensamentos',discoveries:'Descobertas',learning:'Aprendizados',away:'Diário de atividades'};
const date=new Intl.DateTimeFormat('pt-BR',{dateStyle:'short',timeStyle:'short'});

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

export function makeNotebook(getState,isReturning,stopPlayer) {
  const dialog=document.querySelector('#notebook');
  const content=document.querySelector('#notebook-page');
  const buttons=[...dialog.querySelectorAll('[data-page]')];
  let page='thoughts',renderedPage,signature='';

  function refresh() {
    if(!dialog.open) return;
    const state=getState();
    const returning=isReturning();
    const discoveries=state.discoveries??state.events.filter(event=>['semente','lugar','encontro'].includes(event.type));
    const learned=Object.values(state.memory).filter(place=>place.uses>0);
    const models=Object.entries(state.fruitModels??{});
    const largestModel=Math.max(0,...models.map(([,model])=>model.hidden.length));
    const values={thoughts:[state.action,state.affinity,state.journal,state.thoughts,state.perception?.phase,state.identity?.species,Math.floor((state.social?.company??55)/20)],discoveries:[state.seeds,discoveries],
      learning:[learned,state.shore,state.memoryGraph,largestModel],away:[state.absences,returning]};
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
      content.append(discoveries.length?list(discoveries.map(event=>event.message)):element('p','Os próximos achados da clareira vão aparecer aqui.'));
    } else if(page==='learning') {
      if(largestModel) content.append(element('p',`Maior rede de previsão · ${largestModel} neurônios`));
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
    } else {
      if(returning) content.append(element('p','Reunindo as atividades da sua ausência…'));
      const absences=state.absences??[];
      if(!absences.length && !returning) content.append(element('p','Ao voltar depois de ficar fora, você poderá ler o que fiz na clareira.'));
      for(const [index,absence] of absences.entries()) {
        const session=element('details');
        session.open=openDetails[index]??(index===0);
        session.append(element('summary',`${date.format(absence.at)} · ${elapsed(absence.seconds)} simulados`));
        session.append(element('p',`Refeições: ${absence.meals} · Cochilos: ${absence.naps} · Sementes: ${absence.seeds}`));
        if(absence.learned?.length) {
          session.append(element('h4','O que aprendi'),list(absence.learned));
        }
        if(absence.entries.length) session.append(list(groupActivities(absence.entries.map(event=>event.message))));
        else if(!absence.learned?.length) session.append(element('p','Passeei pela clareira nesse período.'));
        content.append(session);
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
