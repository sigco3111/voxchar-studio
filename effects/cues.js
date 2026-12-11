// Scene-side cues: animation phases (0..1) and anchors, independent of the character format.
export const motionCues = {
  thrust: [0.49, 'hit-spark', 'reach'], smash: [0.54, 'ground-slam', 'ground'],
  charge: [0.58, 'hit-spark', 'reach'], hit: [0.06, 'hit-spark', 'torso'],
  jump: [0.62, 'ground-slam', 'feet'], cast: [0.51, 'hit-spark', 'hand'],
  slash: [0.42, 'sword-slash', 'weapon'], uppercut: [0.46, 'sword-slash', 'weapon'],
  whirlwind: [0.28, 'sword-slash', 'weapon'], shieldbash: [0.46, 'hit-spark', 'reach'],
  kick: [0.49, 'hit-spark', 'reach'], block: [0.3, 'hit-spark', 'reach'],
};

// `out` must be a Vector3 from the rendering page's Three.js version.
export function cuePoint(rig, anchor, out) {
  if (anchor === 'weapon' && rig.weapon) return rig.weapon.getWorldPosition(out);
  if (anchor === 'weapon' || anchor === 'hand') return rig.armR.localToWorld(out.set(0, -0.47, 0));
  if (anchor === 'torso') return rig.spine.localToWorld(out.set(0, 0.26, 0));
  if (anchor === 'ground' || anchor === 'feet') {
    rig.root.localToWorld(out.set(0, 0, anchor === 'ground' ? 0.82 : 0));
    out.y = 0.035;
    return out;
  }
  return rig.root.localToWorld(out.set(0, 0.95, 0.77));
}
