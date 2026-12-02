// Cores do caxinguelê (Guerlinguetus brasiliensis): costas marrom-oliva com a nuca mais escura,
// peito laranja-ocre, garganta e anel dos olhos claros, cauda escura com a ponta amarelada.
const fur=0x6f5b3e;
const rust=0x5a4930;
const nape=0x4f3f2a;
const ochre=0xc9803f;
const cream=0xd7c3a0;
const peach=0xb99470;
const ring=0xe6d8bb;
const cocoa=0x1b120e;
const tailBase=0x4a3a27,tailTip=0xd2ad62;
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
    [0,y-.022,.126,.290,.379,.276,ochre,.39+run*.61],
    [0,headY-.074,headZ-.056,.299,.217,.261,nape,.26],
    [0,headY-.15,headZ+.005,.16,.085,.11,cream,.26],
    [0,headY,headZ,.304,.294,.281,fur],
    [0,headY-.052,headZ+.126,.218,.136,.185,cream],
    [0,headY-.010,headZ+.207,.082,.057,.063,cocoa],
    [0,headY+.003,headZ+.225,.032,.015,.021,0x6b584c],
    [0,headY-.118,headZ-.074,.268,.045,.252,cocoa,.26]
  ];
  for(const side of [-1,1]) {
    const x=side*.088;
    // Sentado, os bracinhos ficam dobrados junto ao peito (como na referência); correndo, descem ao chão.
    const pawY=.16+(1-run)*.11+seed*.11+nibble-run*.041;
    const pawZ=.21+(1-run)*.07+seed*.05+run*.075+side*stride*.086;
    const hindY=.123+bounce*.58;
    parts.push(
      [side*.098,headY+.172,headZ-.059,.12,.258,.112,rust,-.16+run*.34],
      [side*.099,headY+.171,headZ-.02,.085,.19,.05,peach,-.10+run*.34],
      [side*.06,headY-.06,headZ+.105,.105,.082,.1,cream],
      [x,headY+.024,headZ+.098,.104,.118,.07,ring],
      [x+side*.006,headY+.024,headZ+.112,.086,.1*blink,.064,cocoa],
      [x+side*.012,headY+.026,headZ+.126,.06,.072*blink,.045,cocoa],
      [x+side*.02,headY+.026+.02*blink,headZ+.143,.026*blink,.027*blink,.022*blink,0xfff7de],
      [side*.153,hindY,-.065-side*stride*.073,.214,.276,.265,rust,.23+run*.69],
      [side*.125,.034+bounce*.37,.054-side*stride*.12,.126,.069,.218,peach],
      [side*(.115-seed*.03),pawY-.02,pawZ-.06,.105,.125,.2,fur,.55+run*.83],
      [side*(.112-seed*.048),pawY,pawZ,.099,.070,.115,peach],
      [side*.125,.022+bounce*.37,.156-side*stride*.12,.085,.022,.03,cocoa],
      [side*(.112-seed*.048),pawY-.03,pawZ+.05,.06,.018,.024,cocoa]
    );
  }
  parts.push([0,.182+seed*.20+nibble,.261+seed*.095,.071*seed,.058*seed,.085*seed,0x76502b]);
  return parts;
}

export function squirrelParts(pose={}) {
  const sway=pose.tail??0;
  const run=pose.run??0;
  return [...bodyParts(pose),...tailPath.map(([x,y,z,radius])=>
    [x+sway*(y+.1),y-run*y*.34+(pose.bounce??0),z-run*y*.32,radius*1.73,radius*1.93,radius*2,0x7d6643])];
}

// Cauda em gomos: copinhos abertos empilhados ao longo da curva, com a boca virada para a ponta.
function makeTail(T) {
  const curve=new T.CatmullRomCurve3(tailPath.map(([x,y,z])=>new T.Vector3(x,y-.18,z+.18)));
  const cup=new T.CylinderGeometry(1,.66,1,24,1,true);
  const base=new T.Color(tailBase),tip=new T.Color(tailTip);
  const tail=new T.Group();
  const count=15,up=new T.Vector3(0,1,0);
  for(let i=0;i<count;i++) {
    const at=(i+.5)/count;
    const sample=at*(tailPath.length-1);
    const a=Math.floor(sample),b=Math.min(a+1,tailPath.length-1);
    const radius=(tailPath[a][3]+(tailPath[b][3]-tailPath[a][3])*(sample-a))*1.05+.025;
    const color=base.clone().lerp(tip,ease(at)**2.2).multiplyScalar(i%2?1.12:.92);
    const segment=new T.Mesh(cup,new T.MeshStandardMaterial({color,roughness:.8,side:T.DoubleSide}));
    segment.position.copy(curve.getPointAt(at));
    segment.quaternion.setFromUnitVectors(up,curve.getTangentAt(at));
    segment.scale.set(radius,curve.getLength()/count*1.15,radius);
    tail.add(segment);
  }
  return tail;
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
