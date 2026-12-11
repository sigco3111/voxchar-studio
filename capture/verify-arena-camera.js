import assert from 'node:assert/strict';
import { bindArenaCamera, orbitFromOffset, orbitPosition } from '../examples/shared/arena-camera.js';

class Element {
  handlers = new Map();
  clientHeight = 400;
  disabled = true;
  addEventListener(name, fn) { this.handlers.set(name, fn); }
  setPointerCapture() {}
  getBoundingClientRect() { return { left: 0, top: 0, right: 400, bottom: 400 }; }
  emit(name, fields = {}) {
    const event = { button: 0, pointerType: 'mouse', pointerId: 1, clientX: 100, clientY: 100, deltaMode: 0,
      preventDefault() { this.prevented = true; }, ...fields };
    this.handlers.get(name)(event);
    return event;
  }
}
const surface = new Element(), reset = new Element();
let base = { az: 0.3, el: 0.28, dist: 8 }, state, taps = 0;
const refresh = bindArenaCamera(surface, reset, { defaults: () => base, apply: x => { state = x; }, onTap: () => { taps++; } });
assert.deepEqual(state, base);
assert.equal(reset.disabled, false);
const emit = (name, x = 100, y = 100, id = 1, pointerType = 'mouse') => surface.emit(`pointer${name}`, { clientX: x, clientY: y, pointerId: id, pointerType });
emit('down'); emit('move', 104, 101); emit('up', 104, 101);
assert.equal(taps, 1);
emit('down'); emit('move', 135, 113); emit('up', 101);
assert.notEqual(state.az, base.az);
assert.notEqual(state.el, base.el);
assert.equal(taps, 1, 'Dragging away and back cannot cast');
assert.equal(surface.emit('wheel', { deltaY: -120 }).prevented, true);
assert.ok(state.dist < base.dist);
assert.equal(surface.emit('wheel', { deltaY: -120, ctrlKey: true }).prevented, undefined);
for (let n = 0; n < 30; n++) surface.emit('wheel', { deltaY: 120 });
assert.equal(state.dist, base.dist * 1.8);
reset.emit('click');
assert.deepEqual(state, base);
const touch = (name, x, y = 100, id = 1) => emit(name, x, y, id, 'touch');
touch('down', 100); touch('down', 200, 100, 2); touch('move', 245, 100, 2);
assert.ok(state.dist < base.dist);
assert.equal(state.az, base.az);
touch('up', 245, 100, 2); touch('up', 100);
assert.equal(taps, 1);
touch('down', 100); touch('move', 155); touch('up', 155);
assert.notEqual(state.az, base.az);
assert.equal(taps, 1);
touch('down', 100); touch('cancel', 100); touch('up', 100);
assert.equal(taps, 1);
touch('down', 100); touch('up', 100);
assert.equal(taps, 2, 'Short touch taps still cast after interrupted gestures');
emit('down', 399); emit('up', 402);
assert.equal(taps, 2, 'A pointer released outside is not a cast');
const zoom = state.dist / base.dist;
base = { az: 0.35, el: 0.3, dist: 12 };
refresh();
assert.equal(state.dist, base.dist * zoom);
reset.emit('click');
assert.deepEqual(state, base);
surface.emit('keydown', { key: '+' });
assert.ok(state.dist < base.dist);
const offset = [0.2, 2.55, 7.65], { az, el, dist } = orbitFromOffset(...offset);
assert.ok(orbitPosition(az, el, dist).every((v, i) => Math.abs(v - offset[i]) < 1e-12));
console.log('PASS arena camera: defaults, drag, wheel and limits, pinch, cancellation, tap, resize, keyboard, reset');
