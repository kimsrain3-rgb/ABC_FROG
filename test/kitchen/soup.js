import * as T from './three.module.min.js';

const {PI,sin,cos} = Math;
const TAU=PI*2;
const ink=0x57352a, pearl=0xfff4cc, jade=0x409689;
const bands=new T.DataTexture(new Uint8Array([25,70,158,245]),4,1,T.RedFormat);
bands.minFilter=bands.magFilter=T.NearestFilter;
bands.needsUpdate=true;
const clay=new T.MeshToonMaterial({vertexColors:true,gradientMap:bands});
const paint=new T.MeshBasicMaterial({vertexColors:true});
const outline=new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide});
const mist=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.61,depthWrite:false});

// Merge by rigid part and finish. The enamel, illustration and ink each cost one draw.
export function sculpt(parent,name,build){
  const node=new T.Group();
  node.name=name;
  parent.add(node);
  const batches=new Map();
  const pos=new T.Vector3(),normal=new T.Vector3(),rgb=new T.Color();
  const euler=new T.Euler(),quat=new T.Quaternion();
  const origin=[0,0,0],unit=[1,1,1];
  const sphere=new T.SphereGeometry(1,12,8),smallSphere=new T.SphereGeometry(1,8,5);
  function shape(g,color,center=origin,scale=unit,angles=origin,edge=0,mat=clay){
    const {position:p,normal:n}=g.attributes;
    quat.setFromEuler(euler.set(...angles));
    function emit(finish,shade,pad){
      if(!batches.has(finish))batches.set(finish,{xyz:[],rgb:[],norm:[],idx:[]});
      const b=batches.get(finish),base=b.xyz.length/3;
      rgb.setHex(shade);
      for(let i=0;i<p.count;i++){
        pos.fromBufferAttribute(p,i);
        normal.fromBufferAttribute(n,i);
        pos.set(pos.x*scale[0],pos.y*scale[1],pos.z*scale[2]).applyQuaternion(quat);
        normal.set(normal.x/scale[0],normal.y/scale[1],normal.z/scale[2]).normalize().applyQuaternion(quat);
        if(pad)pos.addScaledVector(normal,pad);
        b.xyz.push(pos.x+center[0],pos.y+center[1],pos.z+center[2]);
        b.rgb.push(rgb.r,rgb.g,rgb.b);
        if(finish===clay)b.norm.push(normal.x,normal.y,normal.z);
      }
      for(const i of g.index.array)b.idx.push(i+base);
    }
    emit(mat,color,0);
    if(edge)emit(outline,ink,edge);
    if(g!==sphere&&g!==smallSphere)g.dispose();
  }
  function oval(p,s,c,edge=0,rot=origin,mat=clay){
    shape(Math.max(...s)>.21?sphere:smallSphere,c,p,s,rot,edge,mat);
  }
  function dab(p,s,c,rot=origin){oval(p,s,c,0,rot,paint)}
  function tube(points,r,c,edge=0,mat=paint,steps=12){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    shape(new T.TubeGeometry(curve,steps,r,7,false),c,origin,unit,origin,edge,mat);
    for(const p of [points[0],points.at(-1)])oval(p,[r,r,r],c,0,origin,mat);
  }
  function lathe(profile,c,edge=0){
    shape(new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),56),c,origin,unit,origin,edge);
  }
  function band(radius,y,r,c,edge=0,mat=clay){
    shape(new T.TorusGeometry(radius,r,8,56),c,[0,y,0],unit,[-PI/2,0,0],edge,mat);
  }
  build({shape,oval,dab,tube,lathe,band});
  sphere.dispose();
  smallSphere.dispose();
  for(const [mat,b] of batches){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(b.xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(b.rgb,3));
    if(mat===clay)g.setAttribute('normal',new T.Float32BufferAttribute(b.norm,3));
    g.setIndex(b.idx);
    node.add(new T.Mesh(g,mat));
  }
  return node;
}

