import {distance,hasPond,walkable} from './navigation.mjs';

export const originalBush={type:'horta',name:'arbusto silvestre',x:-5,z:2,
  wildFruit:'vermelha',regrowsIn:105};

const sites=[
  {name:'amoreira do bosque',wildFruit:'roxa',regrowsIn:165,spots:[[-11,-2],[-11,0],[-12,1]]},
  {name:'arbusto de framboesas da trilha',wildFruit:'vermelha',regrowsIn:140,spots:[[-1,-10],[-1,-8],[1,-10]]},
  {name:'pitangueira da encosta',wildFruit:'laranja',regrowsIn:200,spots:[[11,2],[11,4],[9,0]]},
  {name:'arbusto de mirtilos do campo',wildFruit:'roxa',regrowsIn:185,spots:[[-6,10],[-4,10],[-7,12]]},
  {name:'arbusto de frutas da margem',wildFruit:'laranja',regrowsIn:155,spots:[[7,6.5],[9,6],[7,8]]}
].map(({spots,...plant})=>spots.map(([x,z])=>({type:'horta',...plant,x,z})));

export function wildFruitPatches(occupied) {
  const plants=[];
  for(const options of sites) {
    const obstacles=[...occupied,...plants];
    const spot=options.find(candidate=>hasPond([candidate])&&
      walkable(candidate.x,candidate.z)&&walkable(candidate.x,candidate.z+1,obstacles,true)&&
      obstacles.every(other=>distance(candidate,other)>=2));
    if(spot) plants.push(spot);
  }
  return plants;
}

export const wildFruitColors={vermelha:0xdc5049,roxa:0x76569d,laranja:0xf0a144};
