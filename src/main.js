import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import './style.css';
import { createBackground } from './background.js';
import { createSantaFlight, santaGiftCount } from './santa.js';
import { createSnowman, createSnowGesture } from './snowman.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setClearColor(0x000000);
document.querySelector('#scene').append(renderer.domElement);
const scene = new THREE.Scene();
const backdrop=createBackground();
renderer.autoClear=false;
scene.fog = new THREE.FogExp2(0x061126, .025);
const camera = new THREE.PerspectiveCamera(42, 1, .1, 100);
camera.position.set(0, 3.7, 12);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 2.5, 0); controls.enableDamping = true;
// Keep the orbit near eye level so the tree stays anchored in the landscape.
controls.minPolarAngle = THREE.MathUtils.degToRad(76);
controls.maxPolarAngle = THREE.MathUtils.degToRad(85);
controls.enablePan = false;
controls.update();
scene.add(new THREE.HemisphereLight(0xb5d9ff, 0x142719, 2));
const light = new THREE.DirectionalLight(0xffe4aa, 3);
light.position.set(3, 7, 4); scene.add(light);
const tree = new THREE.Group(); scene.add(tree);
const trunkHeight=.96;
const trunk = new THREE.Mesh(
  new THREE.CylinderGeometry(.065,.115,trunkHeight,11),
  new THREE.MeshStandardMaterial({color:0x302820,roughness:1,flatShading:true})
);
trunk.position.y=trunkHeight/2;
tree.add(trunk);

