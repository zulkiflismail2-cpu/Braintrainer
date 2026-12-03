/**
 * Brain Trainer — achievements.js
 * Achievement definitions, progress tracking, and unlock notifications.
 */

const AchievementManager = (() => {

  /* ── All achievement definitions ── */
  const DEFINITIONS = [
    // First Steps
    { id: 'first_game',      icon: '🎮', title: 'First Game',         desc: 'Complete your very first game.',              xp: 10,  condition: s => s.totalGamesPlayed >= 1 },
    { id: 'games_10',        icon: '🥉', title: 'Getting Started',    desc: 'Play 10 games total.',                        xp: 25,  condition: s => s.totalGamesPlayed >= 10 },
    { id: 'games_50',        icon: '🥈', title: 'Regular Trainer',    desc: 'Play 50 games total.',                        xp: 75,  condition: s => s.totalGamesPlayed >= 50 },
    { id: 'games_100',       icon: '🥇', title: 'Dedicated Athlete',  desc: 'Play 100 games total.',                       xp: 150, condition: s => s.totalGamesPlayed >= 100 },
    { id: 'games_500',       icon: '💎', title: 'Elite Trainer',      desc: 'Play 500 games total.',                       xp: 500, condition: s => s.totalGamesPlayed >= 500 },

    // Memory
    { id: 'memory_first',    icon: '🧠', title: 'First Memory',       desc: 'Complete your first Memory round.',           xp: 10,  condition: (s, g) => g.memory.gamesPlayed >= 1 },
    { id: 'memory_master',   icon: '🔮', title: 'Memory Master',      desc: 'Reach Level 10 in Memory Trainer.',           xp: 100, condition: (s, g) => g.memory.highLevel >= 10 },
    { id: 'memory_50',       icon: '🌟', title: 'Memory Expert',      desc: 'Play 50 Memory games.',                       xp: 60,  condition: (s, g) => g.memory.gamesPlayed >= 50 },

    // Math
    { id: 'math_first',      icon: '➕', title: 'First Calculation',  desc: 'Complete your first Math game.',              xp: 10,  condition: (s, g) => g.math.gamesPlayed >= 1 },
    { id: 'math_genius',     icon: '🔢', title: 'Math Genius',        desc: 'Reach Level 10 in Math Trainer.',             xp: 100, condition: (s, g) => g.math.highLevel >= 10 },
    { id: 'math_combo10',    icon: '🔥', title: 'Combo King',         desc: 'Achieve a ×10 combo in Math Trainer.',        xp: 80,  condition: (s, g) => g.math.bestCombo >= 10 },
    { id: 'math_correct100', icon: '✅', title: 'Century',            desc: 'Answer 100 math questions correctly.',        xp: 80,  condition: (s, g) => g.math.totalCorrect >= 100 },

    // Attention
    { id: 'train_first',     icon: '🚂', title: 'First Train',        desc: 'Route your first train correctly.',           xp: 10,  condition: (s, g) => g.attention.gamesPlayed >= 1 },
    { id: 'train_hero',      icon: '🚄', title: 'Attention Hero',     desc: 'Reach Level 10 in Attention Trainer.',        xp: 100, condition: (s, g) => g.attention.highLevel >= 10 },
    { id: 'train_50',        icon: '🏅', title: 'Station Master',     desc: 'Route 50 trains correctly.',                  xp: 60,  condition: (s, g) => g.attention.totalCorrect >= 50 },

    // Vocabulary
    { id: 'vocab_first',     icon: '📚', title: 'First Word',         desc: 'Complete your first Vocabulary round.',       xp: 10,  condition: (s, g) => g.vocabulary.gamesPlayed >= 1 },
    { id: 'vocab_expert',    icon: '📖', title: 'Vocabulary Expert',  desc: 'Reach Level 10 in Vocabulary Trainer.',       xp: 100, condition: (s, g) => g.vocabulary.highLevel >= 10 },
    { id: 'vocab_stars50',   icon: '⭐', title: 'Star Collector',     desc: 'Earn 50 Stars in Vocabulary Trainer.',        xp: 75,  condition: (s, g) => g.vocabulary.totalStars >= 50 },

    // Streaks
    { id: 'streak_3',        icon: '🔥', title: 'Hot Streak',         desc: 'Win 3 rounds in a row.',                     xp: 20,  condition: () => false }, // checked in-game
    { id: 'streak_10',       icon: '🌋', title: 'On Fire',            desc: 'Win 10 rounds in a row.',                    xp: 60,  condition: () => false },
    { id: 'streak_25',       icon: '⚡', title: 'Unstoppable',        desc: 'Win 25 rounds in a row.',                    xp: 150, condition: () => false },

    // Daily
    { id: 'daily_3',         icon: '📅', title: 'Daily Warrior',      desc: 'Play 3 days in a row.',                      xp: 30,  condition: (s, g, p) => p.streak >= 3 },
    { id: 'daily_7',         icon: '🗓️', title: 'Week Champion',      desc: 'Play 7 days in a row.',                      xp: 100, condition: (s, g, p) => p.streak >= 7 },
    { id: 'daily_30',        icon: '🏆', title: 'Monthly Legend',     desc: 'Play 30 days in a row.',                     xp: 500, condition: (s, g, p) => p.streak >= 30 },

    // Special
    { id: 'all_games',       icon: '🎯', title: 'All-Rounder',        desc: 'Play every game at least once.',             xp: 50,  condition: (s, g) => g.memory.gamesPlayed >= 1 && g.math.gamesPlayed >= 1 && g.attention.gamesPlayed >= 1 && g.vocabulary.gamesPlayed >= 1 },
    { id: 'brain_champ',     icon: '👑', title: 'Brain Champion',     desc: 'Reach Level 20 in any game.',                xp: 300, condition: (s, g) => Math.max(g.memory.highLevel, g.math.highLevel, g.attention.highLevel, g.vocabulary.highLevel) >= 20 },
    { id: 'accurate',        icon: '🎯', title: 'Precision Thinker',  desc: 'Win your first perfect round.',              xp: 40,  condition: () => false }, // checked in-game
    { id: 'fast_thinker',    icon: '⚡', title: 'Fast Thinker',       desc: 'Answer a Math question in under 3 seconds.', xp: 50,  condition: () => false }, // checked in-game
    { id: 'level_5',         icon: '🌱', title: 'Growing Mind',       desc: 'Reach Profile Level 5.',                     xp: 50,  condition: (s, g, p) => p.level >= 5 },
    { id: 'level_10',        icon: '🌿', title: 'Sharp Intellect',    desc: 'Reach Profile Level 10.',                    xp: 150, condition: (s, g, p) => p.level >= 10 },
    { id: 'level_20',        icon: '🌳', title: 'Master Mind',        desc: 'Reach Profile Level 20.',                    xp: 400, condition: (s, g, p) => p.level >= 20 },
  ];

  /* ── Check all auto-detectable achievements ── */
  function checkAll() {
    const stats = Storage.statistics.get();
    const gameStats = {
      memory:     Storage.getGameStats('memory'),
      math:       Storage.getGameStats('math'),
      attention:  Storage.getGameStats('attention'),
      vocabulary: Storage.getGameStats('vocabulary'),
    };
    const profile = Storage.profile.get();
    const unlocked = [];

    DEFINITIONS.forEach(def => {
      if (Storage.achievements.isUnlocked(def.id)) return;
      try {
        if (def.condition(stats, gameStats, profile)) {
          if (Storage.achievements.unlock(def.id)) {
            unlocked.push(def);
            Storage.profile.addXP(def.xp);
          }
        }
      } catch { /* silent */ }
    });

    // Fire notifications for newly unlocked
    unlocked.forEach((def, i) => {
      setTimeout(() => notifyUnlock(def), i * 800);
    });

    return unlocked;
  }

  /** Manually unlock a specific achievement (used in-game) */
  function unlock(id) {
    const def = DEFINITIONS.find(d => d.id === id);
    if (!def || Storage.achievements.isUnlocked(id)) return false;
    Storage.achievements.unlock(id);
    Storage.profile.addXP(def.xp);
    notifyUnlock(def);
    return true;
  }

  /** Show unlock toast + sound */
  function notifyUnlock(def) {
    App.showToast(
      `🏆 Achievement Unlocked!`,
      `${def.icon} ${def.title} — +${def.xp} XP`,
      'achievement',
      5000
    );
    AudioManager.play('achievement');
  }

  /* ── Render achievement grid ── */
  function renderGrid(container) {
    if (!container) return;
    const a       = Storage.achievements.get();
    const profile = Storage.profile.get();
    const stats   = Storage.statistics.get();
    const gs      = {
      memory:     Storage.getGameStats('memory'),
      math:       Storage.getGameStats('math'),
      attention:  Storage.getGameStats('attention'),
      vocabulary: Storage.getGameStats('vocabulary'),
    };

    container.innerHTML = DEFINITIONS.map(def => {
      const isUnlocked = !!a.unlocked[def.id];
      const date       = a.unlocked[def.id]?.date;
      const cls        = isUnlocked ? 'achievement-card--unlocked' : 'achievement-card--locked';

      return `
        <div class="achievement-card ${cls}" role="listitem">
          <div class="achievement-card__icon">${isUnlocked ? def.icon : '🔒'}</div>
          <div class="achievement-card__body">
            <div class="achievement-card__title">${def.title}</div>
            <div class="achievement-card__desc">${def.desc}</div>
            ${isUnlocked && date ? `<div class="achievement-card__date">${App.formatDate(date)}</div>` : ''}
            ${!isUnlocked ? `<div class="achievement-card__xp">+${def.xp} XP on unlock</div>` : ''}
          </div>
          ${isUnlocked ? '<div class="achievement-card__check">✓</div>' : ''}
        </div>
      `;
    }).join('');
  }

  /* ── Get summary counts ── */
  function getSummary() {
    const a = Storage.achievements.get();
    return {
      total:    DEFINITIONS.length,
      unlocked: Object.keys(a.unlocked).length,
    };
  }

  return { DEFINITIONS, checkAll, unlock, renderGrid, getSummary };
})();

window.AchievementManager = AchievementManager;
