import {distance,pond} from './navigation.mjs?v=clareira-2';

const leaf={x:2.65,y:.071,z:3.42};
const bank={x:1.53,y:0,z:3.86};
const perches=[
  {x:2.18,y:.26,z:4.65},
  {x:-3.4,y:.20,z:2.35},
  {x:4.75,y:.27,z:-1.15},
  {x:6.4,y:.22,z:4.9}
];
const pointInLake=angle=>({x:pond.x+Math.cos(angle)*1.4,y:.055,z:pond.z+Math.sin(angle)*.97});

export function newFauna(time,seed) {
  const animal=(kind,point,index,next)=>({kind,seed:(seed^Math.imul(index+1,0x9e3779b1))>>>0,
    from:point,to:point,start:time,arrive:time,next:time+next,angle:kind==='frog'?-2.25:0});
  return [
    animal('frog',leaf,0,5),
    ...[0,1,2].map((index)=>animal('bird',perches[index],index+1,3+index*4)),
    ...[0,1,2].map(index=>animal('fish',pointInLake(index*2.1),index+4,index))
  ];
}

function random(animal) {
  animal.seed=(Math.imul(animal.seed,1664525)+1013904223)>>>0;
  return animal.seed/4294967296;
}

export function stepFauna(animals,time,fox,water) {
  for(const animal of animals) {
    if(!water&&animal.kind!=='bird') continue;
    const startled=animal.kind==='frog'&&animal.to.x===bank.x&&time>=animal.arrive&&
      distance(fox,bank)<.95&&fox.action!=='Dormindo';
    if(time<animal.next&&!startled) continue;
    const choice=random(animal);
    let to,duration,pause;
    if(animal.kind==='frog') {
      to=animal.to.x===leaf.x?bank:leaf;
      duration=1;
      pause=4+choice*9;
      if(to===bank&&distance(fox,bank)<1.3) {
        animal.next=time+pause;
        continue;
      }
    } else if(animal.kind==='bird') {
      const options=perches.filter(point=>point.x!==animal.to.x);
      to=options[Math.floor(choice*options.length)];
      duration=2.8+distance(animal.to,to)*.25;
      pause=3+random(animal)*7;
    } else {
      to=pointInLake(choice*Math.PI*2);
      duration=1.6+distance(animal.to,to)*1.8;
      pause=.4+random(animal)*2;
    }
    animal.from=animal.to;
    animal.to=to;
    animal.start=time;
    animal.arrive=time+duration;
    animal.next=animal.arrive+pause;
    animal.angle=animal.kind==='frog'?(to===bank?-2.55:-2.25):
      Math.atan2(to.x-animal.from.x,to.z-animal.from.z);
  }
}

export function faunaPose(animal,time,still=false) {
  const progress=animal.arrive===animal.start?1:Math.max(0,Math.min(1,
    (time-animal.start)/(animal.arrive-animal.start)));
  const {from,to,kind}=animal;
  const lerp=(a,b)=>a+(b-a)*progress;
  const arc=still||progress===1?0:Math.sin(progress*Math.PI);
  return {x:lerp(from.x,to.x),z:lerp(from.z,to.z),y:lerp(from.y,to.y)+arc*
    (kind==='bird'?2.65:kind==='frog'?.23:0),angle:animal.angle,
    moving:progress<1};
}
