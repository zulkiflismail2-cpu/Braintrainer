/**
 * Brain Trainer — statistics.js
 * Statistics charts and computed metrics rendered with pure CSS/JS.
 */

const StatisticsManager = (() => {

  /* ── Compute overall brain score (0–100) ── */
  function getBrainScore() {
    const ms  = Storage.getGameStats('memory');
    const mts = Storage.getGameStats('math');
    const as  = Storage.getGameStats('attention');
    const vs  = Storage.getGameStats('vocabulary');
    const MAX = 1000;
    const scores = [ms.highScore||0, mts.highScore||0, as.highScore||0, vs.highScore||0];
    const avg = scores.reduce((a,b) => a+b, 0) / scores.length;
    return Math.min(Math.round((avg / MAX) * 100), 100);
  }

  /* ── Get accuracy across all games ── */
  function getOverallAccuracy() {
    const games = ['memory','math','attention','vocabulary'];
    let totalRight = 0, totalWrong = 0;
    games.forEach(g => {
      const gs = Storage.getGameStats(g);
      totalRight += gs.totalCorrect || 0;
      totalWrong += gs.totalWrong   || 0;
    });
    const total = totalRight + totalWrong;
    return total > 0 ? Math.round((totalRight / total) * 100) : 0;
  }

  /* ── Get total games played ── */
  function getTotalGamesPlayed() {
    return ['memory','math','attention','vocabulary'].reduce((sum, g) => {
      return sum + (Storage.getGameStats(g).gamesPlayed || 0);
    }, 0);
  }

  /* ── Render a simple bar chart into an element ── */
  function renderBarChart(container, data, options = {}) {
    if (!container) return;
    const { maxValue = Math.max(...data.map(d => d.value), 1), color = 'var(--color-primary)' } = options;

    container.innerHTML = data.map(d => {
      const pct = Math.min(Math.round((d.value / maxValue) * 100), 100);
      return `
        <div style="display:flex;flex-direction:column;align-items:center;gap:4px;flex:1">
          <div style="font-size:10px;color:var(--text-muted);font-family:var(--font-mono)">${d.value}</div>
          <div style="flex:1;width:100%;display:flex;align-items:flex-end">
            <div style="width:100%;height:${Math.max(pct, 2)}%;min-height:4px;background:${color};border-radius:4px 4px 0 0;transition:height 0.8s var(--ease-out)"></div>
          </div>
          <div style="font-size:9px;color:var(--text-muted);white-space:nowrap">${d.label}</div>
        </div>
      `;
    }).join('');
  }

  /* ── Render circular progress ── */
  function renderCircularProgress(container, percent, options = {}) {
    if (!container) return;
    const { size = 80, stroke = 6, color = 'var(--color-primary-light)', label = '' } = options;
    const r   = (size - stroke) / 2;
    const circ= 2 * Math.PI * r;
    const off = circ - (percent / 100) * circ;

    container.innerHTML = `
      <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="transform:rotate(-90deg)">
        <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="var(--bg-overlay)" stroke-width="${stroke}"/>
        <circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}"
                stroke-linecap="round" stroke-dasharray="${circ}" stroke-dashoffset="${off}"
                style="transition:stroke-dashoffset 1s var(--ease-out)"/>
      </svg>
      ${label ? `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--font-mono);font-weight:700;font-size:${size*0.22}px;color:var(--text-primary)">${label}</div>` : ''}
    `;
    container.style.position = 'relative';
    container.style.display  = 'inline-block';
  }

  /* ── Weekly activity data ── */
  function getWeeklyActivity() {
    const stats = Storage.statistics.get();
    const days  = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    const now   = new Date();
    return days.map((label, i) => {
      const d    = new Date(now);
      d.setDate(d.getDate() - (6 - i));
      const key  = d.toISOString().slice(0, 10);
      const act  = stats.dailyActivity?.[key] || { games: 0, time: 0 };
      return { label, value: act.games, time: act.time };
    });
  }

  /* ── Populate any stats elements on the current page ── */
  function populatePageStats() {
    const profile  = Storage.profile.get();
    const ms  = Storage.getGameStats('memory');
    const mts = Storage.getGameStats('math');
    const as  = Storage.getGameStats('attention');
    const vs  = Storage.getGameStats('vocabulary');

    const totalGames = getTotalGamesPlayed();
    const bestScore  = Math.max(ms.highScore||0, mts.highScore||0, as.highScore||0, vs.highScore||0);
    const bestStreak = Math.max(ms.bestStreak||0, mts.bestStreak||0, as.bestStreak||0, vs.bestStreak||0);
    const accuracy   = getOverallAccuracy();
    const brainScore = getBrainScore();

    const set = (sel, val) => {
      document.querySelectorAll(sel).forEach(el => {
        el.textContent = typeof val === 'number' ? val.toLocaleString() : val;
      });
    };

    set('[data-stat-games]',     totalGames);
    set('[data-stat-best-score]',bestScore);
    set('[data-stat-streak]',    bestStreak);
    set('[data-stat-accuracy]',  accuracy + '%');
    set('[data-stat-brain-score]', brainScore);
    set('[data-stat-play-time]', App.formatTime(profile.totalPlayTime || 0));
    set('[data-stat-stars]',     profile.stars);
    set('[data-stat-bp]',        profile.brainPoints);
    set('[data-stat-xp]',        profile.mathXP);
    set('[data-stat-energy]',    profile.energyPoints);
  }

  return {
    getBrainScore,
    getOverallAccuracy,
    getTotalGamesPlayed,
    renderBarChart,
    renderCircularProgress,
    getWeeklyActivity,
    populatePageStats,
  };
})();

window.StatisticsManager = StatisticsManager;
