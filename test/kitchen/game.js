import {createAudio} from './audio.js?v=chef-b-3&gulp=1';
import {directionFor,makeGuide} from './guide.js?v=taste-1';
import {makeFlatBite} from './flat-bite.js?v=taste-1';
import {makeFlatPrep} from './flat-prep.js?v=taste-1';
import {cupIcon,makeDrops,showWord,makeFlatCup} from './sip.js?v=gulp-1';
import {drinkMs,gulpTimes,hicAt} from './drink.js?v=gulp-1';
import {tasteTimes} from './meal.js?v=taste-1';
import {letters} from './words.js?v=taste-1';

const $=id=>document.getElementById(id);
const audio=createAudio();
const steps=[
  ['wash','Wash the tomato!','tomato',null,1,'Wash!'],
  ['peel','Peel the onion!','onion','peeler',1,'Peel!'],
  ['cut','Cut the carrot twice!','carrot','knife',2,'Cut!'],
  ['stir','Stir three times!',null,'spoon',3,'Stir!'],
  ['serve','Give me the soup!',null,null,1,'Serve!']
];
const labels={tomato:'Tomato',onion:'Onion',carrot:'Carrot',peeler:'Peeler',knife:'Knife',spoon:'Spoon'};
const nameCount=['','One','Two','Three'];
const lengths={wash:3800,peel:4800,cut:1060,stir:965,serve:9600,place:310,fill:540,drink:drinkMs};
const initial=()=>({step:0,taps:0,food:false,tool:false,done:false,look:0,hint:false,sip:false,filled:0,drank:false});
const preview=location.hash==='#stir';
const menu=location.hash!=='#full'&&$('book').dataset.preview==='kitchen';
const welcome={...initial(),food:true};
let s=initial(),anim='',elapsed=0,last=0,frame=0,drag=null,stage=null;
if(preview)s.step=3;
let motionTimer=0,fillFrom=0,fillGoal=0,listenWait=0;
let started=false,muted=false,firstDraw=false;
const pointer=$('nudge');
const steam=$('steamWord');
const chip=$('listenWord'),ink=chip.querySelector('span');
const ingredient=$('listenFood');
ingredient.prepend(chip.firstElementChild.cloneNode(true));
const focusWord=()=>['tomato','peeler',s.taps?'cut':'knife',s.taps?'stir':'spoon','soup'][s.step];
function showLabel(key){
 chip.dataset.word=key;chip.setAttribute('aria-label','Listen to '+key);
 ink.className='';ink.innerHTML=letters(key);
}
function listen(key,first=true){
 const control=chip.hidden?ingredient:chip;
 if(!chip.hidden)showLabel(key);
 const label=control.querySelector('span');
 label.className='';
 audio.word(key,phoneme=>{
   if(control.hidden||control.dataset.word!==key)return;
   label.className=phoneme?'phoneme':'spoken';
 },first);
}
const drops=makeDrops($('slots'),$('drops'),pointer);
const coach=makeGuide(audio,showHint,hideHint);
const step=()=>steps[s.step];
const target=()=>s.done?null:(!s.food&&step()[2])||(!s.tool&&step()[3])||null;
const cardKeys=()=>target()===step()[2]?['tomato','onion','carrot']:['peeler','knife','spoon'];
const currentDirection=()=>directionFor(s,target(),$('stage').hidden);
function hideHint(){
 pointer.hidden=true;s.hint=false;
 document.querySelector('.item.focus')?.classList.remove('focus');
 s.look=0;
}
function showHint(){
 const {key,x,y}=currentDirection();
 s.hint=!key;
 const card=key?$('cards').querySelector('[data-item="'+key+'"]'):null;
 if(card){
   card.classList.add('focus');
   s.look=cardKeys().indexOf(key)-1;
 }else s.look=Math.max(-1,Math.min(1,(x-50)/25));
 (card||$('scene')).append(pointer);
 pointer.style.left=(key?53:x)+'%';
 pointer.style.top=(key?46:y)+'%';
 pointer.hidden=false;
}
function announce(){
 if(!started||anim||document.hidden)return;
 if(s.sip){audio.phonic('sip');return}
 const d=currentDirection();
 setLine(d.line);
 const stirring=s.step===3&&s.tool&&s.taps===0;
 if(stirring)showWord(steam,'stir');
 coach.begin(d,stirring?()=>{
   if(!steam.hidden&&s.step===3&&s.tool&&!s.taps)steam.classList.add('sound');
 }:null);
}
function setLine(line){
 $('line').innerHTML=letters(line);
}
function begin(){
 if(started)return;
 started=true;$('book').classList.remove('intro');
 audio.unlock();
 paint();announce();
}
function prompt(){
 const [, ,food,tool,count]=step();
 if(s.done)return 'You made veggie soup!';
 if(target())return target()===food?'Pick a vegetable':'Pick a tool';
 if(count>1)return (s.step===2?'Cuts':'Stirs')+'   '+s.taps+' / '+count;
 return ['Turn on the water','Take off the peel','','','Feed the frog'][s.step];
}
function icon(key){return CookArt[key]()}
function guide(){
 const m=$('marks');m.replaceChildren();
 if(s.done)return;
 if(s.step===2&&s.tool){
   const pos=s.taps-(anim==='cut'?1:0);
   if(pos<2){
     const cut=document.createElement('i');cut.className='cut'+(anim==='cut'?' flash':'');
     cut.style.cssText='left:'+(pos===0?63.6:48.2)+'%;top:76%';m.append(cut);
   }
 }
}
function paint(){
 const [,,,tool,,action]=step();
 const key=target(),canAct=!key&&!s.done;
 const playing=s.sip&&!s.drank;
 const line=s.sip?(s.drank?'sip!':anim==='drink'?'sip':'Listen!'):started?currentDirection().line:'Let’s cook!';
 setLine(line);
 $('say').setAttribute('aria-label',started?'Hear again. '+line:'Listen and play');
 const prep=anim==='wash'||anim==='peel',eating=anim==='serve';
 $('prompt').textContent=s.drank?'Good job!':eating?'Time to taste!':prep?(s.step?'Peel!':'Wash!'):prompt();
 $('begin').hidden=started;
 $('sipPreview').hidden=started||!menu;
 $('quickStir').hidden=started||!menu||preview;
 $('spelling').hidden=!playing;
 $('cards').hidden=!started||!key;$('actionRow').hidden=!started||!!key||playing;
 $('cupChoice').hidden=!s.done||playing;
 $('cards').innerHTML=started&&key?cardKeys().map(k=>'<button class="item" data-item="'+k+'" aria-label="'+labels[k]+'">'+icon(k)+'<span>'+letters(k)+'</span></button>').join(''):'';
 chip.hidden=!started||!canAct||eating;
 chip.disabled=muted||!!anim&&!prep;
 ingredient.hidden=!key||!s.food;
 if(!ingredient.hidden){
   const food=step()[2];
   ingredient.dataset.word=food;ingredient.setAttribute('aria-label','Listen to '+food);
   ingredient.querySelector('span').innerHTML=letters(food);
 }
 if(!chip.hidden)showLabel(focusWord());
 $('action').hidden=prep||eating;
 $('hearts').hidden=!eating;
 if(eating)for(const heart of $('hearts').children)heart.className='';
 $('actionRow').classList.toggle('working',prep);
 const restartIcon='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 11a10 10 0 1 1-1 9M7 4v8h8"/></svg>';
 const waterIcon='<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 4Q9 28 10 39a20 18 0 1 0 40 0Q51 28 30 4Z" fill="#87e4fb" stroke="#245672" stroke-width="3"/><path d="M20 41q0 4 5 6" stroke="white" fill="none" stroke-linecap="round" stroke-width="5"/></svg>';
 $('action').innerHTML=s.done?restartIcon+'Cook again':(canAct?(s.step===0?waterIcon:icon(tool||'bowl'))+action:'');
 $('action').disabled=!!anim;
 $('play').disabled=!started||!canAct||!!anim;
 $('play').setAttribute('aria-label',canAct?action+' on the table':'Cooking table');
 $('track').innerHTML=steps.map((_,i)=>'<i class="'+(s.done||i<s.step?'done':i===s.step?'now':'')+'"></i>').join('')+'<span>'+(s.step+1)+' / 5</span>';
 $('track').setAttribute('aria-label','Step '+(s.step+1)+' of 5');
 $('book').dataset.step=!started?'start':s.done?'done':step()[0];
 $('book').classList.toggle('bonus',playing);
 $('book').classList.toggle('finished',s.done&&!playing);
 $('book').dataset.taps=s.taps;
 if(!started&&preview)showWord(steam,'stir');
 else if(s.step===3&&s.tool&&s.taps===1&&anim==='stir')showWord(steam,'stir',true);
 else if(s.step===4&&!s.done&&!anim)showWord(steam,'soup');
 else showWord(steam,'');
 guide();if(!stage||$('stage').hidden)flat();
}
let drawBite=null,drawCup=null,drawPrep=null;
function flat(){
 const st=s.step,[,,food,tool]=step();
 if(anim==='wash'||anim==='peel'){
   drawPrep=makeFlatPrep($('fallback'),st);
   drawPrep(Math.min(1,elapsed/lengths[anim]));return;
 }
 drawPrep=null;
 if(s.sip){
   drawBite=null;
   drawCup??=makeFlatCup($('fallback'));
   drawCup(s.drank?1:anim==='drink'?elapsed/lengths.drink:0,s.filled);
   return;
 }
 drawCup=null;
 if(st===4){
   drawBite??=makeFlatBite($('fallback'));
   drawBite(anim==='serve'?elapsed/lengths.serve:0,s.done);
   return;
 }
 drawBite=null;
 const dish=['sink','board','board','pot'][st];
 $('fallback').innerHTML='<div class="chef">'+CookArt.frog(s.done)+'</div><div class="flatDish">'+icon(dish)+'</div>'+
   (s.food||!started&&st===0?'<div class="flatVeg">'+CookArt[food](st===2?s.taps:s.taps>0)+'</div>':'')+
   (s.tool?'<div class="flatTool">'+icon(tool)+'</div>':'');
}
function fallback(){
 $('stage').hidden=true;$('fallback').hidden=false;$('book').dataset.render='svg';flat();if(!s.sip&&!pointer.hidden)showHint();
}
function celebrate(big=false){
 $('stars').innerHTML=Array.from({length:big?14:6},(_,i)=>{
  const angle=i*2.4,r=22+i%3*7;
  return '<i style="left:'+(46+Math.cos(angle)*r)+'%;top:'+(big?39:69+4*Math.sin(angle))+'%;--delay:'+(i*.04)+'s;--x:'+Math.sin(angle)*11+'cqw">'+(big&&i%2?'♥':'✦')+'</i>';
 }).join('');
}
function feedback(text){
 $('pop').replaceChildren();const b=document.createElement('b');b.textContent=text;$('pop').append(b);
}
function start(kind){
 coach.clear();audio.clearWord();
 anim=kind;elapsed=0;listenWait=0;last=performance.now();
 watchMotion();
 $('action').disabled=true;$('play').disabled=true;
}
function place(key){
 if(!started||(anim&&anim!=='place')||s.done||!target())return;
 if(key!==target()){
   if(anim==='place'){anim='';elapsed=0;announce()}
   coach.missed();
   return;
 }
 if(key===step()[2])s.food=true;else s.tool=true;
 audio.effect('place');
 // The next tool is immediately available even while the vegetable settles.
 start('place');paint();
 if(['onion','carrot','knife','spoon'].includes(key))listen(key);
}
function act(){
 if(!started||s.done||anim||target())return;
 const [verb,,,,count]=step();
 s.taps++;start(verb);
 if(verb!=='peel')audio.effect(verb);
 if(count>1){const n=nameCount[s.taps];audio.say(n.toLowerCase());feedback(n+'!')}
 paint();
 if(verb==='wash'||verb==='peel')listen(focusWord());
}
function finish(){
 clearTimeout(motionTimer);
 audio.clearWord();
 const ended=anim;
 anim='';elapsed=0;
 if(ended==='fill'){
   $('splash').replaceChildren();
   if(s.filled===3){$('drops').hidden=true;start('drink');paint()}
   return;
 }
 if(ended==='drink'){
   s.drank=true;celebrate(true);paint();return;
 }
 if(s.taps===step()[4]){
   if(s.step===4){
     s.done=true;celebrate(true);
   }else{
     s={...initial(),step:s.step+1};
   }
 }
 paint();announce();
}
function reset(){
 clearTimeout(motionTimer);
 cancelDrag();coach.clear();audio.stop({keepMusic:true});
 drops.clearHint();$('splash').replaceChildren();
 s=initial();anim='';elapsed=0;last=performance.now();
 $('pop').replaceChildren();$('stars').replaceChildren();paint();
 announce();
}
function playSip(){
 if(anim||started&&!s.done||s.sip&&!s.drank)return;
 started=true;area.classList.remove('intro');
 cancelDrag();coach.clear();audio.stop({keepMusic:true});audio.unlock();
 $('stars').replaceChildren();$('pop').replaceChildren();$('splash').replaceChildren();
 s={...initial(),step:4,done:true,sip:true};
 drops.open();paint();announce();
}
function pickDrop(btn){
 if(!s.sip||s.drank||(anim&&anim!=='fill'))return;
 const choice=drops.choose(btn);if(!choice)return;
 if(!choice.correct){audio.phonic(choice.letter);return}
 const from=btn.getBoundingClientRect(),scene=$('scene').getBoundingClientRect();
 const bead=document.createElement('i');
 bead.style.setProperty('--dx',from.left+from.width/2-scene.left-scene.width/2+'px');
 bead.style.setProperty('--dy',from.top+from.height/2-scene.top-scene.height*.63+'px');
 // One bead per accepted letter, at most three. Let the next tap raise
 // the water from its current height even while a bead is still falling.
 $('splash').append(bead);
 fillFrom=s.filled;fillGoal=choice.count;start('fill');
 audio.effect('drop');audio.phonic(choice.letter,true);
 if(choice.last)audio.phonic('sip',true);
}
function cancelDrag(){
 drag=null;s.look=0;$('ghost').hidden=true;$('scene').classList.remove('drop');
}
function inside(r,x,y){return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom}
const area=$('book');
if(/^ko\b/i.test(navigator.language)){
 $('voice-note').lang='ko';$('voice-note').textContent='AI로 만든 영어 음성입니다';
}
const starters=document.querySelectorAll('.starter-food');
starters[0].innerHTML=icon(preview?'spoon':'tomato');starters[1].innerHTML=icon('carrot');
area.classList.toggle('taster',menu);
area.classList.toggle('recipes',menu&&!preview);
$('quickStir').innerHTML=icon('pot')+icon('spoon');
$('quickStir').addEventListener('click',()=>{s.step=3;begin()});
for(const btn of [ingredient,chip])btn.addEventListener('click',()=>{
 if(muted||btn.hidden)return;
 audio.unlock();audio.stop({keepMusic:true});listen(btn.dataset.word);
});
const sipButton=cupIcon()+'<span><em>s</em>ip</span>';
$('cupChoice').innerHTML=$('sipPreview').innerHTML=sipButton;
$('cupChoice').addEventListener('click',playSip);
$('sipPreview').addEventListener('click',playSip);
$('drops').addEventListener('click',e=>pickDrop(e.target.closest('button')));
$('begin').addEventListener('click',begin);
$('scene').addEventListener('click',e=>{
 if(e.target.closest('button'))return;
 if(!started)begin();
 else if(!anim&&!s.done)coach.missed();
});
area.addEventListener('pointerdown',e=>{
 if(!started||!e.isPrimary||e.button!==0||drag)return;
 // A mobile browser may require a fresh tap after returning from the background.
 if(!muted)audio.unlock();
 if(s.done)return;
 if(anim&&!(anim==='place'&&target()))return;
 const tile=e.target.closest('[data-item]'),surface=e.target.closest('#play');
 if(!tile&&!surface)return;
 const key=tile?.dataset.item||'';
 drag={id:e.pointerId,key,x:e.clientX,y:e.clientY,moved:false};
 if(key)$('ghost').innerHTML=icon(key);
 area.setPointerCapture(e.pointerId);
});
area.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
 drag.moved=true;
 const r=$('play').getBoundingClientRect();s.look=Math.max(-1,Math.min(1,2*(e.clientX-r.left)/r.width-1));
 if(!drag.key)return;
 const g=$('ghost');g.hidden=false;g.style.left=e.clientX+'px';g.style.top=e.clientY+'px';
 $('scene').classList.toggle('drop',inside(r,e.clientX,e.clientY));
});
area.addEventListener('pointerup',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag,r=$('play').getBoundingClientRect();cancelDrag();
 const hit=inside(r,e.clientX,e.clientY);
 if(d.key){if(!d.moved||hit)place(d.key);else coach.missed();return}
 if(hit){
   if(s.step===2&&d.moved){
     const tx=r.left+r.width*(s.taps ? .482 : .636);
     if(Math.min(d.x,e.clientX)>tx+35||Math.max(d.x,e.clientX)<tx-35){coach.missed();return}
   }
   act();
 }
});
for(const event of ['pointercancel','lostpointercapture'])area.addEventListener(event,e=>{if(drag?.id===e.pointerId)cancelDrag()});
$('cards').addEventListener('click',e=>{const tile=e.target.closest('[data-item]');if(tile&&e.detail===0)place(tile.dataset.item)});
$('play').addEventListener('click',e=>{if(e.detail===0)act()});
$('action').addEventListener('click',()=>{if(s.done)reset();else act()});
$('again').addEventListener('click',()=>{
 if(started){reset();return}
 s=initial();begin();
});
$('sound').addEventListener('click',()=>{
 muted=!muted;audio.mute(muted);$('sound').classList.toggle('off',muted);
 ingredient.disabled=muted;
 chip.disabled=muted||!!anim&&!['wash','peel'].includes(anim);
 $('sound').setAttribute('aria-label',muted?'Turn sound on':'Mute sound');$('say').disabled=muted;
 if(!muted)announce();
});
$('say').addEventListener('click',()=>{
 if(!started){begin();return}
 if(anim)return;
 audio.unlock();audio.stop({keepMusic:true});announce();
});
// A visible browser can throttle frame callbacks. Keep each discrete cooking
// action on the same clock, and never tick a hidden game.
function watchMotion(){
 clearTimeout(motionTimer);
 if(!anim||!frame||document.hidden)return;
 const now=performance.now(),kind=anim;
 if(now-last>=100)advance(now);
 if(anim===kind)motionTimer=setTimeout(watchMotion,Math.max(16,110-(performance.now()-last)));
}
function tick(now){
 frame=requestAnimationFrame(tick);
 advance(now);
}
function advance(now){
 const delta=Math.max(0,now-last);
 if(delta<(anim?16:48))return;
 last=now;
 if(anim){
   const before=elapsed;
   elapsed+=Math.min(delta,140);
   const crossed=at=>before<at&&elapsed>=at;
   if(anim==='wash'||anim==='peel'){
     if($('stage').hidden)drawPrep?.(Math.min(1,elapsed/lengths[anim]));
     if(anim==='wash'){
       if(crossed(1690))audio.effect('wash');
       if(crossed(2290))listen('wash',false);
     }else{
       if(crossed(384)||crossed(1728)||crossed(3072))audio.effect('peel');
       if(crossed(1980))listen('peel',false);
       if(crossed(3420))listen('onion',false);
     }
     if(crossed(lengths[anim]-580))celebrate();
   }
   if(anim==='fill'){
     const progress=Math.min(1,elapsed/lengths.fill);
     s.filled=progress===1?fillGoal:fillFrom+(fillGoal-fillFrom)*Math.max(0,(progress-.42)/.58);
     if($('stage').hidden)drawCup?.(0,s.filled);
   }
   if(anim==='drink'){
     // After fast taps, hold the cup below the mouth for the final phonemes.
     if(before<=1100&&elapsed>1100&&!audio.idle()&&listenWait<2800){
       const hold=Math.min(elapsed-1100,2800-listenWait);
       listenWait+=hold;elapsed-=hold;
     }
     for(let n=0;n<gulpTimes.length;n++){
       if(crossed(gulpTimes[n]))audio.effect('gulp',n);
     }
     if(crossed(hicAt)){audio.effect('hic');feedback('Hic!')}
     if($('stage').hidden)drawCup?.(Math.min(1,elapsed/drinkMs),s.filled);
   }
   if(anim==='serve'){
     for(let n=0;n<tasteTimes.length;n++){
       if(!crossed(tasteTimes[n]*lengths.serve))continue;
       audio.effect('yum');$('hearts').children[n].className='full';
       const reaction=['Mmm!','Yum!','Yummy!'][n];
       $('line').textContent=reaction;$('say').setAttribute('aria-label',reaction);
     }
     if($('stage').hidden)drawBite?.(Math.min(1,elapsed/lengths.serve),false);
   }
   if(elapsed>=lengths[anim]){
     if(anim==='place'){
       anim='';elapsed=0;$('action').disabled=false;chip.disabled=muted;$('play').disabled=!!target();announce();
     }else finish();
   }
 }
 if(started&&!anim&&!s.done&&!drag)coach.update(Math.min(delta,200));
 if(s.sip&&!s.drank&&!anim)drops.update(delta);
 if(stage&&!$('stage').hidden)stage.render(!started&&!preview?welcome:s,now/1000,anim,anim?elapsed/lengths[anim]:0);
 if(!firstDraw){firstDraw=true;$('loading')?.remove()}
}
function pause(){
 clearTimeout(motionTimer);
 cancelAnimationFrame(frame);frame=0;cancelDrag();coach.clear();audio.stop();
}
function resume(){
 if(frame||document.hidden)return;
 last=performance.now();frame=requestAnimationFrame(tick);
 if(anim)watchMotion();
 if(started){
   audio.unlock();
   if(!s.done||s.sip&&!s.drank)announce();
 }
}
document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
window.addEventListener('pagehide',e=>{pause();if(!e.persisted)stage?.cleanup()});
window.addEventListener('pageshow',()=>{if(firstDraw)resume()});
try{
 const {makeStage}=await import('./stage.js?v=gulp-1');
 stage=makeStage($('stage'),fallback,()=>{$('stage').hidden=false;$('fallback').hidden=true;$('book').dataset.render='toon';if(!s.sip&&!pointer.hidden)showHint()});
 stage.render(preview?s:welcome,0,'',0);$('book').dataset.render='toon';
}catch(error){stage?.cleanup();stage=null;console.warn('3D kitchen unavailable',error);fallback()}
paint();resume();
