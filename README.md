# 🧠 Brain Trainer

## 🚀 Upload to GitHub (quick steps)

1. Create a new repository on github.com (e.g. `BrainTrainer`).
2. Click **Add file → Upload files**, then drag in **everything inside this folder**
   (`index.html`, `games/`, `assets/`, `blog/`, etc. — `index.html` must be at the repo root).
3. Click **Commit changes**.
4. Deploy free on **Cloudflare Pages**: Create project → connect the repo → leave build command empty → output directory `/`.

Or with Git:

```bash
git init
git add .
git commit -m "Brain Trainer"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/BrainTrainer.git
git push -u origin main
```

> Note: offline/PWA features expect the site at a domain root (Cloudflare Pages, or a GitHub Pages repo named `YOUR-USERNAME.github.io`). The games themselves work anywhere.

---


**Free, privacy-first brain training platform.**
Train memory, mental math, attention, and vocabulary — no account, no payment, no downloads.

🌐 **Live site:** [braintrainer.pages.dev](https://braintrainer.pages.dev)

---

## ✨ Features

| Feature | Details |
|---|---|
| 🎮 **4 Brain Games** | Memory, Math, Attention, Vocabulary |
| 🔒 **Zero Data Collection** | Everything stored locally in your browser |
| 📲 **PWA** | Installable, works offline |
| ♿ **Accessible** | WCAG 2.2 AA compliant |
| 🌙 **Dark + Light Mode** | Follows OS preference, manual toggle |
| 📱 **Fully Responsive** | Mobile-first, 320px to 4K |
| 🏆 **Achievements & Streaks** | 30+ achievements, daily challenges |
| ⚡ **Fast** | Pure HTML/CSS/JS, no frameworks, no libraries |
| 🆓 **Free Forever** | No premium tier, no ads, no BS |

---

## 🗂 Project Structure

```
BrainTrainer/
│
├── index.html                    # Homepage
├── about.html                    # About page
├── contact.html                  # Contact form
├── privacy-policy.html           # Privacy policy
├── terms-and-conditions.html     # Terms
├── faq.html                      # FAQ (with JSON-LD schema)
├── 404.html                      # Error page
├── manifest.json                 # PWA manifest
├── sw.js                         # Service worker (offline support)
├── robots.txt                    # Crawler instructions
├── sitemap.xml                   # XML sitemap for SEO
├── browserconfig.xml             # Windows tile config
│
├── games/
│   ├── memory.html               # Memory Trainer
│   ├── math.html                 # Math Trainer
│   ├── attention.html            # Attention Trainer
│   └── vocabulary.html           # Vocabulary Trainer
│
├── benefits/
│   ├── memory-benefits.html      # Memory training science
│   ├── math-benefits.html        # Math training science
│   ├── attention-benefits.html   # Attention training science
│   └── vocabulary-benefits.html  # Vocabulary training science
│
├── blog/
│   ├── improve-memory.html       # 10 Ways to Improve Memory
│   ├── brain-training-benefits.html
│   ├── mental-math-tips.html     # 5 Mental Math Tricks
│   ├── vocabulary-improvement.html
│   └── improve-attention.html    # 7 Ways to Improve Focus
│
├── profile/
│   └── index.html                # User profile dashboard
│
├── leaderboard/
│   └── index.html                # Leaderboard (personal + showcase)
│
├── settings/
│   └── index.html                # Settings panel
│
└── assets/
    ├── css/
    │   ├── main.css              # Design system, tokens, components
    │   ├── homepage.css          # Hero, sections, homepage UI
    │   ├── games.css             # Shared game UI + game-specific styles
    │   ├── animations.css        # All keyframes and animation utilities
    │   ├── responsive.css        # Mobile-first breakpoints
    │   ├── utilities.css         # Utility helper classes
    │   ├── profile.css           # Profile dashboard styles
    │   └── blog.css              # Blog article styles
    │
    └── js/
        ├── storage.js            # All LocalStorage reads/writes
        ├── theme.js              # Dark/light mode management
        ├── audio.js              # Web Audio API sound manager
        ├── app.js                # Core app init, toast, confetti, etc.
        ├── achievements.js       # Achievement definitions + unlock logic
        │
        └── games/
            ├── memory.js         # Memory Trainer game logic
            ├── math.js           # Math Trainer game logic
            ├── attention.js      # Attention Trainer (canvas) game logic
            └── vocabulary.js     # Vocabulary Trainer drag-and-drop logic
```

---

## 🎮 Game Specifications

### 🧠 Memory Trainer
- Fixed 5×5 grid (never changes)
- Pattern highlighted for **10 seconds**
- Player clicks the remembered cells
- Wrong answer: lives -1, pattern re-shown for 5 seconds
- **5 lives** per session
- Reward: **🧠 Brain Points**
- Difficulty: pattern complexity only (more cells, more complexity)

### ➕ Math Trainer
- Balloons fall from the top with **addition/subtraction** equations only
- Player types answer + presses Enter
- Balloon pops on correct answer
- Wrong answer or missed balloon: lives -1
- **5 lives** per session
- Reward: **⭐ XP** with combo multiplier
- Difficulty: speed increases, number size increases

### 🚂 Attention Trainer
- Canvas-based train routing game
- Train moves automatically; player switches tracks
- **Arrow keys** or **route buttons** to switch
- Correct route: Energy earned
- Wrong route: lives -1
- **5 lives** per session
- Reward: **⚡ Energy**
- Difficulty: speed increases, up to 4 routes (never 5+)

### 📚 Vocabulary Trainer
- Words appear in random order
- Player **drags and drops** to sort A→Z
- **15-second timer** (fixed, never changes)
- Antonym card shown between rounds (educational bonus)
- Wrong/time-up: lives -1
- **5 lives** per session
- Reward: **🌟 Stars** (more for faster completion)
- Difficulty: word complexity increases

---

## 🚀 Deployment

### Cloudflare Pages

1. Push this folder to a GitHub/GitLab repo
2. Go to [Cloudflare Pages](https://pages.cloudflare.com)
3. Connect your repo
4. Build command: *(none — static site)*
5. Build output directory: `/` (root)
6. Done — auto-deploys on push

### GitHub Pages

1. Push to a GitHub repo
2. Settings → Pages → Source: Deploy from branch
3. Branch: `main`, folder: `/` (root)
4. Custom domain: `braintrainer.pages.dev` (optional)

### Manual Hosting

Upload all files to any static web host. The site has no server-side dependencies — it works from any file server, CDN, or even `file://` locally (PWA features require HTTPS).

---

## 🎨 Design System

### Colors (CSS variables)
```css
--color-primary:        #7C3AED   /* Main purple */
--color-primary-light:  #A855F7   /* Lighter purple */
--color-accent:         #F59E0B   /* Amber/gold */
--color-success:        #10B981   /* Green */
--color-error:          #F43F5E   /* Red */
--color-secondary:      #3B82F6   /* Blue (Math game) */
--color-attention:      #059669   /* Green (Attention game) */
```

### Fonts
- **Display/Headings:** Nunito (Google Fonts)
- **Body:** Inter (Google Fonts)
- **Scores/Numbers:** JetBrains Mono (Google Fonts)

### Dark mode
Controlled by `data-theme="dark|light"` on `<html>`. Applied immediately via inline `<script>` before render to prevent flash.

---

## 🔧 Customisation

### Changing colours
Edit CSS custom properties in `assets/css/main.css` under `:root` and `[data-theme="dark"]` / `[data-theme="light"]`.

### Updating blog content
1. Copy any existing blog file (e.g., `blog/improve-memory.html`)
2. Edit the content inside `.article-body` or `.article-content`
3. Update `<title>`, `<meta name="description">`, and `<link rel="canonical">`
4. Add to `sitemap.xml`

### Adding game difficulty levels
Edit the `levelConfig(level)` function in each game's JS file (`assets/games/*.js`).

### Adjusting achievement thresholds
Edit `DEFINITIONS` array in `assets/js/achievements.js`.

### Changing word lists (Vocabulary)
Edit `WORD_SETS` in `assets/games/vocabulary.js`. Add arrays to any difficulty tier.

### Changing math difficulty
Edit `levelConfig(level)` in `assets/games/math.js`. Adjust `maxNum` and `speed`.

### Updating daily challenges
Edit `generateDailyChallenge()` in `assets/js/storage.js`.

---

## 📱 PWA

The service worker (`sw.js`) caches all static assets on first visit and serves them from cache on subsequent visits — enabling offline play.

PWA icons should be placed in `assets/icons/favicon/` at these sizes:
`icon-72.png`, `icon-96.png`, `icon-128.png`, `icon-144.png`, `icon-152.png`, `icon-192.png`, `icon-384.png`, `icon-512.png`

All icons should use the brain emoji on a purple gradient background matching the brand.

---

## ♿ Accessibility

- WCAG 2.2 Level AA target
- All interactive elements keyboard-accessible
- ARIA labels on game boards, HUD, modals
- Visible focus indicators (`:focus-visible`)
- `aria-live` regions for score updates and status messages
- High contrast mode toggle in Settings
- Reduced motion toggle in Settings (respects `prefers-reduced-motion`)
- Large text toggle in Settings
- Semantic HTML throughout (header, nav, main, section, article, footer)
- One `<h1>` per page
- Meaningful `alt` attributes on all images
- Screen reader compatible game states

---

## 🔒 Privacy

Brain Trainer collects **zero personal data**.

- No analytics
- No cookies
- No third-party trackers
- No server-side components
- All data stored in browser's `localStorage`
- Data can be fully deleted via Settings → Reset Everything

The only external request is loading Google Fonts. If you want to avoid this, download the fonts and serve them locally, then remove the `<link>` tags from each HTML file.

---

## 🛠 Local Development

No build step required. Open any HTML file directly in a browser, or serve with any local HTTP server:

```bash
# Python (built-in)
python3 -m http.server 8080

# Node.js (npx)
npx serve .

# PHP (built-in)
php -S localhost:8080
```

Then visit `http://localhost:8080`.

Note: PWA features (service worker, install prompt) require HTTPS in production. They will not work on `http://localhost` in most browsers.

---

## 📄 Licence

Brain Trainer is **free to use** for personal and educational purposes.

All original code and content © 2025 Brain Trainer.

---

## 🤝 Contributing

This is a static site — contributions via pull request are welcome for:
- Bug fixes
- Accessibility improvements
- New blog articles
- Translations
- Additional word lists for Vocabulary Trainer

Please open an issue to discuss larger changes before implementing.

---

**Made with ❤️ for curious minds worldwide.**
