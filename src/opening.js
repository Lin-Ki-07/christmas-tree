import * as THREE from 'three';
import { createPinch, nearestStar } from './star-grab.js';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const count = 6000;
const heroLayout = [
  [-.58, .33, 23], [-.36, -.24, 17], [.06, .14, 19],
  [.38, -.21, 21], [.58, .36, 25]
];

function seededRandom(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function glowSprite(texture, color) {
  const material = new THREE.SpriteMaterial({map: texture, color, transparent: true,
    depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false});
  const sprite = new THREE.Sprite(material);
  sprite.visible = false;
  return sprite;
}

function flareTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 61);
  glow.addColorStop(0, '#fff');
  glow.addColorStop(.13, '#ffffffe0');
  glow.addColorStop(.37, '#ffffff35');
  glow.addColorStop(1, '#ffffff00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  for (const [x, y] of [[64,15],[68,59],[101,64],[68,68],[64,113],[60,68],[27,64],[60,59]]) {
    ctx.lineTo(x, y);
  }
  ctx.fill();
  return new THREE.CanvasTexture(canvas);
}

export function createOpening(scene, camera, canvas, glowTexture) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const cameraStart = new THREE.Vector3(0, 7.6, 15);
  const aimStart = new THREE.Vector3(0, 14.4, 0);
  const cameraEnd = new THREE.Vector3(0, 3.7, 12);
  const aimEnd = new THREE.Vector3(0, 2.5, 0);
  const startPitch = Math.atan2(aimStart.y - cameraStart.y, cameraStart.z);
  const endPitch = Math.atan2(aimEnd.y - cameraEnd.y, cameraEnd.z);
  const fovScale = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const aim = new THREE.Vector3();
  const openingSpace = new THREE.Group();
  scene.add(openingSpace);

  function pointCamera(position, target) {
    camera.position.copy(position);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }

  pointCamera(cameraStart, aimStart);
  openingSpace.position.copy(camera.position);
  openingSpace.quaternion.copy(camera.quaternion);
  openingSpace.updateMatrixWorld(true);

  const positions = new Float32Array(count * 3);
  const start = new Float32Array(positions.length);
  const goals = new Float32Array(positions.length);
  const sizes = new Float32Array(count);
  const brightness = new Float32Array(count);
  const seeds = new Float32Array(count);
  const uniforms = {
    time: {value: 0}, pixelRatio: {value: 1}, dispersion: {value: 0},
    intensity: {value: 0}, skyOpacity: {value: 1}
  };
  const random = seededRandom(17012);
  for (let i = 0; i < count; i++) {
    const layer = i / count;
    seeds[i] = random();
    sizes[i] = layer < .72 ? lerp(.65, 1.55, random()) : lerp(1.5, 2.9, random());
    brightness[i] = layer < .72 ? lerp(.16, .50, random()) : lerp(.36, .9, random());
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('brightness', new THREE.BufferAttribute(brightness, 1));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seeds, 1));
  const dust = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float time, pixelRatio, dispersion, intensity;
      attribute float size, brightness, seed;
      varying float strength, tint;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.);
        float spreadSize = size * clamp(19. / -view.z, .55, 1.65);
        gl_PointSize = max(1., mix(3.1, spreadSize, dispersion) * pixelRatio);
        gl_Position = projectionMatrix * view;
        float twinkle = .74 + .26 * sin(time * (1.3 + seed * 2.2) + seed * 80.);
        strength = intensity * mix(1., brightness * twinkle, dispersion);
        tint = seed;
      }
    `,
    fragmentShader: `
      uniform float skyOpacity;
      varying float strength, tint;
      void main() {
        float r = length(gl_PointCoord - .5) * 2.;
        if (r >= 1.) discard;
        float core = exp(-r * r * 4.8) * (1. - smoothstep(.71, 1., r));
        vec3 tintColor = mix(vec3(.55,.71,1.), vec3(1.,.82,.67), smoothstep(.45,.97,tint));
        gl_FragColor = vec4(tintColor, core * strength * skyOpacity);
      }
    `
  }));
  dust.frustumCulled = false;
  openingSpace.add(dust);

  const flare = flareTexture();
  const heroes = heroLayout.map((_, id) => {
    const sprite = glowSprite(flare, 0xffe3bf);
    sprite.renderOrder = 12;
    openingSpace.add(sprite);
    return {id, sprite, screen: new THREE.Vector3()};
  });
  const cursor = glowSprite(glowTexture, 0xbadfff);
  cursor.renderOrder = 13;
  scene.add(cursor);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 48), new THREE.MeshBasicMaterial({
    color: 0xffddb0, transparent: true, depthTest: false, depthWrite: false, fog: false,
    blending: THREE.AdditiveBlending
  }));
  ring.visible = false;
  ring.renderOrder = 11;
  scene.add(ring);

  const pinch = createPinch();
  const cursorPoint = new THREE.Vector3();
  const capturedPosition = new THREE.Vector3();
  const cameraPosition = new THREE.Vector3();
  let phase, phaseAt, duration, width, height, skyGoals, readyAt;
  let pointer, hovered, hoveredAt, capturedId, fallDuration, expansionIntensity;
  const digits = document.createElement('canvas');
  digits.width = 400;
  digits.height = 500;

  function clearPointer(source) {
    if (source === 'hand') pinch.reset();
    if (source && pointer?.source !== source) return;
    pointer = null;
    hovered = null;
    cursor.visible = false;
    pinch.reset();
  }

  function isHeroVisible(id) {
    return width >= 540 || id === 1 || id === 2 || id === 3;
  }

  function resize(w, h, pixelRatio) {
    width = w;
    height = h;
    uniforms.pixelRatio.value = pixelRatio;
    const rng = seededRandom(31415);
    skyGoals = new Float32Array(positions.length);
    for (let i = 0; i < count; i++) {
      const layer = i / count;
      const depth = layer < .72 ? lerp(39, 68, rng()) : layer < .95 ? lerp(23, 39, rng()) : lerp(13, 22, rng());
      const [u, v, z] = isHeroVisible(i) && heroLayout[i] ? heroLayout[i] : [
        (rng() * 2 - 1) * 1.14, (rng() * 2 - 1) * 1.09, depth
      ];
      const halfHeight = z * fovScale;
      skyGoals[i * 3] = u * halfHeight * w / h;
      skyGoals[i * 3 + 1] = v * halfHeight;
      skyGoals[i * 3 + 2] = -z;
    }
    if (phase === 'selecting') {
      positions.set(skyGoals);
      geometry.attributes.position.needsUpdate = true;
      clearPointer();
    }
    if (phase === 'digits' && currentDigit) showDigit(currentDigit);
  }

  let currentDigit = '';
  function showDigit(digit) {
    // Rasterize with a browser-provided font; the scene includes no font asset.
    currentDigit = digit;
    phase = 'digits';
    const ctx = digits.getContext('2d', {willReadFrequently: true});
    ctx.clearRect(0, 0, 400, 500);
    ctx.font = 'bold 430px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(digit, 200, 265);
    const {data} = ctx.getImageData(0, 0, 400, 500);
    const samples = [];
    for (let y = 0; y < 500; y += 2) {
      for (let x = 0; x < 400; x += 2) if (data[(y * 400 + x) * 4 + 3] > 128) samples.push([x,y]);
    }
    const rng = seededRandom(100 + Number(digit));
    const fit = Math.min(1, width / height * 1.65);
    for (let i = 0; i < positions.length; i += 3) {
      const [x, y] = samples[Math.floor(rng() * samples.length)];
      goals[i] = (x - 200) / 100 * fit;
      goals[i + 1] = (286 - y) / 100 * fit;
      goals[i + 2] = -14 + (rng() - .5) * .22;
    }
  }

  function gather(now) {
    phase = 'gathering';
    phaseAt = now;
    const rng = seededRandom(145);
    for (let i = 0; i < positions.length; i += 3) {
      const y = rng() * 2 - 1;
      const angle = rng() * Math.PI * 2;
      const r = .10 + .62 * rng() ** 1.2;
      const equator = Math.sqrt(1 - y * y) * r;
      goals[i] = Math.cos(angle) * equator;
      goals[i + 1] = y * r;
      goals[i + 2] = -14 + Math.sin(angle) * equator;
    }
  }

  function expand(now) {
    phase = 'expanding';
    phaseAt = now;
    duration = reducedMotion.matches ? .8 : 2.4;
    start.set(positions);
    expansionIntensity = uniforms.intensity.value;
    clearPointer();
  }

  function capture(id, now) {
    if (phase !== 'selecting' || !heroLayout[id] || !isHeroVisible(id)) return false;
    phase = 'captured';
    phaseAt = now;
    capturedId = id;
    capturedPosition.fromArray(positions, id * 3);
    openingSpace.localToWorld(capturedPosition);
    clearPointer();
    return true;
  }

  function projectedStars(rect) {
    const visible = [];
    for (const {id, screen} of heroes) {
      if (!isHeroVisible(id)) continue;
      screen.fromArray(positions, id * 3);
      openingSpace.localToWorld(screen).project(camera);
      if (Math.abs(screen.x) > 1 || Math.abs(screen.y) > 1 || screen.z < -1 || screen.z > 1) continue;
      visible.push({id, x: (screen.x + 1) * rect.width / 2, y: (1 - screen.y) * rect.height / 2});
    }
    return visible;
  }

  function aimPointer(x, y, source, now, rect) {
    if (!pointer || pointer.source !== source) clearPointer();
    pointer = {x, y, source, at: now};
    const selected = nearestStar(projectedStars(rect), pointer, hovered, Math.min(rect.width, rect.height));
    if (selected !== hovered) {
      hovered = selected;
      hoveredAt = now;
    }
  }

  function mouse(event, now, click = false) {
    if (phase !== 'selecting') return false;
    const rect = canvas.getBoundingClientRect();
    aimPointer(event.clientX - rect.left, event.clientY - rect.top, 'mouse', now, rect);
    return click && hovered !== null && capture(hovered, now);
  }

  function hand(points, aspect, now) {
    if (phase !== 'selecting') return false;
    if (!points) {
      clearPointer('hand');
      return false;
    }
    const distance = (a, b) => Math.hypot((a.x - b.x) * aspect, a.y - b.y, (a.z - b.z) * aspect);
    const palm = distance(points[0], points[9]);
    const ratio = distance(points[4], points[8]) / palm;
    const x = 1 - (points[4].x + points[8].x) / 2;
    const y = (points[4].y + points[8].y) / 2;
    if (!(palm > .025) || !Number.isFinite(ratio + x + y) || x < 0 || x > 1 || y < 0 || y > 1) {
      clearPointer('hand');
      return false;
    }
    const rect = canvas.getBoundingClientRect();
    // Map the full mirrored camera frame to the canvas; compare distances in CSS pixels.
    const current = pointer?.source === 'hand' ? pointer : null;
    const blend = current ? 1 - Math.exp(-(now - current.at) * 15) : 1;
    aimPointer(lerp(current?.x ?? 0, x * rect.width, blend),
      lerp(current?.y ?? 0, y * rect.height, blend), 'hand', now, rect);
    const candidate = hovered !== null && now - hoveredAt >= .10 ? hovered : null;
    const id = pinch.sample(ratio, now, candidate);
    return id !== null && capture(id, now);
  }

  function update(now, dt) {
    uniforms.time.value = now;
    const age = now - phaseAt;
    const expanding = phase === 'expanding';
    const inSky = phase === 'selecting' || phase === 'captured' || phase === 'falling';
    const progress = expanding ? clamp(age / duration, 0, 1) : Number(inSky);
    const gathering = phase === 'gathering';
    uniforms.dispersion.value = progress;
    uniforms.intensity.value = gathering ? lerp(.54, .105, smoothstep(age, 0, .46))
      : expanding ? lerp(expansionIntensity, 1.18, smoothstep(progress, 0, .37)) : inSky ? 1.18 : .54;
    dust.visible = phase !== 'waiting' && phase !== 'finished';
    if (phase === 'digits' || gathering) {
      const blend = 1 - Math.exp(-dt * (reducedMotion.matches ? 12 : 5.8));
      for (let i = 0; i < positions.length; i += 3) {
        const drift = gathering && !reducedMotion.matches ? .016 * Math.sin(now * 1.9 + seeds[i / 3] * 13) : 0;
        positions[i] += (goals[i] + drift - positions[i]) * blend;
        positions[i + 1] += (goals[i + 1] - positions[i + 1]) * blend;
        positions[i + 2] += (goals[i + 2] - positions[i + 2]) * blend;
      }
    } else if (expanding) {
      for (let i = 0; i < positions.length; i += 3) {
        const delay = seeds[i / 3] * .18;
        const local = clamp((progress - delay) / (1 - delay), 0, 1);
        const blend = 1 - (1 - local) ** 2.4;
        const curl = reducedMotion.matches ? 0 : Math.sin(Math.PI * local) * .12;
        positions[i] = lerp(start[i], skyGoals[i], blend) - skyGoals[i + 1] * curl;
        positions[i + 1] = lerp(start[i + 1], skyGoals[i + 1], blend) + skyGoals[i] * curl;
        positions[i + 2] = lerp(start[i + 2], skyGoals[i + 2], blend);
      }
      if (progress === 1) {
        phase = 'selecting';
        readyAt = now;
      }
    }
    if (gathering || expanding || phase === 'digits') geometry.attributes.position.needsUpdate = true;

    if (pointer?.source === 'hand' && now - pointer.at > .25) clearPointer('hand');
    const selected = pinch.target ?? hovered;
    for (const {id, sprite} of heroes) {
      const appearance = smoothstep(progress, .53, .94);
      const picked = id === capturedId;
      const flash = picked && phase === 'captured' ? 1 - smoothstep(age, .04, .34) : 0;
      sprite.visible = isHeroVisible(id) && appearance > 0 && (!picked || flash > 0);
      if (!sprite.visible) continue;
      sprite.position.fromArray(positions, id * 3);
      const highlighted = phase === 'selecting' && id === selected;
      const twinkle = .90 + .10 * Math.sin(now * 2.3 + id * 3);
      const scale = -sprite.position.z * (highlighted ? .027 : .018) * (1 + flash * .65);
      sprite.scale.setScalar(scale);
      sprite.material.opacity = appearance * (highlighted ? 1 : .65 * twinkle)
        * (picked ? flash : uniforms.skyOpacity.value);
    }

    cursor.visible = phase === 'selecting' && pointer?.source === 'hand';
    if (cursor.visible) {
      cursorPoint.set(pointer.x / width * 2 - 1, 1 - pointer.y / height * 2, -.96).unproject(camera);
      cursor.position.copy(cursorPoint);
      cursor.scale.setScalar(.004);
      cursor.material.opacity = hovered === null ? .55 : .9;
    }

    ring.visible = phase === 'captured' && age < .35;
    if (ring.visible) {
      const u = clamp(age / .35, 0, 1);
      ring.position.copy(capturedPosition);
      ring.quaternion.copy(camera.quaternion);
      ring.scale.setScalar(lerp(.18, .7, 1 - (1 - u) ** 3));
      ring.material.opacity = .55 * (1 - u);
    }
  }

  function startFall(now) {
    phase = 'falling';
    phaseAt = now;
    fallDuration = reducedMotion.matches ? 1.45 : 2.65;
    return fallDuration;
  }

  function fall(elapsed, destination, out) {
    const u = clamp(elapsed / fallDuration, 0, 1);
    const flight = smoothstep(u, 0, 1);
    out.copy(capturedPosition).lerp(destination, flight);
    const tilt = smoothstep(u, .08, 1);
    cameraPosition.copy(cameraStart).lerp(cameraEnd, tilt);
    const pitch = lerp(startPitch, endPitch, tilt);
    aim.set(0, cameraPosition.y + cameraPosition.z * Math.tan(pitch), 0);
    // Frame the vertical motion explicitly so a fast camera tilt cannot make the falling star rise on screen.
    const contactAngle = Math.atan2(destination.y - cameraEnd.y, cameraEnd.z - destination.z);
    const contactScreenY = Math.tan(contactAngle - endPitch) / fovScale;
    const screenY = lerp(heroLayout[capturedId][1], contactScreenY, flight);
    const rayPitch = pitch + Math.atan(screenY * fovScale);
    out.y = cameraPosition.y + (cameraPosition.z - out.z) * Math.tan(rayPitch);
    if (u === 0) out.y = capturedPosition.y;
    if (u === 1) out.y = destination.y;
    pointCamera(cameraPosition, aim);
    uniforms.skyOpacity.value = 1 - smoothstep(u, .31, .96);
    return tilt;
  }

  function finish() {
    phase = 'finished';
    dust.visible = ring.visible = cursor.visible = false;
    heroes.forEach(({sprite}) => { sprite.visible = false; });
    pointCamera(cameraEnd, aimEnd);
  }

  function reset() {
    phase = 'waiting';
    phaseAt = 0;
    readyAt = -Infinity;
    capturedId = null;
    currentDigit = '';
    clearPointer();
    uniforms.skyOpacity.value = 1;
    positions.fill(0);
    for (let i = 2; i < positions.length; i += 3) positions[i] = -14;
    pointCamera(cameraStart, aimStart);
  }

  return {
    reset, resize, showDigit, gather, expand, update, startFall, fall, finish,
    mouse, hand, clearPointer,
    demoCapture: now => now - readyAt >= .12 && capture(2, now),
    capturedPosition,
    get phase() { return phase; },
    get captureProgress() { return smoothstep(uniforms.time.value - phaseAt, .02, .32); },
    get captureComplete() { return uniforms.time.value - phaseAt >= .37; },
    get groundAim() { return aimEnd; }
  };
}
