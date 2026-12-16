/* ============================================================
   OUR STORY — УТИЛИТЫ
   Сохранения, случайные числа, пиксель-портреты, арт
   для воспоминаний.
   ============================================================ */

const U = {
  clamp(v, a, b) { return Math.max(a, Math.min(b, v)); },
  lerp(a, b, t) { return a + (b - a) * t; },
  rand(a, b) { return a + Math.random() * (b - a); },
  randInt(a, b) { return Math.floor(U.rand(a, b + 1)); },
  choice(arr) { return arr[Math.floor(Math.random() * arr.length)]; },
  dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); },

  /* ---------- Сохранения ---------- */
  loadSave() {
    try { return JSON.parse(localStorage.getItem(GAME_CONFIG.saveKey)) || null; }
    catch (e) { return null; }
  },
  writeSave(data) { localStorage.setItem(GAME_CONFIG.saveKey, JSON.stringify(data)); },
  clearSave() { localStorage.removeItem(GAME_CONFIG.saveKey); },

  /* ---------- Холст ---------- */
  canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  },

  /* Затемнение/осветление hex-цвета, f от -1 до 1 */
  shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
    return '#' + [r, g, b].map(v => Math.round(U.clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  },
};

/* ---------- Портреты персонажей (пиксель-арт, 48×48) ---------- */
const PORTRAITS = (() => {
  function face(o) {
    const c = U.canvas(48, 48), g = c.getContext('2d');
    // фон
    g.fillStyle = o.bg; g.fillRect(0, 0, 48, 48);
    g.fillStyle = U.shade(o.bg, -0.25); g.fillRect(0, 36, 48, 12);
    // шея и плечи
    g.fillStyle = o.skin; g.fillRect(21, 30, 6, 6);
    g.fillStyle = o.top; g.fillRect(10, 36, 28, 12);
    g.fillStyle = U.shade(o.top, -0.3); g.fillRect(10, 44, 28, 4);
    // голова 20×18
    g.fillStyle = o.skin; g.fillRect(14, 8, 20, 20);
    // волосы
    g.fillStyle = o.hair;
    if (o.longHair) { g.fillRect(11, 4, 26, 10); g.fillRect(11, 10, 4, 20); g.fillRect(33, 10, 4, 20); }
    else { g.fillRect(12, 4, 24, 8); g.fillRect(12, 10, 4, 6); g.fillRect(32, 10, 4, 6); }
    // чёлка
    g.fillStyle = U.shade(o.hair, 0.18);
    for (let i = 0; i < 4; i++) g.fillRect(14 + i * 5, 8, 4, 3 + (i % 2));
    // глаза
    g.fillStyle = o.eyes; g.fillRect(19, 17, 3, 4); g.fillRect(27, 17, 3, 4);
    g.fillStyle = '#fff'; g.fillRect(19, 17, 1, 1); g.fillRect(27, 17, 1, 1);
    // румянец и улыбка
    g.fillStyle = o.blush; g.fillRect(16, 22, 3, 2); g.fillRect(29, 22, 3, 2);
    g.fillStyle = '#7c3b3b'; g.fillRect(22, 25, 5, 1); g.fillRect(23, 26, 3, 1);
    return c.toDataURL();
  }
  return {
    hero:    face({ bg: '#20365c', skin: '#f2c89b', hair: '#5b3a29', eyes: '#3b6ea5', top: '#3d6e6b', blush: '#e89a8a', longHair: false }),
    partner: face({ bg: '#5c2b3d', skin: '#f6d3ae', hair: '#7a4a2b', eyes: '#8a5a2b', top: '#c96f5c', blush: '#f0a0a0', longHair: true }),
  };
})();

/* ---------- Пиксель-арт для карточки воспоминания ---------- */
function drawMemoryArt(canvas, kind) {
  const g = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  g.imageSmoothingEnabled = false;
  if (kind === 'meadow_evening') {
    // небо: градиент + дизеринг
    for (let y = 0; y < H; y++) {
      const t = y / H;
      g.fillStyle = U.shade('#2b2350', t * 0.5);
      g.fillRect(0, y, W, 1);
    }
    const horizon = H * 0.62;
    for (let y = 0; y < horizon; y += 4) {
      for (let x = (y / 4) % 2 * 4; x < W; x += 8) {
        g.fillStyle = 'rgba(255,170,120,0.05)'; g.fillRect(x, y, 4, 2);
      }
    }
    // солнце
    g.fillStyle = '#ffb36b'; g.fillRect(W * 0.62 - 26, horizon - 78, 52, 52);
    g.fillStyle = '#ffd97a'; g.fillRect(W * 0.62 - 20, horizon - 72, 40, 40);
    // звёзды
    for (let i = 0; i < 40; i++) {
      g.fillStyle = 'rgba(255,255,255,' + U.rand(0.2, 0.8).toFixed(2) + ')';
      g.fillRect(U.randInt(0, W - 2), U.randInt(0, horizon * 0.55), 2, 2);
    }
    // холмы
    g.fillStyle = '#241b42'; g.fillRect(0, horizon - 18, W, 18);
    g.fillStyle = '#2d2246'; g.fillRect(0, horizon - 8, W, 8);
    // земля
    g.fillStyle = '#1d3023'; g.fillRect(0, horizon, W, H - horizon);
    g.fillStyle = '#24402c';
    for (let i = 0; i < 160; i++) g.fillRect(U.randInt(0, W), U.randInt(horizon, H), U.randInt(2, 6), 2);
    // большой дуб
    const tx = W * 0.24, ty = horizon;
    g.fillStyle = '#3a2a1c'; g.fillRect(tx - 10, ty - 84, 20, 84);
    g.fillStyle = '#2c1f14'; g.fillRect(tx - 10, ty - 84, 5, 84);
    g.fillStyle = '#1c3a24'; g.fillRect(tx - 92, ty - 170, 184, 100);
    g.fillStyle = '#25492e'; g.fillRect(tx - 70, ty - 188, 140, 80);
    g.fillStyle = '#2f5c39'; g.fillRect(tx - 40, ty - 176, 80, 40);
    // светлячки
    for (let i = 0; i < 26; i++) {
      g.fillStyle = 'rgba(255,230,140,' + U.rand(0.25, 0.9).toFixed(2) + ')';
      g.fillRect(U.randInt(0, W), U.randInt(horizon - 40, H - 6), 2, 2);
    }
    // две фигуры, взявшиеся за руки
    function figure(x, y, c, flip) {
      g.fillStyle = c;
      g.fillRect(x - 5, y - 34, 10, 12);           // голова
      g.fillRect(x - 6, y - 22, 12, 18);           // тело
      g.fillRect(x - 5, y - 4, 4, 10); g.fillRect(x + 1, y - 4, 4, 10); // ноги
      g.fillRect(x + (flip ? -10 : 6), y - 18, 5, 3); // рука к партнёру
    }
    const fy = horizon + 66, fx = W * 0.55;
    figure(fx, fy, '#12303a', false);
    figure(fx + 18, fy, '#3d1c28', true);
    g.fillStyle = '#f6d3ae'; g.fillRect(fx + 6, fy - 18, 6, 3); // руки вместе
  }
}
