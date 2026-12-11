import * as THREE from 'three';

export function createPlush(scene,makePoints){
  const deer=new THREE.Group();
  deer.position.set(-2.48,0,1.08);
  deer.rotation.y=.30;
  deer.visible=false;
  scene.add(deer);
  const sphere=new THREE.SphereGeometry(1,16,12);
  function piece(color,x,y,z,sx,sy,sz,angle=0){
    const mesh=new THREE.Mesh(sphere,new THREE.MeshStandardMaterial({color,roughness:1}));
    mesh.position.set(x,y,z);
    mesh.scale.set(sx,sy,sz);
    mesh.rotation.z=angle;
    deer.add(mesh);
  }
  const tan=0xa87550, cream=0xe7cab0, cocoa=0x523a33;
  piece(tan,0,.25,0,.24,.25,.18);
  piece(cream,0,.24,.134,.145,.177,.07);
  piece(tan,0,.56,0,.202,.183,.157);
  piece(cream,0,.51,.124,.127,.085,.071);
  piece(0xa2393c,0,.546,.185,.045,.035,.036);
  for(const side of [-1,1]){
    piece(cocoa,side*.082,.592,.141,.017,.02,.014);
    piece(tan,side*.166,.677,0,.055,.101,.044,-side*.68);
    piece(cream,side*.175,.682,.032,.028,.061,.016,-side*.68);
    piece(cocoa,side*.094,.743,-.031,.023,.081,.023,-side*.21);
    piece(cocoa,side*.127,.774,-.031,.016,.053,.018,-side*.65);
    piece(tan,side*.151,.077,.096,.108,.076,.132);
    piece(tan,side*.192,.257,.057,.073,.114,.064,side*.29);
  }
  piece(0xac3146,0,.409,0,.181,.044,.144);
  piece(0xac3146,.075,.334,.136,.048,.092,.025,.25);
  const fibers=[];
  for(const [y,rx,ry,rz] of [[.25,.24,.25,.18],[.56,.202,.183,.157]]){
    for(let i=0;i<420;i++){
      const a=i*2.39996, v=1-(i+.5)*2/420;
      const ring=Math.sqrt(1-v*v);
      fibers.push(Math.cos(a)*rx*ring*1.045,y+v*ry*1.035,Math.sin(a)*rz*ring*1.045);
    }
  }
  const fuzz=makePoints(fibers,.014,0xe5ba96);
  fuzz.material.opacity=.22;
  deer.add(fuzz);
  return deer;
}
