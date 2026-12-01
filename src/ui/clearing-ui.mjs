const preferencesKey='raposa-preferencias';
let preferences={};
try {
  const saved=JSON.parse(localStorage.getItem(preferencesKey));
  if(saved&&typeof saved==='object'&&!Array.isArray(saved)) preferences=saved;
} catch {}

export function preference(key) {
  return preferences[key];
}

export function rememberPreference(key,value) {
  preferences[key]=value;
  try {localStorage.setItem(preferencesKey,JSON.stringify(preferences));} catch {}
}

export function projectPoint(view,position,width,height,sy,cy,elevation=.48) {
  const x=position.x-view.x,z=position.z-view.z,y=elevation-view.y;
  const forward=x*sy+z*cy,depth=forward*view.cp+y*view.sp;
  if(view.perspective&&depth<=.12) return null;
  const scale=view.perspective?view.focal/depth:view.focal;
  const point={x:width/2+(x*cy-z*sy)*scale,y:height/2-(y*view.cp-forward*view.sp)*scale,
    radius:Math.max(22,Math.min(62,.46*scale))};
  return point.x>=0&&point.x<=width&&point.y>=0&&point.y<=height?point:null;
}

export function makeClearingUI(onEnter) {
  const arrival=document.querySelector('#arrival');
  const status=document.querySelector('#arrival-status');
  const enter=document.querySelector('#enter-clearing');
  const retry=document.querySelector('#retry-clearing');
  const chrome=document.querySelector('#clearing-ui');
  const tip=document.querySelector('#clearing-tip');
  const tipText=tip.querySelector('span');
  const role=document.querySelector('#visitor-role');
  const cue=document.querySelector('#fox-cue');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const coarse=matchMedia('(pointer: coarse)');
  const actions=[...document.querySelectorAll('[data-owner]')];
  const snapshotControls=[...document.querySelectorAll('[data-snapshot]')];
  const tips=[
    ['camera',()=>coarse.matches?'Toque ou arraste o chão para olhar ao redor.':'Clique no chão ou use WASD para olhar ao redor.'],
    ['zoom',()=>coarse.matches?'Faça uma pinça com dois dedos para ajustar o zoom.':'Use a roda do mouse para ajustar o zoom.'],
    ['notebook',()=> 'Abra o Caderno para ler o que a raposinha pensou.'],
    ['care',()=> 'Use Alimentar ou toque na raposinha para abrir os cuidados.']
  ];
  let activeTip,owner=false,entered=false,ready=false,roleSignature,lastSnapshot,lastCue='',cueUntil=0;

  function showTip() {
    const next=tips.find(([id])=>!(preference('tips')??[]).includes(id)&&(id!=='care'||owner));
    activeTip=next?.[0];
    tip.hidden=!next||!entered||!ready;
    if(next) tipText.textContent=next[1]();
  }
  function completeTip(id=activeTip) {
    if(!id||(preference('tips')??[]).includes(id)) return;
    rememberPreference('tips',[...new Set([...(preference('tips')??[]),id])]);
    showTip();
  }
  tip.querySelector('button').onclick=()=>completeTip();
  document.querySelector('#clearing-help').onclick=()=>{
    if(!document.querySelector('#fox-panel').hidden) document.querySelector('#fox-menu').click();
    rememberPreference('tips',[]);
    showTip();
  };

  enter.onclick=()=>{
    entered=true;
    if(reduced.matches) arrival.hidden=true;
    else {
      arrival.classList.add('leaving');
      setTimeout(()=>{arrival.hidden=true;},320);
    }
    chrome.inert=false;
    showTip();
    document.querySelector('.clearing-dock [data-notebook]').focus({preventScroll:true});
    onEnter();
  };
  let installPrompt;
  const install=document.querySelector('#install-game');
  window.addEventListener('beforeinstallprompt',event=>{
    event.preventDefault();
    installPrompt=event;
    install.hidden=false;
  });
  install.onclick=async()=>{
    if(!installPrompt) return;
    try {await installPrompt.prompt();} finally {installPrompt=null;install.hidden=true;}
  };
  window.addEventListener('appinstalled',()=>{install.hidden=true;installPrompt=null;});

  return {
    get entered(){return entered;},
    retry(handler){retry.onclick=handler;},
    arrival(stage){
      ready=stage==='ready';
      status.textContent={loading:'Buscando a raposinha…',ready:'',
        empty:'O progresso compartilhado ainda está sendo preparado.',
        error:'Não consegui buscar o progresso agora.'}[stage];
      status.hidden=!status.textContent;
      enter.disabled=stage==='loading';
      enter.textContent=ready?'Visitar a raposinha':'Observar a clareira';
      retry.hidden=stage!=='error';
      showTip();
    },
    role(isOwner,hasSnapshot,paused){
      const signature=`${isOwner}:${hasSnapshot}:${paused}`;
      if(signature===roleSignature) return;
      roleSignature=signature;
      const changed=owner!==Boolean(isOwner);
      owner=Boolean(isOwner);
      role.hidden=owner||!hasSnapshot;
      if(lastSnapshot!==hasSnapshot) {
        lastSnapshot=hasSnapshot;
        for(const control of snapshotControls) control.hidden=!hasSnapshot;
      }
      for(const button of actions) {
        button.hidden=!owner||!hasSnapshot;
        button.disabled=paused;
      }
      if(changed) showTip();
    },
    completeTip,
    cue(state,point,time){
      const next=state.hunger>=75?'🍎 Com fome':state.energy<=27?'☾ Com sono':
        state.action==='Investigando a água'||state.action==='Investigando um movimento'?'? Curiosa':'';
      if(lastCue!==next) {
        lastCue=next;
        cueUntil=time+3000;
        cue.textContent=next;
      }
      cue.hidden=!entered||!point||!next||time>=cueUntil;
      if(!cue.hidden) {
        cue.style.left=point.x+'px';
        cue.style.top=(point.y-point.radius*.62)+'px';
      }
    }
  };
}
