const phases=['amanhecer','dia','entardecer','noite'];
const rate=.35;
const windowSize=12;

function adaptCapacity(model,error) {
  const recent=model.errors??=[];
  recent.push(Math.abs(error));
  if(recent.length<windowSize*2) return;
  const mean=values=>values.reduce((total,value)=>total+value,0)/values.length;
  const previous=mean(recent.slice(0,windowSize));
  const current=mean(recent.slice(windowSize));
  if(current>=.42&&previous-current<.035) {
    const unit=model.hidden.length;
    const weights=Array.from({length:model.hidden[0].length},
      (_,feature)=>Math.sin((unit+1)*(feature+1))*.65);
    model.hidden.push(weights);
    // Keep the bias last. The new unit initially contributes zero.
    model.output.splice(unit,0,0);
    recent.length=0;
  } else {
    recent.splice(0,windowSize);
  }
}
const sigmoid=value=>1/(1+Math.exp(-value));
const dot=(weights,values)=>weights.reduce((sum,weight,index)=>sum+weight*values[index],0);

function inputs(state,place,phase) {
  const recent=(state.memoryGraph?.[place]??[]).slice(0,4);
  const last=recent[0];
  const freshness=last?Math.max(0,1-(state.time-last.time)/180):0;
  const balance=recent.reduce((sum,edge)=>sum+(edge.outcome==='frutas'?1:-1),0)/4;
  return [...phases.map(value=>Number(value===phase)),freshness,balance,1];
}

export function newModel() {
  const hidden=Array.from({length:6},(_,unit)=>
    Array.from({length:7},(_,feature)=>feature===unit?1:0));
  return {hidden,output:Array(7).fill(0),visits:0};
}

function forward(model,features) {
  const hidden=model.hidden.map(weights=>Math.tanh(dot(weights,features)));
  const probability=sigmoid(dot(model.output,[...hidden,1]));
  return {hidden,probability};
}

export function predictFruit(state,place,phase=state.perception?.phase) {
  const model=state.fruitModels?.[place];
  return {phase,visits:model?.visits??0,
    probability:model?forward(model,inputs(state,place,phase)).probability:.5};
}

export function estimate(model,features) {
  return model?forward(model,features).probability:.5;
}

export function learnFruit(state,place,found) {
  state.fruitModels??={};
  const model=state.fruitModels[place]??=newModel();
  train(model,inputs(state,place,state.perception?.phase),Number(found));
}

export function train(model,features,reward) {
  const {hidden,probability}=forward(model,features);
  const error=reward-probability;
  for(const [index,weights] of model.hidden.entries()) {
    const gradient=error*model.output[index]*(1-hidden[index]**2);
    for(const [feature,value] of features.entries()) weights[feature]+=rate*gradient*value;
    model.output[index]+=rate*error*hidden[index];
  }
  model.output[hidden.length]+=rate*error;
  model.visits++;
  adaptCapacity(model,error);
}
