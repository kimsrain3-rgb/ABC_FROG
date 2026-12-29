// Three spoonfuls share the same timeline in WebGL, SVG and audio.
export const tasteTimes=[.65/3,1.65/3,2.65/3];
export function ease(p,a,b){
  const t=Math.max(0,Math.min(1,(p-a)/(b-a)));
  return t*t*(3-2*t);
}
export function mealAt(progress){
  const n=3*Math.max(0,Math.min(1,progress)),index=Math.min(2,Math.floor(n)),p=n-index;
  const full=ease(p,.267,.344)*(1-ease(p,.609,.681));
  const portion=.78*ease(p,.28,.51)+.22*ease(p,.60,.78);
  const eaten=(index+portion)/3;
  const savour=ease(p,.58,.665)*(index===2?1:1-ease(p,.89,.995));
  const chew=Math.sin(Math.PI*2*Math.max(0,Math.min(1,(p-.68)/.275)))**2;
  return {index,p,full,eaten,savour,chew};
}
