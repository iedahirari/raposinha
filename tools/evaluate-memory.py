"""Run the actual browser simulation under Node.js and check learning scenarios."""

import json
from pathlib import Path
import subprocess


PROJECT = Path(__file__).resolve().parents[1]
SCENARIOS = r"""
import assert from 'node:assert/strict';
import {applyCareAction,replayCareActions} from './src/ui/care-progress.mjs';
import {conversationLines,recentConversations} from './src/ui/conversations.mjs';
import {learnFruit,predictFruit} from './src/sim/forecast.mjs';
import {foodHint} from './src/sim/social.mjs';
import {reflectOnEncounter} from './supabase/functions/advance-fox/reflection.mjs';
import {fresh,tick,advance,upgrade} from './src/sim/simulation.mjs';
import {perceive,rememberStep} from './src/sim/perception.mjs?v=percepcao-1';
import {remember,shoreId,shoreMemory} from './src/sim/memory.mjs?v=percepcao-1';

const favorite={type:'horta',name:'horta favorita',x:-2,z:0};
const alternate={type:'horta',name:'horta nova',x:0,z:0};
const oldId='horta:-2:0', newId='horta:0:0';
const runs=[];
for(let seed=1;seed<=100;seed++) {
  const state=fresh(seed);
  Object.assign(state,{x:-2,z:1,time:100,hunger:90,energy:95,buildings:[favorite,alternate]});
  state.memory[oldId]={...favorite,uses:4};
  for(let visit=0;visit<4;visit++) remember(state,oldId,'frutas');

  const control=structuredClone(state);
  tick(control);
  const choosesReady=control.memoryGraph[oldId][0].outcome==='frutas' && control.hunger===8 && control.fruitModels[oldId]?.visits===1;

  state.stores[oldId]=190;
  tick(state);
  const sawEmpty=state.memoryGraph[oldId][0].outcome==='vazia' && state.hunger>85 && state.fruitModels[oldId]?.visits===1;
  const restored=JSON.parse(JSON.stringify(state));
  for(let tickNumber=0;tickNumber<60 && restored.hunger>20;tickNumber++) tick(restored);
  const ateElsewhere=restored.memoryGraph[newId]?.[0]?.outcome==='frutas' && restored.hunger<20;
  const explained=restored.thoughts?.some(thought=>thought.message.includes('horta favorita sem frutas')&&
    thought.message.includes('horta nova'));
  runs.push({choosesReady,sawEmpty,ateElsewhere,explained});
}

const baseline=fresh(42);
Object.assign(baseline,{x:-1,z:1,time:100,hunger:70,energy:95,buildings:[favorite,alternate]});
baseline.memory[oldId]={...favorite,uses:0};
baseline.memory[newId]={...alternate,uses:0};
const learnedChoice=[oldId,newId].every(id=>{
  const state=structuredClone(baseline);
  for(let visit=0;visit<4;visit++) remember(state,id,'frutas');
  const restored=upgrade(JSON.parse(JSON.stringify(state)));
  tick(restored);
  return restored.activity?.id===id&&restored.activity.reason.evidence.outcome==='frutas';
});

const shore=fresh(42);
Object.assign(shore,{x:1.48,z:3.6});
for(let i=0;i<4;i++) tick(shore);
const earnedEncounter=shore.memoryGraph?.[shoreId]?.[0]?.animal==='frog'&&shoreMemory(shore).score>0;
const interrupted=fresh(42);
Object.assign(interrupted,{x:1.48,z:3.6});
tick(interrupted);
interrupted.x=-9;
tick(interrupted);
const contactRequired=earnedEncounter&&!interrupted.memoryGraph?.[shoreId];

const samePlaceAtNight=fresh(42);
Object.assign(samePlaceAtNight,{x:1.48,z:3.6,time:234});
tick(samePlaceAtNight);
const lightMatters=shore.perception.phase==='dia'&&samePlaceAtNight.perception.phase==='noite'&&
  samePlaceAtNight.activity?.kind!=='observe'&&samePlaceAtNight.identity.species==='raposa';

const recalled=upgrade(JSON.parse(JSON.stringify(shore)));
recalled.time+=432;
recalled.perception=perceive(recalled,true);
const samePhaseBonus=shoreMemory(recalled).score;
recalled.time+=234;
recalled.perception=perceive(recalled,true);
const timeMemory=shore.memoryGraph[shoreId][0].phase==='dia'&&samePhaseBonus>0&&shoreMemory(recalled).score===0;

const trail=fresh(42);
rememberStep(trail);
trail.x+=2;
trail.time+=3;
rememberStep(trail);
trail.x-=2;
trail.time+=3;
const ownTrail=perceive(upgrade(JSON.parse(JSON.stringify(trail))),true).ownTrail;

let experiment=fresh(42);
function observeSchedule(inverted) {
  for(const phase of ['amanhecer','noite']) {
    experiment.time+=108;
    experiment.perception={phase};
    for(const id of [oldId,newId]) {
      const found=(id===oldId)===(phase==='amanhecer')!==inverted;
      learnFruit(experiment,id,found);
      remember(experiment,id,found?'frutas':'vazia');
    }
  }
}
function matchesSchedule(inverted) {
  return ['amanhecer','noite'].every(phase=>{
    const old=predictFruit(experiment,oldId,phase).probability;
    const next=predictFruit(experiment,newId,phase).probability;
    return (phase==='amanhecer')!==inverted?old>next:next>old;
  });
}
for(let day=0;day<20;day++) observeSchedule(false);
const learnedSchedule=matchesSchedule(false);
let daysToReverse=0;
do {
  observeSchedule(true);
  daysToReverse++;
} while(daysToReverse<20&&!matchesSchedule(true));
experiment=upgrade(JSON.parse(JSON.stringify(experiment)));
const retainedSchedule=matchesSchedule(true);

const growing=fresh(42);
growing.perception={phase:'dia'};
const stable=fresh(42);
stable.perception={phase:'dia'};
let preservesPrediction=false;
for(let visit=0;visit<400;visit++) {
  const before=growing.fruitModels?.[oldId]?.hidden.length??6;
  learnFruit(growing,oldId,visit%2===0);
  learnFruit(stable,oldId,true);
  const model=growing.fruitModels[oldId];
  if(model.hidden.length>before) {
    const expanded=predictFruit(growing,oldId).probability;
    const withoutNewUnit=structuredClone(growing);
    const previous=withoutNewUnit.fruitModels[oldId];
    previous.hidden.pop();
    previous.output.splice(-2,1);
    preservesPrediction=expanded===predictFruit(withoutNewUnit,oldId).probability;
  }
}
const grown=upgrade(JSON.parse(JSON.stringify(growing)));
const growsWhenNeeded=grown.fruitModels[oldId].hidden.length>12&&
  stable.fruitModels[oldId].hidden.length===6&&preservesPrediction&&
  predictFruit(grown,oldId).probability===predictFruit(growing,oldId).probability;

const patternFox=fresh(42);
patternFox.buildings=[favorite];
patternFox.memory[oldId]={...favorite,uses:0};
function visit(time,found) {
  Object.assign(patternFox,{time,x:-2,z:1,hunger:70,energy:95,
    activity:{kind:'eat',id:oldId,b:favorite,to:{x:-2,z:1},path:[],index:0}});
  patternFox.stores[oldId]=found?0:time+5;
  tick(patternFox);
}
visit(0,true);
visit(432,true);
const detected=patternFox.thoughts[0]?.message.includes('duas visitas seguidas');
visit(864,false);
const questioned=patternFox.thoughts[0]?.message.includes('Será que o horário mudou?');
visit(1100,true);
visit(1532,true);
const adapted=patternFox.thoughts[0]?.message.includes('Vou dar preferência a esse horário')&&
  patternFox.thoughts[0].reason.phase==='noite';
const reflectsOnPattern=detected&&questioned&&adapted;

const rainyAt=Date.parse('2026-11-30T15:00Z');
const rainy=fresh(rainyAt);
Object.assign(rainy,{x:6,z:-9,time:10,hunger:20,energy:97,
  suzanoWeather:{observedAt:rainyAt,rain:true,cloud:1}});
tick(rainy,null,null,rainyAt);
const canopy='copa:6:-9', den='toca:5:-4';
assert.equal(rainy.memoryGraph[canopy][0].outcome,'molhado');
for(let i=0;i<4;i++) remember(rainy,canopy,'molhado',{intention:'shelter'});
for(let i=0;i<2;i++) remember(rainy,den,'seco',{intention:'shelter'});
const rainRestored=upgrade(JSON.parse(JSON.stringify(rainy)));
rainRestored.time=100;
tick(rainRestored,null,null,rainyAt);
assert.equal(rainRestored.activity.id,den);
for(let i=0;i<30&&rainRestored.activity.kind==='shelter';i++) tick(rainRestored,null,null,rainyAt);
assert.equal(rainRestored.activity.kind,'rest');
assert.equal(rainRestored.memoryGraph[den][0].time,rainRestored.time);

for(const found of [true,false]) {
  const listener=structuredClone(baseline);
  Object.assign(listener,{x:-2,z:1,hunger:90});
  listener.foodTips={[oldId]:{seen:90,from:1}};
  listener.stores[oldId]=found?0:listener.time+5;
  const initialWeight=foodHint(listener,oldId).weight;
  tick(listener);
  assert.equal(listener.memoryGraph['pistas:1'][0].outcome,found?'confirmada':'desatualizada');
  const restored=upgrade(JSON.parse(JSON.stringify(listener)));
  assert.equal(foodHint(restored,oldId),null);
  restored.foodTips[oldId]={seen:restored.time-10,from:1};
  assert.equal(foodHint(restored,oldId).weight>initialWeight,found);
  restored.time+=90;
  assert.equal(foodHint(restored,oldId),null);
}

const dialogue=fresh(rainyAt);
const conversation={type:'conversa',time:45,message:'O pássaro me avisou que viu frutas no arbusto.'};
const greeting={type:'conversa',time:42,message:'Cumprimentei o sapinho. Ele respondeu: “Oi! Gosto de ficar perto da água.”'};
assert.deepEqual(conversationLines(greeting.message),[
  {speaker:'Raposinha',text:'Cumprimentei o sapinho.'},
  {speaker:'Sapinho',text:'Oi! Gosto de ficar perto da água.'}
]);
assert.deepEqual(recentConversations({events:[conversation,{type:'reflexão',time:46},greeting],
  absences:[{entries:[greeting]}]}),[greeting,conversation]);
dialogue.events.unshift(conversation);
const realFetch=globalThis.fetch;
let calls=0;
globalThis.fetch=async (url,request)=>{
  calls++;
  assert.equal(url,'https://api.openai.com/v1/responses');
  assert.equal(JSON.parse(request.body).store,false);
  const question='Quando você viu as frutas no arbusto?';
  return Response.json({status:'completed',output:[{type:'message',content:[
    {type:'output_text',text:JSON.stringify({question})}
  ]}]});
};
await reflectOnEncounter(dialogue,45,rainyAt,'test-key');
assert.equal(calls,0);
await reflectOnEncounter(dialogue,44,rainyAt,'test-key');
assert.equal(calls,1);
assert.equal(dialogue.events[0].type,'reflexão');
assert.deepEqual(dialogue.events[1],conversation);
assert.equal(dialogue.thoughts[0].reason.conversationTime,45);
await reflectOnEncounter(dialogue,44,rainyAt+5*60_000,'test-key');
assert.equal(calls,1);
globalThis.fetch=async ()=>Response.json({status:'incomplete'});
await reflectOnEncounter(dialogue,44,rainyAt+31*60_000,'test-key');
assert.equal(dialogue.events.filter(event=>event.type==='reflexão').length,1);
globalThis.fetch=async ()=>{throw new DOMException('test timeout','TimeoutError');};
await reflectOnEncounter(dialogue,44,rainyAt+62*60_000,'test-key');
assert.equal(dialogue.nextReflectionAt,rainyAt+67*60_000);
globalThis.fetch=realFetch;

const base=fresh(rainyAt);
base.seeds=1;
const browser=structuredClone(base);
const feedAction={session:'browser',sequence:1,at:rainyAt,playing:false};
const buildingAction={session:'browser',sequence:2,at:rainyAt+1000,
  building:{type:'horta',name:'horta de frutas',x:-2,z:4}};
applyCareAction(browser,feedAction);
const cron=structuredClone(base);
advance(cron,rainyAt+2000);
cron.thoughts=[{time:cron.time,message:'Reflexão salva pelo Cron.'}];
assert.equal(replayCareActions(cron,[feedAction,buildingAction],rainyAt+1000),false);
assert.equal(cron.savedAt,rainyAt+2000);
assert.deepEqual(cron.buildings,[buildingAction.building]);
assert.equal(cron.thoughts[0].message,'Reflexão salva pelo Cron.');
assert.equal(cron.affinity,24);
assert.equal(cron.seeds,0);
const responseLost=JSON.parse(JSON.stringify(cron));
assert.equal(replayCareActions(responseLost,[feedAction,buildingAction],rainyAt+2500),false);
assert.equal(responseLost.savedAt,rainyAt+2500);
assert.equal(responseLost.affinity,24);
assert.equal(responseLost.seeds,0);
assert.equal(responseLost.buildings.length,1);
assert.equal(responseLost.journal.filter(message=>message==='Ganhei uma fruta de você.').length,1);
const collision={...buildingAction,session:'other-browser',building:{...buildingAction.building,type:'toca'}};
assert.equal(replayCareActions(responseLost,[collision],rainyAt+2500),true);
assert.deepEqual(responseLost.buildings,[buildingAction.building]);

const day=fresh(0);
const summary={meals:0,naps:0,seeds:0,entries:[],learned:[]};
const seconds=advance(day,86400000,null,summary);
console.log(JSON.stringify({runs,learnedChoice,contactRequired,lightMatters,timeMemory,ownTrail,learnedSchedule,retainedSchedule,daysToReverse,growsWhenNeeded,reflectsOnPattern,seconds,meals:summary.meals,naps:summary.naps,seeds:summary.seeds}));
"""


