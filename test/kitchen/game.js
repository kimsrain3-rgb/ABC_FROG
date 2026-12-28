import {createAudio} from './audio.js?v=chef-b-3';
import {directionFor,makeGuide} from './guide.js';
import {makeFlatBite} from './flat-bite.js?v=spoon-1';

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
const lengths={wash:1460,peel:1210,cut:835,stir:965,serve:2800,place:310};
const initial=()=>({step:0,taps:0,food:false,tool:false,done:false,look:0,hint:false});
let s=initial(),anim='',elapsed=0,last=0,frame=0,drag=null,stage=null;
let serveTimer=0;
let started=false,muted=false,firstDraw=false;
const pointer=$('nudge');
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
 const d=currentDirection();
 $('line').textContent=d.line;
 coach.begin(d);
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
 const line=started?currentDirection().line:'Let’s cook!';
 $('line').textContent=line;
 $('say').setAttribute('aria-label',started?'Hear again. '+line:'Listen and play');
 $('prompt').textContent=prompt();
 $('begin').hidden=started;
 $('cards').hidden=!started||!key;$('actionRow').hidden=!started||!!key;
 $('cards').innerHTML=started&&key?cardKeys().map(k=>'<button class="item" data-item="'+k+'" aria-label="'+labels[k]+'">'+icon(k)+'<span>'+labels[k]+'</span></button>').join(''):'';
 const restartIcon='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 11a10 10 0 1 1-1 9M7 4v8h8"/></svg>';
 const waterIcon='<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 4Q9 28 10 39a20 18 0 1 0 40 0Q51 28 30 4Z" fill="#87e4fb" stroke="#245672" stroke-width="3"/><path d="M20 41q0 4 5 6" stroke="white" fill="none" stroke-linecap="round" stroke-width="5"/></svg>';
 $('action').innerHTML=s.done?restartIcon+'Cook again':(canAct?(s.step===0?waterIcon:icon(tool||'bowl'))+action:'');
 $('action').disabled=!!anim;
 $('play').disabled=!started||!canAct||!!anim;
 $('play').setAttribute('aria-label',canAct?action+' on the table':'Cooking table');
 $('track').innerHTML=steps.map((_,i)=>'<i class="'+(s.done||i<s.step?'done':i===s.step?'now':'')+'"></i>').join('')+'<span>'+(s.step+1)+' / 5</span>';
 $('track').setAttribute('aria-label','Step '+(s.step+1)+' of 5');
 $('book').dataset.step=!started?'start':s.done?'done':step()[0];
 $('book').dataset.taps=s.taps;
 guide();if(!stage||$('stage').hidden)flat();
}
let drawBite=null;
function flat(){
 const st=s.step,[,,food,tool]=step();
 if(st===4){
   drawBite??=makeFlatBite($('fallback'));
   drawBite(anim==='serve'?elapsed/lengths.serve:0,s.done);
   return;
 }
 drawBite=null;
 const dish=['sink','board','board','pot'][st];
 $('fallback').innerHTML='<div class="chef">'+CookArt.frog(s.done)+'</div><div class="flatDish">'+icon(dish)+'</div>'+
   (s.food?'<div class="flatVeg">'+CookArt[food](st===2?s.taps:s.taps>0)+'</div>':'')+
   (s.tool?'<div class="flatTool">'+icon(tool)+'</div>':'');
}
function fallback(){
 $('stage').hidden=true;$('fallback').hidden=false;$('book').dataset.render='svg';flat();if(!pointer.hidden)showHint();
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
 coach.clear();
 anim=kind;elapsed=0;last=performance.now();
 if(kind==='serve')watchServe();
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
}
function act(){
 if(!started||s.done||anim||target())return;
 const [verb,,,,count]=step();
 s.taps++;start(verb);audio.effect(verb);
 if(count>1){const n=nameCount[s.taps];audio.say(n.toLowerCase());feedback(n+'!')}
 else if(verb!=='serve')celebrate();
 paint();
}
function finish(){
 clearTimeout(serveTimer);
 anim='';elapsed=0;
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
 clearTimeout(serveTimer);
 cancelDrag();coach.clear();audio.stop({keepMusic:true});
 s=initial();anim='';elapsed=0;last=performance.now();
 $('pop').replaceChildren();$('stars').replaceChildren();paint();
 announce();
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
starters[0].innerHTML=icon('tomato');starters[1].innerHTML=icon('carrot');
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
$('again').addEventListener('click',()=>started?reset():begin());
$('sound').addEventListener('click',()=>{
 muted=!muted;audio.mute(muted);$('sound').classList.toggle('off',muted);
 $('sound').setAttribute('aria-label',muted?'Turn sound on':'Mute sound');$('say').disabled=muted;
 if(!muted)announce();
});
$('say').addEventListener('click',()=>{
 if(!started){begin();return}
 if(anim)return;
 audio.unlock();audio.stop({keepMusic:true});announce();
});
// Some visible windows receive just one animation frame per second. Advance
// the same clock if frames stall during the bite. A hidden app stays paused.
function watchServe(){
 clearTimeout(serveTimer);
 if(anim!=='serve'||!frame||document.hidden)return;
 const now=performance.now();
 const stalled=now-last>=100;
 if(stalled)advance(now);
 if(anim==='serve')serveTimer=setTimeout(watchServe,Math.max(16,110-(performance.now()-last)));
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
   if(anim==='serve'){
     // The taste sound belongs to the sip. Crossing once avoids replaying
     // it after a background pause, a slow frame, or an interrupted drag.
     const sip=lengths.serve*.65;
     if(before<sip&&elapsed>=sip)audio.effect('yum');
     if($('stage').hidden)drawBite?.(Math.min(1,elapsed/lengths.serve),false);
   }
   if(elapsed>=lengths[anim]){
     if(anim==='place'){
       anim='';elapsed=0;$('action').disabled=false;$('play').disabled=!!target();announce();
     }else finish();
   }
 }
 if(started&&!anim&&!s.done&&!drag)coach.update(Math.min(delta,200));
 if(stage&&!$('stage').hidden)stage.render(s,now/1000,anim,anim?elapsed/lengths[anim]:0);
 if(!firstDraw){firstDraw=true;$('loading')?.remove()}
}
function pause(){
 clearTimeout(serveTimer);
 cancelAnimationFrame(frame);frame=0;cancelDrag();coach.clear();audio.stop();
}
function resume(){
 if(frame||document.hidden)return;
 last=performance.now();frame=requestAnimationFrame(tick);
 if(anim==='serve')watchServe();
 if(started){
   audio.unlock();
   if(!s.done)announce();
 }
}
document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
window.addEventListener('pagehide',e=>{pause();if(!e.persisted)stage?.cleanup()});
window.addEventListener('pageshow',()=>{if(firstDraw)resume()});
try{
 const {makeStage}=await import('./stage.js?v=spoon-1');
 stage=makeStage($('stage'),fallback,()=>{$('stage').hidden=false;$('fallback').hidden=true;$('book').dataset.render='toon';if(!pointer.hidden)showHint()});
 stage.render(s,0,'',0);$('book').dataset.render='toon';
}catch(error){stage?.cleanup();stage=null;console.warn('3D kitchen unavailable',error);fallback()}
paint();resume();
