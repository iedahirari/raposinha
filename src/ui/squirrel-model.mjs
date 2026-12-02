const fur=0xc77b42;
const rust=0xad602e;
const cream=0xf0dbbb;
const peach=0xde9b61;
const cocoa=0x281b16;
const tailPath=[
  [0,.18,-.18,.039],[0,.21,-.31,.106],[0,.34,-.47,.177],[0,.54,-.54,.226],
  [0,.73,-.52,.231],[0,.86,-.42,.201],[0,.87,-.28,.159],[0,.78,-.22,.11],
  [0,.68,-.235,.032]
];
const clamp=value=>Math.max(0,Math.min(1,value));
const ease=value=>{const t=clamp(value);return t*t*(3-2*t);};

export function squirrelMotion(animal,pose,time,still=false) {
  const elapsed=time-animal.arrive;
  const left=animal.arrive-time;
  const swing=still?0:Math.sin(time*15);
  const motion=pose.moving?ease((time-animal.start)/.17)*ease(left/.22):0;
  const climbing=pose.moving&&animal.to.y>animal.from.y+.4;
  const roots=animal.to.id?.startsWith('raiz-');
  const withSeed=roots&&!pose.moving&&elapsed>=0&&elapsed<4.6;
  const seed=withSeed?ease(elapsed/.26)*ease((4.6-elapsed)/.28):0;
  const travel=Math.hypot(animal.to.x-animal.from.x,animal.to.z-animal.from.z);
  const speed=travel/Math.max(.1,animal.arrive-animal.start);
  const bounds=.6+.4*clamp((speed-1.25)/.9);
  return {
    mode:climbing?'climb':pose.moving?(speed>=2.1?'bound':'walk'):withSeed?'seed':'sit',
    run:climbing?motion*.55:motion,
    climb:climbing?motion:0,
    stride:swing*motion*bounds,
    bounce:still?0:Math.abs(Math.sin(time*15))*motion*.067,
    breath:still?0:Math.sin(time*3.6)*.009*(1-motion),
    seed, nibble:still?0:Math.sin(time*22)*seed*.015,
    blink:still?1:1-.91*clamp(1-Math.abs(time%4.9-4.64)/.11),
    tail:still?0:Math.sin(time*(pose.moving?11:2.8))*(.045+motion*.11)
  };
}

function bodyParts(pose) {
  const {run=0,climb=0,stride=0,bounce=0,breath=0,seed=0,nibble=0,blink=1}=pose;
  const y=.291-run*.085+bounce+breath;
  const headY=.51-run*.101+climb*.065+bounce+breath;
  const headZ=.173+run*.154;
  const parts=[
    [0,y,-.003,.366,.468,.515,fur,.36+run*.66],
    [0,y-.022,.126,.290,.379,.276,cream,.39+run*.61],
    [0,headY-.074,headZ-.056,.299,.217,.261,fur,.26],
    [0,headY,headZ,.304,.294,.281,fur],
    [0,headY-.052,headZ+.126,.218,.136,.185,cream],
    [0,headY-.010,headZ+.207,.082,.057,.063,cocoa],
    [0,headY+.003,headZ+.225,.032,.015,.021,0x6b584c]
  ];
  for(const side of [-1,1]) {
    const x=side*.119;
    const pawY=.16+seed*.216+nibble-run*.041;
    const pawZ=.21+seed*.121+run*.075+side*stride*.086;
    const hindY=.123+bounce*.58;
    parts.push(
      [side*.091,headY+.151,headZ-.059,.101,.217,.096,rust,-.16+run*.34],
      [side*.092,headY+.150,headZ-.023,.072,.161,.043,peach,-.10+run*.34],
      [side*.083,headY-.063,headZ+.097,.136,.100,.133,cream],
      [side*.093,headY-.087,headZ+.153,.073,.012,.025,0x72472e],
      [x,headY+.021,headZ+.070,.117,.137,.091,0xe7b787],
      [x+side*.015,headY+.021,headZ+.092,.092,.108*blink,.080,0x784026],
      [x+side*.030,headY+.024,headZ+.110,.064,.080*blink,.057,cocoa],
      [x+side*.044,headY+.024+.021*blink,headZ+.130,.029*blink,.030*blink,.025*blink,0xfff7de],
      [side*.153,hindY,-.065-side*stride*.073,.214,.276,.265,rust,.23+run*.69],
      [side*.125,.034+bounce*.37,.054-side*stride*.12,.126,.069,.218,peach],
      [side*(.12-seed*.034),pawY+.035,pawZ-.079,.111,.127,.202,fur,1.04+run*.34],
      [side*(.112-seed*.048),pawY,pawZ,.099,.070,.115,peach]
    );
  }
  parts.push([0,.182+seed*.20+nibble,.261+seed*.095,.071*seed,.058*seed,.085*seed,0x76502b]);
  return parts;
}