function vessel(parent,serving){
  return sculpt(parent,serving?'Petal bowl':'Poppy pot',({lathe,band,tube,oval,dab})=>{
    if(serving){
      lathe([[0,0],[1.07,0],[1.16,.05],[1.16,.16],[1.43,.29],[1.76,.49],
        [2.04,.78],[2.25,1.10],[2.38,1.50],[2.42,1.78],[2.34,1.81],
        [2.23,1.58],[2.13,1.32],[1.73,1.18],[1.06,1.08],[0,1.07]],0xffedc4,.034);
      band(1.126,.124,.048,jade,.013);
      band(2.36,1.443,.035,0x83bfa0);
      band(2.384,1.783,.09,jade,.032);
      band(2.443,1.804,.028,0xa2e2c0);
      for(let i=0;i<19;i++){
        const a=i*TAU/19;
        for(const s of [-1,1]){
          const b=a+s*.034;
          oval([2.287*sin(b),1.18,2.287*cos(b)],[.068,.139,.036],jade,0,[-.32,a,-s*.52]);
        }
        dab([2.297*sin(a+.162),1.22,2.297*cos(a+.162)],[.048,.055,.034],0xea8644,[0,a+.162,0]);
      }
    }else{
      lathe([[0,0],[1.82,0],[2.01,.054],[2.17,.17],[2.265,.36],[2.304,.65],
        [2.35,1.49],[2.38,1.78],[2.32,1.816],[2.24,1.772],[2.19,1.36],[0,1.31]],0xf35337,.038);
      band(2.306,1.77,.148,0x6b372a,.032);
      band(2.313,1.812,.126,0xffebbd);
      band(2.347,1.462,.032,0xffc587);
      band(2.225,.32,.057,0xb1372a);
      // Looped enamel handles with warm brass rivets.
      for(const s of [-1,1]){
        const path=[[2.14,1.27,-.55],[2.75,1.42,-.60],[3.18,1.45,-.38],
          [3.27,1.46,0],[3.17,1.45,.39],[2.75,1.42,.6],[2.14,1.27,.55]];
        tube(path.map(([x,y,z])=>[s*x,y,z]),.155,0xd9402a,.037,clay,22);
        tube([[s*2.85,1.564,.56],[s*3.12,1.583,.426],[s*3.26,1.602,.1]],.025,0xffac68);
        for(const sign of [-1,1]){
          oval([s*2.265,1.26,sign*.56],[.145,.209,.205],0x96442d,.019);
          oval([s*2.365,1.30,sign*.62],[.075,.112,.107],0xffb551,.018);
        }
      }
      // Hand-painted daisy on the curved front of the pot.
      for(let i=0;i<8;i++){
        const a=i*PI/4, x=.269*sin(a), y=.888+.26*cos(a);
        dab([x,y,2.316+(y-.89)*.05-x*x*.211],[.093,.154,.036],pearl,[0,0,-a]);
      }
      oval([0,.89,2.332],[.15,.15,.052],0xffc544,.014);
      for(const s of [-1,1]){
        dab([.637*s,.9,2.231],[.062,.063,.036],0xffd990);
        dab([.884*s,.9,2.146],[.043,.043,.036],pearl);
      }
      tube([[-1.731,.619,1.526],[-1.75,.935,1.531],[-1.743,1.242,1.56]],.056,0xff9562);
      dab([-1.499,1.265,1.798],[.057,.059,.06],0xffc280);
    }
    tube([[-1.89,1.889,1.431],[-1.47,1.892,1.875],[-.877,1.887,2.182]],.026,0xfffbdc);
  });
}

