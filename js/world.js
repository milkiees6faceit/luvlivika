/* ============================================================
   OUR STORY — ИГРОВОЙ МИР
   Постройка локации из данных карты: тайлы, объекты, NPC,
   коллизии, интерактивные точки, триггеры, вечернее освещение,
   светлячки, маркер цели.
   ============================================================ */

const TILE_TEX = {
  '.': ['grass', 'grass2'],
  'p': ['path'],
  'w': ['water0'],
  '#': ['tree'],
  'B': ['bush'],
  'r': ['rock'],
  'f': ['flower0', 'flower1', 'flower2'],
};

const SOLID_TILES = new Set(['#', 'w', 'B', 'r']);

class WorldMap {
  constructor(scene, def) {
    this.scene = scene;
    this.def = def;
    this.ts = 16;
    this.w = def.rows[0].length;
    this.h = def.rows.length;
    this.colliders = new Set();
    this.waterTiles = [];
    this.interactables = [];
    this.triggers = def.triggers.map(t => ({ ...t }));
    this.glows = [];
    this.flowers = [];
    this._waterFrame = 0;
    this._waterT = 0;
    this._buildTiles();
    this._buildObjects();
    this._buildNPCs();
    this._buildAtmosphere();
  }

  key(x, y) { return x + ',' + y; }

  isBlocked(px, py) {
    const tx = Math.floor(px / this.ts), ty = Math.floor(py / this.ts);
    if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return true;
    return this.colliders.has(this.key(tx, ty));
  }

  _buildTiles() {
    const s = this.scene;
    for (let y = 0; y < this.h; y++) {
      const row = this.def.rows[y];
      for (let x = 0; x < this.w; x++) {
        const ch = row[x];
        const variants = TILE_TEX[ch] || TILE_TEX['.'];
        const tex = ch === 'w' ? 'water0' : U.choice(variants);
        const img = s.add.image(x * this.ts + 8, y * this.ts + 8, tex).setDepth(0);
        if (ch === 'w') this.waterTiles.push(img);
        if (SOLID_TILES.has(ch)) this.colliders.add(this.key(x, y));
        if (ch === 'f') {
          const it = {
            id: 'fl' + this.flowers.length, kind: 'flower',
            hint: 'Сорвать цветок', x: img.x, y: img.y, image: img, taken: false,
          };
          this.flowers.push(it);
          this.interactables.push(it);
        }
      }
    }
  }

  _buildObjects() {
    const s = this.scene;
    for (const o of this.def.objects) {
      const cx = o.tx * this.ts + 8;
      const baseY = o.ty * this.ts + 16; // низ тайла
      if (o.type === 'bigtree') {
        const img = s.add.image(cx, baseY, 'bigtree').setOrigin(0.5, 1).setDepth(baseY);
        this.colliders.add(this.key(o.tx, o.ty));
        this.colliders.add(this.key(o.tx, o.ty + 1));
        this.interactables.push({ id: o.id, kind: 'object', hint: 'Осмотреть дуб', x: cx, y: baseY - 20 });
        this._addGlow(cx, baseY - 52, 1.5, 0.10);
      } else {
        const tex = 'obj-' + o.type;
        const img = s.add.image(cx, baseY, tex).setOrigin(0.5, 1).setDepth(baseY);
        this.colliders.add(this.key(o.tx, o.ty));
        if (o.type === 'lamp') {
          this.glows.push({ img: this._addGlow(cx, baseY - 20, 0.9, 0.35), base: 0.35 });
        }
        this.interactables.push({ id: o.id, kind: 'object', hint: o.hint || 'Осмотреть', x: cx, y: baseY - 10 });
      }
    }
  }

  _buildNPCs() {
    const s = this.scene;
    for (const n of this.def.npcs) {
      const x = n.tx * this.ts + 8, y = n.ty * this.ts + 12;
      const spr = s.add.sprite(x, y, n.sprite + '-0').setOrigin(0.5, 0.85).setDepth(y);
      this.interactables.push({ id: n.id, kind: 'npc', hint: n.hint || 'Говорить', x, y, sprite: spr, npc: n });
    }
  }

  _addGlow(x, y, scale, alpha) {
    return this.scene.add.image(x, y, 'glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(1000).setScale(scale).setAlpha(alpha);
  }

  _buildAtmosphere() {
    const s = this.scene;
    // вечерняя тень поверх мира (умножение), свечения — над ней
    this._dim = s.add.rectangle(0, 0, GAME_CONFIG.width, GAME_CONFIG.height, 0x2a3468, this.def.dusk || 0.3)
      .setOrigin(0).setScrollFactor(0).setDepth(900)
      .setBlendMode(Phaser.BlendModes.MULTIPLY);
    // светлячки
    if (this.def.fireflies) {
      for (let i = 0; i < 16; i++) {
        const fx = U.rand(40, this.w * this.ts - 40), fy = U.rand(40, this.h * this.ts - 40);
        const f = s.add.image(fx, fy, 'glow').setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(1001).setScale(U.rand(0.03, 0.07)).setAlpha(U.rand(0.5, 0.9));
        s.tweens.add({
          targets: f, x: fx + U.rand(-50, 50), y: fy + U.rand(-30, 30),
          duration: U.rand(2500, 5500), yoyo: true, repeat: -1,
          ease: 'Sine.easeInOut', delay: U.rand(0, 2000),
        });
        this.glows.push({ img: f, base: f.alpha, flicker: true });
      }
    }
    // маркер цели
    this._marker = s.add.image(0, 0, 'marker').setDepth(1200).setVisible(false);
    s.tweens.add({ targets: this._marker, y: '+=4', duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  resizeOverlay(w, h) { if (this._dim) this._dim.setSize(w, h); }

  nearestInteractable(px, py) {
    let best = null, bd = 34;
    for (const it of this.interactables) {
      if (it.taken) continue;
      const d = U.dist(px, py, it.x, it.y);
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }

  removeFlower(it) {
    it.taken = true;
    it.image.setVisible(false);
    const i = this.interactables.indexOf(it);
    if (i >= 0) this.interactables.splice(i, 1);
    if (this.flowers.includes(it)) this.flowers.splice(this.flowers.indexOf(it), 1);
    if (this._objective === it.id) this.setObjective(null);
  }

  setObjective(id) {
    this._objective = id;
    if (!id) { this._marker.setVisible(false); return; }
    const it = this.interactables.find(i => i.id === id);
    if (!it) { this._marker.setVisible(false); return; }
    this._marker.setPosition(it.x, it.y - 24).setVisible(true);
  }

  update(time, dtMs) {
    const dt = dtMs / 1000;
    // анимация воды
    this._waterT += dt;
    if (this._waterT > 0.45) {
      this._waterT = 0;
      this._waterFrame = (this._waterFrame + 1) % 3;
      const tex = 'water' + this._waterFrame;
      for (const t of this.waterTiles) t.setTexture(tex);
    }
    // мерцание свечений
    for (const g of this.glows) {
      if (g.flicker) g.img.setAlpha(g.base * (0.6 + 0.4 * Math.sin(time / 300 + g.img.x)));
      else g.img.setAlpha(g.base + 0.07 * Math.sin(time / 220 + g.img.x));
    }
    // покачивание NPC
    this._npcT = (this._npcT || 0) + dt;
    if (this._npcT > 0.5) {
      this._npcT = 0;
      for (const it of this.interactables) {
        if (it.kind === 'npc') {
          it._f = it._f ? 0 : 1;
          it.sprite.setTexture(it.npc.sprite + '-' + it._f);
        }
      }
    }
  }
}
