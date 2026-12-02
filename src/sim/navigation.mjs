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
const cellX=new Float64Array(size), cellZ=new Float64Array(size);
for(let id=0;id<size;id++) {
  cellX[id]=(id%width-radius)*spacing;
  cellZ[id]=(Math.floor(id/width)-radius)*spacing;
}
const point=id=>({x:cellX[id],z:cellZ[id]});
const idAt=(x,z)=>(z+radius)*width+x+radius;

export function walkable(x,z,buildings=[],water=false) {
  return (!water||!inPond(x,z)) && Math.abs(x)<mapRadius-.4 && Math.abs(z)<mapRadius-.4 &&
    trees.every(([tx,tz])=>Math.hypot(x-tx,z-tz)>.69) &&
    buildings.every(building=>{
      const dx=Math.abs(x-building.x),depth=z-building.z,dz=Math.abs(depth);
      if(building.stone) {
        if(dx>1.12||dz>.95) return true;
        return dx<.47&&depth>-.5;
      }
      return building.type==='toca' ? dz>.83 || Math.abs(dx-.7)>.31 : dx>.99 || dz>.86;
    });
}

export function makeGrid(buildings) {
  const water=hasPond(buildings);
  const grid=new Uint8Array(size);
  for(let id=0;id<size;id++) grid[id]=walkable(cellX[id],cellZ[id],buildings,water)?1:0;
  return grid;
}

function nearest(grid,p) {
  const x=Math.max(-radius,Math.min(radius,Math.round(p.x/spacing)));
  const z=Math.max(-radius,Math.min(radius,Math.round(p.z/spacing)));
  const cell=idAt(x,z);
  if(grid[cell]) return cell;
  let best=-1, min=Infinity;
  for(let id=0;id<size;id++) {
    if(!grid[id]) continue;
    const cost=Math.hypot(p.x-cellX[id],p.z-cellZ[id]);
    if(cost<min) {
      best=id;
      min=cost;
    }
  }
  return best;
}

// Binary min-heap ordered by priority, then by the order a cell entered the
// open set. That tie-break reproduces the original Map-based scan exactly.
function heapPush(heap,priority,order,id) {
  let index=heap.length;
  heap.push([priority,order,id]);
  while(index>0) {
    const parent=(index-1)>>1;
    const a=heap[index], b=heap[parent];
    if(b[0]<a[0] || (b[0]===a[0] && b[1]<a[1])) break;
    heap[index]=b; heap[parent]=a; index=parent;
  }
}
function heapPop(heap) {
  const top=heap[0], last=heap.pop();
  if(heap.length) {
    heap[0]=last;
    let index=0;
    for(;;) {
      const left=index*2+1, right=left+1;
      let smallest=index;
      for(const child of [left,right]) {
        if(child>=heap.length) continue;
        const a=heap[child], b=heap[smallest];
        if(a[0]<b[0] || (a[0]===b[0] && a[1]<b[1])) smallest=child;
      }
      if(smallest===index) break;
      [heap[index],heap[smallest]]=[heap[smallest],heap[index]];
      index=smallest;
    }
  }
  return top;
}

export function route(grid,from,to) {
  const start=nearest(grid,from),goal=nearest(grid,to);
  if(start<0 || goal<0) return null;
  const previous=new Int32Array(size).fill(-1);
  const costs=new Float64Array(size).fill(Infinity);
  const priorities=new Float64Array(size).fill(NaN); // NaN = not in the open set
  const orders=new Float64Array(size);
  const heap=[];
  let counter=0;
  const goalX=goal%width, goalZ=Math.floor(goal/width);
  const estimate=id=>Math.abs(id%width-goalX)+Math.abs(Math.floor(id/width)-goalZ);
  const open=(id,priority)=>{
    if(Number.isNaN(priorities[id])) orders[id]=counter++;
    priorities[id]=priority;
    heapPush(heap,priority,orders[id],id);
  };
  costs[start]=0;
  open(start,estimate(start));
  while(heap.length) {
    const [priority,,current]=heapPop(heap);
    if(priorities[current]!==priority) continue; // stale entry
    if(current===goal) {
      const path=[];
      for(let id=goal;id!==-1;id=previous[id]) path.push(point(id));
      return path.reverse();
    }
    priorities[current]=NaN;
    const x=current%width,z=Math.floor(current/width);
    const nextCost=costs[current]+1;
    for(const next of [x>0?current-1:-1,x<width-1?current+1:-1,
      z>0?current-width:-1,z<width-1?current+width:-1]) {
      if(!grid[next] || costs[next]<=nextCost) continue;
      previous[next]=current;
      costs[next]=nextCost;
      open(next,nextCost+estimate(next));
    }
  }
  return null;
}
