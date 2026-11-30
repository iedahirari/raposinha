"""Run the actual browser simulation under Node.js and check learning scenarios."""

import json
from pathlib import Path
import subprocess


PROJECT = Path(__file__).resolve().parents[1]
SCENARIOS = r"""
import {fresh,tick,advance} from './simulation.mjs';
import {remember} from './memory.mjs?v=memoria-1';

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

const day=fresh(0);
const summary={meals:0,naps:0,seeds:0,entries:[],learned:[]};
const seconds=advance(day,86400000,null,summary);
console.log(JSON.stringify({runs,seconds,meals:summary.meals,naps:summary.naps,seeds:summary.seeds}));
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
    if report["seconds"] != 86400 or not all(report[key] > 0 for key in ("meals", "naps", "seeds")):
        raise SystemExit("A simulação de ausência de 24 horas falhou.")
    print("24 horas simuladas com refeições, cochilos e descobertas.")


if __name__ == "__main__":
    main()
