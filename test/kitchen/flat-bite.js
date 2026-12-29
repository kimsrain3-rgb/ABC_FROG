import {mealAt,ease} from './meal.js?v=taste-1';

// The fallback follows the same play clock as the 3D scene. Repaint after
// restoring the canvas or resuming the app without starting another timer.
export function makeFlatBite(root){
 const ink='#573422',green='#afe54b';
 const eyes=[-1,1].map(s=>`
   <g transform="translate(${s*45} 177)">
    <circle r="23" fill="${green}"/>
    <g class="awake">
     <circle r="17" fill="#fffcea" stroke-width="2"/>
     <g transform="translate(${-s*2} 3)" stroke="none">
      <circle r="13" fill="#392624"/><ellipse cy="6" rx="8" ry="5" fill="#634131"/>
      <circle cx="-4" cy="-6" r="3.6" fill="white"/><circle cx="5" cy="5" r="1.8" fill="white"/>
     </g>
    </g>
    <path class="happy" d="M-11 5Q0-10 11 5" fill="none" stroke-width="4"/>
    <ellipse class="cheek" cy="29" rx="10" ry="6" fill="#ff9076" stroke="none"/>
   </g>`).join('');
 const fingers=`<path fill="${green}" d="M-14 0Q-15-13 0-13T14 0Q15 12 6 9Q0 18-6 9Q-15 12-14 0Z"/>
   <path d="M-6 8v-5M6 8v-5" fill="none" stroke-width="2"/>`;
 root.innerHTML=`<svg viewBox="-180 0 360 500" preserveAspectRatio="none" aria-hidden="true"
     fill="#fff3ca" stroke="${ink}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
  <path d="M-55 240Q-42 199 0 205Q42 199 55 240Z" fill="${green}"/>
  <path d="M-40 218Q-8 256 40 218L22 211H-22ZM20 231q5 20 23 16l-15-21Z" fill="#fa4c37"/>
  <g data-head>
   <ellipse cy="198" rx="67" ry="34" fill="${green}"/>
   <path d="M-45 216Q0 244 45 216Q0 236-45 216" fill="#92bb35" stroke="none"/>
   ${eyes}
   <path d="M-30 164L-32 155C-54 149-34 127-20 137C-14 122 11 123 17 137C35 127 53 148 31 154L29 164Q0 172-30 164Z" fill="#fffdf3"/>
   <path d="M-29 154Q0 162 30 154M-19 146l2 9M17 154l2-9" fill="none" stroke="#bd875c" stroke-width="2"/>
   <path d="M-5 194h1M4 194h1" stroke="#739429"/>
   <path data-mouth fill="#702637"/>
  </g>
  <g transform="translate(-58 238)">${fingers}</g>
  <ellipse cx="3" cy="420" rx="91" ry="19" fill="#814521" opacity=".24" stroke="none"/>
  <path d="M-100 341Q-93 402-49 413V420Q0 436 49 420V413Q93 402 100 341" fill="#ffedbd"/>
  <path d="M-95 358C-62 406 62 406 95 358M-48 412Q0 426 48 412" fill="none" stroke="#49a290" stroke-width="4"/>
  <ellipse cy="340" rx="102" ry="42" fill="#48a393"/>
  <ellipse cy="340" rx="95" ry="35" fill="#dfb57c" stroke="#fff4cc" stroke-width="4"/>
  <ellipse cy="350" rx="72" ry="24" stroke="none"/>
  <g transform="translate(0 343)" stroke="none">
   <g data-broth>
    <ellipse rx="92" ry="31" fill="#ffb82e"/>
    <path d="M-72 6q12 14 43 16M43-16q13 1 24 8" fill="none" stroke="#ffe378"/>
    <g data-piece>
     <ellipse cx="-44" cy="-7" rx="14" ry="9" fill="#f26127"/>
     <ellipse cx="-45" cy="-9" rx="12" ry="6" fill="#ff9630"/>
    </g>
    <circle data-piece cx="40" cy="8" r="7" fill="#e74329"/>
    <path d="M0 3Q-31 6-27-7Q-13-12 0 3Q-6-17 8-15Q13-6 0 3Q10-7 20-4Q24 7 0 3" fill="#65a736"/>
    <circle cx="-34" cy="11" r="5" fill="#7ba432"/><circle cx="59" cy="-5" r="5" fill="#82b33a"/>
   </g>
  </g>
  <g fill="none"><path data-arm stroke-width="22"/><path data-arm stroke="${green}" stroke-width="16"/></g>
  <g data-spoon>
   <path d="M12 0L78-10Q90-7 80 1L12 9Z" fill="#d7843c"/>
   <path d="M-19 0Q-14 20 8 13Q17 11 20 0" fill="#bd672b"/>
   <ellipse rx="19" ry="7" fill="#f7bd6d"/>
   <g data-bite stroke="none">
    <ellipse cy="-1" rx="17" ry="6" fill="#ffbd23"/>
    <circle cx="-6" cy="-4" r="5" fill="#f55827"/><circle cx="5" cy="-5" r="4" fill="#7eae2d"/>
   </g>
   <g transform="translate(65 -3)">${fingers}</g>
  </g>
 </svg>`;
 const part=name=>root.querySelector('[data-'+name+']');
 const head=part('head'),mouth=part('mouth'),spoon=part('spoon'),bite=part('bite'),broth=part('broth');
 const arms=root.querySelectorAll('[data-arm]'),awake=root.querySelectorAll('.awake'),happy=root.querySelectorAll('.happy');
 const cheeks=root.querySelectorAll('.cheek'),pieces=root.querySelectorAll('[data-piece]');
 return (p,done)=>{
   const {p:t,index,full,eaten,savour,chew}=mealAt(done?1:p);
   const phase=(a,b)=>ease(t,a,b);
   const dip=phase(0,.23),scoop=phase(.21,.35),lift=phase(.33,.60),sip=phase(.60,.72),back=phase(.72,1);
   const nod=6*(dip-lift)+4*(lift-sip)-3*Math.sin(Math.PI*back)+3*chew;
   const x=35-32*scoop-3*lift+35*back+12*Math.sin(Math.PI*lift)+(index===0?-24:index===1?24:0)*(scoop-lift);
   const y=280+65*dip-8*scoop-124*lift-4*sip+71*back;
   const angle=-28-20*dip+16*scoop+44*lift-11*sip-29*back;
   const a=angle*Math.PI/180;
   const arm='M54 229Q88 '+(241+42*(dip-lift))+' '+(x+65*Math.cos(a)+3*Math.sin(a))+' '+(y+65*Math.sin(a)-3*Math.cos(a));
   for(const path of arms)path.setAttribute('d',arm);
   spoon.setAttribute('transform',`translate(${x} ${y}) rotate(${angle})`);
   bite.setAttribute('transform','scale('+full+')');
   broth.setAttribute('transform',`translate(0 ${8*eaten}) scale(${(1-eaten)**.38})`);
   pieces.forEach((piece,i)=>piece.setAttribute('opacity',1-ease(eaten*3-i,.1,.85)));
   head.setAttribute('transform',`translate(0 ${nod}) rotate(${(index===1?-5:5)*chew} 0 198) scale(${1+.04*chew} 1)`);
   for(const patch of cheeks)patch.setAttribute('ry',6+3*chew);
   const open=phase(.4,.56)-sip+(index===2?.6*phase(.88,.98):0)+.085*chew;
   const w=22-7*chew;
   mouth.setAttribute('d',`M${-w} 204Q0 ${220-18*open} ${w} 204Q0 ${220+23*open} ${-w} 204Z`);
   for(const eye of awake)eye.style.display=savour<.75?'':'none';
   for(const eye of happy)eye.style.display=savour<.75?'none':'';
 };
}
