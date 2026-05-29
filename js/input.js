// Unified input. Movement is polled (held), UI actions are one-shot flags
// cleared by the loop each frame via consume*().
export class Input {
  constructor() {
    this.left = false;
    this.right = false;
    this.jump = false;
    this._confirm = false; // Enter / start (one-shot)
    this._tapPos = null;   // {x,y} in CSS pixels relative to canvas (one-shot)
    this._toCanvas = (clientX, clientY) => ({ x: clientX, y: clientY });
  }

  // canvas: the <canvas>; mapToLogical: fn(cssX,cssY)->{x,y} in 0..600 space.
  attach(canvas, mapToLogical) {
    this._toCanvas = mapToLogical;

    window.addEventListener("keydown", (e) => this._key(e, true));
    window.addEventListener("keyup", (e) => this._key(e, false));

    // Pointer taps on canvas (menus / pause toggling).
    canvas.addEventListener("pointerdown", (e) => {
      const rect = canvas.getBoundingClientRect();
      this._tapPos = this._toCanvas(e.clientX - rect.left, e.clientY - rect.top);
    });

    this._bindTouchButtons();
  }

  _key(e, down) {
    switch (e.code) {
      case "ArrowLeft": case "KeyA": this.left = down; break;
      case "ArrowRight": case "KeyD": this.right = down; break;
      case "Space": case "ArrowUp": case "KeyW": this.jump = down; break;
      case "Enter": if (down) this._confirm = true; break;
      default: return;
    }
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "Space"].includes(e.code)) e.preventDefault();
  }

  _bindTouchButtons() {
    const bind = (id, prop) => {
      const el = document.getElementById(id);
      if (!el) return;
      const set = (v) => (e) => { e.preventDefault(); this[prop] = v; };
      el.addEventListener("pointerdown", set(true));
      el.addEventListener("pointerup", set(false));
      el.addEventListener("pointercancel", set(false));
      el.addEventListener("pointerleave", set(false));
    };
    bind("btn-left", "left");
    bind("btn-right", "right");
    bind("btn-jump", "jump");
  }

  // One-shot consumers (return value then clear).
  consumeConfirm() { const v = this._confirm; this._confirm = false; return v; }
  consumeTap() { const v = this._tapPos; this._tapPos = null; return v; }
}
