import * as THREE from 'three';

export function createSnowGesture() {
  let armed=false,lastPair=-Infinity,wideGap=0;
  return {
    get armed(){return armed;},
    reset(){armed=false;lastPair=-Infinity;wideGap=0;},
    update(hands,now,aspect){
      if(now-lastPair>.45)this.reset();
      if(hands.length!==2)return false;
      const [a,b]=hands;
      const distance=(p,q)=>Math.hypot((p.x-q.x)*aspect,p.y-q.y);
      const palmSize=(distance(a[0],a[9])+distance(b[0],b[9]))/2;
      if(palmSize<.025)return false;
      const gap=distance(a[9],b[9])/palmSize;
      lastPair=now;
      if(gap>=2.65){armed=true;wideGap=Math.max(wideGap,gap);}
      if(!armed||gap>2.05||wideGap-gap<.65)return false;
      this.reset();
      return true;
    }
  };
}

export function createSnowman(scene) {
  const snowman = new THREE.Group();
  snowman.position.set(3.15, 0, .45);
  scene.add(snowman);
  const layers = Array.from({length:4}, () => {
    const group = new THREE.Group();
    group.visible = false;
    snowman.add(group);
    return group;
  });
  const [base, body, head, clothes] = layers;
  const snow = new THREE.MeshStandardMaterial({color:0xb6c9dd,roughness:1});
  const coal = new THREE.MeshStandardMaterial({color:0x17212d});
  const red = new THREE.MeshStandardMaterial({color:0xb62645,roughness:.8,side:THREE.DoubleSide});
  const carrot = new THREE.MeshStandardMaterial({color:0xff8632});
  const sphere = new THREE.SphereGeometry(1,24,16);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1.9,1.6),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){float a=1.-smoothstep(.08,.49,length(v-.5));gl_FragColor=vec4(.025,.055,.09,a*.48);}'
  }));
  shadow.rotation.x=-Math.PI/2;
  shadow.position.y=.025;
  shadow.renderOrder=2;
  shadow.visible=false;
  snowman.add(shadow);
  const packedSnow=sphere.clone();
  const vertices=packedSnow.attributes.position;
  for(let i=0;i<vertices.count;i++){
    const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
    const roughness=1+.052*Math.sin(8*x+3*z)*Math.cos(5*y-6*z)+.065*x*y;
    vertices.setXYZ(i,x*roughness,y*roughness,z*roughness);
  }
  packedSnow.computeVertexNormals();
  function add(group, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x,y,z);
    group.add(mesh);
    return mesh;
  }
  add(base,packedSnow,snow,0,.35,0).scale.set(.61,.43,.55);
  add(base,packedSnow,snow,.12,.02,0).scale.set(.76,.12,.63);
  add(body,packedSnow,snow,.025,1.00,0).scale.set(.46,.36,.42);
  for(const y of [.85,1.02,1.18]){
    add(body,sphere,coal,.025,y,.39).scale.setScalar(.033);
  }
  add(head,packedSnow,snow,0,1.53,0).scale.set(.33,.30,.31);
  for(const x of [-.11,.11]){
    add(head,sphere,coal,x,1.60,.294).scale.setScalar(.035);
  }
  add(head,new THREE.ConeGeometry(.064,.24,12),carrot,0,1.51,.40).rotation.x=Math.PI/2;
  const scarf = add(clothes,new THREE.TorusGeometry(.34,.049,10,32),red,.012,1.29,0);
  scarf.rotation.x=Math.PI/2;
  const tail=new THREE.BufferGeometry();
  tail.setAttribute('position',new THREE.Float32BufferAttribute([
    .10,1.31,.35, .23,1.30,.31,
    .13,1.17,.44, .26,1.17,.40,
    .17,1.01,.46, .30,1.03,.40
  ],3));
  tail.setIndex([0,2,1,1,2,3,2,4,3,3,4,5]);
  tail.computeVertexNormals();
  add(clothes,tail,red,0,0,0);
  add(clothes,new THREE.CylinderGeometry(.34,.34,.065,24),coal,0,1.79,0);
  add(clothes,new THREE.CylinderGeometry(.22,.25,.28,24),coal,0,1.94,0);
  add(clothes,new THREE.CylinderGeometry(.247,.25,.07,24),red,0,1.854,0);
  let completed=0, started=0;
  return {
    get count(){return completed;},
    advance(now){
      if(completed>=layers.length)return;
      if(completed>0)layers[completed-1].position.y=0;
      const layer=layers[completed++];
      layer.visible=true;
      layer.position.y=.9;
      started=now;
    },
    update(now){
      if(!completed)return;
      const t=THREE.MathUtils.clamp((now-started)/.55,0,1);
      layers[completed-1].position.y=.9*(1-t)**2;
      shadow.visible=completed>1||t>.55;
    },
    reset(){
      completed=0;
      shadow.visible=false;
      layers.forEach(layer=>{
        layer.visible=false;
        layer.position.y=0;
      });
    }
  };
}
