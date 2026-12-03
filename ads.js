/**
 * Brain Trainer — ads.js
 * Google AdSense integration helper.
 * Replace YOUR_PUB_ID and slot IDs with your actual AdSense values.
 *
 * HOW TO ACTIVATE:
 * 1. Sign up at https://adsense.google.com
 * 2. Add your site and get approved
 * 3. Replace ca-pub-XXXXXXXXXXXXXXXXX with your Publisher ID
 * 4. Replace slot IDs with actual ad unit IDs
 * 5. Uncomment the <script> tag in each HTML file
 */

const AdsManager = (() => {
  const PUB_ID = 'ca-pub-XXXXXXXXXXXXXXXXX'; // ← Replace with your Publisher ID

  const SLOTS = {
    banner_top:    'XXXXXXXXXX', // 728x90 leaderboard
    banner_bottom: 'XXXXXXXXXX', // 320x50 mobile banner
    sidebar:       'XXXXXXXXXX', // 300x250 rectangle
    in_content:    'XXXXXXXXXX', // 336x280 in-content
    game_interstitial: 'XXXXXXXXXX', // Game over panel ad
  };

  let initialized = false;

  function init() {
    if (initialized) return;
    initialized = true;
    // Push all ads on page
    try {
      const ads = document.querySelectorAll('.adsbygoogle');
      ads.forEach(() => {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      });
    } catch (e) {
      console.warn('AdSense not loaded:', e);
    }
  }

  // Show/hide bottom banner
  function showBottomBanner() {
    const el = document.getElementById('ad-bottom');
    if (el) {
      el.style.display = 'block';
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch(e) {}
    }
  }

  function hideBottomBanner() {
    const el = document.getElementById('ad-bottom');
    if (el) el.style.display = 'none';
  }

  // Inject a banner ad into any container
  function inject(containerId, slotKey, width, height) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = `
      <div style="text-align:center;padding:4px 0">
        <div style="font-size:10px;color:#4B3D6E;text-transform:uppercase;letter-spacing:.06em;margin-bottom:2px">Advertisement</div>
        <ins class="adsbygoogle"
             style="display:inline-block;width:${width}px;height:${height}px;max-width:100%"
             data-ad-client="${PUB_ID}"
             data-ad-slot="${SLOTS[slotKey] || 'XXXXXXXXXX'}"></ins>
      </div>
    `;
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch(e) {}
  }

  return { init, showBottomBanner, hideBottomBanner, inject, PUB_ID, SLOTS };
})();

window.AdsManager = AdsManager;

// Auto-init on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  // Only init if AdSense script is loaded
  if (window.adsbygoogle) AdsManager.init();
});
