// Aurora curtain equations adapted from Aurora Noël src/sky.js.
// Copyright (c) 2026 wdaaaa — MIT; see THIRD_PARTY_NOTICES.md.
import * as THREE from 'three';

export function createBackground(){
 const scene=new THREE.Scene(),camera=new THREE.Camera();
 const treeFocus={value:0};
 const uniforms={time:{value:0},aspect:{value:1},landscape:{value:0},skyLift:{value:0},treeFocus};
 const sky=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:`
 varying vec2 uv0;uniform float time,aspect,landscape,skyLift,treeFocus;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
 float clouds(vec2 p){return .54*noise(p)+.25*noise(p*2.1)+.12*noise(p*4.2)+.06*noise(p*8.4);}
 vec3 curtain(vec2 p,float layer){
   float drift=time*.055;
   float x=p.x;
   float edge=.51+layer*.14+.085*sin(2.8*x+layer*2.+drift)
      +.048*sin(6.4*x-layer*1.9-drift*1.4)-.10*x;
   float height=p.y-edge;
   float fold=x+.11*sin(x*5.2+layer*2.4-drift+p.y*2.);
   float reach=mix(.15,.32,noise(vec2(fold*3.3+layer*6.,drift)));
   float body=smoothstep(-.055,.035,height)
      *(1.-smoothstep(.018,reach,height));
   float rim=exp(-abs(height)*29.);
   float pleats=noise(vec2(fold*13.+layer*9.,drift*.8));
   float brightness=mix(.48,1.,noise(vec2(fold*4.8+layer*7.,drift)));
   float envelope=smoothstep(-1.18,-.62,x)*(1.-smoothstep(.63,1.2,x));
   vec3 color=mix(vec3(.09,.67,.40),vec3(.065,.37,.46),smoothstep(.01,.17,height));
   color=mix(color,vec3(.28,.19,.46),smoothstep(.11,.28,height)*.62);
   return (color*body*mix(.78,1.16,pleats)+vec3(.10,.66,.42)*rim*.16)
      *brightness*envelope;
 }
 void main(){vec2 uv=uv0+vec2(0.,skyLift),p=vec2((uv.x-.5)*clamp(aspect,.82,2.1),uv.y);
 vec3 c=mix(vec3(.045,.135,.191),vec3(.012,.028,.068),smoothstep(.13,.96,uv.y));
 c+=vec3(.009,.044,.054)*clouds(vec2(p.x*6.,p.y*11.));
 float centerDim=mix(.55,1.,smoothstep(.04,.45,abs(p.x)));
 c+=(curtain(p,0.)*.76+curtain(p+vec2(.23,0.),1.)*.29)*centerDim;
 float horizonDistance=(uv.y-.37)*8.;
 c+=vec3(.017,.065,.073)*exp(-horizonDistance*horizonDistance);
 vec2 grid=vec2(uv.x*aspect,uv.y)*150.,cell=floor(grid),f=fract(grid)-.5;float seed=hash(cell);vec2 offset=vec2(hash(cell+56.),hash(cell-22.))-.5;
 float stars=step(.985,seed)*exp(-dot(f-offset*.7,f-offset*.7)*700.)*(.7+.3*sin(time*.5+seed*110.));c+=vec3(.58,.76,1.)*stars*smoothstep(.35,.65,uv.y);
 vec2 faintOffset=f+offset*.57;
 float faintStars=step(.951,1.-seed)*exp(-dot(faintOffset,faintOffset)*420.);
 c+=vec3(.37,.54,.76)*faintStars*(.37+.22*sin(time*.83+seed*381.))*smoothstep(.38,.67,uv.y);
 vec2 moon=(uv-vec2(.86,.84))*vec2(aspect,1.);float r=length(moon);c+=vec3(.65,.75,.86)*(1.-smoothstep(.012,.014,r))*.7+vec3(.08,.14,.23)*exp(-r*35.);
 vec3 night=mix(vec3(.008,.012,.025),vec3(.002,.004,.013),uv0.y);
 float side=smoothstep(.12,.49,abs(uv0.x-.5));
 c*=1.-treeFocus*(.17+.18*side);
 gl_FragColor=vec4(mix(night,c,landscape),1.);}
 `}));scene.add(sky);
 const terrainCanvas=document.createElement('canvas'),texture=new THREE.CanvasTexture(terrainCanvas);texture.colorSpace=THREE.SRGBColorSpace;
 const terrain=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false}));terrain.renderOrder=1;scene.add(terrain);
 // Screen-space terrain is an atmospheric backdrop; the 3D snow field handles gifts.
 const terrainDrop={value:1.4};
 terrain.material.onBeforeCompile=shader=>{
   shader.uniforms.terrainDrop=terrainDrop;
   shader.uniforms.treeFocus=treeFocus;
   shader.vertexShader='uniform float terrainDrop;\nvarying float landscapeX;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
     'landscapeX=position.x; gl_Position=vec4(position.x,position.y-terrainDrop,1.,1.);');
   shader.fragmentShader='uniform float treeFocus;\nvarying float landscapeX;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',`
     #include <colorspace_fragment>
     gl_FragColor.rgb*=1.-treeFocus*(.20+.17*smoothstep(.24,.98,abs(landscapeX)));
   `);
 };
 function resize(w,h){uniforms.aspect.value=w/h;terrainCanvas.width=w;terrainCanvas.height=h;const ctx=terrainCanvas.getContext('2d');let seed=8072;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};ctx.clearRect(0,0,w,h);
 const mist=ctx.createLinearGradient(0,h*.55,0,h*.74);
 mist.addColorStop(0,'rgba(91,132,153,0)');
 mist.addColorStop(.64,'rgba(91,132,153,.28)');
 mist.addColorStop(1,'rgba(91,132,153,0)');
 const snow=ctx.createLinearGradient(0,h*.64,0,h);
 snow.addColorStop(0,'#425d70');
 snow.addColorStop(.43,'#324c60');
 snow.addColorStop(1,'#203449');

 function snowbank(color,left,controlA,controlB,right){
   ctx.fillStyle=color;
   ctx.beginPath();
   ctx.moveTo(0,h*left);
   ctx.bezierCurveTo(w*.27,h*controlA,w*.72,h*controlB,w,h*right);
   ctx.lineTo(w,h);
   ctx.lineTo(0,h);
   ctx.fill();
 }
 function pine(x,base,height,color){
   const width=height*(.12+random()*.09);
   ctx.fillStyle=color;
   ctx.fillRect(x-width*.08,base-height*.35,width*.16,height*.35);
   ctx.beginPath();
   ctx.moveTo(x,base-height);
   for(let tier=1;tier<=7;tier++){
     const t=tier/7;
     ctx.lineTo(x-width*t*(.72+random()*.28),base-height*(1-t*.92));
     ctx.lineTo(x-width*t*.42,base-height*(1-t*.83));
   }
   for(let tier=7;tier>=1;tier--){
     const t=tier/7;
     ctx.lineTo(x+width*t*(.72+random()*.28),base-height*(1-t*.92));
     ctx.lineTo(x+width*t*.42,base-height*(1-t*.83));
   }
   ctx.closePath();
   ctx.fill();
 }

 function mountain(points,color){
   ctx.fillStyle=color;
   ctx.beginPath();
   points.forEach(([x,y],i)=>{
     if(i===0)ctx.moveTo(x*w,y*h);
     else ctx.lineTo(x*w,y*h);
   });
   ctx.closePath();
   ctx.fill();
 }
 // Pale distant ridges sit behind the crags and the treeline.
 mountain([[0,.59],[.10,.50],[.18,.55],[.29,.43],[.38,.52],[.48,.57],[.57,.51],[.63,.55],[.74,.44],[.86,.54],[.94,.48],[1,.54],[1,.72],[0,.72]],'#39546b');
 mountain([[.19,.56],[.29,.43],[.38,.52],[.34,.50],[.31,.52],[.285,.48],[.255,.53]],'#61798e');
 mountain([[.63,.55],[.74,.44],[.86,.54],[.79,.51],[.77,.53],[.735,.48],[.70,.52]],'#627b90');
 mountain([[0,.58],[.075,.54],[.155,.44],[.20,.49],[.25,.51],[.35,.60],[.47,.64],[.57,.59],[.66,.56],[.79,.455],[.86,.51],[.91,.50],[1,.59],[1,.73],[0,.73]],'#253f55');
 mountain([[.075,.54],[.155,.44],[.144,.50],[.16,.515],[.123,.52],[.104,.55],[.09,.53]],'#7a91a5');
 mountain([[.155,.44],[.20,.49],[.25,.51],[.278,.54],[.225,.522],[.20,.53],[.183,.506],[.16,.515],[.144,.50]],'#4f6b83');
 mountain([[.66,.56],[.79,.455],[.77,.507],[.784,.527],[.746,.519],[.721,.548],[.697,.537]],'#8299ac');
 mountain([[.79,.455],[.86,.51],[.91,.50],[.95,.54],[.901,.529],[.872,.546],[.83,.521],[.784,.527],[.77,.507]],'#526e87');

 // The far treeline dips into the clearing. Side stands reach forward into the frame.
 for(let i=0;i<96;i++){
   const x=(i+random())/96;
   const edge=Math.abs(x-.52)*2;
   pine(x*w,h*(.69+random()*.022),h*(.025+random()*.055+edge*.055),'#294654');
 }
 ctx.fillStyle=mist;
 ctx.fillRect(0,h*.55,w,h*.19);
 snowbank(snow,.67,.72,.67,.65);
 snowbank('#354f61',.74,.65,.83,.71);
 snowbank('#2a4356',.8,.71,.87,.75);
 for(const side of [0,1]){
   for(let i=0;i<23;i++){
     const depth=i/22;
     const inset=(1-depth)*.21+random()*.055-.025;
     const x=(side===0?inset:1-inset)*w;
     const base=h*(.675+depth*.14+random()*.023);
     const size=h*(.069+depth*.185+random()*.063);
     pine(x,base,size,depth<.48?'#223c49':'#142d3b');
   }
 }
 texture.needsUpdate=true;
 }
 return {scene,camera,resize,update(time,reveal,focus){
   uniforms.time.value=time;
   treeFocus.value=focus;
   uniforms.landscape.value=THREE.MathUtils.smoothstep(reveal,.03,1);
   uniforms.skyLift.value=.57*(1-reveal);
   terrainDrop.value=1.4*(1-THREE.MathUtils.smoothstep(reveal,.08,1));
   terrain.visible=reveal>.08;
   terrain.material.opacity=THREE.MathUtils.smoothstep(reveal,.09,.42);
 }};
}
