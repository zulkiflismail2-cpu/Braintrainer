/**
 * Brain Trainer — vocabulary.js
 * Vocabulary Trainer: drag-and-drop words into ascending alphabetical order.
 * 15-second timer. Stars reward. Antonym cards between rounds.
 */

const VocabGame = (() => {

  /* ── Word lists by difficulty ── */
  const WORD_SETS = {
    easy: [
      ['Apple','Book','Cat'],['Dog','Egg','Fish'],['Girl','Hat','Ice'],
      ['Jam','Kite','Lamp'],['Moon','Nose','Open'],['Park','Queen','Rain'],
      ['Star','Tree','Under'],['Vase','Wind','Year'],['Ant','Ball','Cup'],
      ['Duck','Frog','Gate'],['Hill','Ink','Jug'],['Key','Leaf','Map'],
    ],
    medium: [
      ['Ability','Balance','Capture'],['Decide','Effort','Focus'],
      ['Growth','Handle','Impact'],['Journey','Kingdom','Launch'],
      ['Method','Nature','Observe'],['Pattern','Quality','Result'],
      ['Signal','Target','Unique'],['Value','Wisdom','Explore'],
      ['Achieve','Believe','Create'],['Deliver','Emerge','Forgive'],
    ],
    hard: [
      ['Ambiguous','Benevolent','Concise'],['Diligent','Eloquent','Frugal'],
      ['Genuine','Humble','Immense'],['Jovial','Keen','Lucid'],
      ['Magnify','Noble','Obscure'],['Precise','Quaint','Resilient'],
      ['Serene','Tenacious','Unique'],['Vibrant','Wistful','Zealous'],
      ['Abstract','Brilliant','Candid'],['Daring','Earnest','Faithful'],
    ],
    advanced: [
      ['Sophisticated','Meticulous','Extraordinary'],
      ['Intellectual','Perseverance','Collaborate'],
      ['Comprehensive','Eloquently','Simultaneously'],
      ['Philosophical','Conscientious','Circumstantial'],
      ['Unprecedented','Magnanimous','Contemplative'],
      ['Dispassionate','Idiosyncratic','Perspicacious'],
    ],
  };

  const ANTONYM_PAIRS = [
    ['Hot','Cold'],['Fast','Slow'],['Big','Small'],['Happy','Sad'],
    ['Light','Dark'],['Strong','Weak'],['Ancient','Modern'],['Victory','Defeat'],
    ['Generous','Selfish'],['Courage','Cowardice'],['Humble','Arrogant'],['Precise','Vague'],
    ['Serene','Turbulent'],['Diligent','Lazy'],['Benevolent','Malevolent'],
  ];

  /* ── Constants ── */
  const MAX_LIVES    = 5;
  const ROUND_TIME   = 15;  // seconds (fixed)

  /* ── State ── */
  let state = {
    phase:       'idle',
    level:       1,
    score:       0,
    stars:       0,
    lives:       MAX_LIVES,
    streak:      0,
    bestStreak:  0,
    totalCorrect:0,
    totalWrong:  0,
    words:       [],        // current words in their displayed order
    correctOrder:[],        // correct alphabetical order
    sessionStart:Date.now(),
    timer:       null,
    countdown:   ROUND_TIME,
    antonymIdx:  0,
    dragSrc:     null,
  };

  let wordsContainer, timerRing, timerNum, scoreEl, highScoreEl,
      levelEl, livesEl, starsEl, submitBtn, gameOverScreen, howToPlayModal;

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    cacheDOM();
    loadSaved();
    bindEvents();
  }

  function cacheDOM() {
    wordsContainer = document.getElementById('vocab-words');
    timerRing      = document.getElementById('timer-fill');
    timerNum       = document.getElementById('timer-number');
    scoreEl        = document.getElementById('score-value');
    highScoreEl    = document.getElementById('high-score-value');
    levelEl        = document.getElementById('level-value');
    livesEl        = document.getElementById('lives-display');
    starsEl        = document.getElementById('stars-display');
    submitBtn      = document.getElementById('btn-submit');
    gameOverScreen = document.getElementById('game-over-screen');
    howToPlayModal = document.getElementById('how-to-play-modal');
  }

  function loadSaved() {
    const gs = Storage.getGameStats('vocabulary');
    if (highScoreEl) highScoreEl.textContent = gs.highScore || 0;
  }

  /* ============================================================
     GAME FLOW
     ============================================================ */
  function startGame() {
    state.phase        = 'playing';
    state.level        = 1;
    state.score        = 0;
    state.stars        = 0;
    state.lives        = MAX_LIVES;
    state.streak       = 0;
    state.bestStreak   = 0;
    state.totalCorrect = 0;
    state.totalWrong   = 0;
    state.sessionStart = Date.now();

    howToPlayModal?.classList.remove('open');
    document.getElementById('idle-overlay')?.classList.add('hidden');
    updateHUD();
    startRound();
  }

  function startRound() {
    clearTimer();
    state.words        = getRoundWords(state.level);
    state.correctOrder = [...state.words].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
    shuffleInPlace(state.words);

    renderWords();
    startTimer();
    updateHUD();
  }

  function getRoundWords(level) {
    let set;
    if (level <= 3)       set = WORD_SETS.easy;
    else if (level <= 7)  set = WORD_SETS.medium;
    else if (level <= 12) set = WORD_SETS.hard;
    else                  set = WORD_SETS.advanced;

    const idx = (level - 1) % set.length;
    return [...set[idx]];
  }

  function shuffleInPlace(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }

  /* ============================================================
     RENDER WORDS
     ============================================================ */
  function renderWords() {
    if (!wordsContainer) return;
    wordsContainer.innerHTML = '';

    state.words.forEach((word, idx) => {
      const tile = createWordTile(word, idx);
      wordsContainer.appendChild(tile);
    });
  }

  function createWordTile(word, idx) {
    const div = document.createElement('div');
    div.className        = 'vocab-word';
    div.draggable        = true;
    div.dataset.word     = word;
    div.dataset.idx      = idx;
    div.setAttribute('role',         'listitem');
    div.setAttribute('aria-label',   `${word} — drag to reorder`);
    div.setAttribute('tabindex',     '0');

    div.innerHTML = `
      <div class="vocab-word__handle" aria-hidden="true">⋮⋮</div>
      <div class="vocab-word__text">${word}</div>
      <button class="vocab-word__info-btn" data-word="${word}" aria-label="Show definition of ${word}" title="Definition">ℹ</button>
    `;

    // Drag events
    div.addEventListener('dragstart', onDragStart);
    div.addEventListener('dragover',  onDragOver);
    div.addEventListener('dragleave', onDragLeave);
    div.addEventListener('drop',      onDrop);
    div.addEventListener('dragend',   onDragEnd);

    // Touch events for mobile
    div.addEventListener('touchstart', onTouchStart, { passive: true });
    div.addEventListener('touchmove',  onTouchMove,  { passive: false });
    div.addEventListener('touchend',   onTouchEnd,   { passive: true });

    // Keyboard reorder
    div.addEventListener('keydown', e => onKeyReorder(e, div));

    // Info button
    div.querySelector('.vocab-word__info-btn').addEventListener('click', e => {
      e.stopPropagation();
      AudioManager.play('click');
      showDefinition(word, div);
    });

    return div;
  }

  /* ============================================================
     DRAG & DROP
     ============================================================ */
  let dragEl    = null;
  let dragOverEl= null;

  function onDragStart(e) {
    dragEl = e.currentTarget;
    dragEl.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', dragEl.dataset.idx);
    AudioManager.play('drag');
  }

  function onDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const target = e.currentTarget;
    if (target !== dragEl) {
      target.classList.add('drag-over');
      dragOverEl = target;
    }
  }

  function onDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
  }

  function onDrop(e) {
    e.preventDefault();
    const target = e.currentTarget;
    target.classList.remove('drag-over');
    if (dragEl && dragEl !== target) {
      swapWords(dragEl, target);
      AudioManager.play('drop');
    }
  }

  function onDragEnd() {
    dragEl?.classList.remove('dragging');
    wordsContainer?.querySelectorAll('.vocab-word').forEach(el => el.classList.remove('drag-over'));
    dragEl     = null;
    dragOverEl = null;
  }

  /* ── Touch drag ── */
  let touchSrc  = null;
  let touchClone= null;
  let touchOffX = 0, touchOffY = 0;

  function onTouchStart(e) {
    touchSrc  = e.currentTarget;
    const t   = e.touches[0];
    const rect= touchSrc.getBoundingClientRect();
    touchOffX = t.clientX - rect.left;
    touchOffY = t.clientY - rect.top;

    touchClone = touchSrc.cloneNode(true);
    touchClone.style.cssText = `
      position:fixed; opacity:0.85; pointer-events:none; z-index:9999;
      width:${rect.width}px; box-shadow:var(--shadow-xl);
      transform: scale(1.05) rotate(2deg);
      left:${t.clientX - touchOffX}px; top:${t.clientY - touchOffY}px;
    `;
    document.body.appendChild(touchClone);
    touchSrc.style.opacity = '0.4';
    AudioManager.play('drag');
  }

  function onTouchMove(e) {
    e.preventDefault();
    if (!touchClone) return;
    const t = e.touches[0];
    touchClone.style.left = `${t.clientX - touchOffX}px`;
    touchClone.style.top  = `${t.clientY - touchOffY}px`;

    const el = document.elementFromPoint(t.clientX, t.clientY);
    const target = el?.closest('.vocab-word');
    wordsContainer?.querySelectorAll('.vocab-word').forEach(w => w.classList.remove('drag-over'));
    if (target && target !== touchSrc) target.classList.add('drag-over');
  }

  function onTouchEnd(e) {
    if (!touchSrc || !touchClone) return;
    const t    = e.changedTouches[0];
    const el   = document.elementFromPoint(t.clientX, t.clientY);
    const target = el?.closest('.vocab-word');

    if (target && target !== touchSrc) {
      swapWords(touchSrc, target);
      AudioManager.play('drop');
    }

    touchClone.remove();
    touchSrc.style.opacity = '';
    wordsContainer?.querySelectorAll('.vocab-word').forEach(w => w.classList.remove('drag-over'));
    touchSrc  = null;
    touchClone= null;
  }

  /* ── Keyboard reorder ── */
  function onKeyReorder(e, tile) {
    const tiles = [...wordsContainer.querySelectorAll('.vocab-word')];
    const idx   = tiles.indexOf(tile);
    if (e.key === 'ArrowUp' && idx > 0) {
      e.preventDefault();
      wordsContainer.insertBefore(tile, tiles[idx - 1]);
      tile.focus();
      AudioManager.play('click');
      syncWordOrder();
    }
    if (e.key === 'ArrowDown' && idx < tiles.length - 1) {
      e.preventDefault();
      wordsContainer.insertBefore(tiles[idx + 1], tile);
      tile.focus();
      AudioManager.play('click');
      syncWordOrder();
    }
  }

  function swapWords(a, b) {
    const parent = wordsContainer;
    const aNext  = a.nextSibling;
    const bNext  = b.nextSibling;
    if (aNext === b) {
      parent.insertBefore(b, a);
    } else if (bNext === a) {
      parent.insertBefore(a, b);
    } else {
      if (aNext) parent.insertBefore(b, aNext);
      else parent.appendChild(b);
      if (bNext) parent.insertBefore(a, bNext);
      else parent.appendChild(a);
    }
    syncWordOrder();
  }

  function syncWordOrder() {
    const tiles = [...wordsContainer.querySelectorAll('.vocab-word')];
    state.words = tiles.map(t => t.dataset.word);
  }

  /* ============================================================
     DEFINITION TOOLTIP
     ============================================================ */
  const SIMPLE_DEFINITIONS = {
    Ambiguous:'Having more than one meaning', Benevolent:'Kind and generous', Concise:'Brief and clear',
    Diligent:'Hard-working', Eloquent:'Well-spoken', Frugal:'Careful with money',
    Genuine:'Real and authentic', Humble:'Not boastful', Jovial:'Cheerful and friendly',
    Lucid:'Clear and easy to understand', Magnify:'To make larger', Noble:'Having high moral qualities',
    Obscure:'Not well known', Precise:'Exact and accurate', Resilient:'Able to recover quickly',
    Serene:'Calm and peaceful', Tenacious:'Persistent and determined', Vibrant:'Full of energy',
    Wistful:'Thinking sadly about something wished for', Zealous:'Very enthusiastic',
    Sophisticated:'Highly developed or complex', Meticulous:'Very careful and precise',
    Extraordinary:'Very unusual or remarkable', Intellectual:'Relating to the mind or reasoning',
    Perseverance:'Continued effort despite difficulty', Comprehensive:'Complete, covering everything',
    Philosophical:'Relating to the study of fundamental questions', Conscientious:'Very careful and thorough',
  };

  function showDefinition(word, tile) {
    // Remove any existing definition
    document.querySelectorAll('.word-definition').forEach(el => el.remove());
    const def = SIMPLE_DEFINITIONS[word];
    if (!def) return;

    const tooltip = document.createElement('div');
    tooltip.className = 'word-definition';
    tooltip.innerHTML = `<div class="word-definition__word">${word}</div><div class="word-definition__meaning">${def}</div>`;
    tile.style.position = 'relative';
    tile.appendChild(tooltip);
    setTimeout(() => tooltip.remove(), 3000);
  }

  /* ============================================================
     TIMER
     ============================================================ */
  const RING_CIRC = 150.8;

  function startTimer() {
    state.countdown = ROUND_TIME;
    updateTimerDisplay(ROUND_TIME);

    state.timer = setInterval(() => {
      state.countdown--;
      updateTimerDisplay(state.countdown);
      AudioManager.play(state.countdown === 0 ? 'countdownFinal' : (state.countdown <= 5 ? 'countdown' : null));

      if (state.countdown <= 0) {
        clearTimer();
        onTimeUp();
      }
    }, 1000);
  }

  function updateTimerDisplay(remaining) {
    if (timerNum) timerNum.textContent = remaining;
    if (timerRing) {
      const pct    = remaining / ROUND_TIME;
      const offset = RING_CIRC * (1 - pct);
      timerRing.style.strokeDashoffset = offset;
      const cls = remaining <= 3 ? 'danger' : remaining <= 7 ? 'warning' : '';
      timerRing.className = cls;
      if (timerNum) timerNum.className = `countdown-ring__number ${cls}`;
    }
  }

  function clearTimer() {
    if (state.timer) { clearInterval(state.timer); state.timer = null; }
  }

  function onTimeUp() {
    state.lives--;
    state.streak = 0;
    state.totalWrong++;
    AudioManager.play('fail');
    App.showToast('⏰ Time\'s up!', `${state.lives} lives remaining`, 'error', 2000);
    highlightResult(false);
    updateHUD();
    if (state.lives <= 0) { setTimeout(endGame, 1500); return; }
    setTimeout(startRound, 2000);
  }

  /* ============================================================
     CHECK ANSWER
     ============================================================ */
  function checkAnswer() {
    if (state.phase !== 'playing') return;
    clearTimer();
    syncWordOrder();

    const isCorrect = state.words.every((w, i) => w === state.correctOrder[i]);

    if (isCorrect) {
      onCorrect();
    } else {
      onWrong();
    }
  }

  function onCorrect() {
    state.totalCorrect++;
    state.streak++;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;

    const starsGained = 1 + Math.floor(state.countdown / 5); // more stars for speed
    const scorePts    = 50 * state.level + state.countdown * 5;

    state.stars += starsGained;
    state.score += scorePts;

    highlightResult(true);
    AudioManager.play('reward');
    App.showMotivationalMessage(App.getMotivationalMessage());
    App.showRewardPopup({ icon: '⭐', title: 'Correct!', amount: `+${starsGained} ⭐`, label: `+${scorePts} Score` });

    updateHUD();
    AchievementManager.checkAll();
    if (state.streak === 3)  AchievementManager.unlock('streak_3');
    if (state.streak === 10) AchievementManager.unlock('streak_10');

    state.level++;

    // Show antonym card between rounds
    showAntonymCard(() => {
      if (state.phase === 'playing') startRound();
    });
  }

  function onWrong() {
    state.lives--;
    state.streak  = 0;
    state.totalWrong++;

    highlightResult(false);
    showCorrectOrder();
    AudioManager.play('fail');

    updateHUD();
    if (state.lives <= 0) { setTimeout(endGame, 2000); return; }
    setTimeout(startRound, 2000);
  }

  function highlightResult(correct) {
    wordsContainer?.querySelectorAll('.vocab-word').forEach(tile => {
      tile.classList.add(correct ? 'correct' : 'wrong');
    });
  }

  function showCorrectOrder() {
    if (!wordsContainer) return;
    // Sort tiles to correct order visually
    const tiles = [...wordsContainer.querySelectorAll('.vocab-word')];
    state.correctOrder.forEach((word, idx) => {
      const tile = tiles.find(t => t.dataset.word === word);
      if (tile) wordsContainer.appendChild(tile);
    });
  }

  /* ============================================================
     ANTONYM CARD
     ============================================================ */
  function showAntonymCard(callback) {
    const reveal = document.getElementById('antonym-reveal');
    if (!reveal) { callback?.(); return; }

    const pair = ANTONYM_PAIRS[state.antonymIdx % ANTONYM_PAIRS.length];
    state.antonymIdx++;

    const wordA = reveal.querySelector('.antonym-pair__word--a');
    const wordB = reveal.querySelector('.antonym-pair__word--b');
    if (wordA) wordA.textContent = pair[0];
    if (wordB) wordB.textContent = pair[1];

    reveal.classList.add('show');

    // Auto-dismiss after 2.5 seconds
    const dismiss = () => {
      reveal.classList.remove('show');
      callback?.();
    };

    reveal.querySelector('[data-antonym-continue]')?.addEventListener('click', dismiss, { once: true });
    setTimeout(dismiss, 2500);
  }

  /* ============================================================
     END GAME
     ============================================================ */
  function endGame() {
    state.phase = 'gameover';
    clearTimer();

    const playTime = Math.round((Date.now() - state.sessionStart) / 1000);
    const accuracy = (state.totalCorrect + state.totalWrong) > 0
      ? Math.round((state.totalCorrect / (state.totalCorrect + state.totalWrong)) * 100)
      : 0;

    const saved = Storage.updateGameStats('vocabulary', {
      score:   state.score,
      level:   state.level,
      streak:  state.bestStreak,
      stars:   state.stars,
      correct: state.totalCorrect,
      wrong:   state.totalWrong,
      lost:    true,
    });

    Storage.profile.addReward('stars', state.stars);
    Storage.profile.addXP(Math.round(state.score / 8));
    Storage.statistics.recordGame('vocabulary', { score: state.score, won: false, playTimeSeconds: playTime });
    Storage.history.addGame('Vocabulary Trainer', state.score);
    // Daily challenge tracking
    try { Storage.challenges.completeTask('vocabulary'); } catch(e) {}
    AchievementManager.checkAll();

    const set = (id, v) => { const el=document.getElementById(id); if(el) el.textContent=v; };
    set('go-score',      state.score);
    set('go-high-score', saved.highScore);
    set('go-stars',      state.stars);
    set('go-accuracy',   accuracy + '%');
    set('go-streak',     state.bestStreak);
    set('go-level',      state.level - 1);

    const isHigh = state.score >= (saved.highScore || 0) && state.score > 0;
    document.getElementById('go-high-score-banner')?.classList.toggle('hidden', !isHigh);

    if (isHigh) { App.launchConfetti(3000); AudioManager.play('newHighScore'); }
    else AudioManager.play('gameOver');

    gameOverScreen?.classList.add('show');
    if (highScoreEl) highScoreEl.textContent = saved.highScore;
  }

  /* ============================================================
     HUD
     ============================================================ */
  function updateHUD() {
    if (scoreEl)  scoreEl.textContent  = state.score;
    if (levelEl)  levelEl.textContent  = state.level;
    if (starsEl)  starsEl.textContent  = `⭐ ${state.stars}`;
    renderLives();
  }

  function renderLives() {
    if (!livesEl) return;
    livesEl.innerHTML = Array.from({length:MAX_LIVES}, (_,i) =>
      `<span class="life-heart ${i>=state.lives?'lost':''}" aria-hidden="true">❤️</span>`
    ).join('');
  }

  /* ============================================================
     EVENTS
     ============================================================ */
  function bindEvents() {
    document.getElementById('btn-start')?.addEventListener('click', () => {
      AudioManager.play('click');
      const skip = localStorage.getItem('bt-vocab-skip-intro');
      if (skip) startGame(); else howToPlayModal?.classList.add('open');
    });

    document.getElementById('btn-modal-start')?.addEventListener('click', () => {
      howToPlayModal?.classList.remove('open'); startGame();
    });
    document.getElementById('btn-modal-later')?.addEventListener('click', () => howToPlayModal?.classList.remove('open'));
    document.getElementById('btn-modal-never')?.addEventListener('click', () => {
      localStorage.setItem('bt-vocab-skip-intro','1');
      howToPlayModal?.classList.remove('open'); startGame();
    });

    submitBtn?.addEventListener('click', () => { AudioManager.play('click'); checkAnswer(); });

    document.getElementById('btn-pause')?.addEventListener('click', togglePause);
    document.getElementById('btn-restart')?.addEventListener('click', () => {
      if (confirm('Restart?')) { clearTimer(); startGame(); }
    });

    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      gameOverScreen?.classList.remove('show'); startGame();
    });
    document.getElementById('btn-home')?.addEventListener('click', () => window.location.href='../index.html');
    document.getElementById('btn-stats')?.addEventListener('click', () => window.location.href='../profile/index.html');

    document.querySelectorAll('[data-theme-toggle]').forEach(b => b.addEventListener('click', () => ThemeManager.toggle()));
    document.getElementById('btn-music')?.addEventListener('click', () => { const p=AudioManager.getPrefs(); AudioManager.toggleMusic(!p.musicEnabled); });
    document.getElementById('btn-sfx')?.addEventListener('click',   () => { const p=AudioManager.getPrefs(); AudioManager.toggleFx(!p.effectsEnabled); });
    document.getElementById('btn-fullscreen')?.addEventListener('click', () => App.toggleFullscreen());

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') togglePause();
      if (e.key === 'Enter' && state.phase === 'playing' && e.target.tagName !== 'INPUT') checkAnswer();
    });
  }

  function togglePause() {
    if (state.phase === 'playing') {
      state.phase = 'paused';
      clearTimer();
      document.getElementById('pause-overlay')?.classList.add('show');
    } else if (state.phase === 'paused') {
      state.phase = 'playing';
      startTimer();
      document.getElementById('pause-overlay')?.classList.remove('show');
    }
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', () => {
  VocabGame.init();
  if (!localStorage.getItem('bt-vocab-skip-intro')) {
    document.getElementById('how-to-play-modal')?.classList.add('open');
  }
});