function garnishes(parent,batch=-1){
  // Divide only the serving bowl into portions. The pot keeps its single batch.
  let i=0;
  const skip=()=>batch>=0&&i++%3!==batch;
  return sculpt(parent,batch<0?'Garden vegetables':'Portion '+batch,({oval,dab,tube})=>{
    for(const [x,z,r] of [[-1.29,.37,.341],[.66,.93,.315],[1.27,-.91,.304]]){
      if(skip())continue;
      oval([x,0,z],[r,.165,r],0xf76024,.018);
      oval([x,.097,z],[r*.927,.084,r*.92],0xff9633);
      dab([x,.167,z],[r*.505,.032,r*.507],0xffc052);
      dab([x-.103,.175,z-.04],[.06,.022,.042],0xffdf7b);
    }
    for(const [x,z] of [[-.48,.889],[1.57,.063],[-.4,-1.48]]){
      if(skip())continue;
      oval([x,0,z],[.34,.204,.266],0xef492d,.018,[0,.3,0]);
      dab([x-.083,.18,z+.03],[.093,.033,.055],0xffb892,[0,.56,.21]);
    }
    for(const [x,z] of [[-.941,-.872],[.048,1.511],[1.032,-.46]]){
      if(skip())continue;
      const arc=(r,h)=>Array.from({length:7},(_,i)=>{
        const a=i*.43+.41;
        return [x+cos(a)*r,h,z+sin(a)*r];
      });
      tube(arc(.405,.04),.083,0xce80ac,.012,clay);
      tube(arc(.361,.103),.051,0xffebc3);
    }
    for(const [x,z] of [[-1.47,-.58],[.41,-1.4],[1.29,.759],[-1.074,1.185],[.27,-.717]]){
      if(skip())continue;
      oval([x,.041,z],[.145,.141,.145],0x81b63b,.014);
      dab([x-.047,.165,z],[.039,.022,.042],0xdde976);
    }
    if(batch<0||batch===2)for(const a of [-.46,1.54,3.82]){
      const x=.259*sin(a),z=.259*cos(a);
      oval([x,.147,z],[.171,.083,.317],0x5aab47,.016,[0,a,0]);
      tube([[x*.15,.19,z*.15],[x,.233,z],[x*1.78,.205,z*1.78]],.02,0xb4df59);
    }
    for(const [a,r] of [[.75,1.85],[-1.17,1.81],[.045,.858],[2.39,1.49],[-2.6,.99]]){
      if(skip())continue;
      const path=Array.from({length:5},(_,i)=>[sin(a+i*.102)*r,.041,cos(a+i*.102)*r]);
      tube(path,.028,0xffdf71);
    }
  });
}

function woodenSpoon(parent){
  return sculpt(parent,'Ladle',({oval,tube,dab})=>{
    oval([0,-.087,0],[.462,.161,.524],0xc57735,.031,[.15,.08,-.1]);
    oval([0,-.014,.006],[.407,.104,.453],0xe89946,0,[.15,.08,-.1]);
    const points=[[.04,-.118,-.18],[.246,.255,-.24],[.534,.814,-.268],[.945,1.648,-.269],[1.122,1.928,-.256]];
    tube(points,.133,0xc47a3e,.026,clay,16);
    tube([[.18,.23,-.139],[.471,.81,-.155],[.871,1.609,-.165]],.022,0xf3b664);
    tube([[.353,.284,-.17],[.513,.599,-.169],[.682,.956,-.17]],.015,0x9d572f);
    oval([1.04,1.773,-.245],[.193,.342,.149],0xd68c49,.027,[0,0,-.48]);
    dab([1.096,1.864,-.094],[.073,.087,.018],0x774320,[0,0,-.48]);
    tube([[.866,1.676,-.155],[.917,1.855,-.152],[1.035,1.998,-.161]],.024,0xffce7d);
  });
}

// A little enamel tasting spoon. The handle and its contents share the same
// pivot at the centre of the cup, so the fingers never slide along the shaft.
export function makeTastingSpoon(){
  const group=new T.Group();
  group.name='Tasting spoon';
  sculpt(group,'Cream enamel and cherry handle',({oval,tube,dab,lathe,band})=>{
    lathe([[0,-.184],[.19,-.166],[.32,-.118],[.405,-.048],[.437,.013],
      [.414,.054],[.381,.027],[.35,-.018],[.26,-.067],[.14,-.099],[0,-.111]],pearl,.027);
    band(.421,.028,.028,jade,.012);
    tube([[.36,-.057,0],[.56,-.015,0],[.84,.123,0],[1.4,.382,0],[1.94,.60,0]],
      .095,0xd68b46,.028,clay);
    tube([[.64,.086,.072],[.976,.243,.077],[1.46,.454,.075]],.019,0xffcf7b);
    oval([1.787,.519,0],[.394,.164,.144],0xe95038,.029,[0,0,.38]);
    dab([1.98,.657,.078],[.104,.034,.059],0xffb56b,[0,0,.38]);
  });
  const food=sculpt(group,'A spoonful',({oval,dab})=>{
    oval([0,.042,0],[.396,.094,.391],0xffb423);
    oval([-.108,.13,.029],[.144,.108,.148],0xff6626,.016);
    oval([.129,.115,.049],[.101,.104,.108],0xa7d73e,.014);
    dab([-.153,.213,.082],[.058,.023,.034],0xffd795);
    dab([.106,.19,.113],[.031,.019,.028],0xf6ffbf);
  });
  const grip=new T.Object3D();
  grip.name='Spoon grip';
  grip.position.set(1.516,.394,.096);
  group.add(grip);
  return {group,food,grip};
}

