import * as THREE from 'three';
import { createGiftRibbon } from './gift-ribbon.js';
import { createGiftPaper } from './gift-paper.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import './style.css';
import { createPostcard } from './postcard.js';
import { createGiftReveal } from './gift-reveal.js';
import { createPlush } from './plush.js';
import { playStarCatch, playTreeChime, setMusicScene } from './music.js';
import { createBackground } from './background.js';
import { createOpening } from './opening.js';
import { createSantaFlight, santaGiftCount } from './santa.js';
import { createSnowman, createSnowGesture } from './snowman.js';
import { createHandPreview } from './hand-preview.js';
import { createSnowRub, createSnowSprinkle } from './snow-sprinkle.js';
import { createPhotoGallery, scatterPhotoParticles } from './photo-gallery.js';
import { createFestiveBurst } from './festive-burst.js';
import { createPhotoHandPair } from './photo-hand-pair.js';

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
const treeOrbit = new THREE.Group(); scene.add(treeOrbit);
const tree = new THREE.Group(); treeOrbit.add(tree);
const trunkHeight=.82;
const trunk = new THREE.Mesh(
  new THREE.CylinderGeometry(.065,.115,trunkHeight,11),
  new THREE.MeshStandardMaterial({color:0x302820,roughness:1,flatShading:true})
);
trunk.position.y=trunkHeight/2;
tree.add(trunk);

