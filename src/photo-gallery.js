import * as THREE from 'three';

const maxPhotos = 6;
const photoTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

// Each layer keeps its original geometry. The same progress drives the particles
// and the photos, so reversing the transition also reverses their paths.
export function scatterPhotoParticles(points, spread, brighten = false) {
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
        vec3 drift = direction * (1.4 + 4.3 * seed.y);
        drift.y *= .54;
        transformed += travel * drift;
        transformed.y = mix(position.y, max(.16, transformed.y), travel);
        transformed.y += sin(travel * 3.14159) * (.18 + .7 * seed.z);
      }
    `).replace('gl_PointSize = size;', brighten
      ? 'gl_PointSize = size * mix(1.0, .64 + vPhotoSeed * .40, photoSpread);'
      : 'gl_PointSize = size * (1.0 + photoSpread * .16);');
    if (brighten) {
      shader.fragmentShader = 'uniform float photoSpread;\nvarying float vPhotoSeed;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .53, .64), photoSpread * .35);
        diffuseColor.a *= 1.0 - smoothstep(vPhotoSeed * .75 + .17, vPhotoSeed * .75 + .46, photoSpread) * .72;
      `);
    }
  };
  points.material.customProgramCacheKey = () => brighten ? 'photo-foliage' : 'photo-lights';
}

export function createPhotoGallery(camera, controls, tree, spread) {
  const toggle = document.querySelector('#photo-toggle');
  const field = document.querySelector('#photo-field');
  const deck = document.querySelector('#photo-deck');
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
  const origins = [
    [-.40, 2.52, .18], [.28, 3.64, .22], [.55, 2.63, .48],
    [-.68, 1.64, .35], [.12, 2.02, .67], [.76, 1.28, .37]
  ];
  let requested = false;
  let progress = 0;
  let lastFrame = 0;
  let loading = false;
  let laidOut = false;
  let selected = null;
  let savedEnabled = false;

  function refreshButtons() {
    toggle.textContent = requested ? '聚回圣诞树' : cards.length ? '看照片' : '添加照片';
    toggle.setAttribute('aria-expanded', String(requested));
    addButton.disabled = loading || cards.length === maxPhotos;
    clearButton.disabled = loading || cards.length === 0;
    deck.dataset.count = cards.length;
  }

  function showPhoto(card) {
    selected = card;
    largeImage.src = card.url;
    largeImage.alt = card.name;
    caption.textContent = card.name;
    dialog.showModal();
  }

  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    // A close event can arrive after the next dialog has already opened.
    if (dialog.open) return;
    largeImage.removeAttribute('src');
    if (requested) selected?.button.focus({ preventScroll: true });
    selected = null;
  });

  function appendPhoto(file, url) {
    const slot = document.createElement('div');
    slot.className = 'photo-slot';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'scene-photo';
    button.setAttribute('aria-label', `查看照片 ${file.name}`);
    const thumbnail = document.createElement('img');
    thumbnail.src = url;
    thumbnail.alt = '';
    button.append(thumbnail);
    slot.append(button);
    deck.append(slot);
    const card = { url, name: file.name, slot, button, centerX: 0, centerY: 0 };
    button.onclick = () => showPhoto(card);
    cards.push(card);
  }

  async function importPhotos(files) {
    if (!files.length || loading) return;
    loading = true;
    refreshButtons();
    status.textContent = '正在读取照片…';
    let skipped = 0;
    for (const file of files) {
      if (cards.length === maxPhotos || !(photoTypes.has(file.type) || (!file.type && /\.(jpe?g|png|webp)$/i.test(file.name)))) {
        skipped++;
        continue;
      }
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.src = url;
      try {
        await image.decode();
        appendPhoto(file, url);
      } catch {
        URL.revokeObjectURL(url);
        skipped++;
      }
    }
    loading = false;
    laidOut = false;
    refreshButtons();
    const count = `已添加 ${cards.length} 张照片。`;
    status.textContent = skipped ? `${count}有 ${skipped} 张无法读取或超出上限。` : count;
  }

  function clearPhotos() {
    reset();
    for (const card of cards) URL.revokeObjectURL(card.url);
    cards.length = 0;
    deck.replaceChildren();
    refreshButtons();
    status.textContent = '照片已清除。';
  }

  addButton.onclick = () => fileInput.click();
  clearButton.onclick = clearPhotos;
  fileInput.onchange = () => {
    const files = Array.from(fileInput.files);
    fileInput.value = '';
    void importPhotos(files);
  };
  addEventListener('resize', () => { laidOut = false; });
  addEventListener('keydown', event => {
    if (requested && event.key === 'Escape' && !event.repeat && !dialog.open && !event.defaultPrevented) {
      event.preventDefault();
      close();
    }
  });
  refreshButtons();

  function finish() {
    progress = spread.value = 0;
    field.hidden = true;
    field.inert = true;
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
    if (progress === 0 && !field.hidden) finish();
    refreshButtons();
    if (restoreFocus) toggle.focus({ preventScroll: true });
  }

  function reset() {
    close(false);
    if (!field.hidden) finish();
  }

  function toggleGallery() {
    if (requested) {
      close();
      return false;
    }
    if (!cards.length) {
      if (!loading) fileInput.click();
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
      laidOut = false;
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
    progress = reduceMotion.matches ? Number(requested)
      : THREE.MathUtils.clamp(progress + (requested ? elapsed : -elapsed) / 1050, 0, 1);
    if (!requested && progress === 0) {
      finish();
      return;
    }
    const eased = THREE.MathUtils.smootherstep(progress, 0, 1);
    spread.value = eased;
    offset.copy(savedPosition).sub(controls.target);
    camera.position.copy(savedPosition).lerp(offset.setLength(13).add(controls.target), eased);
    camera.quaternion.copy(savedRotation);
    camera.updateMatrixWorld();

    if (!laidOut) {
      for (const card of cards) {
        const rect = card.slot.getBoundingClientRect();
        card.centerX = rect.left + rect.width / 2;
        card.centerY = rect.top + rect.height / 2;
      }
      laidOut = true;
    }
    cards.forEach((card, index) => {
      const travel = THREE.MathUtils.smootherstep(progress, .08 + index * .026, .96 + index * .008);
      projected.fromArray(origins[index]).applyMatrix4(tree.matrixWorld).project(camera);
      const x = (projected.x + 1) * innerWidth / 2;
      const y = (1 - projected.y) * innerHeight / 2;
      const dx = (x - card.centerX) * (1 - travel);
      const dy = (y - card.centerY) * (1 - travel) - Math.sin(Math.PI * travel) * 32;
      const angle = (index % 2 ? 1 : -1) * (2 + (1 - travel) * 12);
      card.button.style.transform = `translate(${dx}px, ${dy}px) rotate(${angle}deg) scale(${.2 + .8 * travel})`;
      card.button.style.opacity = THREE.MathUtils.smoothstep(travel, 0, .42);
    });
    const interactive = requested && progress >= .68;
    if (interactive && field.inert && document.activeElement === toggle && toggle.matches(':focus-visible')) {
      field.inert = false;
      cards[0].button.focus({ preventScroll: true });
    }
    field.inert = !interactive;
  }

  return {
    toggle, toggleGallery, update, reset,
    get active() { return !field.hidden; }
  };
}
