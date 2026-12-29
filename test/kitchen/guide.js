// One spoken direction for the next child-controlled action, including each repeat.
// Coordinates are percentages of the entire scene, not of the touch button.
const cards={
 tomato:['Wash the tomato!', 'Tap the tomato.'],
 onion:['Peel the onion!', 'Tap the onion.'],
 peeler:['Get the peeler!', 'Tap the peeler.'],
 carrot:['Cut the carrot!', 'Tap the carrot.'],
 knife:['Get the knife!', 'Tap the knife.'],
 spoon:['Get the spoon!', 'Tap the spoon.']
};
const actions=[
 [['Turn on the water!', 'Tap the faucet.',26,69.5]],
 [['Peel the onion!', 'Tap the onion.',50,74]],
 [['Cut twice!', 'Tap the line.',63.6,76],['Cut again!', 'Tap the line.',48.2,76]],
 [['Stir three times!', 'Tap the soup.',56,71],['Stir again!', 'Tap the soup.',56,71],['One more stir!', 'Tap the soup.',56,71]],
 [['Feed the frog!', 'Tap the bowl.',50,72]]
];
export function directionFor(state,key,flat=false){
 if(state.done)return {line:'Yummy! Thank you!'};
 if(key){const [line,hint]=cards[key];return {line,hint,key}}
 const list=actions[state.step];
 let [line,hint,x,y]=list[Math.min(state.taps,list.length-1)];
 if(flat){
   if(state.step===0){x=44;y=58}
   if(state.step===1)y=70;
   if(state.step===3)x=50;
 }
 return {line,hint,x,y};
}

// Tied to the game frame clock. Suspending play cannot accumulate reminders.
export function makeGuide(audio,show,hide){
 let current=null,delay=0,times=0;
 function clear(){
   current=null;audio.clearCue();hide();
 }
 function begin(direction,onStart){
   clear();
   current=direction;times=0;delay=3600;
   if(onStart)audio.cue(direction.line,{onStart});
   else audio.cue(direction.line);
 }
 function offer(){
   if(!current?.hint||times>=2)return;
   show(current);times++;delay=7600;
   audio.cue(current.hint,{ding:true});
 }
 function missed(){
   if(!current?.hint)return;
   // Repeated misses should never restart a bell or drown out a word.
   if(times===0)offer();
   else show(current);
 }
 function update(ms){
   if(!current?.hint||times>=2)return;
   delay-=ms;
   if(delay<=0 && (audio.idle()||delay<=-2400))offer();
 }
 return {clear,begin,missed,update};
}
