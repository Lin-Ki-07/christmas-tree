// Aurora curtain equations adapted from Aurora Noël src/sky.js.
// Copyright (c) 2026 wdaaaa — MIT; see THIRD_PARTY_NOTICES.md.
import * as THREE from 'three';

export function createBackground(){
 const scene=new THREE.Scene(),camera=new THREE.Camera();
 const uniforms={time:{value:0},aspect:{value:1},fade:{value:0}};
 const sky=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:`
 varying vec2 uv0;uniform float time,aspect,fade;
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
 void main(){vec2 uv=uv0,p=vec2((uv.x-.5)*clamp(aspect,.82,2.1),uv.y);
 vec3 c=mix(vec3(.045,.135,.191),vec3(.012,.028,.068),smoothstep(.13,.96,uv.y));
 c+=vec3(.009,.044,.054)*clouds(vec2(p.x*6.,p.y*11.));
 float centerDim=mix(.55,1.,smoothstep(.04,.45,abs(p.x)));
 c+=(curtain(p,0.)*.76+curtain(p+vec2(.23,0.),1.)*.29)*centerDim;
 float horizonDistance=(uv.y-.37)*8.;
 c+=vec3(.017,.065,.073)*exp(-horizonDistance*horizonDistance);
 vec2 grid=vec2(uv.x*aspect,uv.y)*150.,cell=floor(grid),f=fract(grid)-.5;float seed=hash(cell);vec2 offset=vec2(hash(cell+56.),hash(cell-22.))-.5;
 float stars=step(.985,seed)*exp(-dot(f-offset*.7,f-offset*.7)*700.)*(.7+.3*sin(time*.5+seed*110.));c+=vec3(.58,.76,1.)*stars*smoothstep(.35,.65,uv.y);
 vec2 moon=(uv-vec2(.86,.84))*vec2(aspect,1.);float r=length(moon);c+=vec3(.65,.75,.86)*(1.-smoothstep(.012,.014,r))*.7+vec3(.08,.14,.23)*exp(-r*35.);
 gl_FragColor=vec4(c*fade,1.);}
 `}));scene.add(sky);
 const terrainCanvas=document.createElement('canvas'),texture=new THREE.CanvasTexture(terrainCanvas);texture.colorSpace=THREE.SRGBColorSpace;
 const terrain=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false}));terrain.renderOrder=1;scene.add(terrain);
 // Screen-space terrain is an atmospheric backdrop; the 3D snow field handles gifts.
 terrain.material.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','gl_Position=vec4(position.xy,1.,1.);');};
 function resize(w,h){uniforms.aspect.value=w/h;terrainCanvas.width=w;terrainCanvas.height=h;const ctx=terrainCanvas.getContext('2d');let seed=8072;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};ctx.clearRect(0,0,w,h);
 const horizon=.67;
 for(let layer=0;layer<3;layer++){const base=h*(horizon+layer*.018);ctx.fillStyle=['#233e53','#193447','#112b3b'][layer];ctx.beginPath();ctx.moveTo(0,base);for(let x=-80;x<w+100;x+=70+random()*90){ctx.lineTo(x,base);ctx.lineTo(x+40,base-h*(.055+random()*.10)*(1-layer*.22));ctx.lineTo(x+100,base);}ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();}
 for(let i=0;i<190;i++){const x=random()*w,y=h*(horizon+.025+random()*.025),size=h*(.012+random()*.037);ctx.fillStyle='#0a202f';for(let j=0;j<4;j++){const t=j/4;ctx.beginPath();ctx.moveTo(x,y-size+t*size*.6);ctx.lineTo(x-size*(.13+t*.2),y-size*.45+t*size*.6);ctx.lineTo(x+size*(.13+t*.2),y-size*.45+t*size*.6);ctx.fill();}}
 const snow=ctx.createLinearGradient(0,h*horizon,0,h);
 snow.addColorStop(0,'#315256');
 snow.addColorStop(.4,'#263f51');
 snow.addColorStop(1,'#091625');
 ctx.fillStyle=snow;
 ctx.beginPath();
 ctx.moveTo(0,h*.72);
 ctx.bezierCurveTo(w*.3,h*.68,w*.7,h*.73,w,h*.70);
 ctx.lineTo(w,h);
 ctx.lineTo(0,h);
 ctx.fill();
 texture.needsUpdate=true;
 }
 return {scene,camera,resize,update(time,fade){uniforms.time.value=time;uniforms.fade.value=fade;terrain.material.opacity=fade;}};
}
