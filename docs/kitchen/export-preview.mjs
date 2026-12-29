// node docs/kitchen/export-preview.mjs <absolute-path.html>
// Builds a single file for a modern browser, with no server or package downloads.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {isAbsolute} from 'node:path';
import {recordings} from '../../test/kitchen/recordings.js';

const out=process.argv[2];
if(!out||!isAbsolute(out)||!out.endsWith('.html')){
  throw Error('Usage: node docs/kitchen/export-preview.mjs <absolute-path.html>');
}
const marker='<!-- ABC Frog standalone kitchen -->';
if(existsSync(out)&&!readFileSync(out,'utf8').includes(marker)){
  throw Error('Choose an unused filename or a previous standalone kitchen export.');
}
const test=new URL('../../test/',import.meta.url);
const read=file=>readFileSync(new URL(file,test),'utf8');
const data=(mime,bytes)=>'data:'+mime+';base64,'+bytes.toString('base64');
const asset=(file,mime='audio/mpeg')=>data(mime,readFileSync(new URL(file,test)));

// Data modules cannot resolve relative imports. Give each kitchen module a
// stable import-map name so all models use one copy of Three.js. The entry's
// dynamic stage import remains inside its original WebGL fallback handler.
const imports={};
function include(file){
  const key='frog/'+file;
  if(key in imports)return key;
  imports[key]=null;
  const code=read('kitchen/'+file).replace(
    /(\b(?:from|import)\s*(?:\(\s*)?)(['"])\.\/([\w.-]+\.js)(?:\?[^'"]*)?\2/g,
    (_,prefix,q,dependency)=>prefix+q+include(dependency)+q
  );
  imports[key]=data('text/javascript',Buffer.from(code));
  return key;
}
const entry=include('game.js');
const clips=Object.fromEntries([...recordings.values()].map(id=>[id,asset('kitchen/voice/'+id+'.mp3')]));
const sounds={sip:asset('../assets/phonics/sounds/word_sip.mp3')};
for(const letter of 'sipt')sounds[letter]=asset('../assets/phonics/sounds/phoneme_'+letter+'.mp3');
const music=asset('../assets/game/sounds/bgm.mp3');
const css=read('kitchen/book.css')
  .replaceAll('url(nunito.woff2)','url('+asset('kitchen/nunito.woff2','font/woff2')+')')
  .replaceAll('url(room.svg)','url('+asset('kitchen/room.svg','image/svg+xml')+')');
const licenses=['three','nunito'].map(name=>read('kitchen/'+name+'.LICENSE.txt')).join('\n');
const html=read('kitchen.html')
  .replace(/<link rel="(?:manifest|preload)"[^>]+>/g,'')
  .replace('../assets/ui/icons/icon-192x192.png',asset('../assets/ui/icons/icon-192x192.png','image/png'))
  .replace(/<link rel="stylesheet"[^>]+>/,()=>`${marker}
<style>${css}</style>
<script type="importmap">${JSON.stringify({imports})}</script>
<script>
const __CLIP_MAP__=${JSON.stringify(clips)};
const __PHONICS_MAP__=${JSON.stringify(sounds)};
const __MUSIC_URL__=${JSON.stringify(music)};
</script>
<script type="text/plain" id="licenses">${licenses}</script>`)
  .replace('<main id="book"','<main id="book" data-preview="stir"')
  .replace('<a href="cook.html">Open the original kitchen</a>','<a href="#" onclick="location.reload();return false">Try again</a>')
  .replace(/<script src="(cook-(?:art|voice)\.js)"><\/script>/g,
    (_,file)=>'<script>\n'+read(file).replace(/<\/script/gi,'<\\/script')+'\n</script>')
  .replace("import('./kitchen/game.js?b='+Date.now())",`import('${entry}')`);

if(!html.includes(marker)||!html.includes(`import('${entry}')`)||
   !html.includes('data-preview="stir"')||/<script src=|<link rel="stylesheet"|url\((?:room\.svg|nunito\.woff2)\)/.test(html)){
  throw Error('Kitchen template changed. Check offline asset paths before exporting.');
}
writeFileSync(out,html);
console.log('Standalone kitchen saved',out,{modules:Object.keys(imports).length,bytes:Buffer.byteLength(html)});
