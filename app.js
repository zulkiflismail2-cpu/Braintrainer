/**
 * Brain Trainer — app.js
 * Core application: init, loading screen, toasts, confetti,
 * motivational messages, navigation scroll, search, PWA install,
 * reveal animations, and profile bootstrapping.
 */

const App = (() => {
  /* ── Motivational Messages ── */
  const MESSAGES = [
    'Excellent!','Amazing!','Outstanding!','Fantastic!','Brilliant!',
    'Great Job!','Incredible!','Well Done!','Super!','Perfect!',
    'Unstoppable!','Keep Going!','Brain Power!','You Rock!','Awesome!',
    'Mind Sharp!','Focus Master!','Great Focus!','Spectacular!','Superb!',
  ];

  let msgIndex      = Math.floor(Math.random() * MESSAGES.length);
  let pwaInstall    = null;   // deferred install prompt
  let sessionStart  = Date.now();

  /* ============================================================
     LOADING SCREEN
     ============================================================ */
  function initLoadingScreen() {
    const screen = document.getElementById('loading-screen');
    if (!screen) return;

    const bar    = screen.querySelector('.loading-screen__bar');
    const status = screen.querySelector('.loading-screen__status');

    const steps = [
      { pct: 20,  msg: 'Loading design system…'   },
      { pct: 45,  msg: 'Preparing games…'          },
      { pct: 65,  msg: 'Loading your profile…'     },
      { pct: 82,  msg: 'Almost ready…'             },
      { pct: 100, msg: 'Welcome to Brain Trainer!'  },
    ];

    let i = 0;
    const step = () => {
      if (i >= steps.length) return;
      const { pct, msg } = steps[i++];
      if (bar)    bar.style.width    = pct + '%';
      if (status) status.textContent = msg;
      if (i < steps.length) setTimeout(step, 250 + Math.random() * 150);
      else setTimeout(hideLoadingScreen, 400);
    };
    setTimeout(step, 100);
  }

  function hideLoadingScreen() {
    const screen = document.getElementById('loading-screen');
    if (!screen) return;
    screen.classList.add('hidden');
    setTimeout(() => screen.remove(), 700);
  }

  /* ============================================================
     NAVIGATION
     ============================================================ */
  function initNavigation() {
    const nav = document.querySelector('.nav');
    if (!nav) return;

    // Scroll → solid nav
    const onScroll = () => {
      nav.classList.toggle('scrolled', window.scrollY > 20);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Mobile menu
    const toggleBtn  = document.getElementById('nav-mobile-toggle');
    const closeBtn   = document.getElementById('nav-mobile-close');
    const mobileMenu = document.getElementById('nav-mobile-menu');

    if (toggleBtn && mobileMenu) {
      toggleBtn.addEventListener('click', () => {
        mobileMenu.classList.toggle('open');
        document.body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
        toggleBtn.setAttribute('aria-expanded', mobileMenu.classList.contains('open'));
      });
    }

    if (closeBtn && mobileMenu) {
      closeBtn.addEventListener('click', () => {
        mobileMenu.classList.remove('open');
        document.body.style.overflow = '';
      });
    }

    // Close mobile menu on link click
    document.querySelectorAll('.nav__mobile-link').forEach(link => {
      link.addEventListener('click', () => {
        mobileMenu?.classList.remove('open');
        document.body.style.overflow = '';
      });
    });

    // Theme toggles
    document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        const next = ThemeManager.toggle();
        AudioManager.play('click');
        showToast(`${next === 'dark' ? '🌙 Dark' : '☀️ Light'} mode`, 'Theme updated', 'info');
      });
    });

    // Active link highlight
    const currentPath = location.pathname.replace(/\/$/, '') || '/';
    document.querySelectorAll('.nav__link, .nav__mobile-link').forEach(link => {
      const href = link.getAttribute('href');
      if (!href) return;
      const linkPath = href.replace(/\/$/, '') || '/';
      if (currentPath.endsWith(linkPath) && linkPath !== '/index.html' || href === 'index.html' && (currentPath === '/' || currentPath.endsWith('index.html'))) {
        link.classList.add('active');
      }
    });
  }

  /* ============================================================
     SEARCH
     ============================================================ */
  const SEARCH_INDEX = [
    { title: 'Memory Trainer',  url: 'games/memory.html',     icon: '🧠', cat: 'Game'     },
    { title: 'Math Trainer',    url: 'games/math.html',       icon: '➕', cat: 'Game'     },
    { title: 'Attention Trainer',url:'games/attention.html',  icon: '🚂', cat: 'Game'     },
    { title: 'Vocabulary Trainer',url:'games/vocabulary.html',icon: '📚', cat: 'Game'     },
    { title: 'Brain Benefits',  url: 'benefits/memory-benefits.html', icon: '💡', cat: 'Benefits' },
    { title: 'Improve Memory',  url: 'blog/improve-memory.html',      icon: '📖', cat: 'Blog'    },
    { title: 'Brain Training Benefits', url: 'blog/brain-training-benefits.html', icon: '📖', cat: 'Blog' },
    { title: 'Mental Math Tips',url: 'blog/mental-math-tips.html',    icon: '📖', cat: 'Blog'    },
    { title: 'Vocabulary Improvement',url:'blog/vocabulary-improvement.html', icon: '📖', cat: 'Blog' },
    { title: 'User Profile',    url: 'profile/index.html',    icon: '👤', cat: 'Profile'  },
    { title: 'Leaderboard',     url: 'leaderboard/index.html',icon: '🏆', cat: 'Rank'     },
    { title: 'Settings',        url: 'settings/index.html',  icon: '⚙️', cat: 'Settings' },
    { title: 'FAQ',             url: 'faq.html',              icon: '❓', cat: 'Help'     },
    { title: 'About',           url: 'about.html',            icon: 'ℹ️', cat: 'About'   },
    { title: 'Contact',         url: 'contact.html',          icon: '✉️', cat: 'Contact' },
    { title: 'Privacy Policy',  url: 'privacy-policy.html',  icon: '🔒', cat: 'Legal'    },
    { title: 'Terms',           url: 'terms-and-conditions.html', icon: '📋', cat: 'Legal' },
  ];

  function initSearch() {
    const modal      = document.getElementById('search-modal');
    const input      = document.getElementById('search-input');
    const results    = document.getElementById('search-results');
    const searchBtns = document.querySelectorAll('[data-search-trigger]');

    if (!modal || !input || !results) return;

    const open = () => {
      modal.classList.add('open');
      input.focus();
      renderResults('');
    };

    const close = () => {
      modal.classList.remove('open');
      input.value = '';
    };

    searchBtns.forEach(btn => btn.addEventListener('click', open));

    modal.addEventListener('click', e => { if (e.target === modal) close(); });

    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); open(); }
      if (e.key === 'Escape') close();
    });

    input.addEventListener('input', () => renderResults(input.value.trim()));

    function renderResults(query) {
      const q   = query.toLowerCase();
      const hits = q
        ? SEARCH_INDEX.filter(item =>
            item.title.toLowerCase().includes(q) || item.cat.toLowerCase().includes(q)
          )
        : SEARCH_INDEX.slice(0, 8);

      if (!hits.length) {
        results.innerHTML = `<div class="search-empty">No results for "<strong>${escapeHtml(query)}</strong>"</div>`;
        return;
      }

      results.innerHTML = hits.map(item => `
        <a class="search-result" href="${resolveUrl(item.url)}">
          <span class="search-result__icon">${item.icon}</span>
          <span class="search-result__content">
            <span class="search-result__title">${item.title}</span>
            <span class="search-result__sub">${item.cat}</span>
          </span>
        </a>
      `).join('');
    }
  }

  /* ============================================================
     TOAST NOTIFICATIONS
     ============================================================ */
  function showToast(title, message = '', type = 'info', duration = 4000) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️', achievement: '🏆' };

    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'polite');
    toast.innerHTML = `
      <span class="toast__icon">${icons[type] || icons.info}</span>
      <div class="toast__content">
        <div class="toast__title">${escapeHtml(title)}</div>
        ${message ? `<div class="toast__message">${escapeHtml(message)}</div>` : ''}
      </div>
      <button class="btn--icon" style="width:1.5rem;height:1.5rem;font-size:.7rem;flex-shrink:0" aria-label="Dismiss">✕</button>
    `;

    const dismiss = () => {
      toast.classList.add('removing');
      setTimeout(() => toast.remove(), 300);
    };

    toast.querySelector('button').addEventListener('click', dismiss);
    container.appendChild(toast);

    if (duration > 0) setTimeout(dismiss, duration);
    return toast;
  }

  /* ============================================================
     MOTIVATIONAL MESSAGE (fullscreen pop)
     ============================================================ */
  function showMotivationalMessage(text) {
    const el = document.getElementById('motivational-message');
    if (!el) return;
    el.textContent = text || getMotivationalMessage();
    el.classList.remove('show');
    void el.offsetWidth; // reflow
    el.classList.add('show');
    el.addEventListener('animationend', () => el.classList.remove('show'), { once: true });
  }

  function getMotivationalMessage() {
    const msg = MESSAGES[msgIndex % MESSAGES.length];
    msgIndex++;
    return msg;
  }

  /* ============================================================
     CONFETTI
     ============================================================ */
  function launchConfetti(duration = 2500) {
    const canvas = document.getElementById('confetti-canvas')
      || (() => {
        const c = document.createElement('canvas');
        c.id = 'confetti-canvas';
        document.body.appendChild(c);
        return c;
      })();

    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;

    const ctx      = canvas.getContext('2d');
    if (!ctx) { return () => {}; }
    const pieces   = [];
    const colors   = ['#7C3AED','#A855F7','#3B82F6','#F59E0B','#10B981','#F43F5E','#EC4899','#06B6D4'];
    const count    = 120;
    let   animId   = null;
    let   startTime= null;

    for (let i = 0; i < count; i++) {
      pieces.push({
        x:     Math.random() * canvas.width,
        y:     Math.random() * -canvas.height * 0.5,
        w:     6 + Math.random() * 8,
        h:     4 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot:   Math.random() * 360,
        vx:    (Math.random() - 0.5) * 4,
        vy:    2 + Math.random() * 4,
        vr:    (Math.random() - 0.5) * 6,
        opacity: 1,
      });
    }

    function draw(timestamp) {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let alive = false;
      pieces.forEach(p => {
        p.x   += p.vx;
        p.y   += p.vy;
        p.rot += p.vr;
        p.vy  += 0.08;  // gravity

        if (elapsed > duration - 600) {
          p.opacity = Math.max(0, p.opacity - 0.015);
        }

        if (p.y < canvas.height + 20) alive = true;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot * Math.PI / 180);
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle   = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });

      if (alive && elapsed < duration + 1000) {
        animId = requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    animId = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(animId); ctx.clearRect(0,0,canvas.width,canvas.height); };
  }

  /* ============================================================
     REWARD POPUP
     ============================================================ */
  function showRewardPopup({ icon = '🏆', title = 'Reward!', amount = '', label = '' }) {
    let popup = document.getElementById('reward-popup');
    if (!popup) {
      popup = document.createElement('div');
      popup.id = 'reward-popup';
      popup.className = 'reward-popup';
      popup.innerHTML = `
        <div class="reward-popup__icon"></div>
        <div class="reward-popup__title"></div>
        <div class="reward-popup__amount"></div>
        <div class="reward-popup__label"></div>
      `;
      document.body.appendChild(popup);
    }

    popup.querySelector('.reward-popup__icon').textContent   = icon;
    popup.querySelector('.reward-popup__title').textContent  = title;
    popup.querySelector('.reward-popup__amount').textContent = amount;
    popup.querySelector('.reward-popup__label').textContent  = label;

    popup.classList.remove('show');
    void popup.offsetWidth;
    popup.classList.add('show');
  }

  /* ============================================================
     ANIMATED COUNTERS
     ============================================================ */
  function animateCounter(el, target, duration = 1200, prefix = '', suffix = '') {
    if (!el) return;
    const start    = parseInt(el.textContent.replace(/\D/g, '')) || 0;
    const startTime= performance.now();

    const update = (now) => {
      const elapsed  = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased    = 1 - Math.pow(1 - progress, 3); // ease out cubic
      const value    = Math.round(start + (target - start) * eased);
      el.textContent = prefix + value.toLocaleString() + suffix;
      if (progress < 1) requestAnimationFrame(update);
    };

    requestAnimationFrame(update);
  }

  /* ============================================================
     INTERSECTION OBSERVER — REVEAL
     ============================================================ */
  function initRevealAnimations() {
    if (!window.IntersectionObserver) return;

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry, i) => {
        if (entry.isIntersecting) {
          const delay = entry.target.dataset.revealDelay || 0;
          setTimeout(() => entry.target.classList.add('visible'), parseInt(delay));
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    document.querySelectorAll('.reveal').forEach((el, i) => {
      if (!el.dataset.revealDelay) el.dataset.revealDelay = i * 60;
      io.observe(el);
    });
  }

  /* ============================================================
     PWA INSTALL
     ============================================================ */
  function initPWA() {
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      pwaInstall = e;
      document.querySelectorAll('[data-install-btn]').forEach(btn => {
        btn.classList.remove('hidden');
        btn.addEventListener('click', installApp);
      });
    });

    window.addEventListener('appinstalled', () => {
      pwaInstall = null;
      document.querySelectorAll('[data-install-btn]').forEach(btn => btn.classList.add('hidden'));
      showToast('App Installed!', 'Brain Trainer is now on your home screen.', 'success');
    });
  }

  async function installApp() {
    if (!pwaInstall) return;
    pwaInstall.prompt();
    const { outcome } = await pwaInstall.userChoice;
    if (outcome === 'accepted') pwaInstall = null;
  }

  /* ============================================================
     DAILY REWARD POPUP
     ============================================================ */
  function checkDailyReward() {
    const result = Storage.dailyReward.claim();
    if (!result) return;

    const { streak, rewards } = result;
    // Apply rewards to profile
    Storage.profile.addReward('brainPoints', rewards.bp);
    Storage.profile.addReward('mathXP',      rewards.xp);
    Storage.profile.addReward('energy',      rewards.energy);
    Storage.profile.addReward('stars',       rewards.stars);

    setTimeout(() => {
      showToast(
        `🎁 Daily Reward — Day ${streak}!`,
        `+${rewards.bp} Brain Points, +${rewards.xp} XP, +${rewards.stars} Stars`,
        'achievement',
        6000
      );
      AudioManager.play('reward');
    }, 1500);
  }

  /* ============================================================
     PROFILE BOOTSTRAP
     ============================================================ */
  function bootstrapProfile() {
    const p = Storage.profile.get();
    // If first visit — show welcome toast
    if (!p.lastPlayDate) {
      setTimeout(() => {
        showToast('👋 Welcome to Brain Trainer!', 'Your journey to a sharper mind begins now.', 'success', 5000);
      }, 2000);
    }
    // Update streak
    Storage.profile.updateStreak();
    // Populate any profile elements on page
    updateProfileUI(p);
  }

  function updateProfileUI(p) {
    const profile = p || Storage.profile.get();
    document.querySelectorAll('[data-profile-name]').forEach(el => {
      el.textContent = profile.name;
    });
    document.querySelectorAll('[data-profile-avatar]').forEach(el => {
      el.textContent = profile.avatar;
    });
    document.querySelectorAll('[data-profile-level]').forEach(el => {
      el.textContent = 'Level ' + profile.level;
    });
    document.querySelectorAll('[data-profile-streak]').forEach(el => {
      el.textContent = profile.streak;
    });
    document.querySelectorAll('[data-profile-bp]').forEach(el => {
      el.textContent = profile.brainPoints.toLocaleString();
    });
    document.querySelectorAll('[data-profile-xp]').forEach(el => {
      el.textContent = profile.mathXP.toLocaleString();
    });
    document.querySelectorAll('[data-profile-stars]').forEach(el => {
      el.textContent = profile.stars.toLocaleString();
    });
    document.querySelectorAll('[data-profile-energy]').forEach(el => {
      el.textContent = profile.energyPoints.toLocaleString();
    });
  }

  /* ============================================================
     SESSION TRACKING
     ============================================================ */
  function startSession() {
    sessionStart = Date.now();
    Storage.statistics.get().sessionStart = sessionStart;
  }

  function endSession() {
    const seconds = Math.round((Date.now() - sessionStart) / 1000);
    if (seconds > 5) Storage.profile.addPlayTime(seconds);
  }

  /* ============================================================
     UTILITY
     ============================================================ */
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function resolveUrl(relative) {
    // Determine depth from current URL
    const depth = (location.pathname.match(/\//g) || []).length - 1;
    const prefix = depth > 1 ? '../'.repeat(depth - 1) : '';
    return prefix + relative;
  }

  function formatTime(seconds) {
    if (seconds < 60) return `${seconds}s`;
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return s ? `${m}m ${s}s` : `${m}m`;
  }

  function formatDate(isoStr) {
    if (!isoStr) return '—';
    return new Date(isoStr).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  /* ============================================================
     HOMEPAGE-SPECIFIC: Animated Stats & Game Card Scores
     ============================================================ */
  function initHomepageStats() {
    // Animate the global stat counters
    const stats = document.querySelectorAll('[data-count-to]');
    if (!stats.length) return;

    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const el     = entry.target;
          const target = parseInt(el.dataset.countTo);
          const suffix = el.dataset.countSuffix || '';
          animateCounter(el, target, 1400, '', suffix);
          io.unobserve(el);
        }
      });
    }, { threshold: 0.5 });

    stats.forEach(el => io.observe(el));

    // Update game cards with personal best scores
    const games = ['memory','math','attention','vocabulary'];
    games.forEach(game => {
      const gs  = Storage.getGameStats(game);
      const el  = document.querySelector(`[data-game-score="${game}"]`);
      if (el) el.textContent = gs?.highScore?.toLocaleString() || '—';
      const lvl = document.querySelector(`[data-game-level="${game}"]`);
      if (lvl) lvl.textContent = gs?.highLevel || 1;
    });

    // Daily challenges
    const daily = Storage.challenges.getDaily();
    const taskEls = document.querySelectorAll('[data-challenge-task]');
    taskEls.forEach(el => {
      const id   = el.dataset.challengeTask;
      const task = daily.tasks.find(t => t.id === id);
      if (!task) return;
      const prog  = el.querySelector('.daily-challenge-card__progress-text span:last-child');
      const bar   = el.querySelector('.progress__bar');
      if (prog) prog.textContent = `${task.progress}/${task.target}`;
      if (bar)  bar.style.width  = `${(task.progress / task.target) * 100}%`;
    });
  }

  /* ============================================================
     FULLSCREEN
     ============================================================ */
  function toggleFullscreen(el) {
    if (!document.fullscreenElement) {
      (el || document.documentElement).requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  /* ============================================================
     PROGRESS BAR INIT (animate on page load)
     ============================================================ */
  function initProgressBars() {
    document.querySelectorAll('.progress__bar[data-progress]').forEach(bar => {
      const val = parseFloat(bar.dataset.progress);
      setTimeout(() => { bar.style.width = val + '%'; }, 300);
    });
  }

  /* ============================================================
     FAQ ACCORDION
     ============================================================ */
  function initFAQ() {
    document.querySelectorAll('.faq-item details').forEach(detail => {
      detail.addEventListener('toggle', () => {
        if (detail.open) AudioManager.play('click');
      });
    });
  }

  /* ============================================================
     SHARE FEATURE
     ============================================================ */
  async function shareScore({ game, score, level }) {
    const text = `🧠 I scored ${score} on ${game} Trainer (Level ${level}) on Brain Trainer! Play free at braintrainer.pages.dev`;
    if (navigator.share) {
      try { await navigator.share({ title: 'Brain Trainer Score', text }); } catch { /* user cancelled */ }
    } else {
      await navigator.clipboard.writeText(text).catch(() => {});
      showToast('Copied!', 'Score copied to clipboard.', 'success');
    }
  }

  /* ============================================================
     ACCESSIBILITY — Focus rings & reduced motion
     ============================================================ */
  function initAccessibility() {
    const s = Storage.settings.get();
    if (s.reducedMotion)  document.documentElement.dataset.reducedMotion  = 'true';
    if (s.largeText)      document.documentElement.dataset.largeText      = 'true';
    if (s.highContrast)   document.documentElement.dataset.highContrast   = 'true';

    // Keyboard detection — show focus rings only when keyboard is used
    document.addEventListener('mousedown', () => document.documentElement.classList.remove('keyboard-nav'));
    document.addEventListener('keydown', e => {
      if (e.key === 'Tab') document.documentElement.classList.add('keyboard-nav');
    });
  }

  /* ============================================================
     SERVICE WORKER
     ============================================================ */
  function initServiceWorker() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => { /* fail silently */ });
    }
  }

  /* ============================================================
     MAIN INIT
     ============================================================ */
  function init() {
    // 1. Loading screen
    initLoadingScreen();

    // 2. Theme (already applied by theme.js at parse time, but ensure toggles work)
    // (ThemeManager.init() is called in theme.js)

    // 3. Accessibility settings
    initAccessibility();

    // 4. Navigation
    initNavigation();

    // 5. Audio
    AudioManager.init();

    // 6. Search
    initSearch();

    // 7. PWA
    initPWA();

    // 8. Profile
    bootstrapProfile();

    // 9. Daily reward
    checkDailyReward();

    // 10. Reveal animations
    initRevealAnimations();

    // 11. Progress bars
    initProgressBars();

    // 12. FAQ
    initFAQ();

    // 13. Homepage-specific
    if (document.querySelector('[data-count-to]')) {
      initHomepageStats();
    }

    // 14. Session
    startSession();
    window.addEventListener('beforeunload', endSession);

    // 15. Service worker
    initServiceWorker();

    // Add motivational message element to body if missing
    if (!document.getElementById('motivational-message')) {
      const el = document.createElement('div');
      el.id = 'motivational-message';
      el.className = 'motivational-message';
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'true');
      document.body.appendChild(el);
    }
  }

  /* ============================================================
     PUBLIC API
     ============================================================ */
  return {
    init,
    showToast,
    showMotivationalMessage,
    getMotivationalMessage,
    launchConfetti,
    showRewardPopup,
    animateCounter,
    updateProfileUI,
    toggleFullscreen,
    shareScore,
    escapeHtml,
    formatTime,
    formatDate,
  };
})();

window.App = App;

// Auto-init on DOM ready
document.addEventListener('DOMContentLoaded', () => App.init());
