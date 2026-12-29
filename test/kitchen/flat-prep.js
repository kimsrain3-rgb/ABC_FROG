// The dish and the moving parts share CookArt's 120-unit drawing space.
const art=svg=>svg.slice(svg.indexOf('>')+1,-6);
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const {sin,PI}=Math;
const pose=(node,x,y,angle=0,size=1)=>
 node.setAttribute('transform',`translate(${x} ${y}) rotate(${angle}) scale(${size})`);

export function makeFlatPrep(root,step){
 const strokes=[0,1,2];
 const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const parts=step?`
   <g transform="translate(27 17) scale(.55)">
    ${art(CookArt.onion(true))}
    <clipPath id="still-on"><rect width="44" height="120"/><rect x="44" width="32" height="120"/><rect x="76" width="44" height="120"/></clipPath>
    <g clip-path="url(#still-on)">${art(CookArt.onion(false))}</g>
   </g>
   ${strokes.map(()=>`<g class="rind">
    <path d="M-5 0Q-10 7 2 9T7 14Q-7 20 -10 10Q-15 21 2 20C19 18 17 7 7 5Q3 4 4 0Z" fill="#bf78bb" stroke="#895088" stroke-width="1.3"/>
    <path d="M-2 3Q-2 6 6 7M-6 16Q-1 20 8 16" fill="none" stroke="#ffd3e9" stroke-width="1.8"/>
   </g>`).join('')}
   <g class="tool"><g transform="translate(-60 -20)">${art(CookArt.peeler())}</g></g>`:`
   <g class="fruit">
    <g transform="translate(-60 -62)">
     ${art(CookArt.tomato())}
     ${[[42,59],[66,50],[81,72],[50,87]].map(([x,y])=>`<g transform="translate(${x} ${y})"><path class="dirt" d="M-9 0Q-8-7 1-4T7 4Q-4 9-9 0M-9 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0" fill="#89462a"/></g>`).join('')}
    </g>
   </g>
   <g class="jet">
    <path d="M48 14V42" stroke="#46b9e3" stroke-width="7" opacity=".78"/>
    <path d="M47 14V39" stroke="#cff9ff" stroke-width="2"/>
    ${'<circle fill="#ecffff" stroke="#79daed" stroke-width=".7" r="2"/>'.repeat(13)}
   </g>`;
 root.innerHTML=`<div class="chef">${CookArt.frog(false)}</div>
  <div class="flatDish"><svg viewBox="0 0 120 120" aria-hidden="true">
   ${art(step?CookArt.board():CookArt.sink())}${parts}
   <g class="shine" fill="#ffffd0" stroke="#f8b12c" stroke-width=".7">
    <path d="M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10"/>
    <path d="M10-11l2 4 4 2-4 1-2 4-1-4-4-1 4-2Z"/>
   </g>
  </svg></div>`;
 const dish=root.querySelector('.flatDish');
 const all=sel=>dish.querySelectorAll(sel);
 const [shine]=all('.shine'),[fruit]=all('.fruit'),[jet]=all('.jet'),[tool]=all('.tool');
 const drops=all('.jet circle'),dirt=all('.dirt'),bands=all('#still-on rect'),rinds=all('.rind');
 return p=>{
   pose(shine,74,35,10,Math.max(0,sin(PI*clamp((p-.81)/.19))));
   if(!step){
     const flow=ease(p/.08)-ease((p-.74)/.09),roll=calm?0:flow;
     pose(fruit,60-8*flow+6*roll*sin(5*PI*p),49+9*flow,30*roll*sin(6*PI*p),.53);
     jet.style.opacity=flow;
     dirt.forEach((o,i)=>{
       const rinse=ease((p-.13-.16*i)/.13);
       o.style.opacity=1-rinse;
       pose(o,0,rinse*14,0,1-.5*rinse);
     });
     drops.forEach((o,i)=>{
       const t=((calm?0:p*8)+i*.37)%1;
       pose(o,48+(i%2?1:-1)*(7+i*2)*t,41+34*t*t-(6+i)*sin(PI*t),0,.3+sin(PI*t));
     });
     return;
   }
   let x=86,y=28,a=-34;
   for(const i of strokes){
     const t=p-.08-i*.28,down=ease(t/.17),fall=ease((t-.12)/.11);
     const cx=60+(i-1)*(10+5*sin(PI*down)),cy=17+66*down;
     bands[i].setAttribute('y',120*down);
     pose(rinds[i],cx+(34+26*i-cx)*fall,cy+(84-cy)*fall,
          -27+61*down+60*fall,.83*ease((t-.02)/.11));
     const move=ease((t+.08)/.08);
     x+=(cx-x)*move;y+=(cy-y)*move;a+=(-13-18*down-a)*move;
   }
   const rest=ease((p-.83)/.13);
   pose(tool,x+(95-x)*rest,y+(49-y)*rest,a,.42);
 };
}
