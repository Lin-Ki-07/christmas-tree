import * as THREE from 'three';

export function createFestiveBurst(root, scene, glowTexture) {
  const group = new THREE.Group();
  group.visible = false;
  root.add(group);

  const glow = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshBasicMaterial({
    map: glowTexture, color: 0xffaa55, transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = .023;
  glow.renderOrder = 1;
  scene.add(glow);

  const lamp = new THREE.PointLight(0xffbd76, 0, 10, 2);
  lamp.position.set(0, 2.3, 0);
  group.add(lamp);

  let seed = 1832;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function path(index, count, radius) {
    const yaw = index * 2.399963 + random() * .46;
    const y = .35 + ((index * 19) % count) / count * 5.7;
    const reach = radius * (.48 + random() * .57);
    return {
      origin: new THREE.Vector3(Math.sin(yaw) * .85, .7 + y * .65, Math.cos(yaw) * .85),
      target: new THREE.Vector3(Math.sin(yaw) * reach, y, Math.cos(yaw) * reach),
      phase: random() * Math.PI * 2,
      size: random()
    };
  }

  const ornamentColors = [0xb3223c, 0xffc66b, 0x217a67, 0xffedd0];
  const material = new THREE.MeshStandardMaterial({ roughness: .44, metalness: .23 });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xffd58c, roughness: .38, metalness: .35, emissive: 0xb26824, emissiveIntensity: .29
  });
  const boxCount = 58;
  const ballCount = 53;
  const wrap = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, boxCount);
  const ribbons = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), gold, boxCount * 2);
  const bows = new THREE.InstancedMesh(new THREE.TorusGeometry(.15, .034, 5, 10), gold, boxCount * 2);
  const baubles = new THREE.InstancedMesh(new THREE.SphereGeometry(.5, 12, 8), material, ballCount);
  const caps = new THREE.InstancedMesh(new THREE.CylinderGeometry(.13, .16, .13, 8), gold, ballCount);
  for (const mesh of [wrap, ribbons, bows, baubles, caps]) {
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  const boxes = Array.from({ length: boxCount }, (_, index) => path(index, boxCount, 7.8));
  const balls = Array.from({ length: ballCount }, (_, index) => path(index + 5, ballCount, 7.5));
  const color = new THREE.Color();
  boxes.forEach((_, index) => wrap.setColorAt(index, color.setHex(ornamentColors[index % ornamentColors.length])));
  balls.forEach((_, index) => baubles.setColorAt(index, color.setHex(ornamentColors[(index + 1) % ornamentColors.length])));

  const sparks = new THREE.BufferGeometry();
  const origins = [];
  const destinations = [];
  const sizes = [];
  const hues = [];
  const tints = [0xffdf9d, 0xfff1d3, 0xee6480, 0x9addf1, 0xaee8c6];
  const sparkCount = 3600;
  for (let i = 0; i < sparkCount; i++) {
    const { origin, target } = path(i, sparkCount, i % 4 === 0 ? 8.15 : 5.9);
    origins.push(...origin);
    destinations.push(...target);
    sizes.push(random());
    color.setHex(tints[i % 9 < 5 ? i % 2 : i % tints.length]);
    hues.push(color.r, color.g, color.b);
  }
  sparks.setAttribute('position', new THREE.Float32BufferAttribute(origins, 3));
  sparks.setAttribute('destination', new THREE.Float32BufferAttribute(destinations, 3));
  sparks.setAttribute('seed', new THREE.Float32BufferAttribute(sizes, 1));
  sparks.setAttribute('tint', new THREE.Float32BufferAttribute(hues, 3));
  const uniforms = { progress: { value: 0 }, time: { value: 0 }, pixels: { value: 1 } };
  const fireflies = new THREE.Points(sparks, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 destination, tint;
      attribute float seed;
      uniform float progress, time, pixels;
      varying vec3 hue;
      varying float light;
      void main() {
        float launch = smoothstep(seed * .26, .82 + .18 * seed, progress);
        vec3 spot = mix(position, destination, launch);
        spot.y += sin(launch * 3.14159) * .58 + sin(time * 1.2 + seed * 82.) * .13 * launch;
        vec4 depth = modelViewMatrix * vec4(spot, 1.);
        float prominence = pow(seed, 3.2);
        gl_PointSize = clamp((22. + 175. * prominence) * pixels / max(2., -depth.z), 1.4, 32.);
        hue = tint;
        light = launch * (.47 + .53 * pow(.5 + .5 * sin(time * 2.7 + seed * 140.), 2.0));
        gl_Position = projectionMatrix * depth;
      }`,
    fragmentShader: `
      varying vec3 hue;
      varying float light;
      void main() {
        float radius = length(gl_PointCoord - .5) * 2.;
        float core = exp(-radius * radius * 13.);
        float halo = exp(-radius * radius * 3.8) * (1. - smoothstep(.71, 1., radius));
        gl_FragColor = vec4(hue * (1. + core * .5), (core * .76 + halo * .50) * light);
        #include <colorspace_fragment>
      }`
  }));
  fireflies.frustumCulled = false;
  group.add(fireflies);

  const base = new THREE.Object3D();
  const detail = new THREE.Object3D();
  const matrix = new THREE.Matrix4();
  function part(mesh, index, x, y, z, sx, sy, sz, tilt = 0) {
    detail.position.set(x, y, z);
    detail.rotation.set(0, 0, tilt);
    detail.scale.set(sx, sy, sz);
    detail.updateMatrix();
    mesh.setMatrixAt(index, matrix.multiplyMatrices(base.matrix, detail.matrix));
  }

  function place(item, index, spread, time) {
    const travel = THREE.MathUtils.smoothstep(spread, item.size * .22, .84 + item.size * .16);
    const size = travel * (.12 + item.size ** 2 * .39 + (index % 13 === 0 ? .19 : 0));
    base.position.copy(item.origin).lerp(item.target, travel);
    base.position.y += Math.sin(travel * Math.PI) * .45 + travel * Math.sin(time * 1.25 + item.phase) * .12;
    base.rotation.set(item.phase + time * .27, item.phase * .8 + time * .34, item.phase * .6 - time * .21);
    base.scale.setScalar(Math.max(.001, size));
    base.updateMatrix();
  }

  return {
    update(spread, time, pixelRatio) {
      group.visible = glow.visible = spread > .001;
      if (!group.visible) return;
      glow.material.opacity = .66 * spread;
      lamp.intensity = 12 * spread;
      uniforms.progress.value = spread;
      uniforms.time.value = time;
      uniforms.pixels.value = pixelRatio;
      boxes.forEach((item, index) => {
        place(item, index, spread, time);
        wrap.setMatrixAt(index, base.matrix);
        part(ribbons, index * 2, 0, 0, 0, .19, 1.02, 1.02);
        part(ribbons, index * 2 + 1, 0, 0, 0, 1.02, 1.022, .19);
        part(bows, index * 2, -.13, .58, 0, 1, .61, 1, -.55);
        part(bows, index * 2 + 1, .13, .58, 0, 1, .61, 1, .55);
      });
      balls.forEach((item, index) => {
        place(item, index, spread, time);
        baubles.setMatrixAt(index, base.matrix);
        part(caps, index, 0, .51, 0, 1, 1, 1);
      });
      for (const mesh of [wrap, ribbons, bows, baubles, caps]) mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
