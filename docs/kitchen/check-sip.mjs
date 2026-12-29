// Exercise the letter board without a browser or sound device.
import assert from 'node:assert/strict';
import {makeDrops,mixDrops,showWord} from '../../test/kitchen/sip.js';

for(const value of [0,.25,.5,.75,.999]){
  const order=mixDrops('',()=>value);
  assert.equal([...order].sort().join(''),'ipst');
  assert.notEqual(mixDrops(order,()=>value),order);
}
const pointer={style:{},hidden:true};
function item(letter){
  const classes=new Set();
  return {dataset:{letter},textContent:'',disabled:false,
    classList:{add:c=>classes.add(c),remove:c=>classes.delete(c),contains:c=>classes.has(c)},
    append(p){p.parent=this}};
}
const slots={
  set innerHTML(text){this.children=Array.from(text.matchAll(/<span>/g),()=>item())}
};
const root={
  children:[],
  set innerHTML(text){this.children=Array.from(text.matchAll(/data-letter="(.)"/g),m=>item(m[1]))},
  contains(el){return this.children.includes(el===pointer?el.parent:el)},
  querySelector(selector){
    return this.children.find(el=>selector==='.hint'?el.classList.contains('hint'):selector==='[data-letter="'+el.dataset.letter+'"]');
  }
};
const board=makeDrops(slots,root,pointer);
const get=c=>root.children.find(el=>el.dataset.letter===c);
const spelling=()=>slots.children.map(el=>el.textContent).join('');
board.open();
board.update(3799);assert.ok(pointer.hidden);
board.update(1);assert.equal(pointer.parent,get('s'));
const old=get('s');
assert.equal(board.choose(old).count,1);
assert.ok(pointer.hidden);
assert.equal(board.choose(old),undefined);
assert.equal(board.choose(get('t')).correct,false);
assert.equal(spelling(),'s');
board.update(600);assert.equal(pointer.parent,get('i'));
assert.equal(board.choose(get('i')).count,2);
assert.ok(board.choose(get('p')).last);
assert.equal(spelling(),'sip');
assert.ok(root.children.every(el=>el.disabled));
assert.equal(board.choose(get('t')),undefined);
root.hidden=true;
board.open();assert.ok(!root.hidden);
assert.equal(board.choose(old),undefined);
assert.equal(spelling(),'');
const label={replaceChildren(){this.innerHTML=''}};
showWord(label,'stir',true);
assert.equal(label.className,'drift');
assert.equal(label.innerHTML,'<b>s</b><span>tir</span>');
showWord(label,'');assert.ok(label.hidden&&!label.innerHTML);
console.log('PASS: steam, shuffled drops, hints, wrong taps, completion and replay');
