/**
 * trilingual-ethiopian.js — Exact Ethiopian Calendar (E.C.), EAT Time (UTC+3),
 * and Full 3-Language Engine (Amharic 'am', English 'en', Sidaamu Afoo 'sid')
 * across all 10 Yaye Local Church Portal Dashboards.
 */

const ETH_MONTHS = {
    am: ['', 'መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜን'],
    en: ['', 'Meskerem', 'Tikimt', 'Hidar', 'Tahsas', 'Tir', 'Yekatit', 'Megabit', 'Miazia', 'Ginbot', 'Sene', 'Hamle', 'Nehase', 'Pagume'],
    sid: ['', 'Maskarame', 'Xiqimte', 'Hidaare', 'Taasaase', 'Xire', 'Yekaatite', 'Megaabite', 'Miyaaziya', 'Ginboote', 'Sene', 'Hamle', 'Nehaase', 'Qaagume']
};

const ETH_DAYS = {
    am: ['እሁድ', 'ሰኞ', 'ማክሰኞ', 'ረቡዕ', 'ሐሙስ', 'ዓርብ', 'ቅዳሜ'],
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    sid: ['Sambata', 'Sanyo', 'Maakisanyo', 'Roowe', 'Hamuuse', 'Arbe', 'Qidaame']
};

function normalizeLang(raw) {
    const v = String(raw || '').toLowerCase().trim();
    if (v === 'en' || v === 'english') return 'en';
    if (v === 'sid' || v === 'sidaamu' || v === 'sidama') return 'sid';
    return 'am';
}

function parseCookies(req) {
    const out = {};
    const hdr = String((req && req.headers && req.headers.cookie) || '');
    hdr.split(';').forEach(part => {
        const idx = part.indexOf('=');
        if (idx > 0) {
            const k = part.slice(0, idx).trim();
            const v = part.slice(idx + 1).trim();
            try { out[k] = decodeURIComponent(v); } catch (_) { out[k] = v; }
        }
    });
    return out;
}

function getActiveLang(req) {
    if (req && req.query && req.query.lang) return normalizeLang(req.query.lang);
    const cookies = parseCookies(req);
    if (cookies.yaye_lang) return normalizeLang(cookies.yaye_lang);
    if (req && req.session && req.session.lang) return normalizeLang(req.session.lang);
    return 'am';
}

// Inline 3-language picker: L(lang, Amharic, English, Sidaamu Afoo)
function L(lang, am, en, sid) {
    const l = normalizeLang(lang);
    if (l === 'en') return en || am;
    if (l === 'sid') return sid || en || am;
    return am;
}

function gregorianToJdn(y, m, d) {
    const a = Math.floor((14 - m) / 12);
    const y2 = y + 4800 - a;
    const m2 = m + 12 * a - 3;
    return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
}

function jdnToEthiopian(jdn) {
    const r = (jdn - 1723856) % 1461;
    const n = (r % 365) + 365 * Math.floor(r / 1460);
    const year = 4 * Math.floor((jdn - 1723856) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460);
    const month = Math.floor(n / 30) + 1;
    const day = (n % 30) + 1;
    return { year, month, day };
}

/**
 * Returns exact Addis Ababa (UTC+3 / EAT) Ethiopian Date & Ethiopian + Standard Time.
 */