def main():
    result = subprocess.run(
        ["node", "--input-type=module", "-e", SCENARIOS],
        cwd=PROJECT,
        check=True,
        capture_output=True,
        text=True,
    )
    report = json.loads(result.stdout)
    runs = report["runs"]
    for key in ("choosesReady", "sawEmpty", "ateElsewhere", "explained"):
        passed = sum(bool(run.get(key)) for run in runs)
        print(f"{key}: {passed}/{len(runs)}")
        if passed != len(runs):
            raise SystemExit(1)
    if not report["learnedChoice"] or not report["contactRequired"]:
        raise SystemExit("A lembrança não orientou a escolha ou o contato não foi validado.")
    print("Memória alterou o destino após salvar. Só o contato concluído entrou no grafo.")
    if not all(report[key] for key in ("lightMatters", "timeMemory", "ownTrail")):
        raise SystemExit("A percepção da luz, a memória por período ou o rastro próprio falhou.")
    print("Dia e noite mudam a percepção. Lembrança por período e rastro próprio sobrevivem ao salvamento.")
    if not report["learnedSchedule"] or not report["retainedSchedule"]:
        raise SystemExit("A rede não aprendeu a inversão dos horários simulados.")
    print(f"Rede ajustou o padrão nas duas hortas em {report['daysToReverse']} ciclos de teste e preservou os pesos.")
    if not report["growsWhenNeeded"]:
        raise SystemExit("Falha no crescimento seletivo ou na preservação da previsão.")
    print("A rede difícil passou de 12 neurônios. O padrão simples ficou em 6.")
    if not report["reflectsOnPattern"]:
        raise SystemExit("O histórico não refletiu a mudança no padrão das visitas.")
    print("Pensamentos registraram o padrão, a contradição e o novo horário confirmado.")
    print("A chuva mudou a escolha de abrigo, e as visitas ajustaram o peso das pistas dos pássaros.")
    print("Reflexões usam conversas novas, preservam o diálogo e respeitam o intervalo entre chamadas.")
    print("Ações locais sobrevivem ao conflito com o Cron e não se repetem após perder a resposta do servidor.")
    if report["seconds"] != 86400 or not all(report[key] > 0 for key in ("meals", "naps", "seeds")):
        raise SystemExit("A simulação de ausência de 24 horas falhou.")
    print("24 horas simuladas com refeições, cochilos e descobertas.")


if __name__ == "__main__":
    main()
