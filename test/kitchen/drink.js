import {ease} from './meal.js?v=taste-1';

// One clock in milliseconds for the glass, face, SVG and sound cues.
export const drinkMs=7200,gulpTimes=[1850,3450,5050],hicAt=6600;
export function drinkAt(progress){
  const t=drinkMs*Math.max(0,Math.min(1,progress));
  const index=t<gulpTimes[0]+800?0:t<gulpTimes[1]+800?1:2;
  const x=t-gulpTimes[index],last=index===2;
  const hold=ease(t,0,500)*(1-ease(t,6540,7020));
  const contact=ease(x,-720,-310)*(1-ease(x,420,790));
  const lift=(.79+.21*contact)*ease(t,510,1110)*(1-ease(t,5870,6530));
  const tip=ease(x,-320,35)*(1-ease(x,335,685));
  const swallowed=index+ease(x,0,400);
  const close=ease(x,-225,-20)*(last?1:1-ease(x,490,765));
  const puff=ease(x,-180,80)*(1-ease(x,195,460));
  const gulp=ease(x,-65,180)*(1-ease(x,255,530));
  const bite=.41*ease(x,-585,-270)*(1-ease(x,45,310));
  const cheer=ease(t,5620,6220);
  const hiccup=Math.sin(Math.PI*Math.max(0,Math.min(1,(t-hicAt)/385)));
  return {index,hold,lift,tip,swallowed,close,puff,gulp,bite,cheer,hiccup};
}
