import * as THREE from 'three';

const maxPhotos = 6;
const photoTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const templates = [
  { name: '极光下的冬湖', url: 'photos/aurora-lake.webp' },
  { name: '暮色里的木屋', url: 'photos/cabin-at-dusk.webp' },
  { name: '雪峰初晴', url: 'photos/snowy-summits.webp' }
];

// Each layer keeps its original geometry. The same progress drives the particles
// and the photos, so reversing the transition also reverses their paths.
export function scatterPhotoParticles(points, spread, kind = 'sparkle', focus) {
  const foliage = kind === 'foliage';
  points.frustumCulled = false;
  points.material.onBeforeCompile = shader => {
    shader.uniforms.photoSpread = spread;
    shader.vertexShader = 'uniform float photoSpread;\nvarying float vPhotoSeed;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vPhotoSeed = 1.0;
      if (photoSpread > 0.0) {
        vec3 seed = fract(sin(vec3(
          dot(position, vec3(13.7, 78.2, 37.7)),
          dot(position, vec3(89.2, 17.1, 11.9)),
          dot(position, vec3(21.5, 48.7, 53.1))
        )) * 43758.5453);
        vPhotoSeed = seed.z;
        float travel = smoothstep(seed.x * .16, .88 + seed.z * .12, photoSpread);
        vec3 origin = vec3(position.x, (position.y - 2.55) * .53, position.z);
        vec3 direction = normalize(origin + (seed - .5) * 2.2 + .001);
        vec3 drift = direction * (1.15 + 3.9 * seed.y);
        drift.y *= .47;
        transformed += travel * drift;
        transformed.y = max(.18, transformed.y);
        transformed.y += sin(travel * 3.14159) * (.18 + .7 * seed.z);
      }
    `).replace('gl_PointSize = size;', foliage
      ? 'gl_PointSize = size * mix(1.0, .48 + vPhotoSeed * vPhotoSeed * .82, photoSpread);'
      : 'gl_PointSize = size * (1.0 + photoSpread * .42);');
    if (foliage) {
      shader.uniforms.treeFocus = focus;
      shader.fragmentShader = 'uniform float photoSpread, treeFocus;\nvarying float vPhotoSeed;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        diffuseColor.rgb *= 1.0 + treeFocus * (1.0 - photoSpread) * .66;
        vec3 tint = vec3(.055, .24, .18);
        if (vPhotoSeed > .83) tint = vec3(.84, .35, .065);
        else if (vPhotoSeed > .73) tint = vec3(.56, .045, .083);
        else if (vPhotoSeed > .63) tint = vec3(.27, .50, .64);
        diffuseColor.rgb = mix(diffuseColor.rgb, tint, photoSpread * .7);
        diffuseColor.a *= 1.0 - smoothstep(vPhotoSeed * .67 + .21, vPhotoSeed * .67 + .53, photoSpread) * .70;
      `);
    }
  };
  points.material.customProgramCacheKey = () => `photo-${kind}`;
}

