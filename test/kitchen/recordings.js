// Keep these file numbers stable. Reused instructions share one audio clip.
export const recordings = new Map([
  ['Wash the tomato!','01'],
  ['Tap the tomato.','02'],
  ['Turn on the water!','03'],
  ['Tap the faucet.','04'],
  ['Peel the onion!','05'],
  ['Tap the onion.','06'],
  ['Get the peeler!','07'],
  ['Tap the peeler.','08'],
  ['Cut the carrot!','09'],
  ['Tap the carrot.','10'],
  ['Get the knife!','11'],
  ['Tap the knife.','12'],
  ['Cut twice!','13'],
  ['Tap the line.','14'],
  ['Cut again!','15'],
  ['Get the spoon!','16'],
  ['Tap the spoon.','17'],
  ['Stir three times!','18'],
  ['Tap the soup.','19'],
  ['Stir again!','20'],
  ['One more stir!','21'],
  ['Feed the frog!','22'],
  ['Tap the bowl.','23'],
  ['One.','24'],
  ['Two.','25'],
  ['Three.','26'],
  ['Yummy! Thank you!','27']
]);
export function clipUrl(line){
  const id=recordings.get(line);
  if(!id)return null;
  if(typeof __CLIP_MAP__!=='undefined')return __CLIP_MAP__[id]||null;
  return 'kitchen/voice/'+id+'.mp3?v=playful-2';
}
