// Seconds in the existing Little Chef B lines. Keep the original file and
// decoded buffer for both the whole sentence and the isolated word.
export const words={
 tomato:['Wash the tomato!',.64,1.43,'t'],
 wash:['Wash the tomato!',.035,.47],
 onion:['Peel the onion!',.65,1.26],
 peeler:['Get the peeler!',.5,1.09,'p'],
 peel:['Peel the onion!',.04,.45,'p'],
 carrot:['Cut the carrot!',.46,1.21,'c'],
 knife:['Get the knife!',.60,1.14,'n'],
 cut:['Cut the carrot!',.03,.31,'c'],
 spoon:['Get the spoon!',.535,1.19,'s'],
 stir:['Stir three times!',.05,.68,'s'],
 soup:['Tap the soup.',.52,1.08,'s']
};
export const sounds={t:[.05,.35],p:[.08,.56],c:[.035,.31],n:[.10,.49],s:[.22,.66]};

// Only called with the fixed vocabulary and English prompts in this game.
export function letters(text){
 return text.replace(/[a-z]+/gi,word=>{
   const key=word.toLowerCase();
   if(key==='knife')return '<i class="quiet">k</i><em>n</em>ife';
   if(!words[key]?.[3]&&!['wash','water','feed','frog'].includes(key))return word;
   return '<em>'+word[0]+'</em>'+word.slice(1);
 });
}
