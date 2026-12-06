(function () {
  // 1. Register PWA Service Worker
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }

  // 2. PWA Install Prompt Handler
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    const btn = document.getElementById('yaye-pwa-install-btn');
    if (btn) {
      btn.style.display = 'inline-flex';
      btn.onclick = async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        deferredPrompt = null;
        btn.style.display = 'none';
      };
    }
  });

  // 3. Dark / Light Mode Toggle (Persists in localStorage)
  const savedTheme = localStorage.getItem('yaye-theme');
  if (savedTheme === 'dark') {
    document.documentElement.classList.add('yaye-dark');
  }

  window.toggleYayeTheme = function () {
    const isDark = document.documentElement.classList.toggle('yaye-dark');
    localStorage.setItem('yaye-theme', isDark ? 'dark' : 'light');
    showYayeToast(isDark ? '🌙 ጨለማ ገጽታ (Dark Mode) በርቷል' : '☀️ ብርሃን ገጽታ (Light Mode) በርቷል');
  };

  // 4. Toast Notification System
  window.showYayeToast = function (msg, borderColor = '#22c55e') {
    let container = document.getElementById('yaye-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'yaye-toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'yaye-toast';
    toast.style.borderLeftColor = borderColor;
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3400);
  };

  // Auto-show toast if URL has ?saved=1 or ?ok=1
  const params = new URLSearchParams(window.location.search);
  if (params.get('saved') || params.get('ok') || params.get('success')) {
    window.addEventListener('DOMContentLoaded', () => {
      showYayeToast('✅ መረጃዎ በተሳካ ሁኔታ ተመዝግቧል!');
    });
  }

  // 5. Animated Stat Counters (0 -> Target)
  function runCounters() {
    document.querySelectorAll('[data-count]').forEach((el) => {
      const target = parseInt(el.getAttribute('data-count'), 10) || 0;
      const duration = 900;
      const start = performance.now();
      function step(now) {
        const progress = Math.min((now - start) / duration, 1);
        el.textContent = Math.floor(progress * target).toLocaleString();
        if (progress < 1) requestAnimationFrame(step);
        else el.textContent = target.toLocaleString();
      }
      requestAnimationFrame(step);
    });
  }

  // 6. Live Sunday Worship / Event Countdown Timer
  function startCountdown() {
    const box = document.getElementById('yaye-countdown');
    if (!box) return;
    function getNextSundayMorning() {
      const now = new Date();
      const target = new Date(now);
      const day = now.getDay();
      const diff = (7 - day) % 7;
      target.setDate(now.getDate() + (diff === 0 && now.getHours() >= 9 ? 7 : diff));
      target.setHours(9, 0, 0, 0);
      return target;
    }
    const targetDate = getNextSundayMorning();
    setInterval(() => {
      const diff = Math.max(0, targetDate - new Date());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = String(v).padStart(2, '0'); };
      set('cd-days', d);
      set('cd-hours', h);
      set('cd-mins', m);
      set('cd-secs', s);
    }, 1000);
  }

  // 7. Interactive Prayer Wall Counter ("🙏 አብሬ ጸልያለሁ")
  window.prayForRequest = async function (id, btn) {
    try {
      btn.disabled = true;
      const res = await fetch(`/api/pray/${id}`, { method: 'POST' });
      const data = await res.json();
      if (data && typeof data.prayed_count !== 'undefined') {
        btn.innerHTML = `🙏 አብሬ ጸልያለሁ (${data.prayed_count})`;
        showYayeToast('🙏 ጸሎትዎ ተመዝግቧል! እግዚአብሔር ይባርክዎ።');
      }
    } catch (_) {
      btn.disabled = false;
    }
  };

  // 8. Inject Floating Mobile Bottom Navigation Bar
  function injectMobileNav() {
    if (document.querySelector('.yaye-mobile-nav')) return;
    const p = window.location.pathname;
    const nav = document.createElement('nav');
    nav.className = 'yaye-mobile-nav no-print';
    nav.innerHTML = `
      <a href="/" class="${p === '/' ? 'active' : ''}">🏠<span>መነሻ</span></a>
      <a href="/public-hub" class="${p.startsWith('/public-hub') ? 'active' : ''}">📢<span>ማስታወቂያ</span></a>
      <a href="/prayer-wall" class="${p.startsWith('/prayer-wall') ? 'active' : ''}">🙏<span>ጸሎት</span></a>
      <a href="/special-gifts" class="${p.startsWith('/special-gifts') ? 'active' : ''}">🎁<span>ስጦታ</span></a>
      <a href="/login" class="${p.startsWith('/login') ? 'active' : ''}">🔐<span>መሪዎች</span></a>
    `;
    document.body.appendChild(nav);
  }

  window.addEventListener('DOMContentLoaded', () => {
    runCounters();
    startCountdown();
    injectMobileNav();
  });
})();
