const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const point = e => ({ x: e.clientX, y: e.clientY });
const TAP_SLOP = 6; // CSS pixels, measured from pointerdown

export function orbitPosition(az, el, dist) {
  const horizontal = Math.cos(el) * dist;
  return [Math.sin(az) * horizontal, Math.sin(el) * dist, Math.cos(az) * horizontal];
}

export function orbitFromOffset(x, y, z) {
  return { az: Math.atan2(x, z), el: Math.atan2(y, Math.hypot(x, z)), dist: Math.hypot(x, y, z) };
}

// Gestures belong to the scene canvas only. Never attach scroll handlers to the panel.
export function bindArenaCamera(canvas, reset, {
  defaults, apply, onTap, elevation = [0.06, 1.2], zoomRange = [0.56, 1.8],
}) {
  let azOffset = 0, elOffset = 0, zoom = 1;
  let moved = false, origin = null;
  const pointers = new Map();
  function state() {
    const base = defaults();
    return { az: base.az + azOffset, el: clamp(base.el + elOffset, ...elevation), dist: base.dist * zoom };
  }
  const refresh = () => apply(state());
  function rotate(dx, dy) {
    azOffset = (azOffset - dx * 0.006) % (2 * Math.PI);
    const base = defaults();
    elOffset = clamp(base.el + elOffset + dy * 0.005, ...elevation) - base.el;
    refresh();
  }
  function scale(factor) {
    zoom = clamp(zoom * factor, ...zoomRange);
    refresh();
  }
  function remove(e) {
    if (!pointers.delete(e.pointerId)) return;
    if (!pointers.size) { origin = null; moved = false; }
  }

  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || (pointers.size && e.pointerType !== 'touch')) return;
    const p = point(e);
    if (!pointers.size) { origin = p; moved = false; }
    else moved = true; // A gesture that ever had multiple fingers is never a cast.
    pointers.set(e.pointerId, p);
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    const previous = pointers.get(e.pointerId);
    if (!previous) return;
    const next = point(e);
    pointers.set(e.pointerId, next);
    if (pointers.size === 1) {
      if (!moved && distance(origin, next) < TAP_SLOP) return;
      const anchor = moved ? previous : origin;
      moved = true;
      rotate(next.x - anchor.x, next.y - anchor.y);
    } else if (pointers.size === 2) {
      const other = [...pointers].find(([id]) => id !== e.pointerId)[1];
      const before = distance(previous, other), after = distance(next, other);
      if (before > 1 && after > 1) scale(before / after);
    }
  });
  canvas.addEventListener('pointerup', e => {
    if (!pointers.has(e.pointerId)) return;
    const p = point(e), bounds = canvas.getBoundingClientRect();
    const tap = pointers.size === 1 && !moved && distance(origin, p) < TAP_SLOP
      && p.x >= bounds.left && p.x < bounds.right && p.y >= bounds.top && p.y < bounds.bottom;
    remove(e);
    if (tap) onTap?.(p, bounds);
  });
  canvas.addEventListener('pointercancel', remove);
  canvas.addEventListener('lostpointercapture', remove);
  canvas.addEventListener('wheel', e => {
    if (e.ctrlKey) return; // Don't replace the browser's accessibility zoom shortcut.
    e.preventDefault();
    const pixels = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1);
    scale(Math.exp(clamp(pixels, -300, 300) * 0.002));
  }, { passive: false });
  canvas.addEventListener('keydown', e => {
    const actions = {
      ArrowLeft: () => rotate(-24, 0), ArrowRight: () => rotate(24, 0),
      ArrowUp: () => rotate(0, 24), ArrowDown: () => rotate(0, -24),
      '+': () => scale(0.86), '=': () => scale(0.86), '-': () => scale(1 / 0.86),
    };
    if (!Object.hasOwn(actions, e.key) || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    actions[e.key]();
  });
  reset.addEventListener('click', () => {
    pointers.clear(); origin = null; moved = false;
    azOffset = elOffset = 0; zoom = 1;
    refresh();
  });
  reset.disabled = false;
  refresh();
  return refresh;
}
