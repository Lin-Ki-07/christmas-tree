import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import './style.css';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setClearColor(0x061126);
document.querySelector('#scene').append(renderer.domElement);
const scene = new THREE.Scene();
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
const count=18000;
const needles = new THREE.InstancedMesh(new THREE.ConeGeometry(.023,.22,3), new THREE.MeshStandardMaterial({roughness:.85}),count);
const dummy=new THREE.Object3D(), color=new THREE.Color();
for(let i=0;i<count;i++){
  const level=Math.floor(Math.random()*14), y=.65+level*.30;
  const angle=Math.random()*Math.PI*2;
  const reach=(1-level/15)*1.95;
  const t=Math.pow(Math.random(),.65), radius=reach*t;
  dummy.position.set(Math.cos(angle)*radius,y-.25*t+.10*Math.sin(t*9+angle*3),Math.sin(angle)*radius);
  dummy.rotation.set(Math.cos(angle)*.8,angle,Math.sin(angle)*.8);
  dummy.scale.setScalar(.65+Math.random()*.8); dummy.updateMatrix();
  needles.setMatrixAt(i,dummy.matrix);
  color.setHSL(.29+Math.random()*.065,.45+Math.random()*.3,.13+Math.random()*.16);
  needles.setColorAt(i,color);
}
tree.add(needles);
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
const ground=new THREE.Mesh(new THREE.CircleGeometry(20,64),new THREE.MeshStandardMaterial({color:0x273b55,roughness:1}));
ground.rotation.x=-Math.PI/2;scene.add(ground);
const snowPositions=new Float32Array(1800*3);
for(let i=0;i<snowPositions.length;i+=3){snowPositions[i]=(Math.random()-.5)*25;snowPositions[i+1]=Math.random()*13;snowPositions[i+2]=(Math.random()-.5)*20;}
const snowGeo=new THREE.BufferGeometry();snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPositions,3));
scene.add(new THREE.Points(snowGeo,new THREE.PointsMaterial({color:0xe0eeff,size:.035,transparent:true,opacity:.7})));

// Browser-provided serif fonts only: no proprietary font is bundled or distributed.
const digitGeo=new THREE.BufferGeometry();
const digitPositions=new Float32Array(6000*3);
digitGeo.setAttribute('position',new THREE.BufferAttribute(digitPositions,3));
const digits=new THREE.Points(digitGeo,new THREE.PointsMaterial({color:0xdec9ff,size:.025,transparent:true,opacity:.85}));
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
document.querySelectorAll('[data-shape]').forEach(button=>button.onclick=()=>setShape(button.dataset.shape));
const video=document.querySelector('#video'), button=document.querySelector('#camera'),status=document.querySelector('#status');
let landmarker,stream,enabled=false,lastVideoTime=-1,lastDetection=0;
function stopCamera(){enabled=false;stream?.getTracks().forEach(track=>track.stop());stream=null;video.srcObject=null;video.classList.remove('active');button.textContent='开启摄像头';status.textContent='摄像头已关闭';}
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
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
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
    try{const result=landmarker.detectForVideo(video,now);status.textContent=result.landmarks.length?`已识别 ${result.landmarks[0].length} 个手部关键点`:'摄像头运行中，请将单手放入画面';}
    catch(error){stopCamera();status.textContent=`追踪失败：${error.message}`;}
  }
  frames++;if(now-fpsTime>1000){document.querySelector('#metrics').textContent=`${Math.round(frames*1000/(now-fpsTime))} FPS · ${count.toLocaleString()} 簇枝叶`;fpsTime=now;frames=0;}
  controls.update();renderer.render(scene,camera);
});