export function createPhotoGallery(camera, controls, tree, orbit, spread) {
  const toggle = document.querySelector('#photo-toggle');
  const field = document.querySelector('#photo-field');
  const deck = document.querySelector('#photo-deck');
  const handCursor = document.querySelector('#photo-hand');
  const dialog = document.querySelector('#photo-viewer');
  const largeImage = dialog.querySelector('img');
  const caption = dialog.querySelector('figcaption');
  const fileInput = document.querySelector('#photo-files');
  const addButton = document.querySelector('#photo-add');
  const clearButton = document.querySelector('#photo-clear');
  const status = document.querySelector('#photo-status');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const cards = [];
  const savedPosition = new THREE.Vector3();
  const savedRotation = new THREE.Quaternion();
  const offset = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const world = new THREE.Vector3();
  const photoHeights = [2.45, 1.62, 3.25, 2.87, 1.94, 3.62];
  const origins = [
    [-.40, 2.52, .18], [.28, 3.64, .22], [.55, 2.63, .48],
    [-.68, 1.64, .35], [.12, 2.02, .67], [.76, 1.28, .37]
  ];
  let requested = false;
  let progress = 0;
  let lastFrame = 0;
  let loading = false;
  let selected = null;
  let savedEnabled = false;
  let front = 0;
  let rotation = 0;
  let turn;
  let swipe;
  let suppressClick = false;
  let mouseX;
  let mouseY;
  let manualUntil = 0;
  let handTarget;
  let handX;
  let handY;
  let pinchSince;
  let spreadSince;
  let pinched = false;
  let held = false;
  let lastHand = -Infinity;

  function indexAt(step) {
    return THREE.MathUtils.euclideanModulo(step, cards.length);
  }

  function refreshPosition() {
    const index = indexAt(front);
    cards.forEach((card, i) => {
      card.button.tabIndex = i === index ? 0 : -1;
      card.button.setAttribute('aria-label', `查看照片 ${card.name}`);
    });
  }

  function markHand(card) {
    if (card === handTarget) return;
    handTarget?.button.removeAttribute('data-hand-target');
    handTarget = card;
    handTarget?.button.setAttribute('data-hand-target', '');
  }

  function clearHand() {
    markHand(undefined);
    handCursor.hidden = true;
    handX = handY = pinchSince = spreadSince = undefined;
    pinched = false;
  }

  function releasePhoto() {
    if (!held) return;
    held = false;
    if (dialog.open) dialog.close();
  }

  function trackHand(landmarks, now) {
    if (!requested || !landmarks || field.inert) {
      if (!landmarks && held && now - lastHand < 125) return;
      releasePhoto();
      clearHand();
      return;
    }
    lastHand = now;
    const thumb = landmarks[4], index = landmarks[8], palmBase = landmarks[0], middleBase = landmarks[9];
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    const palm = distance(palmBase, middleBase);
    const gap = distance(thumb, index);
    if (palm < .04) {
      releasePhoto();
      clearHand();
      return;
    }
    const x = (1 - index.x) * innerWidth;
    const y = index.y * innerHeight;
    handX = THREE.MathUtils.lerp(handX ?? x, x, .54);
    handY = THREE.MathUtils.lerp(handY ?? y, y, .54);
    if (!dialog.open) {
      handCursor.hidden = false;
      handCursor.style.transform = `translate(${handX}px, ${handY}px)`;
      const target = document.elementFromPoint(handX, handY)?.closest('.scene-photo');
      markHand(cards.find(card => card.button === target));
      handCursor.classList.toggle('has-photo', Boolean(handTarget));
    }

    if (gap < palm * (pinched ? .54 : .34)) {
      spreadSince = undefined;
      pinchSince ??= now;
      if (!pinched && now - pinchSince >= 52) {
        pinched = true;
        if (handTarget && !dialog.open) {
          showPhoto(handTarget, true);
          markHand(undefined);
          handCursor.hidden = true;
        }
      }
      return;
    }
    pinchSince = undefined;
    spreadSince ??= now;
    if (now - spreadSince >= 72) {
      pinched = false;
      releasePhoto();
    }
  }

  function rotateBy(direction) {
    if (field.inert || dialog.open || cards.length < 2) return;
    const keepFocus = deck.contains(document.activeElement);
    manualUntil = performance.now() + 2000;
    front += direction;
    turn = { from: rotation, started: performance.now() };
    refreshPosition();
    if (keepFocus) cards[indexAt(front)].button.focus({ preventScroll: true });
  }

  function controlWithHands(shift, now) {
    releasePhoto();
    clearHand();
    manualUntil = now + 850;
    if (!requested || field.inert || dialog.open || !shift) return;
    turn = undefined;
    rotation -= shift * cards.length * .84;
    const nearest = Math.round(rotation);
    if (nearest !== front) {
      front = nearest;
      refreshPosition();
    }
  }

  function resetRotation() {
    front = rotation = 0;
    turn = swipe = undefined;
    suppressClick = false;
    orbit.rotation.y = 0;
  }

  function refreshButtons() {
    const localCount = cards.filter(card => card.local).length;
    toggle.textContent = requested ? '聚回圣诞树' : '看照片';
    toggle.setAttribute('aria-expanded', String(requested));
    addButton.disabled = loading || localCount === maxPhotos;
    clearButton.disabled = loading || localCount === 0;
    refreshPosition();
  }

  function showPhoto(card, byHand = false) {
    held = byHand;
    selected = card;
    largeImage.src = card.url;
    largeImage.alt = card.name;
    caption.textContent = card.name;
    dialog.classList.toggle('photo-grabbed', byHand);
    if (byHand) {
      const frame = card.button.getBoundingClientRect();
      dialog.style.setProperty('--grab-x', `${frame.left + frame.width / 2 - innerWidth / 2}px`);
      dialog.style.setProperty('--grab-y', `${frame.top + frame.height / 2 - innerHeight / 2}px`);
    }
    dialog.showModal();
  }

  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    // A close event can arrive after the next dialog has already opened.
    if (dialog.open) return;
    const returnFocus = !dialog.classList.contains('photo-grabbed');
    dialog.classList.remove('photo-grabbed');
    held = false;
    largeImage.removeAttribute('src');
    if (requested && returnFocus) selected?.button.focus({ preventScroll: true });
    selected = null;
  });

  function appendPhoto(name, url, local = false) {
    const slot = document.createElement('div');
    slot.className = 'photo-slot';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'scene-photo';
    const thumbnail = document.createElement('img');
    thumbnail.src = url;
    thumbnail.alt = '';
    button.append(thumbnail);
    slot.append(button);
    deck.append(slot);
    const card = { url, name, local, slot, button };
    button.onclick = event => {
      if (suppressClick && event.detail > 0) return;
      showPhoto(card);
    };
    cards.push(card);
  }

  function showTemplates() {
    for (const { name, url } of templates) appendPhoto(name, `${import.meta.env.BASE_URL}${url}`);
  }

  async function importPhotos(files) {
    if (!files.length || loading) return;
    loading = true;
    refreshButtons();
    status.textContent = '正在读取照片…';
    const incoming = [];
    const localCount = cards[0]?.local ? cards.length : 0;
    let skipped = 0;
    for (const file of files) {
      if (localCount + incoming.length === maxPhotos || !(photoTypes.has(file.type) || (!file.type && /\.(jpe?g|png|webp)$/i.test(file.name)))) {
        skipped++;
        continue;
      }
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.src = url;
      try {
        await image.decode();
        incoming.push({ name: file.name, url });
      } catch {
        URL.revokeObjectURL(url);
        skipped++;
      }
    }
    if (incoming.length) {
      const current = localCount ? indexAt(front) : 0;
      if (!localCount) {
        deck.replaceChildren();
        cards.length = 0;
      }
      resetRotation();
      front = rotation = current;
      for (const { name, url } of incoming) appendPhoto(name, url, true);
    }
    loading = false;
    refreshButtons();
    const count = cards[0]?.local ? `已添加 ${cards.length} 张照片。` : '仍在展示冬景模板。';
    status.textContent = skipped ? `${count}有 ${skipped} 张无法读取或超出上限。` : count;
  }

  function clearPhotos() {
    reset();
    for (const card of cards) {
      if (card.local) URL.revokeObjectURL(card.url);
    }
    cards.length = 0;
    deck.replaceChildren();
    showTemplates();
    refreshButtons();
    status.textContent = '本地照片已清除，已恢复冬景模板。';
  }

  addButton.onclick = () => fileInput.click();
  clearButton.onclick = clearPhotos;
  deck.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    mouseX = event.clientX;
    mouseY = event.clientY;
  });
  deck.addEventListener('pointerleave', () => { mouseX = mouseY = undefined; });
  fileInput.onchange = () => {
    const files = Array.from(fileInput.files);
    fileInput.value = '';
    void importPhotos(files);
  };
  deck.addEventListener('pointerdown', event => {
    if (field.inert || !event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
  });
  addEventListener('pointerup', event => {
    if (swipe?.id !== event.pointerId) return;
    const dx = event.clientX - swipe.x;
    const dy = event.clientY - swipe.y;
    swipe = undefined;
    if (Math.abs(dx) < 28 || Math.abs(dx) <= Math.abs(dy)) return;
    suppressClick = true;
    rotateBy(dx < 0 ? 1 : -1);
  });
  addEventListener('pointercancel', () => { swipe = undefined; });
  addEventListener('keydown', event => {
    if (requested && event.key === 'Escape' && !event.repeat && !dialog.open && !event.defaultPrevented) {
      event.preventDefault();
      close();
    }
    if (field.inert || dialog.open || event.defaultPrevented || event.target.closest?.('input, textarea, select, .help')) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    rotateBy(event.key === 'ArrowRight' ? 1 : -1);
  });
  showTemplates();
  refreshButtons();

  function finish() {
    progress = spread.value = 0;
    field.hidden = true;
    field.inert = true;
    resetRotation();
    clearHand();
    mouseX = mouseY = undefined;
    manualUntil = 0;
    refreshPosition();
    delete document.body.dataset.photoGallery;
    camera.position.copy(savedPosition);
    camera.quaternion.copy(savedRotation);
    camera.updateMatrixWorld();
    controls.enabled = savedEnabled;
  }

  function close(restoreFocus = true) {
    requested = false;
    if (dialog.open) dialog.close();
    field.inert = true;
    swipe = undefined;
    clearHand();
    if (progress === 0 && !field.hidden) finish();
    refreshButtons();
    if (restoreFocus) toggle.focus({ preventScroll: true });
  }

  function reset() {
    close(false);
    if (!field.hidden) finish();
  }

  function toggleGallery(restoreFocus = true) {
    if (requested) {
      close(restoreFocus);
      return false;
    }
    if (field.hidden) {
      savedPosition.copy(camera.position);
      savedRotation.copy(camera.quaternion);
      savedEnabled = controls.enabled;
      // Clear any pending drag momentum while keeping the current camera pose.
      const damping = controls.enableDamping;
      controls.enableDamping = false;
      controls.update();
      controls.enableDamping = damping;
      camera.position.copy(savedPosition);
      camera.quaternion.copy(savedRotation);
      camera.updateMatrixWorld();
      controls.enabled = false;
      field.hidden = false;
      lastFrame = performance.now();
    }
    requested = true;
    document.body.dataset.photoGallery = '';
    refreshButtons();
    return true;
  }

  function update(now) {
    if (field.hidden) return;
    const elapsed = Math.max(0, now - lastFrame);
    lastFrame = now;
    if (now - lastHand > 260) {
      if (held) releasePhoto();
      if (!handCursor.hidden) clearHand();
    }
    progress = reduceMotion.matches ? Number(requested)
      : THREE.MathUtils.clamp(progress + (requested ? elapsed : -elapsed) / 1050, 0, 1);
    if (!requested && progress === 0) {
      finish();
      return;
    }
    const eased = THREE.MathUtils.smootherstep(progress, 0, 1);
    spread.value = eased;
    offset.copy(savedPosition).sub(controls.target);
    camera.position.copy(savedPosition).lerp(offset.setLength(camera.aspect < .8 ? 14.3 : 12.8).add(controls.target), eased);
    camera.quaternion.copy(savedRotation);
    camera.updateMatrixWorld();

    const step = 2 * Math.PI / cards.length;
    if (turn) {
      const amount = reduceMotion.matches ? 1 : THREE.MathUtils.smoothstep(now - turn.started, 0, 480);
      rotation = THREE.MathUtils.lerp(turn.from, front, amount);
      if (amount === 1) turn = undefined;
    } else if (requested && progress === 1 && !reduceMotion.matches && now > manualUntil
      && !handTarget && !dialog.open && !deck.querySelector('.scene-photo:focus-visible')
      && (mouseX === undefined || !document.elementFromPoint(mouseX, mouseY)?.closest('.scene-photo'))) {
      rotation += Math.min(elapsed, 65) * .00022 / step;
      const nearest = Math.round(rotation);
      if (front !== nearest) {
        front = nearest;
        refreshPosition();
      }
    }
    orbit.rotation.y = -rotation * step * eased;
    orbit.updateMatrixWorld(true);
    const viewAngle = Math.atan2(offset.x, offset.z);
    const ringWidth = THREE.MathUtils.clamp(camera.aspect * 2.35, 1.22, 3.3);
    cards.forEach((card, index) => {
      const travel = THREE.MathUtils.smootherstep(progress, .06 + index * .024, .96 + index * .008);
      const angle = viewAngle + index * step + .56 - (1 - travel) * Math.PI;
      const relative = angle + orbit.rotation.y - viewAngle;
      const near = Math.cos(relative);
      const side = Math.sin(relative);
      world.set(Math.sin(angle) * ringWidth, photoHeights[index], Math.cos(angle) * ringWidth);
      world.applyMatrix4(orbit.matrixWorld);
      projected.fromArray(origins[index]).applyMatrix4(tree.matrixWorld).lerp(world, travel);
      projected.y += Math.sin(travel * Math.PI) * .38;
      projected.project(camera);
      const scale = THREE.MathUtils.lerp(.18, .81 + near * .22, travel);
      card.slot.style.zIndex = Math.round(100 - projected.z * 90);
      card.slot.style.pointerEvents = field.inert ? 'none' : '';
      card.button.style.transform = `perspective(760px) translate(${projected.x * innerWidth / 2}px, ${-projected.y * innerHeight / 2}px) rotateY(${side * 31}deg) rotate(${side * 7}deg) scale(${scale})`;
      card.button.style.opacity = THREE.MathUtils.smoothstep(travel, 0, .38) * (.74 + .26 * Math.max(0, near));
    });
    const interactive = requested && progress >= .68;
    if (interactive && field.inert && document.activeElement === toggle && toggle.matches(':focus-visible')) {
      field.inert = false;
      cards[indexAt(front)].button.focus({ preventScroll: true });
    }
    field.inert = !interactive;
  }

  return {
    toggle, toggleGallery, update, reset, trackHand, controlWithHands,
    get active() { return !field.hidden; },
    get expanded() { return requested; }
  };
}
