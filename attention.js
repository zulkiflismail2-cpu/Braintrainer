/**
 * Brain Trainer — attention.js
 * Attention Trainer: switch railway tracks to guide trains to the correct station.
 * Canvas-based. Arrow keys + mouse click to switch tracks. Up to 4 routes.
 */

const AttentionGame = (() => {

  /* ── Constants ── */
  const MAX_LIVES    = 5;
  const CANVAS_W     = 800;
  const CANVAS_H     = 500;
  const STATION_SIZE = 50;
  const TRACK_W      = 8;
  const TRAIN_SIZE   = 36;

  /* ── Level configs ── */
  function levelCfg(level) {
    const routes = Math.min(2 + Math.floor((level - 1) / 3), 4);
    const speed  = Math.min(80 + level * 12, 280); // px/s
    return { routes, speed };
  }

  /* ── Colors ── */
  const PALETTE = {
    track:        '#4B5563',
    trackLight:   '#6B7280',
    trainBody:    '#F59E0B',
    trainWindow:  '#1E40AF',
    stationActive:'#10B981',
    stationWrong: '#F43F5E',
    stationNeutral:'#374151',
    switchOn:     '#A855F7',
    switchOff:    '#374151',
    grass:        '#064E3B',
    darkGrass:    '#065F46',
  };

  /* ── State ── */
  let state = {
    phase:        'idle',
    level:        1,
    score:        0,
    energy:       0,
    lives:        MAX_LIVES,
    streak:       0,
    bestStreak:   0,
    totalCorrect: 0,
    totalWrong:   0,
    sessionStart: Date.now(),
    selectedRoute:0,     // which route the switch is pointing to (0 = straight/down)
    train:        null,
    junctionY:    0,     // y-coordinate of junction
    animFrame:    null,
    lastTime:     0,
    routes:       2,     // current number of routes
    targetRoute:  0,     // which route the train should take
    pendingFeedback: false,
  };

  let canvas, ctx, scoreEl, highScoreEl, levelEl, livesEl, energyBarEl,
      gameOverScreen, howToPlayModal;

  /* ============================================================
     INIT
     ============================================================ */
  function init() {
    canvas = document.getElementById('train-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    scoreEl       = document.getElementById('score-value');
    highScoreEl   = document.getElementById('high-score-value');
    levelEl       = document.getElementById('level-value');
    livesEl       = document.getElementById('lives-display');
    energyBarEl   = document.getElementById('energy-bar-fill');
    gameOverScreen= document.getElementById('game-over-screen');
    howToPlayModal= document.getElementById('how-to-play-modal');

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const gs = Storage.getGameStats('attention');
    if (highScoreEl) highScoreEl.textContent = gs.highScore || 0;

    bindEvents();
    drawIdle();
  }

  function resizeCanvas() {
    if (!canvas) return;
    const wrapper = canvas.parentElement;
    const W = wrapper?.clientWidth  || window.innerWidth;
    const H = wrapper?.clientHeight || window.innerHeight * 0.6;
    canvas.width  = W;
    canvas.height = H;
  }

  /* ============================================================
     DRAWING
     ============================================================ */

  function drawIdle() {
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    drawBackground(W, H);
    // Draw a static track preview
    drawVerticalTrack(W/2, 0, H/2, W, H);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'white';
    ctx.font = `bold ${Math.min(36, W*0.06)}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🚂 Attention Trainer', W/2, H/2 - 30);
    ctx.font = `${Math.min(18, W*0.03)}px Inter, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('Press Start to begin routing trains', W/2, H/2 + 20);
  }

  function drawGame() {
    if (!ctx || state.phase === 'idle') return;
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    drawBackground(W, H);
    drawTracks(W, H);
    drawStations(W, H);
    drawSwitch(W, H);
    if (state.train) drawTrain(W, H);
    if (state.pendingFeedback) drawFeedback(W, H);
  }

  function drawBackground(W, H) {
    // Sky/grass gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0A1A0A');
    grad.addColorStop(1, '#0D2A0D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Decorative grass patches
    ctx.fillStyle = PALETTE.darkGrass;
    for (let i = 0; i < 20; i++) {
      const gx = (i * 137.5) % W;
      const gy = 20 + (i * 73.1) % (H - 40);
      const gs = 12 + (i * 17) % 20;
      ctx.beginPath();
      ctx.arc(gx, gy, gs, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function getJunctionY(H) { return H * 0.45; }

  function drawVerticalTrack(cx, fromY, toY, W, H) {
    ctx.strokeStyle = PALETTE.track;
    ctx.lineWidth   = TRACK_W;
    ctx.lineCap     = 'round';
    // Rails
    ctx.beginPath();
    ctx.moveTo(cx - 10, fromY);
    ctx.lineTo(cx - 10, toY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 10, fromY);
    ctx.lineTo(cx + 10, toY);
    ctx.stroke();
    // Sleepers
    ctx.strokeStyle = PALETTE.trackLight;
    ctx.lineWidth   = 3;
    for (let y = fromY + 20; y < toY; y += 28) {
      ctx.beginPath();
      ctx.moveTo(cx - 16, y);
      ctx.lineTo(cx + 16, y);
      ctx.stroke();
    }
  }

  function drawHorizontalTrack(fromX, toX, y) {
    ctx.strokeStyle = PALETTE.track;
    ctx.lineWidth   = TRACK_W;
    ctx.beginPath();
    ctx.moveTo(fromX, y - 10);
    ctx.lineTo(toX,   y - 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(fromX, y + 10);
    ctx.lineTo(toX,   y + 10);
    ctx.stroke();
    ctx.strokeStyle = PALETTE.trackLight;
    ctx.lineWidth   = 3;
    for (let x = Math.min(fromX, toX) + 20; x < Math.max(fromX, toX); x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, y - 16);
      ctx.lineTo(x, y + 16);
      ctx.stroke();
    }
  }

  function drawTracks(W, H) {
    const jY  = getJunctionY(H);
    const cx  = W / 2;

    // Incoming track (top → junction)
    drawVerticalTrack(cx, 0, jY, W, H);

    // Outgoing routes below junction
    const cfg = levelCfg(state.level);
    const routes = cfg.routes;

    if (routes === 2) {
      // Straight down + right
      drawVerticalTrack(cx, jY, H, W, H);
      drawHorizontalTrack(cx, W - 40, jY);
    } else if (routes === 3) {
      drawVerticalTrack(cx, jY, H, W, H);
      drawHorizontalTrack(cx, W - 40, jY);
      drawHorizontalTrack(40, cx, jY);
    } else if (routes === 4) {
      drawVerticalTrack(cx, jY, H, W, H);
      drawHorizontalTrack(cx, W - 40, jY);
      drawHorizontalTrack(40, cx, jY);
      // Diagonal up-right
      ctx.strokeStyle = PALETTE.track;
      ctx.lineWidth   = TRACK_W;
      ctx.beginPath();
      ctx.moveTo(cx, jY);
      ctx.lineTo(W - 40, 40);
      ctx.stroke();
    }
  }

  function drawStations(W, H) {
    const jY  = getJunctionY(H);
    const cx  = W / 2;
    const cfg = levelCfg(state.level);
    const routes = cfg.routes;

    const positions = getRouteEndPoints(W, H, routes, cx, jY);

    positions.forEach((pos, idx) => {
      const isTarget  = idx === state.targetRoute;
      const isSelected= idx === state.selectedRoute;
      const color = isTarget ? PALETTE.stationActive : PALETTE.stationNeutral;

      ctx.fillStyle   = color;
      ctx.strokeStyle = isSelected ? PALETTE.switchOn : 'rgba(255,255,255,0.2)';
      ctx.lineWidth   = isSelected ? 3 : 1;
      ctx.beginPath();
      ctx.roundRect(pos.x - 25, pos.y - 20, 50, 40, 8);
      ctx.fill();
      ctx.stroke();

      // Label
      ctx.fillStyle    = 'white';
      ctx.font         = `bold 16px Nunito, sans-serif`;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isTarget ? '✓' : String.fromCharCode(65 + idx), pos.x, pos.y);

      // Route label
      ctx.font      = '11px Inter, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillText(`Route ${idx + 1}`, pos.x, pos.y + 30);
    });
  }

  function getRouteEndPoints(W, H, routes, cx, jY) {
    const pts = [];
    if (routes >= 2) { pts.push({ x: cx,      y: H - 40 }); pts.push({ x: W - 40, y: jY }); }
    if (routes >= 3)   pts.push({ x: 40,       y: jY });
    if (routes >= 4)   pts.push({ x: W - 40,   y: 40 });
    return pts;
  }

  function drawSwitch(W, H) {
    const jY = getJunctionY(H);
    const cx = W / 2;

    // Junction circle
    ctx.fillStyle   = PALETTE.switchOn;
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth   = 3;
    ctx.beginPath();
    ctx.arc(cx, jY, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Arrow indicating selected route
    ctx.fillStyle = 'white';
    ctx.font      = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⇕', cx, jY);
  }

  function drawTrain(W, H) {
    const t   = state.train;
    const jY  = getJunctionY(H);
    const cx  = W / 2;

    // Train position
    const tx = t.x;
    const ty = t.y;

    // Body
    ctx.fillStyle   = PALETTE.trainBody;
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth   = 2;
    ctx.beginPath();
    ctx.roundRect(tx - TRAIN_SIZE/2, ty - TRAIN_SIZE/2, TRAIN_SIZE, TRAIN_SIZE * 1.2, 6);
    ctx.fill();
    ctx.stroke();

    // Window
    ctx.fillStyle = PALETTE.trainWindow;
    ctx.beginPath();
    ctx.roundRect(tx - 8, ty - 10, 16, 12, 3);
    ctx.fill();

    // Emoji 🚂
    ctx.font = `${TRAIN_SIZE * 0.9}px sans-serif`;
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🚂', tx, ty);
  }

  function drawFeedback(W, H) {
    if (!state.feedbackData) return;
    const { correct, x, y } = state.feedbackData;
    ctx.font = '32px sans-serif';
    ctx.textAlign    = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(correct ? '✅' : '❌', x || W/2, y || H/2);
  }

  /* ============================================================
     GAME FLOW
     ============================================================ */
  function startGame() {
    state.phase       = 'playing';
    state.level       = 1;
    state.score       = 0;
    state.energy      = 0;
    state.lives       = MAX_LIVES;
    state.streak      = 0;
    state.bestStreak  = 0;
    state.totalCorrect= 0;
    state.totalWrong  = 0;
    state.sessionStart= Date.now();

    howToPlayModal?.classList.remove('open');
    document.getElementById('idle-overlay')?.classList.add('hidden');

    updateHUD();
    spawnTrain();
    state.lastTime = 0;
    state.animFrame = requestAnimationFrame(loop);
  }

  function spawnTrain() {
    const cfg    = levelCfg(state.level);
    state.routes = cfg.routes;
    state.selectedRoute = 0;
    state.targetRoute   = Math.floor(Math.random() * state.routes);
    state.pendingFeedback = false;

    const W = canvas.width, H = canvas.height;
    const cx = W / 2;

    state.train = {
      x:      cx,
      y:      -TRAIN_SIZE,
      phase:  'approach',   // approach | junction | routed
      speed:  cfg.speed,
      reached:false,
    };

    // Update route buttons for mobile
    updateRouteButtons(state.routes, state.targetRoute);
  }

  function updateRouteButtons(routes, target) {
    const container = document.getElementById('route-buttons');
    if (!container) return;
    container.innerHTML = '';
    for (let i = 0; i < routes; i++) {
      const btn = document.createElement('button');
      btn.className    = `route-btn ${i === state.selectedRoute ? 'selected' : ''}`;
      btn.textContent  = `Route ${i + 1} ${i === target ? '🎯' : ''}`;
      btn.dataset.route= i;
      btn.setAttribute('aria-label', `Switch to route ${i + 1}${i === target ? ' (target)' : ''}`);
      btn.addEventListener('click', () => setRoute(i));
      container.appendChild(btn);
    }
  }

  /* ── Main Loop ── */
  function loop(timestamp) {
    if (state.phase !== 'playing') return;
    const dt = state.lastTime ? (timestamp - state.lastTime) / 1000 : 0;
    state.lastTime = timestamp;

    moveTrain(dt);
    drawGame();
    state.animFrame = requestAnimationFrame(loop);
  }

  function moveTrain(dt) {
    const t   = state.train;
    if (!t || t.reached) return;

    const W  = canvas.width, H = canvas.height;
    const cx = W / 2;
    const jY = getJunctionY(H);

    if (t.phase === 'approach') {
      t.y += t.speed * dt;
      t.x  = cx;
      if (t.y >= jY) {
        t.phase = 'junction';
        t.y     = jY;
        evaluateRoute();
      }
    } else if (t.phase === 'routed') {
      // Move along selected route
      const pts = getRouteEndPoints(W, H, state.routes, cx, jY);
      const dst = pts[state.selectedRoute];
      const dx  = dst.x - t.x;
      const dy  = dst.y - t.y;
      const dist= Math.sqrt(dx*dx + dy*dy);

      if (dist < 5) {
        t.reached = true;
        setTimeout(afterTrain, 500);
      } else {
        const spd = t.speed;
        t.x += (dx / dist) * spd * dt;
        t.y += (dy / dist) * spd * dt;
      }
    }
  }

  function evaluateRoute() {
    const correct = state.selectedRoute === state.targetRoute;

    if (correct) {
      state.totalCorrect++;
      state.streak++;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;

      const bonus     = 10 + state.level * 5 + (state.streak > 2 ? state.streak * 2 : 0);
      state.score    += bonus;
      state.energy   += 10 + state.level * 2;

      AudioManager.play('trainArrive');
      setTimeout(() => AudioManager.play('success'), 200);

      const msg = App.getMotivationalMessage();
      App.showToast(msg, `+${bonus} Score`, 'success', 2000);

      if (state.streak === 3)  AchievementManager.unlock('streak_3');
      if (state.streak === 10) AchievementManager.unlock('streak_10');
    } else {
      state.lives--;
      state.streak  = 0;
      state.totalWrong++;

      AudioManager.play('fail');
      App.showToast('Wrong Route!', `${state.lives} lives remaining`, 'error', 2000);
    }

    state.train.phase = 'routed';
    updateHUD();

    if (state.lives <= 0) {
      setTimeout(endGame, 1500);
    }
  }

  function afterTrain() {
    if (state.phase !== 'playing') return;
    state.level = Math.floor(state.totalCorrect / 5) + 1;
    spawnTrain();
  }

  /* ── Switch Route ── */
  function setRoute(idx) {
    if (state.phase !== 'playing') return;
    const prev = state.selectedRoute;
    state.selectedRoute = idx;

    if (prev !== idx) AudioManager.play('switchFlip');

    // Update route buttons
    document.querySelectorAll('.route-btn').forEach((btn, i) => {
      btn.classList.toggle('selected', i === idx);
    });
  }

  /* ============================================================
     END
     ============================================================ */
  function endGame() {
    state.phase = 'gameover';
    cancelAnimationFrame(state.animFrame);

    const playTime = Math.round((Date.now() - state.sessionStart) / 1000);
    const accuracy = (state.totalCorrect + state.totalWrong) > 0
      ? Math.round((state.totalCorrect / (state.totalCorrect + state.totalWrong)) * 100)
      : 0;

    const saved = Storage.updateGameStats('attention', {
      score:   state.score,
      level:   state.level,
      streak:  state.bestStreak,
      energy:  state.energy,
      correct: state.totalCorrect,
      wrong:   state.totalWrong,
      lost:    true,
    });

    Storage.profile.addReward('energy', Math.round(state.energy / 10));
    Storage.profile.addXP(Math.round(state.score / 8));
    Storage.statistics.recordGame('attention', { score: state.score, won: false, playTimeSeconds: playTime });
    Storage.history.addGame('Attention Trainer', state.score);
    AchievementManager.checkAll();

    const set = (id, v) => { const el=document.getElementById(id); if(el) el.textContent=v; };
    set('go-score',      state.score);
    set('go-high-score', saved.highScore);
    set('go-energy',     Math.round(state.energy));
    set('go-accuracy',   accuracy + '%');
    set('go-streak',     state.bestStreak);
    set('go-level',      state.level);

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
    renderLives();
    updateEnergyBar();
  }

  function renderLives() {
    if (!livesEl) return;
    livesEl.innerHTML = Array.from({length:MAX_LIVES}, (_,i) =>
      `<span class="life-heart ${i>=state.lives?'lost':''}" aria-hidden="true">❤️</span>`
    ).join('');
  }

  function updateEnergyBar() {
    if (!energyBarEl) return;
    const maxE = 500;
    const pct  = Math.min((state.energy / maxE) * 100, 100);
    energyBarEl.style.width = pct + '%';
  }

  /* ============================================================
     EVENTS
     ============================================================ */
  function bindEvents() {
    document.getElementById('btn-start')?.addEventListener('click', () => {
      AudioManager.play('click');
      const skip = localStorage.getItem('bt-attention-skip-intro');
      if (skip) startGame();
      else howToPlayModal?.classList.add('open');
    });

    document.getElementById('btn-modal-start')?.addEventListener('click', () => {
      howToPlayModal?.classList.remove('open'); startGame();
    });
    document.getElementById('btn-modal-later')?.addEventListener('click', () => howToPlayModal?.classList.remove('open'));
    document.getElementById('btn-modal-never')?.addEventListener('click', () => {
      localStorage.setItem('bt-attention-skip-intro', '1');
      howToPlayModal?.classList.remove('open'); startGame();
    });

    document.getElementById('btn-pause')?.addEventListener('click', togglePause);
    document.getElementById('btn-restart')?.addEventListener('click', () => {
      if (confirm('Restart?')) { cancelAnimationFrame(state.animFrame); startGame(); }
    });

    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      gameOverScreen?.classList.remove('show'); startGame();
    });
    document.getElementById('btn-home')?.addEventListener('click', () => window.location.href='../index.html');
    document.getElementById('btn-stats')?.addEventListener('click', () => window.location.href='../profile/index.html');

    // Arrow keys to switch routes
    document.addEventListener('keydown', e => {
      if (state.phase !== 'playing') return;
      const routes = levelCfg(state.level).routes;
      if (e.key === 'ArrowDown'  || e.key === 'ArrowLeft')  { e.preventDefault(); setRoute(0); }
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp')    { e.preventDefault(); setRoute(Math.min(1, routes-1)); }
      if (e.key === '1') setRoute(0);
      if (e.key === '2' && routes >= 2) setRoute(1);
      if (e.key === '3' && routes >= 3) setRoute(2);
      if (e.key === '4' && routes >= 4) setRoute(3);
      if (e.key === 'Escape') togglePause();
    });

    // Canvas click on route areas
    canvas?.addEventListener('click', e => {
      if (state.phase !== 'playing') return;
      const rect   = canvas.getBoundingClientRect();
      const mx     = (e.clientX - rect.left) * (canvas.width / rect.width);
      const my     = (e.clientY - rect.top)  * (canvas.height / rect.height);
      const W      = canvas.width, H = canvas.height;
      const cx     = W/2, jY = getJunctionY(H);
      const routes = levelCfg(state.level).routes;
      const pts    = getRouteEndPoints(W, H, routes, cx, jY);

      // Click near a station
      pts.forEach((pt, idx) => {
        if (Math.abs(mx - pt.x) < 50 && Math.abs(my - pt.y) < 40) setRoute(idx);
      });

      // Click on junction = cycle
      if (Math.abs(mx - cx) < 30 && Math.abs(my - jY) < 30) {
        setRoute((state.selectedRoute + 1) % routes);
        AudioManager.play('switchFlip');
      }
    });

    document.querySelectorAll('[data-theme-toggle]').forEach(b => b.addEventListener('click', () => ThemeManager.toggle()));
    document.getElementById('btn-music')?.addEventListener('click', () => { const p=AudioManager.getPrefs(); AudioManager.toggleMusic(!p.musicEnabled); });
    document.getElementById('btn-sfx')?.addEventListener('click',   () => { const p=AudioManager.getPrefs(); AudioManager.toggleFx(!p.effectsEnabled); });
    document.getElementById('btn-fullscreen')?.addEventListener('click', () => App.toggleFullscreen());
  }

  function togglePause() {
    if (state.phase === 'playing') {
      state.phase = 'paused';
      cancelAnimationFrame(state.animFrame);
      document.getElementById('pause-overlay')?.classList.add('show');
    } else if (state.phase === 'paused') {
      state.phase    = 'playing';
      state.lastTime = 0;
      document.getElementById('pause-overlay')?.classList.remove('show');
      state.animFrame = requestAnimationFrame(loop);
    }
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', () => AttentionGame.init());
