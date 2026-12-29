import * as T from './three.module.min.js';
import {mealAt} from './meal.js?v=taste-1';

// The character faces +Z. The parent places it at the back edge of the worktop.
// Each rigid part shares up to three indexed batches: clay, painted details and ink.
export function createChef() {
  const group = new T.Group();
  group.name = 'Little chef';
  const ink = 0x49301f, moss = 0x4b391f, lime = 0xb4eb48, spot = 0x86b834;
  const pale = 0xf6ffc0, milk = 0xfffdf0, red = 0xe94937, apricot = 0xff9076;
  // Four matte bands on the lit surfaces, unlit colour for the hand-painted marks.
  const ramp = new T.DataTexture(new Uint8Array([15,47,147,239]),4,1,T.RedFormat);
  ramp.minFilter = ramp.magFilter = T.NearestFilter;
  ramp.generateMipmaps = false;
  ramp.needsUpdate = true;
  const clay = new T.MeshToonMaterial({vertexColors:true, gradientMap:ramp});
  const paint = new T.MeshBasicMaterial({vertexColors:true});
  const outline = new T.MeshBasicMaterial({vertexColors:true, side:T.BackSide});
  const point = new T.Vector3(), normal = new T.Vector3(), rotation = new T.Euler();
  const swatch = new T.Color();
  const spheres = new Map();
  const PI = Math.PI, sin = Math.sin, cos = Math.cos;
  const clamp = x => Math.max(0,Math.min(1,x));
  const smooth = x => { x=clamp(x); return x*x*(3-2*x) };

  function part(parent, name, build) {
    const part = new T.Group();
    part.name = name;
    parent.add(part);
    const batches = new Map();
    function add(material, geometry, color, center, scale, roll=0) {
      if (!batches.has(material)) batches.set(material,{xyz:[],n:[],rgb:[],idx:[]});
      const {xyz,n,rgb,idx} = batches.get(material);
      const count = xyz.length/3;
      const {position,normal:normals} = geometry.attributes;
      swatch.set(color);
      rotation.set(0,0,roll);
      const [x,y,z] = center, [a,b,c] = scale;
      for (let i=0;i<position.count;i++) {
        point.set(position.getX(i)*a,position.getY(i)*b,position.getZ(i)*c);
        normal.set(normals.getX(i)/a,normals.getY(i)/b,normals.getZ(i)/c).normalize();
        if (roll) {point.applyEuler(rotation);normal.applyEuler(rotation)}
        xyz.push(point.x+x, point.y+y, point.z+z);
        n.push(normal.x,normal.y,normal.z);
        rgb.push(swatch.r,swatch.g,swatch.b);
      }
      for (const i of geometry.index.array) idx.push(i+count);
    }
    function oval(center,scale,color,border=0,roll=0,line=ink,material=clay) {
      const size = Math.max(...scale);
      const steps = size>1.3 ? 32 : size>.3 ? 18 : size>.12 ? 12 : 8;
      if (!spheres.has(steps)) spheres.set(steps,new T.SphereGeometry(1,steps,steps/2));
      const shape = spheres.get(steps);
      add(material,shape,color,center,scale,roll);
      if (border) add(outline,shape,line,center,scale.map(r=>r+border),roll);
    }
    function dab(center,scale,color,roll=0) { oval(center,scale,color,0,roll,ink,paint) }
    function line(points,r,color) {
      const path = new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
      const tube = new T.TubeGeometry(path,10,r,5,false);
      add(paint,tube,color,[0,0,0],[1,1,1]);
      tube.dispose();
      for (const end of [points[0],points.at(-1)]) dab(end,[r,r,r],color);
    }
    build({oval,dab,line});
    for (const [material,{xyz,n,rgb,idx}] of batches) {
      const geometry = new T.BufferGeometry();
      geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
      if (material===clay) geometry.setAttribute('normal',new T.Float32BufferAttribute(n,3));
      geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      geometry.setIndex(idx);
      part.add(new T.Mesh(geometry,material));
    }
    return part;
  }

  const body = part(group,'Apron and neckerchief',({oval,dab})=>{
    oval([0,-1.59,-.14],[1.27,1.13,.84],lime,.047,0,moss);
    oval([0,-1.74,.39],[.89,.91,.41],pale,.025,0,moss);
    for (const s of [-1,1]) {
      oval([1.19*s,-1.25,.19],[.3,.61,.35],lime,.036,s*.83,moss);
      dab([s*1.11,-1.07,.545],[.11,.05,.016],spot,-.64*s);
    }
    oval([0,-.975,.24],[1.08,.205,.615],red,.044);
    oval([.99,-1.25,.70],[.134,.306,.095],red,.036,.77);
    oval([.71,-1.29,.77],[.139,.279,.091],0xfe624d,.032,-.14);
    oval([.75,-1.095,.83],[.16,.16,.154],0xff6a45,.035);
    dab([.707,-1.058,.977],[.055,.023,.015],0xffbb7a,.28);
  });
  body.position.z=-.21;
  const faceZ = (x,y)=>.99*Math.sqrt(Math.max(0,1-(x/1.584)**2-((y+.172)/.91)**2));
  const head = part(group,'Lime frog',({oval,dab,line})=>{
    oval([0,-.172,0],[1.584,.91,.99],lime,.052,0,moss);
    for (const s of [-1,1]) {
      oval([s*1.105,.48,.29],[.58,.594,.507],lime,.048,0,moss);
      dab([1.39*s,-.094,.486],[.059,.038,.023],spot,-.25*s);
      dab([1.328*s,-.04,.55],[.038,.023,.025],spot,-.14*s);
      dab([s*.174,.432,faceZ(s*.174,.432)-.04],[.075,.164,.134],spot,.16*s);
      dab([s*.146,-.056,.979],[.033,.026,.025],0x6e7d26,-.24*s);
    }
  });

  // Pivot the blush at the cheek, not at the middle of the head.
  const cheeks=[-1,1].map(s=>{
    const patch=part(head,'Peach cheek',({dab,line})=>{
      dab([0,0,0],[.223,.144,.143],apricot,.08*s);
      for(const x of [-.055,.04])line([[x-.021,-.018,.143],[x+.012,.042,.143]],.012,0xffc497);
    });
    patch.position.set(1.104*s,-.252,faceZ(1.104*s,-.252)-.045);
    return patch;
  });

  const hat = part(head,'Puffy toque',({oval,dab,line})=>{
    oval([0,.18,0],[.857,.294,.561],0xfff9e6,.041);
    oval([-.532,.526,-.04],[.49,.427,.47],milk,.04);
    oval([.538,.518,-.069],[.471,.42,.47],milk,.04);
    oval([0,.681,.086],[.536,.5,.517],milk,.04);
    // Short pen strokes give the brim its seam and the puff its folds.
    line([[-.63,.314,.33],[-.325,.298,.514],[0,.29,.576],[.333,.304,.523],[.64,.324,.336]],.019,0x9b693e);
    for(const s of [-1,1]) {
      line([[.419*s,.339,.415],[.442*s,.447,.438],[.493*s,.535,.442]],.016,0xcea97e);
      dab([s*.071,.157,.56],[.056,.099,.027],red,-s*.68);
    }
  });
  hat.position.set(-.052,.716,-.081);
  hat.scale.y=.92;

  const eyes=[], hands=[];
  for (const s of [-1,1]) {
    const eye=part(head,'Cream eye',({oval})=>{
      oval([0,0,0],[.432,.448,.30],milk,.021,0,moss,paint);
    });
    eye.position.set(s*1.1,.481,.636);
    const pupil=part(eye,'Chestnut eye',({dab})=>{
      dab([0,0,0],[.329,.343,.169],0x362620);
      dab([.011,-.141,.111],[.201,.116,.044],0x654032);
      dab([-.102,.135,.148],[.066,.089,.033],0xfffef5,.39);
      dab([.096,-.11,.158],[.028,.028,.016],0xfff3ce);
    });
    const smile=part(head,'Laughing eye',({line})=>{
      line([[-.27,-.057,-.031],[-.125,.074,.013],[.029,.099,.018],[.187,.042,0],[.255,-.046,-.028]],.047,ink);
    });
    smile.position.set(1.1*s,.47,.822);
    eyes.push({eye,pupil,smile,s});
    const hand=part(group,'Three little fingers',({oval,dab})=>{
      oval([0,.049,-.055],[.354,.219,.245],lime,.04,0,moss);
      for(let i=-1;i<=1;i++) {
        const middle=i===0;
        const tip=[i*.207,middle?-.07:-.023,.074];
        oval(tip,[.131,middle?.212:.179,.166],lime,.028,i*.22,moss);
        dab([tip[0]-.022,tip[1]-.057,.233],[.045,.024,.01],0xe4f894,.5);
      }
    });
    const arm=part(group,'Reaching arm',({oval})=>{
      oval([0,0,0],[.207,.50,.196],lime,.038,0,moss);
    });
    hands.push({hand,arm,s,shoulder:new T.Vector3(s*1.18,-.70,.96)});
  }
  for (const geometry of spheres.values()) geometry.dispose();
  spheres.clear();

  // Keep the lip and tongue attached to the muzzle as its expression changes.
  const columns=25;
  const mouthGeo = new T.BufferGeometry();
  const coords=new T.BufferAttribute(new Float32Array(columns*4*3),3);
  coords.setUsage(T.DynamicDrawUsage);
  const colors=[],indices=[];
  for(let i=0;i<columns;i++) {
    for(const c of [ink,0x682933,0xf77f77,0xf98076]){
      swatch.set(c);
      colors.push(swatch.r,swatch.g,swatch.b);
    }
    if(i>0){
      const j=i*4;
      indices.push(j-4,j-3,j,j,j-3,j+1,j-2,j-1,j+2,j+2,j-1,j+3);
    }
  }
  mouthGeo.setAttribute('position',coords);
  mouthGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  mouthGeo.setIndex(indices);
  const mouth=new T.Mesh(mouthGeo,paint);
  mouth.name='Smiling mouth';
  mouth.frustumCulled=false;
  head.add(mouth);
  function smile(open,round) {
    const width=.629+.055*open-.27*round;
    for(let i=0;i<columns;i++) {
      const t=2*i/(columns-1)-1;
      const arch=1-t*t, x=width*t;
      const top=-.213-.119*arch+.133*open*arch+.075*round;
      const bottom=top-.056*Math.sqrt(arch)-open*.378*arch;
      const tongue=.644*x;
      const edge=1-.644*.644*t*t;
      const base=-.213-.119*edge+.133*open*edge+.075*round-.056*Math.sqrt(edge)-open*.378*edge;
      const lip=base+.038;
      const up=lip+arch*open*.114;
      coords.setXYZ(i*4,x,top,faceZ(x,top)+.027);
      coords.setXYZ(i*4+1,x,bottom,faceZ(x,bottom)+.027);
      coords.setXYZ(i*4+2,tongue,up,faceZ(tongue,up)+.051);
      coords.setXYZ(i*4+3,tongue,lip,faceZ(tongue,lip)+.051);
    }
    coords.needsUpdate=true;
  }

  const lips=new T.Object3D();
  head.add(lips);
  const axis=new T.Vector3(0,1,0),delta=new T.Vector3(),local=new T.Vector3();
  function reach(index,target,amount){
    if(amount<=0)return;
    const {hand,arm,shoulder,s}=hands[index];
    group.worldToLocal(local.copy(target));
    hand.position.lerp(local,amount);
    hand.rotation.z+=s*.24*amount;
    delta.subVectors(hand.position,shoulder);
    arm.position.lerpVectors(shoulder,hand.position,.5);
    arm.scale.y=delta.length();
    arm.quaternion.setFromUnitVectors(axis,delta.normalize());
    arm.visible=true;
  }
  function update(time,mode='idle',progress=0,lookX=0) {
    const meal=mode==='eat'?mealAt(progress):null;
    const p=meal?meal.p:clamp(progress), bounce=sin(PI*p);
    const yum=mode==='yum',drinking=mode==='drink',eating=mode==='eat'||drinking;
    const taste=meal?meal.savour:drinking?smooth((p-.41)/.085):0;
    const cheer=yum?1:mode==='happy'?bounce:drinking?smooth((p-.9)/.1):meal?.index===2?smooth((p-.88)/.12):0;
    const chew=meal?.chew||0;
    const bite=drinking?.48*smooth((p-.27)/.11)*(1-smooth((p-.58)/.1)):
      eating?smooth((p-.41)/.17)*(1-smooth((p-.63)/.095)):0;
    const watching=eating?smooth(progress/(drinking?.19:.09))*(1-taste):0;
    const hiccup=drinking?sin(PI*clamp((p-.82)/.105)):0;
    const gulp=drinking?smooth((p-.42)/.15)*(1-smooth((p-.62)/.12)):
      eating?sin(PI*clamp((p-.70)/.14)):0;
    const lean=eating?smooth(progress/.2)*(1-smooth((progress-.8)/.2)):0;
    const sway=sin(time*2.76);
    const breath=.027*sin(time*2.96);
    const gaze=Math.min(1,Math.max(-1,lookX));
    // Lean over the back edge of the table, keeping the apron behind it.
    head.position.z=.56*lean;
    head.position.y=breath+.049*cheer-.124*bite-.076*watching+.103*gulp+.022*cheer*sin(time*7.4)+.145*hiccup;
    head.rotation.set(.046+.097*watching-.096*gulp,.075*gaze+.021*sin(time*1.42),.022*sway+.064*cheer-.042*watching);
    head.scale.x=1+.047*chew;
    head.position.y-=.054*chew;
    head.rotation.z+=chew*(meal?.index===1?-.092:.092);
    for(const patch of cheeks){
      patch.scale.setScalar(1+.28*chew);
      patch.position.y=-.252+.041*chew;
    }
    body.scale.y=1-.016*sin(time*2.96);
    hat.rotation.z=.085+.035*sway+.067*cheer-.18*hiccup;
    const blink=clamp(1-Math.abs((time+.5)%3.67-2.83)*8.8);
    const closed=Math.max(blink*(1-watching),cheer,taste);
    for(const {eye,pupil,smile,s} of eyes) {
      eye.scale.y=Math.max(.01,1-closed*closed);
      eye.visible=closed<.78;
      smile.visible=!eye.visible;
      pupil.position.set(-s*(.034+.038*watching)+.047*gaze,-.042+.021*sway-.064*watching,.184);
    }
    for(const {hand,arm,s} of hands) {
      arm.visible=false;
      const wave=cheer*(.5+.5*sin(time*10+s*1.44));
      hand.position.set(s*(1.47-.076*bite),-1.141+wave*.193,.918);
      hand.rotation.z=s*(.094+.105*wave);
    }
    smile(.06+.68*cheer+1.04*bite+.82*hiccup+.095*chew,.46*bite+.92*gulp+1.36*hiccup+.54*chew);
    lips.position.set(0,-.386,1.025);
  }
  function place(aspect,p,reduced){
    const zoom=reduced?0:smooth(p/.25)*(1-smooth((p-.76)/.24));
    const size=Math.min(1.04,aspect*.705);
    group.scale.setScalar(size*(1+.378*zoom));
    group.position.set(0,aspect*.19+size*(1.19-.20*zoom),-5);
    return size;
  }
  update(0);
  return {group,update,place,reach,lips};
}
