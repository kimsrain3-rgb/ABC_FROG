// Run with node docs/kitchen/check-guide.mjs. No browser, devices or network.
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {makeGuide,directionFor} from '../../test/kitchen/guide.js';
import {createAudio} from '../../test/kitchen/audio.js';
import {clipUrl} from '../../test/kitchen/recordings.js';
import {words,sounds,letters} from '../../test/kitchen/words.js';

// Six choices and eight actions, including the final bowl.
const recipe=[
  ['tomato','faucet'],['onion','peeler','onion'],['carrot','knife','line','line'],
  ['spoon','soup','soup','soup'],['bowl']
];
const choices=[1,2,2,1,0], directions=[];
recipe.forEach((row,step)=>row.forEach((item,i)=>{
  const key=i<choices[step]?item:null;
  const state={step,taps:Math.max(0,i-choices[step])};
  for(const flat of [false,true]){
    const d=directionFor(state,key,flat);
    assert.ok(d.line && d.hint.includes(item));
    if(key)assert.equal(d.key,key);
    else assert.ok(d.x>0 && d.x<100 && d.y>48 && d.y<100);
    if(!flat)directions.push(d);
  }
}));
assert.equal(directions.length,14);
assert.ok(directions[7].x>directions[8].x);
const [tomato,faucet]=directions;
const done=directionFor({step:4,taps:1,done:true},null);
assert.deepEqual(done,{line:'Yummy! Thank you!'});
const phrases=new Set([...directions.flatMap(d=>[d.line,d.hint]),done.line,'One.','Two.','Three.']);
assert.equal(phrases.size,27);
for(const text of phrases)assert.ok(clipUrl(text),text);

const cues=[],shown=[];
let visible=false;
const show=d=>{shown.push(d);visible=true},hide=()=>{visible=false};
const guide=makeGuide({idle:()=>true,clearCue(){},cue:(...args)=>cues.push(args)},show,hide);
guide.begin(tomato);
guide.update(3599);assert.equal(visible,false);
guide.update(1);assert.deepEqual(shown,[tomato]);
guide.update(7599);assert.equal(shown.length,1);
guide.update(1);guide.update(60000);assert.equal(shown.length,2);
assert.deepEqual(cues,[[tomato.line],[tomato.hint,{ding:true}],[tomato.hint,{ding:true}]]);
guide.begin(faucet);guide.missed();guide.missed();
assert.equal(cues.length,5);assert.equal(shown.at(-1),faucet);
guide.clear();guide.update(60000);assert.equal(visible,false);
guide.begin(done);guide.update(60000);guide.missed();
assert.equal(cues.length,6);assert.deepEqual(cues.at(-1),[done.line]);

// Drive the real audio queue with a virtual clock and fake playback callbacks.
let now=0,id=0;
const timers=new Map(),events=[];
const original={setTimeout,clearTimeout,now:Date.now,fetch:globalThis.fetch};
globalThis.fetch=()=>{throw Error('Network disabled in this test')};
globalThis.setTimeout=(fn,ms)=>{timers.set(++id,{fn,at:now+ms});return id};
globalThis.clearTimeout=k=>timers.delete(k);
Date.now=()=>now;
function drain(){
  for(let n=0;n<100;n++){
    if(!timers.size)return;
    const [k,t]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];
    timers.delete(k);now=t.at;t.fn();
  }
  assert.fail('Audio timers did not settle');
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));
async function settle(){
  // Flush already resolved fetch/decode promises before each virtual deadline.
  for(let n=0;n<100;n++){
    await flush();
    if(!timers.size)return;
    const [k,t]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0];
    timers.delete(k);now=t.at;t.fn();
  }
  assert.fail('Clip timers did not settle');
}
class MockAudio {
  sampleRate=24000; state='running';
  createBuffer(_,n,rate){
    const samples=new Float32Array(n);
    return {samples,duration:n/rate,getChannelData:()=>samples};
  }
  createBufferSource(){
    return {connect(){},disconnect(){},stop(){clearTimeout(this.timer)},start(){
      events.push(this.buffer);
      this.timer=setTimeout(()=>this.onended?.(),this.buffer.duration*1000);
    }};
  }
}
globalThis.window={AudioContext:MockAudio,SpeechSynthesisUtterance:class{constructor(text){this.text=text}},
  speechSynthesis:{speak(u){events.push(u.text);this.timer=setTimeout(()=>u.onend?.(),300)},cancel(){clearTimeout(this.timer)}}};
