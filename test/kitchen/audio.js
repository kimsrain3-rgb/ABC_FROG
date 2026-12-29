import {clipUrl} from './recordings.js?v=chef-b-3';
import {words,sounds} from './words.js?v=taste-1';

// Match the main game's cached asset. The test page is one directory deeper.
const musicUrl=typeof __MUSIC_URL__!=='undefined'?__MUSIC_URL__:'../assets/game/sounds/bgm.mp3?v=20260827';
function phonicUrl(key) {
  if(typeof __PHONICS_MAP__!=='undefined')return __PHONICS_MAP__[key];
  return '../assets/phonics/sounds/'+(key==='sip'?'word_sip':'phoneme_'+key)+'.mp3';
}
const musicLevel=.18, speechLevel=.055;
function safeAudio(src) {
  try {
    const track=new window.Audio();
    track.onerror=()=>{};
    track.loop=true;
    track.src=src;
    return track;
  } catch {
    return {paused:true,play(){},pause(){}};
  }
}

// Stream the long loop independently of the small decoded-voice cache. Use
// Web Audio gain on mobile devices where element.volume can be read-only.
function createMusic(ctx) {
  const track=safeAudio(musicUrl);
  let gain=null;
  if(ctx?.createMediaElementSource && ctx.createGain) {
    try {
      const node=ctx.createGain();
      node.gain.value=musicLevel;
      node.connect(ctx.destination);
      ctx.createMediaElementSource(track).connect(node);
      gain=node.gain;
    } catch { /* Keep native element playback when routing isn't supported. */ }
  }
  function duck(quiet) {
    const level=quiet?speechLevel:musicLevel;
    try {
      if(gain) {
        gain.cancelScheduledValues(ctx.currentTime);
        gain.setTargetAtTime(level,ctx.currentTime,quiet ? .025 : .18);
      } else {
        track.volume=level;
        // Avoid full-volume music drowning out speech on limited WebViews.
        if(track.volume>level+.01)track.muted=true;
      }
    } catch {
      try { track.muted=true; } catch {}
    }
  }
  function play() {
    try { if(track.paused && !track.error)track.play()?.catch(()=>{}); } catch {}
  }
  function pause() {
    try { track.pause(); } catch {}
  }
  duck(false);
  return {ctx,play,pause,duck};
}

// One lane for recorded English, speech synthesis and kitchen sounds.
const maxClips=16, maxBytes=8*1024*1024, loadTimeout=1300;
const actions = new Map([
  ['cutNow','Cut!'], ['washNow','Wash!'], ['peelNow','Peel!'],
  ['stirNow','Stir!'], ['serveNow','Serve!']
]);
const lengths = new Map([
  ['place',.085], ['wash',.265], ['peel',.188], ['cut',.117],
  ['stir',.23], ['serve',.155], ['yum',.19], ['hint',.44],
  ['drop',.094], ['gulp',.332], ['hic',.156]
]);

