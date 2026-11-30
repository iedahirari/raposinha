export const mapRadius = 14;
export const trees = [[-8,3],[7,2],[-5,-8],[5,-9],[9,-4],[-9,-5],[2,10],[-6,8],[10,8]];
export const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export const pond={x:4.15,z:3.05,rx:2.25,rz:1.55};
export const inPond=(x,z)=>Math.hypot((x-pond.x)/pond.rx,(z-pond.z)/pond.rz)<1;
export function hasPond(buildings) {
  return buildings.every(b=>Math.hypot((b.x-pond.x)/(pond.rx+1.4),(b.z-pond.z)/(pond.rz+1.4))>=1);
}
const spacing=.5;
const radius=27;
const width=radius*2+1;
const size=width*width;
const point=id=>({x:(id%width-radius)*spacing,z:(Math.floor(id/width)-radius)*spacing});
const idAt=(x,z)=>(z+radius)*width+x+radius;

export function walkable(x,z,buildings=[],water=false) {
  return (!water||!inPond(x,z)) && Math.abs(x)<mapRadius-.4 && Math.abs(z)<mapRadius-.4 &&
    trees.every(([tx,tz])=>Math.hypot(x-tx,z-tz)>.69) &&
    buildings.every(building=>{
      const dx=Math.abs(x-building.x),dz=Math.abs(z-building.z);
      return building.type==='toca' ? dz>.83 || Math.abs(dx-.7)>.31 : dx>.99 || dz>.86;
    });
}

export function makeGrid(buildings) {
  const water=hasPond(buildings);
  return Array.from({length:size},(_,id)=>{
    const p=point(id);
    return walkable(p.x,p.z,buildings,water);
  });
}

function nearest(grid,p) {
  const x=Math.max(-radius,Math.min(radius,Math.round(p.x/spacing)));
  const z=Math.max(-radius,Math.min(radius,Math.round(p.z/spacing)));
  const cell=idAt(x,z);
  if(grid[cell]) return cell;
  let best=-1, min=Infinity;
  for(let id=0;id<size;id++) {
    if(!grid[id]) continue;
    const cost=distance(p,point(id));
    if(cost<min) {
      best=id;
      min=cost;
    }
  }
  return best;
}

export function route(grid,from,to) {
  const start=nearest(grid,from),goal=nearest(grid,to);
  if(start<0 || goal<0) return null;
  const previous=new Int32Array(size).fill(-1);
  const costs=new Float64Array(size).fill(Infinity);
  const open=new Map();
  const goalPoint=point(goal);
  const estimate=id=>{
    const p=point(id);
    return (Math.abs(p.x-goalPoint.x)+Math.abs(p.z-goalPoint.z))/spacing;
  };
  costs[start]=0;
  open.set(start,estimate(start));
  while(open.size) {
    let current=-1, best=Infinity;
    for(const [id,priority] of open) {
      if(priority<best) {
        current=id;
        best=priority;
      }
    }
    if(current===goal) {
      const path=[];
      for(let id=goal;id!==-1;id=previous[id]) path.push(point(id));
      return path.reverse();
    }
    open.delete(current);
    const x=current%width,z=Math.floor(current/width);
    const neighbors=[x>0?current-1:-1,x<width-1?current+1:-1,
      z>0?current-width:-1,z<width-1?current+width:-1];
    for(const next of neighbors) {
      if(!grid[next] || costs[next]<=costs[current]+1) continue;
      previous[next]=current;
      costs[next]=costs[current]+1;
      open.set(next,costs[next]+estimate(next));
    }
  }
  return null;
}