export function makeSoup(serving=false){
  const group=new T.Group();
  group.name=serving?'Veggie soup':'Soup pot';
  vessel(group,serving);
  const surface=serving?1.667:1.603;
  const broth=sculpt(group,'Golden broth',({shape,band})=>{
    shape(new T.CylinderGeometry(2.305,2.18,.15,56),0xffb734,[0,surface-.075,0],[1,1,1],[0,0,0],0,paint);
    band(2.096,surface,.031,0xffd659,0,paint);
  });
  const greens=serving?new T.Group():garnishes(group);
  if(serving){
    greens.name='Garden vegetables';
    group.add(greens);
    for(let i=0;i<3;i++)garnishes(greens,i);
  }
  const ladle=serving?null:woodenSpoon(group);
  const bubbles=[];
  if(!serving){
    const bubble=sculpt(group,'Simmer',({oval,dab})=>{
      oval([0,0,0],[1,.876,1],0xffda59);
      dab([-.275,.769,.213],[.24,.104,.193],0xfffaab);
    });
    for(let i=0;i<9;i++){
      const b=i?bubble.clone():bubble;
      if(i)group.add(b);
      const a=i*2.398,r=1.82-(i%3)*.511;
      b.position.set(r*sin(a),surface,r*cos(a));
      bubbles.push(b);
    }
  }
  const wisps=[-1,0,1].map((s,i)=>{
    const wisp=sculpt(group,'Steam',({tube})=>{
      tube([[0,0,0],[-.101,.187,0],[.029,.461,0],[.114,.682,0],[.029,.917,0]],
        .051,0xfffbe4,0,mist,16);
    });
    wisp.position.z=-.612-(i%2)*.45;
    return wisp;
  });
  let turn=0,wasStirring=false;
  function update(time,stir=false,progress=0,eaten=0){
    const t=stir?Math.min(1,Math.max(0,progress)):0;
    const phase=TAU*(t*t*(3-2*t));
    if(!stir&&wasStirring)turn=(turn+PI*.681)%TAU;
    wasStirring=stir;
    greens.position.y=surface+.015+.018*sin(time*2.6)-.597*eaten;
    if(serving){
      broth.visible=greens.visible=eaten<1;
      broth.position.y=-.597*eaten;
      const radius=1-.16*eaten-.23*eaten**3-.61*eaten**12;
      broth.scale.x=broth.scale.z=Math.max(.001,radius);
      greens.scale.set(Math.max(.001,radius),1,Math.max(.001,radius));
      greens.children.forEach((portion,i)=>{
        const fade=Math.max(0,Math.min(1,3*eaten-i));
        portion.visible=fade<1;
        portion.scale.y=1-.8*fade;
        portion.position.y=-.29*fade;
      });
    }
    greens.rotation.y=turn+phase*.3405+.032*sin(time*1.64);
    if(ladle){
      ladle.position.set(.985*cos(phase+.84),surface+.058+.037*sin(phase),-.916*sin(phase+.84));
      ladle.rotation.z=.111*sin(phase)+.023*sin(time*2);
      ladle.rotation.x=-.11*cos(phase)+.092;
    }
    bubbles.forEach((b,i)=>{
      const f=(time*(.716+(i%4)*.086)+i*.628)%1;
      const size=(.078+.051*(i%3))*Math.pow(sin(f*PI),.675);
      b.scale.setScalar(Math.max(.001,size));
      b.position.y=surface-.034+.092*f+.058*sin(f*PI);
      b.visible=f<.947;
    });
    wisps.forEach((w,i)=>{
      const f=(time*.51+.295*i)%1,s=sin(PI*f);
      w.scale.set(.7,(s*.857+.018)*(1-eaten),.7);
      w.position.x=(i-1)*1.127+.137*sin(time*2.495+i*2);
      w.position.y=surface+.153+f*.92;
      w.visible=eaten<1&&f>.04&&f<.957;
    });
  }
  update(0);
  return {group,update,ladle};
}
