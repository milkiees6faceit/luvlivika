/* ============================================================
   OUR STORY — ДИАЛОГОВАЯ СИСТЕМА
   Окно в стиле ретро-RPG: печать текста, портреты, выборы.
   Управление: Enter / Space / E / клик — продолжить.
   ============================================================ */

class DialogueManager {
  constructor() {
    this.el = document.getElementById('dialogue');
    this.elName = document.getElementById('dlg-name');
    this.elText = document.getElementById('dlg-text');
    this.elPortrait = document.getElementById('dlg-portrait');
    this.elPortraitImg = document.getElementById('dlg-portrait-img');
    this.elChoices = document.getElementById('dlg-choices');
    this.elNext = document.getElementById('dlg-next');
    this.queue = [];
    this.idx = 0;
    this.charIdx = 0;
    this.timer = null;
    this.typing = false;
    this.onComplete = null;
    this.onLine = null;

    const adv = (e) => {
      if (!this.active) return;
      if (e.type === 'keydown' && !['Enter', 'Space', 'KeyE'].includes(e.code)) return;
      if (e.type === 'keydown') e.preventDefault();
      this.advance();
    };
    window.addEventListener('keydown', adv);
    this.el.addEventListener('pointerdown', adv);
  }

  get active() { return !this.el.classList.contains('hidden'); }

  start(lines, onComplete) {
    this.queue = Array.isArray(lines) ? lines : [lines];
    this.idx = 0;
    this.onComplete = onComplete || null;
    this.el.classList.remove('hidden');
    this._showLine();
  }

  _showLine() {
    const l = this.queue[this.idx];
    const sp = SPEAKERS[l.who] || SPEAKERS.narrator;
    if (sp.name) { this.elName.textContent = sp.name; this.elName.style.color = sp.color; }
    else { this.elName.textContent = '· · ·'; this.elName.style.color = sp.color; }
    if (l.portrait && PORTRAITS[l.portrait]) {
      this.elPortrait.classList.remove('hidden');
      this.elPortraitImg.src = PORTRAITS[l.portrait];
    } else this.elPortrait.classList.add('hidden');
    this.elChoices.classList.add('hidden');
    this.elChoices.innerHTML = '';
    this.elNext.classList.add('hidden');
    this.elText.textContent = '';
    this.charIdx = 0;
    this.typing = true;
    this.fullText = l.text;
    clearInterval(this.timer);
    const interval = 1000 / GAME_CONFIG.textSpeed;
    this.timer = setInterval(() => this._tick(), interval);
    if (this.onLine) this.onLine(this.idx, l);
  }

  _tick() {
    this.charIdx++;
    if (this.charIdx % 3 === 0) Audio.blip();
    if (this.charIdx >= this.fullText.length) { this._finishTyping(); return; }
    this.elText.textContent = this.fullText.slice(0, this.charIdx);
  }

  _finishTyping() {
    clearInterval(this.timer);
    this.typing = false;
    this.elText.textContent = this.fullText;
    const l = this.queue[this.idx];
    if (l.choices && l.choices.length) this._showChoices(l.choices);
    else this.elNext.classList.remove('hidden');
  }

  _showChoices(choices) {
    this.elChoices.innerHTML = '';
    this.elChoices.classList.remove('hidden');
    choices.forEach((c, i) => {
      const b = document.createElement('button');
      b.className = 'dlg-choice';
      b.textContent = '▸ ' + c.text;
      b.addEventListener('click', (e) => { e.stopPropagation(); this._choose(i); });
      this.elChoices.appendChild(b);
    });
  }

  _choose(i) {
    const l = this.queue[this.idx];
    Audio.confirm();
    this.elChoices.classList.add('hidden');
    if (l.choices[i].action) l.choices[i].action();
    this._next();
  }

  advance() {
    if (!this.active) return;
    if (this.typing) { this._finishTyping(); return; }
    const l = this.queue[this.idx];
    if (l.choices && l.choices.length && !this.elChoices.classList.contains('hidden')) return; // нужен выбор
    Audio.uiClick();
    this._next();
  }

  _next() {
    this.idx++;
    if (this.idx >= this.queue.length) this._close();
    else this._showLine();
  }

  _close() {
    clearInterval(this.timer);
    this.el.classList.add('hidden');
    const cb = this.onComplete;
    this.onComplete = null;
    if (cb) cb();
  }
}

const Dialogue = new DialogueManager();
