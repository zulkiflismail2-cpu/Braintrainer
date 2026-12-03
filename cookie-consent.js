const CookieConsent=(()=>{const KEY='braintrainer-cookie-consent';
function getStatus(){try{return localStorage.getItem(KEY);}catch{return null;}}
function setStatus(v){try{localStorage.setItem(KEY,v);}catch{}}
function initAds(){try{document.querySelectorAll('.adsbygoogle:not([data-adsbygoogle-status])').forEach(()=>{(window.adsbygoogle=window.adsbygoogle||[]).push({});});}catch(e){}}
function createBanner(){
  const s=getStatus();if(s){if(s==='accepted')initAds();return;}
  const b=document.createElement('div');b.id='cookie-banner';
  b.style.cssText='position:fixed;bottom:0;left:0;right:0;z-index:9998;background:rgba(13,10,26,0.98);border-top:1px solid rgba(255,255,255,0.1);backdrop-filter:blur(20px);padding:14px 20px;display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;box-shadow:0 -8px 32px rgba(0,0,0,0.5);animation:cbUp .4s ease;';
  b.innerHTML=`<style>@keyframes cbUp{from{transform:translateY(100%)}to{transform:translateY(0)}}.cb-txt{color:#B8A9D4;font-size:13px;line-height:1.5;margin:0;max-width:600px;font-family:Inter,sans-serif}.cb-txt a{color:#A855F7}.cb-btns{display:flex;gap:8px;flex-shrink:0}.cb-yes{padding:9px 22px;border-radius:10px;border:none;cursor:pointer;background:linear-gradient(135deg,#7C3AED,#A855F7);color:white;font-weight:800;font-size:13px;font-family:Nunito,sans-serif}.cb-no{padding:9px 16px;border-radius:10px;border:1px solid rgba(255,255,255,.1);background:transparent;color:#7A6B96;font-weight:700;font-size:13px;font-family:Nunito,sans-serif;cursor:pointer}</style>
  <span style="font-size:22px;flex-shrink:0">🍪</span>
  <p class="cb-txt">We use cookies to display relevant ads. Your game data is stored <strong>only on your device</strong> — we collect no personal information. <a href="/privacy-policy.html">Privacy Policy</a></p>
  <div class="cb-btns"><button class="cb-no" id="cb-no">Decline</button><button class="cb-yes" id="cb-yes">Accept</button></div>`;
  document.body.appendChild(b);
  const hide=()=>{b.style.transition='transform .3s';b.style.transform='translateY(100%)';setTimeout(()=>b.remove(),350);};
  document.getElementById('cb-yes').onclick=()=>{setStatus('accepted');hide();initAds();};
  document.getElementById('cb-no').onclick=()=>{setStatus('declined');hide();};
}
function init(){document.readyState==='loading'?document.addEventListener('DOMContentLoaded',createBanner):createBanner();}
return{init,isAccepted:()=>getStatus()==='accepted'};
})();
window.CookieConsent=CookieConsent;
CookieConsent.init();
