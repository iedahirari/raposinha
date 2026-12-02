const latitude=-23.54;
const longitude=-46.31;
const radians=Math.PI/180;
const clock=new Intl.DateTimeFormat('pt-BR',{
  timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
});

export const suzanoTime=timestamp=>clock.format(timestamp);

export function suzanoLight(timestamp) {
  const date=new Date(timestamp);
  const day=(timestamp-Date.UTC(date.getUTCFullYear(),0,1))/86400000;
  const declination=-23.44*radians*Math.cos(2*Math.PI*(day+10)/365.24);
  const utcHour=date.getUTCHours()+date.getUTCMinutes()/60;
  const angle=(utcHour+longitude/15-12)*15*radians;
  const elevation=Math.asin(Math.sin(latitude*radians)*Math.sin(declination)+
    Math.cos(latitude*radians)*Math.cos(declination)*Math.cos(angle))/radians;
  const phase=elevation<-6?'noite':elevation>9?'dia':
    Math.sin(angle)>0?'entardecer':'amanhecer';
  return {light:Math.max(0,Math.min(1,(elevation+6)/55)),phase};
}

export async function fetchSuzanoWeather() {
  const url=new URL('https://api.open-meteo.com/v1/forecast');
  url.search=new URLSearchParams({latitude,longitude,
    current:'temperature_2m,weather_code,cloud_cover,precipitation',timeformat:'unixtime'});
  const response=await fetch(url,{signal:AbortSignal.timeout(10000)});
  if(!response.ok) throw new Error('Clima indisponível');
  const {current}=await response.json();
  if(![current?.temperature_2m,current?.weather_code,current?.cloud_cover,
    current?.precipitation,current?.time].every(Number.isFinite)) throw new Error('Clima incompleto');
  const code=current.weather_code;
  const rain=current.precipitation>0||code>=51&&code<=67||code>=80&&code<=82||code>=95;
  const label=code>=95?'Trovoadas':rain?'Chuva':code===45||code===48?'Neblina':
    code>=2?'Nublado':code===1?'Poucas nuvens':'Céu limpo';
  const rainStrength=rain?(current.precipitation>=1||[65,67,82].includes(code)||code>=95?'forte':'leve'):undefined;
  return {temperature:current.temperature_2m,cloud:current.cloud_cover/100,rain,rainStrength,label,
    observedAt:current.time*1000};
}
