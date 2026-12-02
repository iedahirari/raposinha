import {createSquirrelModel,squirrelParts} from './squirrel-model.mjs?v=caxinguele-2';

const silhouettes={
  mouse:{
    name:'RatoDoMato',fur:0x85705d,belly:0xc7b39b,ear:0xb18d82,tail:0x9a7867,
    body:[.31,.24,.55],head:[.24,.22,.25],
    ears:[.09,.31,.18,.112,.14,.055],muzzle:[.13,.11,.15],
    tailPoints:[[0,.13,-.25],[.05,.10,-.42],[.17,.08,-.56],[.30,.06,-.59]]
  },
  opossum:{
    name:'Gamba',fur:0x777672,belly:0xdbd0b7,ear:0x585050,tail:0xa08c81,
    body:[.43,.38,.70],head:[.34,.29,.36],
    ears:[.12,.42,.18,.108,.13,.068],muzzle:[.19,.14,.27],
    tailPoints:[[0,.16,-.31],[.04,.12,-.49],[.15,.10,-.67],[.31,.13,-.77]]
  }
};

export function mammalParts(kind,motion) {
  if(kind==='squirrel') return squirrelParts(motion);
  const {fur,belly,ear,tail,body,head,ears,muzzle,tailPoints}=silhouettes[kind];
  const [w,h,d]=body;
  const top=h*.7;
  const [ex,ey,ez,ew,eh,ed]=ears;
  const faceZ=d*.31;
  const eyeX=head[0]*.465,eyeY=top+head[1]*.13,eyeZ=faceZ+head[2]*.235;
  const parts=[
    [0,h*.66,0,...body,fur],[0,h*.47,d*.14,w*.76,h*.74,d*.71,belly],
    [0,top,faceZ,...head,kind==='opossum'?belly:fur],
    [0,top-.055,d*.49,...muzzle,belly],[0,top-.045,d*.49+muzzle[2]*.43,.063,.053,.053,0x44312b]
  ];
  for(const side of [-1,1]) {
    parts.push(
      [side*ex,ey,ez,ew,eh,ed,fur],
      [side*ex,ey+.009,ez+ed*.37,ew*.63,eh*.75,ed*.38,ear],
      [side*head[0]*.31,top-head[1]*.20,faceZ+head[2]*.34,.101,.082,.094,belly],
      [side*eyeX,eyeY,eyeZ,.094,.107,.084,belly],
      [side*(eyeX+.015),eyeY+.001,eyeZ+.012,.074,.088,.072,0x261c17],
      [side*(eyeX+.043),eyeY+.020,eyeZ+.034,.026,.028,.023,0xfff5dc]
    );
    for(const z of [-d*.29,d*.21]) parts.push([side*w*.33,.043,z,w*.26,.085,d*.24,fur]);
  }
  for(const [index,point] of (tailPoints??[]).entries()) {
    if(index===0) continue;
    const previous=tailPoints[index-1];
    parts.push([point[0],point[1],point[2],.055,.052,.095,tail],
      [(point[0]+previous[0])/2,(point[1]+previous[1])/2,(point[2]+previous[2])/2,
        Math.abs(point[0]-previous[0])+.06,Math.abs(point[1]-previous[1])+.052,
        Math.abs(point[2]-previous[2])+.085,tail]);
  }
  return parts;
}

export function createMammalModels(T) {
  const geometry=new T.SphereGeometry(.5,12,8);
  const materials=new Map();
  const staticModels=Object.fromEntries(Object.keys(silhouettes).map(kind=>{
    const group=new T.Group();
    group.name=silhouettes[kind].name;
    for(const [x,y,z,w,h,d,color] of mammalParts(kind)) {
      if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.87}));
      const mesh=new T.Mesh(geometry,materials.get(color));
      mesh.position.set(x,y,z);
      mesh.scale.set(w,h,d);
      group.add(mesh);
    }
    return [kind,group];
  }));
  return {mouse:staticModels.mouse,squirrel:createSquirrelModel(T),opossum:staticModels.opossum};
}
