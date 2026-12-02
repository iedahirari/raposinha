export const foodSearchHunger=55;
export const urgentHunger=85;
export const urgentFatigue=15;

export const isHungry=state=>state.hunger>=foodSearchHunger;
export const isDayRest=phase=>phase==='dia'||phase==='amanhecer';
export const sleepEnergy=phase=>isDayRest(phase)?64:32;
export const isFoodSearch=kind=>kind==='eat'||kind==='stalk'||kind==='pounce';

// O protótipo com dia acelerado também acelera as necessidades. Com o relógio
// de Suzano, os intervalos são maiores para que as refeições não se repitam em minutos.
export function needsAfterStep(state,kind,seconds,realClock) {
  const day=isDayRest(state.perception.phase);
  const time=seconds*(realClock?1:24);
  const fullyAsleep=kind==='asleep'&&state.energy<94&&state.hunger<90;
  const hungerRate=fullyAsleep?.003:kind==='rest'?.0036:day?.0048:.006;
  const energyRate=fullyAsleep?(day?.004:.038):-(day?.0052:.0067);
  return {
    asleep:fullyAsleep,
    hunger:Math.min(100,state.hunger+hungerRate*time),
    energy:Math.max(0,Math.min(100,state.energy+energyRate*time))
  };
}
