/**
 * Brain Trainer — daily-challenge.js
 * Manages daily & weekly challenges, progress tracking, and UI updates.
 */

const DailyChallenge = (() => {

  /* ── Challenge definitions ── */
  const DAILY_TASKS = [
    { id: 'memory',     icon: '🧠', game: 'memory',     title: 'Memory Champion',   desc: 'Complete 3 Memory Trainer rounds',       target: 3,  reward: '30 Brain Points', rewardType: 'brainPoints', rewardAmt: 30 },
    { id: 'math',       icon: '➕', game: 'math',       title: 'Math Speedster',    desc: 'Answer 20 math questions correctly',      target: 20, reward: '50 XP',           rewardType: 'mathXP',      rewardAmt: 50 },
    { id: 'attention',  icon: '🚂', game: 'attention',  title: 'Train Router',      desc: 'Route 10 trains to the correct station', target: 10, reward: '40 Energy',       rewardType: 'energy',      rewardAmt: 40 },
    { id: 'vocabulary', icon: '📚', game: 'vocabulary', title: 'Word Wizard',       desc: 'Complete 5 Vocabulary rounds',            target: 5,  reward: '20 Stars',        rewardType: 'stars',       rewardAmt: 20 },
  ];

  const WEEKLY_TASKS = [
    { id: 'wk-games',   icon: '🎮', title: 'Game Marathon',     desc: 'Play 30 games this week',          target: 30, reward: '200 Brain Points' },
    { id: 'wk-streak',  icon: '🔥', title: 'Weekly Warrior',    desc: 'Play every day this week (7 days)',target: 7,  reward: 'Achievement Unlock' },
    { id: 'wk-math',    icon: '➕', title: 'Math Expert',       desc: 'Answer 100 math questions correctly',target:100,reward: '300 XP' },
    { id: 'wk-vocab',   icon: '📚', title: 'Vocabulary Builder',desc: 'Earn 100 Stars from Vocabulary',   target: 100,reward: '50 Stars bonus' },
  ];

  /* ── Get today's challenges ── */
  function getToday() {
    return Storage.challenges.getDaily();
  }

  /* ── Record a game-specific action ── */
  function recordAction(gameId, count = 1) {
    const daily = Storage.challenges.getDaily();
    if (!daily || !daily.tasks) return;

    const task    = daily.tasks.find(t => t.id === gameId);
    if (!task || task.completed) return;

    task.progress = Math.min((task.progress || 0) + count, task.target);
    task.completed = task.progress >= task.target;

    // Save back
    const c = Storage.challenges.get();
    c.daily  = daily;
    try { localStorage.setItem(Storage.KEYS.challenges, JSON.stringify(c)); } catch { /* noop */ }

    // Fire reward + notification if just completed
    if (task.completed) {
      onTaskComplete(task);
    }

    return task;
  }

  function onTaskComplete(task) {
    const def = DAILY_TASKS.find(d => d.id === task.id);
    if (!def) return;

    // Grant reward
    Storage.profile.addReward(def.rewardType, def.rewardAmt);

    // Toast notification
    if (window.App) {
      App.showToast(
        `✅ Daily Challenge Complete!`,
        `${def.title} — ${def.reward} earned`,
        'achievement',
        5000
      );
      App.showRewardPopup({ icon: def.icon, title: def.title, amount: `+${def.reward}`, label: 'Daily Challenge!' });
    }

    if (window.AudioManager) AudioManager.play('reward');

    // Check if all tasks complete
    const daily = getToday();
    const allDone = daily.tasks.every(t => t.completed);
    if (allDone) onAllTasksComplete();
  }

  function onAllTasksComplete() {
    if (window.App) {
      App.showToast('🏆 All Daily Challenges Complete!', 'Incredible effort — see you tomorrow!', 'achievement', 6000);
      App.launchConfetti(3000);
    }
    if (window.AudioManager) AudioManager.play('levelUp');
  }

  /* ── Render challenges into a container ── */
  function renderDailyCards(container) {
    if (!container) return;
    const daily = getToday();
    if (!daily || !daily.tasks) { container.innerHTML = '<p style="color:var(--text-muted)">No challenges today.</p>'; return; }

    container.innerHTML = daily.tasks.map(task => {
      const def  = DAILY_TASKS.find(d => d.id === task.id) || {};
      const pct  = Math.round(((task.progress || 0) / task.target) * 100);
      const done = task.completed;
      return `
        <div class="daily-challenge-card ${done ? 'daily-challenge-card--done' : ''}" style="${done ? 'opacity:.7' : ''}">
          <div class="daily-challenge-card__header">
            <span class="daily-challenge-card__icon">${def.icon || task.icon}</span>
            <span class="badge badge--${task.id}">${task.id.charAt(0).toUpperCase()+task.id.slice(1)}</span>
            ${done ? '<span class="badge badge--success">✓ Done</span>' : ''}
          </div>
          <div class="daily-challenge-card__title">${def.title || task.title}</div>
          <div class="daily-challenge-card__desc">${task.desc}</div>
          <div class="daily-challenge-card__meta">
            <span>🏆 ${def.reward || task.reward}</span>
          </div>
          <div class="daily-challenge-card__progress">
            <div class="daily-challenge-card__progress-text">
              <span>Progress</span>
              <span>${task.progress || 0}/${task.target}</span>
            </div>
            <div class="progress"><div class="progress__bar" style="width:${pct}%"></div></div>
          </div>
          ${!done ? `<a href="../games/${task.id}.html" class="btn btn--primary btn--sm" style="margin-top:var(--space-3)">Start →</a>` : '<div style="margin-top:var(--space-3);font-size:var(--text-sm);color:var(--color-success)">✓ Completed today!</div>'}
        </div>
      `;
    }).join('');
  }

  /* ── Check if user played today (for streak reminder) ── */
  function hasPlayedToday() {
    const p = Storage.profile.get();
    const today = new Date().toISOString().slice(0, 10);
    return p.lastPlayDate === today;
  }

  /* ── Get completion summary ── */
  function getSummary() {
    const daily = getToday();
    if (!daily || !daily.tasks) return { completed: 0, total: 0, pct: 0 };
    const completed = daily.tasks.filter(t => t.completed).length;
    const total     = daily.tasks.length;
    return { completed, total, pct: Math.round((completed / total) * 100) };
  }

  return {
    DAILY_TASKS,
    WEEKLY_TASKS,
    getToday,
    recordAction,
    renderDailyCards,
    hasPlayedToday,
    getSummary,
  };
})();

window.DailyChallenge = DailyChallenge;
