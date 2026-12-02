import {distance,walkable} from './navigation.mjs';

const point=(id,name,x,z,sheltered=false)=>({id,name,x,z,y:.02,sheltered});

export const mammals={
  mouse:{
    name:'rato-do-mato', origin:'das raízes do bosque', speed:2.35,
    phases:['entardecer','noite','amanhecer'],
    question:'Em que horário posso recolher sementes sem me afastar do capim?',
    sites:[
      point('raizes-bosque','as raízes do bosque',-7.3,.5,true),
      point('capim-trilha','o capim junto à trilha',-6.1,-.75),
      point('capim-raizes','o capim entre as raízes',-9.3,-3.9,true)
    ]
  },
  squirrel:{
    name:'caxinguelê', origin:'das árvores junto à trilha', speed:2.1,
    phases:['amanhecer','dia','entardecer'],
    question:'Onde posso esconder sementes e encontrá-las de volta?',
    sites:[
      point('raiz-encosta','as raízes da encosta',8.95,-5.1,true),
      point('raiz-trilha','o pé da árvore da trilha',6.05,-8.6,true),
      point('claro-trilha','o trecho aberto da trilha',7.6,-5.7)
    ]
  },
  opossum:{
    name:'gambá', origin:'do capim entre o campo e o lago', speed:1.45,
    phases:['entardecer','noite','amanhecer'],
    question:'Em que cantos encontro frutas caídas depois que escurece?',
    sites:[
      point('capim-campo','o capim do campo',6.4,8.9,true),
      point('borda-campo','a borda do campo',7.3,9.1)
    ]
  }
};

export const mammalKinds=Object.keys(mammals);
export const faunaNeedsWater=kind=>kind==='frog'||kind==='fish';
export const faunaName=kind=>mammals[kind]?.name??{frog:'sapinho',bird:'pássaro',fish:'peixe'}[kind];

export function clearMammalTrail(from,to,buildings,water) {
  const steps=Math.max(1,Math.ceil(distance(from,to)/.38));
  let onGround=walkable(from.x,from.z,buildings,water);
  for(let index=1;index<=steps;index++) {
    const t=index/steps;
    const free=walkable(from.x+(to.x-from.x)*t,from.z+(to.z-from.z)*t,buildings,water);
    if(onGround&&!free) return false;
    onGround=free;
  }
  return onGround;
}

export function mammalSites(kind,position,buildings,water) {
  const animals=mammals[kind];
  const fruit=kind==='opossum'?buildings.filter(patch=>patch.wildFruit&&distance(patch,position)<8)
    .map(patch=>({...point(`fruta:${patch.x}:${patch.z}`,patch.name,patch.x,patch.z+1),fruit:patch})):[];
  return [...animals.sites,...fruit].filter(site=>distance(site,position)<7.5&&clearMammalTrail(position,site,buildings,water));
}

export function mammalObservation(animal,site,state) {
  if(animal.kind==='opossum'&&site.fruit) {
    const {x,z}=site.fruit;
    const good=(state.stores[`horta:${x}:${z}`]??0)<=state.time;
    return {good,result:good?'Farejei frutas maduras ao pé do arbusto.':'Desta vez não senti cheiro de frutas maduras.'};
  }
  if(animal.kind==='squirrel'&&site.sheltered) {
    const caches=animal.seedCaches??={};
    const previous=caches[site.id];
    caches[site.id]={last:state.time,visits:(previous?.visits??0)+1};
    return {good:true,result:previous?'Reconheci a raiz e encontrei meu esconderijo de sementes.':
      'Escondi sementes junto às raízes.'};
  }
  if(animal.kind==='mouse') return {good:site.sheltered,result:site.sheltered?
    'As raízes e o capim me deram cobertura enquanto recolhia sementes.':'O chão estava aberto demais para mexer nas sementes.'};
  return {good:false,result:animal.kind==='squirrel'?'Não encontrei raízes para esconder sementes aqui.':
    'Passei pelo capim, mas não encontrei frutas neste ponto.'};
}
