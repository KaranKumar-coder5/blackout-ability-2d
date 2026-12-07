/**
 * Unified keyboard and touch input manager for G0844: Blackout Ability.
 */

export class InputManager {
  constructor() {
    this.keys = new Set();
    this.touchDirs = { up: false, down: false, left: false, right: false };
    this.blackoutRequested = false;
    this.listeners = {
      pause: [],
      restart: [],
      mute: [],
      interact: [],
    };
    this._boundKeyDown = this._onKeyDown.bind(this);
    this._boundKeyUp = this._onKeyUp.bind(this);
    this._boundBlur = this._onBlur.bind(this);
  }

  attach() {
    if (typeof window === 'undefined') return;
    window.addEventListener('keydown', this._boundKeyDown);
    window.addEventListener('keyup', this._boundKeyUp);
    window.addEventListener('blur', this._boundBlur);
  }

  detach() {
    if (typeof window === 'undefined') return;
    window.removeEventListener('keydown', this._boundKeyDown);
    window.removeEventListener('keyup', this._boundKeyUp);
    window.removeEventListener('blur', this._boundBlur);
  }

  on(eventName, callback) {
    if (this.listeners[eventName]) {
      this.listeners[eventName].push(callback);
    }
  }

  _emit(eventName) {
    const list = this.listeners[eventName];
    if (!list) return;
    for (let i = 0; i < list.length; i++) {
      list[i]();
    }
  }

  _onBlur() {
    this.keys.clear();
    this.clearTouchDirs();
  }

  _onKeyDown(event) {
    const code = event.code;
    const key = event.key ? event.key.toLowerCase() : '';

    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      event.preventDefault();
    }

    if (event.repeat) return;

    if (code === 'Space' || code === 'KeyE' || key === 'e') {
      this.blackoutRequested = true;
      this._emit('interact');
      return;
    }

    if (code === 'Escape') {
      this._emit('pause');
      return;
    }

    if (code === 'KeyR' || key === 'r') {
      this._emit('restart');
      return;
    }

    if (code === 'KeyM' || key === 'm') {
      this._emit('mute');
      return;
    }

    this.keys.add(code);
  }

  _onKeyUp(event) {
    this.keys.delete(event.code);
  }

  setTouchDirection(dir, active) {
    if (dir in this.touchDirs) {
      this.touchDirs[dir] = Boolean(active);
    }
  }

  clearTouchDirs() {
    this.touchDirs.up = false;
    this.touchDirs.down = false;
    this.touchDirs.left = false;
    this.touchDirs.right = false;
  }

  requestBlackout() {
    this.blackoutRequested = true;
    this._emit('interact');
  }

  consumeBlackoutRequest() {
    const requested = this.blackoutRequested;
    this.blackoutRequested = false;
    return requested;
  }

  /**
   * Returns a normalized movement vector { x, y } in [-1, 1].
   */
  getMovementVector() {
    let x = 0;
    let y = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.touchDirs.up) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.touchDirs.down) y += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.touchDirs.left) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.touchDirs.right) x += 1;

    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  reset() {
    this.keys.clear();
    this.clearTouchDirs();
    this.blackoutRequested = false;
  }
}
