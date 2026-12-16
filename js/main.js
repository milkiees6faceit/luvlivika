/* ============================================================
   OUR STORY — ГЛАВНЫЙ МОДУЛЬ
   Запуск игры, главное меню, пауза, просмотр воспоминаний,
   сценарии глав, сохранения.
   ============================================================ */

window.GAME = { paused: false, chapter: 1 };

const $ = (id) => document.getElementById(id);
const IMPLEMENTED_CHAPTERS = [1]; // добавляем сюда главы по мере готовности

/* ---------------- UI-хелперы ---------------- */
const UI = {
  showHint(text) {
    const el = $('interact-hint');
    if (!text) { el.classList.add('hidden'); return; }
    $('hint-text').textContent = text;
    el.classList.remove('hidden');
  },
  setObjective(text) { $('obj-text').textContent = text; },
  showChapterBanner(chId) {
    const ch = CHAPTERS.find(c => c.id === chId);
    const b = $('chapter-banner');
    b.querySelector('.cb-title').textContent = ch.title;
    b.querySelector('.cb-name').textContent = ch.name;
    b.classList.remove('hidden');
    // перезапуск анимаций
    b.querySelectorAll('.cb-title,.cb-name,.cb-line').forEach(el => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
    clearTimeout(this._bT);
    this._bT = setTimeout(() => b.classList.add('hidden'), 3200);
  },
  toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(this._tT);
    this._tT = setTimeout(() => t.classList.add('hidden'), 2600);
  },
};

/* ---------------- Просмотр воспоминания ---------------- */
function openMemory(id, onClose) {
  const m = STORY.memories[id];
  $('memory-title').textContent = m.title;
  $('memory-date').textContent = m.date;
  $('memory-desc').textContent = m.desc;
  const cv = $('memory-canvas');
  if (m.photo) {
    const img = new Image();
    img.onload = () => { cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); };
    img.src = m.photo;
  } else drawMemoryArt(cv, m.art || 'meadow_evening');
  $('memory-viewer').classList.remove('hidden');
  window.GAME.paused = true;
  Audio.confirm();
  $('btn-memory-close').onclick = () => {
    $('memory-viewer').classList.add('hidden');
    window.GAME.paused = false;
    Audio.uiClick();
    if (onClose) onClose();
  };
}

/* ---------------- Сценарии глав ---------------- */
const ChapterScripts = { 1: runChapter1 };

