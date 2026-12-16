/* ============================================================
   OUR STORY — СЦЕНЫ
   BootScene: процедурная генерация всех пиксель-текстур
   (персонажи, тайлы, объекты, свечения).
   GameScene: сборка мира, персонажа, взаимодействий.
   ============================================================ */

class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  create() {
    this.cameras.main.setBackgroundColor('#0c0918');
    this._tiles();
    this._objects();
    this._persons();
    this._misc();
  }

  _tex(key, w, h, fn) {
    const t = this.textures.createCanvas(key, w, h);
    const g = t.getContext();
    g.imageSmoothingEnabled = false;
    fn(g, w, h);
    t.refresh();
  }

  _px(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }

  /* ---------------- Тайлы 16×16 ---------------- */
  _tiles() {
    // трава (2 варианта)
    for (const [key, base, d, l] of [['grass', '#55853f', '#4a7a38', '#639450'], ['grass2', '#507d3d', '#467238', '#5e8f4a']]) {
      this._tex(key, 16, 16, (g) => {
        this._px(g, 0, 0, 16, 16, base);
        for (let i = 0; i < 26; i++) this._px(g, U.randInt(0, 15), U.randInt(0, 15), 1, 1, Math.random() < 0.5 ? d : l);
        this._px(g, 3, 10, 1, 2, d); this._px(g, 11, 5, 1, 2, d); this._px(g, 7, 13, 1, 1, l);
      });
    }
    // дорожка
    this._tex('path', 16, 16, (g) => {
      this._px(g, 0, 0, 16, 16, '#b3925e');
      for (let i = 0; i < 14; i++) this._px(g, U.randInt(0, 15), U.randInt(0, 15), 1, 1, Math.random() < 0.5 ? '#c2a26e' : '#9c7c4c');
      this._px(g, 0, 15, 16, 1, '#8a6c42'); this._px(g, 0, 0, 16, 1, '#c9ab74');
    });
    // вода (3 кадра)
    for (let f = 0; f < 3; f++) {
      this._tex('water' + f, 16, 16, (g) => {
        this._px(g, 0, 0, 16, 16, '#2f5d8a');
        this._px(g, 0, 12, 16, 4, '#264d73');
        const off = f * 5;
        for (let x = 0; x < 16; x += 4) this._px(g, (x + off) % 16, 4 + ((x + off) % 3), 3, 1, '#4a86b8');
        for (let i = 0; i < 4; i++) this._px(g, U.randInt(0, 14), U.randInt(7, 10), 1, 1, '#9fc8e8');
      });
    }
    // дерево 16×24 (граница)
    this._tex('tree', 16, 24, (g) => {
      this._px(g, 4, 14, 8, 10, '#5a4028'); this._px(g, 4, 14, 2, 10, '#4a3420');
      this._px(g, 6, 16, 2, 2, '#3a2a18');
      const c = [[8, 7, 8, '#2a5232'], [8, 5, 6, '#35633e'], [8, 6, 4, '#3f7448'], [7, 4, 3, '#4a8352']];
      c.forEach(([x, y, r, col]) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
      this._px(g, 4, 3, 2, 1, '#4a8352'); this._px(g, 11, 6, 1, 1, '#1c3a24');
    });
    // куст
    this._tex('bush', 16, 12, (g) => {
      this._px(g, 0, 0, 16, 12, 'rgba(0,0,0,0)');
      g.fillStyle = '#2a5232'; g.beginPath(); g.arc(8, 9, 7, 0, 7); g.fill();
      g.fillStyle = '#35633e'; g.beginPath(); g.arc(6, 8, 5, 0, 7); g.fill();
      this._px(g, 4, 5, 2, 1, '#4a8352'); this._px(g, 10, 7, 1, 1, '#4a8352');
    });
    // камень
    this._tex('rock', 16, 10, (g) => {
      g.fillStyle = '#8a8a92'; g.beginPath(); g.arc(8, 7, 6, 0, 7); g.fill();
      g.fillStyle = '#a8a8b0'; g.beginPath(); g.arc(6, 5, 4, 0, 7); g.fill();
      this._px(g, 3, 8, 10, 2, '#6a6a72');
    });
    // цветы (3 варианта)
    ['#f2f2e8', '#e88bb0', '#f2d060'].forEach((col, i) => {
      this._tex('flower' + i, 16, 16, (g) => {
        this._px(g, 0, 0, 16, 16, '#55853f');
        this._px(g, 3, 10, 1, 2, '#4a7a38'); this._px(g, 11, 5, 1, 2, '#4a7a38');
        this._px(g, 7, 7, 1, 4, '#3f6e35');
        this._px(g, 6, 5, 3, 3, col); this._px(g, 7, 6, 1, 1, '#c98a3a');
      });
    });
  }

  /* ---------------- Объекты ---------------- */
  _objects() {
    // табличка 16×24
    this._tex('obj-sign', 16, 24, (g) => {
      this._px(g, 6, 9, 4, 15, '#6a4a2c'); this._px(g, 6, 9, 1, 15, '#553a20');
      this._px(g, 1, 1, 14, 8, '#9a7248'); this._px(g, 1, 1, 14, 1, '#553a20');
      this._px(g, 1, 8, 14, 1, '#553a20'); this._px(g, 1, 1, 1, 8, '#553a20'); this._px(g, 14, 1, 1, 8, '#553a20');
      this._px(g, 3, 3, 10, 1, '#c9a877'); this._px(g, 3, 5, 8, 1, '#c9a877');
      this._px(g, 3, 2, 1, 1, '#3a2a18'); this._px(g, 12, 2, 1, 1, '#3a2a18');
    });
    // скамейка 16×16
    this._tex('obj-bench', 16, 16, (g) => {
      this._px(g, 2, 2, 12, 2, '#8a5c34'); this._px(g, 2, 6, 12, 2, '#8a5c34');
      this._px(g, 2, 9, 12, 2, '#9a6a3e'); this._px(g, 3, 11, 2, 5, '#553a20'); this._px(g, 11, 11, 2, 5, '#553a20');
      this._px(g, 2, 2, 12, 1, '#a87a4a'); this._px(g, 2, 9, 12, 1, '#a87a4a');
    });
    // фонарь 16×24
    this._tex('obj-lamp', 16, 24, (g) => {
      this._px(g, 7, 8, 2, 16, '#3a3a44');
      this._px(g, 5, 1, 6, 1, '#2a2a33'); this._px(g, 4, 2, 8, 1, '#2a2a33');
      this._px(g, 5, 2, 6, 6, '#2a2a33'); this._px(g, 6, 3, 4, 4, '#ffd97a');
      this._px(g, 7, 3, 1, 4, '#fff2c0'); this._px(g, 5, 7, 6, 1, '#2a2a33');
    });
    // большой дуб 64×72
    this._tex('bigtree', 64, 72, (g) => {
      this._px(g, 24, 40, 16, 32, '#5a4028'); this._px(g, 24, 40, 4, 32, '#4a3420');
      this._px(g, 28, 48, 4, 5, '#3a2a18'); this._px(g, 34, 58, 3, 3, '#6a4a2c');
      this._px(g, 18, 68, 10, 4, '#4a3420'); this._px(g, 36, 68, 10, 4, '#4a3420');
      const layers = [
        [32, 34, 30, '#1c3a24'], [32, 30, 26, '#2a5232'], [28, 22, 22, '#35633e'], [36, 20, 18, '#3f7448'], [26, 16, 12, '#4a8352'],
      ];
      layers.forEach(([x, y, r, c]) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
      for (let i = 0; i < 60; i++) {
        g.fillStyle = Math.random() < 0.5 ? '#35633e' : '#2a5232';
        const a = Math.random() * 6.28, rr = 12 + Math.random() * 20;
        g.fillRect(32 + Math.cos(a) * rr | 0, 24 + Math.sin(a) * rr * 0.7 | 0, 2, 2);
      }
      this._px(g, 14, 12, 4, 2, '#4a8352'); this._px(g, 46, 14, 3, 2, '#4a8352'); this._px(g, 30, 8, 5, 2, '#54905c');
    });
  }

  /* ---------------- Персонажи 16×24 ---------------- */
  _person(o, dir, phase, dy) {
    const c = U.canvas(16, 24), g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const skin = o.skin, top = o.top, darkTop = U.shade(o.top, -0.3), hair = o.hair, shoe = '#3a2e28';
    const legDx = phase === 1 ? 1 : phase === 2 ? -1 : 0;
    // ноги
    this._px(g, 5 - legDx, 20, 3, 3, o.bottom); this._px(g, 8 + legDx, 20, 3, 3, o.bottom);
    this._px(g, 5 - legDx, 23, 3, 1, shoe); this._px(g, 8 + legDx, 23, 3, 1, shoe);
    // тело
    this._px(g, 4, 10, 8, 10, top);
    this._px(g, 3, 11, 1, 7, darkTop); this._px(g, 12, 11, 1, 7, darkTop);
    this._px(g, 3, 18, 1, 2, skin); this._px(g, 12, 18, 1, 2, skin);
    if (o.dress) { this._px(g, 3, 16, 10, 4, top); this._px(g, 3, 19, 10, 1, darkTop); }
    // голова
    this._px(g, 4, 2 + dy, 8, 8, skin);
    const h = (x, y, w, hh, c) => this._px(g, x, y + dy, w, hh, c);
    if (dir === 'up') {
      h(4, 2, 8, 8, hair); h(4, 2, 8, 2, U.shade(hair, 0.15));
    } else if (dir === 'left') {
      h(4, 2, 8, 3, hair); h(9, 4, 3, o.longHair ? 8 : 4, hair);
      h(8, 4, 1, 2, hair); this._px(g, 5, 6 + dy, 1, 2, o.eyes); this._px(g, 5, 8 + dy, 1, 1, '#e89a8a');
    } else if (dir === 'right') {
      h(4, 2, 8, 3, hair); h(4, 4, 3, o.longHair ? 8 : 4, hair);
      h(7, 4, 1, 2, hair); this._px(g, 10, 6 + dy, 1, 2, o.eyes); this._px(g, 10, 8 + dy, 1, 1, '#e89a8a');
    } else {
      h(4, 2, 8, 3, hair); h(4, 4, 1, o.longHair ? 8 : 3, hair); h(11, 4, 1, o.longHair ? 8 : 3, hair);
      h(6, 4, 1, 1, hair); h(9, 4, 1, 1, hair);
      this._px(g, 6, 6 + dy, 1, 2, o.eyes); this._px(g, 9, 6 + dy, 1, 2, o.eyes);
      this._px(g, 5, 8 + dy, 1, 1, '#e89a8a'); this._px(g, 10, 8 + dy, 1, 1, '#e89a8a');
      this._px(g, 7, 9 + dy, 2, 1, '#7c3b3b');
    }
    return c;
  }

  _persons() {
    const hero = { skin: '#f2c89b', hair: '#5b3a29', top: '#3d6e6b', bottom: '#39424e', eyes: '#2b2b33', longHair: false };
    const partner = { skin: '#f6d3ae', hair: '#7a4a2b', top: '#c96f5c', bottom: '#a85648', eyes: '#2b2b33', longHair: true, dress: true };
    DIRS.forEach(dir => {
      for (let p = 0; p < 3; p++)
        this._tex('p-' + dir + '-' + p, 16, 24, (g, w, h) => g.drawImage(this._person(hero, dir, p, 0), 0, 0));
    });
    // NPC: покачивание = вариант с подъёмом на 1px
    this._tex('npc-partner-0', 16, 24, (g) => g.drawImage(this._person(partner, 'down', 0, 0), 0, 0));
    this._tex('npc-partner-1', 16, 24, (g) => g.drawImage(this._person(partner, 'down', 0, 1), 0, 0));
  }

  /* ---------------- Прочее ---------------- */
  _misc() {
    // свечение
    this._tex('glow', 64, 64, (g) => {
      const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,235,180,0.9)');
      gr.addColorStop(0.4, 'rgba(255,220,150,0.28)');
      gr.addColorStop(1, 'rgba(255,220,150,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    });
    // маркер цели
    this._tex('marker', 16, 16, (g) => {
      g.fillStyle = '#ffd97a';
      g.beginPath(); g.moveTo(3, 3); g.lineTo(13, 3); g.lineTo(8, 13); g.closePath(); g.fill();
      g.fillStyle = '#a05a2c'; g.fillRect(3, 3, 10, 2);
      g.fillStyle = '#fff2c0'; g.fillRect(5, 4, 6, 2);
    });
  }
}

/* ============================================================
   GameScene
   ============================================================ */

class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  init(data) {
    this.mapId = data.mapId || 'meadow';
    this.chapterId = data.chapterId || 1;
    this.flags = data.flags || {};
    this.spawnOverride = data.spawn || null;
    this.onReady = data.onReady || null;
  }

  create() {
    const def = MAPS[this.mapId];
    this.world = new WorldMap(this, def);
    const sp = this.spawnOverride || def.spawn;
    this.player = new PlayerController(this, this.world, sp.tx * 16 + 8, sp.ty * 16 + 12, sp.facing);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, this.world.w * 16, this.world.h * 16);
    cam.startFollow(this.player.sprite, true, 0.09, 0.09);
    cam.setZoom(GAME_CONFIG.pixelZoom);
    cam.fadeIn(700, 0, 0, 0);
    this.keyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.onInteract = null;
    this.onTrigger = null;
    // мягкий свет вокруг героя
    this.playerLight = this.add.image(this.player.x, this.player.y, 'glow')
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(1001).setScale(0.55).setAlpha(0.16);
    this.scale.on('resize', (s) => this.world.resizeOverlay(s.width / cam.zoom, s.height / cam.zoom));
    this.world.resizeOverlay(cam.width / cam.zoom, cam.height / cam.zoom);
    if (this.onReady) this.onReady(this);
  }

  update(time, dt) {
    this.player.update(time, dt);
    this.world.update(time, dt);
    this.playerLight.setPosition(this.player.x, this.player.y - 2);
    const paused = window.GAME.paused || Dialogue.active;

    // подсказка взаимодействия
    const it = paused ? null : this.world.nearestInteractable(this.player.x, this.player.y);
    UI.showHint(it ? it.hint : null);

    // клавиша E
    if (!paused && Phaser.Input.Keyboard.JustDown(this.keyE) && it) {
      if (this.onInteract) this.onInteract(it);
    }

    // триггерные зоны
    if (!paused && this.onTrigger) {
      for (const t of this.world.triggers) {
        if (t.done) continue;
        const p = this.player;
        if (p.x > t.x * 16 && p.x < (t.x + t.w) * 16 && p.y > t.y * 16 && p.y < (t.y + t.h) * 16) {
          t.done = true;
          this.onTrigger(t);
        }
      }
    }
  }
}
