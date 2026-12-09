import {questionAfterReading,retireUnrelatedResearch} from '../../../src/sim/curiosity.mjs';
import {fieldResearchSource} from '../../../src/sim/field-research.mjs';
import {researchTopics} from '../../../src/sim/cabin-life.mjs';
import {addThought,record} from '../../../src/sim/simulation.mjs';

const wiki='https://pt.wikipedia.org';
const userAgent={'User-Agent':'RaposaDePedra/1.0 (https://iedahirari.github.io/raposinha/)'};
// Links costumam ser apelidos de outra página ("Anfíbios" → "Anfíbio"): segue o redirecionamento,
// mas só dentro da Wikipédia em português.
const offWiki=response=>Boolean(response.url)&&new URL(response.url).host!=='pt.wikipedia.org';

// Ligações do artigo para outros assuntos: alimentam a curiosidade aberta da raposinha.
async function articleLeads(title,fetchArticle) {
  try {
    const url=`${wiki}/w/api.php?action=query&format=json&origin=*&prop=links&plnamespace=0&pllimit=60&titles=${encodeURIComponent(title)}`;
    const response=await fetchArticle(url,{signal:AbortSignal.timeout(4500),redirect:'follow',headers:userAgent});
    if(!response.ok||offWiki(response)) return [];
    const pages=Object.values((await response.json())?.query?.pages??{});
    return (pages[0]?.links??[]).map(link=>link.title)
      .filter(lead=>typeof lead==='string'&&lead.length<=40&&!/[\d:()]/u.test(lead)&&!/^lista/iu.test(lead))
      .slice(0,40);
  } catch {
    return [];
  }
}

export async function researchAtComputer(state,now,fetchArticle=fetch) {
  const research=state.research;
  retireUnrelatedResearch(research);
  const pending=research?.pending;
  if(!pending?.atComputer||now<(pending.retryAt??0)) return false;
  const known=Object.hasOwn(researchTopics,pending.topic)&&researchTopics[pending.topic];
  const field=fieldResearchSource(pending);
  const topic=known||field||(pending.open&&typeof pending.title==='string'&&{title:pending.title,question:pending.question});
  if(!topic) return false;
  const setAside=()=>{
    if(research.pending!==pending) return;
    research.skipped=[...(research.skipped??[]),pending.topic].slice(-2000);
    delete research.pending;
  };

  let article;
  try {
    const title=encodeURIComponent(topic.title);
    const response=await fetchArticle(`${wiki}/api/rest_v1/page/summary/${title}`,{
      signal:AbortSignal.timeout(4500),redirect:'follow',headers:userAgent});
    if(offWiki(response)) throw new Error('Left Wikipedia');
    if(response.status===404) {
      setAside();
      return false;
    }
    if(!response.ok) throw new Error('Article unavailable');
    article=await response.json();
  } catch {
    // Depois de três tentativas sem conseguir ler o artigo, ela deixa essa dúvida de lado
    // para não travar as próximas pesquisas.
    if(research.pending!==pending) return false;
    pending.failures=(pending.failures??0)+1;
    if(pending.failures>=3) setAside();
    else pending.retryAt=now+20*60_000;
    return false;
  }
  if(article?.type!=='standard'||typeof article.extract!=='string'||!article.extract.trim()) {
    // Página de desambiguação ou sem resumo: não adianta tentar de novo.
    setAside();
    return false;
  }
  const excerpt=article.extract.trim().replace(/\s+/gu,' ');
  const summary=excerpt.length>650?excerpt.slice(0,650).replace(/\s+\S*$/u,'')+'…':excerpt;
  const pageTitle=typeof article.title==='string'?article.title:topic.title;
  const leads=field?[]:await articleLeads(pageTitle,fetchArticle);
  if(research.pending!==pending) return false;
  research.findings.unshift({topic:pending.topic,question:topic.question,title:pageTitle,summary,
    url:`${wiki}/wiki/${encodeURIComponent(pageTitle.replace(/ /gu,'_'))}`,at:now,learnedAt:state.time,
    ...(pending.from?{from:pending.from}:{}),
    ...(field?{subject:pending.subject,observation:pending.observation}:{}),leads});
  delete research.pending;
  // O salvamento não pode crescer sem fim: guarda as 150 pesquisas mais recentes, as ligações
  // só das 20 últimas e uma lista compacta de tudo o que já leu, para não repetir assuntos.
  research.read=[...(research.read??[]),pageTitle,...(topic.title!==pageTitle?[topic.title]:[])].slice(-2000);
  research.findings=research.findings.slice(0,150);
  for(const old of research.findings.slice(20)) delete old.leads;
  const finding=research.findings[0];
  finding.followUp=field?{question:field.followUp}:questionAfterReading(research,finding);
  addThought(state,finding.followUp.question,{reading:pageTitle});
  record(state,`Pesquisei na toca: ${topic.question}`,'pesquisa');
  return true;
}
