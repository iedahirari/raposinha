"""Run the actual browser simulation under Node.js and check learning scenarios."""

import json
from pathlib import Path
import subprocess


PROJECT = Path(__file__).resolve().parents[1]
SCENARIOS = r"""
import {learnFruit,predictFruit} from './src/sim/forecast.mjs';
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
    if report["seconds"] != 86400 or not all(report[key] > 0 for key in ("meals", "naps", "seeds")):
        raise SystemExit("A simulação de ausência de 24 horas falhou.")
    print("24 horas simuladas com refeições, cochilos e descobertas.")


if __name__ == "__main__":
    main()