export function squirrelParts(pose={}) {
  const sway=pose.tail??0;
  const run=pose.run??0;
  return [...bodyParts(pose),...tailPath.map(([x,y,z,radius])=>
    [x+sway*(y+.1),y-run*y*.34+(pose.bounce??0),z-run*y*.32,radius*1.73,radius*1.93,radius*2,0xb86c37])];
}

function makeTail(T) {
  const curve=new T.CatmullRomCurve3(tailPath.map(([x,y,z])=>new T.Vector3(x,y-.18,z+.18)));
  const count=44,sides=28;
  const frames=curve.computeFrenetFrames(count,false);
  const positions=[],colors=[],triangles=[];
  const tint=new T.Color();
  const root=new T.Color(0x974d28),tip=new T.Color(0xde9659);
  const vertex=new T.Vector3();
  for(let i=0;i<=count;i++) {
    const distance=i/count;
    const center=curve.getPointAt(distance);
    const sample=curve.getUtoTmapping(distance)*(tailPath.length-1);
    const a=Math.floor(sample),b=Math.min(a+1,tailPath.length-1);
    const radius=tailPath[a][3]+(tailPath[b][3]-tailPath[a][3])*(sample-a);
    for(let j=0;j<sides;j++) {
      const angle=j*2*Math.PI/sides;
      vertex.copy(center).addScaledVector(frames.normals[i],Math.cos(angle)*radius)
        .addScaledVector(frames.binormals[i],Math.sin(angle)*radius*.86);
      positions.push(vertex.x,vertex.y,vertex.z);
      tint.copy(root).lerp(tip,ease(distance)*.86).multiplyScalar(1+.036*Math.sin(angle*13+distance*3));
      colors.push(tint.r,tint.g,tint.b);
      if(i<count) {
        const p=i*sides+j,q=i*sides+(j+1)%sides;
        triangles.push(p,q,p+sides,q,q+sides,p+sides);
      }
    }
  }
  // Feche as duas extremidades com a própria borda.
  for(let j=1;j<sides-1;j++) triangles.push(0,j+1,j,count*sides,count*sides+j,count*sides+j+1);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide}));
}

export function createSquirrelModel(T) {
  const group=new T.Group();
  group.name='Caxinguele';
  const geometry=new T.SphereGeometry(.5,24,16);
  const materials=new Map();
  const meshes=bodyParts({}).map((spec,index)=>{
    const color=spec[6];
    if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:color===cocoa?.38:.82}));
    const mesh=new T.Mesh(geometry,materials.get(color));
    mesh.name='Caxinguelê '+index;
    group.add(mesh);
    return mesh;
  });
  const tail=makeTail(T);
  tail.name='Cauda enrolada';
  group.add(tail);
  group.userData.squirrelRig={meshes,tail};
  animateSquirrel(group,{});
  return group;
}

export function animateSquirrel(group,pose) {
  const {meshes,tail}=group.userData.squirrelRig;
  for(const [index,[x,y,z,w,h,d,,pitch=0]] of bodyParts(pose).entries()) {
    const part=meshes[index];
    part.visible=w>0;
    part.position.set(x,y,z);
    part.scale.set(w,h,d);
    part.rotation.x=pitch;
  }
  tail.position.set(0,.18+(pose.bounce??0),-.18);
  tail.rotation.x=-(pose.run??0)*.52+(pose.climb??0)*.24;
  tail.rotation.z=pose.tail??0;
}
