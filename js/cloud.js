// A moving platform. `block` is the shared collision rect (kind "solid").
export class Cloud {
  constructor(asset, x, y, dist, speed = 1, direction = "h") {
    this.asset = asset;
    this.initialX = x;
    this.initialY = y;
    this.dist = dist;
    this.speed = speed;
    this.speedSign = speed; // original tracks the initial sign
    this.direction = direction;
    this.block = { x, y, w: 40, h: 20, kind: "solid", asset };
  }

  update() {
    const b = this.block;
    if (this.direction === "h") {
      b.x += this.speed;
      if (this.speedSign > 0) {
        if (b.x < this.initialX || b.x + b.w > this.initialX + this.dist) this.speed = -this.speed;
      } else {
        if (b.x < this.initialX - this.dist || b.x > this.initialX) this.speed = -this.speed;
      }
    } else {
      b.y += this.speed;
      if (this.speedSign > 0) {
        if (b.y < this.initialY || b.y > this.initialY + this.dist) this.speed = -this.speed;
      } else {
        if (b.y < this.initialY - this.dist || b.y > this.initialY) this.speed = -this.speed;
      }
    }
  }
}
