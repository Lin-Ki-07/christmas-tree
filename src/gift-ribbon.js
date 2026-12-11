import * as THREE from 'three';

export function createGiftRibbon(width,height,depth,color){
  const group=new THREE.Group();
  const material=new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:.45});
  const bandWidth=Math.min(width,depth)*.12;
  const segments=36;
  const strips=Array.from({length:6},()=>{
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array((segments+1)*6),3));
    const indices=[];
    for(let i=0;i<segments;i++){
      const a=i*2;
      indices.push(a,a+1,a+2,a+1,a+3,a+2);
    }
    geometry.setIndex(indices);
    const mesh=new THREE.Mesh(geometry,material);
    group.add(mesh);
    return mesh;
  });
  const [frontWrap,sideWrap,leftLoop,rightLoop,leftTail,tail]=strips;
  const top=height/2+.009, front=depth/2+.011, side=width/2+.011;
  const vector=new THREE.Vector3(), across=new THREE.Vector3();
  function strip(mesh,points,axis,twist=0,linear=false){
    const vertices=points.map(p=>new THREE.Vector3(...p));
    const curve=linear?null:new THREE.CatmullRomCurve3(vertices);
    const attribute=mesh.geometry.attributes.position;
    for(let i=0;i<=segments;i++){
      const t=i/segments;
      const span=t*(vertices.length-1);
      const index=Math.min(Math.floor(span),vertices.length-2);
      const center=linear?vertices[index].clone().lerp(vertices[index+1],span-index):curve.getPoint(t);
      const tangent=linear?vertices[index+1].clone().sub(vertices[index]).normalize():curve.getTangent(t);
      across.copy(axis).addScaledVector(tangent,-axis.dot(tangent));
      if(across.lengthSq()<.00001)across.set(0,1,0).addScaledVector(tangent,-tangent.y);
      across.normalize();
      across.applyAxisAngle(tangent,twist*t).multiplyScalar(bandWidth/2);
      vector.copy(center).sub(across);
      attribute.setXYZ(i*2,vector.x,vector.y,vector.z);
      vector.copy(center).add(across);
      attribute.setXYZ(i*2+1,vector.x,vector.y,vector.z);
    }
    attribute.needsUpdate=true;
    mesh.geometry.computeVertexNormals();
    mesh.geometry.computeBoundingSphere();
  }
  const xAxis=new THREE.Vector3(1,0,0), zAxis=new THREE.Vector3(0,0,1);
  let previous=-1;
  function update(progress){
    if(previous===progress)return;
    previous=progress;
    group.visible=progress<1;
    if(!group.visible)return;
    const release=THREE.MathUtils.smoothstep(progress,.58,1);
    for(const mesh of [frontWrap,sideWrap,leftLoop,rightLoop,leftTail])mesh.visible=release<.9;
    const wrap=(edge,swap)=>[
      [0,top,0],[0,top,edge*.5],[0,top,edge],
      [0,0,edge],[0,-top,edge],[0,-top,0],[0,-top,-edge],
      [0,0,-edge],[0,top,-edge],[0,top,0]
    ].map(([x,y,z])=>{
      const lift=1+release*.35;
      return swap?[z*lift,y*lift,x]:[x,y*lift,z*lift];
    });
    // Linear spans keep the wrapped sections against the flat faces.
    strip(frontWrap,wrap(front,false),xAxis,0,true);
    strip(sideWrap,wrap(side,true),zAxis,0,true);
    const knot=top+.029, loopSize=Math.max(.035,bandWidth*1.7);
    for(const [sign,mesh] of [[-1,leftLoop],[1,rightLoop]]){
      const loop=loopSize*Math.max(.04,1-progress*(sign===1?1.65:1.18));
      mesh.visible=progress<(sign===1?.59:.84);
      strip(mesh,[[0,knot,0],[sign*loop*.62,knot+.035,-.028],
        [sign*loop,knot+.018,.003],[sign*loop*.6,knot,.036],[0,knot,.008]],zAxis,sign*.6);
    }
    const lip=front+bandWidth*.75;
    strip(leftTail,[[0,knot,0],[-loopSize*.55,top+.026,front*.53],
      [-loopSize*.86,top+.029,lip],[-loopSize,top-.045-release*.22,lip+.028]],xAxis,-.22);
    strip(tail,[[0,knot,0],[loopSize*.5,top+.034,front*.58],
      [loopSize+.16*progress,top+.034,lip+.04*progress],
      [loopSize+.26*progress,top-.042-release*.24,lip+.026+.11*progress],
      [loopSize+.39*progress,top-.085-release*.34,lip+.035+.14*progress]],xAxis,progress*1.2);
  }
  update(0);
  return {group,update};
}
