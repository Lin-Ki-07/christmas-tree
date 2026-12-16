export function nearestStar(stars, point, previous, shortSide) {
  const radius = Math.min(52, Math.max(28, shortSide * .06));
  const distance = star => Math.hypot(star.x - point.x, star.y - point.y);
  const retained = stars.find(star => star.id === previous);
  let best = null;
  let bestDistance = radius;
  for (const star of stars) {
    const d = distance(star);
    if (d <= bestDistance) {
      best = star.id;
      bestDistance = d;
    }
  }
  if (retained) {
    const d = distance(retained);
    if (d <= radius * 1.35 && (best === null || d - bestDistance < radius * .22)) return previous;
  }
  return best;
}

export function createPinch() {
  let armed, closedAt, target;
  function reset() {
    armed = false;
    closedAt = null;
    target = null;
  }
  reset();
  return {
    reset,
    get target() { return target; },
    sample(ratio, now, candidate) {
      if (ratio > .50) {
        reset();
        armed = true;
      } else if (ratio < .35 && armed && closedAt === null) {
        target = candidate;
        closedAt = now;
      }
      if (closedAt === null || now - closedAt < .13) return null;
      const captured = target;
      reset();
      return captured;
    }
  };
}