globalThis.CookVoice={lines:{one:{text:'One.'},two:{text:'Two.'},three:{text:'Three.'}}};
try {
  const audio=createAudio();audio.unlock();
  audio.cue(tomato.hint,{ding:true});assert.ok(!audio.idle());drain();
  assert.equal(events.length,2);assert.equal(events[1],tomato.hint);
  const {samples}=events[0];
  assert.ok(samples.some(n=>n>.05));
  assert.deepEqual(samples.slice(0,4800),samples.slice(4800,9600));
  events.length=0;
  audio.say('one');audio.say('two');audio.say('three');audio.cue('old',{ding:true});
  audio.cue(faucet.line);drain();
  assert.deepEqual(events,['One.','Two.','Three.',faucet.line]);
  audio.cue('stale',{ding:true});audio.clearCue();drain();
  assert.ok(audio.idle());assert.equal(events.length,5);
  // Some devices enumerate the Korean system voice before English.
  const heard=[];
  const english={lang:'en-US',localService:true}, other={lang:'en-GB',localService:true};
  window.speechSynthesis.getVoices=()=>[{lang:'ko-KR',localService:true},other,{lang:'en-US'},english];
  window.speechSynthesis.speak=u=>{heard.push(u);window.speechSynthesis.timer=setTimeout(()=>u.onend?.(),350)};
  audio.cue(tomato.line);audio.cue(tomato.hint,{ding:true});audio.clearCue();audio.cue(faucet.line);drain();
  assert.deepEqual(heard.map(u=>u.text),[tomato.line,faucet.line]);
  assert.ok(heard.every(u=>u.lang==='en-US'&&u.voice===english));
  window.speechSynthesis.getVoices=()=>[other];
  audio.cue(done.line);drain();assert.equal(heard.at(-1).voice,other);
  const phone=window;
  audio.mute(true);window={};
  for(const a of [audio,createAudio()]){
    a.unlock();const silent=makeGuide(a,show,hide);
    silent.begin(tomato);silent.update(3600);drain();
    assert.ok(visible && a.idle());assert.equal(events.length,5);
  }

  // Only stub responses are used, never a request to the public test server.
  const requests=[];
  const response=url=>({ok:true,arrayBuffer:async()=>new TextEncoder().encode(url).buffer});
  const clip=data=>({url:new TextDecoder().decode(data),duration:.75,length:18000,numberOfChannels:1});
  const success=async url=>{requests.push(url);return response(url)};
  class ClipAudio extends MockAudio { async decodeAudioData(data){return clip(data)} }

  // Model the music element separately from the short, decoded voice clips.
  const tracks=[],levels=[],rates=[];
  class Track {
    paused=true; plays=0; volume=1;
    constructor(src){this.src=src;tracks.push(this)}
    play(){this.paused=false;this.plays++;return Promise.resolve()}
    pause(){this.paused=true}
  }
  class MusicContext extends ClipAudio {
    get currentTime(){return now/1000}
    createBufferSource(){
      const source=super.createBufferSource(),start=source.start;
      source.playbackRate={value:1};
      source.start=function(...args){
        rates.push(this.playbackRate.value);start.apply(this,args);
      };
      return source;
    }
    createMediaElementSource(track){
      return {connect(node){track.level=node.gain;return node}};
    }
    createGain(){
      return {connect(){},gain:{
        value:1,cancelScheduledValues(){},setTargetAtTime(v){levels.push(v);this.value=v}
      }};
    }
  }
  window={...phone,Audio:Track,AudioContext:MusicContext};
  globalThis.fetch=async url=>response(url);
  const kitchen=createAudio();
  kitchen.mute(true);kitchen.mute(false);
  assert.equal(tracks.length,0,'no music before Play');
  kitchen.unlock();kitchen.unlock();
  assert.equal(tracks.length,1,'first Play creates a single music element');
  const [bgm]=tracks;
  assert.equal(bgm.src,'../assets/game/sounds/bgm.mp3?v=20260827');
  assert.ok(bgm.loop && !bgm.paused && kitchen.idle());
  assert.equal(bgm.plays,1);
  assert.ok(bgm.level,'route the loop through Web Audio where available');
  const normal=bgm.level.value;
  assert.ok(normal>0 && normal<=.25);
  levels.length=0;
  kitchen.cue(tomato.line);kitchen.say('one');kitchen.say('two');await flush();
  assert.equal(events.pop().url,clipUrl(tomato.line));
  assert.ok(bgm.level.value>0 && bgm.level.value<normal);
  await settle();assert.equal(bgm.level.value,normal);
  assert.ok(levels.slice(0,-1).every(level=>level<normal),'no volume surge between counts');
  globalThis.fetch=async()=>({ok:false});
  kitchen.cue(faucet.line);await flush();
  assert.equal(heard.at(-1).text,faucet.line);
  assert.ok(bgm.level.value<normal);
  await settle();assert.equal(bgm.level.value,normal);
  kitchen.cue(tomato.line);kitchen.stop({keepMusic:true});await settle();
  assert.ok(kitchen.idle() && !bgm.paused && bgm.level.value===normal);
  kitchen.cue(tomato.line);kitchen.mute(true);kitchen.unlock();await settle();
  assert.ok(kitchen.idle() && bgm.paused);
  kitchen.mute(false);assert.ok(!bgm.paused && bgm.level.value===normal);
  kitchen.stop();assert.ok(bgm.paused);
  globalThis.document={hidden:true};
  try { kitchen.unlock();assert.ok(bgm.paused,'stay paused in a hidden tab') }
  finally { delete globalThis.document }
  kitchen.unlock();assert.ok(!bgm.paused);
  assert.equal(tracks.length,1,'reuse one loop on replay and resume');

  // A phone can still be waiting for a phonics clip after the grace period.
  let releaseSip,sipSignal;
  globalThis.fetch=(url,{signal})=>new Promise(resolve=>{
    sipSignal=signal;releaseSip=()=>resolve(response(url));
  });
  kitchen.phonic('p',true);kitchen.phonic('sip',true);
  rates.length=events.length=0;
  for(let i=0;i<3;i++){
    kitchen.effect('gulp',i);
    assert.equal(events.length,i+1,'swallow starts on its animation frame');
    assert.ok(!bgm.paused && bgm.level.value<normal);
    if(!i){assert.ok(sipSignal.aborted);releaseSip()}
    await settle();
    assert.ok(kitchen.idle() && bgm.level.value===normal);
  }
  assert.equal(new Set(rates).size,3,'vary each swallow slightly');
  assert.ok(rates.every(rate=>rate>=.9 && rate<=1.1));
  assert.equal(new Set(events).size,1,'reuse a single generated buffer');
  const gulp=events[0].samples;
  assert.ok(gulp.every(x=>Math.abs(x)<.5) && gulp.some(x=>x>.1));
  assert.ok(Math.abs(gulp[0])+Math.abs(gulp.at(-1))<.001);
  events.length=0;
  kitchen.effect('gulp',1);kitchen.mute(true);kitchen.effect('gulp',2);
  assert.ok(kitchen.idle() && !timers.size);
  kitchen.mute(false);await settle();assert.equal(events.length,1);
  kitchen.effect('gulp',0);kitchen.stop({keepMusic:true});
  assert.ok(!timers.size && kitchen.idle() && !bgm.paused);
  kitchen.stop();

  // Without a media source node, use the element's own volume control.
  window={AudioContext:ClipAudio,Audio:Track};
  globalThis.fetch=async url=>response(url);
  const direct=createAudio();direct.unlock();
  const element=tracks.at(-1),level=element.volume;
  assert.ok(element!==bgm && !element.paused && level>0 && level<=.25);
  direct.cue(tomato.line);await flush();assert.ok(element.volume<level);
  await settle();assert.equal(element.volume,level);direct.stop();assert.ok(element.paused);

  // Playback policy can block the music without blocking English instructions.
  let denied=0;
  window.Audio=class extends Track {async play(){denied++;throw Error('Blocked')}};
  events.length=0;
  const blocked=createAudio();blocked.unlock();blocked.cue(tomato.line);await settle();
  assert.equal(denied,1);
  assert.equal(events.pop().url,clipUrl(tomato.line));blocked.stop();

  window={AudioContext:ClipAudio};globalThis.fetch=success;
  const recorded=createAudio();recorded.unlock();events.length=0;
  recorded.cue(tomato.line);recorded.say('one');recorded.say('two');recorded.say('three');
  await settle();assert.ok(recorded.idle());
  assert.deepEqual(events.map(b=>b.url),[tomato.line,'One.','Two.','Three.'].map(clipUrl));
  recorded.cue(tomato.line);await settle();assert.equal(requests.length,4);
  for(const text of phrases){recorded.cue(text);await settle()}
  assert.equal(new Set(requests).size,27);
  const beforeReload=requests.length;
  recorded.cue(tomato.line);await settle();assert.equal(requests.length,beforeReload+1); // oldest evicted

  window={...phone,AudioContext:ClipAudio};heard.length=events.length=0;
  // The initial s only lights up when playback really starts, never when
  // the line enters the queue, the direction has changed or sound is off.
  const sip=createAudio();sip.unlock();
  const stir=directionFor({step:3,taps:0},null);
  const stirring=makeGuide(sip,show,hide);
  const starts=[],onStart=()=>starts.push(events.at(-1)?.url);
  sip.say('one');stirring.begin(stir,onStart);await flush();
  assert.equal(starts.length,0);
  await settle();assert.deepEqual(starts,[clipUrl(stir.line)]);
  sip.say('two');stirring.begin(stir,onStart);stirring.clear();await settle();
  assert.equal(starts.length,1);
  events.length=0;
  const path=key=>'../assets/phonics/sounds/'+(key==='sip'?'word_sip':'phoneme_'+key)+'.mp3';
  assert.equal(letters('knife'),'<i class="quiet">k</i><em>n</em>ife');
  assert.equal(letters('onion'),'onion');
  assert.equal(words.knife[3],'n');
  const samplesPlayed=[];
  class WordAudio extends ClipAudio {
    async decodeAudioData(data){return {...clip(data),duration:2}}
    createBufferSource(){
      const source=super.createBufferSource(),play=source.start;
      source.start=function(when,offset,duration){
        samplesPlayed.push([this.buffer.url,offset,+(offset+duration).toFixed(3)]);
        play.call(this);
      };
      return source;
    }
  }
  window={...phone,AudioContext:WordAudio};
  const lesson=createAudio();lesson.unlock();
  for(const [key,[line,from,to,sound]] of Object.entries(words)){
    const lit=[];
    lesson.word(key,part=>lit.push(part));await settle();
    assert.deepEqual(lit,sound?[true,false]:[false],key);
    if(sound){
      assert.ok(statSync(new URL('../../test/'+path(sound),import.meta.url)).size>3000);
      assert.deepEqual(samplesPlayed.shift(),[path(sound),...sounds[sound]]);
    }
    assert.deepEqual(samplesPlayed.shift(),[clipUrl(line),from,to]);
  }
  // The cached /n/ starts synchronously. A new action must cancel the rest.
  lesson.word('knife',()=>{});lesson.clearWord();await settle();
  assert.deepEqual(samplesPlayed.shift(),[path('n'),...sounds.n]);
  const cold=createAudio();cold.unlock();cold.word('knife',()=>{});cold.clearWord();await settle();
  lesson.mute(true);lesson.word('peeler',()=>{});await settle();
  assert.deepEqual(samplesPlayed,[]);
  window={...phone,AudioContext:ClipAudio};events.length=0;
  for(const key of ['s','i','p','t','sip']){
    const file=new URL('../../test/'+path(key),import.meta.url);
    assert.ok(statSync(file).size>3000);
    sip.phonic(key);await settle();assert.equal(events.pop().url,path(key));
  }
  for(const fx of ['drop','gulp','hic']){
    sip.effect(fx);await settle();
    const s=events.pop().samples;
    assert.ok(s.some(x=>x>.02) && s.every(x=>Math.abs(x)<1));
  }
  for(const key of ['s','i','p']){sip.effect('drop');sip.phonic(key)}
  sip.phonic('sip');await settle();
  assert.deepEqual(events.filter(b=>b.url).map(b=>b.url),[path('p'),path('sip')]);
  events.length=0;
  for(const key of ['s','i','p']){sip.effect('drop');sip.phonic(key,true);if(key==='i')sip.phonic('t')}
  sip.phonic('sip',true);await settle();
  assert.deepEqual(events.filter(b=>b.url).map(b=>b.url),['s','i','p','sip'].map(path));
  events.length=0;
  sip.mute(true);sip.cue(stir.line,{onStart});sip.phonic('s');sip.effect('drop');sip.mute(false);
  sip.phonic('x');await settle();assert.equal(events.length,0);assert.equal(starts.length,1);
  const failing=createAudio();failing.unlock();globalThis.fetch=async()=>({ok:false});
  failing.word('knife',()=>{});await settle();
  failing.phonic('s');failing.phonic('sip');await settle();
  assert.ok(!heard.length && !events.length,'no device letter-name fallback');
  failing.cue(stir.line,{onStart});await flush();
  assert.equal(starts.length,1);
  heard.at(-1).onstart();heard.at(-1).onstart();
  assert.equal(starts.length,2);await settle();
  failing.cue(stir.line,{onStart});await flush();failing.clearCue();
  heard.at(-1).onstart();await settle();assert.equal(starts.length,2);
  globalThis.fetch=success;heard.length=events.length=0;
  const mixed=createAudio();mixed.unlock();
  mixed.cue(tomato.line);await settle();assert.equal(heard.length,0);
  assert.equal(events.pop().url,clipUrl(tomato.line));
  globalThis.fetch=async()=>({ok:false});
  mixed.cue(faucet.line);await settle();
  assert.deepEqual(heard.map(u=>u.text),[faucet.line]);
  globalThis.fetch=success;
  ClipAudio.prototype.decodeAudioData=async()=>{throw Error('Bad MP3')};
  mixed.cue(tomato.hint);await settle();
  assert.deepEqual(heard.map(u=>u.text),[faucet.line,tomato.hint]);

  // Decode can complete after cancellation, even when the fetch was aborted.
  let release;
  ClipAudio.prototype.decodeAudioData=data=>new Promise(resolve=>{release=()=>resolve(clip(data))});
  for(const cancel of [()=>mixed.clearCue(),()=>mixed.stop(),()=>mixed.mute(true)]){
    release=null;mixed.cue(faucet.line,{onStart});await flush();assert.equal(typeof release,'function');
    cancel();release();await settle();assert.ok(mixed.idle());mixed.mute(false);
  }
  assert.equal(starts.length,2,'no late start after a cancelled decode');
  mixed.phonic('i');await flush();mixed.stop();release();await settle();
  assert.equal(heard.length,2);assert.equal(events.length,0);
  mixed.cue(faucet.line);await flush();drain();release();await settle();
  assert.equal(heard.length,3);assert.equal(heard.at(-1).text,faucet.line);
  assert.equal(events.length,0);assert.ok(mixed.idle());
  let signal;
  globalThis.fetch=(url,options)=>new Promise(resolve=>{
    signal=options.signal;release=()=>resolve(response(url));
  });
  mixed.cue(faucet.line);mixed.stop();assert.ok(signal.aborted);
  release();await settle();assert.ok(mixed.idle());
  assert.equal(heard.length,3);assert.equal(events.length,0);
}finally{
  globalThis.setTimeout=original.setTimeout;globalThis.clearTimeout=original.clearTimeout;
  globalThis.fetch=original.fetch;
  Date.now=original.now;delete globalThis.window;delete globalThis.CookVoice;
}
console.log('PASS: 14 targets, 27 lines, 11 word cues, phonics, sip, three gulps, cache, counts, cancellation, fallback, silence, music ducking and resume');