// Short gestures and damped contact transients. Each buffer is made once.
function kitchenSound(ctx,key) {
  const rate=ctx.sampleRate;
  const buffer=ctx.createBuffer(1,Math.ceil(lengths.get(key)*rate),rate);
  const out=buffer.getChannelData(0);
  function tap(start,duration,volume,hz,sweep=0,noise=0) {
    const first=Math.floor(start*rate), n=Math.floor(duration*rate);
    for(let i=0;i<n && i+first<out.length;i++) {
      const t=i/rate, x=i/n;
      const hit=Math.sin(2*Math.PI*t*(hz+.5*sweep*x));
      const shape=Math.min(1,t*950)*Math.exp(-6*x);
      out[first+i]+=volume*shape*(hit+noise*(Math.random()*2-1));
    }
  }
  function rub(start,duration,volume,bright) {
    const first=Math.floor(start*rate), n=Math.floor(duration*rate);
    let slow=0,fast=0;
    for(let i=0;i<n && i+first<out.length;i++) {
      const sample=Math.random()*2-1;
      slow+=.045*(sample-slow);
      fast+=bright*(sample-fast);
      out[first+i]+=volume*(fast-slow)*Math.sin(Math.PI*i/n);
    }
  }
  // Rounded water bubbles and a quick upward hiccup, with no pitched tail.
  function bubble(start,duration,hz,sweep,volume,buzz=0){
    const first=Math.floor(start*rate),n=Math.floor(duration*rate);
    let phase=0;
    for(let i=0;i<n && first+i<out.length;i++){
      const x=i/n;
      phase+=2*Math.PI*(hz+sweep*x*x)/rate;
      const sample=Math.sin(phase)+buzz*Math.sin(phase*2)+buzz*.42*Math.sin(phase*3);
      out[first+i]+=volume*Math.sin(Math.PI*x)*(1-.48*x)*sample;
    }
  }
  switch(key) {
    case 'hint':
      // Two gentle, identical glass taps. One buffer keeps their timing exact.
      for(const at of [0,.20]) {
        tap(at,.198,.074,985);
        tap(at,.13,.025,2470);
      }
      break;
    case 'place':
      tap(0,.08,.117,345,-170,.28);
      break;
    case 'wash':
      rub(0,.25,.085,.37);
      tap(.027,.08,.079,650,1300);
      tap(.145,.09,.08,476,1500);
      break;
    case 'peel':
      rub(0,.155,.126,.62);
      rub(.127,.057,.085,.53);
      break;
    case 'cut':
      tap(0,.095,.18,207,-76,.45);
      tap(.002,.048,.089,783,-185,.27);
      rub(.035,.078,.105,.51);
      break;
    case 'stir':
      rub(0,.221,.192,.19);
      tap(.056,.081,.062,254,685);
      tap(.14,.071,.043,364,1100);
      break;
    case 'serve':
      tap(0,.126,.119,247,-64,.24);
      tap(.006,.144,.052,1058,-9);
      break;
    case 'yum':
      rub(0,.127,.128,.25);
      tap(.103,.079,.088,381,-372,.1);
      break;
    case 'drop':
      bubble(0,.091,654,1198,.119);
      tap(.004,.055,.036,1320,2710);
      break;
    case 'gulp':
      // Draw in water, swallow, then let one small air bubble escape.
      // The short upper harmonics keep the low swallow audible on a phone.
      rub(0,.149,.124,.19);
      tap(.022,.059,.104,566,-195,.58);
      bubble(.022,.047,386,-188,.056,.38);
      bubble(.043,.074,215,-117,.128,.61);
      rub(.077,.087,.114,.34);
      tap(.148,.039,.128,752,-270,.29);
      tap(.159,.055,.114,412,-184,.45);
      bubble(.171,.076,148,173,.155,.68);
      bubble(.219,.036,397,139,.058,.24);
      tap(.252,.057,.11,333,-180,.56);
      rub(.194,.131,.097,.22);
      break;
    case 'hic':
      rub(0,.048,.054,.53);
      bubble(.01,.105,342,497,.127,.48);
      tap(.111,.043,.06,337,-140,.43);
      break;
  }
  return buffer;
}

