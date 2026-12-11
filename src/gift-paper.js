import * as THREE from 'three';

export function createGiftPaper(width,height,depth,material){
  const group=new THREE.Group();
  group.visible=false;
  const rows=20, columns=16;
  const front=material.clone();
  const back=new THREE.MeshStandardMaterial({color:0xffdfbf,side:THREE.BackSide,roughness:1});
  const flat=new THREE.PlaneGeometry(width,height*.84,columns,rows);
  const flap=flat.clone();
  group.add(new THREE.Mesh(flat,front),new THREE.Mesh(flap,front),new THREE.Mesh(flap,back));
  const edge=[0,.08,-.09,.04,-.03,.11,-.06,.03,0];
  const top=height*.34, bottom=-height*.5, face=depth/2+.003;
  const radius=height*.16, maxAngle=1.95;
  let previous=-1;

  function update(progress,fall=0){
    group.visible=fall<1;
    group.children[0].visible=progress<1;
    group.position.set(fall*width*.45,-fall*fall*height*2,0);
    group.rotation.z=-fall*.58;
    if(progress===previous)return;
    previous=progress;
    const remaining=flat.attributes.position, curling=flap.attributes.position;
    for(let col=0;col<=columns;col++){
      const u=col/columns;
      const x=(u-.5)*width;
      const start=top-height*(.025+.19*u*u*u);
      const roughness=edge[col%(edge.length-1)]*height*.24;
      const seam=THREE.MathUtils.lerp(start,bottom,progress)+Math.sin(Math.PI*progress)*roughness;
      for(let row=0;row<=rows;row++){
        const v=row/rows, i=row*(columns+1)+col;
        remaining.setXYZ(i,x,THREE.MathUtils.lerp(seam,bottom,v),face);
        const length=(top-seam)*(1-v);
        const angle=Math.min(maxAngle,length/radius);
        const tail=Math.max(0,length-maxAngle*radius);
        curling.setXYZ(i,x, seam+radius*Math.sin(angle)+tail*Math.cos(angle),
          face+.001+radius*(1-Math.cos(angle))+tail*Math.sin(angle));
      }
    }
    for(const geometry of [flat,flap]){
      geometry.attributes.position.needsUpdate=true;
      geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
    }
  }

  return {group,surfaces:group.children,update};
}
