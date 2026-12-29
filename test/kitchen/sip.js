import {drinkAt} from './drink.js?v=gulp-1';

// A single optional word after the meal. The board remembers only this round.
const word='sip';
export function mixDrops(last='',random=Math.random){
 const letters=[...word,'t'];
 for(let n=letters.length-1;n>0;n--){
   const j=Math.floor(random()*(n+1));
   [letters[n],letters[j]]=[letters[j],letters[n]];
 }
 if(letters.join('')===last)letters.push(letters.shift());
 return letters.join('');
}

// Used on the bonus button and by the fallback if WebGL is unavailable.
export function cupIcon(animate=false){
 const body='M9 29Q14 91 22 99C35 111 71 110 83 99Q91 84 95 29Z';
 return `<svg viewBox="0 0 120 118" aria-hidden="true" stroke-linejoin="round" stroke="#613920" stroke-width="4">
  <path d="M83 41C127 21 126 94 79 89" fill="none" stroke-width="18"/>
  <path d="M83 41C127 21 126 94 79 89" fill="none" stroke="#ff9d38" stroke-width="10"/>
  <path d="${body}" fill="${animate?'#d9f8ff':'#62cedf'}"/>
  ${animate?`<clipPath id="water-mask"><path d="${body}"/></clipPath>
  <g clip-path="url(#water-mask)" stroke="none"><path class="level" fill="#62cedf" d="M-30 35Q-10 39 10 35T50 35T90 35T130 35V145H-30Z"/></g>
  <path d="${body}" fill="none"/>`:''}
  <path d="M21 93Q44 104 84 91" fill="none" stroke="#2d99b2" stroke-width="7"/>
  <ellipse cx="52" cy="29" rx="44" ry="13" fill="#fff7cc"/>
  <ellipse class="water" cx="52" cy="29" rx="36" ry="8" fill="#58cbef" stroke="#288eae" stroke-width="2"/>
  <path d="M20 49l3 22M33 26l10-1" fill="none" stroke="#fffbea" stroke-linecap="round" stroke-width="6"/>
  ${animate?'':`<path d="M53 60C39 43 23 66 53 83C83 66 67 43 53 60" fill="#ff7454" stroke-width="2.5"/>
  <g stroke="#337e9c" stroke-width="2" fill="#cdf7ff"><circle cx="88" cy="10" r="6"/><circle cx="105" cy="22" r="4"/></g>`}
 </svg>`;
}

export function makeDrops(slots,root,pointer){
 let order='',count=0,wait=0;
 const next=()=>root.querySelector('[data-letter="'+word[count]+'"]');
 function clearHint(){
   if(root.contains(pointer))pointer.hidden=true;
   root.querySelector('.hint')?.classList.remove('hint');
 }
 function hint(){
   const btn=next();if(!btn)return;
   btn.classList.remove('wiggle');btn.classList.add('hint');btn.append(pointer);
   pointer.style.left='77%';pointer.style.top='55%';pointer.hidden=false;
 }
 function open(){
   clearHint();count=0;wait=0;
   order=mixDrops(order);
   root.hidden=false;
   slots.innerHTML='<span></span>'.repeat(word.length);
   root.innerHTML=[...order].map(c=>'<button aria-label="'+c+'" data-letter="'+c+'"><b>'+c+'</b></button>').join('');
 }
 function choose(btn){
   if(!btn||btn.disabled||!root.contains(btn)||count===word.length)return;
   const letter=btn.dataset.letter;
   clearHint();
   if(letter!==word[count]){
     btn.classList.remove('wiggle');void btn.offsetWidth;btn.classList.add('wiggle');
     wait=3200;
     return {letter,correct:false};
   }
   wait=0;
   const slot=slots.children[count++];
   slot.textContent=letter;slot.classList.add('wet');
   btn.disabled=true;
   if(count===word.length){
     for(const other of root.children)other.disabled=true;
   }
   return {letter,correct:true,count,last:count===word.length};
 }
 function update(ms){
   if(wait<3800&&(wait+=ms)>=3800)hint();
 }
 return {open,choose,update,clearHint};
}

// Keep the word in reach of the child's gaze, without creating a new hit target.
export function showWord(root,word,drift=false){
 if(!word){root.hidden=true;root.replaceChildren();return}
 root.className=drift?'drift':'';
 root.hidden=false;
 root.innerHTML='<b>'+word[0]+'</b><span>'+word.slice(1)+'</span>';
}

export function makeFlatCup(root){
 const awake=CookArt.frog(false);
 const smile=CookArt.frog(true).replace('</svg>',`<path d="M28 38h20M75 38h20" stroke="#73c761" stroke-width="20"/>
   <path d="M31 41q7-10 14 0M78 41q7-10 14 0" fill="none" stroke="#253c2a" stroke-width="4" stroke-linecap="round"/></svg>`);
 root.innerHTML='<div class="chef">'+awake+'</div><div class="glass">'+cupIcon(true)+'</div>';
 const chef=root.querySelector('.chef'),glass=root.querySelector('.glass');
 const water=glass.querySelector('.water'),surface=glass.querySelector('.level');
 glass.style.transformOrigin='43% 25%'; // Pivot around the rim at the mouth.
 let happy=false;
 return (p,level)=>{
   const {lift,tip,swallowed,close,puff,gulp,cheer,hiccup}=drinkAt(p);
   const joy=Math.max(close,cheer)>.65;
   if(happy!==joy){happy=joy;chef.innerHTML=happy?smile:awake}
   chef.style.transform=`translateY(${-hiccup*11-gulp*3}%) rotate(${-hiccup*6}deg) scaleX(${1+.06*puff})`;
   const angle=tip*(26+6*swallowed);
   glass.style.transform=`translate(${5*lift}%,${-80*lift-2.5*gulp}%) scale(${1-lift*.36}) rotate(${-angle}deg)`;
   const fill=Math.max(0,level-swallowed)/3;
   // Counter-rotate the water inside the clipped glass, easing out near empty.
   surface.setAttribute('transform',`translate(0 ${74*(1-fill)}) rotate(${angle*Math.min(1,fill*6)} 52 35)`);
   water.style.opacity=Math.max(0,5*fill-4);
   glass.style.setProperty('--level',fill);
 };
}
