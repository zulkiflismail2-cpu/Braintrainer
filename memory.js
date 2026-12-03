/**
 * Brain Trainer — memory.js
 * Complete Memory Trainer game logic.
 * 5×5 grid, fixed size. Only pattern complexity increases.
 * 10-second display, 5 lives, Brain Points reward.
 */

const MemoryGame = (() => {

  /* ── Constants ── */
  const GRID_ROWS    = 5;
  const GRID_COLS    = 5;
  const TOTAL_CELLS  = GRID_ROWS * GRID_COLS;
  const SHOW_TIME    = 10;   // seconds to display pattern
  const REPLAY_TIME  = 5;    // seconds to re-show after wrong
  const MAX_LIVES    = 5;

  /* ── State ── */
  let state = {
    phase:       'idle',  // idle | showing | selecting | result | gameover
    level:       1,
    score:       0,
    lives:       MAX_LIVES,
    streak:      0,
    bestStreak:  0,
    pattern:     [],      // indices of highlighted cells
    selected:    [],      // indices player has clicked
    timer:       null,
    countdown:   0,
    sessionStart:Date.now(),
    gamesWon:    0,
    gamesLost:   0,
    correctThisGame: 0,
    wrongThisGame:   0,
    brainPoints: 0,
  };

  /* ── DOM refs ── */
  let grid, cells, countdownEl, countdownRing, countdownNum,
      scoreEl, highScoreEl, levelEl, livesEl, statusMsg,
      btnStart, btnPause, btnRestart,
      gameOverScreen, howToPlayModal;

  let pausedPhase = null;

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    cacheDOM();
    loadSavedData();
    buildGrid();
    bindEvents();
    updateHUD();
  }

  function cacheDOM() {
    grid           = document.getElementById('memory-grid');
    countdownEl    = document.getElementById('countdown-ring');
    countdownRing  = document.getElementById('countdown-fill');
    countdownNum   = document.getElementById('countdown-number');
    scoreEl        = document.getElementById('score-value');
    highScoreEl    = document.getElementById('high-score-value');
    levelEl        = document.getElementById('level-value');
    livesEl        = document.getElementById('lives-display');
    statusMsg      = document.getElementById('status-message');
    btnStart       = document.getElementById('btn-start');
    btnPause       = document.getElementById('btn-pause');
    btnRestart     = document.getElementById('btn-restart');
    gameOverScreen = document.getElementById('game-over-screen');
    howToPlayModal = document.getElementById('how-to-play-modal');
  }

  function loadSavedData() {
    const saved = Storage.getGameStats('memory');
    if (highScoreEl) highScoreEl.textContent = saved.highScore;
    const idleHs = document.getElementById('idle-high-score-value');
    if (idleHs) idleHs.textContent = saved.highScore || 0;
  }

  /* ============================================================
     GRID
     ============================================================ */
  function buildGrid() {
    if (!grid) return;
    grid.innerHTML = '';
    cells = [];

    for (let i = 0; i < TOTAL_CELLS; i++) {
      const cell = document.createElement('button');
      cell.className     = 'memory-cell';
      cell.dataset.index = i;
      cell.setAttribute('aria-label', `Cell ${i + 1}`);
      cell.setAttribute('aria-pressed', 'false');
      cell.setAttribute('tabindex', '-1');
      cell.addEventListener('click', () => onCellClick(i));
      cell.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onCellClick(i); }
        handleKeyNav(e, i);
      });
      grid.appendChild(cell);
      cells.push(cell);
    }
  }

  function handleKeyNav(e, idx) {
    const moves = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: GRID_COLS, ArrowUp: -GRID_COLS };
    const delta = moves[e.key];
    if (!delta) return;
    e.preventDefault();
    const next = idx + delta;
    if (next >= 0 && next < TOTAL_CELLS) cells[next].focus();
  }

  /* ============================================================
     GAME FLOW
     ============================================================ */
  function startGame() {
    state.phase       = 'showing';
    state.level       = 1;
    state.score       = 0;
    state.lives       = MAX_LIVES;
    state.streak      = 0;
    state.brainPoints = 0;
    state.gamesWon    = 0;
    state.gamesLost   = 0;
    state.correctThisGame = 0;
    state.wrongThisGame   = 0;
    state.sessionStart    = Date.now();

    clearAllCells();
    updateHUD();
    if (howToPlayModal) howToPlayModal.classList.remove('open');
    startRound();
  }

  function startRound() {
    state.phase    = 'showing';
    state.selected = [];
    state.pattern  = generatePattern(state.level);

    clearAllCells();
    showPattern();
    updateHUD();
    setStatusMsg('👀 Watch the pattern carefully!', 'info');
    startCountdown(SHOW_TIME, onShowTimeEnd);

    // Enable keyboard on cells for accessibility
    cells.forEach((c, i) => {
      c.setAttribute('tabindex', state.phase === 'selecting' ? '0' : '-1');
      c.classList.add('disabled');
    });
  }

  function generatePattern(level) {
    // Level 1 → 2 cells, level 2 → 3 cells, etc. Max = TOTAL_CELLS - 5
    const count = Math.min(2 + (level - 1), TOTAL_CELLS - 5);
    const indices = [];
    while (indices.length < count) {
      const idx = Math.floor(Math.random() * TOTAL_CELLS);
      if (!indices.includes(idx)) indices.push(idx);
    }
    return indices;
  }

  function showPattern() {
    state.pattern.forEach(idx => {
      cells[idx].classList.add('highlighted');
      cells[idx].setAttribute('aria-pressed', 'true');
    });
  }

  function onShowTimeEnd() {
    hidePattern();
    state.phase = 'selecting';
    setStatusMsg('🤔 Now click the highlighted boxes!', 'prompt');
    cells.forEach(c => {
      c.classList.remove('disabled');
      c.setAttribute('tabindex', '0');
    });
    clearCountdown();
  }

  function hidePattern() {
    cells.forEach(c => {
      c.classList.remove('highlighted');
      c.setAttribute('aria-pressed', 'false');
    });
  }

  /* ── Cell Click ── */
  function onCellClick(idx) {
    if (state.phase !== 'selecting') return;
    if (state.selected.includes(idx)) {
      // Deselect
      state.selected = state.selected.filter(i => i !== idx);
      cells[idx].classList.remove('selected');
      cells[idx].setAttribute('aria-pressed', 'false');
      AudioManager.play('click');
      return;
    }

    state.selected.push(idx);
    cells[idx].classList.add('selected');
    cells[idx].setAttribute('aria-pressed', 'true');
    AudioManager.play('click');

    // Auto-submit when enough cells selected
    if (state.selected.length === state.pattern.length) {
      setTimeout(checkAnswer, 200);
    }
  }

  /* ── Check Answer ── */
  function checkAnswer() {
    if (state.phase !== 'selecting') return;
    state.phase = 'result';
    cells.forEach(c => c.classList.add('disabled'));

    const isCorrect = arraysMatch(state.selected, state.pattern);

    if (isCorrect) {
      onCorrect();
    } else {
      onWrong();
    }
  }

  /* ── Correct ── */
  function onCorrect() {
    state.correctThisGame++;
    state.streak++;
    if (state.streak > state.bestStreak) state.bestStreak = state.streak;

    const bp    = 10 + state.level * 5 + (state.streak > 2 ? state.streak * 2 : 0);
    state.score       += bp * state.level;
    state.brainPoints += bp;

    cells.forEach((c, i) => {
      if (state.pattern.includes(i)) {
        c.classList.remove('highlighted', 'selected');
        c.classList.add('correct');
      }
    });

    if (state.streak >= 3) {
      setStatusMsg(`🔥 ${state.streak} Streak! +${bp} Brain Points!`, 'success');
    } else {
      setStatusMsg(`✅ ${App.getMotivationalMessage()}  +${bp} Brain Points!`, 'success');
    }

    AudioManager.play('success');
    updateHUD();

    // Score bump animation
    if (scoreEl) {
      scoreEl.classList.remove('bump');
      void scoreEl.offsetWidth;
      scoreEl.classList.add('bump');
    }

    // Check achievements
    AchievementManager.checkAll();
    if (state.streak === 3)  AchievementManager.unlock('streak_3');
    if (state.streak === 10) AchievementManager.unlock('streak_10');
    if (state.streak === 25) AchievementManager.unlock('streak_25');

    setTimeout(() => {
      state.level++;
      startRound();
    }, 1000);
  }

  /* ── Wrong ── */
  function onWrong() {
    state.wrongThisGame++;
    state.lives--;
    state.streak = 0;

    // Highlight wrong cells
    state.selected.forEach(idx => {
      const isInPattern = state.pattern.includes(idx);
      cells[idx].classList.remove('selected');
      cells[idx].classList.add(isInPattern ? 'correct' : 'wrong');
    });

    // Show missed pattern cells
    state.pattern.forEach(idx => {
      if (!state.selected.includes(idx)) {
        cells[idx].classList.add('show-correct');
      }
    });

    AudioManager.play('fail');
    updateHUD();

    // Life lost animation
    const heartEls = livesEl?.querySelectorAll('.life-heart');
    if (heartEls && state.lives < heartEls.length) {
      heartEls[state.lives].classList.add('lost');
    }

    if (state.lives <= 0) {
      setStatusMsg('💔 Out of lives!', 'error');
      setTimeout(endGame, 1800);
      return;
    }

    setStatusMsg(`❌ Wrong! Watch the pattern again… (${state.lives} lives left)`, 'error');

    // Re-show pattern briefly
    setTimeout(() => {
      clearAllCells();
      showPattern();
      setTimeout(() => {
        hidePattern();
        state.phase = 'selecting';
        setStatusMsg('🤔 Try again — click the correct boxes!', 'prompt');
        cells.forEach(c => {
          c.classList.remove('disabled');
          c.setAttribute('tabindex', '0');
        });
        state.selected = [];
      }, REPLAY_TIME * 1000);
    }, 1000);
  }

  /* ── End Game ── */
  function endGame() {
    state.phase = 'gameover';
    clearCountdown();
    cells.forEach(c => c.classList.add('disabled'));

    const accuracy = state.correctThisGame + state.wrongThisGame > 0
      ? Math.round((state.correctThisGame / (state.correctThisGame + state.wrongThisGame)) * 100)
      : 0;

    const playTime = Math.round((Date.now() - state.sessionStart) / 1000);

    // Save to LocalStorage
    const saved = Storage.updateGameStats('memory', {
      score:   state.score,
      level:   state.level,
      streak:  state.bestStreak,
      correct: state.correctThisGame,
      wrong:   state.wrongThisGame,
      won:     false,
      lost:    true,
    });

    Storage.profile.addReward('brainPoints', state.brainPoints);
    Storage.profile.addXP(Math.round(state.score / 10));
    Storage.statistics.recordGame('memory', { score: state.score, won: state.gamesWon > 0, playTimeSeconds: playTime });
    Storage.history.addGame('Memory Trainer', state.score);
    // Daily challenge tracking
    try { Storage.challenges.completeTask('memory'); } catch(e) {}
    AchievementManager.checkAll();

    // Check new high score
    const isHighScore = state.score > 0 && state.score >= (saved.highScore || 0);

    // Populate game over screen
    const populate = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    populate('go-score',       state.score);
    populate('go-high-score',  saved.highScore);
    populate('go-bp',          state.brainPoints);
    populate('go-accuracy',    accuracy + '%');
    populate('go-streak',      state.bestStreak);
    populate('go-level',       state.level - 1);

    const hsEl = document.getElementById('go-high-score-banner');
    if (hsEl) hsEl.classList.toggle('hidden', !isHighScore);

    if (isHighScore) {
      App.launchConfetti(3000);
      AudioManager.play('newHighScore');
    } else {
      AudioManager.play('gameOver');
    }

    if (gameOverScreen) gameOverScreen.classList.add('show');
    if (highScoreEl) highScoreEl.textContent = saved.highScore;
    const idleHs = document.getElementById('idle-high-score-value');
    if (idleHs) idleHs.textContent = saved.highScore;
  }

  /* ============================================================
     HUD
     ============================================================ */
  function updateHUD() {
    if (scoreEl)     scoreEl.textContent     = state.score;
    if (levelEl)     levelEl.textContent     = state.level;
    if (livesEl)     renderLives();
    updateStreak();
  }

  function renderLives() {
    if (!livesEl) return;
    livesEl.innerHTML = Array.from({ length: MAX_LIVES }, (_, i) => `
      <span class="life-heart ${i >= state.lives ? 'lost' : ''}" aria-hidden="true">❤️</span>
    `).join('');
    livesEl.setAttribute('aria-label', `${state.lives} of ${MAX_LIVES} lives remaining`);
  }

  function updateStreak() {
    const el = document.getElementById('streak-display');
    if (!el) return;
    if (state.streak >= 2) {
      el.textContent = `🔥 ${state.streak}`;
      el.style.display = 'inline-flex';
    } else {
      el.style.display = 'none';
    }
  }

  function setStatusMsg(text, type = 'info') {
    if (!statusMsg) return;
    statusMsg.textContent = text;
    statusMsg.className   = `memory-status__text status--${type}`;
    statusMsg.setAttribute('role', 'status');
  }

  /* ============================================================
     COUNTDOWN RING
     ============================================================ */
  const RING_CIRCUMFERENCE = 150.8; // 2π × 24

  function startCountdown(seconds, onEnd) {
    clearCountdown();
    state.countdown = seconds;
    updateRing(seconds, seconds);

    state.timer = setInterval(() => {
      state.countdown--;
      updateRing(state.countdown, seconds);
      AudioManager.play(state.countdown === 0 ? 'countdownFinal' : 'countdown');

      if (state.countdown <= 0) {
        clearCountdown();
        onEnd?.();
      }
    }, 1000);
  }

  function updateRing(remaining, total) {
    if (!countdownNum || !countdownRing) return;
    countdownNum.textContent = remaining;

    const pct    = remaining / total;
    const offset = RING_CIRCUMFERENCE * (1 - pct);
    countdownRing.style.strokeDashoffset = offset;

    const cls = remaining <= 3 ? 'danger' : remaining <= 6 ? 'warning' : '';
    countdownRing.className = cls;
    countdownNum.className  = `countdown-ring__number ${cls}`;
  }

  function clearCountdown() {
    if (state.timer) { clearInterval(state.timer); state.timer = null; }
  }

  /* ============================================================
     HELPERS
     ============================================================ */
  function clearAllCells() {
    cells?.forEach(c => {
      c.className = 'memory-cell';
      c.setAttribute('aria-pressed', 'false');
      c.setAttribute('tabindex', '-1');
    });
  }

  function arraysMatch(a, b) {
    if (a.length !== b.length) return false;
    return [...a].sort((x,y)=>x-y).every((v,i) => v === [...b].sort((x,y)=>x-y)[i]);
  }

  /* ============================================================
     EVENTS
     ============================================================ */
  function bindEvents() {
    // Start
    btnStart?.addEventListener('click', () => {
      AudioManager.play('click');
      const pref = Storage.settings.get();
      const neverShow = localStorage.getItem('bt-memory-skip-intro');
      if (neverShow) {
        startGame();
      } else if (howToPlayModal) {
        howToPlayModal.classList.add('open');
      } else {
        startGame();
      }
    });

    // Modal buttons
    document.getElementById('btn-modal-start')?.addEventListener('click', () => {
      AudioManager.play('click');
      startGame();
    });

    document.getElementById('btn-modal-later')?.addEventListener('click', () => {
      howToPlayModal?.classList.remove('open');
    });

    document.getElementById('btn-modal-never')?.addEventListener('click', () => {
      localStorage.setItem('bt-memory-skip-intro', '1');
      howToPlayModal?.classList.remove('open');
      startGame();
    });

    // Pause
    btnPause?.addEventListener('click', () => {
      AudioManager.play('click');
      togglePause();
    });

    // Restart
    btnRestart?.addEventListener('click', () => {
      AudioManager.play('click');
      if (confirm('Restart the game? Your current progress will be lost.')) startGame();
    });

    // Game over buttons
    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      AudioManager.play('click');
      gameOverScreen?.classList.remove('show');
      startGame();
    });

    document.getElementById('btn-home')?.addEventListener('click', () => {
      window.location.href = '../index.html';
    });

    document.getElementById('btn-stats')?.addEventListener('click', () => {
      window.location.href = '../profile/index.html';
    });

    // Fullscreen
    document.getElementById('btn-fullscreen')?.addEventListener('click', () => {
      App.toggleFullscreen(document.documentElement);
    });

    // Theme toggle
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.addEventListener('click', () => ThemeManager.toggle());
    });

    // Music toggle
    document.getElementById('btn-music')?.addEventListener('click', (e) => {
      const prefs = AudioManager.getPrefs();
      AudioManager.toggleMusic(!prefs.musicEnabled);
      e.currentTarget.classList.toggle('active', !prefs.musicEnabled);
    });

    // SFX toggle
    document.getElementById('btn-sfx')?.addEventListener('click', (e) => {
      const prefs = AudioManager.getPrefs();
      AudioManager.toggleFx(!prefs.effectsEnabled);
      e.currentTarget.classList.toggle('active', !prefs.effectsEnabled);
    });

    // Submit button (if present)
    document.getElementById('btn-submit')?.addEventListener('click', () => {
      if (state.phase === 'selecting' && state.selected.length > 0) checkAnswer();
    });

    // Keyboard: Space = start/pause, Escape = pause
    document.addEventListener('keydown', e => {
      if (e.target.classList.contains('memory-cell')) return;
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (state.phase === 'idle' || state.phase === 'gameover') { btnStart?.click(); }
        else togglePause();
      }
      if (e.key === 'Escape' && state.phase !== 'idle' && state.phase !== 'gameover') {
        togglePause();
      }
      if (e.key === 'Enter' && state.phase === 'selecting' && state.selected.length > 0) {
        checkAnswer();
      }
    });
  }

  function togglePause() {
    const pauseOverlay = document.getElementById('pause-overlay');
    if (state.phase === 'paused') {
      state.phase = pausedPhase;
      pauseOverlay?.classList.remove('show');
      if (state.phase === 'showing') startCountdown(state.countdown, onShowTimeEnd);
      btnPause && (btnPause.textContent = '⏸');
    } else if (state.phase !== 'idle' && state.phase !== 'gameover') {
      pausedPhase = state.phase;
      state.phase = 'paused';
      clearCountdown();
      pauseOverlay?.classList.add('show');
      btnPause && (btnPause.textContent = '▶');
    }
  }

  /* ── Public API ── */
  return { init };
})();

// Auto-init
document.addEventListener('DOMContentLoaded', () => {
  MemoryGame.init();
  // Check if how-to-play should be shown
  if (!localStorage.getItem('bt-memory-skip-intro')) {
    const modal = document.getElementById('how-to-play-modal');
    if (modal) modal.classList.add('open');
  }
});
