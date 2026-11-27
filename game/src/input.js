// Gobble Run — keyboard and mouse input.
// One job: turn raw DOM events into the tiny question the game asks each
// frame ("is this key held?", "was it just pressed?", "where was clicked?").
// The world never touches the DOM; it only reads this.

export const KEY_LEFT = ['ArrowLeft', 'KeyA'];
export const KEY_RIGHT = ['ArrowRight', 'KeyD'];
export const KEY_JUMP = ['ArrowUp', 'KeyW', 'Space'];
export const KEY_HIDE = ['ArrowDown', 'KeyS'];
export const KEY_PAUSE = ['KeyP', 'Escape'];
export const KEY_MUTE = ['KeyM'];
export const KEY_RESTART = ['KeyR', 'Enter'];

export class Input {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.click = null;
    this.mouse = { x: 0, y: 0 };
    this._onKeyDown = (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(event.code);
      this.down.add(event.code);
    };
    this._onKeyUp = (event) => {
      this.down.delete(event.code);
    };
    this._onPointerDown = (event) => {
      const rect = event.currentTarget.getBoundingClientRect();
      this.mouse.x = event.clientX - rect.left;
      this.mouse.y = event.clientY - rect.top;
      this.click = { x: this.mouse.x, y: this.mouse.y };
    };
    this._onPointerMove = (event) => {
      const rect = event.currentTarget.getBoundingClientRect();
      this.mouse.x = event.clientX - rect.left;
      this.mouse.y = event.clientY - rect.top;
    };
    this._onBlur = () => {
      this.down.clear();
    };
  }

  attach(canvas) {
    this.canvas = canvas;
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('pointerdown', this._onPointerDown);
    canvas.addEventListener('pointermove', this._onPointerMove);
  }

  held(codes) {
    for (const code of codes) if (this.down.has(code)) return true;
    return false;
  }

  wasPressed(codes) {
    for (const code of codes) if (this.pressed.has(code)) return true;
    return false;
  }

  // Mouse position in canvas CSS pixels (the canvas is scaled to fit, so
  // callers convert with the scale main.js publishes on the canvas element).
  takeClick() {
    const click = this.click;
    this.click = null;
    return click;
  }

  // Call once per frame after the game has read the input: edges live for
  // exactly one frame.
  endFrame() {
    this.pressed.clear();
  }
}
