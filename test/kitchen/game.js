import {createAudio} from './audio.js';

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
const lengths={wash:1460,peel:1210,cut:835,stir:965,serve:1510,place:310};
const initial=()=>({step:0,taps:0,food:false,tool:false,done:false,look:0});
let s=initial(),anim='',elapsed=0,last=0,frame=0,drag=null,stage=null;
let voices=false,muted=false,reminder=0,firstDraw=false;
const step=()=>steps[s.step];
const target=()=>s.done?null:(!s.food&&step()[2])||(!s.tool&&step()[3])||null;
const cardKeys=()=>target()===step()[2]?['tomato','onion','carrot']:['peeler','knife','spoon'];
function wake(){
 if(voices)return;
 voices=true;if(!muted)audio.unlock();if(!muted)audio.say(s.done?'yummy':step()[0]);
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
 const [verb,text,food,tool,count,action]=step();
 const key=target(),canAct=!key&&!s.done;
 $('line').textContent=s.done?'Yummy! Thank you!':text;
 $('say').setAttribute('aria-label','Hear again. '+$('line').textContent);
 $('prompt').textContent=prompt();
 $('cards').hidden=!key;$('actionRow').hidden=!!key;
 $('cards').innerHTML=key?cardKeys().map(k=>'<button class="item'+(k===key?' focus':'')+'" data-item="'+k+'" aria-label="'+labels[k]+'">'+icon(k)+'<span>'+labels[k]+'</span></button>').join(''):'';
 $('action').innerHTML=s.done?'Cook again':(canAct?icon(tool||food||'bowl')+action:'');
 $('action').disabled=!!anim;
 $('play').disabled=!canAct||!!anim;
 $('play').setAttribute('aria-label',canAct?action+' on the table':'Cooking table');
 $('track').innerHTML=steps.map((_,i)=>'<i class="'+(s.done||i<s.step?'done':i===s.step?'now':'')+'"></i>').join('')+'<span>'+(s.step+1)+' / 5</span>';
 $('track').setAttribute('aria-label','Step '+(s.step+1)+' of 5');
 $('book').dataset.step=s.done?'done':verb;
 $('book').dataset.taps=s.taps;
 guide();if(!stage||$('stage').hidden)flat();
}
function flat(){
 const st=s.step,[,,food,tool]=step();
 const dish=['sink','board','board','pot','bowl'][st];
 $('fallback').innerHTML='<div class="chef">'+CookArt.frog(s.done)+'</div><div class="flatDish">'+icon(dish)+'</div>'+
   (s.food?'<div class="flatVeg">'+CookArt[food](st===2?s.taps:s.taps>0)+'</div>':'')+
   (s.tool?'<div class="flatTool">'+icon(tool)+'</div>':'');
}
function fallback(){
 $('stage').hidden=true;$('fallback').hidden=false;$('book').dataset.render='svg';flat();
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
 anim=kind;elapsed=0;last=performance.now();
 $('action').disabled=true;$('play').disabled=true;
}
function place(key){
 if((anim&&anim!=='place')||s.done||!target())return;
 wake();
 if(key!==target()){
   const el=$('cards').querySelector('[data-item="'+key+'"]');
   el.classList.remove('wiggle');void el.offsetWidth;el.classList.add('wiggle');
   $('prompt').textContent='Try the '+target()+'!';
   clearTimeout(reminder);reminder=setTimeout(()=>{$('prompt').textContent=prompt()},1350);
   return;
 }
 if(key===step()[2])s.food=true;else s.tool=true;
 audio.effect('place');
 // The next tool is immediately available even while the vegetable settles.
 start('place');paint();
 if(!target()&&s.step===2)audio.say('cutNow');
}
function act(){
 if(s.done||anim||target())return;
 wake();
 const [verb,,,,count]=step();
 s.taps++;start(verb);audio.effect(verb);
 if(count>1){const n=nameCount[s.taps];audio.say(n.toLowerCase());feedback(n+'!')}
 else if(verb!=='serve')celebrate();
 paint();
}
function finish(){
 anim='';elapsed=0;
 if(s.taps===step()[4]){
   if(s.step===4){
     s.done=true;celebrate(true);audio.effect('yum');audio.say('yummy');
   }else{
     s={...initial(),step:s.step+1};
     if(voices)audio.say(step()[0]);
   }
 }
 paint();
}
function reset(){
 cancelDrag();clearTimeout(reminder);audio.stop();
 s=initial();anim='';elapsed=0;last=performance.now();
 $('pop').replaceChildren();$('stars').replaceChildren();paint();
 if(voices)audio.say('wash');
}
function cancelDrag(){
 drag=null;s.look=0;$('ghost').hidden=true;$('scene').classList.remove('drop');
}
function inside(r,x,y){return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom}
const area=$('book');
area.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||drag||s.done)return;
 if(anim&&!(anim==='place'&&target()))return;
 const tile=e.target.closest('[data-item]'),surface=e.target.closest('#play');
 if(!tile&&!surface)return;
 wake();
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
 if(d.key){if(!d.moved||hit)place(d.key);return}
 if(hit){
   if(s.step===2&&d.moved){
     const tx=r.left+r.width*(s.taps ? .482 : .636);
     if(Math.min(d.x,e.clientX)>tx+35||Math.max(d.x,e.clientX)<tx-35)return;
   }
   act();
 }
});
for(const event of ['pointercancel','lostpointercapture'])area.addEventListener(event,e=>{if(drag?.id===e.pointerId)cancelDrag()});
$('cards').addEventListener('click',e=>{const tile=e.target.closest('[data-item]');if(tile&&e.detail===0)place(tile.dataset.item)});
$('play').addEventListener('click',e=>{if(e.detail===0)act()});
$('action').addEventListener('click',()=>{if(s.done)reset();else act()});
$('again').addEventListener('click',reset);
$('sound').addEventListener('click',()=>{
 muted=!muted;audio.mute(muted);$('sound').classList.toggle('off',muted);
 $('sound').setAttribute('aria-label',muted?'Turn sound on':'Mute sound');$('say').disabled=muted;
 if(!muted){voices=true;audio.unlock();audio.say(s.done?'yummy':step()[0])}
});
$('say').addEventListener('click',()=>{voices=true;audio.unlock();audio.stop();audio.say(s.done?'yummy':step()[0])});
function tick(now){
 frame=requestAnimationFrame(tick);
 const delta=Math.max(0,now-last);
 if(delta<(anim?16:48))return;
 last=now;
 if(anim){
   elapsed+=Math.min(delta,140);
   if(elapsed>=lengths[anim]){
     if(anim==='place'){
       anim='';elapsed=0;$('action').disabled=false;$('play').disabled=!!target();
     }else finish();
   }
 }
 if(stage&&!$('stage').hidden)stage.render(s,now/1000,anim,anim?elapsed/lengths[anim]:0);
 if(!firstDraw){firstDraw=true;$('loading')?.remove()}
}
function pause(){
 cancelAnimationFrame(frame);frame=0;cancelDrag();audio.stop();
}
function resume(){if(!frame&&!document.hidden){last=performance.now();frame=requestAnimationFrame(tick)}}
document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
window.addEventListener('pagehide',e=>{pause();if(!e.persisted)stage?.cleanup()});
window.addEventListener('pageshow',()=>{if(firstDraw)resume()});
try{
 const {makeStage}=await import('./stage.js');
 stage=makeStage($('stage'),fallback,()=>{$('stage').hidden=false;$('fallback').hidden=true;$('book').dataset.render='toon'});
 stage.render(s,0,'',0);$('book').dataset.render='toon';
}catch(error){stage?.cleanup();stage=null;console.warn('3D kitchen unavailable',error);fallback()}
paint();resume();