// Short needle clusters follow radial, drooping branches rather than a solid cone.
const branches=300, particlesPerBranch=170, count=branches*particlesPerBranch;
const needlePositions=[],needleColors=[];
const twigPositions=[],twigColors=[],twigBranches=[];
const needles = new THREE.Group();
const color=new THREE.Color();
for(let i=0;i<count;i++){
  const branch=Math.floor(i/particlesPerBranch);
  const height=branch/(branches-1), y=.84+height*4.17;
  const angle=branch*2.39996;
  const tier=height*8+.19*Math.sin(angle);
  const layer=.72+.24*Math.cos(tier*2*Math.PI);
  const irregularity=.92+.12*Math.sin(branch*1.73);
  const reach=2.45*Math.pow(1-height,.84)*layer*irregularity+.025;
  const twig=Math.floor((i%particlesPerBranch)/17);
  const root=.18+.15*Math.floor(twig/2);
  const tip=Math.random();
  const along=root+(1-root)*tip*.85;
  const radius=reach*along;
  const side=twig%2===0?1:-1;
  const lateral=side*reach*(1-root)*tip*.47+(Math.random()-.5)*.11;
  const droop=(1-height)*(-.32*along+.29*along**4);
  if(i%particlesPerBranch===0&&branch%5===0&&height<.9){
    const bend=reach*.35;
    const end=reach*.61;
    const center=new THREE.Vector3(Math.cos(angle)*bend,y-.09,Math.sin(angle)*bend);
    const forkAngle=angle+.23*Math.cos(branch);
    twigPositions.push(
      Math.cos(angle)*.09,y,Math.sin(angle)*.09,...center,
      ...center,Math.cos(forkAngle)*end,y-.12,Math.sin(forkAngle)*end
    );
    for(const tint of [0x28251e,0x4a4030,0x4a4030,0x302e23]){
      color.setHex(tint);
      twigColors.push(color.r,color.g,color.b);
    }
    twigBranches.push(branch);
  }
  const spread=(Math.random()-.5)*(.08+.12*(1-tip));
  needlePositions.push(
    Math.cos(angle)*radius-Math.sin(angle)*lateral,
    y+droop+.09*tip+spread,
    Math.sin(angle)*radius+Math.cos(angle)*lateral
  );
  const clusterLight=.5+.5*Math.sin(branch*.53+twig*1.73);
  const lightness=.07+.11*along+.16*clusterLight*tip+.075*clusterLight+.035*Math.random();
  color.setHSL(.31+.1*(1-along)+.025*clusterLight,.38+.21*(1-clusterLight),lightness);
  needleColors.push(color.r,color.g,color.b);
}
const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=64;
const glowContext=glowCanvas.getContext('2d'),gradient=glowContext.createRadialGradient(32,32,0,32,32,32);
gradient.addColorStop(0,'white');gradient.addColorStop(.25,'#ffffffaa');gradient.addColorStop(1,'#ffffff00');glowContext.fillStyle=gradient;glowContext.fillRect(0,0,64,64);
const glowTexture=new THREE.CanvasTexture(glowCanvas);
function makePoints(positions,size,tint){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));return new THREE.Points(geometry,new THREE.PointsMaterial({color:tint,size,map:glowTexture,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));}
const foliage=makePoints(needlePositions,.062,0xffffff);
foliage.geometry.setAttribute('color',new THREE.Float32BufferAttribute(needleColors,3));
// Opaque needle cores occlude the sky while the silhouette stays granular.
foliage.material.setValues({vertexColors:true,transparent:false,alphaTest:.29,depthWrite:true,blending:THREE.NormalBlending});
needles.add(foliage);
const twigGeometry=new THREE.BufferGeometry();
twigGeometry.setAttribute('position',new THREE.Float32BufferAttribute(twigPositions,3));
twigGeometry.setAttribute('color',new THREE.Float32BufferAttribute(twigColors,3));
needles.add(new THREE.LineSegments(twigGeometry,new THREE.LineBasicMaterial({vertexColors:true})));
trunk.visible=false;
tree.add(needles);
const spiralPositions=[];
const spiralSamples=2400;
for(let i=0;i<spiralSamples;i++){
  const h=i/(spiralSamples-1), a=h*Math.PI*12, r=2.5*Math.pow(1-h,1.05);
  spiralPositions.push(Math.sin(a)*r,.24+h*4.86,Math.cos(a)*r);
}
const spiral=makePoints(spiralPositions,.055,0xe2edff);scene.add(spiral);
const garland=new THREE.Group();
const garlandGlow=makePoints(spiralPositions,.058,0xffc783);
garlandGlow.material.opacity=.52;
const bulbSpacing=19;
const bulbPositions=[];
for(let i=0;i<spiralSamples;i+=bulbSpacing){
  bulbPositions.push(...spiralPositions.slice(i*3,i*3+3));
}
const garlandBulbs=makePoints(bulbPositions,.11,0xffedc6);
garlandBulbs.material.opacity=1;
garland.add(garlandGlow,garlandBulbs);
tree.add(garland);
const silverPositions=[];
const silverSamples=1600, sparksPerSample=3;
for(let i=0;i<silverSamples;i++){
  const progress=i/(silverSamples-1);
  const angle=progress*Math.PI*11+.65;
  const radius=2.2*Math.pow(progress,1.18);
  for(let spark=0;spark<sparksPerSample;spark++){
    const scatter=spark===0?0:.08*progress+.035;
    silverPositions.push(
      Math.sin(angle)*radius+(Math.random()-.5)*scatter,
      5.1-progress*4.58+(Math.random()-.5)*scatter,
      Math.cos(angle)*radius+(Math.random()-.5)*scatter
    );
  }
}
const silverGarland=makePoints(silverPositions,.051,0xe3f3ff);
silverGarland.material.opacity=.68;
garland.add(silverGarland);
const starShape=new THREE.Shape();
for(let i=0;i<10;i++){
  const angle=Math.PI/2+i*Math.PI/5, radius=i%2===0?.23:.095;
  const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius;
  if(i===0)starShape.moveTo(x,y);else starShape.lineTo(x,y);
}
starShape.closePath();
const movingStar=new THREE.Group();
movingStar.add(new THREE.Mesh(
  new THREE.ExtrudeGeometry(starShape,{depth:.035,bevelSize:.018,bevelThickness:.018,bevelSegments:1}),
  new THREE.MeshStandardMaterial({color:0xd9eeff,emissive:0x648bca,emissiveIntensity:.65,roughness:.33})
));
movingStar.add(makePoints([0,0,0],.76,0x93caff));
scene.add(movingStar);
const topStar=movingStar.clone();
topStar.position.y=5.1;
tree.add(topStar);
const starGlint=makePoints([0,0,0],1.2,0xd9eeff);
starGlint.material.depthTest=false;
topStar.add(starGlint);
const impactTimes=[.85,1.49];
const landingDuration=2.12;
const ripples=impactTimes.map((time,index)=>{
  const points=[];
  for(let i=0;i<320;i++){
    const angle=i/320*Math.PI*2,radius=1+(Math.random()-.5)*.12;
    points.push(Math.cos(angle)*radius,0,Math.sin(angle)*radius);
  }
  const ring=makePoints(points,.035,0xbadfff);
  ring.position.set(index===0?.82:0,.055,2.5);
  scene.add(ring);
  return {ring,time,maxRadius:index===0?1.7:1.14};
});
function animateLanding(elapsed){
  const contact=.24;
  let height=contact;
  let x=0;
  if(elapsed<impactTimes[0]){
    const t=elapsed/impactTimes[0];
    x=THREE.MathUtils.lerp(-3.7,.82,Math.sin(t*Math.PI/2));
    height+=4.95*(1-t*t)+.65*Math.sin(t*Math.PI);
  }else if(elapsed<impactTimes[1]){
    const t=(elapsed-impactTimes[0])/(impactTimes[1]-impactTimes[0]);
    x=.82*(1-THREE.MathUtils.smoothstep(t,0,1));
    height+=4*.88*t*(1-t);
  }else{
    const t=Math.min(1,(elapsed-impactTimes[1])/(landingDuration-impactTimes[1]));
    height+=.42*Math.sin(t*Math.PI/2);
  }
  movingStar.position.set(x,height,2.5);
}
const basePositions=[];for(let i=0;i<900;i++){const a=i/900*Math.PI*2;basePositions.push(Math.cos(a)*2.45,.03,Math.sin(a)*2.45);}
const baseGlow=makePoints(basePositions,.045,0xb8dfff);scene.add(baseGlow);
for(let i=0;i<24;i++){
  const t=.08+Math.random()*.8,a=i*2.4,r=(1-t)*1.85;
  const ball=new THREE.Mesh(new THREE.SphereGeometry(.085,12,8),new THREE.MeshStandardMaterial({color:i%2?0xbf252d:0xd9a544,metalness:.65,roughness:.25}));
  ball.position.set(Math.cos(a)*r,.6+t*4,Math.sin(a)*r); tree.add(ball);
}
const ground=new THREE.Mesh(new THREE.CircleGeometry(22,96),new THREE.MeshStandardMaterial({color:0x38556b,roughness:1}));
ground.rotation.x=-Math.PI/2;scene.add(ground);
ground.material.transparent=true;
// Blend the near snow into the screen-space landscape below its treeline.
// gl_FragCoord starts at the bottom: keep mountains above 29% untouched.
ground.material.depthWrite=false;
const snowViewportHeight={value:1};
ground.material.onBeforeCompile=shader=>{
  shader.uniforms.snowViewportHeight=snowViewportHeight;
  shader.fragmentShader='uniform float snowViewportHeight;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
    diffuseColor.a *= 1.0 - smoothstep(0.21, 0.29, gl_FragCoord.y / snowViewportHeight);
    if (diffuseColor.a < 0.001) discard;
    #include <alphatest_fragment>
  `);
};
const snowSurface=ground.geometry.attributes.position;
for(let i=0;i<snowSurface.count;i++){const x=snowSurface.getX(i),y=snowSurface.getY(i),r=Math.hypot(x,y);snowSurface.setZ(i,Math.min(1,r/5)*(.08*Math.sin(x*.7)+.06*Math.cos(y*.5)));}ground.geometry.computeVertexNormals();
const snowCanvas=document.createElement('canvas');snowCanvas.width=snowCanvas.height=256;const snowContext=snowCanvas.getContext('2d');snowContext.fillStyle='#b4c7d3';snowContext.fillRect(0,0,256,256);for(let i=0;i<12000;i++){snowContext.fillStyle=Math.random()>.5?'#c6d5de':'#91aaba';snowContext.fillRect(Math.random()*256,Math.random()*256,1,1);}const snowMap=new THREE.CanvasTexture(snowCanvas);snowMap.wrapS=snowMap.wrapT=THREE.RepeatWrapping;snowMap.repeat.set(12,12);snowMap.colorSpace=THREE.SRGBColorSpace;ground.material.map=snowMap;
const aurora=new THREE.Mesh(new THREE.PlaneGeometry(65,25),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0},fade:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float time;uniform float fade;void main(){float w=sin(v.x*18.+sin(v.x*9.+time*.12)*2.);float c=pow(.5+.5*sin(v.x*63.+w*2.),3.);float b=exp(-pow((v.y-.5-w*.08)/.19,2.));gl_FragColor=vec4(.025,.7,.43,c*b*.5*fade);}' }));aurora.position.set(0,9,-18);scene.add(aurora);
const snowPositions=new Float32Array(1800*3);
for(let i=0;i<snowPositions.length;i+=3){snowPositions[i]=(Math.random()-.5)*25;snowPositions[i+1]=Math.random()*13;snowPositions[i+2]=(Math.random()-.5)*20;}
const snowGeo=new THREE.BufferGeometry();snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPositions,3));
const snow=new THREE.Points(snowGeo,new THREE.PointsMaterial({color:0xe0eeff,size:.035,map:glowTexture,transparent:true,opacity:.7}));scene.add(snow);

// Browser-provided serif fonts only: no proprietary font is bundled or distributed.
const digitGeo=new THREE.BufferGeometry();
const digitPositions=new Float32Array(6000*3);
digitGeo.setAttribute('position',new THREE.BufferAttribute(digitPositions,3));
const digits=new THREE.Points(digitGeo,new THREE.PointsMaterial({color:0xdec9ff,size:.04,map:glowTexture,depthWrite:false,blending:THREE.AdditiveBlending,transparent:true,opacity:.85}));
digits.visible=false;scene.add(digits);
const target=new Float32Array(digitPositions.length);
function setShape(shape){
  tree.visible=shape==='tree';digits.visible=!tree.visible;
  if(tree.visible)return;
  const canvas=document.createElement('canvas');canvas.width=400;canvas.height=500;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.font='bold 430px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(shape,200,265);
  const data=ctx.getImageData(0,0,400,500).data, samples=[];
  for(let y=0;y<500;y+=2)for(let x=0;x<400;x+=2)if(data[(y*400+x)*4+3]>128)samples.push([x,y]);
  for(let i=0;i<target.length;i+=3){const [x,y]=samples[Math.floor(Math.random()*samples.length)];target[i]=(x-200)/100;target[i+1]=(500-y)/100;target[i+2]=(Math.random()-.5)*.22;}
}
const LANDING=6, CIRCLE=7, FORMING=8, READY=9;
const hints=['比出 1，唤醒星尘','比出 2，让星光流动','比出 3，完成序章','握拳，将星尘聚拢','张开手掌，展开天地','拇指和食指捏合，唤落星星','星星正在落下…','松开拇指，用食指画圈','星光正在凝聚…','拇指和食指张开呈 L 形，召唤圣诞老人'];
let stage=0,stageAt=performance.now()/1000,world=0,formation=0,turn=0;
function enter(next){stage=next;stageAt=performance.now()/1000;path.length=0;candidate='';anchor=null;document.querySelector('#hint').textContent=hints[stage];document.querySelector('#step').textContent=`${[1,2,3,4,5,6,6,7,7,8][stage]} / 8`;if(stage>0&&stage<4)setShape(String(stage));if(stage===4)for(let i=0;i<target.length;i++)target[i]=(Math.random()-.5)*.15+(i%3===1?2.5:0);}
const gifts=[];let lastGift=-10;
function makeGift(origin, drift=null){
  if(gifts.length>=24){
    const old=gifts.shift().group;
    scene.remove(old);
    const materials=new Set();
    old.traverse(child=>{child.geometry?.dispose();if(child.material)materials.add(child.material);});
    materials.forEach(material=>material.dispose());
  }
  const group=new THREE.Group();
  group.position.copy(origin);
  const wrap=new THREE.MeshStandardMaterial({color:Math.random()>.5?0xb52640:0x286f55});
  const ribbon=new THREE.MeshStandardMaterial({color:0xe9c76f,metalness:.5,roughness:.3});
  group.add(new THREE.Mesh(new THREE.BoxGeometry(.35,.35,.35),wrap));
  group.add(new THREE.Mesh(new THREE.BoxGeometry(.07,.365,.365),ribbon));
  group.add(new THREE.Mesh(new THREE.BoxGeometry(.365,.365,.07),ribbon));
  scene.add(group);
  gifts.push({group,velocity:0,drift});
}
function dropGift(now){
  if(now-lastGift<1)return;
  lastGift=now;
  const angle=Math.random()*Math.PI*2,radius=1+Math.random()*1.6;
  makeGift(new THREE.Vector3(Math.cos(angle)*radius,7,Math.sin(angle)*radius));
}
const santa=createSantaFlight(scene,makePoints,(origin,index)=>{
  // Sample one landing per sector, with alternating distances from the trunk.
  const sector=(index+.2+Math.random()*.6)/santaGiftCount;
  const angle=THREE.MathUtils.lerp(-.12,Math.PI+.12,sector);
  const radius=(index%2===0?1.25:2.17)+Math.random()*.48;
  const landing=new THREE.Vector3(-Math.cos(angle)*radius,.18,Math.sin(angle)*radius);
  const fallTime=Math.sqrt(2*(origin.y-landing.y)/6);
  makeGift(origin,landing.sub(origin).setY(0).multiplyScalar(1/fallTime));
});
const santaButton=document.querySelector('#santa');
const snowman=createSnowman(scene);
const snowGesture=createSnowGesture();
const snowmanButton=document.querySelector('#snowman');
const snowmanLabels=['堆雪球底座','堆雪人身体','放上雪人头','戴帽子和围巾','雪人完成'];
const snowmanHint=document.createElement('p');
snowmanHint.setAttribute('role','status');
snowmanButton.after(snowmanHint);
snowmanButton.onclick=()=>{if(stage===READY)snowman.advance(performance.now()/1000);};
santaButton.onclick=()=>{if(stage===READY)santa.start(performance.now()/1000);};
function advance(){if(stage===CIRCLE)spiralDirection=1;if(stage<LANDING||stage===CIRCLE)enter(stage+1);else if(stage===READY)dropGift(performance.now()/1000);}
document.querySelector('#next').onclick=advance;
document.querySelector('#reset').onclick=()=>{santa.reset();for(const g of gifts){scene.remove(g.group);g.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}gifts.length=0;world=formation=0;turn=0;lastGift=-10;enter(0);};
addEventListener('keydown',e=>{if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();advance();}});
let candidate='',since=0,lastSeen=0,anchor=null,lastIndexPose=-Infinity,activeHand='';
let starFlash=0;
let santaLatched=false;
const path=[];
function circleDirection(samples){
  if(samples.length<7)return 0;
  const xs=samples.map(p=>p.x),ys=samples.map(p=>p.y);
  const width=Math.max(...xs)-Math.min(...xs),height=Math.max(...ys)-Math.min(...ys);
  if(Math.min(width,height)<.036||Math.min(width,height)/Math.max(width,height)<.29)return 0;
  const cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2;
  let sweep=0,travel=0,radius=0;
  for(let i=1;i<samples.length;i++){
    const a=samples[i-1],b=samples[i];
    const ax=a.x-cx,ay=a.y-cy,bx=b.x-cx,by=b.y-cy;
    const angle=Math.atan2(ax*by-ay*bx,ax*bx+ay*by);
    sweep+=angle;travel+=Math.abs(angle);radius+=Math.hypot(bx,by);
  }
  const first=samples[0],last=samples.at(-1);
  const closure=Math.hypot(last.x-first.x,last.y-first.y);
  return Math.abs(sweep)>4.35&&Math.abs(sweep)>travel*.76&&closure<1.55*radius/(samples.length-1)?Math.sign(sweep):0;
}
let spiralDirection=1;
function observe(p,now){if(!p){candidate='';path.length=0;anchor=null;document.querySelector('#gesture').textContent='请将单手放入画面';return;}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),palm=dist(p[0],p[9]);const f=[8,12,16,20].map(t=>dist(p[t],p[0])>dist(p[t-2],p[0])+palm*.18);
let pose=f.every(Boolean)?'open':f.every(v=>!v)?'fist':f.join()==='true,false,false,false'?'1':f.join()==='true,true,false,false'?'2':f.join()==='true,true,true,false'?'3':'';
const dressSnowman=stage===READY&&snowman.count===3&&pose==='2'&&dist(p[8],p[12])>palm*.38;
if(dressSnowman)pose='dressSnowman';
else if(pose==='2'&&dist(p[4],p[5])>palm*.75)pose='3';
const pinched=dist(p[4],p[8])<palm*.35;
if(stage===5&&pinched)pose='pinch';
if(stage===READY&&pose==='1'&&dist(p[4],p[5])>palm*.73&&dist(p[4],p[8])>palm*.85)pose='santa';
if(now-lastSeen>.35){candidate='';path.length=0;anchor=null;}lastSeen=now;
if(candidate!==pose){candidate=pose;since=now;}
document.querySelector('#gesture').textContent=`${activeHand==='Right'?'右手':activeHand==='Left'?'左手':'手势'}：${({open:'张掌',fist:'握拳',pinch:'捏合',santa:'召唤圣诞老人',dressSnowman:'V 手势'})[pose]||pose||'未确定'}`;
if(dressSnowman){
  anchor=null;
  path.length=0;
  if(now-since>=.3)snowman.advance(now);
  return;
}
const expected=['1','2','3','fist','open','pinch'][stage];
if(expected===pose&&pose&&now-since>(stage===5?.13:.55)&&now-stageAt>(stage===5?.25:.85)){advance();return;}
if(stage===CIRCLE){
  if(pose==='1'&&!pinched){
    lastIndexPose=now;
    const tip={x:p[8].x*(video.videoWidth/video.videoHeight||4/3),y:p[8].y,t:now};
    const previousTip=path.at(-1);
    if(!previousTip||Math.hypot(tip.x-previousTip.x,tip.y-previousTip.y)>.003){
      path.push(tip);
    }
    while(path.length&&now-path[0].t>3)path.shift();
    // Evaluate shorter windows too, so the approach to the circle can be ignored.
    for(let start=path.length-7;start>=0;start--){
      const direction=circleDirection(path.slice(start));
      if(direction){spiralDirection=direction;enter(FORMING);break;}
    }
  }else if(now-lastIndexPose>.24)path.length=0;
}
if(pose!=='santa')santaLatched=false;
if(pose==='santa'&&!santaLatched&&now-since>.28){
  santaLatched=true;
  santa.start(now);
}
if(stage===READY&&pose==='1'){
  if(path.length)turn-=(p[8].x-path[0])*7;
  path[0]=p[8].x;
}else if(stage===READY)path.length=0;
if(stage===READY&&pinched){
  starFlash=1;
  anchor=null;
}else if(stage===READY&&pose==='open'){
  if(anchor===null)anchor=p[9].x;
  if(Math.abs(p[9].x-anchor)>.11&&now-lastGift>=1){
    dropGift(now);
    anchor=p[9].x;
  }
}else anchor=null;
}
enter(0);
const video=document.querySelector('#video'), button=document.querySelector('#camera'),status=document.querySelector('#status');
let landmarker,stream,enabled=false,lastVideoTime=-1,lastDetection=0;
function stopCamera(){enabled=false;stream?.getTracks().forEach(track=>track.stop());stream=null;video.srcObject=null;video.classList.remove('active');button.textContent='开启摄像头';status.textContent='摄像头已关闭';observe(null,0);}
button.onclick=async()=>{
  if(enabled){stopCamera();return;}
  button.disabled=true;status.textContent='正在加载手部模型并请求摄像头…';
  try{
    if(!landmarker){
      const vision=await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm');
      landmarker=await HandLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},runningMode:'VIDEO',numHands:2});
    }
    stream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480},audio:false});
    video.srcObject=stream;await video.play();enabled=true;video.classList.add('active');button.textContent='关闭摄像头';
  }catch(error){stopCamera();status.textContent=`开启失败：${error.message}。仍可用按钮查看小样。`;}
  finally{button.disabled=false;}
};
function resize(){renderer.setSize(innerWidth,innerHeight);snowViewportHeight.value=renderer.domElement.height;backdrop.resize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
addEventListener('pagehide',()=>{stopCamera();landmarker?.close();});
let previous=performance.now(),fpsTime=previous,frames=0;
renderer.setAnimationLoop(now=>{
  const dt=Math.min((now-previous)/1000,.05);previous=now;
  for(let i=1;i<snowPositions.length;i+=3){snowPositions[i]-=dt*.5;if(snowPositions[i]<0)snowPositions[i]=13;}
  snowGeo.attributes.position.needsUpdate=true;
  if(digits.visible){for(let i=0;i<digitPositions.length;i++)digitPositions[i]+=(target[i]-digitPositions[i])*(1-Math.exp(-dt*5));digitGeo.attributes.position.needsUpdate=true;}
  if(enabled&&video.readyState>=2&&video.currentTime!==lastVideoTime&&now-lastDetection>(stage===CIRCLE?38:65)){
    lastVideoTime=video.currentTime;lastDetection=now;
    try{
      const result=landmarker.detectForVideo(video,now);
      const right=result.handedness.findIndex(hand=>hand[0]?.categoryName==='Right');
      const selected=right>=0?right:0;
      const hand=result.handedness[selected]?.[0]?.categoryName??'';
      if(hand!==activeHand){candidate='';path.length=0;anchor=null;activeHand=hand;}
      const canBuildSnowman=stage===READY&&snowman.count<3;
      const didScoop=canBuildSnowman&&snowGesture.update(result.landmarks,now/1000,video.videoWidth/video.videoHeight||4/3);
      if(canBuildSnowman&&(result.landmarks.length===2||snowGesture.armed)){
        candidate='';path.length=0;anchor=null;
        if(didScoop)snowman.advance(now/1000);
        document.querySelector('#gesture').textContent=result.landmarks.length===2?'已识别双手':'请让两只手都留在画面里';
      }else{
        snowGesture.reset();
        observe(result.landmarks[selected],now/1000);
      }
      status.textContent='手势运行中 · 视频仅本地处理';
    }
    catch(error){stopCamera();status.textContent=`追踪失败：${error.message}`;}
  }
  const seconds=now/1000;
  world+=((stage>=5?1:0)-world)*(1-Math.exp(-dt*.9));renderer.setClearColor(new THREE.Color(0x08162f).multiplyScalar(world));scene.fog.density=.025*world;scene.fog.color.copy(new THREE.Color(0x08162f).multiplyScalar(world));ground.visible=world>.001;ground.material.opacity=world;snow.visible=world>.01;snow.material.opacity=world*.7;aurora.material.uniforms.time.value=seconds;aurora.material.uniforms.fade.value=world;
  const elapsed=Math.max(0,seconds-stageAt);
  formation=stage===FORMING?Math.min(1,elapsed/9):stage===READY?1:0;
  tree.visible=formation>0;
  digits.visible=stage>0&&stage<5;
  baseGlow.visible=stage>=FORMING;
  spiral.visible=stage===FORMING;
  movingStar.visible=stage>=LANDING&&stage<=FORMING;
  for(const {ring,time,maxRadius} of ripples){
    const age=elapsed-time;
    ring.visible=stage===LANDING&&age>=0&&age<.62;
    if(ring.visible){
      const progress=age/.62;
      ring.scale.setScalar(.18+maxRadius*(1-(1-progress)**2));
      ring.material.opacity=.88*(1-progress)**1.4;
    }
  }
  if(stage===LANDING||stage===CIRCLE){
    animateLanding(stage===LANDING?elapsed:landingDuration);
    if(stage===LANDING&&elapsed>=landingDuration)enter(CIRCLE);
  }else if(stage===FORMING){
    const sample=formation*(spiralSamples-1),index=Math.floor(sample);
    const trailLength=Math.min(index+1,860);
    spiral.geometry.setDrawRange(index+1-trailLength,trailLength);
    spiral.scale.x=spiralDirection;
    movingStar.position.fromArray(spiralPositions,index*3);
    const next=(Math.min(index+1,spiralSamples-1))*3;
    const blend=sample-index;
    movingStar.position.x=spiralDirection*THREE.MathUtils.lerp(movingStar.position.x,spiralPositions[next],blend);
    movingStar.position.y=THREE.MathUtils.lerp(movingStar.position.y,spiralPositions[next+1],blend)
      +.42*(1-THREE.MathUtils.smoothstep(formation,0,.035));
    movingStar.position.z=THREE.MathUtils.lerp(movingStar.position.z,spiralPositions[next+2],blend);
    if(formation>=1)enter(READY);
  }
  movingStar.quaternion.copy(camera.quaternion);
  foliage.geometry.setDrawRange(0,Math.floor(formation*count));
  const grownBranches=formation*branches;
  const visibleTwigs=twigBranches.filter(branch=>branch<grownBranches).length;
  twigGeometry.setDrawRange(0,visibleTwigs*4);
  const trunkGrowth=THREE.MathUtils.smoothstep(formation,.01,.18);
  trunk.visible=trunkGrowth>0;
  trunk.scale.y=trunkGrowth;
  trunk.position.y=trunkHeight*trunkGrowth/2;
  const litSamples=Math.floor(formation*(spiralSamples-1))+1;
  garland.visible=formation>0;
  garland.scale.x=spiralDirection;
  garlandGlow.geometry.setDrawRange(0,litSamples);
  garlandBulbs.geometry.setDrawRange(0,Math.ceil(litSamples/bulbSpacing));
  garlandGlow.material.opacity=.52+.07*Math.sin(seconds*1.5);
  const silverProgress=stage===READY
    ? THREE.MathUtils.smoothstep(Math.max(0,seconds-stageAt),0,3.2)
    : 0;
  silverGarland.geometry.setDrawRange(0,Math.floor(silverProgress*silverSamples)*sparksPerSample);
  tree.children.forEach(child=>{if(child!==needles&&child!==trunk&&child!==topStar&&child!==garland)child.visible=child.position.y<formation*5.2;});
  topStar.visible=stage===READY&&!movingStar.visible;
  topStar.rotation.y=seconds*.35;
  topStar.scale.setScalar(1+Math.sin(seconds*3)*.09);
  starFlash=stage===READY?Math.max(0,starFlash-dt*1.8):0;
  const twinkle=(.5+.5*Math.sin(seconds*4.3))**9;
  const glint=Math.max(twinkle,starFlash);
  starGlint.material.opacity=.08+.78*glint;
  starGlint.material.size=.85+.65*glint;
  tree.rotation.y+=(turn-tree.rotation.y)*(1-Math.exp(-dt*5));
  if(stage!==READY&&snowman.count)snowman.reset();
  snowmanButton.disabled=stage!==READY||snowman.count===4;
  snowmanHint.hidden=stage!==READY;
  const instruction=snowman.count===4?'雪人已完成':snowman.count===3?'单手比 V，保持片刻':'';
  const snowInstruction=instruction||(snowGesture.armed?'现在把双手向内合拢':'两手入镜，先向两侧分开');
  const snowProgress=`雪人 ${snowman.count}/4 · ${snowInstruction}${snowman.count<4?`（${snowmanLabels[snowman.count]}）`:''}`;
  if(snowmanHint.textContent!==snowProgress)snowmanHint.textContent=snowProgress;
  const snowmanLabel=snowmanLabels[snowman.count];
  if(snowmanButton.textContent!==snowmanLabel)snowmanButton.textContent=snowmanLabel;
  snowman.update(seconds);
  santaButton.disabled=stage!==READY;
  santa.update(seconds);
  for(const gift of gifts){
    if(gift.group.position.y<=.18&&Math.abs(gift.velocity)<=.05)continue;
    gift.velocity-=dt*6;
    gift.group.position.y+=gift.velocity*dt;
    if(gift.drift){
      gift.group.position.addScaledVector(gift.drift,dt);
      gift.group.rotation.y+=dt*2;
    }
    if(gift.group.position.y<.18){
      gift.group.position.y=.18;
      gift.velocity=Math.abs(gift.velocity)>.6?-gift.velocity*.18:0;
      gift.drift=null;
    }
  }
  frames++;if(now-fpsTime>1000){document.querySelector('#metrics').textContent=`${Math.round(frames*1000/(now-fpsTime))} FPS`;fpsTime=now;frames=0;}
  aurora.visible=false;
  backdrop.update(seconds,world);
  controls.update();renderer.clear();renderer.render(backdrop.scene,backdrop.camera);renderer.clearDepth();renderer.render(scene,camera);
});
