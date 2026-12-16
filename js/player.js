/* ============================================================
   OUR STORY — КОНТРОЛЛЕР ПЕРСОНАЖА
   WASD + стрелки, 4 направления, 3 кадра ходьбы на направление,
   коллизии по сетке карты, звуки шагов.
   ============================================================ */

const DIRS = ['down', 'up', 'left', 'right'];

class PlayerController {
  constructor(scene, world, x, y, facing) {
    this.scene = scene;
    this.world = world;
    this.speed = 82;
    this.facing = facing || 'down';
    this.sprite = scene.add.sprite(x, y, 'p-' + this.facing + '-0').setOrigin(0.5, 0.85);
    this.sprite.depth = y;
    this.keys = scene.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT');
    this.animT = 0;
    this.stepT = 0;
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }

  /* Проверка: можно ли занять точку (px, py) — под ногами */
  _free(px, py) {
    const r = 4; // радиус «ступни»
    return !this.world.isBlocked(px - r, py) &&
           !this.world.isBlocked(px + r, py) &&
           !this.world.isBlocked(px, py - r * 0.5);
  }

  _move(dx, dy) {
    const s = this.sprite;
    const feetY = s.y + 4; // точка под ногами (origin 0.85)
    if (dx !== 0 && this._free(s.x + dx, feetY)) s.x += dx;
    if (dy !== 0 && this._free(s.x, feetY + dy)) s.y += dy;
    s.depth = s.y;
  }

  update(time, dtMs) {
    const dt = dtMs / 1000;
    let vx = 0, vy = 0;
    const k = this.keys;
    const locked = Dialogue.active || window.GAME.paused;

    if (!locked) {
      if (k.A.isDown || k.LEFT.isDown) vx -= 1;
      if (k.D.isDown || k.RIGHT.isDown) vx += 1;
      if (k.W.isDown || k.UP.isDown) vy -= 1;
      if (k.S.isDown || k.DOWN.isDown) vy += 1;
    }

    const moving = vx !== 0 || vy !== 0;
    if (moving) {
      const len = Math.hypot(vx, vy);
      this._move(vx / len * this.speed * dt, vy / len * this.speed * dt);
      if (vx < 0) this.facing = 'left';
      else if (vx > 0) this.facing = 'right';
      else if (vy < 0) this.facing = 'up';
      else this.facing = 'down';
      this.animT += dt;
      this.stepT += dt;
      if (this.stepT > 0.26) { this.stepT = 0; Audio.step(); }
    } else this.animT = 0;

    const phase = !moving ? 0 : (Math.floor(this.animT / 0.16) % 2) + 1;
    this.sprite.setTexture('p-' + this.facing + '-' + phase);
  }
}