// Short needle clusters follow radial, drooping branches rather than a solid cone.
const branches=372, particlesPerBranch=170, count=branches*particlesPerBranch;
const needlePositions=[],needleColors=[];
const ornamentAnchors=[];
const twigPositions=[],twigColors=[],twigBranches=[];
const needles = new THREE.Group();
const color=new THREE.Color();
const needleSnow=new THREE.Color(0xdcebf0);
for(let i=0;i<count;i++){
  const branch=Math.floor(i/particlesPerBranch);
  const height=branch/(branches-1), y=.70+height*4.31;
  const angle=branch*2.39996;
  const tier=height*8+.19*Math.sin(angle);
  const layer=.78+.18*Math.cos(tier*2*Math.PI);
  const irregularity=.92+.12*Math.sin(branch*1.73);
  const reach=2.45*Math.pow(1-height,.84)*layer*irregularity+.025;
  if(i%particlesPerBranch===0&&layer>.85){
    const along=.88;
    const droop=(1-height)*(-.32*along+.29*along**4);
    ornamentAnchors.push(new THREE.Vector3(Math.cos(angle)*reach*along,y+droop,Math.sin(angle)*reach*along));
  }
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
  const spread=(Math.random()-.5)*(.105+.14*(1-tip));
  needlePositions.push(
    Math.cos(angle)*radius-Math.sin(angle)*lateral,
    y+droop+.09*tip+spread,
    Math.sin(angle)*radius+Math.cos(angle)*lateral
  );
  const clusterLight=.5+.5*Math.sin(branch*.53+twig*1.73);
  const lightness=.045+.085*along+.13*clusterLight*tip+.056*clusterLight+.028*Math.random();
  color.setHSL(.31+.1*(1-along)+.025*clusterLight,.38+.21*(1-clusterLight),lightness);
  // Collect frost on the upper side of selected needle clusters.
  const snowPatch=Math.sin(branch*.39+twig*.81)+.45*Math.cos(branch*.16-twig*.62);
  const upperNeedle=spread/(.105+.14*(1-tip))+.5;
  const frost=THREE.MathUtils.smoothstep(snowPatch,.38,1.2)
    *THREE.MathUtils.smoothstep(upperNeedle,.59,.94)
    *THREE.MathUtils.smoothstep(along,.34,.80);
  color.lerp(needleSnow,frost*.78);
  needleColors.push(color.r,color.g,color.b);
}
const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=64;
const glowContext=glowCanvas.getContext('2d'),gradient=glowContext.createRadialGradient(32,32,0,32,32,32);
gradient.addColorStop(0,'white');gradient.addColorStop(.25,'#ffffffaa');gradient.addColorStop(1,'#ffffff00');glowContext.fillStyle=gradient;glowContext.fillRect(0,0,64,64);
const glowTexture=new THREE.CanvasTexture(glowCanvas);
const opening=createOpening(scene,camera,renderer.domElement,glowTexture);
function makePoints(positions,size,tint){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));return new THREE.Points(geometry,new THREE.PointsMaterial({color:tint,size,map:glowTexture,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));}
const foliage=makePoints(needlePositions,.062,0xffffff);
foliage.geometry.setAttribute('color',new THREE.Float32BufferAttribute(needleColors,3));
// Opaque needle cores occlude the sky while the silhouette stays granular.
foliage.material.setValues({vertexColors:true,transparent:false,alphaTest:.29,depthWrite:true,blending:THREE.NormalBlending});
const photoSpread={value:0};
const treeFocus={value:0};
scatterPhotoParticles(foliage,photoSpread,'foliage',treeFocus);
needles.add(foliage);
// Sample the needle clusters so the lights follow the branches as the tree turns.
const sparkleGroups=Array.from({length:7},()=>[]);
for(let branch=0;branch<branches;branch++){
  const clusterDensity=.5+.5*Math.sin(branch*.37);
  const samples=7+Math.floor(clusterDensity*15);
  for(let j=0;j<samples;j++){
    const index=branch*particlesPerBranch+(branch*37+j*23)%particlesPerBranch;
    const [x,y,z]=needlePositions.slice(index*3,index*3+3);
    const spread=j===0?1.11:1.04;
    const group=j===0?1+branch%6:0;
    sparkleGroups[group].push(x*spread,y+.018,z*spread);
  }
}
const needleSparkles=sparkleGroups.map((positions,index)=>{
  const tint=index===0?0xfff2d8:index%2===0?0xffebba:0xe0f3ff;
  const points=makePoints(positions,index===0?.037:.092,tint);
  scatterPhotoParticles(points,photoSpread);
  needles.add(points);
  return {points,count:positions.length/3};
});
const twigGeometry=new THREE.BufferGeometry();
twigGeometry.setAttribute('position',new THREE.Float32BufferAttribute(twigPositions,3));
twigGeometry.setAttribute('color',new THREE.Float32BufferAttribute(twigColors,3));
const twigs=new THREE.LineSegments(twigGeometry,new THREE.LineBasicMaterial({vertexColors:true,transparent:true}));
needles.add(twigs);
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
const garlandWarm=new THREE.Color(0xff9e33), garlandOriginal=garlandGlow.material.color.clone();
garlandGlow.material.opacity=.52;
const bulbSpacing=19;
const bulbPositions=[];
for(let i=0;i<spiralSamples;i+=bulbSpacing){
  bulbPositions.push(...spiralPositions.slice(i*3,i*3+3));
}
const garlandBulbs=makePoints(bulbPositions,.092,0xffefda);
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
const garlandLightSizes=garland.children.map(points=>points.material.size);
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
const firstContact=new THREE.Vector3(.82,.24,2.5);
const bounceDuration=.64,settleDuration=.63;
let fallDuration=0;
const ripples=[0,bounceDuration].map((time,index)=>{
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
function animateBounce(elapsed){
  let height=firstContact.y;
  let x=0;
  if(elapsed<bounceDuration){
    const t=elapsed/bounceDuration;
    x=firstContact.x*(1-THREE.MathUtils.smoothstep(t,0,1));
    height+=4*.88*t*(1-t);
  }else{
    const t=Math.min(1,(elapsed-bounceDuration)/settleDuration);
    height+=.42*Math.sin(t*Math.PI/2);
  }
  movingStar.position.set(x,height,firstContact.z);
}
const basePositions=[];for(let i=0;i<900;i++){const a=i/900*Math.PI*2;basePositions.push(Math.cos(a)*2.45,.03,Math.sin(a)*2.45);}
const baseGlow=makePoints(basePositions,.045,0xb8dfff);scene.add(baseGlow);
const treeFill=new THREE.PointLight(0xffd6a1,0,7,2);
treeFill.position.set(0,2.1,1.55);
scene.add(treeFill);
const ballGeometry=new THREE.SphereGeometry(1,16,12);
const capGeometry=new THREE.CylinderGeometry(.016,.018,.032,10);
const cranberry=0xff5471, champagne=0xffce86, ivory=0xffeed5;
const ornamentBand=new THREE.TorusGeometry(1,.026,8,32);
function dustSurface(parent,geometry,tint,count,scale=1,y=0,z=0,opacity=.72){
  const sampler=new MeshSurfaceSampler({geometry}).build();
  const point=new THREE.Vector3();
  const positions=[];
  for(let i=0;i<count;i++){
    sampler.sample(point);
    positions.push(point.x*scale,point.y*scale+y,point.z*scale+z);
  }
  const dust=makePoints(positions,.034,tint);
  dust.material.opacity=opacity;
  parent.add(dust);
}
const usedAnchors=new Set();
for(let i=0;i<12;i++){
  const height=1.13+i*.28;
  const heroAngle={0:2.23,2:.87,4:1.78}[i];
  const hero=heroAngle!==undefined;
  const angle=heroAngle??i*2.39996;
  const direction=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
  const score=point=>Math.abs(point.y-height)*3-point.clone().setY(0).normalize().dot(direction);
  const anchor=ornamentAnchors.filter(point=>!usedAnchors.has(point)).reduce((best,point)=>score(point)<score(best)?point:best);
  usedAnchors.add(anchor);
  const size=hero?.128:.079+.019*(.5+.5*Math.sin(i*2.4));
  const ornament=new THREE.Group();
  ornament.position.copy(anchor);
  ornament.position.x*=1.09;
  ornament.position.z*=1.09;
  ornament.position.y-=size+.027;
  const tint=i===5||i===9?ivory:(hero?i===2:i%3===0)?champagne:cranberry;
  const shell=new THREE.Mesh(ballGeometry,new THREE.MeshBasicMaterial({
    color:tint,transparent:true,opacity:.23,depthWrite:false
  }));
  shell.scale.setScalar(size);
  ornament.add(shell);
  dustSurface(ornament,ballGeometry,tint,hero?190:110,size);
  dustSurface(ornament,capGeometry,champagne,20,1,size+.012);
  if(hero){
    const band=new THREE.Group();
    band.rotation.x=Math.PI/2;
    dustSurface(band,ornamentBand,champagne,42,size);
    ornament.add(band);
    const glints=[];
    for(let j=0;j<64;j++){
      const angle=.3+j/63*2.15;
      const latitude=.14+Math.random()*.45;
      const radius=size*(1.015+Math.random()*.095);
      glints.push(Math.cos(angle)*Math.cos(latitude)*radius,
        Math.sin(latitude)*radius,Math.sin(angle)*Math.cos(latitude)*radius);
    }
    const shimmer=makePoints(glints,.022,0xffedc9);
    shimmer.material.opacity=.78;
    ornament.add(shimmer);
  }
  tree.add(ornament);
}
function decorativeMesh(parent,geometry,material,x,y,z){
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}
const bellShape=new THREE.LatheGeometry([
  new THREE.Vector2(0,.105),new THREE.Vector2(.053,.09),
  new THREE.Vector2(.069,-.043),new THREE.Vector2(.10,-.078),
  new THREE.Vector2(.099,-.096),new THREE.Vector2(.075,-.096)
],20);
const stockingShape=new THREE.Shape();
stockingShape.moveTo(-.05,0);
stockingShape.lineTo(.05,0);
stockingShape.lineTo(.052,-.138);
stockingShape.quadraticCurveTo(.14,-.132,.13,-.194);
stockingShape.quadraticCurveTo(.12,-.235,-.035,-.208);
stockingShape.quadraticCurveTo(-.065,-.190,-.05,0);
stockingShape.closePath();
const stockingGeometry=new THREE.ExtrudeGeometry(stockingShape,{depth:.036,bevelThickness:.012,bevelSize:.012,bevelSegments:2});
const cuffGeometry=new THREE.BoxGeometry(.132,.053,.072);
for(const [height,angle,isBell] of [[1.56,2.5,true],[2.73,.65,true],[2.25,1.02,false],[3.48,2.2,false]]){
  const available=ornamentAnchors.filter(point=>!usedAnchors.has(point));
  const score=point=>Math.abs(point.y-height)*4-
    (point.x*Math.cos(angle)+point.z*Math.sin(angle))/Math.hypot(point.x,point.z);
  const anchor=available.reduce((best,point)=>score(point)<score(best)?point:best);
  usedAnchors.add(anchor);
  const decoration=new THREE.Group();
  decoration.position.copy(anchor);
  decoration.position.x*=1.13;
  decoration.position.z*=1.13;
  decoration.scale.setScalar(1.3);
  decoration.rotation.y=Math.atan2(anchor.x,anchor.z);
  if(isBell){
    dustSurface(decoration,bellShape,champagne,160,1,-.12);
    dustSurface(decoration,ballGeometry,champagne,20,.026,-.209);
  }else{
    dustSurface(decoration,stockingGeometry,cranberry,165,1,-.025);
    dustSurface(decoration,cuffGeometry,ivory,45,1,-.035,.018);
  }
  tree.add(decoration);
}
const ground=new THREE.Mesh(new THREE.CircleGeometry(22,96),new THREE.MeshStandardMaterial({color:0x38556b,roughness:1}));
ground.rotation.x=-Math.PI/2;scene.add(ground);
ground.material.transparent=true;
// Blend the near snow into the screen-space landscape below its treeline.
// gl_FragCoord starts at the bottom: keep mountains above 29% untouched.
ground.material.depthWrite=false;
const snowViewportHeight={value:1};
const snowReveal={value:0};
ground.material.onBeforeCompile=shader=>{
  shader.uniforms.snowViewportHeight=snowViewportHeight;
  shader.uniforms.snowReveal=snowReveal;
  shader.uniforms.treeFocus=treeFocus;
  shader.vertexShader='varying vec2 clearingPosition;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    clearingPosition=position.xy;
  `);
  shader.fragmentShader='uniform float snowViewportHeight, snowReveal, treeFocus;\nvarying vec2 clearingPosition;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
    float snowY = gl_FragCoord.y / snowViewportHeight + (1.0 - snowReveal) * 0.31;
    float clearing = 1.0 - smoothstep(.65, 4.65, length(clearingPosition - vec2(0., -0.6)));
    diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.58,.63,.70), vec3(1.28,1.10,.95), clearing), treeFocus);
    diffuseColor.a *= 1.0 - smoothstep(0.21, 0.29, snowY);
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
const snowRub=createSnowRub();
const snowSprinkle=createSnowSprinkle();
const photoGallery=createPhotoGallery(camera,controls,tree,treeOrbit,photoSpread);
const festiveBurst=createFestiveBurst(treeOrbit,scene,glowTexture);
const burstStarHalo=makePoints([0,0,0],1.65,0xffb65a);
topStar.add(burstStarHalo);
burstStarHalo.visible=false;
const starColors=topStar.children[0].material.clone();
topStar.children[0].material=starColors;
const starColor=starColors.color.clone(), starEmissive=starColors.emissive.clone();
const warmStarColor=new THREE.Color(0xffe5a6), warmStarEmissive=new THREE.Color(0xffa344);
const treeDecorations=tree.children.filter(child=>![trunk,needles,garland,topStar].includes(child));
const decorationScales=treeDecorations.map(child=>child.scale.clone());
const decorationOrigins=treeDecorations.map(child=>child.position.clone());
const decorationTargets=treeDecorations.map((child,index)=>{
  const yaw=Math.atan2(child.position.x,child.position.z)+(index%2===0?.38:-.42);
  const radius=2.6+(index%4)*.45;
  return new THREE.Vector3(Math.sin(yaw)*radius,.95+(index*7%13)*.27,Math.cos(yaw)*radius);
});

const STAR_SKY=5, LANDING=6, CIRCLE=7, FORMING=8, READY=9;
const musicScenes=['opening','opening','opening','opening','opening','spreading','descent','clearing','forming','tree'];
const hints=['比出 1，唤醒星尘','比出 2，让星光流动','比出 3，完成序章','握拳，将星尘聚拢','张开手掌，展开星空','星尘正在散开…','星星正在落下…','松开拇指，用食指画圈','星光正在凝聚…','拇指和食指张开呈 L 形，召唤圣诞老人'];
const hint=document.querySelector('#hint');
const nextButton=document.querySelector('#next');
const chooseStarHint='靠近一颗亮星，用拇指和食指捏住它';
let stage=0,stageAt=performance.now()/1000,formation=0,turn=0;
function enter(next,now=performance.now()/1000){
  stage=next;
  setMusicScene(musicScenes[next]);
  stageAt=now;
  path.length=0;
  candidate='';
  anchor=null;
  hint.textContent=hints[next];
  if(next===0){
    if(controls.enabled){
      controls.enableDamping=false;
      controls.update();
      controls.enableDamping=true;
    }
    controls.enabled=false;
    opening.reset();
  }else if(next<4)opening.showDigit(String(next));
  else if(next===4)opening.gather(now);
  else if(next===STAR_SKY)opening.expand(now);
  else if(next===LANDING)fallDuration=opening.startFall(now);
  else if(next===CIRCLE){
    opening.finish();
    controls.target.copy(opening.groundAim);
    controls.enabled=true;
  }
}

function confirmStar(){
  hint.textContent='抓住了！';
  playStarCatch();
}
const gifts=[];let lastGift=-10;
const plush=createPlush(scene,makePoints);
const giftToolbar=document.querySelector('.gift-toolbar');
const greeting=document.createElement('p');
greeting.className='scene-greeting';
greeting.textContent='Merry Christmas';
greeting.hidden=true;
document.body.append(greeting);
const unwrapButton=document.querySelector('#unwrap'), cardButton=document.querySelector('#write-card');
let giftWish;
const showPostcard=createPostcard(()=>{
  renderScene();
  const snapshot=document.createElement('canvas');
  snapshot.width=renderer.domElement.width;
  snapshot.height=renderer.domElement.height;
  snapshot.getContext('2d').drawImage(renderer.domElement,0,0);
  return snapshot;
});
cardButton.onclick=()=>showPostcard(giftWish);
const photoToggle=photoGallery.toggle;
photoToggle.onclick=()=>{
  if(stage!==READY||activeGift)return;
  if(photoGallery.toggleGallery()){
    snowRub.reset();
    snowGesture.reset();
    anchor=null;
    candidate='';
    path.length=0;
  }
};
const revealGift=createGiftReveal(()=>photoGallery.active);
function canUnwrap(gift){
  return gift.opened===undefined&&gift.group.visible&&gift.group.scale.x>.98
    &&gift.group.position.y<=gift.floor+.01&&Math.abs(gift.velocity)<.06;
}
const wishes=['愿你今夜有星光相伴。','愿平安与惊喜，都落在你身边。','愿这个冬天，有人和你一起看雪。'];
let openedCount=0;
let activeGift=null;
const reducedGiftMotion=matchMedia('(prefers-reduced-motion: reduce)');
function finishGiftInspection(){
  revealGift.hide();
  if(!activeGift)return;
  const {gift,position,rotation}=activeGift;
  gift.group.position.copy(position);
  gift.group.quaternion.copy(rotation);
  gift.ties.position.set(0,0,0);
  gift.ties.rotation.set(0,0,0);
  gift.ties.scale.setScalar(1);
  gift.ties.visible=gift.opened===undefined;
  gift.ribbon.update(gift.opened===undefined?0:1);
  gift.lid.rotation.x=gift.opened===undefined?0:-1.4;
  gift.marks.visible=gift.opened===undefined;
  gift.body.material.color.setHex(gift.opened===undefined?gift.paperColor:0xc99c70);
  gift.body.material.emissive.setHex(gift.opened===undefined?gift.paperColor:0x000000);
  if(gift.paper){
    gift.paper.group.visible=false;
    gift.body.material=gift.opened===undefined?gift.wrap:gift.cardboard;
    gift.lid.children[0].material=gift.body.material;
  }
  gift.paperPieces.forEach(piece=>{
    piece.visible=false;
    piece.position.set(0,0,gift.depth/2+.005);
    piece.rotation.z=0;
  });
  activeGift=null;
  controls.enabled=true;
  setMusicScene('tree');
}
function unwrap(gift){
  if(stage!==READY||activeGift||photoGallery.active||!gift||!canUnwrap(gift))return;
  revealGift.hide();
  controls.enabled=false;
  activeGift={gift,position:gift.group.position.clone(),rotation:gift.group.quaternion.clone(),
    step:0,pull:0,tear:0,since:performance.now()/1000};
  setMusicScene('gift');
}
function advanceGift(now){
  if(!activeGift||activeGift.step>=3)return;
  const duration=reducedGiftMotion.matches?0:activeGift.step===0?.75:.55;
  if(now-activeGift.since<duration)return;
  activeGift.step++;
  activeGift.since=now;
}
function updateGiftInspection(now){
  if(!activeGift)return;
  const {gift,position,rotation,step,since}=activeGift;
  const elapsed=Math.max(0,now-since);
  const progress=reducedGiftMotion.matches?1:THREE.MathUtils.smoothstep(elapsed,0,step===0?.75:.55);
  const distance=Math.max(gift.width/Math.min(1,camera.aspect),gift.height)*3.2+gift.depth;
  const destination=new THREE.Vector3(0,.03,-distance).applyQuaternion(camera.quaternion).add(camera.position);
  const facing=camera.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.22,-.32,0)));
  gift.group.position.copy(position).lerp(destination,step===0?progress:1);
  if(step===0&&!reducedGiftMotion.matches)gift.group.position.y+=.55*Math.sin(Math.PI*progress);
  gift.group.quaternion.copy(rotation).slerp(facing,step===0?progress:1);
  gift.ribbon.update(step===0?activeGift.pull:step===1?Math.max(activeGift.pull,progress):1);
  if(gift.paper&&step>=1){
    gift.body.material=step>=3?gift.cardboard:gift.paperBody;
    if(step>=3)gift.lid.children[0].material=gift.cardboard;
    const tear=step===1?activeGift.tear:THREE.MathUtils.lerp(activeGift.tear,1,progress);
    const fall=step===1?0:step>=3?1:activeGift.tear===1?progress:0;
    gift.paper.update(tear,fall);
    if(step===2&&progress===1)activeGift.tear=1;
  }else if(step>=2){
    const tear=step===2?progress:1;
    if(tear>0){
      gift.body.material.color.setHex(0xc99c70);
      gift.body.material.emissive.setHex(0x000000);
    }
    gift.paperPieces.forEach((piece,i)=>{
      piece.visible=tear>0&&tear<1;
      piece.position.set((i===0?-1:1)*gift.width*tear*.8,-tear*.18,gift.depth/2+.005+tear*.13);
      piece.rotation.z=(i===0?-1:1)*tear*.8;
    });
    gift.marks.visible=tear===0;
  }
  if(step===3){
    gift.lid.rotation.x=-1.65*progress;
    if(progress===1&&gift.opened===undefined){
      const wish=wishes[openedCount%wishes.length];
      completeUnwrap(gift,wish);
      finishGiftInspection();
      revealGift.show(wish);
    }
  }
}
function completeUnwrap(gift,wish){
  gift.opened=performance.now()/1000;
  openedCount++;
  giftWish=wish;
  const sparks=[];
  for(let i=0;i<95;i++){
    const angle=Math.random()*Math.PI*2,r=.08+Math.random()*.38;
    sparks.push(Math.cos(angle)*r,Math.random()*.5,Math.sin(angle)*r);
  }
  gift.sparkles=makePoints(sparks,.045,0xffdb9d);
  gift.group.add(gift.sparkles);
  playTreeChime();
}
unwrapButton.onclick=()=>unwrap(gifts.find(canUnwrap));
let giftPointer;
renderer.domElement.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0)return;
  giftPointer={id:event.pointerId,x:event.clientX,y:event.clientY};
  if(!activeGift||activeGift.step>1)return;
  const {gift,step,since}=activeGift;
  const wait=step===0?.75:.55;
  if(performance.now()/1000-since<(reducedGiftMotion.matches?0:wait))return;
  if(step===1&&!gift.paper)return;
  const rect=renderer.domElement.getBoundingClientRect();
  const ray=new THREE.Raycaster();
  const hitRadius=event.pointerType==='touch'?20:12;
  const meshes=step===0?gift.ties.children.filter(mesh=>mesh.visible):gift.paper.surfaces;
  const hit=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]].some(([x,y])=>{
    ray.setFromCamera(new THREE.Vector2(
      (event.clientX-rect.left+x*hitRadius)/rect.width*2-1,
      1-(event.clientY-rect.top+y*hitRadius)/rect.height*2),camera);
    return ray.intersectObjects(meshes,false).length>0;
  });
  if(!hit)return;
  if(step===0)giftPointer.pull=activeGift.pull;
  else giftPointer.tear=activeGift.tear;
  renderer.domElement.setPointerCapture(event.pointerId);
});
renderer.domElement.addEventListener('pointermove',event=>{
  if(giftPointer?.id!==event.pointerId||!activeGift)return;
  const distance=Math.hypot(event.clientX-giftPointer.x,event.clientY-giftPointer.y);
  if(giftPointer.pull!==undefined&&activeGift.step===0){
    activeGift.pull=THREE.MathUtils.clamp(giftPointer.pull+distance/105,0,1);
    if(activeGift.pull===1)advanceGift(performance.now()/1000);
  }
  if(giftPointer.tear!==undefined&&activeGift.step===1){
    // Pull away from the seam or down the box to extend the tear.
    const pull=Math.max(event.clientY-giftPointer.y,Math.abs(event.clientX-giftPointer.x)*.65);
    const travel=Math.min(150,renderer.domElement.clientHeight*.22);
    activeGift.tear=THREE.MathUtils.clamp(Math.max(activeGift.tear,giftPointer.tear+pull/travel),0,1);
    if(activeGift.tear===1)advanceGift(performance.now()/1000);
  }
});
renderer.domElement.addEventListener('pointercancel',()=>{giftPointer=null;});
renderer.domElement.addEventListener('pointerup',event=>{
  const start=giftPointer;
  giftPointer=null;
  if(stage!==READY||photoGallery.active||start?.id!==event.pointerId)return;
  const movement=Math.hypot(event.clientX-start.x,event.clientY-start.y);
  if(start.tear!==undefined)return;
  if(start.pull!==undefined){
    if(movement<6)advanceGift(performance.now()/1000);
    return;
  }
  const rect=renderer.domElement.getBoundingClientRect();
  const ray=new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2),camera);
  if(activeGift){
    if(activeGift.step===3&&activeGift.gift.opened!==undefined){finishGiftInspection();return;}
    const startRay=new THREE.Raycaster();
    startRay.setFromCamera(new THREE.Vector2((start.x-rect.left)/rect.width*2-1,1-(start.y-rect.top)/rect.height*2),camera);
    const {gift}=activeGift;
    if(startRay.intersectObjects([gift.body,gift.lid],true).length){
      if(activeGift.step===1&&gift.paper)return;
      if(activeGift.step>0||movement<6)advanceGift(performance.now()/1000);
    }
    else if(movement<6)finishGiftInspection();
    return;
  }
  if(movement>6)return;
  const available=gifts.filter(canUnwrap);
  const hit=ray.intersectObjects(available.map(gift=>gift.body),false)[0];
  if(hit)unwrap(available.find(gift=>gift.body===hit.object));
});
const giftStyles=[
  {size:[.45,.39,.42],paper:0xe33142,ribbon:0xffd477,pattern:'plain',interactivePaper:true},
  {size:[.64,.24,.35],paper:0x268d59,ribbon:0xfff1d3,pattern:'stripe'},
  {size:[.29,.27,.29],paper:0xffefcf,ribbon:0xd9283b,pattern:'plain'},
  {size:[.37,.47,.34],paper:0xd62838,ribbon:0xfff3da,pattern:'dot'},
  {size:[.49,.31,.38],paper:0xf6c565,ribbon:0x227447,pattern:'dot'},
  {size:[.31,.29,.53],paper:0x32a06a,ribbon:0xf64748,pattern:'stripe'}
];
function disposeGift(gift){
  scene.remove(gift.group);
  const materials=new Set([gift.wrap]);
  if(gift.cardboard)materials.add(gift.cardboard);
  gift.group.traverse(mesh=>{
    mesh.geometry?.dispose();
    if(mesh.material){
      for(const material of [mesh.material].flat())materials.add(material);
    }
  });
  materials.forEach(material=>material.dispose());
}
function makeGift(origin,drift=null,style=giftStyles[Math.floor(Math.random()*giftStyles.length)],staged=false){
  if(!staged&&gifts.filter(gift=>!gift.staged).length>=24){
    const [removed]=gifts.splice(gifts.findIndex(gift=>!gift.staged&&gift!==activeGift?.gift),1);
    disposeGift(removed);
  }
  const group=new THREE.Group();
  group.position.copy(origin);
  const [width,height,depth]=style.size;
  const wrap=new THREE.MeshStandardMaterial({
    color:style.paper,emissive:style.paper,emissiveIntensity:.12,roughness:.84
  });
  const body=decorativeMesh(group,new THREE.BoxGeometry(width,height*.84,depth),wrap,0,-height*.08,0);
  const paper=style.interactivePaper?createGiftPaper(width,height,depth,wrap):null;
  const cardboard=paper?new THREE.MeshStandardMaterial({color:0xc99c70,roughness:1}):null;
  const paperBody=paper?[wrap,wrap,wrap,wrap,cardboard,wrap]:null;
  if(paper)group.add(paper.group);
  const lid=new THREE.Group();
  lid.position.set(0,height*.34,-depth/2);
  group.add(lid);
  decorativeMesh(lid,new THREE.BoxGeometry(width+.012,height*.16,depth+.012),wrap,0,height*.08,depth/2);
  const ribbon=createGiftRibbon(width,height,depth,style.ribbon);
  const ties=ribbon.group;
  group.add(ties);
  const marks=new THREE.Group();
  group.add(marks);
  if(style.pattern!=='plain'){
    const ink=new THREE.MeshStandardMaterial({color:style.ribbon,roughness:1});
    for(const x of [-.34,-.21,.21,.34]){
      const mark=style.pattern==='stripe'
        ? new THREE.PlaneGeometry(.009,height*.95)
        : new THREE.CircleGeometry(.011,8);
      for(const y of style.pattern==='stripe'?[0]:[-.27,0,.27]){
        decorativeMesh(marks,mark,ink,width*x,height*y,depth/2+.003);
      }
    }
  }
  const paperMaterial=new THREE.MeshStandardMaterial({color:style.paper,side:THREE.DoubleSide,roughness:1});
  const seam=[[.02,.34],[-.11,.17],[.08,.04],[-.04,-.18],[.09,-.5]];
  const paperPieces=paper?[]:[-1,1].map(side=>{
    const shape=new THREE.Shape();
    shape.moveTo(side*width/2,height*.34);
    seam.forEach(([x,y])=>shape.lineTo(x*width,y*height));
    shape.lineTo(side*width/2,-height/2);
    shape.closePath();
    const piece=decorativeMesh(group,new THREE.ShapeGeometry(shape),paperMaterial,0,0,depth/2+.005);
    piece.visible=false;
    return piece;
  });
  group.rotation.y=origin.x*.26;
  if(staged)group.visible=false;
  scene.add(group);
  gifts.push({group,body,lid,ties,ribbon,marks,paperPieces,paper,paperBody,cardboard,wrap,paperColor:style.paper,width,height,depth,velocity:0,drift,staged,floor:height/2+.009});
  return group;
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
  const style=giftStyles[(index+Math.floor(Math.random()*giftStyles.length))%giftStyles.length];
  const landing=new THREE.Vector3(-Math.cos(angle)*radius,style.size[1]/2+.009,Math.sin(angle)*radius);
  const fallTime=Math.sqrt(2*(origin.y-landing.y)/6);
  makeGift(origin,landing.sub(origin).setY(0).multiplyScalar(1/fallTime),style);
});
const santaButton=document.querySelector('#santa');
const snowman=createSnowman(scene);
const snowGesture=createSnowGesture();
const photoHandPair=createPhotoHandPair();
let usingPhotoHands=false;
const snowmanButton=document.querySelector('#snowman');
const snowmanLabels=['堆雪球底座','堆雪人身体','放上雪人头','戴帽子和围巾','雪人完成'];
const snowmanHint=document.createElement('p');
snowmanHint.setAttribute('role','status');
snowmanButton.after(snowmanHint);
snowmanButton.onclick=()=>{if(stage===READY&&!photoGallery.active)snowman.advance(performance.now()/1000);};
santaButton.onclick=()=>{if(stage===READY&&!photoGallery.active)santa.start(performance.now()/1000);};
function advance(){
  const now=performance.now()/1000;
  if(stage<STAR_SKY)enter(stage+1,now);
  else if(stage===STAR_SKY){
    if(opening.demoCapture(now))confirmStar();
  }else if(stage===CIRCLE){
    spiralDirection=1;
    enter(FORMING,now);
  }else if(stage===READY&&!photoGallery.active)dropGift(now);
}
nextButton.onclick=advance;
document.querySelector('#reset').onclick=()=>{photoHandPair.reset();usingPhotoHands=false;photoGallery.reset();finishGiftInspection();santa.reset();snowRub.reset();snowSprinkle.clear();gifts.forEach(disposeGift);gifts.length=0;formation=0;turn=0;lastGift=-10;enter(0);};
const sceneCanvas=renderer.domElement;
sceneCanvas.addEventListener('pointermove',event=>{
  if(event.isPrimary&&stage===STAR_SKY)opening.mouse(event,performance.now()/1000);
});
sceneCanvas.addEventListener('pointerleave',()=>opening.clearPointer('mouse'));
sceneCanvas.addEventListener('click',event=>{
  if(stage===STAR_SKY&&opening.mouse(event,performance.now()/1000,true))confirmStar();
});
addEventListener('keydown',event=>{
  if(photoGallery.active)return;
  if(activeGift&&event.key==='Escape'){finishGiftInspection();return;}
  if(activeGift&&event.code==='Space'&&!document.querySelector('dialog[open]')){
    if(event.target instanceof Element&&event.target.closest('button,input,textarea,select,summary'))return;
    event.preventDefault();
    if(!event.repeat)advanceGift(performance.now()/1000);
    return;
  }
  if(event.code!=='Space'||event.defaultPrevented||document.querySelector('dialog[open]'))return;
  if(event.target instanceof Element&&event.target.closest('button,input,textarea,select,summary,[contenteditable]'))return;
  event.preventDefault();
  if(!event.repeat)advance();
});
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
function observe(p,now){if(!p){opening.clearPointer('hand');snowRub.reset();candidate='';path.length=0;anchor=null;document.querySelector('#gesture').textContent='请将单手放入画面';return;}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),palm=dist(p[0],p[9]);
const fingers=[8,12,16,20].map(t=>dist(p[t],p[0])>dist(p[t-2],p[0])+palm*.18);
const [index,middle]=fingers;
const extended=fingers.filter(Boolean).length;
let pose='';
if(extended===4)pose='open';
else if(extended===0)pose='fist';
else if(extended===3)pose='3';
else if(extended===1&&index)pose='1';
else if(extended===2&&index&&middle)pose='2';
const dressSnowman=stage===READY&&snowman.count===3&&pose==='2'&&dist(p[8],p[12])>palm*.38;
if(dressSnowman)pose='dressSnowman';
else if(pose==='2'&&dist(p[4],p[5])>palm*.75)pose='3';
const pinched=dist(p[4],p[8])<palm*.35;
const sprinkle=stage===READY&&!dressSnowman&&!activeGift
  ? snowRub.update(p,now,video.videoWidth/video.videoHeight||4/3)
  : null;
if(sprinkle){
  snowSprinkle.emit(sprinkle);
  pose='sprinkle';
}
if(stage===STAR_SKY&&pinched)pose='pinch';
if(stage===READY&&pose==='1'&&dist(p[4],p[5])>palm*.73&&dist(p[4],p[8])>palm*.85)pose='santa';
if(now-lastSeen>.35){candidate='';path.length=0;anchor=null;}lastSeen=now;
if(candidate!==pose){candidate=pose;since=now;}
document.querySelector('#gesture').textContent=`${activeHand==='Right'?'右手':activeHand==='Left'?'左手':'手势'}：${({open:'张掌',fist:'握拳',pinch:'捏合',santa:'召唤圣诞老人',dressSnowman:'V 手势',sprinkle:'撒雪'})[pose]||pose||'未确定'}`;
if(dressSnowman){
  anchor=null;
  path.length=0;
  if(now-since>=.3)snowman.advance(now);
  return;
}
const expected=['1','2','3','fist','open'][stage];
if(expected===pose&&pose&&now-since>.55&&now-stageAt>.85){enter(stage+1,now);return;}
if(stage===STAR_SKY){
  if(opening.hand(p,video.videoWidth/video.videoHeight||4/3,now))confirmStar();
  return;
}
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
if(stage===READY&&pose==='1'&&!pinched){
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
const previewToggle=document.querySelector('#preview-toggle');
const cameraPreview=document.querySelector('#camera-preview');
const handPreview=document.querySelector('#hand-preview');
const previewMode=document.querySelector('#preview-mode');
const drawHandPreview=createHandPreview(handPreview,HandLandmarker.HAND_CONNECTIONS);
let previewHands=[];
function updateHandPreview(){
  if(handPreview.hidden)return;
  drawHandPreview(previewHands,video.videoWidth/video.videoHeight||4/3);
}
function setLivePreview(showLive){
  video.hidden=!showLive;
  handPreview.hidden=showLive;
  const label=showLive?'切换到关键点':'切换到实拍';
  previewMode.setAttribute('aria-label',label);
  previewMode.title=label;
  if(!cameraPreview.hidden)updateHandPreview();
}
previewMode.onclick=()=>setLivePreview(video.hidden);
function showCameraPreview(show){
  cameraPreview.hidden=!show;
  previewMode.hidden=!show;
  if(show)updateHandPreview();
  previewToggle.setAttribute('aria-expanded',String(show));
  const label=show?'收起摄像头预览':'展开摄像头预览';
  previewToggle.setAttribute('aria-label',label);
  previewToggle.title=label;
}
previewToggle.onclick=()=>showCameraPreview(cameraPreview.hidden);
const help=document.querySelector('.help');
document.addEventListener('pointerdown',event=>{
  if(help.open&&!help.contains(event.target))help.open=false;
});
help.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&help.open){
    help.open=false;
    help.querySelector('summary').focus();
    event.stopPropagation();
  }
});
let landmarker,stream,enabled=false,lastVideoTime=-1,lastDetection=0;
function stopCamera(){
  enabled=false;
  stream?.getTracks().forEach(track=>track.stop());
  stream=null;
  video.srcObject=null;
  previewHands=[];
  showCameraPreview(false);
  setLivePreview(false);
  previewToggle.hidden=true;
  delete button.dataset.connected;
  button.textContent='Disconnected';
  button.title='Connect camera';
  status.textContent='';
  photoHandPair.reset();
  usingPhotoHands=false;
  photoGallery.trackHand(null,performance.now());
  observe(null,0);
}
button.onclick=async()=>{
  if(enabled){stopCamera();return;}
  button.disabled=true;status.textContent='正在加载手部模型并请求摄像头…';
  try{
    if(!landmarker){
      const vision=await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm');
      landmarker=await HandLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},runningMode:'VIDEO',numHands:2});
    }
    stream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480},audio:false});
    video.srcObject=stream;
    await video.play();
    enabled=true;
    lastVideoTime=-1;
    previewToggle.hidden=false;
    button.dataset.connected='';
    button.textContent='Connected';
    button.title='Disconnect camera';
    status.textContent='';
  }catch(error){stopCamera();status.textContent='无法开启摄像头，可在 Help 中使用键鼠演示。';console.warn('Camera startup failed',error);}
  finally{button.disabled=false;}
};
function resize(){
  renderer.setSize(innerWidth,innerHeight);
  snowViewportHeight.value=renderer.domElement.height;
  backdrop.resize(innerWidth,innerHeight);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  opening.resize(innerWidth,innerHeight,renderer.getPixelRatio());
}
addEventListener('resize',resize);resize();
addEventListener('pagehide',()=>{stopCamera();landmarker?.close();});
function renderScene(){
  renderer.clear();
  renderer.render(backdrop.scene,backdrop.camera);
  renderer.clearDepth();
  renderer.render(scene,camera);
}
let previous=performance.now();
renderer.setAnimationLoop(now=>{
  const dt=Math.min((now-previous)/1000,.05);previous=now;
  for(let i=1;i<snowPositions.length;i+=3){snowPositions[i]-=dt*.5;if(snowPositions[i]<0)snowPositions[i]=13;}
  snowGeo.attributes.position.needsUpdate=true;
  const trackingInterval=stage===CIRCLE||(stage===STAR_SKY&&opening.phase==='selecting')?38:65;
  if(enabled&&video.readyState>=2&&video.currentTime!==lastVideoTime&&now-lastDetection>trackingInterval){
    lastVideoTime=video.currentTime;lastDetection=now;
    try{
      const result=landmarker.detectForVideo(video,now);
      previewHands=result.landmarks;
      if(!cameraPreview.hidden)updateHandPreview();
      const right=result.handedness.findIndex(hand=>hand[0]?.categoryName==='Right');
      const selected=right>=0?right:0;
      const hand=result.handedness[selected]?.[0]?.categoryName??'';
      if(hand!==activeHand){opening.clearPointer('hand');snowRub.reset();candidate='';path.length=0;anchor=null;activeHand=hand;}
      const aspect=video.videoWidth/video.videoHeight||4/3;
      const photoHands=stage===READY&&!activeGift?photoHandPair.update(result.landmarks,now,aspect,photoGallery.expanded):null;
      const wasUsingPhotoHands=usingPhotoHands;
      usingPhotoHands=Boolean(photoHands?.claimed);
      if(usingPhotoHands){
        snowGesture.reset();
        if(!wasUsingPhotoHands){
          snowRub.reset();
          anchor=null;
          candidate='';
          path.length=0;
        }
        if(photoHands.action)photoGallery.toggleGallery(false);
        if(photoGallery.active)photoGallery.controlWithHands(photoHands.shift,now);
        document.querySelector('#gesture').textContent=photoGallery.expanded?'双手横移旋转，合拢聚树':'两手保持捏合并拉开';
      }else if(photoGallery.active){
        photoGallery.trackHand(result.landmarks.length===1?result.landmarks[selected]:null,now);
        document.querySelector('#gesture').textContent='对准照片，捏合查看';
      }else{
        const canBuildSnowman=stage===READY&&snowman.count<3;
        const didScoop=canBuildSnowman&&snowGesture.update(result.landmarks,now/1000,aspect);
        if(canBuildSnowman&&(result.landmarks.length===2||snowGesture.armed)){
          snowRub.reset();
          candidate='';path.length=0;anchor=null;
          if(didScoop)snowman.advance(now/1000);
          document.querySelector('#gesture').textContent=result.landmarks.length===2?'已识别双手':'请让两只手都留在画面里';
        }else{
          snowGesture.reset();
          observe(result.landmarks[selected],now/1000);
        }
      }
    }
    catch(error){stopCamera();status.textContent=`追踪失败：${error.message}`;}
  }
  const seconds=now/1000;
  const previousOpeningPhase=opening.phase;
  if(stage<=LANDING)opening.update(seconds,dt);
  if(stage===STAR_SKY){
    if(opening.phase==='selecting'&&previousOpeningPhase!=='selecting'){
      hint.textContent=chooseStarHint;
      setMusicScene('sky');
    }
    if(opening.phase==='captured'&&opening.captureComplete)enter(LANDING,seconds);
  }
  const elapsed=Math.max(0,seconds-stageAt);
  formation=stage===FORMING?Math.min(1,elapsed/9):stage===READY?1:0;
  tree.visible=formation>0;
  photoGallery.update(now);
  treeFocus.value=THREE.MathUtils.smoothstep(formation,.48,1)*(1-.37*photoSpread.value);
  treeFill.intensity=5.7*treeFocus.value*(1-photoSpread.value);
  festiveBurst.update(photoSpread.value,seconds,renderer.getPixelRatio());
  baseGlow.visible=stage>=FORMING;
  spiral.visible=stage===FORMING;
  const captured=stage===STAR_SKY&&opening.phase==='captured';
  movingStar.visible=captured||(stage>=LANDING&&stage<=FORMING);
  movingStar.scale.setScalar(captured?THREE.MathUtils.lerp(.05,1,opening.captureProgress):1);
  let landscape=Number(stage>=CIRCLE);
  const timeSinceContact=elapsed-fallDuration;
  for(const {ring,time,maxRadius} of ripples){
    const age=timeSinceContact-time;
    ring.visible=stage===LANDING&&age>=0&&age<.62;
    if(ring.visible){
      const progress=age/.62;
      ring.scale.setScalar(.18+maxRadius*(1-(1-progress)**2));
      ring.material.opacity=.88*(1-progress)**1.4;
    }
  }
  if(captured){
    movingStar.position.copy(opening.capturedPosition);
  }else if(stage===LANDING){
    landscape=opening.fall(elapsed,firstContact,movingStar.position);
    if(timeSinceContact>=0)animateBounce(timeSinceContact);
    if(timeSinceContact>=bounceDuration+settleDuration)enter(CIRCLE,seconds);
  }else if(stage===CIRCLE){
    animateBounce(bounceDuration+settleDuration);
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
    if(formation>=1){
      enter(READY);
      playTreeChime();
      for(const [index,x,z] of [[0,-.94,.83],[1,1.02,1.15],[2,-.54,1.52]]){
        const style=giftStyles[index];
        const gift=makeGift(new THREE.Vector3(x,style.size[1]/2+.009,z),null,style,true);
        const shadow=new THREE.Mesh(new THREE.PlaneGeometry(style.size[0]*1.5,style.size[2]*1.5),
          new THREE.MeshBasicMaterial({color:0x071322,alphaMap:glowTexture,transparent:true,opacity:.48,depthWrite:false}));
        shadow.rotation.x=-Math.PI/2;
        shadow.position.y=-style.size[1]/2;
        shadow.renderOrder=2;
        gift.add(shadow);
      }
    }
  }
  movingStar.quaternion.copy(camera.quaternion);
  const groundFade=THREE.MathUtils.smoothstep(landscape,.42,.92);
  const snowFade=THREE.MathUtils.smoothstep(landscape,.73,1);
  scene.fog.density=.025*landscape;
  scene.fog.color.setHex(0x08162f).multiplyScalar(landscape);
  ground.visible=groundFade>0;
  ground.material.opacity=groundFade;
  snowReveal.value=groundFade;
  snow.visible=snowFade>0;
  snow.material.opacity=snowFade*.7;
  foliage.geometry.setDrawRange(0,Math.floor(formation*count));
  needleSparkles.forEach(({points,count},index)=>{
    points.geometry.setDrawRange(0,Math.floor(formation*count));
    const pulse=(.5+.5*Math.sin(seconds*(1.8+index*.17)+index*2.4))**5;
    points.material.opacity=index===0?.72:.19+.75*pulse;
  });
  const grownBranches=formation*branches;
  const visibleTwigs=twigBranches.filter(branch=>branch<grownBranches).length;
  twigGeometry.setDrawRange(0,visibleTwigs*4);
  const solidTree=1-THREE.MathUtils.smoothstep(photoSpread.value,0,.58);
  twigs.material.opacity=solidTree;
  twigs.visible=solidTree>0;
  const trunkProfile=.72+.28*solidTree;
  const trunkGrowth=THREE.MathUtils.smoothstep(formation,.01,.18)*trunkProfile;
  trunk.visible=trunkGrowth>0;
  trunk.scale.set(trunkProfile,trunkGrowth,trunkProfile);
  trunk.position.y=trunkHeight*trunkGrowth/2;
  const litSamples=Math.floor(formation*(spiralSamples-1))+1;
  garland.visible=formation>0;
  garland.scale.x=spiralDirection;
  garlandGlow.geometry.setDrawRange(0,litSamples);
  garlandBulbs.geometry.setDrawRange(0,Math.ceil(litSamples/bulbSpacing));
  garlandGlow.material.opacity=.52+.07*Math.sin(seconds*1.5)+.3*photoSpread.value+.12*treeFocus.value*(1-photoSpread.value);
  garlandGlow.material.color.copy(garlandOriginal).lerp(garlandWarm,photoSpread.value);
  silverGarland.material.opacity=.68-.28*photoSpread.value;
  garland.children.forEach((points,index)=>{
    points.material.size=garlandLightSizes[index]*(1+.42*photoSpread.value);
  });
  const silverProgress=stage===READY
    ? THREE.MathUtils.smoothstep(Math.max(0,seconds-stageAt),0,3.2)
    : 0;
  silverGarland.geometry.setDrawRange(0,Math.floor(silverProgress*silverSamples)*sparksPerSample);
  treeDecorations.forEach((child,index)=>{
    child.visible=decorationOrigins[index].y<formation*5.2;
    child.position.copy(decorationOrigins[index]).lerp(decorationTargets[index],photoSpread.value);
    child.position.y+=photoSpread.value*.13*Math.sin(seconds*1.5+index);
    child.scale.copy(decorationScales[index]).multiplyScalar(1+photoSpread.value*.45);
  });
  topStar.visible=stage===READY&&!movingStar.visible;
  topStar.position.y=5.1+.17*photoSpread.value;
  starColors.color.copy(starColor).lerp(warmStarColor,photoSpread.value);
  starColors.emissive.copy(starEmissive).lerp(warmStarEmissive,photoSpread.value);
  burstStarHalo.visible=photoSpread.value>.001;
  burstStarHalo.material.opacity=.77*photoSpread.value;
  topStar.rotation.y=seconds*.35;
  topStar.scale.setScalar((1+photoSpread.value*.32)*(1+Math.sin(seconds*3)*.09));
  starFlash=stage===READY?Math.max(0,starFlash-dt*1.8):0;
  const twinkle=(.5+.5*Math.sin(seconds*4.3))**9;
  const glint=Math.max(twinkle,starFlash);
  starGlint.material.opacity=.08+.78*glint;
  starGlint.material.size=.85+.65*glint;
  tree.rotation.y+=(turn-tree.rotation.y)*(1-Math.exp(-dt*5));
  if(stage!==READY&&snowman.count)snowman.reset();
  snowmanButton.disabled=stage!==READY||photoGallery.active||snowman.count===4;
  snowmanHint.hidden=stage!==READY;
  const instruction=snowman.count===4?'雪人已完成':snowman.count===3?'单手比 V，保持片刻':'';
  const snowInstruction=instruction||(snowGesture.armed?'现在把双手向内合拢':'两手入镜，先向两侧分开');
  const snowProgress=`雪人 ${snowman.count}/4 · ${snowInstruction}${snowman.count<4?`（${snowmanLabels[snowman.count]}）`:''}`;
  if(snowmanHint.textContent!==snowProgress)snowmanHint.textContent=snowProgress;
  const snowmanLabel=snowmanLabels[snowman.count];
  if(snowmanButton.textContent!==snowmanLabel)snowmanButton.textContent=snowmanLabel;
  snowman.update(seconds);
  santaButton.disabled=stage!==READY||photoGallery.active;
  santa.update(seconds);
  let stagedIndex=0;
  giftToolbar.hidden=stage!==READY;
  photoToggle.disabled=!!activeGift;
  nextButton.disabled=photoGallery.active;
  if(stage===READY){
    const readyHint=photoGallery.active?
      (usingPhotoHands?'双手横移旋转，合拢聚树':enabled?'单手捏住照片查看，双手捏合控制旋转':'点照片看大图，左右拖动换图'):
      (usingPhotoHands?'两手保持捏合并拉开':hints[READY]);
    if(hint.textContent!==readyHint)hint.textContent=readyHint;
  }
  greeting.hidden=stage!==READY||seconds-stageAt<3.62;
  plush.visible=stage===READY&&seconds-stageAt>3.4;
  unwrapButton.disabled=photoGallery.active||!!activeGift||!gifts.some(canUnwrap);
  cardButton.disabled=photoGallery.active;
  if(stage!==READY&&openedCount){
    openedCount=0;
    giftWish=undefined;
  }
  for(const gift of gifts){
    if(gift===activeGift?.gift){
      if(gift.staged)stagedIndex++;
      continue;
    }
    if(gift.opened!==undefined){
      const progress=THREE.MathUtils.smoothstep(seconds-gift.opened,0,.85);
      gift.lid.rotation.x=-1.4*progress;
      gift.ties.scale.setScalar(1-progress);
      gift.ties.visible=progress<1;
      const burst=THREE.MathUtils.clamp((seconds-gift.opened)/1.6,0,1);
      gift.sparkles.position.y=.14+burst*.55;
      gift.sparkles.scale.setScalar(.3+burst*1.7);
      gift.sparkles.material.opacity=.9*(1-burst);
      gift.sparkles.visible=burst<1;
    }
    if(gift.staged){
      const appear=THREE.MathUtils.smoothstep(seconds-stageAt,2.45+stagedIndex*.28,3.06+stagedIndex*.28);
      gift.group.visible=appear>0;
      gift.group.scale.setScalar(appear);
      gift.group.position.y=gift.floor*appear;
      stagedIndex++;
      continue;
    }
    if(gift.group.position.y<=gift.floor&&Math.abs(gift.velocity)<=.05)continue;
    gift.velocity-=dt*6;
    gift.group.position.y+=gift.velocity*dt;
    if(gift.drift){
      gift.group.position.addScaledVector(gift.drift,dt);
      gift.group.rotation.y+=dt*2;
    }
    if(gift.group.position.y<gift.floor){
      gift.group.position.y=gift.floor;
      gift.velocity=Math.abs(gift.velocity)>.6?-gift.velocity*.18:0;
      gift.drift=null;
    }
  }
  aurora.visible=false;
  backdrop.update(seconds,landscape,treeFocus.value);
  if(stage>=CIRCLE&&!photoGallery.active)controls.update();
  updateGiftInspection(seconds);
  renderScene();
  snowSprinkle.render(renderer,dt);
});
