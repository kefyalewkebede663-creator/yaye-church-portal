(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    });
  }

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

  if (localStorage.getItem('yaye-theme') === 'dark') {
    document.documentElement.classList.add('yaye-dark');
  }

  window.toggleYayeTheme = function () {
    const isDark = document.documentElement.classList.toggle('yaye-dark');
    localStorage.setItem('yaye-theme', isDark ? 'dark' : 'light');
    showYayeToast(isDark ? '🌙 ጨለማ ገጽታ (Dark Mode) በርቷል' : '☀️ ብርሃን ገጽታ (Light Mode) በርቷል');
  };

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
    setTimeout(() => { toast.remove(); }, 3400);
  };

  const params = new URLSearchParams(window.location.search);
  if (params.get('saved') || params.get('ok')) {
    window.addEventListener('DOMContentLoaded', () => {
      showYayeToast('✅ መረጃዎ በተሳካ ሁኔታ ተመዝግቧል!');
    });
  }

  function runCounters() {
    document.querySelectorAll('[data-count]').forEach((el) => {
      const target = parseInt(el.getAttribute('data-count'), 10) || 0;
      const start = performance.now();
      function step(now) {
        const p = Math.min((now - start) / 850, 1);
        el.textContent = Math.floor(p * target).toLocaleString();
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = target.toLocaleString();
      }
      requestAnimationFrame(step);
    });
  }

  function startCountdown() {
    if (!document.getElementById('yaye-countdown')) return;
    const now = new Date();
    const target = new Date(now);
    const diffDays = (7 - now.getDay()) % 7;
    target.setDate(now.getDate() + (diffDays === 0 && now.getHours() >= 9 ? 7 : diffDays));
    target.setHours(9, 0, 0, 0);

    setInterval(() => {
      const diff = Math.max(0, target - new Date());
      const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = String(v).padStart(2, '0'); };
      set('cd-days', Math.floor(diff / 86400000));
      set('cd-hours', Math.floor((diff % 86400000) / 3600000));
      set('cd-mins', Math.floor((diff % 3600000) / 60000));
      set('cd-secs', Math.floor((diff % 60000) / 1000));
    }, 1000);
  }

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
