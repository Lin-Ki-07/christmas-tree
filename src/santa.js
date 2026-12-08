import * as THREE from 'three';

export const santaGiftCount = 8;

export function createSantaFlight(scene, makePoints, releaseGift) {
  const sleigh = new THREE.Group();
  sleigh.visible = false;
  scene.add(sleigh);
  const sphere = new THREE.SphereGeometry(1, 12, 8);
  const box = new THREE.BoxGeometry();
  const red = new THREE.MeshBasicMaterial({color:0xc83245});
  const gold = new THREE.MeshBasicMaterial({color:0xffcc79});
  const fur = new THREE.MeshBasicMaterial({color:0x86604f});
  const white = new THREE.MeshBasicMaterial({color:0xffefdf});
  const black = new THREE.MeshBasicMaterial({color:0x362631});
  const skin = new THREE.MeshBasicMaterial({color:0xf1b79d});
  function part(parent, geometry, material, x,y,z, sx,sy,sz) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x,y,z);
    mesh.scale.set(sx,sy,sz);
    parent.add(mesh);
    return mesh;
  }
  part(sleigh,box,red,-.64,.08,0,1.25,.34,.57);
  part(sleigh,sphere,red,-1.18,.29,0,.21,.37,.29);
  part(sleigh,sphere,fur,-1.02,.44,0,.32,.38,.25);
  for (const z of [-.27,.27]) {
    part(sleigh,box,gold,-.58,-.17,z,1.57,.047,.045);
    part(sleigh,box,gold,.17,-.095,z,.29,.05,.045).rotation.z=.55;
    part(sleigh,box,gold,-.64,.27,z,1.16,.047,.045);
    part(sleigh,box,gold,-.57,-.07,z,.055,.21,.04);
  }
  part(sleigh,sphere,red,-.54,.48,0,.24,.29,.22);
  part(sleigh,sphere,skin,-.46,.78,0,.17,.17,.16);
  part(sleigh,sphere,white,-.34,.71,0,.125,.15,.14);
  part(sleigh,sphere,red,-.52,.95,0,.16,.16,.15).rotation.z=.35;
  part(sleigh,sphere,white,-.64,1.03,0,.066,.066,.066);
  part(sleigh,sphere,white,-.47,.88,0,.18,.045,.17);
  const legs = [];
  for (const x of [.94,2.07]) {
    part(sleigh,sphere,fur,x,.32,0,.38,.18,.14);
    part(sleigh,sphere,fur,x+.31,.54,0,.16,.14,.12);
    part(sleigh,sphere,red,x+.45,.52,0,.064,.057,.065);
    for (const z of [-.095,.095]) {
      part(sleigh,box,gold,x+.27,.72,z,.035,.25,.027).rotation.z=.33;
      part(sleigh,box,gold,x+.22,.77,z,.026,.12,.025).rotation.z=.9;
      for (const dx of [-.23,.22]) {
        legs.push(part(sleigh,box,black,x+dx,.14,z,.06,.27,.05));
      }
    }
  }
  part(sleigh,box,gold,.58,.26,0,2.35,.015,.018);
  const sparks = Array.from({length:95},(_,i)=>[
    -1.25-i*.025, (Math.random()-.5)*.24, (Math.random()-.5)*.55
  ]).flat();
  const trail = makePoints(sparks,.08,0xffce88);
  sleigh.add(trail);
  const duration=4.3;
  const drops=Array.from({length:santaGiftCount},(_,i)=>.35+.29*i/(santaGiftCount-1));
  let started=null,nextDrop=0;
  function positionAt(t) {
    return new THREE.Vector3(-13+26*t,6.1+1.25*Math.sin(Math.PI*t),-6+2*Math.sin(Math.PI*t));
  }
  return {
    start(now) {
      if(started!==null)return false;
      started=now;
      nextDrop=0;
      return true;
    },
    reset() {
      started=null;
      sleigh.visible=false;
    },
    update(now) {
      if(started===null)return;
      const t=THREE.MathUtils.clamp((now-started)/duration,0,1);
      sleigh.visible=t<1;
      sleigh.position.copy(positionAt(t));
      sleigh.rotation.z=.12*Math.cos(Math.PI*t);
      trail.material.opacity=.52+.24*Math.sin(now*10);
      legs.forEach((leg,i)=>{leg.rotation.z=.52*Math.sin(now*14+i*Math.PI/2);});
      while(nextDrop<drops.length&&t>=drops[nextDrop]){
        const origin=positionAt(drops[nextDrop]);
        origin.x-=.65;
        releaseGift(origin,nextDrop);
        nextDrop++;
      }
      if(t>=1)this.reset();
    }
  };
}
