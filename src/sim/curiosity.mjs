const themes={
  animais:/^(rapos|lobo|mamifer|animal|sapo|anfib|anura|girin|metamorf|passar|ave[s]?$|ninh|penas?$|peix|branqu|inset|olfato)/u,
  agua:/^(agua|lago|rio[s]?$|riacho|aquid|nascente|oceano)/u,
  tempo:/^(chuv|nuv|nevo|vent|tempestad|goticul|precipit|orvalh|clima|evapor|condens|hidrolog)/u,
  ceu:/^(lua|estrel|anoitec|amanhec|sol$|crepusc|noite)/u,
  plantas:/^(semen|frut|plant|arvor|florest|flor|folh|gram|musgo|fung|germin|polini)/u,
  aviacao:/^(aeroport|aerodrom|aviacao|aviao|avioes|aeronave)/u
};
const topicThemes={frog:'animais',bird:'animais',fish:'animais',fox:'animais',mouse:'animais',squirrel:'animais',opossum:'animais',rain:'tempo',
  cloud:'tempo',moon:'ceu',seed:'plantas',fruit:'plantas',lake:'agua'};

// Perguntas que continuam abertas mesmo quando o histórico já descartou links antigos.
const followUpTopics={
  frog:['Girino','Metamorfose'],
  bird:['Pena','Migração de aves'],
  fish:['Brânquia','Peixe de água doce'],
  fox:['Olfato','Crepúsculo'],
  rain:['Evaporação','Condensação','Ciclo hidrológico'],
  cloud:['Gotícula de nuvem','Condensação'],
  moon:['Fases da Lua'],
  seed:['Germinação','Dispersão de sementes'],
  fruit:['Polinização','Floração'],
  lake:['Nascente','Ciclo hidrológico']
};

export const normalizeTitle=title=>(title??'').normalize('NFD').replace(/\p{M}/gu,'')
  .toLocaleLowerCase('pt-BR').replace(/[^\p{L}\p{N}]+/gu,' ').trim();

function themeOf(title) {
  const parts=normalizeTitle(title).split(' ');
  if(themes.aviacao.test(parts[0])) return 'aviacao';
  for(const part of parts) {
    const theme=Object.keys(themes).find(name=>themes[name].test(part));
    if(theme) return theme;
  }
  return 'outros';
}

const grounded=theme=>theme!=='outros'&&theme!=='aviacao';
const findingTheme=finding=>topicThemes[finding?.topic]??themeOf(finding?.title);

// A leitura pode abrir um tema novo. Um tema desconectado não vira a origem
// de uma sequência de novas buscas igualmente desconectadas da clareira.
function canFollow(title,finding) {
  return grounded(themeOf(title))||grounded(findingTheme(finding));
}

function studiedTitles(research) {
  return new Set([...(research.findings??[]).map(finding=>finding.title),...(research.read??[]),
    ...(research.skipped??[]).filter(topic=>String(topic).startsWith('wiki:')).map(topic=>topic.slice(5))]
    .filter(Boolean).map(normalizeTitle));
}

function availableLeads(research,finding,seen) {
  const leads=new Set([...(finding.leads??[]),...(followUpTopics[finding.topic]??[])]);
  return [...leads].filter(title=>!seen.has(normalizeTitle(title))&&canFollow(title,finding));
}

export function questionAfterReading(research,finding) {
  const leads=availableLeads(research,finding,studiedTitles(research));
  const theme=findingTheme(finding);
  const lead=leads.find(title=>themeOf(title)===theme)??leads.find(title=>grounded(themeOf(title)))??leads[0];
  if(lead) return {title:lead,question:`Qual é a relação entre “${finding.title}” e “${lead}”?`};
  if(theme==='tempo') return {question:`Que sinais posso observar no céu para comparar com o que li sobre “${finding.title}”?`};
  if(theme==='animais') return {question:`O que posso observar no comportamento dos bichos para entender melhor o que li sobre “${finding.title}”?`};
  if(theme==='agua') return {question:`O que eu conseguiria perceber na margem do lago depois do que li sobre “${finding.title}”?`};
  if(theme==='ceu') return {question:`Em que horário posso olhar para o céu e comparar com o que li sobre “${finding.title}”?`};
  if(theme==='plantas') return {question:`O que mudaria se eu voltasse outro dia para observar de perto o que li sobre “${finding.title}”?`};
  return {question:`Que parte de “${finding.title}” eu ainda precisaria investigar para explicar com minhas palavras?`};
}

export function nextResearchLead(state) {
  const research=state.research;
  if(!research?.findings?.length) return null;
  const seen=studiedTitles(research);
  const themesRecently=research.findings.slice(0,4)
    .filter(finding=>state.time-(finding.learnedAt??0)<1800).map(findingTheme);
  const context=state.perception?.rain?'tempo':state.perception?.hearsWater?'agua':
    state.perception?.phase==='noite'?'ceu':undefined;
  let best=null;
  for(const [index,finding] of research.findings.entries()) {
    for(const lead of availableLeads(research,finding,seen)) {
      const theme=themeOf(lead);
      const repeats=themesRecently.filter(recent=>recent===theme).length;
      if(repeats>=2) continue;
      const followUp=finding.followUp?.title===lead?finding.followUp.question:undefined;
      const score=(grounded(theme)?6:0)+(theme===context?2:0)+(followUp?1:0)-repeats*4-index*.01;
      if(!best||score>best.score) best={lead,from:finding.title,score,
        question:followUp??`Qual é a relação entre “${finding.title}” e “${lead}”?`};
    }
  }
  return best;
}

export function retireUnrelatedResearch(research) {
  const pending=research?.pending;
  if(!pending?.open||!pending.from) return;
  const source=research.findings?.find(finding=>finding.title===pending.from)??{title:pending.from};
  if(!canFollow(pending.title,source)) delete research.pending;
}
