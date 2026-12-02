import {animateSquirrel,squirrelMotion} from './squirrel-model.mjs?v=caxinguele-1';
import {faunaNeedsWater} from '../sim/mammals.mjs';
import {createMammalModels} from './mammal-models.mjs?v=caxinguele-1';
import {wildFruitColors} from '../sim/wild-fruit.mjs';
import {foxHome} from '../sim/cabin-life.mjs';
import {faunaPose,stepFauna} from '../sim/fauna.mjs';
import {activeRipples} from '../sim/investigation.mjs';
export async function loadWorldRenderer() {
  const [T,{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]);
  const loader=new GLTFLoader();
  const [{scene:model},{scene:clearing}]=await Promise.all([
    loader.loadAsync(new URL('../../preview-3d/raposinha.glb?v=cauda-1',import.meta.url).href),
    loader.loadAsync(new URL('../../assets/clareira.glb?v=sapinho-2',import.meta.url).href)
  ]);
  const root=model.getObjectByName('FoxRoot');
  const head=model.getObjectByName('HeadPivot');
  const tail=model.getObjectByName('TailPivot');
  const legs=['FrontLeft','FrontRight','BackLeft','BackRight'].map(name=>model.getObjectByName(name));
  if(!root||!head||!tail||legs.some(leg=>!leg)) throw Error('Modelo sem articulações.');
  const eyes=[],glints=[];
  model.traverse(node=>{
    if(node.name.startsWith('Olho')) eyes.push([node,node.scale.y]);
    if(node.name.startsWith('Reflexo')) glints.push(node);
  });
  const neck=head.position.y;
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setClearColor(0,0);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();
  scene.fog=new T.FogExp2('#9abba7',.032);
  const sun=new T.DirectionalLight('#fff0d9',2);
  sun.position.set(-9,16,-11);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:1,far:52});
  sun.shadow.normalBias=.075;
  sun.shadow.bias=-.00055;
  const ambient=new T.HemisphereLight('#eef8ff','#87956d',1.35);
  scene.add(model,clearing,sun,ambient);
  const waterModel=clearing.getObjectByName('Lago');
  const ripples=clearing.getObjectByName('Reflexos');
  const templates=Object.fromEntries(['HortaModelo','FrutasModelo','TocaModelo','AbrigoModelo','SementeModelo']
    .map(name=>[name,clearing.getObjectByName(name)]));
  if(!waterModel||!ripples||Object.values(templates).some(item=>!item)) throw Error('Cenário incompleto.');
  const shoreWaveGeometry=new T.RingGeometry(.89,1,28);
  shoreWaveGeometry.rotateX(-Math.PI/2);
  const shoreWaves=[0,1,2].map(()=>{
    const wave=new T.Mesh(shoreWaveGeometry,new T.MeshBasicMaterial({
      color:'#b6e2db',transparent:true,opacity:.55,depthWrite:false
    }));
    scene.add(wave);
    return wave;
  });
  for(const item of Object.values(templates)) item.removeFromParent();
  function lighting(node) {
    if(!node.isMesh) return;
    node.receiveShadow=true;
    node.castShadow=!node.name.startsWith('Tapete')&&!node.name.startsWith('Trilha');
  }
  clearing.getObjectByName('Clareira').traverse(lighting);
  model.traverse(lighting);
  const frog=clearing.getObjectByName('SapoModelo');
  const bird=clearing.getObjectByName('PassaroModelo');
  const fish=clearing.getObjectByName('PeixeModelo');
  if(!frog||!bird||!fish) throw Error('Animais da clareira ausentes.');
  const flock=[bird,bird.clone(),bird.clone()];
  const school=[fish,fish.clone(),fish.clone()];
  const mammals=createMammalModels(T);
  const visibleAnimals=[frog,...flock,...school,...Object.values(mammals)];
  scene.add(...visibleAnimals);
  for(const animal of visibleAnimals) animal.traverse(lighting);
  const wings=flock.map(member=>[member.getObjectByName('AsaEsq'),member.getObjectByName('AsaDir')]);
  const animals=[frog,...flock,...school];
  function moveWildlife(states,time,water,still) {
    states.forEach((animal,index)=>{
      const model=mammals[animal.kind]??animals[index];
      const pose=faunaPose(animal,time,still);
      model.visible=(water||!faunaNeedsWater(animal.kind))&&!animal.resting;
      model.position.set(pose.x,pose.y,pose.z);
      model.rotation.y=pose.angle;
      if(animal.kind==='squirrel'&&model.visible) animateSquirrel(model,squirrelMotion(animal,pose,time,still));
      if(animal.kind==='bird') {
        const [left,right]=wings[index-1];
        const flap=!still&&pose.moving?Math.sin(time*20+index)*.48:.18;
        if(left) left.rotation.z=flap;
        if(right) right.rotation.z=-flap;
      }
    });
  }
  const rustlingLeaf=new T.Mesh(new T.SphereGeometry(.13,10,6),
    new T.MeshStandardMaterial({color:0x9db450,roughness:.92}));
  rustlingLeaf.scale.set(1,.18,.56);
  rustlingLeaf.visible=false;
  scene.add(rustlingLeaf);
  function block(group,color,x,y,z,w,h,d,emissive=0) {
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,emissive}));
    mesh.position.set(x,y,z);
    group.add(mesh);
  }
  block(templates.AbrigoModelo,0x66645e,0,.5,-.68,1.2,1,.38);
  const computer=new T.Group();
  block(computer,0x693e2b,0,.22,.47,1,.44,.36);
  block(computer,0x263c3e,0,.66,.54,.57,.39,.12);
  block(computer,0x799e8e,0,.66,.472,.49,.31,.025,0x3c7368);
  block(computer,0xccbb8e,0,.46,.35,.35,.035,.14);
  const birdCabin=new T.Group();
  birdCabin.name="CasaPassaros";
  const roof=templates.TocaModelo.clone();
  roof.position.y=.86;
  roof.scale.setScalar(.64);
  birdCabin.add(roof);
  for(const x of [-.35,.35]) block(birdCabin,0x64452f,x,.46,0,.15,.92,.18);
  block(birdCabin,0xb48a5c,0,1.25,-.2,.89,.71,.38);
  const entrance=new T.Mesh(new T.CircleGeometry(.17,14),new T.MeshStandardMaterial({color:0x30271f,side:T.DoubleSide}));
  entrance.position.set(0,1.37,-.401);
  birdCabin.add(entrance);
  block(birdCabin,0xd1a16d,0,1.29,-.55,.84,.09,.41);
  templates.CasaPassaros=birdCabin;

  const leafGeometry=new T.IcosahedronGeometry(1,1);
  const berryGeometry=new T.IcosahedronGeometry(1,0);
  const leafMaterials=[0x4d783b,0x6f943e,0x386644].map(color=>new T.MeshStandardMaterial({color,roughness:.92}));
  for(const [variety,color] of Object.entries(wildFruitColors)) {
    const bush=new T.Group();
    bush.name='Arbusto silvestre';
    const fruits=new T.Group();
    fruits.name='Frutas visíveis';
    const berries=new T.MeshStandardMaterial({color,roughness:.7});
    for(const [index,[x,y,z,radius]] of [[-.47,.37,-.08,.42],[.04,.58,-.02,.5],[.49,.37,.02,.41],[.09,.37,.34,.37]].entries()) {
      const leaves=new T.Mesh(leafGeometry,leafMaterials[index%leafMaterials.length]);
      leaves.position.set(x,y,z);
      leaves.scale.set(radius,.8*radius,radius);
      bush.add(leaves);
      for(const [dx,dy,dz] of [[-.15,.11,.35],[.14,.19,.32],[.06,.34,-.18],[-.12,.12,-.34]]) {
        const berry=new T.Mesh(berryGeometry,berries);
        berry.position.set(x+dx*radius/.45,y+dy*radius/.45,z+dz*radius/.45);
        berry.scale.setScalar(.077);
        fruits.add(berry);
      }
    }
    bush.add(fruits);
    templates[`fruta:${variety}`]=bush;
  }

  const objects=new Map();
  function place(id,kind,x,z) {
    if(!objects.has(id)) {
      const object=templates[kind].clone();
      object.position.set(x,0,z);
      object.traverse(lighting);
      if(kind==='HortaModelo') {
        const fruits=templates.FrutasModelo.clone();
        fruits.name='Frutas visíveis';
        fruits.traverse(lighting);
        object.add(fruits);
      }
      if(kind==='TocaModelo'&&x===foxHome.x&&z===foxHome.z) {
        const terminal=computer.clone();
        terminal.traverse(lighting);
        object.add(terminal);
      }
      scene.add(object);
      objects.set(id,object);
    }
    return objects.get(id);
  }
  model.scale.setScalar(.71);
  const perspective=new T.PerspectiveCamera(.1,1,.12,100);
  const overhead=new T.OrthographicCamera(-1,1,1,-1,.12,100);
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let previous=null,phase=0;
  let preview;

  function faunaForFrame(state,time,water,places,readOnly) {
    const savedTime=state.time+Math.min(.5,Math.max(0,(Date.now()-state.savedAt)/1000));
    if(!readOnly) {
      preview=null;
      return {animals:state.animals,time:savedTime};
    }
    if(preview?.snapshot!==state) {
      preview={snapshot:state,animals:structuredClone(state.animals),
        simulated:state.time,time:savedTime,frame:time};
    }
    preview.time+=Math.max(0,Math.min(.1,(time-preview.frame)/1000));
    preview.frame=time;
    while(preview.simulated+.5<=preview.time) {
      preview.simulated+=.5;
      stepFauna(preview.animals,preview.simulated,state,water,places);
    }
    return preview;
  }

  return function drawWorld({view,width,height,sy,cy,visual,state,pond,time,water,places,seeds,daylight,showFox,readOnly}) {
    if(renderer.getContext().isContextLost()||!width||!height) return null;
    waterModel.visible=ripples.visible=water;
    ripples.position.x=reducedMotion.matches?0:Math.sin(time/1300)*.08;
    const activeSpot=water&&activeRipples(state);
    shoreWaves.forEach((wave,index)=>{
      wave.visible=Boolean(activeSpot);
      if(!activeSpot) return;
      const progress=((reducedMotion.matches?0:time/1700)+index/3)%1;
      wave.position.set(activeSpot.x,.044+index*.0003,activeSpot.z);
      wave.scale.setScalar(.12+progress*.36);
      wave.material.opacity=.55*(1-progress);
    });
    const cue=state.rustle;
    rustlingLeaf.visible=Boolean(cue);
    if(cue) {
      const sway=reducedMotion.matches?0:Math.sin(time/160);
      rustlingLeaf.position.set(cue.x+sway*.13,.09+Math.abs(sway)*.05,cue.z);
      rustlingLeaf.rotation.set(.18,sway*.6,.24);
    }
    const fauna=faunaForFrame(state,time,water,places,readOnly);
    moveWildlife(fauna.animals,fauna.time,water,reducedMotion.matches);
    sun.intensity=1.1+daylight*.9;
    ambient.intensity=.9+daylight*.45;
    const active=new Set();
    for(const {type,stone,wildFruit,x,z} of places) {
      const id=`${type}:${x}:${z}`;
      const kind=wildFruit?`fruta:${wildFruit}`:stone?'AbrigoModelo':type==='horta'?'HortaModelo':type==='birdhouse'?'CasaPassaros':'TocaModelo';
      const object=place(id,kind,x,z);
      if(type==='horta') object.getObjectByName('Frutas visíveis').visible=(state.stores[id]??0)<=state.time;
      active.add(id);
    }
    seeds.forEach(([x,z],index)=>{
      const id='seed-'+index;
      place(id,'SementeModelo',x,z).visible=state.seedReady[index]<=state.time;
      active.add(id);
    });
    for(const [id,object] of objects) {
      if(!active.has(id)) {
        object.removeFromParent();
        objects.delete(id);
      }
    }
    const delta=previous?Math.min(.08,Math.max(0,(time-previous.time)/1000)):0;
    const traveled=previous?Math.hypot(visual.x-previous.x,visual.z-previous.z):0;
    const moving=traveled>.006 && traveled<.9 && delta>0;
    previous={x:visual.x,z:visual.z,time};
    phase+=moving?traveled*18:0;
    const blend=delta?1-Math.exp(-delta*14):1;
    const smooth=(value,target)=>T.MathUtils.lerp(value,target,blend);
    const sleeping=state.action==='Dormindo';
    const resting=state.action==='Descansando';
    const lying=sleeping||resting;
    const watching=state.action==='Observando o lago';
    const watchingAnimal=state.action==='Observando a clareira';
    const stalking=state.action==='Espreitando no capim';
    const sniffing=state.action==='Farejando'||stalking;
    const playing=state.action==='Brincando';
    const jump=state.action==='Dando um bote'&&!reducedMotion.matches?
      Math.sin(Math.PI*T.MathUtils.clamp(1-((state.activity?.until??state.time)-state.time
        -Math.min(.5,Math.max(0,(Date.now()-state.savedAt)/1000)))/.65,0,1))*.45:playing&&!reducedMotion.matches?Math.max(0,Math.sin(time/85))*.15:0;
    const alert=state.action==='Em alerta';
    const running=state.action==='Correndo para buscar frutas';
    const swing=moving&&!lying?(running?.67:.38):0;
    model.visible=showFox;
    model.position.set(visual.x,jump,visual.z);
    model.rotation.y=visual.angle;
    root.position.y=smooth(root.position.y,lying?-.33:stalking?-.14:swing&&!reducedMotion.matches?Math.max(0,Math.sin(phase*2))*.055:0);
    root.scale.z=smooth(root.scale.z,alert?1.09:1);
    head.position.y=smooth(head.position.y,neck-(lying?.16:sniffing?.22:0)+(alert?.09:0));
    const chewing=state.action==='Comendo';
    const tired=state.energy<=27;
    const chew=reducedMotion.matches?.32:.34+Math.sin(time/68)*.12;
    head.rotation.x=smooth(head.rotation.x,chewing?chew:sniffing?.62:sleeping?.28:watching?.16:watchingAnimal?.09:alert?-.17:tired?.19:0);
    const lakeHeading=Math.atan2(pond.x-visual.x,pond.z-visual.z)-visual.angle;
    const look=T.MathUtils.clamp(Math.atan2(Math.sin(lakeHeading),Math.cos(lakeHeading)),-.85,.85);
    head.rotation.y=smooth(head.rotation.y,watching?look:sleeping?.36:0);
    head.rotation.z=smooth(head.rotation.z,watching?-.24:watchingAnimal?-.12:0);
    tail.rotation.y=smooth(tail.rotation.y,sleeping?.46:reducedMotion.matches?0:Math.sin(time/550)*.10);
    legs.forEach((leg,index)=>{
      const stride=lying?(index<2?-.88:.98):swing*Math.sin(phase+(index===0||index===3?0:Math.PI));
      leg.rotation.x=smooth(leg.rotation.x,stride);
    });
    for(const [eye,size] of eyes) eye.scale.y=smooth(eye.scale.y,sleeping?size*.12:size);
    for(const glint of glints) glint.visible=!sleeping;

    const maxScale=Math.min(1,1600/width,1000/height);
    const px=Math.max(1,Math.round(width*maxScale)),py=Math.max(1,Math.round(height*maxScale));
    if(renderer.domElement.width!==px||renderer.domElement.height!==py) renderer.setSize(px,py,false);
    const camera=view.perspective?perspective:overhead;
    scene.fog.density=view.perspective?.032:0;
    const setback=view.perspective?0:35;
    camera.position.set(view.x-sy*view.cp*setback,view.y-view.sp*setback,view.z-cy*view.cp*setback);
    camera.lookAt(view.x+sy*view.cp,view.y+view.sp,view.z+cy*view.cp);
    if(view.perspective) {
      perspective.aspect=width/height;
      perspective.fov=T.MathUtils.radToDeg(2*Math.atan(height/(2*view.focal)));
    } else {
      overhead.left=-width/(2*view.focal);
      overhead.right=-overhead.left;
      overhead.top=height/(2*view.focal);
      overhead.bottom=-overhead.top;
    }
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    return renderer.domElement;
  };
}
