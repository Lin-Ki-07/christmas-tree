import * as THREE from 'three';

export function createSnowRub() {
  let finger, previous, direction, travel=0, lastAt, activeUntil=0;

  function reset(){
    finger=previous=direction=lastAt=undefined;
    travel=0;
    activeUntil=0;
  }

  function update(hand, now, aspect=4/3){
    if(!hand){reset();return null;}
    if(now-lastAt>.24)reset();
    lastAt=now;
    const distance=(a,b)=>Math.hypot((a.x-b.x)*aspect,a.y-b.y,(a.z-b.z)*aspect);
    const palm=distance(hand[0],hand[9]);
    const thumb=hand[4];
    if(palm<.001){reset();return null;}
    finger??=distance(thumb,hand[8])<=distance(thumb,hand[12])?8:12;
    const tip=hand[finger];
    if(distance(thumb,tip)>palm*.42){reset();return null;}

    const relative=new THREE.Vector3((thumb.x-tip.x)*aspect,thumb.y-tip.y,(thumb.z-tip.z)*aspect).divideScalar(palm);
    if(!previous){previous=relative;return null;}
    const movement=relative.clone().sub(previous);
    const length=movement.length();
    if(length<.018)return null;
    previous=relative;
    if(!direction||direction.dot(movement)<0){
      // Require a stroke followed by a reversal before a held pinch can sprinkle.
      if(travel>=.065)activeUntil=now+.28;
      direction=movement.clone().normalize();
      travel=0;
    }
    travel+=length;
    if(now>activeUntil)return null;
    return {x:1-(thumb.x+tip.x)/2,strength:Math.min(1,length/.12)};
  }

  return {update,reset};
}

export function createSnowSprinkle() {
  const capacity=1400;
  const particles=[];
  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,0,2);
  camera.position.z=1;
  const geometry=new THREE.BufferGeometry();
  const positions=new THREE.BufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage);
  const flakes=new THREE.BufferAttribute(new Float32Array(capacity*4),4).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position',positions);
  geometry.setAttribute('flake',flakes);
  const material=new THREE.ShaderMaterial({
    uniforms:{pixelScale:{value:1}},
    transparent:true, depthTest:false, depthWrite:false,
    vertexShader:`
      uniform float pixelScale;
      attribute vec4 flake;
      varying vec3 appearance;
      void main(){
        appearance=flake.yzw;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=flake.x*pixelScale;
      }
    `,
    fragmentShader:`
      varying vec3 appearance;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float radius=length(p);
        float soft=1.-smoothstep(.28,.96,radius);
        float angle=atan(p.y,p.x)+appearance.x;
        float arm=abs(sin(angle*3.))*radius;
        float branch=abs(arm-abs(radius-.49)*.72);
        float crystal=max(
          (1.-smoothstep(.055,.14,arm))*(1.-smoothstep(.72,.96,radius)),
          (1.-smoothstep(.025,.115,branch))*smoothstep(.34,.48,radius)*(1.-smoothstep(.62,.76,radius))
        );
        float opacity=mix(soft,max(soft*.18,crystal),appearance.z)*appearance.y;
        gl_FragColor=vec4(.81,.9,1.,opacity);
        #include <colorspace_fragment>
      }
    `
  });
  const points=new THREE.Points(geometry,material);
  points.frustumCulled=false;
  scene.add(points);

  function emit({x,strength}){
    const count=Math.round(9+strength*10);
    const center=THREE.MathUtils.clamp(x,.035,.965);
    if(particles.length+count>capacity)particles.splice(0,particles.length+count-capacity);
    for(let i=0;i<count;i++){
      const depth=Math.random();
      const near=depth>.83;
      particles.push({
        x:center+(Math.random()+Math.random()-1)*(.11+strength*.07),
        y:-.015-Math.random()*.13,
        drift:(Math.random()-.45)*.042,
        fall:.19+depth*.16+Math.random()*.09,
        sway:.009+depth*.032,
        frequency:1+Math.random()*2.7,
        phase:Math.random()*Math.PI*2,
        spin:(Math.random()-.5)*2.4,
        size:near?8+Math.random()*7:2.1+depth*4.3,
        crystal:near?.85:0,
        age:0,
        opacity:.44+depth*.38
      });
    }
  }

  function render(renderer,dt){
    let count=0;
    for(const flake of particles){
      flake.age+=dt;
      const y=flake.y+flake.age*flake.fall;
      if(y>1.03)continue;
      const sway=Math.sin(flake.phase+flake.age*flake.frequency)-Math.sin(flake.phase);
      const x=flake.x+flake.drift*flake.age+flake.sway*sway;
      const angle=flake.phase+flake.spin*flake.age;
      const size=flake.size*(.85+.15*Math.cos(angle));
      positions.setXYZ(count,x*2-1,1-y*2,0);
      flakes.setXYZW(count,size,angle,flake.opacity,flake.crystal);
      particles[count++]=flake;
    }
    particles.length=count;
    if(!count)return;
    positions.needsUpdate=true;
    flakes.needsUpdate=true;
    material.uniforms.pixelScale.value=renderer.getPixelRatio();
    geometry.setDrawRange(0,count);
    renderer.render(scene,camera);
  }

  return {emit,render,clear(){particles.length=0;}};
}
