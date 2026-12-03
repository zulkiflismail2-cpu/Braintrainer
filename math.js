/**
 * Brain Trainer — math.js (v2)
 * Works with games/math.html: #balloonArea, #balloon-container,
 * callbacks window.onMathUpdate / onMathGameOver / onMathStatus.
 * API: MathGame.start() .pause() .resume() .submitAnswer(n) .phase .score .level
 */
const MathGame = (() => {
  const MAX_LIVES = 5;
  const BALLOON_W = 92, BALLOON_H = 130;

  function cfg(lv) {
    return {
      speed:   Math.min(70 + lv * 12, 240),         // px/sec
      maxNum:  Math.min(6 + lv * 4, 99),
      spawnMs: Math.max(2200 - lv * 170, 900),
      maxOn:   Math.min(2 + Math.floor(lv / 3), 4),
    };
  }

  const S = { phase:'idle', score:0, level:1, lives:MAX_LIVES, combo:0, bestCombo:0,
              correct:0, wrong:0, balloons:[], nextId:0, spawnTimer:null, raf:null, lastTs:0 };

  let area, box;
  const COLORS = ['#EF4444','#3B82F6','#10B981','#F59E0B','#8B5CF6','#EC4899','#06B6D4','#F97316'];
  const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;

  function question(lv) {
    const max = cfg(lv).maxNum;
    if (Math.random() < 0.55) { const a = rand(1,max), b = rand(1,max); return { text:`${a} + ${b}`, answer:a+b }; }
    const a = rand(2,max), b = rand(1,a);
    return { text:`${a} − ${b}`, answer:a-b };
  }

  function makeEl(q, x, color) {
    const el = document.createElement('div');
    el.style.cssText = `position:absolute;left:${x}px;top:${-BALLOON_H}px;display:flex;flex-direction:column;align-items:center;pointer-events:none;will-change:transform;z-index:5;`;
    el.innerHTML =
      `<div style="width:${BALLOON_W}px;height:${BALLOON_W}px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;
        background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.55),${color} 55%);
        box-shadow:inset -5px -5px 12px rgba(0,0,0,.28),0 6px 22px ${color}88;
        display:flex;align-items:center;justify-content:center;">
        <span style="font-family:'JetBrains Mono',monospace;font-weight:800;font-size:18px;color:#fff;
          text-shadow:0 2px 4px rgba(0,0,0,.55);white-space:nowrap;">${q.text}</span></div>
       <div style="width:2px;height:28px;background:rgba(255,255,255,.35)"></div>`;
    return el;
  }

  function spawn() {
    if (S.phase !== 'playing' || !box || !area) return;
    const c = cfg(S.level);
    if (S.balloons.filter(b => !b.dead).length >= c.maxOn) return;
    const w = area.clientWidth || window.innerWidth;
    const x = rand(6, Math.max(6, w - BALLOON_W - 6));
    const q = question(S.level);
    const el = makeEl(q, x, COLORS[S.nextId % COLORS.length]);
    box.appendChild(el);
    S.balloons.push({ id:S.nextId++, q, el, y:-BALLOON_H, dead:false });
  }

  function schedule() {
    clearTimeout(S.spawnTimer);
    if (S.phase !== 'playing') return;
    S.spawnTimer = setTimeout(() => { spawn(); schedule(); }, cfg(S.level).spawnMs);
  }

  function tick(ts) {
    if (S.phase !== 'playing') return;
    const dt = S.lastTs ? Math.min((ts - S.lastTs) / 1000, 0.1) : 0;
    S.lastTs = ts;
    const speed = cfg(S.level).speed;
    const H = area.clientHeight || window.innerHeight;
    for (const b of S.balloons) {
      if (b.dead) continue;
      b.y += speed * dt;
      b.el.style.transform = `translateY(${b.y + BALLOON_H}px)`;
      if (b.y + BALLOON_H > H - 10) {          // reached the ground
        b.dead = true;
        b.el.style.transition = 'opacity .35s'; b.el.style.opacity = '0';
        setTimeout(() => b.el.remove(), 380);
        miss();
        if (S.phase !== 'playing') return;
      }
    }
    S.balloons = S.balloons.filter(b => !b.dead);
    S.raf = requestAnimationFrame(tick);
  }

  function miss() {
    S.lives--; S.combo = 0; S.wrong++;
    beep(180, 'sawtooth', .3);
    status('💔 Missed!', 'error');
    notify();
    if (S.lives <= 0) end();
  }

  function submitAnswer(n) {
    if (S.phase !== 'playing') return;
    const alive = S.balloons.filter(b => !b.dead);
    if (!alive.length) return;
    // Match ANY balloon with this answer (lowest one first)
    const hit = alive.filter(b => b.q.answer === n).sort((a, b) => b.y - a.y)[0];
    if (hit) {
      hit.dead = true;
      pop(hit);
      const pts = 10 + S.level * 3 + S.combo * 2;
      S.score += pts; S.combo++; S.correct++;
      S.bestCombo = Math.max(S.bestCombo, S.combo);
      beep(660, 'sine', .15, true);
      status('✓ +' + pts, 'success');
      if (S.score >= S.level * 200) levelUp();
      notify();
    } else {
      S.lives--; S.combo = 0; S.wrong++;
      beep(150, 'sawtooth', .3);
      status('✗ Wrong!', 'error');
      shake(); notify();
      if (S.lives <= 0) end();
    }
  }

  function pop(b) {
    const r = b.el.getBoundingClientRect();
    b.el.style.transition = 'transform .18s ease-out,opacity .18s';
    b.el.style.transform += ' scale(1.35)'; b.el.style.opacity = '0';
    setTimeout(() => b.el.remove(), 200);
    const cols = ['#FCD34D','#A78BFA','#34D399','#60A5FA','#F87171'];
    for (let i = 0; i < 10; i++) {
      const p = document.createElement('div'), a = Math.random() * 6.283, d = 30 + Math.random() * 50;
      p.style.cssText = `position:fixed;z-index:9999;width:7px;height:7px;border-radius:50%;background:${cols[i%5]};left:${r.left + r.width/2}px;top:${r.top + 45}px;pointer-events:none;transition:transform .55s ease-out,opacity .55s;`;
      document.body.appendChild(p);
      requestAnimationFrame(() => { p.style.transform = `translate(${Math.cos(a)*d}px,${Math.sin(a)*d}px) scale(0)`; p.style.opacity = '0'; });
      setTimeout(() => p.remove(), 600);
    }
  }

  function shake() {
    if (!area) return;
    const f = document.createElement('div');
    f.style.cssText = 'position:absolute;inset:0;background:rgba(244,63,94,.22);pointer-events:none;z-index:30;';
    area.appendChild(f); setTimeout(() => f.remove(), 220);
  }

  function levelUp() {
    S.level++;
    [400, 600, 900].forEach((f, i) => setTimeout(() => beep(f, 'sine', .2), i * 80));
    const b = document.createElement('div');
    b.textContent = `⬆️ Level ${S.level}!`;
    b.style.cssText = "position:fixed;top:76px;left:50%;transform:translateX(-50%);background:linear-gradient(135deg,#F59E0B,#FBBF24);color:#0D0A1A;padding:9px 26px;border-radius:999px;font:900 17px Nunito,sans-serif;z-index:9999;pointer-events:none;box-shadow:0 8px 24px rgba(245,158,11,.5);transition:opacity .5s;";
    document.body.appendChild(b);
    setTimeout(() => { b.style.opacity = '0'; setTimeout(() => b.remove(), 520); }, 1700);
  }

  const notify = () => window.onMathUpdate && window.onMathUpdate(S.score, S.lives, S.level, S.combo);
  const status = (m, t) => window.onMathStatus && window.onMathStatus(m, t);

  function end() {
    S.phase = 'gameover';
    clearTimeout(S.spawnTimer); cancelAnimationFrame(S.raf);
    let prevBest = 0, best = S.score;
    try {
      prevBest = Storage.getGameStats('math').highScore || 0;
      const saved = Storage.updateGameStats('math', { score:S.score, level:S.level, combo:S.bestCombo,
        correct:S.correct, wrong:S.wrong, xp:Math.round(S.score / 4), lost:true });
      best = saved.highScore || S.score;
      Storage.profile.addReward('mathXP', Math.round(S.score / 4));
      Storage.profile.addXP(Math.round(S.score / 8));
      Storage.statistics.recordGame('math', { score:S.score, won:false, playTimeSeconds:0 });
      Storage.history.addGame('Math Trainer', S.score);
      Storage.challenges.completeTask('math');
    } catch (e) { console.warn('MathGame storage error', e); }
    window.onMathGameOver && window.onMathGameOver(S.score, best, S.level, S.bestCombo, S.score > 0 && S.score > prevBest);
  }

  let actx = null;
  function beep(freq, type, dur, up) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, actx.currentTime);
      if (up) o.frequency.linearRampToValueAtTime(freq * 1.4, actx.currentTime + .12);
      g.gain.setValueAtTime(.08, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + dur + .05);
    } catch (e) {}
  }

  function start() {
    area = document.getElementById('balloonArea');
    box  = document.getElementById('balloon-container');
    if (!area || !box) { console.error('MathGame: balloon elements missing'); return; }
    box.innerHTML = '';
    Object.assign(S, { phase:'playing', score:0, level:1, lives:MAX_LIVES, combo:0, bestCombo:0,
                       correct:0, wrong:0, balloons:[], nextId:0, lastTs:0 });
    notify();
    spawn();                       // first balloon right away
    setTimeout(spawn, 1100);       // second shortly after
    schedule();
    cancelAnimationFrame(S.raf);
    S.raf = requestAnimationFrame(tick);
  }

  function pause()  { if (S.phase !== 'playing') return; S.phase = 'paused'; clearTimeout(S.spawnTimer); cancelAnimationFrame(S.raf); }
  function resume() { if (S.phase !== 'paused') return; S.phase = 'playing'; S.lastTs = 0; schedule(); S.raf = requestAnimationFrame(tick); }

  return { start, pause, resume, submitAnswer,
    get phase() { return S.phase; }, get score() { return S.score; }, get level() { return S.level; } };
})();
window.MathGame = MathGame;
