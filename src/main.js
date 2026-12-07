import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import './style.css';
import { createBackground } from './background.js';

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
scene.add(new THREE.HemisphereLight(0xb5d9ff, 0x142719, 2));
const light = new THREE.DirectionalLight(0xffe4aa, 3);
light.position.set(3, 7, 4); scene.add(light);
const tree = new THREE.Group(); scene.add(tree);
const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.12, .23, .8, 12), new THREE.MeshStandardMaterial({color:0x614332}));
trunk.position.y=.4; tree.add(trunk);

// Short needle clusters follow radial, drooping branches rather than a solid cone.
const count=42000;
const needlePositions=[],needleColors=[];
const needles = new THREE.Group();
const dummy=new THREE.Object3D(), color=new THREE.Color();
for(let i=0;i<count;i++){
  const level=Math.floor(i/180)%234/234*14, y=.55+level*.32;
  const angle=Math.floor(i/180)*2.39996;
  const reach=(1-level/15)*1.95;
  const t=Math.pow(Math.random(),.65), radius=reach*t;
  const lateral=(Math.random()-.5)*reach*.34*(1-t);
  dummy.position.set(Math.cos(angle)*radius-Math.sin(angle)*lateral,y-.25*t+.08*Math.sin(t*6),Math.sin(angle)*radius+Math.cos(angle)*lateral);
  dummy.rotation.set(Math.cos(angle)*.8,angle,Math.sin(angle)*.8);
  dummy.scale.setScalar(.65+Math.random()*.8); dummy.updateMatrix();
  needlePositions.push(...dummy.position.toArray());
  color.setHSL(.29+Math.random()*.065,.45+Math.random()*.3,.13+Math.random()*.16);
  needleColors.push(color.r,color.g,color.b);
}
const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=64;
const glowContext=glowCanvas.getContext('2d'),gradient=glowContext.createRadialGradient(32,32,0,32,32,32);
gradient.addColorStop(0,'white');gradient.addColorStop(.25,'#ffffffaa');gradient.addColorStop(1,'#ffffff00');glowContext.fillStyle=gradient;glowContext.fillRect(0,0,64,64);
const glowTexture=new THREE.CanvasTexture(glowCanvas);
function makePoints(positions,size,tint){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));return new THREE.Points(geometry,new THREE.PointsMaterial({color:tint,size,map:glowTexture,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));}
const foliage=makePoints(needlePositions,.035,0xffffff);foliage.geometry.setAttribute('color',new THREE.Float32BufferAttribute(needleColors,3));foliage.material.vertexColors=true;needles.add(foliage);
trunk.visible=false;
tree.add(needles);
const spiralPositions=[];
for(let i=0;i<2400;i++){const h=i/2399,a=h*Math.PI*12,r=2.5*Math.pow(1-h,.82);spiralPositions.push(Math.cos(a)*r,.08+h*5,Math.sin(a)*r);}
const spiral=makePoints(spiralPositions,.045,0xe2edff);scene.add(spiral);
const movingStar=makePoints([0,0,0],.48,0xffffff);scene.add(movingStar);
const topStar=makePoints([0,5.1,0],.8,0xffebaa);tree.add(topStar);
const basePositions=[];for(let i=0;i<900;i++){const a=i/900*Math.PI*2;basePositions.push(Math.cos(a)*2.45,.03,Math.sin(a)*2.45);}
const baseGlow=makePoints(basePositions,.045,0xb8dfff);scene.add(baseGlow);
for(let i=0;i<65;i++){
  const t=i/65, a=t*Math.PI*2*5, r=(1-t)*1.9;
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.035,6,6),new THREE.MeshBasicMaterial({color:0xffe6a4}));
  bulb.position.set(Math.cos(a)*r,.65+t*4,Math.sin(a)*r);tree.add(bulb);
}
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
const hints=['比出 1，唤醒星尘','比出 2，让星光流动','比出 3，完成序章','握拳，将星尘聚拢','张开手掌，展开天地','食指画圈，召唤圣诞树','星光正在凝聚…','张掌左右移动，让礼物落下'];
let stage=0,stageAt=performance.now()/1000,world=0,formation=0,turn=0;
function enter(next){stage=next;stageAt=performance.now()/1000;path.length=0;candidate='';anchor=null;document.querySelector('#hint').textContent=hints[stage];document.querySelector('#step').textContent=`${Math.min(stage+1,7)} / 7`;if(stage>0&&stage<4)setShape(String(stage));if(stage===4)for(let i=0;i<target.length;i++)target[i]=(Math.random()-.5)*.15+(i%3===1?2.5:0);}
const gifts=[];let lastGift=-10;
function dropGift(now){if(now-lastGift<1||gifts.length>=24)return;lastGift=now;const group=new THREE.Group(),a=Math.random()*Math.PI*2,r=1+Math.random()*1.6;group.position.set(Math.cos(a)*r,7,Math.sin(a)*r);group.add(new THREE.Mesh(new THREE.BoxGeometry(.35,.35,.35),new THREE.MeshStandardMaterial({color:Math.random()>.5?0xb52640:0x286f55})));const material=new THREE.MeshStandardMaterial({color:0xe9c76f,metalness:.5,roughness:.3});group.add(new THREE.Mesh(new THREE.BoxGeometry(.07,.365,.365),material));group.add(new THREE.Mesh(new THREE.BoxGeometry(.365,.365,.07),material));scene.add(group);gifts.push({group,velocity:0});}
function advance(){if(stage<6)enter(stage+1);else if(stage===7)dropGift(performance.now()/1000);}
document.querySelector('#next').onclick=advance;
document.querySelector('#reset').onclick=()=>{for(const g of gifts){scene.remove(g.group);g.group.traverse(o=>{o.geometry?.dispose();});}gifts.length=0;world=formation=0;turn=0;lastGift=-10;enter(0);};
addEventListener('keydown',e=>{if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();advance();}});
let candidate='',since=0,lastSeen=0,anchor=null;const path=[];
function observe(p,now){if(!p){candidate='';path.length=0;anchor=null;document.querySelector('#gesture').textContent='请将单手放入画面';return;}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),palm=dist(p[0],p[9]);const f=[8,12,16,20].map(t=>dist(p[t],p[0])>dist(p[t-2],p[0])+palm*.18);
let pose=f.every(Boolean)?'open':f.every(v=>!v)?'fist':f.join()==='true,false,false,false'?'1':f.join()==='true,true,false,false'?'2':f.join()==='true,true,true,false'?'3':'';
if(pose==='2'&&dist(p[4],p[5])>palm*.75)pose='3';if(now-lastSeen>.3){candidate='';path.length=0;anchor=null;}lastSeen=now;
if(candidate!==pose){candidate=pose;since=now;}document.querySelector('#gesture').textContent=`识别：${({open:'张掌',fist:'握拳'})[pose]||pose||'未确定'}`;
const expected=['1','2','3','fist','open'][stage];if(expected===pose&&pose&&now-since>.55&&now-stageAt>.85){advance();return;}
if((stage===5||stage===7)&&pose==='1'){
const tip=p[8];if(path.length&&stage===7)turn-=(tip.x-path[path.length-1].x)*7;
path.push({x:tip.x,y:tip.y,t:now});while(path.length&&now-path[0].t>2.5)path.shift();
if(stage===5&&path.length>16){const cx=path.reduce((s,p)=>s+p.x,0)/path.length,cy=path.reduce((s,p)=>s+p.y,0)/path.length;const rs=path.map(p=>Math.hypot(p.x-cx,p.y-cy)),r=rs.reduce((a,b)=>a+b)/rs.length;let angle=0;for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];angle+=Math.atan2((a.x-cx)*(b.y-cy)-(a.y-cy)*(b.x-cx),(a.x-cx)*(b.x-cx)+(a.y-cy)*(b.y-cy));}const error=Math.sqrt(rs.reduce((s,x)=>s+(x-r)**2,0)/rs.length);if(r>.035&&error/r<.4&&Math.abs(angle)>5.2)enter(6);}
}else path.length=0;
if(stage===7&&pose==='open'){if(anchor===null)anchor=p[9].x;if(Math.abs(p[9].x-anchor)>.15){dropGift(now);anchor=p[9].x;}}else anchor=null;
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
      landmarker=await HandLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},runningMode:'VIDEO',numHands:1});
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
  if(enabled&&video.readyState>=2&&video.currentTime!==lastVideoTime&&now-lastDetection>65){
    lastVideoTime=video.currentTime;lastDetection=now;
    try{const result=landmarker.detectForVideo(video,now);observe(result.landmarks[0],now/1000);status.textContent='手势运行中 · 视频仅本地处理';}
    catch(error){stopCamera();status.textContent=`追踪失败：${error.message}`;}
  }
  const seconds=now/1000;
  world+=((stage>=5?1:0)-world)*(1-Math.exp(-dt*.9));renderer.setClearColor(new THREE.Color(0x08162f).multiplyScalar(world));scene.fog.density=.025*world;scene.fog.color.copy(new THREE.Color(0x08162f).multiplyScalar(world));ground.visible=world>.001;ground.material.opacity=world;snow.visible=world>.01;snow.material.opacity=world*.7;aurora.material.uniforms.time.value=seconds;aurora.material.uniforms.fade.value=world;
  formation=stage===6?Math.min(1,(seconds-stageAt)/9):stage===7?1:0;
  tree.visible=formation>0;digits.visible=stage>0&&stage<5;baseGlow.visible=stage>=6;spiral.visible=movingStar.visible=stage===6;
  if(stage===6){const n=Math.min(2400,Math.floor(formation*1.3*2400));spiral.geometry.setDrawRange(Math.max(0,n-900),Math.min(n,900));movingStar.position.fromArray(spiralPositions,Math.max(0,n-1)*3);if(formation>=1)enter(7);}
  foliage.geometry.setDrawRange(0,Math.floor(formation*count));
  tree.children.forEach(child=>{if(child!==needles&&child!==trunk&&child!==topStar)child.visible=child.position.y<formation*5.2;});topStar.visible=formation>.96;topStar.material.size=.8+Math.sin(seconds*3)*.1;tree.rotation.y+=(turn-tree.rotation.y)*(1-Math.exp(-dt*5));
  for(const gift of gifts){if(gift.group.position.y>.18||Math.abs(gift.velocity)>.05){gift.velocity-=dt*6;gift.group.position.y+=gift.velocity*dt;if(gift.group.position.y<.18){gift.group.position.y=.18;gift.velocity=Math.abs(gift.velocity)>.6?-gift.velocity*.18:0;}}}
  frames++;if(now-fpsTime>1000){document.querySelector('#metrics').textContent=`${Math.round(frames*1000/(now-fpsTime))} FPS`;fpsTime=now;frames=0;}
  aurora.visible=false;
  backdrop.update(seconds,world);
  controls.update();renderer.clear();renderer.render(backdrop.scene,backdrop.camera);renderer.clearDepth();renderer.render(scene,camera);
});