function getEthiopianNow(dateInput) {
    const base = dateInput ? new Date(dateInput) : new Date();
    const valid = isNaN(base.getTime()) ? new Date() : base;
    // Shift UTC to EAT (+3 hours)
    const eat = new Date(valid.getTime() + 3 * 60 * 60 * 1000);
    const gy = eat.getUTCFullYear();
    const gm = eat.getUTCMonth() + 1;
    const gd = eat.getUTCDate();
    const dow = eat.getUTCDay();
    const h24 = eat.getUTCHours();
    const min = eat.getUTCMinutes();
    const sec = eat.getUTCSeconds();

    const eth = jdnToEthiopian(gregorianToJdn(gy, gm, gd));
    const pad = (n) => String(n).padStart(2, '0');

    // Traditional Ethiopian 12-hour clock (starts at 6:00 AM)
    const ethHour = ((h24 - 6 + 24) % 12) || 12;
    let periodAm = 'ቀን', periodEn = 'Day', periodSid = 'Barra';
    if (h24 >= 6 && h24 < 12) { periodAm = 'ጠዋት'; periodEn = 'Morning'; periodSid = 'Soodo'; }
    else if (h24 >= 12 && h24 < 18) { periodAm = 'ከሰዓት'; periodEn = 'Afternoon'; periodSid = 'Barra'; }
    else if (h24 >= 18 && h24 < 23) { periodAm = 'ምሽት'; periodEn = 'Evening'; periodSid = 'Hashsha'; }
    else { periodAm = 'ሌሊት'; periodEn = 'Night'; periodSid = 'Hashsha'; }

    const stdH12 = (h24 % 12) || 12;
    const ampm = h24 >= 12 ? 'PM' : 'AM';
    const stdTime = `${pad(stdH12)}:${pad(min)} ${ampm} EAT`;

    const dateAm = `${ETH_DAYS.am[dow]}፣ ${ETH_MONTHS.am[eth.month]} ${eth.day}፣ ${eth.year} ዓ.ም`;
    const dateEn = `${ETH_DAYS.en[dow]}, ${ETH_MONTHS.en[eth.month]} ${eth.day}, ${eth.year} E.C.`;
    const dateSid = `${ETH_DAYS.sid[dow]}, ${ETH_MONTHS.sid[eth.month]} ${eth.day}, ${eth.year} M.D`;

    const timeAm = `${ethHour}:${pad(min)} ${periodAm} (${pad(h24)}:${pad(min)} EAT)`;
    const timeEn = `${stdTime} (${ethHour}:${pad(min)} Eth)`;
    const timeSid = `${ethHour}:${pad(min)} ${periodSid} (${pad(h24)}:${pad(min)} EAT)`;

    return {
        gregIso: `${gy}-${pad(gm)}-${pad(gd)}`,
        ethYear: eth.year,
        ethMonth: eth.month,
        ethDay: eth.day,
        ethDateShort: `${ETH_MONTHS.am[eth.month]} ${eth.day}/${eth.year} ዓ.ም`,
        ethDateEnShort: `${ETH_MONTHS.en[eth.month]} ${eth.day}, ${eth.year} E.C.`,
        ethDateSidShort: `${ETH_MONTHS.sid[eth.month]} ${eth.day}, ${eth.year} M.D`,
        dateAm,
        dateEn,
        dateSid,
        timeAm,
        timeEn,
        timeSid,
        stdTime,
        fullStampAm: `${dateAm} • ${timeAm}`,
        fullStampEn: `${dateEn} • ${timeEn}`,
        fullStampSid: `${dateSid} • ${timeSid}`,
        sec: pad(sec)
    };
}

/**
 * Formats an existing DB record's date/time in Ethiopian Calendar + Time for the active language.
 * If eth_date/eth_time are stored, displays them (and re-localizes from created_at if needed).
 */
function formatRecordEthDateTime(row, lang) {
    const l = normalizeLang(lang);
    const ts = row && (row.created_at || row.tx_date || row.service_date);
    if (row && row.eth_date && row.eth_time && l === 'am') {
        return { date: row.eth_date, time: row.eth_time };
    }
    if (ts) {
        const info = getEthiopianNow(ts);
        return {
            date: l === 'en' ? info.ethDateEnShort : (l === 'sid' ? info.ethDateSidShort : info.ethDateShort),
            time: l === 'en' ? info.timeEn : (l === 'sid' ? info.timeSid : info.timeAm)
        };
    }
    return {
        date: (row && row.eth_date) || '-',
        time: (row && row.eth_time) || '-'
    };
}

/**
 * Renders the universal One-Click 3-Language Switcher Bar (Amharic | English | Sidaamu Afoo)
 * that works on EVERY single dashboard (all 10 dashboards + printable views).
 */