function runChapter1(scene) {
  const flags = scene.flags;
  const world = scene.world;
  const FLOWERS_NEED = 3;
  let flowersGot = 0;

  UI.showChapterBanner(1);
  UI.setObjective('Прогуляйтесь по лужайке');
  Audio.startAmbient();

  setTimeout(() => {
    Dialogue.start(STORY.dialogues.intro, () => {
      UI.setObjective('Познакомьтесь с девушкой у дуба');
      world.setObjective('partner');
    });
  }, 1400);

  function pickFlower(it) {
    world.removeFlower(it);
    flowersGot++;
    Audio.pickup();
    if (flowersGot < FLOWERS_NEED) {
      UI.setObjective('Соберите цветы у дуба: ' + flowersGot + '/' + FLOWERS_NEED);
      Dialogue.start(STORY.dialogues.flower_pick);
    } else {
      UI.setObjective('Вернитесь к Мире');
      world.setObjective('partner');
      Dialogue.start(STORY.dialogues.flower_pick);
    }
  }

  function finishChapter() {
    openMemory('first_meeting', () => {
      Dialogue.start(STORY.dialogues.chapter_end, () => {
        const save = U.loadSave() || {};
        save.chapter = 1;
        save.unlocked = Math.max(save.unlocked || 1, 2);
        save.flags = flags;
        save.mapId = 'meadow';
        U.writeSave(save);
        Audio.success();
        world.setObjective(null);
        UI.setObjective('Глава 1 завершена · прогресс сохранён');
      });
    });
  }

  scene.onInteract = (it) => {
    if (it.kind === 'flower') {
      if (flags.met) pickFlower(it);
      else Dialogue.start([{ who: 'narrator', text: 'Красивые цветы… Но сначала стоит познакомиться с хозяйкой вечера.' }]);
      return;
    }
    switch (it.id) {
      case 'sign': Dialogue.start(STORY.dialogues.sign); break;
      case 'bench-left': case 'bench-right': Dialogue.start(STORY.dialogues.bench); break;
      case 'lamp-left': case 'lamp-right':
        Dialogue.start([{ who: 'narrator', text: 'Фонарь мерцает тёплым светом. К нему слетаются светлячки.' }]); break;
      case 'bigtree':
        Dialogue.start([{ who: 'narrator', text: 'Дуб-великан. Ствол такой широкий, что не обнять. На коре — старые вырезанные сердечка.' }]); break;
      case 'partner':
        if (!flags.met) {
          Dialogue.start(STORY.dialogues.partner_first, () => {
            flags.met = true;
            Audio.success();
            UI.setObjective('Соберите цветы у дуба: 0/' + FLOWERS_NEED);
            if (world.flowers.length) world.setObjective(world.flowers[0].id);
          });
        } else if (flowersGot < FLOWERS_NEED) {
          Dialogue.start(STORY.dialogues.partner_again);
          if (world.flowers.length) world.setObjective(world.flowers[0].id);
        } else {
          Dialogue.start(STORY.dialogues.partner_done, finishChapter);
        }
        break;
    }
  };
}

/* ---------------- Запуск / меню ---------------- */
function startGame(chapterId, opts) {
  opts = opts || {};
  const ch = CHAPTERS.find(c => c.id === chapterId) || CHAPTERS[0];
  GAME.chapter = ch.id;
  $('title-screen').classList.add('hidden');
  $('chapter-list').classList.add('hidden');
  $('hud').classList.remove('hidden');
  const scene = game.scene.getScene('Game');
  const mapId = ch.map || 'meadow';
  game.scene.start('Game', {
    mapId: mapId,
    chapterId: ch.id,
    flags: opts.flags || {},
    spawn: opts.spawn || null,
    onReady: (s) => {
      const script = ChapterScripts[ch.id];
      if (script) script(s);
      else UI.toast('Эта глава появится после ваших фотографий ✉');
    },
  });
}

function saveProgress(scene) {
  const save = U.loadSave() || { unlocked: 1 };
  save.chapter = GAME.chapter;
  save.unlocked = Math.max(save.unlocked || 1, GAME.chapter);
  save.flags = scene.flags;
  save.mapId = scene.mapId;
  save.playerPos = { x: scene.player.sprite.x, y: scene.player.sprite.y, facing: scene.player.facing };
  U.writeSave(save);
  UI.toast('Сохранено ✔');
}

function quitToTitle() {
  const scene = game.scene.getScene('Game');
  if (scene && scene.scene.isActive()) { saveProgress(scene); scene.scene.stop('Game'); }
  window.GAME.paused = false;
  $('pause-menu').classList.add('hidden');
  $('hud').classList.add('hidden');
  UI.showHint(null);
  $('title-screen').classList.remove('hidden');
  refreshTitle();
}

function refreshTitle() {
  const save = U.loadSave();
  $('btn-continue').classList.toggle('hidden', !save);
  if (save) {
    const ch = CHAPTERS.find(c => c.id === save.chapter) || CHAPTERS[0];
    $('btn-continue').textContent = 'Продолжить · ' + ch.title;
  }
  document.querySelector('.title-version').textContent = GAME_CONFIG.version;
}

