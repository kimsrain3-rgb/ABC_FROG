// The real scene graph and animation code run here. Only GPU submission is stubbed.
import assert from 'node:assert/strict';
import {makeStage} from '../../test/kitchen/stage.js';
let frames=0,size=0,released=false;
class Viewer {
  setClearColor(){}
  setPixelRatio(){}
  setSize(){}
  render(scene){
    scene.updateMatrixWorld();
    let meshes=0;
    scene.traverse(node=>{
      if(node.isMesh)meshes++;
      assert.ok(node.matrixWorld.elements.every(Number.isFinite),node.name);
    });
    if(!size)size=meshes;
    assert.equal(meshes,size);
    frames++;
  }
  dispose(){released=true}
}
globalThis.ResizeObserver=class {observe(){} disconnect(){}};
globalThis.devicePixelRatio=2;
globalThis.matchMedia=()=>({matches:false});
const surface={clientWidth:360,clientHeight:475,addEventListener(){}};
const stage=makeStage(surface,assert.fail,assert.fail,Viewer);
const actions=['wash','peel','cut','stir','serve'];
for(let round=0;round<2;round++){
  const state={step:0,food:false,tool:false,taps:0};
  for(const [step,verb] of actions.entries()){
    Object.assign(state,{step,taps:0,food:step<3,tool:step>0&&step<4});
    stage.render(state,0,'',0);
    for(let i=1;i<=[1,1,2,3,1][step];i++){
      state.taps=i;
      for(let f=0;f<=30;f++)stage.render(state,frames/30,verb,f/30);
    }
  }
  state.done=true;stage.render(state,0,'',0);
  state.sip=true;
  for(let n=0;n<=3;n++){state.filled=n;stage.render(state,0,'fill',n/3)}
  for(let f=0;f<=30;f++)stage.render(state,frames/30,'drink',f/30);
}
stage.cleanup();
assert.ok(released && size>0);
console.log('PASS: two recipes including both cuts, snack, sip and cleanup',{frames,size});