function renderLangSwitcherBar(req, lang) {
    const l = normalizeLang(lang);
    const baseUrl = (req && req.path) ? req.path : '/';
    const buildHref = (targetLang) => {
        const params = new URLSearchParams((req && req.query) ? req.query : {});
        params.set('lang', targetLang);
        return `${baseUrl}?${params.toString()}`;
    };
    const now = getEthiopianNow();
    const liveDateStr = l === 'en' ? now.dateEn : (l === 'sid' ? now.dateSid : now.dateAm);
    const liveTimeStr = l === 'en' ? now.timeEn : (l === 'sid' ? now.timeSid : now.timeAm);

    return `
      <div class="no-print yaye-lang-bar" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;background:linear-gradient(90deg,#0b192c,#1e3a8a);padding:9px 14px;border-radius:14px;border:1px solid rgba(212,175,55,0.55);margin-bottom:12px;color:#fff;box-shadow:0 6px 18px rgba(0,0,0,0.22);">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:0.8rem;font-weight:700;">
          <span style="background:rgba(212,175,55,0.22);border:1px solid rgba(212,175,55,0.6);color:#fef08a;padding:3px 10px;border-radius:999px;">📅 <span class="yaye-live-eth-date">${liveDateStr}</span></span>
          <span style="background:rgba(255,255,255,0.14);border:1px solid rgba(255,255,255,0.28);color:#fff;padding:3px 10px;border-radius:999px;">🕒 <span class="yaye-live-eth-time">${liveTimeStr}</span></span>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <a href="${buildHref('am')}" onclick="document.cookie='yaye_lang=am;path=/;max-age=31536000'" style="padding:5px 12px;border-radius:999px;font-size:0.78rem;font-weight:800;text-decoration:none;${l === 'am' ? 'background:#d4af37;color:#0b192c;box-shadow:0 0 10px rgba(212,175,55,0.6);' : 'background:rgba(255,255,255,0.14);color:#fff;border:1px solid rgba(255,255,255,0.25);'}">🇪🇹 አማርኛ</a>
          <a href="${buildHref('en')}" onclick="document.cookie='yaye_lang=en;path=/;max-age=31536000'" style="padding:5px 12px;border-radius:999px;font-size:0.78rem;font-weight:800;text-decoration:none;${l === 'en' ? 'background:#d4af37;color:#0b192c;box-shadow:0 0 10px rgba(212,175,55,0.6);' : 'background:rgba(255,255,255,0.14);color:#fff;border:1px solid rgba(255,255,255,0.25);'}">🇬🇧 English</a>
          <a href="${buildHref('sid')}" onclick="document.cookie='yaye_lang=sid;path=/;max-age=31536000'" style="padding:5px 12px;border-radius:999px;font-size:0.78rem;font-weight:800;text-decoration:none;${l === 'sid' ? 'background:#d4af37;color:#0b192c;box-shadow:0 0 10px rgba(212,175,55,0.6);' : 'background:rgba(255,255,255,0.14);color:#fff;border:1px solid rgba(255,255,255,0.25);'}">🌿 Sidaamu Afoo</a>
        </div>
      </div>
      <script>
        (function(){
          if(window.__yayeClockStarted) return;
          window.__yayeClockStarted = true;
          var lang = ${JSON.stringify(l)};
          var mNames = ${JSON.stringify(ETH_MONTHS)};
          var dNames = ${JSON.stringify(ETH_DAYS)};
          function g2j(y,m,d){var a=Math.floor((14-m)/12),y2=y+4800-a,m2=m+12*a-3;return d+Math.floor((153*m2+2)/5)+365*y2+Math.floor(y2/4)-Math.floor(y2/100)+Math.floor(y2/400)-32045;}
          function j2e(j){var r=(j-1723856)%1461,n=(r%365)+365*Math.floor(r/1460);return{y:4*Math.floor((j-1723856)/1461)+Math.floor(r/365)-Math.floor(r/1460),m:Math.floor(n/30)+1,d:(n%30)+1};}
          function p(n){return String(n).padStart(2,'0');}
          function tick(){
            var eat=new Date(Date.now()+3*3600*1000);
            var h24=eat.getUTCHours(), mn=eat.getUTCMinutes(), sc=eat.getUTCSeconds(), dow=eat.getUTCDay();
            var e=j2e(g2j(eat.getUTCFullYear(),eat.getUTCMonth()+1,eat.getUTCDate()));
            var eh=((h24-6+24)%12)||12, sh=(h24%12)||12, ap=h24>=12?'PM':'AM';
            var per = lang==='en'?(h24>=6&&h24<12?'Morning':h24<18?'Afternoon':'Evening'):(lang==='sid'?(h24>=6&&h24<12?'Soodo':h24<18?'Barra':'Hashsha'):(h24>=6&&h24<12?'ጠዋት':h24<18?'ከሰዓት':h24<23?'ምሽት':'ሌሊት'));
            var dStr = lang==='en'?(dNames.en[dow]+', '+mNames.en[e.m]+' '+e.d+', '+e.y+' E.C.'):(lang==='sid'?(dNames.sid[dow]+', '+mNames.sid[e.m]+' '+e.d+', '+e.y+' M.D'):(dNames.am[dow]+'፣ '+mNames.am[e.m]+' '+e.d+'፣ '+e.y+' ዓ.ም'));
            var tStr = lang==='en'?(p(sh)+':'+p(mn)+':'+p(sc)+' '+ap+' EAT ('+eh+':'+p(mn)+' Eth)'):(eh+':'+p(mn)+':'+p(sc)+' '+per+' ('+p(h24)+':'+p(mn)+' EAT)');
            document.querySelectorAll('.yaye-live-eth-date').forEach(function(el){el.textContent=dStr;});
            document.querySelectorAll('.yaye-live-eth-time').forEach(function(el){el.textContent=tStr;});
          }
          setInterval(tick, 1000);
        })();
      </script>
    `;
}

module.exports = {
    ETH_MONTHS,
    ETH_DAYS,
    normalizeLang,
    getActiveLang,
    L,
    getEthiopianNow,
    formatRecordEthDateTime,
    renderLangSwitcherBar
};
