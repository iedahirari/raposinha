import {distance,inPond,pond,trees} from './navigation.mjs';

function cellAt({x,z}) {
  return `${Math.floor(x/2)}:${Math.floor(z/2)}`;
}

function surroundings(kind,position,perception,water) {
  const nearWater=water&&distance(position,pond)<(kind==='fish'?3:4.5);
  const nearTrees=kind!=='fish'&&trees.some(([x,z])=>Math.hypot(x-position.x,z-position.z)<3);
  const ground=kind!=='fish'&&(position.y??0)<.45&&(!water||!inPond(position.x,position.z));
  return [perception.phase,nearWater&&'água',nearTrees&&'árvores',ground&&'grama',
    perception.rain&&'chuva'].filter(Boolean);
}

export function learnSurroundings(agent,kind,position,perception,water,time) {
  const mind=agent.worldLearning??={cells:{},concepts:{},samples:0};
  const cell=cellAt(position);
  const cues=surroundings(kind,position,perception,water);
  const context=[cell,...cues].join('|');
  if(mind.context===context&&time-mind.last<24) return [];
  mind.context=context;
  mind.last=time;
  mind.samples++;
  mind.cells[cell]=(mind.cells[cell]??0)+1;
  const discoveries=[];
  for(const cue of cues) {
    const concept=mind.concepts[cue]??={visits:0,cells:{},phases:{}};
    concept.visits++;
    concept.cells[cell]=(concept.cells[cell]??0)+1;
    concept.phases[perception.phase]=(concept.phases[perception.phase]??0)+1;
    if(concept.visits===1||Object.keys(concept.cells).length===2&&concept.cells[cell]===1) {
      discoveries.push({cue,visit:concept.visits,places:Object.keys(concept.cells).length});
    }
  }
  return discoveries;
}

export function novelty(agent,point) {
  return 1/Math.sqrt(1+(agent.worldLearning?.cells[cellAt(point)]??0));
}
