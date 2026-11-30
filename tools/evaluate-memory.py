"""Run the actual browser simulation under Node.js and check learning scenarios."""

import json
from pathlib import Path
import subprocess


PROJECT = Path(__file__).resolve().parents[1]
SCENARIOS = r"""
import {fresh,tick,advance,upgrade} from './simulation.mjs';
import {remember,shoreId,shoreMemory} from './memory.mjs?v=grafo-2';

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
  const choosesReady=control.memoryGraph[oldId][0].outcome==='frutas' && control.hunger===8;

  state.stores[oldId]=190;
  tick(state);
  const sawEmpty=state.memoryGraph[oldId][0].outcome==='vazia' && state.hunger>85;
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
  return restored.activity?.id===id&&restored.thoughts[0].reason.evidence.outcome==='frutas';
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

const day=fresh(0);
const summary={meals:0,naps:0,seeds:0,entries:[],learned:[]};
const seconds=advance(day,86400000,null,summary);
console.log(JSON.stringify({runs,learnedChoice,contactRequired,seconds,meals:summary.meals,naps:summary.naps,seeds:summary.seeds}));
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
    if report["seconds"] != 86400 or not all(report[key] > 0 for key in ("meals", "naps", "seeds")):
        raise SystemExit("A simulação de ausência de 24 horas falhou.")
    print("24 horas simuladas com refeições, cochilos e descobertas.")


if __name__ == "__main__":
    main()
