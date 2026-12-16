// The normal snowman gesture uses unpinched hands. Claim a pair as soon as
// both pinches are visible, then wait for a stable pose before moving the scene.
export function createPhotoHandPair() {
  let pair;
  let lastSeen = -Infinity;
  let locked = false;

  function reset() {
    pair = undefined;
    lastSeen = -Infinity;
    locked = false;
  }

  function update(hands, now, aspect, galleryOpen) {
    const distance = (a, b) => Math.hypot((a.x - b.x) * aspect, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));
    const palms = hands.map(hand => distance(hand[0], hand[9]));
    const pinches = hands.map((hand, i) => palms[i] > .04 && distance(hand[4], hand[8]) < palms[i] * (pair ? .52 : .34));
    if (locked) {
      // A skipped frame or an occluded hand is not a release.
      if (hands.some((_, i) => palms[i] > .04 && !pinches[i])) reset();
      else return { claimed: hands.length === 2 };
    }
    if (hands.length !== 2 || !pinches.every(Boolean)) {
      if (pair && hands.length < 2 && now - lastSeen < 175) return { claimed: true };
      reset();
      return { claimed: false };
    }
    const [a, b] = hands.map(hand => ({
      x: (hand[4].x + hand[8].x) / 2,
      y: (hand[4].y + hand[8].y) / 2
    }));
    const gap = Math.hypot((a.x - b.x) * aspect, a.y - b.y);
    const palm = (palms[0] + palms[1]) / 2;
    const x = 1 - (a.x + b.x) / 2;
    if (now - lastSeen > 220) reset();
    lastSeen = now;

    if (!pair || pair.galleryOpen !== galleryOpen) {
      pair = { since: now, galleryOpen, gap, x, wide: gap, narrow: gap };
    }
    if (now - pair.since < 105) return { claimed: true };

    pair.wide = Math.max(pair.wide, gap);
    pair.narrow = Math.min(pair.narrow, gap);
    if (!galleryOpen) {
      if (gap >= palm * 2.6 && gap - pair.narrow >= palm * .85) {
        return { claimed: true, action: 'open' };
      }
      return { claimed: true };
    }

    if (gap <= palm * 2.1 && pair.wide - gap >= palm * .85) {
      locked = true;
      return { claimed: true, action: 'close' };
    }

    // Apply horizontal motion only when both hands translate together.
    const dx = x - pair.x;
    const gapChange = Math.abs(gap - pair.gap);
    if (gapChange > palm * .12 && Math.abs(dx) * aspect < gapChange * .8) {
      pair.x = x;
      pair.gap = gap;
      return { claimed: true };
    }
    if (Math.abs(dx) < .009) return { claimed: true };
    pair.x += dx * .72;
    pair.gap = gap;
    return { claimed: true, shift: dx * .72 };
  }

  return { update, reset };
}
