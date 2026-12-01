import {researchTopics} from '../../../src/sim/cabin-life.mjs';
import {record} from '../../../src/sim/simulation.mjs';

export async function researchAtComputer(state,now,fetchArticle=fetch) {
  const research=state.research;
  const pending=research?.pending;
  if(!pending?.atComputer||now<(pending.retryAt??0)) return false;
  const topic=Object.hasOwn(researchTopics,pending.topic)&&researchTopics[pending.topic];
  if(!topic) return false;

  try {
    const title=encodeURIComponent(topic.title);
    const response=await fetchArticle(`https://pt.wikipedia.org/api/rest_v1/page/summary/${title}`,{
      signal:AbortSignal.timeout(4500),
      redirect:'error',
      headers:{'User-Agent':'RaposaDePedra/1.0 (https://iedahirari.github.io/raposinha/)'}
    });
    if(!response.ok) throw new Error('Article unavailable');
    const article=await response.json();
    if(article.type!=='standard'||typeof article.extract!=='string'||!article.extract.trim()) {
      throw new Error('Article has no summary');
    }
    const excerpt=article.extract.trim().replace(/\s+/gu,' ');
    const summary=excerpt.length>650?excerpt.slice(0,650).replace(/\s+\S*$/u,'')+'…':excerpt;
    research.findings.unshift({topic:pending.topic,question:topic.question,title:topic.title,summary,
      url:`https://pt.wikipedia.org/wiki/${title}`,at:now,learnedAt:state.time});
    delete research.pending;
    record(state,`Pesquisei na toca: ${topic.question}`,'aprendizado');
    return true;
  } catch {
    // Depois de três tentativas sem conseguir ler o artigo, ela deixa essa dúvida de lado
    // para não travar as próximas pesquisas.
    pending.failures=(pending.failures??0)+1;
    if(pending.failures>=3) {
      (research.skipped??=[]).push(pending.topic);
      delete research.pending;
    } else pending.retryAt=now+20*60_000;
    return false;
  }
}