export function createAudio() {
  const buffers=new Map(), clips=new Map(), queue=[];
  let clipBytes=0;
  let ctx=null, speaker=null, muted=false, active=null, timer=0;
  let started=false, music=null;
  function unlock() {
    started=true;
    if(muted || globalThis.document?.hidden) return;
    if(ctx?.state==='running' && music) { music.play(); return; }
    try {
      speaker=window.speechSynthesis;
      speaker?.getVoices?.();
    } catch { /* Visual cues remain available. */ }
    try {
      const Context=window.AudioContext || window.webkitAudioContext;
      if(Context && (!ctx || ctx.state==='closed')) ctx=new Context();
      if(ctx && ctx.state!=='running') ctx.resume()?.catch(()=>{});
    } catch { /* Sound effects are optional. */ }
    if(!music || music.ctx!==ctx) {
      music?.pause();
      music=createMusic(ctx);
    }
    music.play();
  }
  function stop({keepMusic=false}={}) {
    queue.length=0;
    clearTimeout(timer);
    timer=0;
    const job=active;
    active=null;
    job?.cancel?.();
    if(!keepMusic)music?.pause();
    music?.duck(false);
  }
  function mute(value) {
    muted=Boolean(value);
    if(muted) stop();
    else if(started) unlock();
  }
  function idle() {
    return !active && !timer && queue.length===0;
  }
  function clearCue() {
    for(let i=queue.length-1;i>=0;i--) {
      if(queue[i].cue) queue.splice(i,1);
    }
    // Drop a stale download or reminder. Started directions and counts finish.
    if(active?.cue)active.onStart=null;
    if(active?.hint || (active?.cue && active.loading)) active.finish(true);
  }
  function cue(text,{ding=false,onStart}={}) {
    clearCue();
    if(muted || typeof text!=='string' || !text.trim()) return;
    if(ding && ctx) enqueue({key:'hint',cue:true,hint:true});
    enqueue({text:text.trim(),cue:true,hint:ding,onStart});
  }
  function notifyStart(job) {
    if(active!==job || muted || !job.onStart || globalThis.document?.hidden)return;
    const fn=job.onStart;
    job.onStart=null;
    try { fn(); } catch { /* A visual cue must not interrupt a spoken line. */ }
  }
  function canSpeak(){
    return speaker && window.SpeechSynthesisUtterance;
  }
  function speak(job) {
    if(!canSpeak()){job.finish();return}
    try {
      const utterance=new window.SpeechSynthesisUtterance(job.text);
      utterance.lang='en-US';
      utterance.rate=.72;
      utterance.pitch=1.06;
      let voices=[];
      try { voices=speaker.getVoices?.() || [] } catch {}
      const us=voices.filter(v=>/^en[-_]us$/i.test(v.lang));
      const voice=us.find(v=>v.localService) || us[0] || voices.find(v=>/^en([-_]|$)/i.test(v.lang));
      if(voice) utterance.voice=voice;
      utterance.onstart=()=>notifyStart(job);
      utterance.onend=utterance.onerror=()=>job.finish();
      job.cancel=()=>{
        utterance.onstart=utterance.onend=utterance.onerror=null;
        try { speaker.cancel() } catch {}
      };
      // A few mobile speech engines lose end events after interruptions.
      timer=setTimeout(()=>job.finish(true),Math.max(6500,3000+job.text.length*185));
      speaker.speak(utterance);
    } catch { job.finish(true) }
  }
  function playBuffer(job,buffer) {
    const source=ctx.createBufferSource();
    source.buffer=buffer;
    if(job.rate && source.playbackRate)source.playbackRate.value=job.rate;
    const range=job.range;
    const start=range?.[0]||0;
    const duration=Math.min(buffer.duration,range?.[1]??buffer.duration)-start;
    if(duration<.025){job.finish();return}
    let g;
    if(range&&ctx.createGain){
      g=ctx.createGain();
      const at=ctx.currentTime,level=job.phonic ? .68 : 1;
      // Tiny fades keep word boundaries free of clicks.
      if(g.gain.linearRampToValueAtTime){
        g.gain.setValueAtTime(0,at);
        g.gain.linearRampToValueAtTime(level,at+.008);
        g.gain.setValueAtTime(level,at+duration-.012);
        g.gain.linearRampToValueAtTime(0,at+duration);
      }
      source.connect(g);g.connect(ctx.destination);
    }else source.connect(ctx.destination);
    const disconnect=()=>{try { source.disconnect();g?.disconnect() } catch {}};
    source.onended=()=>{disconnect();job.finish()};
    job.cancel=()=>{
      source.onended=null;
      try { source.stop() } catch {}
      disconnect();
    };
    timer=setTimeout(()=>job.finish(true),duration*1000/(job.rate||1)+350);
    source.start(0,start,duration);
  }
  function remember(text,buffer){
    const bytes=buffer.length*buffer.numberOfChannels*4;
    if(!Number.isFinite(bytes) || bytes>maxBytes)return;
    while(clips.size>=maxClips || clipBytes+bytes>maxBytes){
      const oldest=clips.keys().next().value;
      clipBytes-=clips.get(oldest).bytes;
      clips.delete(oldest);
    }
    clips.set(text,{buffer,bytes});
    clipBytes+=bytes;
  }
  async function playClip(job){
    job.loading=true;
    // Decode cannot be aborted. The load flag also rules out late success
    // after the timeout switched this same queue entry to speech synthesis.
    const pending=()=>active===job && job.loading;
    function fallback(){
      if(!pending())return;
      job.loading=false;
      clearTimeout(timer);
      job.cancel?.();
      // Synthesizers say a letter name rather than the recorded phoneme.
      if(job.phonic||job.range)job.finish();
      else speak(job);
    }
    try {
      let buffer=clips.get(job.text)?.buffer;
      if(!buffer){
        const controller=typeof AbortController!=='undefined'?new AbortController():null;
        job.cancel=()=>controller?.abort();
        timer=setTimeout(fallback,loadTimeout);
        const response=await fetch(job.url,{signal:controller?.signal});
        if(!pending())return;
        if(!response.ok)throw Error('Missing clip');
        const data=await response.arrayBuffer();
        if(!pending())return;
        buffer=await ctx.decodeAudioData(data);
        if(!pending())return;
        if(!(buffer?.duration>0))throw Error('Empty clip');
        remember(job.text,buffer);
      }
      if(ctx.state && ctx.state!=='running')throw Error('Playback unavailable');
      clearTimeout(timer);
      playBuffer(job,buffer);
      job.loading=false;
      notifyStart(job);
    } catch { fallback() }
  }
  function playNext() {
    if(active || muted || timer) return;
    let job;
    while((job=queue.shift())) {
      if(job.cue || job.important || job.phonic || job.range || Date.now()-job.when<1100) break;
    }
    if(!job) { music?.duck(false); return; }
    active=job;
    job.finish=(abort=false)=>{
      if(active!==job) return;
      active=null;
      clearTimeout(timer);
      if(abort) job.cancel?.();
      timer=setTimeout(()=>{timer=0;playNext()},job.text?100:45);
    };
    try {
      if(job.text) {
        // Stay quiet across queued counts and the gaps before the next cue.
        music?.duck(true);
        if(job.url)void playClip(job);
        else speak(job);
      } else {
        if(job.key==='gulp')music?.duck(true);
        if(!buffers.has(job.key)) buffers.set(job.key,kitchenSound(ctx,job.key));
        playBuffer(job,buffers.get(job.key));
      }
    } catch { job.finish(true) }
  }
  function enqueue(job) {
    if(job.text){
      if(ctx?.decodeAudioData && typeof fetch==='function')job.url=job.phonic?phonicUrl(job.text):clipUrl(job.text);
      if(!job.url && (job.range || job.phonic || !canSpeak()))return;
    }
    // Skip stale gestures first. Keep the spoken counts and the next instruction.
    const prior=queue.at(-1)||active;
    if(job.text && !job.range && !prior?.range && job.text===prior?.text) return;
    if(job.important) {
      for(let i=queue.length-1;i>=0;i--) {
        if(queue[i].text && !queue[i].important && !queue[i].cue) queue.splice(i,1);
      }
    }
    // clearCue bounds prompts to one alert and one sentence in addition to the queue.
    if(!job.cue && queue.length>=8) {
      const drop=queue.findIndex(j=>!j.important);
      if(drop<0 && !job.important) return;
      queue.splice(Math.max(0,drop),1);
    }
    job.when=Date.now();
    queue.push(job);
    playNext();
  }
  function say(key) {
    if(muted || typeof key!=='string') return;
    const original=typeof CookVoice!=='undefined' && CookVoice.lines[key]?.text;
    const text=original || actions.get(key) || key.trim();
    if(text) enqueue({text,important:Boolean(original)});
  }
  function effect(key,index=0) {
    if(muted || !ctx || !lengths.has(key))return;
    if(key==='gulp'){
      if(globalThis.document?.hidden)return;
      // The animation already waited for the letters. Don't replay a stalled
      // download over the next swallow, or play sounds after the cup is down.
      if(index===0 && !idle())stop({keepMusic:true});
      enqueue({key,rate:[1,.94,1.055][index]||1});
      return;
    }
    if(key==='drop'){
      const previous=queue.findIndex(job=>job.key==='drop');
      if(previous!==-1)queue.splice(previous,1);
    }
    enqueue({key});
  }
  function phonic(key,accepted=false) {
    if(muted || !['s','i','p','t','sip'].includes(key))return;
    // Only guesses and the initial prompt may go stale. Preserve accepted
    // sounds in order, even when all three buttons are tapped in one beat.
    if(key!=='sip'){
      for(let i=queue.length-1;i>=0;i--)if(queue[i].phonic&&!queue[i].accepted)queue.splice(i,1);
      if(active?.phonic && !active.accepted && active.loading)active.finish(true);
    }
    enqueue({text:key,phonic:true,accepted});
  }
  function clearWord(){
    for(let i=queue.length-1;i>=0;i--)if(queue[i].range)queue.splice(i,1);
    if(active?.range)active.finish(true);
  }
  function word(key,highlight,first=true){
    if(muted || !Object.prototype.hasOwnProperty.call(words,key))return;
    clearWord();
    const [text,from,to,sound]=words[key];
    if(first&&sound)enqueue({text:sound,range:sounds[sound],phonic:true,onStart:()=>highlight(true)});
    enqueue({text,range:[from,to],onStart:()=>highlight(false)});
  }
  return {unlock,say,effect,phonic,stop,mute,cue,clearCue,idle,word,clearWord};
}
