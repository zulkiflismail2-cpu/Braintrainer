/**
 * Brain Trainer — storage.js
 * Centralised LocalStorage layer. All reads/writes go through this module.
 */

const Storage = (() => {
  const NS = 'braintrainer-';

  const KEYS = {
    profile:      NS + 'profile',
    settings:     NS + 'settings',
    theme:        NS + 'theme',
    audio:        NS + 'audio',
    memory:       NS + 'memory',
    math:         NS + 'math',
    attention:    NS + 'attention',
    vocabulary:   NS + 'vocabulary',
    achievements: NS + 'achievements',
    statistics:   NS + 'statistics',
    challenges:   NS + 'challenges',
    history:      NS + 'history',
    dailyReward:  NS + 'daily-reward',
  };

  const DEFAULTS = {
    profile: {
      name: 'Brain Explorer', avatar: '🧠', level: 1, xp: 0, xpToNext: 100,
      rank: 'Novice Thinker', memberSince: new Date().toISOString(),
      brainPoints: 0, mathXP: 0, energyPoints: 0, stars: 0,
      streak: 0, bestStreak: 0, lastPlayDate: null, totalPlayTime: 0,
    },
    settings: { theme: 'system', largeText: false, reducedMotion: false, highContrast: false, keyboardShortcuts: true },
    audio: { masterVolume: 0.7, musicVolume: 0.4, effectsVolume: 0.8, musicEnabled: true, effectsEnabled: true },
    memory: { highScore: 0, highLevel: 1, bestStreak: 0, brainPoints: 0, gamesPlayed: 0, wins: 0, losses: 0, totalCorrect: 0, totalWrong: 0, lastScore: 0, history: [] },
    math:   { highScore: 0, highLevel: 1, bestStreak: 0, totalXP: 0, gamesPlayed: 0, totalCorrect: 0, totalWrong: 0, bestCombo: 0, lastScore: 0, history: [] },
    attention: { highScore: 0, highLevel: 1, bestStreak: 0, highEnergy: 0, gamesPlayed: 0, totalCorrect: 0, totalWrong: 0, lastScore: 0, history: [] },
    vocabulary: { highScore: 0, highLevel: 1, bestStreak: 0, totalStars: 0, highStars: 0, gamesPlayed: 0, totalCorrect: 0, totalWrong: 0, lastScore: 0, history: [] },
    achievements: { unlocked: {}, progress: {} },
    statistics: { totalGamesPlayed: 0, totalGamesWon: 0, totalGamesLost: 0, totalPlayTime: 0, dailyActivity: {}, weeklyActivity: {}, monthlyActivity: {} },
    challenges: { daily: null },
    history: { recentGames: [], recentArticles: [], favoriteGame: null },
    dailyReward: { lastClaimed: null, streak: 0 },
  };

  /* ── Deep clone without structuredClone (for wider browser support) ── */
  function deepClone(obj) {
    try { return JSON.parse(JSON.stringify(obj)); } catch { return obj; }
  }

  /* ── Core I/O ── */
  function isAvailable() {
    try { localStorage.setItem('__bt__','1'); localStorage.removeItem('__bt__'); return true; } catch { return false; }
  }

  function get(key) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return getDefault(key);
      return JSON.parse(raw);
    } catch { return getDefault(key); }
  }

  function set(key, value) {
    try {
      const existing = get(key);
      const merged = (value && typeof value === 'object' && !Array.isArray(value))
        ? Object.assign({}, existing, value) : value;
      localStorage.setItem(key, JSON.stringify(merged));
      return true;
    } catch { return false; }
  }

  function replace(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  }

  function remove(key) { try { localStorage.removeItem(key); } catch {} }

  function getDefault(key) {
    const shortKey = key.replace(NS, '');
    const def = DEFAULTS[shortKey];
    return def ? deepClone(def) : null;
  }

  /* ── Profile ── */
  const profile = {
    get: () => {
      const saved = get(KEYS.profile);
      return saved || deepClone(DEFAULTS.profile);
    },
    set: (data) => set(KEYS.profile, data),
    save: (data) => replace(KEYS.profile, data),

    addXP(amount) {
      const p = this.get();
      p.xp = (p.xp || 0) + amount;
      while (p.xp >= p.xpToNext) {
        p.xp -= p.xpToNext;
        p.level = (p.level || 1) + 1;
        p.xpToNext = Math.floor((p.xpToNext || 100) * 1.4);
        p.rank = getRank(p.level);
      }
      replace(KEYS.profile, p);
      return p;
    },

    addReward(type, amount) {
      if (!amount || amount <= 0) return this.get();
      const p = this.get();
      if (type === 'brainPoints') p.brainPoints = (p.brainPoints || 0) + amount;
      if (type === 'mathXP')      p.mathXP      = (p.mathXP      || 0) + amount;
      if (type === 'energy')      p.energyPoints= (p.energyPoints|| 0) + amount;
      if (type === 'stars')       p.stars       = (p.stars       || 0) + amount;
      replace(KEYS.profile, p);
      return p;
    },

    updateStreak() {
      const p = this.get();
      const today = dateStr(0);
      const last  = p.lastPlayDate;
      if (last === today) return p;
      const yesterday = dateStr(-1);
      p.streak = (last === yesterday) ? (p.streak || 0) + 1 : 1;
      if (p.streak > (p.bestStreak || 0)) p.bestStreak = p.streak;
      p.lastPlayDate = today;
      replace(KEYS.profile, p);
      return p;
    },

    addPlayTime(seconds) {
      const p = this.get();
      p.totalPlayTime = (p.totalPlayTime || 0) + Math.max(0, seconds);
      replace(KEYS.profile, p);
    },
  };

  /* ── Game Stats ── */
  function getGameStats(game) {
    const saved = get(KEYS[game]);
    return saved || deepClone(DEFAULTS[game] || {});
  }

  function updateGameStats(game, data) {
    const existing = getGameStats(game);
    const merged   = Object.assign({}, existing);

    if (data.score !== undefined) {
      if ((data.score || 0) > (merged.highScore || 0)) merged.highScore = data.score;
      merged.lastScore = data.score;
      const hist = Array.isArray(merged.history) ? merged.history : [];
      merged.history = [data.score, ...hist].slice(0, 20);
    }
    if (data.level   !== undefined && (data.level   || 0) > (merged.highLevel   || 1)) merged.highLevel   = data.level;
    if (data.streak  !== undefined && (data.streak  || 0) > (merged.bestStreak  || 0)) merged.bestStreak  = data.streak;
    if (data.xp      !== undefined) merged.totalXP    = (merged.totalXP    || 0) + (data.xp    || 0);
    if (data.energy  !== undefined && (data.energy  || 0) > (merged.highEnergy  || 0)) merged.highEnergy  = data.energy;
    if (data.stars   !== undefined) { merged.totalStars = (merged.totalStars || 0) + (data.stars || 0); if (merged.totalStars > (merged.highStars || 0)) merged.highStars = merged.totalStars; }
    if (data.combo   !== undefined && (data.combo   || 0) > (merged.bestCombo   || 0)) merged.bestCombo   = data.combo;
    if (data.correct !== undefined) merged.totalCorrect = (merged.totalCorrect || 0) + (data.correct || 0);
    if (data.wrong   !== undefined) merged.totalWrong   = (merged.totalWrong   || 0) + (data.wrong   || 0);
    if (data.won  === true) merged.wins   = (merged.wins   || 0) + 1;
    if (data.lost === true) merged.losses = (merged.losses || 0) + 1;
    merged.gamesPlayed = (merged.gamesPlayed || 0) + 1;

    replace(KEYS[game], merged);
    return merged;
  }

  /* ── Achievements ── */
  const achievements = {
    get: () => get(KEYS.achievements) || deepClone(DEFAULTS.achievements),
    unlock(id) {
      const a = this.get();
      if (!a.unlocked) a.unlocked = {};
      if (a.unlocked[id]) return false;
      a.unlocked[id] = { date: new Date().toISOString() };
      replace(KEYS.achievements, a);
      return true;
    },
    setProgress(id, value) { const a = this.get(); if (!a.progress) a.progress = {}; a.progress[id] = value; replace(KEYS.achievements, a); },
    getProgress(id) { return (this.get().progress || {})[id] ?? 0; },
    isUnlocked(id) { return !!(this.get().unlocked || {})[id]; },
  };

  /* ── Settings / Theme / Audio ── */
  const settings = {
    get: () => get(KEYS.settings) || deepClone(DEFAULTS.settings),
    set: (data) => set(KEYS.settings, data),
  };
  const audio = {
    get: () => get(KEYS.audio) || deepClone(DEFAULTS.audio),
    set: (data) => set(KEYS.audio, data),
  };
  const theme = {
    get: () => { try { return localStorage.getItem(KEYS.theme) || 'system'; } catch { return 'system'; } },
    set: (v) => { try { localStorage.setItem(KEYS.theme, v); } catch {} },
  };

  /* ── Challenges ── */
  const challenges = {
    get: () => get(KEYS.challenges) || deepClone(DEFAULTS.challenges),
    getDaily() {
      const c = this.get();
      const today = dateStr(0);
      if (!c || !c.daily || c.daily.date !== today) {
        const newC = Object.assign({}, c || {});
        newC.daily = generateDailyChallenge(today);
        replace(KEYS.challenges, newC);
        return newC.daily;
      }
      return c.daily;
    },
    completeTask(taskId) {
      const c = this.get();
      if (!c || !c.daily || !c.daily.tasks) return null;
      const task = c.daily.tasks.find(t => t.id === taskId);
      if (task) {
        task.progress = Math.min((task.progress || 0) + 1, task.target);
        task.completed = task.progress >= task.target;
      }
      replace(KEYS.challenges, c);
      return c.daily;
    },
  };

  /* ── Daily Reward ── */
  const dailyReward = {
    get: () => get(KEYS.dailyReward) || deepClone(DEFAULTS.dailyReward),
    set: (data) => set(KEYS.dailyReward, data),
    claim() {
      const today = dateStr(0);
      const r = this.get();
      if (r.lastClaimed === today) return null;
      const yesterday = dateStr(-1);
      const streak = (r.lastClaimed === yesterday) ? (r.streak || 0) + 1 : 1;
      const rewards = getDayReward(streak);
      replace(KEYS.dailyReward, { lastClaimed: today, streak });
      return { streak, rewards };
    },
    canClaim() { return this.get().lastClaimed !== dateStr(0); },
  };

  /* ── Statistics ── */
  const statistics = {
    get: () => get(KEYS.statistics) || deepClone(DEFAULTS.statistics),
    recordGame(game, { score, won, playTimeSeconds }) {
      const s = this.get();
      s.totalGamesPlayed = (s.totalGamesPlayed || 0) + 1;
      if (won)  s.totalGamesWon  = (s.totalGamesWon  || 0) + 1;
      if (!won) s.totalGamesLost = (s.totalGamesLost || 0) + 1;
      s.totalPlayTime = (s.totalPlayTime || 0) + (playTimeSeconds || 0);
      const day = dateStr(0);
      if (!s.dailyActivity) s.dailyActivity = {};
      const dayAct = s.dailyActivity[day] || { games: 0, time: 0 };
      dayAct.games += 1; dayAct.time += (playTimeSeconds || 0);
      s.dailyActivity[day] = dayAct;
      replace(KEYS.statistics, s);
    },
  };

  /* ── History ── */
  const history = {
    get: () => get(KEYS.history) || deepClone(DEFAULTS.history),
    addGame(game, score) {
      const h = this.get();
      const list = Array.isArray(h.recentGames) ? h.recentGames : [];
      h.recentGames = [{ game, score: score || 0, date: new Date().toISOString() }, ...list].slice(0, 10);
      replace(KEYS.history, h);
    },
    addArticle(slug) {
      const h = this.get();
      const list = (h.recentArticles || []).filter(s => s !== slug);
      h.recentArticles = [slug, ...list].slice(0, 5);
      replace(KEYS.history, h);
    },
  };

  /* ── Reset ── */
  function resetAll() { Object.values(KEYS).forEach(k => remove(k)); }
  function resetGame(game) { remove(KEYS[game]); }
  function resetProfile() {
    ['profile','achievements','statistics','challenges','history','dailyReward'].forEach(k => remove(KEYS[k]));
  }

  /* ── Helpers ── */
  function dateStr(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + (offsetDays || 0));
    return d.toISOString().slice(0, 10);
  }

  function getRank(level) {
    const ranks = ['Novice Thinker','Curious Mind','Active Learner','Focused Thinker','Sharp Mind',
      'Skilled Trainer','Memory Expert','Brain Athlete','Mental Champion','Cognitive Master','Grand Brain Trainer'];
    return ranks[Math.min(Math.floor((level || 1) / 5), ranks.length - 1)];
  }

  function generateDailyChallenge(date) {
    return {
      date,
      tasks: [
        { id:'memory',    icon:'🧠', title:'Memory Champion',  desc:'Complete 3 Memory rounds',           target:3,  progress:0, completed:false, reward:'30 Brain Points' },
        { id:'math',      icon:'➕', title:'Math Speedster',    desc:'Answer 20 math questions correctly', target:20, progress:0, completed:false, reward:'50 XP' },
        { id:'attention', icon:'🚂', title:'Train Router',      desc:'Route 10 trains correctly',          target:10, progress:0, completed:false, reward:'40 Energy' },
        { id:'vocabulary',icon:'📚', title:'Word Wizard',       desc:'Complete 5 Vocabulary rounds',       target:5,  progress:0, completed:false, reward:'20 Stars' },
      ],
    };
  }

  function getDayReward(streak) {
    const rewards = [
      { bp:10,xp:5,energy:5,stars:2 }, { bp:20,xp:10,energy:10,stars:5 },
      { bp:15,xp:20,energy:15,stars:3 },{ bp:25,xp:15,energy:20,stars:8 },
      { bp:30,xp:30,energy:25,stars:10},{ bp:50,xp:40,energy:30,stars:15},
      { bp:100,xp:80,energy:60,stars:30},
    ];
    return rewards[((streak || 1) - 1) % rewards.length];
  }

  return {
    KEYS, isAvailable,
    profile, settings, audio, theme,
    challenges, dailyReward, statistics, achievements, history,
    getGameStats, updateGameStats,
    resetAll, resetGame, resetProfile,
  };
})();

window.Storage = Storage;
