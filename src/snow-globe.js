import * as THREE from 'three';

const radius = 1.18;
const centerY = 1.12;
const floorY = .43;

export function createSnowGlobe(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, alpha:true, antialias:true});
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 30);
  camera.position.set(0, 2.65, 5.35);
  camera.lookAt(0, 1.14, 0);
  const globe = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.position.y=centerY;
  globe.position.y=-centerY;
  pivot.add(globe);
  scene.add(pivot, new THREE.HemisphereLight(0xc4dcff, 0x443442, 2.1));
  const key = new THREE.DirectionalLight(0xffe4bf, 2.25);
  key.position.set(-3, 5, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7eb6ff, 1.35);
  rim.position.set(3, 3, -4);
  scene.add(rim);

  const material = (color, options={}) => new THREE.MeshStandardMaterial({color, ...options});
  const wood = material(0x502614, {roughness:.32});
  const brass = material(0xc58539, {metalness:.48, roughness:.25});
  const snow = material(0xd8e7f3, {roughness:.88});
  const pine = material(0x143f36);
  const windowLight = material(0xffbf63, {emissive:0xff9531, emissiveIntensity:1.35});
  const cube = new THREE.BoxGeometry();
  function mesh(parent, geometry, surface, x, y, z) {
    const object = new THREE.Mesh(geometry, surface);
    object.position.set(x,y,z);
    parent.add(object);
    return object;
  }
  function box(parent, surface, x,y,z, width,height,depth) {
    const object = mesh(parent,cube,surface,x,y,z);
    object.scale.set(width,height,depth);
    return object;
  }
  const baseProfile = [
    [0,.04],[.89,.04],[1.03,.055],[1.11,.105],[1.11,.15],[1.03,.19],
    [1,.26],[1.04,.3],[1.12,.34],[1.13,.39],[1.07,.43],[0,.43]
  ].map(([x,y])=>new THREE.Vector2(x,y));
  mesh(globe,new THREE.LatheGeometry(baseProfile,96),wood,0,0,0);
  for (const [size,y,thickness] of [[1.094,.119,.02],[1.049,.301,.017],[1.116,.373,.021]]) {
    mesh(globe,new THREE.TorusGeometry(size,thickness,10,96),brass,0,y,0).rotation.x=Math.PI/2;
  }
  const plaque = box(globe,brass,0,.23,1.004,.37,.105,.035);
  plaque.rotation.x=-.08;
  mesh(globe,new THREE.CylinderGeometry(.968,.97,.055,64),snow,0,floorY-.018,0);

  const roof = material(0x312b36);
  const timber = material(0x40261d);
  const walls = [0x955033,0xb68453,0x6e4945].map(color=>material(color));
  function cottage(x,z,angle,scale,index) {
    const house = new THREE.Group();
    house.position.set(x,floorY,z);
    house.rotation.y=angle;
    house.scale.setScalar(scale);
    globe.add(house);
    box(house,walls[index%walls.length],0,.128,0,.29,.256,.25);
    const gable = new THREE.Shape();
    gable.moveTo(-.145,0);
    gable.lineTo(.145,0);
    gable.lineTo(0,.115);
    gable.closePath();
    const geometry = new THREE.ExtrudeGeometry(gable,{depth:.25,bevelEnabled:false});
    mesh(house,geometry,walls[index%walls.length],0,.25,-.125);
    for (const side of [-1,1]) {
      const pitch = -side*.67;
      box(house,roof,side*.08,.32,0,.213,.022,.305).rotation.z=pitch;
      box(house,snow,side*.08,.332,0,.21,.016,.309).rotation.z=pitch;
      box(house,timber,side*.131,.123,.13,.016,.247,.017);
      box(house,windowLight,side*.078,.15,.13,.05,.066,.012);
      box(house,timber,side*.078,.15,.138,.008,.067,.008);
      box(house,timber,side*.078,.15,.138,.05,.008,.008);
    }
    box(house,timber,0,.063,.131,.05,.124,.015);
    box(house,windowLight,-.15,.143,.012,.014,.061,.052);
    box(house,timber,.082,.357,-.064,.049,.124,.046);
    box(house,snow,.082,.422,-.064,.061,.015,.058);
  }
  [
    [-.43,.31,.28,.98], [.42,.36,-.32,1.04], [-.65,-.05,.45,.92],
    [.61,-.15,-.45,.9], [-.32,-.49,.07,1.08]
  ].forEach(([x,z,angle,scale],i)=>cottage(x,z,angle,scale,i));

  const cone = new THREE.ConeGeometry(1,1,11);
  function tree(x,z,height,decorated=false) {
    box(globe,timber,x,floorY+.045,z,.034,.09,.034);
    for (let tier=0;tier<4;tier++) {
      const span=height*(.32-tier*.058);
      const y=floorY+height*(.31+tier*.164);
      const branches=mesh(globe,cone,pine,x,y,z);
      branches.scale.set(span,height*.45,span);
      const cap=mesh(globe,cone,snow,x,y+height*.066,z);
      cap.scale.set(span*.68,height*.33,span*.68);
    }
    if (!decorated) return;
    const light = new THREE.SphereGeometry(.011,8,6);
    for (let i=0;i<45;i++) {
      const t=i/45, angle=t*Math.PI*12;
      const r=height*(.265-.242*t);
      mesh(globe,light,windowLight,x+Math.cos(angle)*r,floorY+height*(.19+.75*t),z+Math.sin(angle)*r);
    }
    const star=new THREE.Shape();
    for (let i=0;i<10;i++) {
      const a=Math.PI/2+i*Math.PI/5, r=i%2?.029:.062;
      star[i===0?'moveTo':'lineTo'](Math.cos(a)*r,Math.sin(a)*r);
    }
    star.closePath();
    mesh(globe,new THREE.ExtrudeGeometry(star,{depth:.015,bevelEnabled:false}),windowLight,x,floorY+height*1.055,z);
  }
  tree(0,.045,.84,true);
  const forest = [
    [-.79,.17,.3],[-.8,-.21,.39],[-.65,-.4,.45],[-.52,-.62,.38],
    [-.18,-.76,.49],[.02,-.8,.56],[.22,-.73,.42],[.37,-.64,.5],
    [.54,-.5,.45],[.72,-.36,.34],[.82,.07,.35],[.69,.5,.29],[-.62,.51,.24]
  ];
  forest.forEach(([x,z,height])=>tree(x,z,height));

  const glass = new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{},
    vertexShader:`
      varying vec3 normalInView;
      varying vec3 viewDirection;
      void main(){
        vec4 view = modelViewMatrix * vec4(position,1.);
        normalInView = normalize(normalMatrix * normal);
        viewDirection = -view.xyz;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader:`
      varying vec3 normalInView;
      varying vec3 viewDirection;
      void main(){
        vec3 n = normalize(normalInView);
        float rim = pow(1. - clamp(dot(normalize(viewDirection),n),0.,1.),3.);
        float softbox = pow(max(dot(n,normalize(vec3(-.64,.7,.34))),0.),45.);
        float cool = pow(max(dot(n,normalize(vec3(.65,.54,.42))),0.),20.);
        vec3 tint = vec3(.58,.77,.94) + vec3(.34,.17,.05) * softbox;
        gl_FragColor = vec4(tint, .025 + rim*.49 + softbox*.44 + cool*.13);
        #include <colorspace_fragment>
      }
    `
  });
  const domeAngle=Math.acos((floorY-centerY)/radius);
  const shell=mesh(globe,new THREE.SphereGeometry(radius,64,40,0,Math.PI*2,0,domeAngle),glass,0,centerY,0);
  shell.renderOrder=2;

  const count=2400;
  const positions=new Float32Array(count*3);
  const flakes=Array.from({length:count},(_,i)=>{
    const angle=Math.random()*Math.PI*2, r=Math.sqrt(Math.random())*.91;
    positions.set([Math.cos(angle)*r,floorY+.015,Math.sin(angle)*r],i*3);
    return {fall:.24+Math.random()*.27,phase:angle,velocity:new THREE.Vector3()};
  });
  const snowGeometry=new THREE.BufferGeometry();
  snowGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  const snowPoints=new THREE.Points(snowGeometry,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(13./-view.z,1.2,4.2);
      }
    `,
    fragmentShader:`
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.87,.94,1.,(1.-smoothstep(.04,.5,d))*.74);
      }
    `
  }));
  snowPoints.frustumCulled=false;
  snowPoints.renderOrder=1;
  globe.add(snowPoints);

  const snowFloor=floorY+.016;
  const insideRadius=radius-.055;
  const position=new THREE.Vector3();
  const kick=new THREE.Vector3();
  const inverse=new THREE.Quaternion();
  let yaw=0, pitch=0, roll=0, agitation=0;
  let last=0, frame=0, visible=false;
  function requestDraw() {
    if (!visible||frame) return;
    last=performance.now();
    frame=requestAnimationFrame(draw);
  }
  function stir(power, dx=0, dy=0) {
    inverse.copy(pivot.quaternion).invert();
    agitation=Math.min(1.4,agitation+power*.7);
    for (const {velocity} of flakes) {
      const spread=(Math.random()-.5)*power;
      kick.set(dx*power+spread, (-dy*.45+.5+Math.random()*.9)*power, (Math.random()-.5)*power*1.1);
      velocity.add(kick.applyQuaternion(inverse)).clampLength(0,2.6);
    }
    requestDraw();
  }
  function shake() { stir(1.1); }
  function draw(now) {
    const dt=Math.min(Math.max(0,(now-last)*.001),.07);
    last=now;
    agitation*=Math.exp(-1.35*dt);
    const follow=1-Math.exp(-dt*16);
    pivot.rotation.x+=(pitch-pivot.rotation.x)*follow;
    pivot.rotation.y+=(yaw-pivot.rotation.y)*follow;
    pivot.rotation.z+=(roll-pivot.rotation.z)*follow;
    const damping=Math.exp(-dt*1.8);
    let snowMoving=false;
    for(let i=0;i<count;i++){
      const flake=flakes[i], j=i*3;
      const {velocity,fall,phase}=flake;
      position.fromArray(positions,j);
      const airborne=position.y>snowFloor+.0001||velocity.y>0;
      if(airborne){
        const eddy=agitation*dt;
        velocity.x=velocity.x*damping+Math.sin(now*.003+phase)*eddy;
        velocity.z=velocity.z*damping+Math.cos(now*.002+phase)*eddy;
        velocity.y=-fall+(velocity.y+fall)*damping;
        position.addScaledVector(velocity,dt);
      }
      position.y=Math.max(snowFloor,position.y);
      position.y-=centerY;
      if(position.lengthSq()>insideRadius**2){
        position.setLength(insideRadius);
        const outward=velocity.dot(position)/(insideRadius**2);
        if(outward>0)velocity.addScaledVector(position,-1.25*outward);
      }
      position.y+=centerY;
      if(position.y<=snowFloor+.0001){
        position.y=snowFloor;
        velocity.set(0,0,0);
      }else{
        snowMoving=true;
      }
      position.toArray(positions,j);
    }
    snowGeometry.attributes.position.needsUpdate=true;
    renderer.render(scene,camera);
    const rotating=Math.abs(yaw-pivot.rotation.y)+Math.abs(pitch-pivot.rotation.x)+Math.abs(roll-pivot.rotation.z)>.001;
    frame=snowMoving||rotating?requestAnimationFrame(draw):0;
  }
  function resize() {
    if(!visible)return;
    const size=canvas.clientWidth;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
    renderer.setSize(size,size,false);
    requestDraw();
  }
  new ResizeObserver(resize).observe(canvas);
  return {
    show(){
      visible=true;
      resize();
      shake();
    },
    hide(){visible=false;cancelAnimationFrame(frame);frame=0;pitch=0;roll=0;},
    shake,
    move(dx,dy,seconds){
      yaw+=dx*3.2;
      pitch=THREE.MathUtils.clamp(pitch+dy*2.5,-.44,.44);
      roll=THREE.MathUtils.clamp(roll-dx*1.3,-.28,.28);
      const distance=Math.hypot(dx,dy);
      const speed=distance/seconds;
      const power=Math.min(.55,distance*5)*Math.min(1,Math.max(0,speed-.28));
      if(power>.015)stir(power,-dx/distance,-dy/distance);
      requestDraw();
    },
    release(){pitch=0;roll=0;requestDraw();}
  };
}