function buildChapterList() {
  const save = U.loadSave();
  const unlocked = save ? (save.unlocked || 1) : 1;
  const list = $('chapter-list');
  list.innerHTML = '<h2>Главы</h2>';
  CHAPTERS.forEach(ch => {
    const el = document.createElement('div');
    const isOpen = ch.id <= unlocked && IMPLEMENTED_CHAPTERS.includes(ch.id);
    const isUnlocked = ch.id <= unlocked;
    el.className = 'chapter-item' + (isOpen ? '' : ' locked');
    el.innerHTML = '<div class="ch-num">' + ch.title + '</div>' +
      '<div><div class="ch-name">' + ch.name + (isUnlocked && !isOpen ? ' · скоро' : '') + '</div>' +
      '<div class="ch-desc">' + (isUnlocked ? ch.desc : '🔒 ' + ch.desc) + '</div></div>';
    if (isOpen) {
      el.addEventListener('click', () => {
        Audio.uiClick();
        startGame(ch.id, ch.id === save.chapter ? { flags: save.flags, spawn: save.playerPos ? posToSpawn(save.playerPos) : null } : {});
      });
    } else {
      el.addEventListener('click', () => UI.toast(isUnlocked ? 'Эта глава появится после ваших фотографий ✉' : 'Сначала пройдите предыдущую главу'));
    }
    list.appendChild(el);
  });
  const back = document.createElement('button');
  back.className = 'menu-btn';
  back.style.marginTop = '18px';
  back.textContent = '← Назад';
  back.addEventListener('click', () => { Audio.uiClick(); list.classList.add('hidden'); });
  list.appendChild(back);
}

function posToSpawn(p) { return { tx: Math.floor(p.x / 16), ty: Math.floor(p.y / 16), facing: p.facing || 'down' }; }

/* ---------------- Создание игры ---------------- */
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-wrap',
  width: GAME_CONFIG.width,
  height: GAME_CONFIG.height,
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [BootScene, GameScene],
});


/* ---------------- Обработчики UI ---------------- */
document.querySelectorAll('.menu-btn').forEach(b => b.addEventListener('mouseenter', () => Audio.uiClick()));

$('btn-newgame').addEventListener('click', () => {
  Audio.init(); Audio.resume(); Audio.uiClick();
  U.clearSave();
  startGame(1);
});
$('btn-continue').addEventListener('click', () => {
  Audio.init(); Audio.resume(); Audio.uiClick();
  const save = U.loadSave();
  if (!save) return;
  startGame(save.chapter || 1, { flags: save.flags || {}, spawn: save.playerPos ? posToSpawn(save.playerPos) : null });
});
$('btn-chapters').addEventListener('click', () => {
  Audio.init(); Audio.resume(); Audio.uiClick();
  buildChapterList();
  $('chapter-list').classList.remove('hidden');
});

// пауза
$('btn-resume').addEventListener('click', () => { Audio.uiClick(); togglePause(false); });
$('btn-save').addEventListener('click', () => { Audio.uiClick(); saveProgress(game.scene.getScene('Game')); });
$('btn-quit').addEventListener('click', () => { Audio.uiClick(); quitToTitle(); });

function togglePause(force) {
  const scene = game.scene.getScene('Game');
  const open = force !== undefined ? force : !GAME.paused;
  if (!scene || !scene.scene.isActive()) return;
  GAME.paused = open;
  $('pause-menu').classList.toggle('hidden', !open);
}

// звук
function refreshMute() { $('btn-mute').classList.toggle('muted', Audio.muted); }
$('btn-mute').addEventListener('click', () => {
  Audio.init(); Audio.resume();
  Audio.toggleMute(); refreshMute();
});
refreshMute();

// клавиши общего назначения
window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'Escape') {
    const scene = game.scene.getScene('Game');
    if (scene && scene.scene.isActive() && $('memory-viewer').classList.contains('hidden')) togglePause();
  }
  if (e.code === 'KeyM') { Audio.init(); Audio.toggleMute(); refreshMute(); }
});
window.addEventListener('pointerdown', () => { Audio.init(); Audio.resume(); }, { once: true });

refreshTitle();
