const feedback=document.querySelector('#feedback');
const button=document.querySelector('#sniff');
const canvas=document.querySelector('#scene');

try {
  const THREE=await import('https://cdn.jsdelivr.net/npm/three@0.179.1/build/three.module.js');
  start(THREE);
  feedback.hidden=true;
} catch {
  feedback.textContent='A prévia precisa de WebGL e conexão para carregar o Three.js.';
}

function start(T) {
  const scene=new T.Scene();
  scene.background=new T.Color('#c5ddca');
  scene.fog=new T.FogExp2('#c5ddca',.042);
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;
  const camera=new T.PerspectiveCamera(43,1,.15,70);
  const target=new T.Vector3(.1,.7,-.25);
  let orbit=.70,pitch=.20,radius=9.2;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const material=color=>new T.MeshStandardMaterial({color,roughness:.82,flatShading:true});
  const leaf=material('#558461'), pine=material('#356654'), moss=material('#7ca569');
  const cream=material('#e8d5a4'), earth=material('#82765c'), slate=material('#829491');
  const dark=material('#263e3e'), copper=material('#b56b45');
  const rock=material('#747b72'), sand=material('#b7a382');
  const orb=new T.IcosahedronGeometry(1,1), rough=new T.DodecahedronGeometry(1,0);
  const trunk=new T.CylinderGeometry(.1,.2,1,7), cone=new T.ConeGeometry(1,1,7);
  const sun=new T.DirectionalLight('#ffd3a0',2.3);
  sun.position.set(-5,9,5);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.5,far:26});
  sun.shadow.normalBias=.025;
  scene.add(sun,new T.HemisphereLight('#e1f4e8','#67755d',2.0));

  function solid(geometry,surface,x,y,z,width,height,depth,parent=scene) {
    const mesh=new T.Mesh(geometry,surface);
    mesh.position.set(x,y,z);
    mesh.scale.set(width,height,depth);
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }

  const floor=solid(new T.PlaneGeometry(26,24),material('#789154'),0,-.012,0,1,1,1);
  floor.rotation.x=-Math.PI/2;
  floor.castShadow=false;
  const circle=new T.CircleGeometry(1,36);
  function island(surface,x,y,z,w,d) {
    const shape=solid(circle,surface,x,y,z,w,d,1);
    shape.rotation.x=-Math.PI/2;
    shape.castShadow=false;
    return shape;
  }
  island(sand,-.75,.006,-.6,3.05,2.1);
  island(material('#629c92'),-.75,.011,-.6,2.88,1.94);
  island(material('#386f73'),-.85,.017,-.7,2.43,1.63);
  island(sand,2.05,.007,1.04,2.85,1.05).rotation.z=-.28;

  for(let i=0;i<22;i++) {
    const angle=i*2.399;
    const x=-.75+Math.cos(angle)*(2.85+.08*Math.sin(i)),z=-.6+Math.sin(angle)*1.94;
    if(i%3===0) {
      const width=.19+(i%4)*.07;
      const stone=solid(rough,rock,x,.115,z,width,.18,width*.8);
      stone.rotation.y=i;
      solid(rough,moss,x-.03,.22,z,width*.8,.095,width*.82).rotation.y=i;
    } else for(let blade=0;blade<3;blade++) {
      const reed=solid(cone,blade===1?moss:leaf,x+blade*.12,.18,z,.045,.41+blade*.10,.065);
      reed.rotation.z=(blade-1)*.23;
    }
  }

  const ripples=[];
  const rippleMaterial=new T.MeshBasicMaterial({color:'#b6d7c7',transparent:true,opacity:.65,depthWrite:false});
  const rippleShape=new T.RingGeometry(.94,1,26);
  for(let i=0;i<6;i++) {
    const ripple=new T.Mesh(rippleShape,rippleMaterial);
    ripple.rotation.x=-Math.PI/2;
    ripple.position.set(-.75+1.45*Math.sin(i*2.39),.025,-.6+.98*Math.cos(i*2.39));
    scene.add(ripple);
    ripples.push(ripple);
  }
  for(let i=0;i<5;i++) {
    const x=-1.95+i*.29,z=.17+.15*Math.sin(i);
    island(moss,x,.031,z,.14,.11);
    if(i%2===0) solid(orb,cream,x,.074,z,.055,.048,.055);
  }

  const trees=[[-5,-2,3],[-4,-5,4],[.1,-5.2,4.4],[3,-5,3.5],[5,-3,4.8],[5,1,3.4],[-6,2,3.8],[-3,-7,4],[4,-7,5]];
  for(const [x,z,h] of trees) {
    solid(trunk,earth,x,h*.31,z,.95,h*.63,.95);
    for(let tier=0;tier<3;tier++) {
      const w=h*(.34-tier*.07);
      const crown=solid(cone,tier===0?pine:leaf,x+tier*.08,h*(.56+tier*.16),z,w,h*.43,w*.87);
      crown.rotation.y=tier*.48+x;
    }
  }
  for(const [x,z,w] of [[-3.4,-2.1,.68],[-3.8,-2.58,.96],[-4.35,-2.65,.69],[3.65,-1.15,.5],[3.95,-1.55,.82]]) {
    solid(rough,rock,x,w*.38,z,w,w*.7,w*.82).rotation.y=x;
    solid(rough,moss,x-.08,w*.81,z,w*.77,w*.29,w*.68).rotation.y=x;
  }

  const fox=new T.Group();
  fox.position.set(1.87,0,.83);
  fox.rotation.y=-1.25;
  scene.add(fox);
  solid(orb,slate,0,.39,0,.32,.32,.52,fox);
  const head=new T.Group();
  head.position.set(0,.56,.27);
  fox.add(head);
  solid(orb,slate,0,.02,0,.29,.29,.30,head);
  solid(orb,cream,0,-.06,.23,.17,.115,.23,head);
  solid(orb,dark,0,-.026,.44,.061,.06,.061,head);
  for(const side of [-1,1]) {
    solid(cone,copper,side*.167,.29,-.05,.11,.29,.12,head).rotation.z=-side*.19;
    solid(orb,dark,side*.21,.07,.195,.055,.064,.053,head);
    for(const z of [-.28,.24]) solid(orb,slate,side*.17,.13,z,.087,.146,.1,fox);
  }
  const tail=solid(orb,copper,0,.42,-.56,.16,.19,.33,fox);
  solid(orb,cream,0,.46,-.79,.12,.14,.14,fox);
  let sniffStart=-Infinity;
  const activity=document.querySelector('#activity');
  button.disabled=false;
  button.onclick=()=>{
    sniffStart=performance.now();
    activity.textContent='A raposinha abaixou o focinho para investigar a margem.';
  };

  let drag;
  canvas.addEventListener('pointerdown',event=>{
    canvas.setPointerCapture(event.pointerId);
    drag={x:event.clientX,y:event.clientY};
  });
  canvas.addEventListener('pointermove',event=>{
    if(!drag) return;
    orbit-=(event.clientX-drag.x)*.008;
    pitch=T.MathUtils.clamp(pitch+(event.clientY-drag.y)*.006,.07,.9);
    drag={x:event.clientX,y:event.clientY};
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,()=>{drag=null;});
  canvas.addEventListener('wheel',event=>{
    if(event.ctrlKey||event.metaKey) return;
    event.preventDefault();
    radius=T.MathUtils.clamp(radius*Math.exp(event.deltaY*.0012),5.5,14);
  },{passive:false});
  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    camera.aspect=canvas.clientWidth/canvas.clientHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize',resize);
  renderer.setAnimationLoop(time=>{
    camera.position.set(target.x+radius*Math.sin(orbit)*Math.cos(pitch),
      target.y+radius*Math.sin(pitch),target.z+radius*Math.cos(orbit)*Math.cos(pitch));
    camera.lookAt(target);
    const age=time-sniffStart;
    const sniff=age>=0&&age<2100;
    head.rotation.x=sniff?(reducedMotion.matches?.42:.42*Math.sin(Math.PI*age/2100)):0;
    head.position.y=sniff?.47:.56;
    tail.rotation.y=reducedMotion.matches?0:Math.sin(time/550)*.11;
    for(const [i,ripple] of ripples.entries()) {
      const width=reducedMotion.matches?.20:.18+.13*(1+Math.sin(time/850+i));
      ripple.scale.set(width,width*.57,1);
    }
    if(age>=2100&&activity.textContent!=='A raposinha está observando a água.') {
      activity.textContent='A raposinha está observando a água.';
    }
    renderer.render(scene,camera);
  });
}
