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
 vec3 curtain(vec2 p,float id){
 float x=p.x;float arc=.69+id*.115+.113*sin(x*2.3+id*1.26+time*.062)+.065*sin(x*5.5+id*2.4-time*.075)+.036*sin(x*10.8+id*.8+time*.09);
 float h=p.y-arc;float fold=x+.038*sin(10.*x+time*.15+id*2.)+.018*sin(p.y*5.+x*14.);
 float ribs=pow(.15+.85*noise(vec2(fold*75.,id*5.3)),1.6),fine=noise(vec2(fold*220.,p.y*8.+time*.09));
 float vein=sin(fold*63.+id*7.)*.5+.5,band=exp(-abs(h)*56.),rays=smoothstep(-.035,.025,h)*exp(-max(h,0.)*7.5);
 float envelope=smoothstep(-.83,-.47,x)*(1.-smoothstep(.55,1.16,x));
 vec3 teal=mix(vec3(.012,.45,.31),vec3(.075,.90,.61),pow(band,1.5));
 vec3 shade=mix(teal,vec3(.38,.095,.62),smoothstep(.025,.17,h)*(.55+.42*pow(sin(x*4.+id),2.)));
 return (shade*(band*(.45+.33*fine)+rays*(.17+1.9*ribs*mix(.4,1.,vein)))+vec3(.013,.14,.15)*exp(-abs(h)*16.))*(.28+.72*clouds(vec2(x*8.+id*9.,time*.14)))*envelope*(1.-id*.16);
 }
 void main(){vec2 uv=uv0,p=vec2((uv.x-.5)*clamp(aspect,.82,2.1),uv.y);
 vec3 c=mix(vec3(.045,.135,.191),vec3(.012,.028,.068),smoothstep(.13,.96,uv.y));
 c+=vec3(.009,.044,.054)*clouds(vec2(p.x*6.,p.y*11.));
 vec2 a=p;a.y+=.20*a.x+.035*sin(a.x*6.+time*.05);
 c+=(curtain(a,0.)*.67+curtain(a+vec2(.25,.16),1.)*.57+curtain(a-vec2(.20,.002),2.)*.35)*smoothstep(.28,.57,uv.y);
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
 const snow=ctx.createLinearGradient(0,h*horizon,0,h);snow.addColorStop(0,'#294454');snow.addColorStop(.4,'#23394f');snow.addColorStop(1,'#091625');ctx.fillStyle=snow;ctx.beginPath();ctx.moveTo(0,h*.72);ctx.bezierCurveTo(w*.3,h*.68,w*.7,h*.73,w,h*.70);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.fill();texture.needsUpdate=true;
 }
 return {scene,camera,resize,update(time,fade){uniforms.time.value=time;uniforms.fade.value=fade;terrain.material.opacity=fade;}};
}
