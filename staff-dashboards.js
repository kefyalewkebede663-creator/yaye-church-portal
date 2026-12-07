/**
 * staff-dashboards.js — 100% Trilingual (AM / EN / SID) + Auto Ethiopian Calendar Date & Time
 * Covers all 6 Leadership Dashboards (#1 Chairperson, #2 Secretary, #3 Treasurer, #4 Auditor, #5 Deacon, #8 Elders)
 */
const bcrypt = require('bcryptjs');
const xss = require('xss');
const { esc, money, renderLayout } = require('./ui-theme');
const { getActiveLang, L, getEthiopianNow, formatRecordEthDateTime, renderLangSwitcherBar } = require('./trilingual-ethiopian');

let sendTelegramAlert = async () => false;
try {
    const upg = require('./upgrade-middleware');
    if (typeof upg.sendTelegramAlert === 'function') sendTelegramAlert = upg.sendTelegramAlert;
} catch (_) {}

module.exports = function mountStaffDashboards(app, ctx) {
    const { q, qOne, ready, logActivity, requireRole } = ctx;
    const currentMonthStr = () => new Date().toISOString().slice(0, 7);

    const adminStyles = `
      <style>
        .adm-grid-2 { display:grid; grid-template-columns:repeat(auto-fit, minmax(280px, 1fr)); gap:16px; }
        .adm-form-row { display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:8px; align-items:end; }
        .adm-card { background:rgba(255,255,255,0.96); color:#0f172a; border:1px solid rgba(212,175,55,0.38); border-radius:16px; padding:18px; margin-bottom:18px; box-shadow:0 10px 24px rgba(0,0,0,0.14); }
        html.yaye-dark .adm-card { background:rgba(15,23,42,0.94); color:#f8fafc; }
        .adm-card h2, .adm-card h3 { margin-top:0; }
        .adm-subnav { display:flex; gap:6px; flex-wrap:wrap; margin-bottom:14px; }
        .adm-subnav a { background:rgba(30,58,138,0.12); color:#1e3a8a; border:1px solid rgba(30,58,138,0.28); padding:5px 11px; border-radius:999px; font-size:0.76rem; font-weight:700; text-decoration:none; }
        html.yaye-dark .adm-subnav a { background:rgba(255,255,255,0.1); color:#fef08a; border-color:rgba(254,240,138,0.3); }
        .adm-alert-red { background:#fef2f2; color:#991b1b; border:1px solid #fca5a5; border-left:5px solid #dc2626; padding:12px 14px; border-radius:12px; margin-bottom:14px; }
        .adm-eth-stamp { display:inline-flex; align-items:center; gap:8px; flex-wrap:wrap; background:linear-gradient(90deg,#eff6ff,#fef9c3); color:#0b192c; border:1px solid #d4af37; padding:7px 12px; border-radius:10px; font-size:0.82rem; font-weight:700; margin-bottom:10px; }
        .adm-bar-bg { background:#e2e8f0; border-radius:999px; height:10px; overflow:hidden; margin-top:6px; }
        .adm-bar-fill { height:100%; border-radius:999px; }
        .adm-table-wrap { width:100%; overflow-x:auto; }
        .adm-table { width:100%; border-collapse:collapse; font-size:0.84rem; margin-top:8px; }
        .adm-table th, .adm-table td { padding:8px 9px; border-bottom:1px solid rgba(148,163,184,0.28); text-align:left; vertical-align:top; }
        .adm-table th { background:rgba(30,58,138,0.1); font-weight:800; white-space:nowrap; }
        .adm-btn-sm { padding:5px 10px; border-radius:8px; border:none; font-weight:700; font-size:0.76rem; cursor:pointer; color:#fff; text-decoration:none; display:inline-block; }
        .adm-btn-blue { background:#1e3a8a; }
        .adm-btn-green { background:#15803d; }
        .adm-btn-red { background:#dc2626; }
        .adm-btn-amber { background:#d97706; }
        .adm-btn-purple { background:#7c3aed; }
        .adm-input { width:100%; padding:8px 10px; border-radius:8px; border:1px solid #cbd5e1; font-size:0.86rem; margin-bottom:6px; box-sizing:border-box; }

        /* BIG Feature Link Cards (Shared Tools & 25 Executive Suite — Zero Cut-off, Large Touch Size) */
        .yaye-tools-panel { background:rgba(11,25,44,0.88); border:1.5px solid rgba(212,175,55,0.52); border-radius:20px; padding:14px; margin-bottom:16px; box-shadow:0 12px 28px rgba(0,0,0,0.26); }
        .yaye-tools-head { display:flex; align-items:center; justify-content:space-between; gap:8px; margin:0 0 12px; color:#fef08a; font-size:0.96rem; font-weight:800; }
        .yaye-big-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(152px, 1fr)); gap:10px; }
        .yaye-big-tile { display:flex; align-items:center; gap:9px; padding:13px 14px; min-height:52px; border-radius:15px; text-decoration:none !important; font-size:0.88rem; font-weight:800; line-height:1.25; color:#ffffff !important; background:linear-gradient(135deg, rgba(30,58,138,0.92), rgba(37,99,235,0.86)); border:1px solid rgba(255,255,255,0.28); box-shadow:0 6px 14px rgba(0,0,0,0.2); transition:transform 0.18s ease, box-shadow 0.18s ease; box-sizing:border-box; }
        .yaye-big-tile:hover { transform:translateY(-3px); box-shadow:0 10px 22px rgba(0,0,0,0.3); }
        .yaye-big-tile .t-ic { font-size:1.28rem; line-height:1; flex-shrink:0; }
        .yaye-big-tile-gold { grid-column:1 / -1; justify-content:space-between; padding:16px 18px; min-height:62px; font-size:1.02rem; background:linear-gradient(135deg, #b45309 0%, #f59e0b 55%, #fde047 100%) !important; color:#0b192c !important; border:2px solid #fef08a !important; box-shadow:0 10px 24px rgba(245,158,11,0.38) !important; }
        .yaye-big-tile-shared { background:linear-gradient(135deg, #0f766e 0%, #0284c7 100%); border-color:rgba(125,211,252,0.45); }
        .yaye-big-tile-exec { background:linear-gradient(135deg, #1e1b4b 0%, #4338ca 100%); border-color:rgba(250,204,21,0.45); }
        .yaye-big-tile-sec { background:linear-gradient(135deg, rgba(255,255,255,0.95), rgba(239,246,255,0.95)); color:#1e3a8a !important; border-color:rgba(37,99,235,0.32); }

        /* MEDIUM Chart & Pie Containers (Strictly Controlled Height on Mobile & Desktop) */
        .yaye-chart-card { background:rgba(248,250,252,0.85); border:1px solid rgba(148,163,184,0.28); border-radius:14px; padding:12px 10px; text-align:center; }
        html.yaye-dark .yaye-chart-card { background:rgba(30,41,59,0.65); }
        .yaye-chart-card h4 { margin:0 0 8px; font-size:0.88rem; font-weight:800; }
        .yaye-chart-box { position:relative; width:100%; height:200px; max-width:320px; margin:0 auto; }
        .yaye-chart-pie { position:relative; width:100%; height:195px; max-width:225px; margin:0 auto; }
        @media (max-width: 520px) {
          .yaye-big-grid { grid-template-columns:repeat(2, 1fr); gap:8px; }
          .yaye-big-tile { padding:12px 10px; font-size:0.84rem; min-height:50px; }
          .yaye-big-tile-gold { padding:15px 14px; font-size:0.98rem; }
          .yaye-chart-box { height:185px; max-width:290px; }
          .yaye-chart-pie { height:180px; max-width:205px; }
        }
      </style>
    `;

    const dashNav = (req, activeRole, lang, user) => {
        const links = [
            ['chairperson', '👑 1. ' + L(lang, 'ሊቀመንበር', 'Chairperson', 'Umo'), `/chairperson?lang=${lang}`],
            ['secretary', '📝 2. ' + L(lang, 'ጸሐፊ', 'Secretary', 'Borreessaanchu'), `/secretary?lang=${lang}`],
            ['treasurer', '💰 3. ' + L(lang, 'ገንዘብ ያዥ', 'Treasurer', 'Woxu Amadaanchu'), `/treasurer?lang=${lang}`],
            ['auditor', '🔍 4. ' + L(lang, 'ኦዲተር', 'Auditor', 'Odiitera'), `/auditor?lang=${lang}`],
            ['deacon', '🧺 5. ' + L(lang, 'ዲያቆን', 'Deacon', 'Diyaaqoona'), `/deacon?lang=${lang}`],
            ['elders', '🙏 8. ' + L(lang, 'ሽማግሌዎች', 'Elders', 'Cimeeyye'), `/elders?lang=${lang}`]
        ];
        const isChair = user && user.role === 'chairperson';
        const roleLinksHtml = isChair
            ? links.map(([r, lbl, href]) => `<a href="${href}" class="yaye-pill ${r === activeRole ? 'yaye-pill-gold' : 'yaye-pill-blue'}" style="text-decoration:none;">${lbl}</a>`).join('')
            : links.filter(([r]) => r === activeRole).map(([r, lbl, href]) => `<a href="${href}" class="yaye-pill yaye-pill-gold" style="text-decoration:none;">${lbl}</a>`).join('') +
              `<a href="/public-hub?lang=${lang}" class="yaye-pill yaye-pill-blue" style="text-decoration:none;">📢 #10 Hub</a>` +
              `<a href="/special-gifts?lang=${lang}" class="yaye-pill yaye-pill-blue" style="text-decoration:none;">🎁 #6 Gifts</a>` +
              `<a href="/suggestions?lang=${lang}" class="yaye-pill yaye-pill-blue" style="text-decoration:none;">💬 #7 Polls</a>` +
              `<a href="/elders-request?lang=${lang}" class="yaye-pill yaye-pill-blue" style="text-decoration:none;">🙏 #8 Prayer</a>` +
              `<a href="/membership-form?lang=${lang}" class="yaye-pill yaye-pill-blue" style="text-decoration:none;">🪪 #9 Members</a>`;

        return `
          ${adminStyles}
          ${renderLangSwitcherBar(req, lang)}
          <div class="no-print" style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:8px;align-items:center;background:rgba(11,25,44,0.92);padding:10px 12px;border-radius:14px;border:1px solid rgba(212,175,55,0.45);">
            ${roleLinksHtml}
            <a href="/?lang=${lang}" class="yaye-pill yaye-pill-green" style="text-decoration:none;">🏠 ${L(lang, 'መነሻ', 'Home', 'Minu')}</a>
            <span style="margin-left:auto;color:#fde68a;font-size:0.78rem;font-weight:700;">👤 ${esc(user ? user.full_name : '')}</span>
            <a href="/logout?lang=${lang}" class="yaye-pill yaye-pill-red" style="text-decoration:none;">🚪 ${L(lang, 'ውጣ', 'Logout', 'Fuli')}</a>
          </div>
          <div class="no-print yaye-tools-panel">
            <div class="yaye-tools-head">
              <span>🤝 ${L(lang, 'የጋራ መገልገያዎች (Shared Leadership Tools)', 'Shared Leadership Tools', 'Xaphooma Massaagaanote Looso')}</span>
              <span class="yaye-pill yaye-pill-gold" style="font-size:0.7rem;">14 ${L(lang, 'መሳሪያዎች', 'Tools', 'Uduunne')}</span>
            </div>
            <div class="yaye-big-grid">
              <a class="yaye-big-tile yaye-big-tile-shared" href="/admin/search?lang=${lang}"><span class="t-ic">🔎</span><span>${L(lang, 'ፈጣን ፍለጋ', 'Smart Search', 'Hasa')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-shared" href="/chairperson/plans?lang=${lang}"><span class="t-ic">🎯</span><span>${L(lang, 'የዓመቱ ዕቅድ', 'Annual Plans', 'Diru Mixo')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-shared" href="/staff/expense-requests?lang=${lang}"><span class="t-ic">💳</span><span>${L(lang, 'የወጪ ጥያቄ', 'Expense Requests', 'Fulo Xa\'mo')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-shared" href="/staff/minutes?lang=${lang}"><span class="t-ic">📝</span><span>${L(lang, 'ቃለ-ጉባኤ', 'Minutes', 'Qale-Gubae')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-shared" href="/staff/assets?lang=${lang}"><span class="t-ic">🏛️</span><span>${L(lang, 'ንብረት መዝገብ', 'Church Assets', 'Jajja')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-shared" href="/weekly-roster?lang=${lang}"><span class="t-ic">📅</span><span>${L(lang, 'የሳምንት ተረኛ', 'Weekly Roster', 'Hooro')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-shared" href="/secretary/templates?lang=${lang}"><span class="t-ic">✉️</span><span>${L(lang, 'መልዕክት ቅጾች', 'Templates', 'Sokka')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-shared" href="/library?lang=${lang}"><span class="t-ic">📚</span><span>${L(lang, 'መጻሕፍት ቤት', 'Library', 'Maxaaffa')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-shared" href="/certificate?lang=${lang}"><span class="t-ic">📜</span><span>${L(lang, 'ሰርተፊኬት', 'Certificate', 'Sartifikeete')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-shared" href="/prayer-wall?lang=${lang}"><span class="t-ic">🙏</span><span>${L(lang, 'የጸሎት ግድግዳ', 'Prayer Wall', 'Huucatto')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-shared" href="/chairperson/board-votes?lang=${lang}"><span class="t-ic">🗳️</span><span>${L(lang, 'የቦርድ ድምፅ', 'Board Voting', 'Boordete Huuro')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-shared" href="/chairperson/memos?lang=${lang}"><span class="t-ic">📨</span><span>${L(lang, 'መመሪያዎች', 'Executive Memos', 'Biddishsha')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-shared" href="/chairperson/leaves?lang=${lang}"><span class="t-ic">✈️</span><span>${L(lang, 'ዕረፍት / ጉዞ', 'Leave & Travel', 'Fashsho')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-shared" href="/live?lang=${lang}"><span class="t-ic">🔴</span><span>${L(lang, 'ቀጥታ ስርጭት', 'Live Worship', 'Kallaatti')}</span></a>
            </div>
          </div>`;
    };

    async function getFinanceAnalytics() {
        const monthlyRows = await q(`
            SELECT TO_CHAR(tx_date, 'YYYY-MM') AS ym,
                   COALESCE(SUM(CASE WHEN tx_type='Income' THEN amount ELSE 0 END), 0) AS inc,
                   COALESCE(SUM(CASE WHEN tx_type='Expense' THEN amount ELSE 0 END), 0) AS exp
            FROM finance_records GROUP BY ym ORDER BY ym DESC LIMIT 6
        `);
        monthlyRows.reverse();
        const catRows = await q(`SELECT category, COALESCE(SUM(amount), 0) AS total FROM finance_records WHERE tx_type='Income' GROUP BY category ORDER BY total DESC LIMIT 6`);
        return { monthlyRows, catRows };
    }

    async function getBudgetComparison(month) {
        const budgets = await q('SELECT * FROM monthly_budgets WHERE budget_month=$1 ORDER BY category ASC', [month]);
        const actuals = await q(`SELECT LOWER(TRIM(category)) AS cat_key, COALESCE(SUM(amount), 0) AS spent FROM finance_records WHERE tx_type='Expense' AND TO_CHAR(tx_date, 'YYYY-MM') = $1 GROUP BY cat_key`, [month]);
        const spentMap = {};
        for (const a of actuals) spentMap[a.cat_key] = Number(a.spent || 0);
        return budgets.map(b => {
            const spent = spentMap[String(b.category || '').trim().toLowerCase()] || 0;
            const planned = Number(b.planned_amount || 0);
            const pct = planned > 0 ? Math.round((spent / planned) * 100) : 0;
            return { ...b, planned, spent, pct };
        });
    }

    // ---- Official Printable Receipt (Trilingual + Ethiopian Date & Time) ----
    app.get('/finance/receipt/:id', requireRole('treasurer', 'auditor', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await ready;
        const rec = await qOne('SELECT * FROM finance_records WHERE id=$1', [req.params.id]);
        if (!rec) return res.status(404).send('Receipt not found');
        const receiptNo = `YAYE-RCP-${String(rec.id).padStart(5, '0')}`;
        const eth = formatRecordEthDateTime(rec, lang);
        const qrData = `Yaye Local Church | ${receiptNo} | ${rec.payer_or_payee || 'Member'} | ${rec.amount} ETB | ${eth.date} ${eth.time}`;

        res.send(`<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Receipt ${receiptNo}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;700;800&display=swap" rel="stylesheet">
<style>body{font-family:'Noto Sans Ethiopic',sans-serif;background:#f1f5f9;padding:20px;color:#0f172a;} .rcp{max-width:680px;margin:0 auto;background:#fff;border:3px double #1e3a8a;border-radius:14px;padding:26px;} .row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed #cbd5e1;gap:10px;} .amt{background:#eff6ff;border:2px solid #1e3a8a;border-radius:10px;padding:12px 16px;margin:16px 0;display:flex;justify-content:space-between;font-size:1.15rem;font-weight:800;color:#1e3a8a;} @media print{.no-print{display:none!important;} body{background:#fff;padding:0;}}</style>
</head><body>
  <div style="max-width:680px;margin:0 auto;">${renderLangSwitcherBar(req, lang)}</div>
  <div class="rcp">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #d4af37;padding-bottom:12px;margin-bottom:16px;flex-wrap:wrap;gap:10px;">
      <div><strong>${L(lang, 'የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ', 'Ethiopia Misgana Evangelical Church — Yaye Local Church', 'Itiyophiyu Galatu Wongelawite Beetete Kiristaane — Yaye Axxibiya')}</strong><br/><small style="color:#b45309;font-weight:700;">${L(lang, 'ኦፊሴላዊ የገቢ/ወጪ ደረሰኝ', 'OFFICIAL CHURCH RECEIPT', 'WOXU RISIITE')}</small></div>
      <div style="text-align:right;"><strong>${esc(receiptNo)}</strong></div>
    </div>
    <div class="row"><span>${L(lang, 'የኢትዮጵያ ቀን (E.C.)', 'Ethiopian Date (E.C.)', 'Itiyophiyu Barra')}:</span><strong>📅 ${esc(eth.date)}</strong></div>
    <div class="row"><span>${L(lang, 'የተመዘገበበት ሰዓት (EAT)', 'Recorded Time (EAT)', 'Borreessamino Saate')}:</span><strong>🕒 ${esc(eth.time)}</strong></div>
    <div class="row"><span>${L(lang, 'ዓይነት', 'Transaction Type', 'Dana')}:</span><strong>${rec.tx_type === 'Income' ? L(lang, 'ገቢ (Income)', 'Income', 'Eo (Income)') : L(lang, 'ወጪ (Expense)', 'Expense', 'Fulo (Expense)')}</strong></div>
    <div class="row"><span>${L(lang, 'ከፋይ / ተቀባይ', 'Payer / Payee', 'Baatannohu / Adhannohu')}:</span><strong>${esc(rec.payer_or_payee || '-')}</strong></div>
    <div class="row"><span>${L(lang, 'ምድብ', 'Category', 'Gosa')}:</span><strong>${esc(rec.category)}</strong></div>
    <div class="row"><span>${L(lang, 'ማጣቀሻ (Ref)', 'Reference No', 'Ref Kiiro')}:</span><strong>${esc(rec.reference_no || '-')}</strong></div>
    <div class="row"><span>${L(lang, 'የመዘገበው', 'Recorded By', 'Borreessinohu')}:</span><strong>${esc(rec.recorded_by || 'Treasurer')}</strong></div>
    <div class="amt"><span>${L(lang, 'ጠቅላላ መጠን', 'Total Amount', 'Xaphooma Woxe')}:</span><span>${money(rec.amount)} ETB</span></div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:20px;">
      <img src="/qr.png?d=${encodeURIComponent(qrData)}" style="width:90px;height:90px;border:1px solid #cbd5e1;padding:3px;" />
      <div style="text-align:center;">_______________________<br/><strong>${L(lang, 'የገንዘብ ያዥ ፊርማና ማህተም', 'Treasurer Signature & Seal', 'Woxu Amadaanchu Furmaata')}</strong></div>
    </div>
  </div>
  <div class="no-print" style="text-align:center;margin-top:14px;"><button onclick="window.print()" style="background:#15803d;color:#fff;border:none;padding:10px 20px;border-radius:999px;font-weight:700;cursor:pointer;">🖨️ ${L(lang, 'አትም (Print / PDF)', 'Print / PDF', 'Attami')}</button> <a href="/treasurer?lang=${lang}" style="margin-left:12px;">&larr; ${L(lang, 'ገንዘብ ያዥ', 'Treasurer', 'Woxu Amadaanchu')}</a></div>
</body></html>`);
    });

    // ---- Full JSON Backup ----
    app.get('/chairperson/backup.json', requireRole('chairperson'), async (req, res) => {
        await ready;
        const tables = ['members','finance_records','deacon_offerings','special_gifts','suggestions','elders_requests','announcements','bank_accounts','church_assets','meeting_minutes','monthly_budgets','service_attendance','duty_rosters','sermons','hymns','testimonies','families','cell_groups','cell_reports','sunday_school','baptism_classes','volunteer_signups','church_calendar','fundraising_campaigns','member_pledges','charity_aid','expense_requests','transfer_letters','church_polls'];
        const backup = { exported_at: new Date().toISOString(), ethiopian_stamp: getEthiopianNow().fullStampAm };
        for (const tbl of tables) {
            try { backup[tbl] = await q(`SELECT * FROM ${tbl} ORDER BY id ASC`); } catch (_) { backup[tbl] = []; }
        }
        await logActivity(req, 'FULL_BACKUP', 'Downloaded complete JSON backup');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="yaye-church-backup-${new Date().toISOString().slice(0, 10)}.json"`);
        res.send(JSON.stringify(backup, null, 2));
    });

    // ---- Executive Monthly Report (Trilingual) ----
    app.get('/chairperson/monthly-report', requireRole('chairperson', 'auditor', 'secretary'), async (req, res) => {
        const lang = getActiveLang(req);
        await ready;
        const month = /^\d{4}-\d{2}$/.test(String(req.query.month || '')) ? String(req.query.month) : currentMonthStr();
        const totalMembers = (await qOne('SELECT COUNT(*)::int AS c FROM members'))?.c || 0;
        const mInc = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Income' AND TO_CHAR(tx_date,'YYYY-MM')=$1", [month]))?.s || 0);
        const mExp = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Expense' AND TO_CHAR(tx_date,'YYYY-MM')=$1", [month]))?.s || 0);
        const avgAtt = Math.round(Number((await qOne("SELECT COALESCE(AVG(total_count),0) AS a FROM service_attendance WHERE TO_CHAR(service_date,'YYYY-MM')=$1", [month]))?.a || 0));
        const minutes = await q("SELECT * FROM meeting_minutes WHERE TO_CHAR(meeting_date,'YYYY-MM')=$1 ORDER BY id DESC LIMIT 10", [month]);
        const budgets = await getBudgetComparison(month);

        res.send(`<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="UTF-8" /><title>Monthly Report — ${month}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;700;800&display=swap" rel="stylesheet">
<style>body{font-family:'Noto Sans Ethiopic',sans-serif;background:#f1f5f9;padding:20px;} .rpt{max-width:820px;margin:0 auto;background:#fff;padding:28px;border:2px solid #1e3a8a;border-radius:12px;} .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:16px 0;} .kpi{border:1px solid #cbd5e1;border-top:4px solid #d4af37;padding:10px;border-radius:8px;text-align:center;} table{width:100%;border-collapse:collapse;margin:10px 0 18px;} th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;} th{background:#eff6ff;} @media print{.no-print{display:none!important;} body{background:#fff;padding:0;}}</style>
</head><body>
  <div style="max-width:820px;margin:0 auto;">${renderLangSwitcherBar(req, lang)}</div>
  <form method="GET" action="/chairperson/monthly-report" class="no-print" style="max-width:820px;margin:0 auto 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
    <input type="hidden" name="lang" value="${lang}" />
    <input type="month" name="month" value="${esc(month)}" />
    <button type="submit" style="background:#1e3a8a;color:#fff;border:none;padding:8px 14px;border-radius:8px;">${L(lang, 'አሳይ', 'Show', 'Leellishi')}</button>
    <button type="button" onclick="window.print()" style="background:#15803d;color:#fff;border:none;padding:8px 14px;border-radius:8px;">🖨️ Print / PDF</button>
    <a href="/chairperson?lang=${lang}" style="margin-left:auto;">&larr; ${L(lang, 'ሊቀመንበር', 'Chairperson', 'Umo')}</a>
  </form>
  <div class="rpt">
    <h2 style="text-align:center;margin-top:0;">${L(lang, 'የያዬ አጥቢያ ወርሃዊ የአመራር ሪፖርት', 'Yaye Local Church Executive Monthly Report', 'Yaye Axxibiya Aganu Massaagaanote Rippoorte')} (${esc(month)})</h2>
    <div class="kpis">
      <div class="kpi"><strong>${totalMembers}</strong><br/><small>${L(lang, 'ጠቅላላ አባላት', 'Total Members', 'Xaphooma Miilla')}</small></div>
      <div class="kpi"><strong>${money(mInc)}</strong><br/><small>${L(lang, 'የወሩ ገቢ (ETB)', 'Monthly Income', 'Aganu Eo')}</small></div>
      <div class="kpi"><strong>${money(mExp)}</strong><br/><small>${L(lang, 'የወሩ ወጪ (ETB)', 'Monthly Expense', 'Aganu Fulo')}</small></div>
      <div class="kpi"><strong>${avgAtt}</strong><br/><small>${L(lang, 'አማካይ ተሳታፊ', 'Avg Attendance', 'Mereerimu Afama')}</small></div>
    </div>
    <h3>${L(lang, 'የበጀት አፈጻጸም', 'Budget vs Actual', 'Bajetete Gumulo')}</h3>
    <table><tr><th>${L(lang,'ምድብ','Category','Gosa')}</th><th>${L(lang,'በጀት','Budget','Bajete')}</th><th>${L(lang,'ወጪ','Spent','Fulo')}</th><th>%</th></tr>${budgets.length ? budgets.map(b => `<tr><td>${esc(b.category)}</td><td>${money(b.planned)}</td><td>${money(b.spent)}</td><td>${b.pct}%</td></tr>`).join('') : '<tr><td colspan="4">-</td></tr>'}</table>
    <h3>${L(lang, 'የኮሚቴ ውሳኔዎች', 'Committee Decisions', 'Komitete Gumulo')}</h3>
    <table><tr><th>${L(lang,'ቀን','Date','Barra')}</th><th>${L(lang,'ውሳኔ','Decision','Gumulo')}</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th></tr>${minutes.length ? minutes.map(m => `<tr><td>${esc(String(m.meeting_date || '').slice(0, 10))}</td><td><strong>${esc(m.title)}</strong>: ${esc(m.decisions)}</td><td>${esc(m.status)}</td></tr>`).join('') : '<tr><td colspan="3">-</td></tr>'}</table>
  </div>
</body></html>`);
    });

    // =========================================================================
    // DASHBOARD #1: CHAIRPERSON (/chairperson — 100% Trilingual)
    // =========================================================================
    app.get('/chairperson', requireRole('chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await ready;
        const mCount = (await qOne('SELECT COUNT(*)::int AS c FROM members'))?.c || 0;
        const fCount = (await qOne('SELECT COUNT(*)::int AS c FROM families'))?.c || 0;
        const inc = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Income'"))?.s || 0);
        const exp = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Expense'"))?.s || 0);
        const pendingExp = await q("SELECT * FROM expense_requests ORDER BY id DESC LIMIT 20");
        const flagged = await q('SELECT * FROM finance_records WHERE flagged_by_auditor=TRUE ORDER BY id DESC LIMIT 10');
        const polls = await q('SELECT * FROM church_polls ORDER BY id DESC LIMIT 10');
        const banks = await q('SELECT * FROM bank_accounts ORDER BY id ASC');
        const logs = await q('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 15');
        const minutes = await q('SELECT * FROM meeting_minutes ORDER BY id DESC LIMIT 10');
        const assets = await q('SELECT * FROM church_assets ORDER BY id DESC LIMIT 15');
        const { monthlyRows, catRows } = await getFinanceAnalytics();
        const byGender = await q("SELECT COALESCE(NULLIF(gender,''),'Unspecified') AS lbl, COUNT(*)::int AS c FROM members GROUP BY lbl");
        const byMinistry = await q("SELECT COALESCE(NULLIF(ministry,''),'Congregation') AS lbl, COUNT(*)::int AS c FROM members GROUP BY lbl ORDER BY c DESC LIMIT 6");
        const activeAlert = ctx.getActiveAlert ? ctx.getActiveAlert() : { active: false };

        const body = `
          ${dashNav(req, 'chairperson', lang, req.session.user)}
          <div class="no-print yaye-tools-panel" style="background:linear-gradient(145deg, rgba(19,28,78,0.94), rgba(49,46,129,0.9));border-color:rgba(250,204,21,0.68);">
            <div class="yaye-tools-head">
              <span>👑 ${L(lang, 'የሊቀመንበር Executive ማዕከል (25 ባህሪያት & ፈጣን መገልገያዎች)', 'Chairperson Executive Command Center (25 Tools)', 'Umo 25 Executive Ma\'ikela')}</span>
            </div>
            <div class="yaye-big-grid">
              <a class="yaye-big-tile yaye-big-tile-gold" href="/chairperson/executive?lang=${lang}">
                <span style="display:flex;align-items:center;gap:10px;"><span class="t-ic" style="font-size:1.55rem;">👑</span><span>${L(lang, '25 Executive ማዕከል — ሁሉንም 25 መገልገያዎች ክፈት', '25 Executive Suite — Open All 25 Tools', '25 Executive Ma\'ikela — Baala Fani')}</span></span>
                <span style="font-weight:900;">→</span>
              </a>
              <a class="yaye-big-tile yaye-big-tile-exec" href="/chairperson/quarterly-presentation?lang=${lang}"><span class="t-ic">📽️</span><span>${L(lang, 'የጉባኤ ማቅረቢያ', 'Assembly Deck', 'Gubae Leellishsha')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-exec" href="/chairperson/finance-controls?lang=${lang}"><span class="t-ic">🔐</span><span>${L(lang, 'የወጪ ገደብ & ወር መዝጊያ', 'Finance Locks', 'Woxu Cufa')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-exec" href="/chairperson/cashflow?lang=${lang}"><span class="t-ic">📈</span><span>${L(lang, 'የገንዘብ ትንበያ', 'Cash Forecast', 'Woxu Tilibo')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-exec" href="/chairperson/projects?lang=${lang}"><span class="t-ic">🏗️</span><span>${L(lang, 'ዋና ፕሮጀክቶች', 'Capital Projects', 'Proojekte')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-exec" href="/chairperson/trash?lang=${lang}"><span class="t-ic">🗑️</span><span>${L(lang, 'የተሰረዙ መመለሻ', 'Trash Bin', 'Baino Qolla')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-exec" href="/chairperson/system-health?lang=${lang}"><span class="t-ic">🖥️</span><span>${L(lang, 'ሲስተም ጤንነት', 'System Health', 'Fayyimma')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-exec" href="/chairperson/notebook?lang=${lang}"><span class="t-ic">📓</span><span>${L(lang, 'ሚስጥራዊ ደብተር', 'Private Notes', 'Umi Borro')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-exec" href="/chairperson/security?lang=${lang}"><span class="t-ic">🛡️</span><span>${L(lang, 'የመግቢያ ደህንነት', 'Login Security', 'Agarooshshe')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-exec" href="/chairperson/restore?lang=${lang}"><span class="t-ic">♻️</span><span>${L(lang, 'ባክአፕ መልስ', 'Backup Restore', 'Baakappe Qolli')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-exec" href="/treasurer/annual-report?lang=${lang}"><span class="t-ic">📑</span><span>${L(lang, 'ዓመታዊ ሂሳብ PDF', 'Annual Finance PDF', 'Diru Woxe PDF')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-exec" href="/chairperson/contact-settings?lang=${lang}"><span class="t-ic">📍</span><span>${L(lang, 'አድራሻ & ካርታ', 'Contact & Map', 'Darga & Kaarta')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-exec" href="/secretary/id-cards?lang=${lang}"><span class="t-ic">🪪</span><span>${L(lang, 'ID ስቱዲዮ', 'ID Studio', 'ID Istudiyo')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-exec" href="/secretary/documents?lang=${lang}"><span class="t-ic">🗂️</span><span>${L(lang, 'የሰነዶች ካዝና', 'Documents', 'Sanadoote')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-sec" href="#ch-alert"><span class="t-ic">🚨</span><span>${L(lang, 'አስቸኳይ ባነር', 'Emergency Alert', 'Egensiisa')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-sec" href="#ch-expenses"><span class="t-ic">💳</span><span>${L(lang, 'የወጪ ማጽደቂያ', 'Approvals', 'Kaajjisha')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-sec" href="#ch-analytics"><span class="t-ic">📊</span><span>${L(lang, 'ስታቲስቲክስ & ግራፍ', 'Analytics', 'Istaatistikse')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-sec" href="#ch-polls"><span class="t-ic">🗳️</span><span>${L(lang, 'ድምፅ መስጫ', 'Polls', 'Huuro')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-sec" href="#ch-minutes"><span class="t-ic">📝</span><span>${L(lang, 'ቃለ-ጉባኤ', 'Minutes', 'Qale-Gubae')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-sec" href="#ch-assets"><span class="t-ic">🏛️</span><span>${L(lang, 'ንብረት', 'Assets', 'Jajja')}</span></a>
              <a class="yaye-big-tile yaye-big-tile-sec" href="#ch-banks"><span class="t-ic">🏦</span><span>${L(lang, 'ባንክ & ፓስወርድ', 'Banks & Passwords', 'Baanke')}</span></a>
            </div>
          </div>

          ${flagged.length ? `<div class="adm-alert-red"><strong>🚩 ${L(lang, 'የኦዲተር ማስጠንቀቂያ', 'Auditor Red-Flag Alert', 'Odiiteru Qorqorro')} (${flagged.length}):</strong><ul style="margin:6px 0 0;padding-left:18px;">${flagged.map(f => `<li>#${f.id} (${esc(f.category)} — ${money(f.amount)} ETB): ${esc(f.auditor_note || '')}</li>`).join('')}</ul></div>` : ''}

          <div class="yaye-stats-row">
            <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${mCount}">${mCount}</div><div class="yaye-stat-lbl">${L(lang, 'አባላት', 'Members', 'Miilla')} (${fCount})</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(inc - exp)}</div><div class="yaye-stat-lbl">${L(lang, 'ቀሪ ሂሳብ (ETB)', 'Net Balance (ETB)', 'Gate Woxe (ETB)')}</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${pendingExp.filter(e => e.status === 'Pending').length}</div><div class="yaye-stat-lbl">${L(lang, 'የወጪ ጥያቄዎች', 'Pending Expenses', 'Fulo Xa\'mo')}</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${flagged.length}</div><div class="yaye-stat-lbl">${L(lang, 'የኦዲት ግኝቶች', 'Audit Flags', 'Odiiteru Gara')}</div></div>
          </div>

          <div id="ch-alert" class="adm-card" style="border-left:5px solid ${activeAlert.active ? '#dc2626' : '#15803d'};">
            <h3>🚨 ${L(lang, 'የአስቸኳይ ጊዜ ማሳወቂያ ባነር', 'Emergency Alert Banner (Global)', 'Rakkino Yanna Egensiisa')}</h3>
            <p style="margin:0 0 10px;font-size:0.86rem;">${L(lang, 'ሁኔታ', 'Status', 'Gara')}: ${activeAlert.active ? `<span class="yaye-pill yaye-pill-red">🚨 ON: ${esc(activeAlert.title)}</span>` : `<span class="yaye-pill yaye-pill-green">OFF</span>`}</p>
            <form method="POST" action="/emergency-alert/set?back=/chairperson&lang=${lang}" class="adm-form-row">
              <select class="adm-input" name="level">
                <option value="urgent">🚨 ${L(lang, 'ቀይ — አስቸኳይ / ጸሎት', 'Red — Urgent Alert', 'Duume — Rakkino')}</option>
                <option value="info">📢 ${L(lang, 'ሰማያዊ — የፕሮግራም ለውጥ', 'Blue — Schedule Notice', 'Gordote — Prograame')}</option>
              </select>
              <input class="adm-input" name="title" placeholder="${L(lang, 'ርዕስ *', 'Alert Title *', 'Umo *')}" required />
              <input class="adm-input" name="message" placeholder="${L(lang, 'አጭር መልዕክት *', 'Short Message *', 'Sokka *')}" required />
              <button type="submit" class="adm-btn-sm adm-btn-red" style="height:36px;">🚨 ${L(lang, 'አብራ', 'Publish', 'Fani')}</button>
            </form>
            ${activeAlert.active ? `<form method="POST" action="/emergency-alert/clear?back=/chairperson&lang=${lang}" style="margin-top:8px;"><button type="submit" class="adm-btn-sm adm-btn-green">✓ ${L(lang, 'ባነሩን አጥፋ', 'Turn Off Banner', 'Cufi')}</button></form>` : ''}
          </div>

          <div id="ch-expenses" class="adm-card">
            <h3>💳 ${L(lang, 'የወጪ ጥያቄ ማጽደቂያ (ሲጸድቅ በኢትዮጵያ ቀንና ሰዓት ወደ ሂሳብ ይገባል)', 'Expense Approvals (Auto-stamped in Ethiopian Date & Time)', 'Fulo Xa\'mo Kaajjisha')}</h3>
            <div class="adm-table-wrap">
              <table class="adm-table">
                <tr><th>${L(lang,'ጠያቂ & ክፍል','Requester & Dept','Xa\'minohu')}</th><th>${L(lang,'ምክንያት','Purpose','Hajo')}</th><th>ETB</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th><th>${L(lang,'ውሳኔ','Decision','Gumulo')}</th></tr>
                ${pendingExp.length ? pendingExp.map(e => `
                  <tr>
                    <td><strong>${esc(e.requester_name)}</strong><br/><small>${esc(e.department)}</small></td><td>${esc(e.purpose)}</td><td><strong>${money(e.amount)}</strong></td>
                    <td><span class="yaye-pill ${e.status === 'Approved' ? 'yaye-pill-green' : (e.status === 'Rejected' ? 'yaye-pill-red' : 'yaye-pill-gold')}">${esc(e.status)}</span></td>
                    <td>${e.status === 'Pending' ? `<div style="display:flex;gap:4px;"><form method="POST" action="/expense-requests/decide/${e.id}?act=approve&back=/chairperson&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-green">✓ ${L(lang,'አጽድቅ','Approve','Kaajjishi')}</button></form><form method="POST" action="/expense-requests/decide/${e.id}?act=reject&back=/chairperson&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></div>` : esc(e.reviewed_by || '')}</td>
                  </tr>`).join('') : `<tr><td colspan="5">${L(lang,'የወጪ ጥያቄ የለም።','No expense requests.','Fulo xa\'mo dino.')}</td></tr>`}
              </table>
            </div>
          </div>

          <div id="ch-analytics" class="adm-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
              <h3 style="margin:0;">📊 ${L(lang, 'የፋይናንስና የአጥቢያው ስታቲስቲክስ', 'Executive Analytics & Reports', 'Istaatistikse nna Rippoorte')}</h3>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <a href="/chairperson/monthly-report?lang=${lang}" class="adm-btn-sm adm-btn-purple">📄 ${L(lang, 'ወርሃዊ ሪፖርት', 'Monthly PDF', 'Aganu Rippoorte')}</a>
                <a href="/chairperson/backup.json" class="adm-btn-sm adm-btn-green">💾 ${L(lang, 'JSON ባክአፕ', 'JSON Backup', 'Baakappe')}</a>
                <a href="/export/members.csv" class="adm-btn-sm adm-btn-blue">📥 ${L(lang, 'አባላት Excel', 'Members CSV', 'Miilla CSV')}</a>
                <a href="/export/finance.csv" class="adm-btn-sm adm-btn-blue">📥 ${L(lang, 'ሂሳብ Excel', 'Finance CSV', 'Woxe CSV')}</a>
              </div>
            </div>
            <div class="adm-grid-2">
              <div class="yaye-chart-card">
                <h4>${L(lang,'የወራት ገቢና ወጪ','Monthly Income vs Expense','Aganu Eo nna Fulo')}</h4>
                <div class="yaye-chart-box"><canvas id="chTrend"></canvas></div>
              </div>
              <div class="yaye-chart-card">
                <h4>${L(lang,'አባላት በጾታ','Members by Gender','Miilla Koora')}</h4>
                <div class="yaye-chart-pie"><canvas id="chGen"></canvas></div>
              </div>
              <div class="yaye-chart-card">
                <h4>${L(lang,'አባላት በአገልግሎት ዘርፍ','Members by Ministry','Soqqanshote Gosa')}</h4>
                <div class="yaye-chart-box"><canvas id="chMin"></canvas></div>
              </div>
              <div class="yaye-chart-card">
                <h4>${L(lang,'የገቢ ምድቦች','Income Breakdown','Eo Gosa')}</h4>
                <div class="yaye-chart-pie"><canvas id="chCat"></canvas></div>
              </div>
            </div>
            <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
            <script>
              var medBarOpts = { responsive:true, maintainAspectRatio:false, plugins:{ legend:{ position:'bottom', labels:{ boxWidth:11, font:{ size:11 } } } }, scales:{ y:{ beginAtZero:true } } };
              var medPieOpts = { responsive:true, maintainAspectRatio:false, cutout:'56%', plugins:{ legend:{ position:'bottom', labels:{ boxWidth:11, padding:8, font:{ size:11 } } } } };
              new Chart(document.getElementById('chTrend'), { type:'bar', options:medBarOpts, data:{ labels:${JSON.stringify(monthlyRows.map(r => r.ym))}, datasets:[{label:${JSON.stringify(L(lang,'ገቢ','Income','Eo'))},data:${JSON.stringify(monthlyRows.map(r => Number(r.inc)))},backgroundColor:'#15803d',borderRadius:5},{label:${JSON.stringify(L(lang,'ወጪ','Expense','Fulo'))},data:${JSON.stringify(monthlyRows.map(r => Number(r.exp)))},backgroundColor:'#dc2626',borderRadius:5}] } });
              new Chart(document.getElementById('chGen'), { type:'doughnut', options:medPieOpts, data:{ labels:${JSON.stringify(byGender.length ? byGender.map(r => r.lbl) : ['No Data'])}, datasets:[{data:${JSON.stringify(byGender.length ? byGender.map(r => r.c) : [1])},backgroundColor:['#1e3a8a','#db2777','#d97706']}] } });
              new Chart(document.getElementById('chMin'), { type:'bar', options:medBarOpts, data:{ labels:${JSON.stringify(byMinistry.length ? byMinistry.map(r => r.lbl) : ['No Data'])}, datasets:[{label:${JSON.stringify(L(lang,'አባላት','Members','Miilla'))},data:${JSON.stringify(byMinistry.length ? byMinistry.map(r => r.c) : [0])},backgroundColor:'#7c3aed',borderRadius:5}] } });
              new Chart(document.getElementById('chCat'), { type:'doughnut', options:medPieOpts, data:{ labels:${JSON.stringify(catRows.length ? catRows.map(c => c.category) : ['No Data'])}, datasets:[{data:${JSON.stringify(catRows.length ? catRows.map(c => Number(c.total)) : [1])},backgroundColor:['#059669','#2563eb','#d97706','#e11d48','#7c3aed']}] } });
            </script>
          </div>

          <div id="ch-polls" class="adm-card">
            <h3>🗳️ ${L(lang, 'የምዕመናን ድምፅ መስጫ አስተዳደር', 'Manage Live Church Polls', 'Amma\'naanote Huuro Gashshi')}</h3>
            <form method="POST" action="/polls/create?back=/chairperson&lang=${lang}">
              <input class="adm-input" name="question" placeholder="${L(lang,'ጥያቄ *','Poll Question *','Xa\'mo *')}" required />
              <div class="adm-form-row">
                <input class="adm-input" name="opt1" placeholder="${L(lang,'ምርጫ 1 *','Option 1 *','Dooro 1 *')}" required />
                <input class="adm-input" name="opt2" placeholder="${L(lang,'ምርጫ 2 *','Option 2 *','Dooro 2 *')}" required />
                <input class="adm-input" name="opt3" placeholder="${L(lang,'ምርጫ 3','Option 3','Dooro 3')}" />
                <button type="submit" class="adm-btn-sm adm-btn-purple" style="height:36px;">+ ${L(lang,'ክፈት','Open Poll','Fani')}</button>
              </div>
            </form>
            <table class="adm-table"><tr><th>${L(lang,'ጥያቄ','Question','Xa\'mo')}</th><th>${L(lang,'ውጤት','Results','Guma')}</th><th></th></tr>${polls.map(p => `<tr><td><strong>${esc(p.question)}</strong></td><td>${esc(p.opt1)}: ${p.votes1} | ${esc(p.opt2)}: ${p.votes2} ${p.opt3 ? '| ' + esc(p.opt3) + ': ' + p.votes3 : ''}</td><td><form method="POST" action="/polls/delete/${p.id}?back=/chairperson&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}</table>
          </div>

          <div class="adm-grid-2">
            <div id="ch-minutes" class="adm-card">
              <h3>📝 ${L(lang, 'የስብሰባ ቃለ-ጉባኤ', 'Meeting Minutes', 'Qale-Gubae')}</h3>
              <form method="POST" action="/admin/add-minute?from=chairperson&lang=${lang}">
                <input class="adm-input" name="title" placeholder="${L(lang,'ርዕስ *','Title *','Umo *')}" required />
                <textarea class="adm-input" name="decisions" rows="2" placeholder="${L(lang,'ውሳኔዎች *','Decisions *','Gumulo *')}" required></textarea>
                <button class="adm-btn-sm adm-btn-blue">+ ${L(lang,'መዝግብ','Save','Borreessi')}</button>
              </form>
              <table class="adm-table"><tr><th>${L(lang,'ርዕስ','Title','Umo')}</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th></tr>${minutes.map(m => `<tr><td><strong>${esc(m.title)}</strong><br/><small>${esc(m.decisions)}</small></td><td><form method="POST" action="/admin/toggle-minute/${m.id}?from=chairperson&lang=${lang}" style="margin:0;"><button class="adm-btn-sm ${m.status === 'Completed' ? 'adm-btn-green' : 'adm-btn-amber'}">${esc(m.status)}</button></form></td></tr>`).join('')}</table>
            </div>

            <div id="ch-assets" class="adm-card">
              <h3>🏛️ ${L(lang, 'የቤተክርስቲያን ንብረት', 'Church Assets', 'Beetete Kiristaane Jajja')}</h3>
              <form method="POST" action="/admin/add-asset?from=chairperson&lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="item_name" placeholder="${L(lang,'ንብረት *','Item Name *','Jajja *')}" required />
                <input class="adm-input" type="number" name="quantity" value="1" min="1" />
                <select class="adm-input" name="condition"><option value="Good">Good</option><option value="Needs Repair">Needs Repair</option></select>
                <button class="adm-btn-sm adm-btn-green">+ ${L(lang,'ጨምር','Add','Ledi')}</button>
              </form>
              <table class="adm-table"><tr><th>${L(lang,'ንብረት','Item','Jajja')}</th><th>${L(lang,'ብዛት','Qty','Kiiro')}</th><th>${L(lang,'ሁኔታ','Condition','Gara')}</th></tr>${assets.map(a => `<tr><td>${esc(a.item_name)}</td><td>${a.quantity}</td><td>${esc(a.condition)}</td></tr>`).join('')}</table>
            </div>
          </div>

          <div id="ch-banks" class="adm-grid-2">
            <div class="adm-card">
              <h3>🏦 ${L(lang, 'የባንክና ቴሌብር አካውንቶች', 'Bank & Telebirr Accounts', 'Baankete Akawunte')}</h3>
              <form method="POST" action="/chairperson/add-bank?lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="bank_name" placeholder="${L(lang,'ባንክ','Bank','Baanke')}" required />
                <input class="adm-input" name="account_name" placeholder="${L(lang,'ስም','Account Name','Su\'ma')}" required />
                <input class="adm-input" name="account_number" placeholder="${L(lang,'ቁጥር','Account No','Kiiro')}" required />
                <button class="adm-btn-sm adm-btn-blue">+ ${L(lang,'ጨምር','Add','Ledi')}</button>
              </form>
              <table class="adm-table"><tr><th>${L(lang,'ባንክ','Bank','Baanke')}</th><th>${L(lang,'ቁጥር','Number','Kiiro')}</th><th></th></tr>${banks.map(b => `<tr><td>${esc(b.bank_name)}</td><td><code>${esc(b.account_number)}</code></td><td><form method="POST" action="/chairperson/delete-bank/${b.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}</table>
            </div>

            <div class="adm-card">
              <h3>🔐 ${L(lang, 'የመሪዎች ፓስወርድ መቀየሪያ', 'Reset Staff Password', 'Massaagaanote Paasworde Soorri')}</h3>
              <form method="POST" action="/chairperson/reset-password?lang=${lang}">
                <select class="adm-input" name="target_role"><option value="chairperson">Chairperson</option><option value="secretary">Secretary</option><option value="treasurer">Treasurer</option><option value="auditor">Auditor</option><option value="deacon">Deacon</option><option value="elders">Elders</option></select>
                <input class="adm-input" name="new_username" placeholder="${L(lang,'አዲስ Username (Optional)','New Username (Optional)','Haaro Username')}" />
                <input class="adm-input" type="password" name="new_password" placeholder="${L(lang,'አዲስ ፓስወርድ *','New Password *','Haaro Paasworde *')}" required />
                <button class="adm-btn-sm adm-btn-green">${L(lang,'ፓስወርድ ቀይር','Update Password','Soorri')}</button>
              </form>
            </div>
          </div>

          <div class="adm-card">
            <h3>📋 ${L(lang, 'የቅርብ ጊዜ እንቅስቃሴዎች', 'Activity Audit Logs', 'Loosu Keeshsho')}</h3>
            <div class="adm-table-wrap"><table class="adm-table"><tr><th>${L(lang,'መሪ','User','Massagaanchu')}</th><th>${L(lang,'ተግባር','Action','Looso')}</th><th>${L(lang,'ዝርዝር','Details','Tirto')}</th></tr>${logs.map(l => `<tr><td>${esc(l.actor_name)}</td><td><span class="yaye-pill yaye-pill-blue">${esc(l.action)}</span></td><td>${esc(l.details)}</td></tr>`).join('')}</table></div>
          </div>`;
        res.send(renderLayout(req, { title: L(lang, 'ሊቀመንበር ዳሽቦርድ', 'Chairperson Dashboard', 'Umo Daashiboorde'), body }));
    });

    app.post('/chairperson/add-bank', requireRole('chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await q('INSERT INTO bank_accounts (bank_name, account_name, account_number) VALUES ($1,$2,$3)', [xss(req.body.bank_name || ''), xss(req.body.account_name || ''), xss(req.body.account_number || '')]);
        res.redirect(`/chairperson?saved=1&lang=${lang}`);
    });
    app.post('/chairperson/delete-bank/:id', requireRole('chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await q('DELETE FROM bank_accounts WHERE id=$1', [req.params.id]);
        res.redirect(`/chairperson?saved=1&lang=${lang}`);
    });
    app.post('/chairperson/reset-password', requireRole('chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        const role = String(req.body.target_role || ''), pass = String(req.body.new_password || ''), uname = String(req.body.new_username || '').trim();
        if (role && pass.length >= 4) {
            const hash = await bcrypt.hash(pass, 10);
            if (uname) await q('UPDATE staff_users SET password_hash=$1, username=$2, updated_at=NOW() WHERE role=$3', [hash, uname, role]);
            else await q('UPDATE staff_users SET password_hash=$1, updated_at=NOW() WHERE role=$2', [hash, role]);
        }
        res.redirect(`/chairperson?saved=1&lang=${lang}`);
    });
    app.post('/admin/add-minute', requireRole('chairperson', 'secretary'), async (req, res) => {
        const lang = getActiveLang(req);
        const from = req.query.from === 'secretary' ? '/secretary' : '/chairperson';
        await q('INSERT INTO meeting_minutes (committee, title, decisions, action_owner, created_by) VALUES ($1,$2,$3,$4,$5)', [xss(req.body.committee || 'Board'), xss(req.body.title || ''), xss(req.body.decisions || ''), xss(req.body.action_owner || ''), req.session.user.full_name]);
        res.redirect(`${from}?saved=1&lang=${lang}`);
    });
    app.post('/admin/toggle-minute/:id', requireRole('chairperson', 'secretary'), async (req, res) => {
        const lang = getActiveLang(req);
        const from = req.query.from === 'secretary' ? '/secretary' : '/chairperson';
        await q("UPDATE meeting_minutes SET status = CASE WHEN status='Completed' THEN 'Pending' ELSE 'Completed' END WHERE id=$1", [req.params.id]);
        res.redirect(`${from}?saved=1&lang=${lang}`);
    });
    app.post('/admin/add-asset', requireRole('chairperson', 'secretary'), async (req, res) => {
        const lang = getActiveLang(req);
        const from = req.query.from === 'secretary' ? '/secretary' : '/chairperson';
        await q('INSERT INTO church_assets (asset_code, item_name, quantity, condition, assigned_to) VALUES ($1,$2,$3,$4,$5)', [xss(req.body.asset_code || ''), xss(req.body.item_name || ''), parseInt(req.body.quantity, 10) || 1, xss(req.body.condition || 'Good'), xss(req.body.assigned_to || '')]);
        res.redirect(`${from}?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // DASHBOARD #2: SECRETARY (/secretary — 100% Trilingual)
    // =========================================================================
    app.get('/secretary', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await ready;
        const search = String(req.query.q || '').trim();
        const members = search
            ? await q('SELECT * FROM members WHERE full_name ILIKE $1 OR phone ILIKE $1 OR member_code ILIKE $1 ORDER BY id DESC LIMIT 100', [`%${search}%`])
            : await q('SELECT * FROM members ORDER BY id DESC LIMIT 100');
        const families = await q('SELECT * FROM families ORDER BY id DESC LIMIT 40');
        const kids = await q('SELECT * FROM sunday_school ORDER BY id DESC LIMIT 40');
        const volunteers = await q('SELECT * FROM volunteer_signups ORDER BY id DESC LIMIT 30');
        const letters = await q('SELECT * FROM transfer_letters ORDER BY id DESC LIMIT 25');
        const calendar = await q('SELECT * FROM church_calendar ORDER BY event_date ASC, id DESC LIMIT 20');
        const photos = await q('SELECT * FROM gallery_photos ORDER BY id DESC LIMIT 12');
        const sermons = await q('SELECT * FROM sermons ORDER BY id DESC LIMIT 15');
        const hymns = await q('SELECT * FROM hymns ORDER BY id DESC LIMIT 15');
        const announcements = await q('SELECT * FROM announcements ORDER BY id DESC LIMIT 15');
        const suggestions = await q('SELECT * FROM suggestions ORDER BY id DESC LIMIT 15');
        const phoneList = members.map(m => m.phone).filter(Boolean).join(', ');

        const body = `
          ${dashNav(req, 'secretary', lang, req.session.user)}
          <div class="adm-subnav">
            <a href="/secretary/id-cards?lang=${lang}" style="background:linear-gradient(135deg,#b45309,#f59e0b) !important;color:#0b192c !important;">👑 ${L(lang, 'ID ስቱዲዮ (7 መሪ • ዲያቆን • አባል)', 'ID Card Studio', 'ID Istudiyo')}</a>
            <a href="#sec-members">🪪 ${L(lang, 'አባላት', 'Members', 'Miilla')}</a>
            <a href="#sec-families">👨‍👩‍👧‍👦 ${L(lang, 'ቤተሰቦች', 'Families', 'Maate')}</a>
            <a href="#sec-kids">🧒 ${L(lang, 'ሰንበት ት/ቤት', 'Sunday School', 'Sambatu Roso')}</a>
            <a href="#sec-vol">🤝 ${L(lang, 'በጎ ፈቃደኞች', 'Volunteers', 'Soqqamaano')}</a>
            <a href="#sec-letters">✉️ ${L(lang, 'ሸኚ ደብዳቤዎች', 'Letters', 'Sokka')}</a>
            <a href="#sec-cal">📅 ${L(lang, 'ካላንደር', 'Calendar', 'Kalaandare')}</a>
            <a href="#sec-gallery">🖼️ ${L(lang, 'ፎቶ ጋለሪ', 'Gallery', 'Foto')}</a>
            <a href="#sec-media">🎧 ${L(lang, 'ስብከት & መዝሙር', 'Sermons & Hymns', 'Lallawa & Faarso')}</a>
            <a href="#sec-ann">📢 ${L(lang, 'ማስታወቂያ & ተረኛ', 'News & Roster', 'Egensiisa & Hooro')}</a>
            <a href="/secretary/documents?lang=${lang}">🗂️ ${L(lang, 'የሰነዶች ካዝና', 'Document Vault', 'Sanadoote')}</a>
            <a href="/secretary/choir?lang=${lang}">🎼 ${L(lang, 'መዘምራን ክፍል', 'Choir Manager', 'Faarsaano')}</a>
            <a href="/library?lang=${lang}">📚 ${L(lang, 'መጻሕፍት ቤት', 'E-Books Library', 'Maxaaffa')}</a>
            <a href="/secretary/templates?lang=${lang}">✉️ ${L(lang, 'የመልዕክት ቅጾች', 'Broadcast Templates', 'Sokka Qixxo')}</a>
            <a href="/greeting-card?lang=${lang}">🎂 ${L(lang, 'የበዓል ካርድ', 'Greeting Cards', 'Kaarde')}</a>
            <a href="/live?lang=${lang}">🔴 ${L(lang, 'ቀጥታ ስርጭት', 'Live Stream', 'Kallaatti')}</a>
          </div>

          <div id="sec-members" class="adm-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
              <h2 style="margin:0;">📝 ${L(lang, 'የጸሐፊ ዳሽቦርድ — የአባላት መዝገብ', 'Secretary Dashboard — Members', 'Borreessaanchu — Miilla')} (${members.length})</h2>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <a href="/export/members.csv" class="adm-btn-sm adm-btn-green">📥 Excel</a>
                <a href="/secretary/id-cards?lang=${lang}" class="adm-btn-sm adm-btn-blue" style="background:linear-gradient(135deg,#b45309,#f59e0b);color:#0b192c;">🪪 ${L(lang, 'ID ካርድ ስቱዲዮ (7 መሪዎች • ዲያቆን • አባል)', 'ID Card Studio (7 Leaders • Deacons • Members)', 'ID Istudiyo (7 Massaagaano • Diyaaqoona • Miilla)')}</a>
                <a href="/certificate?lang=${lang}" class="adm-btn-sm adm-btn-amber">📜 ${L(lang, 'ሰርተፊኬት', 'Certificate', 'Sartifikeete')}</a>
                <button type="button" onclick="navigator.clipboard.writeText(document.getElementById('secPh').value);alert('Copied!');" class="adm-btn-sm adm-btn-purple">📋 ${L(lang, 'ስልክ ኮፒ', 'Copy Phones', 'Bilbila Koppi')}</button>
              </div>
            </div>
            <textarea id="secPh" style="display:none;">${esc(phoneList)}</textarea>
            <form method="GET" action="/secretary" class="adm-form-row">
              <input type="hidden" name="lang" value="${lang}" />
              <input class="adm-input" name="q" value="${esc(search)}" placeholder="${L(lang, 'በስም፣ ስልክ ወይም ID ፈልግ...', 'Search name, phone or ID...', 'Su\'ma woy bilbila hasi...')}" />
              <button type="submit" class="adm-btn-sm adm-btn-blue" style="height:36px;">🔍 ${L(lang, 'ፈልግ', 'Search', 'Hasi')}</button>
            </form>
            <div class="adm-table-wrap"><table class="adm-table">
              <tr><th>ID</th><th>${L(lang,'ስም','Name','Su\'ma')}</th><th>${L(lang,'ስልክ','Phone','Bilbila')}</th><th>${L(lang,'ሁኔታ & ቀጠና','Status & Ketena','Gara & Qaxana')}</th><th>ID</th></tr>
              ${members.map(m => `<tr><td><code>${esc(m.member_code)}</code></td><td colspan="3"><form method="POST" action="/secretary/edit-member/${m.id}?lang=${lang}" style="display:flex;gap:4px;flex-wrap:wrap;margin:0;align-items:center;"><input name="full_name" value="${esc(m.full_name)}" style="width:140px;padding:3px 6px;margin:0;" required /><input name="phone" value="${esc(m.phone || '')}" placeholder="Phone" style="width:105px;padding:3px 6px;margin:0;" /><input name="ministry" value="${esc(m.ministry || '')}" placeholder="Ministry" style="width:105px;padding:3px 6px;margin:0;" /><input name="cell_group" value="${esc(m.cell_group || '')}" placeholder="Ketena" style="width:70px;padding:3px 6px;margin:0;" /><select name="status" style="padding:3px;width:auto;margin:0;"><option value="Active" ${m.status === 'Active' ? 'selected' : ''}>Active</option><option value="Transferred" ${m.status === 'Transferred' ? 'selected' : ''}>Transferred</option><option value="Inactive" ${m.status === 'Inactive' ? 'selected' : ''}>Inactive</option></select><button class="adm-btn-sm adm-btn-green">${L(lang,'አስቀምጥ','Save','Qixxeessi')}</button></form></td><td style="display:flex;gap:4px;"><a href="/member-card/${encodeURIComponent(m.member_code)}?lang=${lang}" class="adm-btn-sm adm-btn-blue">🪪 ID</a><form method="POST" action="/secretary/delete-member/${m.id}?lang=${lang}" style="margin:0;" onsubmit="return confirm('Delete member?');"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}
            </table></div>
          </div>

          <div class="adm-grid-2">
            <div id="sec-families" class="adm-card">
              <h3>👨‍👩‍👧‍👦 ${L(lang, 'የቤተሰብ መዝገብ', 'Family Registry', 'Maatete Borro')} (${families.length})</h3>
              <form method="POST" action="/families/add?back=/secretary&lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="head_name" placeholder="${L(lang,'አባወራ *','Family Head *','Umo *')}" required />
                <input class="adm-input" name="phone" placeholder="${L(lang,'ስልክ','Phone','Bilbila')}" />
                <input class="adm-input" type="number" name="members_count" value="2" min="1" />
                <button class="adm-btn-sm adm-btn-green" style="height:36px;">+ ${L(lang,'ጨምር','Add','Ledi')}</button>
              </form>
              <table class="adm-table"><tr><th>ID</th><th>${L(lang,'ቤተሰብ','Family','Maate')}</th><th>#</th><th></th></tr>${families.map(f => `<tr><td><code>${esc(f.family_code)}</code></td><td><strong>${esc(f.head_name)}</strong></td><td>${f.members_count}</td><td><form method="POST" action="/families/delete/${f.id}?back=/secretary&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}</table>
            </div>

            <div id="sec-kids" class="adm-card">
              <h3>🧒 ${L(lang, 'የሰንበት ት/ቤት ሕፃናት', 'Sunday School Kids', 'Sambatu Roso Ooso')} (${kids.length})</h3>
              <form method="POST" action="/sunday-school/add?back=/secretary&lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="child_name" placeholder="${L(lang,'የልጁ ስም *','Child Name *','Qaaqqu Su\'ma *')}" required />
                <input class="adm-input" type="number" name="age" value="7" />
                <input class="adm-input" name="parent_name" placeholder="${L(lang,'ወላጅ *','Parent *','Annu/Ama *')}" required />
                <button class="adm-btn-sm adm-btn-amber" style="height:36px;">+ ${L(lang,'ጨምር','Add','Ledi')}</button>
              </form>
              <table class="adm-table"><tr><th>${L(lang,'ልጅ','Child','Qaaqqo')}</th><th>${L(lang,'ዕድሜ','Age','Diro')}</th><th>${L(lang,'ወላጅ','Parent','Annu/Ama')}</th><th></th></tr>${kids.map(k => `<tr><td><strong>${esc(k.child_name)}</strong></td><td>${k.age || '-'}</td><td>${esc(k.parent_name)}</td><td><form method="POST" action="/sunday-school/delete/${k.id}?back=/secretary&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}</table>
            </div>
          </div>

          <div class="adm-grid-2">
            <div id="sec-vol" class="adm-card">
              <h3>🤝 ${L(lang, 'የበጎ ፈቃድ አገልጋዮች', 'Volunteer Applications', 'Soqqamaano')} (${volunteers.length})</h3>
              <table class="adm-table"><tr><th>${L(lang,'ስም','Name','Su\'ma')}</th><th>${L(lang,'ዘርፍ','Ministry','Soqqansho')}</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th><th></th></tr>${volunteers.map(v => `<tr><td><strong>${esc(v.full_name)}</strong></td><td>${esc(v.ministry)}</td><td>${esc(v.status)}</td><td style="display:flex;gap:4px;">${v.status !== 'Approved' ? `<form method="POST" action="/volunteers/approve/${v.id}?back=/secretary&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-green">✓</button></form>` : ''}<form method="POST" action="/volunteers/delete/${v.id}?back=/secretary&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}</table>
            </div>

            <div id="sec-letters" class="adm-card">
              <h3>✉️ ${L(lang, 'የሸኚ / ምስክርነት ደብዳቤዎች', 'Transfer & Recommendation Letters', 'Soorrishamatenna Sokka')} (${letters.length})</h3>
              <table class="adm-table"><tr><th>${L(lang,'አባል','Member','Miila')}</th><th>${L(lang,'መድረሻ','Destination','Hadhatto')}</th><th>PDF</th></tr>${letters.map(l => `<tr><td><strong>${esc(l.member_name)}</strong></td><td>${esc(l.destination_church)}</td><td><a href="/transfer-letter/print/${l.id}?lang=${lang}" class="adm-btn-sm adm-btn-blue">🖨️ ${L(lang,'አትም','Print','Attami')}</a></td></tr>`).join('')}</table>
            </div>
          </div>

          <div class="adm-grid-2">
            <div id="sec-cal" class="adm-card">
              <h3>📅 ${L(lang, 'የቤተክርስቲያን ካላንደር', 'Church Events Calendar', 'Beetete Kiristaane Kalaandare')}</h3>
              <form method="POST" action="/calendar/add?back=/secretary&lang=${lang}">
                <div class="adm-form-row">
                  <input class="adm-input" type="date" name="event_date" required />
                  <input class="adm-input" name="ethiopian_date" placeholder="${L(lang,'የኢትዮጵያ ቀን','Ethiopian Date','Itiyophiyu Barra')}" />
                  <input class="adm-input" name="title" placeholder="${L(lang,'ፕሮግራም *','Event Title *','Prograame *')}" required />
                </div>
                <button class="adm-btn-sm adm-btn-blue">+ ${L(lang,'ጨምር','Add Event','Ledi')}</button>
              </form>
              <table class="adm-table"><tr><th>${L(lang,'ቀን','Date','Barra')}</th><th>${L(lang,'ፕሮግራም','Event','Prograame')}</th><th></th></tr>${calendar.map(c => `<tr><td>${esc(c.event_date)}</td><td><strong>${esc(c.title)}</strong></td><td><form method="POST" action="/calendar/delete/${c.id}?back=/secretary&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}</table>
            </div>

            <div id="sec-gallery" class="adm-card">
              <h3>🖼️ ${L(lang, 'የፎቶ ጋለሪ አስተዳደር', 'Photo Gallery Manager', 'Foto Gaaleri')}</h3>
              <form method="POST" action="/gallery/upload?back=/secretary&lang=${lang}" enctype="multipart/form-data">
                <div class="adm-form-row">
                  <select class="adm-input" name="album"><option value="Worship">${L(lang,'አምልኮ','Worship','Magansi\'ra')}</option><option value="Baptism">${L(lang,'ጥምቀት','Baptism','Cuu\'ma')}</option><option value="Conference">${L(lang,'ጉባኤ','Conference','Gubae')}</option></select>
                  <input class="adm-input" name="caption" placeholder="${L(lang,'መግለጫ *','Caption *','Tirto *')}" required />
                </div>
                <input class="adm-input" type="file" name="photo" accept="image/*" required />
                <button class="adm-btn-sm adm-btn-purple">⬆️ ${L(lang,'ፎቶ ጫን','Upload Photo','Foto Fe\'i')}</button>
              </form>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">${photos.map(p => `<div style="text-align:center;"><img src="/files/${encodeURIComponent(p.photo_file)}" style="width:64px;height:64px;object-fit:cover;border-radius:8px;display:block;" /><form method="POST" action="/gallery/delete/${p.id}?back=/secretary&lang=${lang}" style="margin-top:4px;"><button class="adm-btn-sm adm-btn-red" style="padding:2px 6px;">✕</button></form></div>`).join('')}</div>
            </div>
          </div>

          <div id="sec-media" class="adm-grid-2">
            <div class="adm-card">
              <h3>🎧 ${L(lang, 'ስብከቶችን ጫን', 'Post Sermons', 'Lallawa Fe\'i')}</h3>
              <form method="POST" action="/sermons/add?back=/secretary&lang=${lang}">
                <div class="adm-form-row"><input class="adm-input" name="title" placeholder="${L(lang,'ርዕስ *','Title *','Umo *')}" required /><input class="adm-input" name="preacher" placeholder="${L(lang,'ሰባኪ *','Preacher *','Lallawaanchu *')}" required /></div>
                <input class="adm-input" name="media_url" placeholder="YouTube / Audio URL" />
                <button class="adm-btn-sm adm-btn-blue">+ ${L(lang,'ልቀቅ','Publish','Fushshi')}</button>
              </form>
              <table class="adm-table"><tr><th>${L(lang,'ርዕስ','Title','Umo')}</th><th>${L(lang,'ሰባኪ','Preacher','Lallawaanchu')}</th><th></th></tr>${sermons.map(s => `<tr><td>${esc(s.title)}</td><td>${esc(s.preacher)}</td><td><form method="POST" action="/sermons/delete/${s.id}?back=/secretary&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}</table>
            </div>

            <div class="adm-card">
              <h3>🎵 ${L(lang, 'ዲጂታል መዝሙር ጨምር', 'Add Digital Hymn', 'Faarso Ledi')}</h3>
              <form method="POST" action="/hymns/add?back=/secretary&lang=${lang}">
                <div class="adm-form-row"><input class="adm-input" name="hymn_no" placeholder="#002" /><input class="adm-input" name="title" placeholder="${L(lang,'ርዕስ *','Title *','Umo *')}" required /><select class="adm-input" name="language"><option value="አማርኛ">አማርኛ</option><option value="Sidaamu Afoo">Sidaamu Afoo</option><option value="English">English</option></select></div>
                <textarea class="adm-input" name="lyrics" rows="2" placeholder="${L(lang,'ግጥም *','Lyrics *','Faarso Qaale *')}" required></textarea>
                <button class="adm-btn-sm adm-btn-purple">+ ${L(lang,'አስቀምጥ','Save Hymn','Qixxeessi')}</button>
              </form>
              <table class="adm-table"><tr><th>#</th><th>${L(lang,'ርዕስ','Title','Umo')}</th><th></th></tr>${hymns.map(h => `<tr><td>${esc(h.hymn_no || h.id)}</td><td>${esc(h.title)}</td><td><form method="POST" action="/hymns/delete/${h.id}?back=/secretary&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}</table>
            </div>
          </div>

          <div id="sec-ann" class="adm-grid-2">
            <div class="adm-card">
              <h3>📢 ${L(lang, 'ማስታወቂያ ልቀቅ', 'Post Announcement', 'Egensiisa Fushshi')}</h3>
              <form method="POST" action="/secretary/announcement?lang=${lang}">
                <input class="adm-input" name="title" placeholder="${L(lang,'ርዕስ *','Title *','Umo *')}" required />
                <input class="adm-input" name="event_date" placeholder="${L(lang,'ቀን','Date','Barra')}" />
                <textarea class="adm-input" name="body" rows="2" placeholder="${L(lang,'መልዕክት *','Message *','Sokka *')}" required></textarea>
                <button class="adm-btn-sm adm-btn-blue">📢 ${L(lang,'ልቀቅ','Publish','Fushshi')}</button>
              </form>
              <table class="adm-table"><tr><th>${L(lang,'ርዕስ','Title','Umo')}</th><th></th></tr>${announcements.map(a => `<tr><td>${esc(a.title)}</td><td><form method="POST" action="/secretary/delete-announcement/${a.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}</table>
            </div>

            <div class="adm-card">
              <h3>📅 ${L(lang, 'የሳምንቱ ተረኛ & አስተያየቶች', 'Weekly Roster & Suggestions', 'Hooro & Hedo')}</h3>
              <form method="POST" action="/secretary/add-roster?lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="service_date" placeholder="${L(lang,'ቀን *','Date *','Barra *')}" required />
                <input class="adm-input" name="worship_leader" placeholder="${L(lang,'መድረክ መሪ','Leader','Massagaanchu')}" />
                <input class="adm-input" name="preacher" placeholder="${L(lang,'ሰባኪ','Preacher','Lallawaanchu')}" />
                <button class="adm-btn-sm adm-btn-green">+ ${L(lang,'ተረኛ','Add Roster','Ledi')}</button>
              </form>
              <table class="adm-table"><tr><th>${L(lang,'አስተያየት','Suggestion','Hedo')}</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th></tr>${suggestions.map(s => `<tr><td><strong>${esc(s.sender_name)}</strong>: ${esc(s.message)}</td><td><form method="POST" action="/secretary/reply-suggestion/${s.id}?lang=${lang}" style="display:flex;gap:4px;flex-wrap:wrap;margin:0;"><input name="reply" value="${esc(s.reply || '')}" placeholder="${L(lang,'ምላሽ ይጻፉ...','Write reply...','Dawaro...')}" style="width:140px;padding:3px;margin:0;" /><select name="status" style="width:auto;padding:2px;margin:0;"><option value="New" ${s.status === 'New' ? 'selected' : ''}>New</option><option value="Reviewed" ${s.status === 'Reviewed' ? 'selected' : ''}>Reviewed</option><option value="Action Taken" ${s.status === 'Action Taken' ? 'selected' : ''}>Action Taken</option></select><button class="adm-btn-sm adm-btn-blue">Save</button></form></td></tr>`).join('')}</table>
            </div>
          </div>`;
        res.send(renderLayout(req, { title: L(lang, 'ጸሐፊ ዳሽቦርድ', 'Secretary Dashboard', 'Borreessaanchu Daashiboorde'), body }));
    });

    app.post('/secretary/edit-member/:id', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await q('UPDATE members SET full_name=COALESCE(NULLIF($1,\'\'),full_name), phone=$2, ministry=$3, cell_group=$4, status=$5 WHERE id=$6', [
            xss(req.body.full_name || ''), xss(req.body.phone || ''), xss(req.body.ministry || ''), xss(req.body.cell_group || ''), xss(req.body.status || 'Active'), req.params.id
        ]);
        await logActivity(req, 'EDIT_MEMBER', `Updated member #${req.params.id}`);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });
    app.post('/secretary/delete-member/:id', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        if (ctx.moveToTrash) await ctx.moveToTrash(req, 'members', req.params.id);
        await q('DELETE FROM members WHERE id=$1', [req.params.id]);
        await logActivity(req, 'DELETE_MEMBER', `Deleted member #${req.params.id}`);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });
    app.post('/secretary/announcement', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await q('INSERT INTO announcements (title, category, event_date, body, created_by) VALUES ($1,$2,$3,$4,$5)', [xss(req.body.title || ''), 'Announcement', xss(req.body.event_date || ''), xss(req.body.body || ''), req.session.user.full_name]);
        sendTelegramAlert(`📢 *${xss(req.body.title || '')}*\n${xss(req.body.body || '')}`);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });
    app.post('/secretary/delete-announcement/:id', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        if (ctx.moveToTrash) await ctx.moveToTrash(req, 'announcements', req.params.id);
        await q('DELETE FROM announcements WHERE id=$1', [req.params.id]);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });
    app.post('/secretary/add-roster', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await q('INSERT INTO duty_rosters (service_date, service_type, worship_leader, preacher, choir_group, sound_tech, ushers, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [
            xss(req.body.service_date || ''), 'Sunday Service', xss(req.body.worship_leader || ''), xss(req.body.preacher || ''), xss(req.body.choir_group || ''), xss(req.body.sound_tech || ''), xss(req.body.ushers || ''), req.session.user.full_name
        ]);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });
    app.post('/secretary/reply-suggestion/:id', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await q('UPDATE suggestions SET status=$1, reply=$2, is_read=TRUE WHERE id=$3', [xss(req.body.status || 'Reviewed'), xss(req.body.reply || ''), req.params.id]);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // DASHBOARD #3: TREASURER (/treasurer)
    // AUTO ETHIOPIAN CALENDAR DATE & ETHIOPIAN TIME ON ALL INCOME & EXPENSE RECORDS + 100% TRILINGUAL!
    // =========================================================================
    app.get('/treasurer', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await ready;
        const month = currentMonthStr();
        const nowEth = getEthiopianNow();
        const records = await q('SELECT * FROM finance_records ORDER BY id DESC LIMIT 60');
        const gifts = await q('SELECT * FROM special_gifts ORDER BY id DESC LIMIT 25');
        const campaigns = await q('SELECT * FROM fundraising_campaigns ORDER BY id DESC');
        const pledges = await q('SELECT * FROM member_pledges ORDER BY id DESC LIMIT 40');
        const expReqs = await q('SELECT * FROM expense_requests ORDER BY id DESC LIMIT 20');
        const charity = await q('SELECT * FROM charity_aid ORDER BY id DESC LIMIT 20');
        const deaconOffers = await q('SELECT * FROM deacon_offerings ORDER BY id DESC LIMIT 15');
        const inc = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Income'"))?.s || 0);
        const exp = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Expense'"))?.s || 0);
        const budgets = await getBudgetComparison(month);

        const body = `
          ${dashNav(req, 'treasurer', lang, req.session.user)}
          <div class="adm-subnav">
            <a href="#tr-ledger">📒 ${L(lang, 'ገቢና ወጪ መዝገብ', 'Income & Expense', 'Eo & Fulo')}</a>
            <a href="#tr-budget">🎯 ${L(lang, 'በጀት', 'Budgets', 'Bajete')}</a>
            <a href="#tr-fund">🏗️ ${L(lang, 'የልማት ገቢ ባር', 'Fundraising', 'Latishsha')}</a>
            <a href="#tr-pledge">🤝 ${L(lang, 'ቃል ኪዳኖች', 'Pledges', 'Qaale')}</a>
            <a href="#tr-expreq">💳 ${L(lang, 'የወጪ ጥያቄዎች', 'Expense Requests', 'Fulo Xa\'mo')}</a>
            <a href="#tr-charity">❤️ ${L(lang, 'በጎ አድራጎት', 'Charity', 'Kaa\'lo')}</a>
            <a href="/treasurer/payroll?lang=${lang}">💼 ${L(lang, 'ደመወዝ & Payslip', 'Staff Payroll', 'Mindaa')}</a>
            <a href="/treasurer/annual-report?lang=${lang}">📑 ${L(lang, 'ዓመታዊ ሪፖርት PDF', 'Annual Statement PDF', 'Diru Rippoorte')}</a>
            <a href="/secretary/documents?lang=${lang}">🗂️ ${L(lang, 'ሰነዶች ካዝና', 'Documents', 'Sanadoote')}</a>
          </div>

          <div class="yaye-stats-row">
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(inc)}</div><div class="yaye-stat-lbl">${L(lang, 'ጠቅላላ ገቢ (ETB)', 'Total Income (ETB)', 'Xaphooma Eo (ETB)')}</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(exp)}</div><div class="yaye-stat-lbl">${L(lang, 'ጠቅላላ ወጪ (ETB)', 'Total Expense (ETB)', 'Xaphooma Fulo (ETB)')}</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(inc - exp)}</div><div class="yaye-stat-lbl">${L(lang, 'ቀሪ ሂሳብ (ETB)', 'Net Balance (ETB)', 'Gate Woxe (ETB)')}</div></div>
          </div>

          <div id="tr-ledger" class="adm-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
              <h2 style="margin:0;">💰 ${L(lang, 'የገንዘብ ያዥ ዳሽቦርድ (ገቢ እና ወጪ መመዝገቢያ)', 'Church Treasurer — Income & Expense Entry', 'Woxu Amadaanchu — Eo nna Fulo')}</h2>
              <a href="/export/finance.csv" class="adm-btn-sm adm-btn-green">📥 ${L(lang, 'Excel/CSV አውርድ', 'Export CSV', 'CSV Fushshi')}</a>
            </div>
            <div class="adm-eth-stamp">
              <span>🤖 ${L(lang, 'ሲስተሙ በራሱ የሚመዘግበው የኢትዮጵያ ቀንና ሰዓት፦', 'Auto-Recorded Ethiopian Calendar Date & Time:', 'Sisteme Uminsa Borreessitanno Itiyophiyu Barrinna Saate:')}</span>
              <span>📅 <strong class="yaye-live-eth-date">${L(lang, nowEth.dateAm, nowEth.dateEn, nowEth.dateSid)}</strong></span>
              <span>🕒 <strong class="yaye-live-eth-time">${L(lang, nowEth.timeAm, nowEth.timeEn, nowEth.timeSid)}</strong></span>
            </div>
            <form method="POST" action="/treasurer/record?lang=${lang}" class="adm-form-row">
              <select class="adm-input" name="tx_type">
                <option value="Income">${L(lang, 'ገቢ (Income)', 'Income', 'Eo (Income)')}</option>
                <option value="Expense">${L(lang, 'ወጪ (Expense)', 'Expense', 'Fulo (Expense)')}</option>
              </select>
              <input class="adm-input" name="category" placeholder="${L(lang, 'ምድብ (አስራት / መባ / ደመወዝ) *', 'Category (Tithe/Offering/Salary) *', 'Gosa (Asiraate/Aatto) *')}" required />
              <input class="adm-input" type="number" step="0.01" name="amount" placeholder="${L(lang, 'መጠን (ETB) *', 'Amount (ETB) *', 'Woxu Bati\'ra (ETB) *')}" required />
              <input class="adm-input" name="payer_or_payee" placeholder="${L(lang, 'ከፋይ / ተቀባይ ስም', 'Payer / Payee Name', 'Baatannohu / Adhannohu')}" />
              <input class="adm-input" name="reference_no" placeholder="${L(lang, 'ደረሰኝ / Ref', 'Receipt / Ref', 'Risiite / Ref')}" />
              <button type="submit" class="adm-btn-sm adm-btn-green" style="height:36px;">+ ${L(lang, 'በቀንና ሰዓት መዝግብ', 'Record Now', 'Borreessi')}</button>
            </form>
          </div>

          <div class="adm-grid-2">
            <div id="tr-fund" class="adm-card">
              <h3>🏗️ ${L(lang, 'የሕንጻና ልማት ገቢ ባር', 'Fundraising Campaigns', 'Latishshu Woxu Mixo')}</h3>
              <form method="POST" action="/fundraising/add?back=/treasurer&lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="title" placeholder="${L(lang,'ፕሮጀክት *','Campaign *','Proojekte *')}" required />
                <input class="adm-input" type="number" step="0.01" name="target_amount" placeholder="${L(lang,'ዒላማ (ETB) *','Target (ETB) *','Mixxino *')}" required />
                <input class="adm-input" type="number" step="0.01" name="raised_amount" value="0" />
                <button class="adm-btn-sm adm-btn-green" style="height:36px;">+ ${L(lang,'ጀምር','Start','Hanafi')}</button>
              </form>
              ${campaigns.map(c => {
                const pct = Math.min(100, Math.round((Number(c.raised_amount) / (Number(c.target_amount) || 1)) * 100));
                return `<div style="border:1px solid rgba(148,163,184,0.35);border-radius:10px;padding:10px;margin-top:8px;"><div style="display:flex;justify-content:space-between;"><strong>${esc(c.title)}</strong><span>${pct}% (${money(c.raised_amount)}/${money(c.target_amount)})</span></div><div class="adm-bar-bg"><div class="adm-bar-fill" style="width:${pct}%;background:#15803d;"></div></div><form method="POST" action="/fundraising/update/${c.id}?back=/treasurer&lang=${lang}" style="display:flex;gap:6px;margin-top:6px;"><input type="number" step="0.01" name="raised_amount" value="${c.raised_amount}" style="width:110px;padding:4px;margin:0;" /><button class="adm-btn-sm adm-btn-blue">${L(lang,'አዘምን','Update','Haaroonshi')}</button></form></div>`;
              }).join('')}
            </div>

            <div id="tr-budget" class="adm-card">
              <h3>🎯 ${L(lang, 'ወርሃዊ በጀት ዕቅድና ክትትል', 'Monthly Budget Tracker', 'Aganu Bajete Harunsa')} (${esc(month)})</h3>
              <form method="POST" action="/treasurer/budget?lang=${lang}" class="adm-form-row">
                <input class="adm-input" type="month" name="budget_month" value="${esc(month)}" required />
                <input class="adm-input" name="category" placeholder="${L(lang,'የወጪ ምድብ *','Expense Category *','Fulo Gosa *')}" required />
                <input class="adm-input" type="number" step="0.01" name="planned_amount" placeholder="${L(lang,'በጀት (ETB) *','Budget (ETB) *','Bajete *')}" required />
                <button class="adm-btn-sm adm-btn-blue" style="height:36px;">${L(lang,'አስቀምጥ','Save','Qixxeessi')}</button>
              </form>
              ${budgets.map(b => `<div style="margin-top:8px;"><div style="display:flex;justify-content:space-between;font-size:0.84rem;"><strong>${esc(b.category)}</strong><span>${money(b.spent)}/${money(b.planned)} (${b.pct}%)</span></div><div class="adm-bar-bg"><div class="adm-bar-fill" style="width:${Math.min(b.pct, 100)}%;background:${b.pct >= 100 ? '#dc2626' : (b.pct >= 80 ? '#d97706' : '#15803d')};"></div></div></div>`).join('')}
            </div>
          </div>

          <div id="tr-pledge" class="adm-card">
            <h3>🤝 ${L(lang, 'የአባላት ቃል ኪዳንና ክፍያ ክትትል', 'Member Pledges & Payments', 'Miillate Qaalenna Baatooshshe')} (${pledges.length})</h3>
            <div class="adm-table-wrap"><table class="adm-table">
              <tr><th>${L(lang,'ስም','Name','Su\'ma')}</th><th>${L(lang,'ፕሮጀክት','Campaign','Proojekte')}</th><th>${L(lang,'ቃል','Pledged','Qaale')}</th><th>${L(lang,'የተከፈለ','Paid','Baatino')}</th><th>${L(lang,'ቀሪ','Remaining','Gate')}</th><th>${L(lang,'ክፍያ','Add Payment','Baato')}</th></tr>
              ${pledges.map(p => `<tr><td><strong>${esc(p.member_name)}</strong><br/><small>${esc(p.phone || '')}</small></td><td>${esc(p.campaign)}</td><td>${money(p.pledged_amount)}</td><td style="color:#15803d;font-weight:700;">${money(p.paid_amount)}</td><td style="color:#dc2626;font-weight:700;">${money(Math.max(0, Number(p.pledged_amount) - Number(p.paid_amount)))}</td><td><form method="POST" action="/pledges/pay/${p.id}?back=/treasurer&lang=${lang}" style="display:flex;gap:4px;margin:0;"><input type="number" step="0.01" name="add_paid" placeholder="+ETB" style="width:75px;padding:4px;margin:0;" required /><button class="adm-btn-sm adm-btn-green">+ ${L(lang,'ክፈል','Pay','Baati')}</button></form></td></tr>`).join('')}
            </table></div>
          </div>

          <div class="adm-grid-2">
            <div id="tr-expreq" class="adm-card">
              <h3>💳 ${L(lang, 'የወጪ ጥያቄዎች', 'Expense Requests', 'Fulo Xa\'mo')} (${expReqs.length})</h3>
              <form method="POST" action="/expense-requests/create?back=/treasurer&lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="department" placeholder="${L(lang,'ክፍል *','Dept *','Kifle *')}" required />
                <input class="adm-input" name="purpose" placeholder="${L(lang,'ምክንያት *','Purpose *','Hajo *')}" required />
                <input class="adm-input" type="number" step="0.01" name="amount" placeholder="ETB *" required />
                <button class="adm-btn-sm adm-btn-blue" style="height:36px;">+ ${L(lang,'ጠይቅ','Request','Xa\'mi')}</button>
              </form>
              <table class="adm-table"><tr><th>${L(lang,'ክፍል & ምክንያት','Dept & Purpose','Kifle & Hajo')}</th><th>ETB</th><th>${L(lang,'ውሳኔ','Status','Gara')}</th></tr>${expReqs.map(e => `<tr><td><strong>${esc(e.department)}</strong>: ${esc(e.purpose)}</td><td>${money(e.amount)}</td><td>${e.status === 'Pending' ? `<form method="POST" action="/expense-requests/decide/${e.id}?act=approve&back=/treasurer&lang=${lang}" style="display:inline;"><button class="adm-btn-sm adm-btn-green">✓</button></form> <form method="POST" action="/expense-requests/decide/${e.id}?act=reject&back=/treasurer&lang=${lang}" style="display:inline;"><button class="adm-btn-sm adm-btn-red">✕</button></form>` : `<span class="yaye-pill yaye-pill-blue">${esc(e.status)}</span>`}</td></tr>`).join('')}</table>
            </div>

            <div id="tr-charity" class="adm-card">
              <h3>❤️ ${L(lang, 'የበጎ አድራጎት መርጃ መዝገብ', 'Charity & Benevolence Fund', 'Buxaanote Kaa\'lo')} (${charity.length})</h3>
              <form method="POST" action="/charity/add?back=/treasurer&lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="recipient_name" placeholder="${L(lang,'ተረጂ *','Recipient *','Kaa\'lamannohu *')}" required />
                <input class="adm-input" name="category" placeholder="${L(lang,'ዓይነት','Type','Gosa')}" required />
                <input class="adm-input" type="number" step="0.01" name="amount" value="0" />
                <button class="adm-btn-sm adm-btn-red" style="height:36px;">+ ${L(lang,'መዝግብ','Record','Borreessi')}</button>
              </form>
              <table class="adm-table"><tr><th>${L(lang,'ተረጂ','Recipient','Kaa\'lamannohu')}</th><th>${L(lang,'ዓይነት','Type','Gosa')}</th><th>ETB</th></tr>${charity.map(c => `<tr><td>${esc(c.recipient_name)}</td><td>${esc(c.category)}</td><td>${money(c.amount)}</td></tr>`).join('')}</table>
            </div>
          </div>

          <div class="adm-card">
            <h3>🎁 ${L(lang, 'የኦንላይን ልዩ ስጦታዎች', 'Online Special Gifts', 'Oonlayine Baxxino Aatto')}</h3>
            <div class="adm-table-wrap"><table class="adm-table">
              <tr><th>${L(lang,'ሰጪ','Donor','Aannohu')}</th><th>${L(lang,'ዓላማ','Purpose','Hajo')}</th><th>ETB</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th><th>${L(lang,'እርምጃ','Action','Looso')}</th></tr>
              ${gifts.map(g => `<tr><td>${esc(g.donor_name)}</td><td>${esc(g.purpose)}</td><td><strong>${money(g.amount)}</strong></td><td>${esc(g.status)}</td><td>${g.status !== 'Approved' ? `<form method="POST" action="/treasurer/approve-gift/${g.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-blue">✓ ${L(lang,'አጽድቅ','Approve','Kaajjishi')}</button></form>` : '✓'}</td></tr>`).join('')}
            </table></div>

            <h3 style="margin-top:20px;">📒 ${L(lang, 'የገቢና ወጪ መዝገብ (በኢትዮጵያ ቀንና ሰዓት)', 'Income & Expense Ledger (Ethiopian Date & Time)', 'Eo nna Fulo Borro (Itiyophiyu Barrinna Saatenni)')}</h3>
            <div class="adm-table-wrap"><table class="adm-table">
              <tr><th>📅 ${L(lang,'የኢትዮጵያ ቀን','Eth. Date','Itiyophiyu Barra')}</th><th>🕒 ${L(lang,'ሰዓት (EAT)','Time (EAT)','Saate')}</th><th>${L(lang,'ዓይነት','Type','Dana')}</th><th>${L(lang,'ምድብ','Category','Gosa')}</th><th>ETB</th><th>${L(lang,'ኦዲት','Audit','Odiite')}</th><th>${L(lang,'ደረሰኝ','Receipt','Risiite')}</th></tr>
              ${records.map(r => {
                const eth = formatRecordEthDateTime(r, lang);
                return `
                  <tr style="${r.flagged_by_auditor ? 'background:#fef2f2;' : ''}">
                    <td><strong>${esc(eth.date)}</strong></td>
                    <td><small>${esc(eth.time)}</small></td>
                    <td><span class="yaye-pill ${r.tx_type === 'Income' ? 'yaye-pill-green' : 'yaye-pill-red'}">${r.tx_type === 'Income' ? L(lang, 'ገቢ', 'Income', 'Eo') : L(lang, 'ወጪ', 'Expense', 'Fulo')}</span></td>
                    <td colspan="2">
                      ${(!r.verified_by_auditor || req.session.user.role === 'chairperson') ? `
                        <form method="POST" action="/treasurer/edit-record/${r.id}?lang=${lang}" style="display:flex;gap:4px;flex-wrap:wrap;margin:0;align-items:center;">
                          <input name="category" value="${esc(r.category)}" style="width:110px;padding:3px;margin:0;" required />
                          <input type="number" step="0.01" name="amount" value="${r.amount}" style="width:88px;padding:3px;margin:0;" required />
                          <input name="payer_or_payee" value="${esc(r.payer_or_payee || '')}" placeholder="Name" style="width:95px;padding:3px;margin:0;" />
                          <button class="adm-btn-sm adm-btn-green">💾</button>
                        </form>` : `${esc(r.category)} — <strong>${money(r.amount)}</strong><br/><small>${esc(r.payer_or_payee || '')}</small>`}
                    </td>
                    <td>${r.flagged_by_auditor ? '🚩 Flagged' : (r.verified_by_auditor ? '✓ Verified' : 'Pending')}</td>
                    <td style="display:flex;gap:4px;flex-wrap:wrap;">
                      <a href="/finance/receipt/${r.id}?lang=${lang}" class="adm-btn-sm adm-btn-purple">🧾 ${L(lang,'ደረሰኝ','Receipt','Risiite')}</a>
                      ${(!r.verified_by_auditor || req.session.user.role === 'chairperson') ? `<form method="POST" action="/treasurer/delete-record/${r.id}?lang=${lang}" style="margin:0;" onsubmit="return confirm('Delete record?');"><button class="adm-btn-sm adm-btn-red">✕</button></form>` : ''}
                    </td>
                  </tr>`;
              }).join('')}
            </table></div>
            <h3 style="margin-top:20px;">🧺 ${L(lang, 'በዲያቆናት የተቆጠሩ የሳምንት መባዎች (Deacon Cross-View)', 'Deacon Counted Offerings (Cross-View)', 'Diyaaqoona Kiirino Aatto')}</h3>
            <div class="adm-table-wrap"><table class="adm-table">
              <tr><th>📅 ${L(lang,'ቀን & ሰዓት','Eth. Date & Time','Barra & Saate')}</th><th>${L(lang,'ፕሮግራም','Service','Prograame')}</th><th>${L(lang,'ጥሬ + ዲጂታል','Cash + Digital','Xaphooma')}</th><th>${L(lang,'ቆጣሪ','Counted By','Kiirinohu')}</th></tr>
              ${deaconOffers.length ? deaconOffers.map(o => { const eth = formatRecordEthDateTime(o, lang); return `<tr><td><strong>${esc(eth.date)}</strong> <small>${esc(eth.time)}</small></td><td>${esc(o.service_type)}</td><td><strong>${money(Number(o.cash_amount) + Number(o.digital_amount))} ETB</strong></td><td>${esc(o.counted_by)}</td></tr>`; }).join('') : '<tr><td colspan="4">-</td></tr>'}
            </table></div>
          </div>`;
        res.send(renderLayout(req, { title: L(lang, 'ገንዘብ ያዥ ዳሽቦርድ', 'Treasurer Dashboard', 'Woxu Amadaanchu'), body }));
    });

    // AUTO ETHIOPIAN DATE & TIME STAMP ON TREASURER RECORD
    app.post('/treasurer/record', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        const eth = getEthiopianNow();
        const txType = req.body.tx_type === 'Expense' ? 'Expense' : 'Income';
        const amount = parseFloat(req.body.amount) || 0;
        const curYm = new Date().toISOString().slice(0, 7);
        const isChair = req.session.user.role === 'chairperson';
        if (!isChair && ctx.isFinanceMonthLocked && ctx.isFinanceMonthLocked(curYm)) {
            return res.redirect(`/treasurer?lang=${lang}`);
        }
        const thr = ctx.getExpenseThreshold ? ctx.getExpenseThreshold() : 0;
        if (txType === 'Expense' && !isChair && thr > 0 && amount > thr) {
            await q('INSERT INTO expense_requests (requester_name, department, purpose, amount) VALUES ($1,$2,$3,$4)', [
                req.session.user.full_name, xss(req.body.category || 'Treasury Expense'), `Dual-Sign Required (> ${thr} ETB): ${xss(req.body.payer_or_payee || '')} ${xss(req.body.reference_no || '')}`, amount
            ]);
            await logActivity(req, 'DUAL_SIGN_QUEUED', `Expense ${amount} ETB queued for Chairperson approval`);
            return res.redirect(`/treasurer?saved=1&lang=${lang}#tr-expreq`);
        }
        await q(
            'INSERT INTO finance_records (tx_type, category, amount, payer_or_payee, reference_no, recorded_by, eth_date, eth_time, recorded_at_eat) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
            [txType, xss(req.body.category || ''), amount, xss(req.body.payer_or_payee || ''), xss(req.body.reference_no || ''), req.session.user.full_name, eth.ethDateShort, eth.timeAm, eth.fullStampAm]
        );
        await logActivity(req, 'FINANCE_RECORD', `${txType}: ${amount} ETB (${eth.ethDateShort} ${eth.timeAm})`);
        res.redirect(`/treasurer?saved=1&lang=${lang}`);
    });

    app.post('/treasurer/edit-record/:id', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        const rec = await qOne('SELECT verified_by_auditor, tx_date FROM finance_records WHERE id=$1', [req.params.id]);
        const isChair = req.session.user.role === 'chairperson';
        const locked = rec && !isChair && ctx.isFinanceMonthLocked && ctx.isFinanceMonthLocked(String(rec.tx_date || '').slice(0, 7));
        if (rec && !locked && (!rec.verified_by_auditor || isChair)) {
            await q('UPDATE finance_records SET category=$1, amount=$2, payer_or_payee=$3 WHERE id=$4', [
                xss(req.body.category || ''), parseFloat(req.body.amount) || 0, xss(req.body.payer_or_payee || ''), req.params.id
            ]);
            await logActivity(req, 'EDIT_FINANCE', `Updated finance #${req.params.id}`);
        }
        res.redirect(`/treasurer?saved=1&lang=${lang}`);
    });
    app.post('/treasurer/delete-record/:id', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        const rec = await qOne('SELECT verified_by_auditor, tx_date, category, amount FROM finance_records WHERE id=$1', [req.params.id]);
        const isChair = req.session.user.role === 'chairperson';
        const locked = rec && !isChair && ctx.isFinanceMonthLocked && ctx.isFinanceMonthLocked(String(rec.tx_date || '').slice(0, 7));
        if (rec && !locked && (!rec.verified_by_auditor || isChair)) {
            if (ctx.moveToTrash) await ctx.moveToTrash(req, 'finance_records', req.params.id, `${rec.category} (${rec.amount} ETB)`);
            await q('DELETE FROM finance_records WHERE id=$1', [req.params.id]);
            await logActivity(req, 'DELETE_FINANCE', `Deleted finance #${req.params.id}`);
        }
        res.redirect(`/treasurer?saved=1&lang=${lang}`);
    });
    app.post('/treasurer/budget', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await q(`INSERT INTO monthly_budgets (budget_month, category, planned_amount, created_by) VALUES ($1,$2,$3,$4) ON CONFLICT (budget_month, category) DO UPDATE SET planned_amount = EXCLUDED.planned_amount`, [xss(req.body.budget_month || currentMonthStr()), xss(req.body.category || ''), parseFloat(req.body.planned_amount) || 0, req.session.user.full_name]);
        res.redirect(`/treasurer?saved=1&lang=${lang}`);
    });

    // AUTO ETHIOPIAN DATE & TIME STAMP ON SPECIAL GIFT APPROVAL
    app.post('/treasurer/approve-gift/:id', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        const gift = await qOne('SELECT * FROM special_gifts WHERE id=$1', [req.params.id]);
        if (gift && gift.status !== 'Approved') {
            const eth = getEthiopianNow();
            await q("UPDATE special_gifts SET status='Approved' WHERE id=$1", [gift.id]);
            await q(
                "INSERT INTO finance_records (tx_type, category, amount, payer_or_payee, reference_no, recorded_by, eth_date, eth_time, recorded_at_eat) VALUES ('Income',$1,$2,$3,$4,$5,$6,$7,$8)",
                [gift.purpose, gift.amount, gift.donor_name, gift.transaction_ref, req.session.user.full_name, eth.ethDateShort, eth.timeAm, eth.fullStampAm]
            );
            await logActivity(req, 'APPROVE_GIFT', `Approved gift #${gift.id} (${eth.ethDateShort} ${eth.timeAm})`);
        }
        res.redirect(`/treasurer?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // DASHBOARD #4: AUDITOR (/auditor — 100% Trilingual + Eth Date/Time View)
    // =========================================================================
    app.get('/auditor', requireRole('auditor', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await ready;
        const records = await q('SELECT * FROM finance_records ORDER BY id DESC LIMIT 80');
        const offerings = await q('SELECT * FROM deacon_offerings ORDER BY id DESC LIMIT 20');
        const expReqs = await q('SELECT * FROM expense_requests ORDER BY id DESC LIMIT 20');
        const charity = await q('SELECT * FROM charity_aid ORDER BY id DESC LIMIT 20');
        const pledges = await q('SELECT * FROM member_pledges ORDER BY id DESC LIMIT 20');

        const body = `
          ${dashNav(req, 'auditor', lang, req.session.user)}
          <div class="adm-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <h2 style="margin:0;">🔍 ${L(lang, 'የውስጥ ኦዲተር ዳሽቦርድ', 'Internal Auditor Dashboard', 'Giddoyidi Odiitera Daashiboorde')}</h2>
              <div style="display:flex;gap:6px;flex-wrap:wrap;"><a href="/chairperson/monthly-report?lang=${lang}" class="adm-btn-sm adm-btn-purple">📄 ${L(lang, 'ወርሃዊ ሪፖርት', 'Monthly Report', 'Aganu Rippoorte')}</a> <a href="/treasurer/annual-report?lang=${lang}" class="adm-btn-sm adm-btn-blue">📑 ${L(lang, 'ዓመታዊ ሪፖርት PDF', 'Annual Statement', 'Diru Rippoorte')}</a> <a href="/treasurer/payroll?lang=${lang}" class="adm-btn-sm adm-btn-green">💼 ${L(lang, 'የደመወዝ ኦዲት', 'Payroll Audit', 'Mindaa Odiite')}</a> <a href="/secretary/documents?lang=${lang}" class="adm-btn-sm adm-btn-amber">🗂️ ${L(lang, 'ሰነዶች', 'Documents', 'Sanadoote')}</a></div>
            </div>
            <div class="adm-table-wrap"><table class="adm-table">
              <tr><th>📅 ${L(lang,'የኢትዮጵያ ቀን & ሰዓት','Eth. Date & Time','Itiyophiyu Barrinna Saate')}</th><th>${L(lang,'ዓይነት & ምድብ','Type & Category','Dana & Gosa')}</th><th>ETB</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th><th>${L(lang,'እርምጃ','Action','Looso')}</th></tr>
              ${records.map(r => {
                const eth = formatRecordEthDateTime(r, lang);
                return `
                  <tr style="${r.flagged_by_auditor ? 'background:#fef2f2;' : ''}">
                    <td><strong>${esc(eth.date)}</strong><br/><small>🕒 ${esc(eth.time)}</small></td>
                    <td><strong>${r.tx_type === 'Income' ? L(lang, 'ገቢ', 'Income', 'Eo') : L(lang, 'ወጪ', 'Expense', 'Fulo')}</strong> — ${esc(r.category)}</td>
                    <td><strong>${money(r.amount)}</strong></td>
                    <td>${r.flagged_by_auditor ? `<span class="yaye-pill yaye-pill-red">🚩 ${esc(r.auditor_note || '')}</span>` : (r.verified_by_auditor ? '<span class="yaye-pill yaye-pill-green">✓ Verified</span>' : '<span class="yaye-pill yaye-pill-gold">Pending</span>')}</td>
                    <td style="display:flex;gap:4px;flex-wrap:wrap;">
                      <form method="POST" action="/auditor/verify/${r.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-green">✓ Verify</button></form>
                      <form method="POST" action="/auditor/flag/${r.id}?lang=${lang}" style="display:flex;gap:4px;margin:0;"><input name="auditor_note" placeholder="${L(lang,'ምክንያት...','Reason...','Korkaata...')}" style="width:100px;padding:3px;margin:0;" required /><button class="adm-btn-sm adm-btn-red">🚩 Flag</button></form>
                    </td>
                  </tr>`;
              }).join('')}
            </table></div>
          </div>

          <div class="adm-grid-2">
            <div class="adm-card">
              <h3>🧺 ${L(lang, 'የዲያቆናት መባ ቆጠራ ማመሳከሪያ (በኢትዮጵያ ቀንና ሰዓት)', 'Deacon Offering Cross-Check (Eth. Date & Time)', 'Diyaaqoona Aatto Qorqorro')}</h3>
              <table class="adm-table"><tr><th>${L(lang,'ቀን & ሰዓት','Eth. Date & Time','Barra & Saate')}</th><th>${L(lang,'ፕሮግራም','Service','Prograame')}</th><th>ETB</th><th>${L(lang,'ቆጣሪ','Counted By','Kiirinohu')}</th></tr>
              ${offerings.map(o => { const eth = formatRecordEthDateTime(o, lang); return `<tr><td><strong>${esc(eth.date)}</strong><br/><small>🕒 ${esc(eth.time)}</small></td><td>${esc(o.service_type)}</td><td><strong>${money(Number(o.cash_amount) + Number(o.digital_amount))}</strong></td><td>${esc(o.counted_by)}</td></tr>`; }).join('')}
              </table>
            </div>
            <div class="adm-card">
              <h3>💳 ${L(lang, 'የወጪ ጥያቄዎች ኦዲት', 'Expense Requests Audit', 'Fulo Xa\'mo Odiite')} & ❤️ ${L(lang, 'በጎ አድራጎት', 'Charity', 'Kaa\'lo')}</h3>
              <table class="adm-table"><tr><th>${L(lang,'ክፍል','Dept','Kifle')}</th><th>ETB</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th></tr>${expReqs.map(e => `<tr><td>${esc(e.department)}</td><td>${money(e.amount)}</td><td>${esc(e.status)}</td></tr>`).join('')}</table>
              <table class="adm-table" style="margin-top:12px;"><tr><th>${L(lang,'በጎ አድራጎት','Charity','Kaa\'lo')}</th><th>ETB</th><th>${L(lang,'አጽዳቂ','Approved By','Kaajjishinohu')}</th></tr>${charity.map(c => `<tr><td>${esc(c.category)}</td><td>${money(c.amount)}</td><td>${esc(c.approved_by || '-')}</td></tr>`).join('')}</table>
            </div>
          </div>

          <div class="adm-card">
            <h3>🤝 ${L(lang, 'የቃል ኪዳን ክፍያ ኦዲት', 'Member Pledges Audit', 'Qaalu Baatooshshe Odiite')}</h3>
            <table class="adm-table"><tr><th>${L(lang,'ስም','Member','Su\'ma')}</th><th>${L(lang,'ቃል','Pledged','Qaale')}</th><th>${L(lang,'የተከፈለ','Paid','Baatino')}</th></tr>${pledges.map(p => `<tr><td>${esc(p.member_name)}</td><td>${money(p.pledged_amount)}</td><td>${money(p.paid_amount)}</td></tr>`).join('')}</table>
          </div>`;
        res.send(renderLayout(req, { title: L(lang, 'ኦዲተር ዳሽቦርድ', 'Auditor Dashboard', 'Odiitera Daashiboorde'), body }));
    });

    app.post('/auditor/verify/:id', requireRole('auditor', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await q("UPDATE finance_records SET verified_by_auditor=TRUE, flagged_by_auditor=FALSE, auditor_note='' WHERE id=$1", [req.params.id]);
        res.redirect(`/auditor?saved=1&lang=${lang}`);
    });
    app.post('/auditor/flag/:id', requireRole('auditor', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await q('UPDATE finance_records SET flagged_by_auditor=TRUE, verified_by_auditor=FALSE, auditor_note=$1 WHERE id=$2', [xss(req.body.auditor_note || 'Flagged'), req.params.id]);
        res.redirect(`/auditor?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // DASHBOARD #5: DEACON (/deacon)
    // AUTO ETHIOPIAN CALENDAR DATE & ETHIOPIAN TIME ON OFFERINGS & ATTENDANCE + 100% TRILINGUAL!
    // =========================================================================
    app.get('/deacon', requireRole('deacon', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await ready;
        const nowEth = getEthiopianNow();
        const offerings = await q('SELECT * FROM deacon_offerings ORDER BY id DESC LIMIT 25');
        const attendance = await q('SELECT * FROM service_attendance ORDER BY id DESC LIMIT 15');
        const sessions = await q('SELECT * FROM checkin_sessions ORDER BY id DESC LIMIT 6');
        const checkLogs = await q('SELECT * FROM checkin_logs ORDER BY id DESC LIMIT 20');
        const charity = await q('SELECT * FROM charity_aid ORDER BY id DESC LIMIT 20');
        const volunteers = await q('SELECT * FROM volunteer_signups ORDER BY id DESC LIMIT 15');
        const host = `${req.protocol}://${req.get('host')}`;
        const attAsc = [...attendance].reverse();

        const body = `
          ${dashNav(req, 'deacon', lang, req.session.user)}
          <div class="adm-subnav">
            <a href="#dc-offer">🧺 ${L(lang, 'መባ ቆጠራ', 'Offerings', 'Aatto Kiiro')}</a>
            <a href="#dc-att">👥 ${L(lang, 'ተሳታፊዎች', 'Attendance', 'Afama')}</a>
            <a href="#dc-qr">📲 QR Check-In</a>
            <a href="#dc-charity">❤️ ${L(lang, 'የድሆች መርጃ', 'Charity Aid', 'Buxaanote Kaa\'lo')}</a>
            <a href="/secretary/choir?lang=${lang}">🎼 ${L(lang, 'መዘምራን', 'Choir', 'Faarsaano')}</a>
            <a href="/elders/care?lang=${lang}">🤝 ${L(lang, 'ሕመም/ወሊድ/ሐዘን', 'Care & Support', 'Kaa\'lo')}</a>
            <a href="/live?lang=${lang}">🔴 ${L(lang, 'ቀጥታ ስርጭት', 'Live Stream', 'Kallaatti')}</a>
          </div>

          <div class="adm-card" style="padding:12px 16px;">
            <div class="adm-eth-stamp" style="margin:0;">
              <span>🤖 ${L(lang, 'ዲያቆናት ሲመዘግቡ ሲስተሙ በራሱ የሚይዘው የኢትዮጵያ ቀንና ሰዓት፦', 'Auto-Recorded Ethiopian Calendar Date & Time:', 'Diyaaqoona Borreessitanno Yanna Itiyophiyu Barrinna Saate:')}</span>
              <span>📅 <strong class="yaye-live-eth-date">${L(lang, nowEth.dateAm, nowEth.dateEn, nowEth.dateSid)}</strong></span>
              <span>🕒 <strong class="yaye-live-eth-time">${L(lang, nowEth.timeAm, nowEth.timeEn, nowEth.timeSid)}</strong></span>
            </div>
          </div>

          <div class="adm-grid-2">
            <div id="dc-offer" class="adm-card">
              <h3>🧺 ${L(lang, 'የሳምንት መባ ቆጠራ መመዝገቢያ', 'Offering Counter Entry', 'Lamalate Aatto Kiiro')}</h3>
              <form method="POST" action="/deacon/offering?lang=${lang}">
                <select class="adm-input" name="service_type">
                  <option value="እሁድ ጠዋት ዋና አምልኮ">${L(lang, 'እሁድ ጠዋት ዋና አምልኮ', 'Sunday Main Worship', 'Sambata Soodo Magansi\'ra')}</option>
                  <option value="ረቡዕ ማታ ጸሎት">${L(lang, 'ረቡዕ ማታ የጸሎት ፕሮግራም', 'Wednesday Prayer Service', 'Roowe Huucatto')}</option>
                  <option value="ልዩ ጉባኤ">${L(lang, 'ልዩ ኮንፈረንስ / ጉባኤ', 'Special Conference', 'Baxxino Gubae')}</option>
                </select>
                <div class="adm-form-row">
                  <input class="adm-input" type="number" step="0.01" name="cash_amount" placeholder="${L(lang,'ጥሬ ገንዘብ (ETB) *','Cash Amount (ETB) *','Angate Woxe *')}" required />
                  <input class="adm-input" type="number" step="0.01" name="digital_amount" placeholder="${L(lang,'ባንክ/ቴሌብር (ETB)','Bank/Telebirr (ETB)','Baanke/Telebirre')}" value="0" />
                </div>
                <div class="adm-form-row">
                  <input class="adm-input" name="counted_by" placeholder="${L(lang,'የቆጠሩት ዲያቆናት ስም *','Counted By (Deacons) *','Kiirino Diyaaqoona *')}" required />
                  <input class="adm-input" name="witnesses" placeholder="${L(lang,'ምስክሮች','Witnesses','Naqaasha')}" />
                </div>
                <button class="adm-btn-sm adm-btn-green">+ ${L(lang, 'በቀንና ሰዓት መዝግብ', 'Record Offering', 'Aatto Borreessi')}</button>
              </form>
            </div>

            <div id="dc-att" class="adm-card">
              <h3>👥 ${L(lang, 'የተሳታፊዎች ቆጠራ (Attendance)', 'Service Attendance Counter', 'Afamino Manni Kiiro')}</h3>
              <form method="POST" action="/deacon/attendance?lang=${lang}">
                <select class="adm-input" name="service_type">
                  <option value="እሁድ ጠዋት ዋና አምልኮ">${L(lang, 'እሁድ ጠዋት ዋና አምልኮ', 'Sunday Main Worship', 'Sambata Soodo Magansi\'ra')}</option>
                  <option value="ረቡዕ ማታ ጸሎት">${L(lang, 'ረቡዕ ማታ ጸሎት', 'Wednesday Prayer', 'Roowe Huucatto')}</option>
                  <option value="ቅዳሜ ወጣቶች">${L(lang, 'ቅዳሜ የወጣቶች ህብረት', 'Saturday Youth', 'Qidaame Wedella')}</option>
                </select>
                <div class="adm-form-row">
                  <input class="adm-input" type="number" name="adults" placeholder="${L(lang,'አዋቂዎች *','Adults *','Geerru *')}" required />
                  <input class="adm-input" type="number" name="youth" placeholder="${L(lang,'ወጣቶች','Youth','Wedella')}" value="0" />
                  <input class="adm-input" type="number" name="children" placeholder="${L(lang,'ሕፃናት','Children','Ooso')}" value="0" />
                  <input class="adm-input" type="number" name="new_guests" placeholder="${L(lang,'አዲስ እንግዶች','New Guests','Haaro Wosinna')}" value="0" />
                </div>
                <button class="adm-btn-sm adm-btn-blue">+ ${L(lang, 'በቀንና ሰዓት መዝግብ', 'Record Attendance', 'Afama Borreessi')}</button>
              </form>
            </div>
          </div>

          <div class="adm-grid-2">
            <div class="adm-card">
              <h3>📊 ${L(lang, 'የተመዘገቡ የመባ ቆጠራዎች (በኢትዮጵያ ቀንና ሰዓት)', 'Recorded Offerings (Ethiopian Date & Time)', 'Borreessamino Aatto (Itiyophiyu Barrinna Saate)')}</h3>
              <div class="adm-table-wrap"><table class="adm-table">
                <tr><th>📅 ${L(lang,'የኢትዮጵያ ቀን','Eth. Date','Itiyophiyu Barra')}</th><th>🕒 ${L(lang,'ሰዓት','Time','Saate')}</th><th>${L(lang,'ፕሮግራም','Service','Prograame')}</th><th>${L(lang,'ድምር (ETB)','Total (ETB)','Xaphooma')}</th><th>${L(lang,'ቆጣሪ','By','Kiirinohu')}</th></tr>
                ${offerings.map(o => {
                  const eth = formatRecordEthDateTime(o, lang);
                  return `<tr><td><strong>${esc(eth.date)}</strong></td><td><small>${esc(eth.time)}</small></td><td>${esc(o.service_type)}</td><td><form method="POST" action="/deacon/edit-offering/${o.id}?lang=${lang}" style="display:flex;gap:3px;margin:0;align-items:center;"><input type="number" step="0.01" name="cash_amount" value="${o.cash_amount}" style="width:74px;padding:3px;margin:0;" /><input type="number" step="0.01" name="digital_amount" value="${o.digital_amount}" style="width:68px;padding:3px;margin:0;" /><button class="adm-btn-sm adm-btn-green">💾</button></form></td><td style="display:flex;gap:4px;align-items:center;"><span>${esc(o.counted_by)}</span><form method="POST" action="/deacon/delete-offering/${o.id}?lang=${lang}" style="margin:0;" onsubmit="return confirm('Delete?');"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`;
                }).join('')}
              </table></div>
            </div>

            <div class="adm-card">
              <h3>👥 ${L(lang, 'የተሳታፊዎች ቆጠራ ታሪክ (በኢትዮጵያ ቀንና ሰዓት)', 'Attendance History (Ethiopian Date & Time)', 'Afamino Manni Keeshsho')}</h3>
              <div class="adm-table-wrap"><table class="adm-table">
                <tr><th>📅 ${L(lang,'ቀን & ሰዓት','Eth. Date & Time','Barra & Saate')}</th><th>${L(lang,'አዋቂ','Adults','Geerru')}</th><th>${L(lang,'ወጣት','Youth','Wedella')}</th><th>${L(lang,'ሕፃናት','Kids','Ooso')}</th><th>${L(lang,'ጠቅላላ','Total','Xaphooma')}</th></tr>
                ${attendance.map(a => {
                  const eth = formatRecordEthDateTime(a, lang);
                  return `<tr><td><strong>${esc(eth.date)}</strong><br/><small>🕒 ${esc(eth.time)}</small></td><td colspan="3"><form method="POST" action="/deacon/edit-attendance/${a.id}?lang=${lang}" style="display:flex;gap:3px;margin:0;align-items:center;"><input type="number" name="adults" value="${a.adults}" style="width:46px;padding:2px;margin:0;" /><input type="number" name="youth" value="${a.youth}" style="width:46px;padding:2px;margin:0;" /><input type="number" name="children" value="${a.children}" style="width:46px;padding:2px;margin:0;" /><button class="adm-btn-sm adm-btn-blue">💾</button></form></td><td style="display:flex;gap:4px;align-items:center;"><strong>${a.total_count}</strong><form method="POST" action="/deacon/delete-attendance/${a.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`;
                }).join('')}
              </table></div>
            </div>
          </div>

          <div class="adm-card">
            <h3>📈 ${L(lang, 'የተሳታፊዎች ዕድገት ግራፍ', 'Attendance Growth Chart', 'Afama Lophote Giraafe')}</h3>
            <div class="yaye-chart-box" style="max-width:460px;height:195px;"><canvas id="dcAttChart"></canvas></div>
            <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
            <script>
              new Chart(document.getElementById('dcAttChart'), { type:'line', options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ position:'bottom' } }, scales:{ y:{ beginAtZero:true } } }, data:{ labels:${JSON.stringify(attAsc.map(a => formatRecordEthDateTime(a, lang).date))}, datasets:[{label:${JSON.stringify(L(lang,'ጠቅላላ ተሳታፊ','Total Attendance','Xaphooma Afama'))},data:${JSON.stringify(attAsc.map(a => a.total_count))},borderColor:'#1e3a8a',fill:true,backgroundColor:'rgba(30,58,138,0.12)',tension:0.3}] } });
            </script>
          </div>

          <div id="dc-qr" class="adm-card">
            <h3>📲 ${L(lang, 'የአገልጋዮችና መዘምራን QR Check-In', 'Choir & Staff QR Check-In', 'Soqqamaanote QR Check-In')}</h3>
            <form method="POST" action="/qr-checkin/create?back=/deacon&lang=${lang}" class="adm-form-row">
              <input class="adm-input" name="title" placeholder="${L(lang,'የፕሮግራሙ ስም *','Session Title *','Prograamete Su\'ma *')}" required />
              <input class="adm-input" name="group_name" placeholder="${L(lang,'ቡድን (መዘምራን / ዲያቆናት)','Group (Choir/Deacons)','Gaamo')}" />
              <button class="adm-btn-sm adm-btn-purple" style="height:36px;">📲 ${L(lang,'QR ፍጠር','Create QR','QR Qixxeessi')}</button>
            </form>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(185px,1fr));gap:12px;margin-top:12px;">
              ${sessions.map(s => { const url = `${host}/qr-checkin/scan/${encodeURIComponent(s.session_code)}?lang=${lang}`; return `<div style="border:1px solid rgba(148,163,184,0.35);border-radius:12px;padding:10px;text-align:center;"><strong>${esc(s.title)}</strong><br/><img src="/qr.png?d=${encodeURIComponent(url)}" style="width:100px;height:100px;margin:6px auto;display:block;background:#fff;padding:3px;border-radius:6px;" /><a href="/qr-checkin/scan/${encodeURIComponent(s.session_code)}?lang=${lang}" class="adm-btn-sm adm-btn-green">Check-In</a></div>`; }).join('')}
            </div>
            ${checkLogs.length ? `<table class="adm-table"><tr><th>ID</th><th>${L(lang,'ስም','Name','Su\'ma')}</th><th>${L(lang,'ስልክ','Phone','Bilbila')}</th><th>${L(lang,'ዘርፍ','Role','Soqqansho')}</th></tr>${checkLogs.map(l => `<tr><td><code>${esc(l.session_code)}</code></td><td>${esc(l.attendee_name)}</td><td>${esc(l.phone || '-')}</td><td>${esc(l.role_tag || '-')}</td></tr>`).join('')}</table>` : ''}
          </div>

          <div id="dc-charity" class="adm-card">
            <h3>❤️ ${L(lang, 'የበጎ አድራጎትና የድሆች መርጃ ስርጭት', 'Benevolence & Charity Distribution', 'Buxaanote Kaa\'lo')}</h3>
            <form method="POST" action="/charity/add?back=/deacon&lang=${lang}" class="adm-form-row">
              <input class="adm-input" name="recipient_name" placeholder="${L(lang,'ተረጂ *','Recipient *','Kaa\'lamannohu *')}" required />
              <select class="adm-input" name="category"><option value="Food & Clothing">${L(lang,'ምግብና አልባሳት','Food & Clothing','Sagalenna Uddano')}</option><option value="Medical">${L(lang,'ሕክምና','Medical Aid','Xagicho')}</option><option value="Education">${L(lang,'ትምህርት','Education','Roso')}</option></select>
              <input class="adm-input" type="number" step="0.01" name="amount" value="0" />
              <input class="adm-input" name="items_given" placeholder="${L(lang,'በዓይነት','Items Given','Uduunne')}" />
              <button class="adm-btn-sm adm-btn-red" style="height:36px;">+ ${L(lang,'መዝግብ','Record','Borreessi')}</button>
            </form>
            <table class="adm-table"><tr><th>${L(lang,'ቀን','Date','Barra')}</th><th>${L(lang,'ተረጂ','Recipient','Kaa\'lamannohu')}</th><th>${L(lang,'ዓይነት','Type','Gosa')}</th><th>ETB</th></tr>${charity.map(c => `<tr><td>${esc(String(c.aid_date || '').slice(0, 10))}</td><td><strong>${esc(c.recipient_name)}</strong></td><td>${esc(c.category)}</td><td>${money(c.amount)}</td></tr>`).join('')}</table>
          </div>
          <div class="adm-card">
            <h3>🤝 ${L(lang, 'የበጎ ፈቃድ አገልጋዮች (አስተናጋጅና መዘምራን ማጽደቂያ)', 'Volunteer Sign-Ups (Deacon Review)', 'Soqqamaano Kaajjisha')} (${volunteers.length})</h3>
            <div class="adm-table-wrap"><table class="adm-table">
              <tr><th>${L(lang,'ስም & ስልክ','Name & Phone','Su\'ma')}</th><th>${L(lang,'ዘርፍ','Ministry','Soqqansho')}</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th><th></th></tr>
              ${volunteers.length ? volunteers.map(v => `<tr><td><strong>${esc(v.full_name)}</strong> (${esc(v.phone || '-')})</td><td>${esc(v.ministry)}</td><td><span class="yaye-pill ${v.status === 'Approved' ? 'yaye-pill-green' : 'yaye-pill-gold'}">${esc(v.status)}</span></td><td>${v.status !== 'Approved' ? `<form method="POST" action="/volunteers/approve/${v.id}?back=/deacon&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-green">✓</button></form>` : '✓'}</td></tr>`).join('') : '<tr><td colspan="4">-</td></tr>'}
            </table></div>
          </div>`;
        res.send(renderLayout(req, { title: L(lang, 'ዲያቆናት ዳሽቦርድ', 'Deacons Dashboard', 'Diyaaqoona Daashiboorde'), body }));
    });

    // AUTO ETHIOPIAN DATE & TIME STAMP ON DEACON OFFERING
    app.post('/deacon/offering', requireRole('deacon', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        const eth = getEthiopianNow();
        const cash = parseFloat(req.body.cash_amount) || 0;
        const digital = parseFloat(req.body.digital_amount) || 0;
        await q(
            'INSERT INTO deacon_offerings (service_type, cash_amount, digital_amount, counted_by, witnesses, eth_date, eth_time, recorded_at_eat) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
            [xss(req.body.service_type || ''), cash, digital, xss(req.body.counted_by || ''), xss(req.body.witnesses || ''), eth.ethDateShort, eth.timeAm, eth.fullStampAm]
        );
        await logActivity(req, 'DEACON_OFFERING', `Counted ${cash + digital} ETB (${eth.ethDateShort} ${eth.timeAm})`);
        res.redirect(`/deacon?saved=1&lang=${lang}`);
    });

    // AUTO ETHIOPIAN DATE & TIME STAMP ON DEACON ATTENDANCE
    app.post('/deacon/attendance', requireRole('deacon', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        const eth = getEthiopianNow();
        const a = parseInt(req.body.adults, 10) || 0, y = parseInt(req.body.youth, 10) || 0, c = parseInt(req.body.children, 10) || 0, g = parseInt(req.body.new_guests, 10) || 0;
        await q(
            'INSERT INTO service_attendance (service_type, adults, youth, children, new_guests, total_count, recorded_by, eth_date, eth_time, recorded_at_eat) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
            [xss(req.body.service_type || ''), a, y, c, g, a + y + c + g, req.session.user.full_name, eth.ethDateShort, eth.timeAm, eth.fullStampAm]
        );
        await logActivity(req, 'SERVICE_ATTENDANCE', `Recorded ${a + y + c + g} attendees (${eth.ethDateShort} ${eth.timeAm})`);
        res.redirect(`/deacon?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // DASHBOARD #8 (STAFF): ELDERS (/elders — 100% Trilingual)
    // =========================================================================
    app.post('/deacon/edit-offering/:id', requireRole('deacon', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await q('UPDATE deacon_offerings SET cash_amount=$1, digital_amount=$2 WHERE id=$3', [parseFloat(req.body.cash_amount) || 0, parseFloat(req.body.digital_amount) || 0, req.params.id]);
        res.redirect(`/deacon?saved=1&lang=${lang}`);
    });
    app.post('/deacon/delete-offering/:id', requireRole('deacon', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        if (ctx.moveToTrash) await ctx.moveToTrash(req, 'deacon_offerings', req.params.id);
        await q('DELETE FROM deacon_offerings WHERE id=$1', [req.params.id]);
        res.redirect(`/deacon?saved=1&lang=${lang}`);
    });
    app.post('/deacon/edit-attendance/:id', requireRole('deacon', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        const a = parseInt(req.body.adults, 10) || 0, y = parseInt(req.body.youth, 10) || 0, c = parseInt(req.body.children, 10) || 0;
        await q('UPDATE service_attendance SET adults=$1, youth=$2, children=$3, total_count=$1+$2+$3+COALESCE(new_guests,0) WHERE id=$4', [a, y, c, req.params.id]);
        res.redirect(`/deacon?saved=1&lang=${lang}`);
    });
    app.post('/deacon/delete-attendance/:id', requireRole('deacon', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await q('DELETE FROM service_attendance WHERE id=$1', [req.params.id]);
        res.redirect(`/deacon?saved=1&lang=${lang}`);
    });

    app.get('/elders', requireRole('elders', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await ready;
        const requests = await q('SELECT * FROM elders_requests ORDER BY id DESC LIMIT 40');
        const students = await q('SELECT * FROM baptism_classes ORDER BY id DESC LIMIT 40');
        const groups = await q('SELECT * FROM cell_groups ORDER BY id ASC');
        const reports = await q('SELECT * FROM cell_reports ORDER BY id DESC LIMIT 15');
        const fasting = await q('SELECT * FROM fasting_guides ORDER BY day_order ASC');
        const testimonies = await q('SELECT * FROM testimonies ORDER BY id DESC LIMIT 20');

        const body = `
          ${dashNav(req, 'elders', lang, req.session.user)}
          <div class="adm-subnav">
            <a href="#el-req">🙏 ${L(lang, 'የጸሎት/ጉብኝት ክትትል', 'Pastoral Requests', 'Huucatto Harunsa')}</a>
            <a href="#el-bap">💧 ${L(lang, 'የጥምቀት ትምህርት', 'Baptism Class', 'Cuu\'mate Roso')}</a>
            <a href="#el-cell">🏘️ ${L(lang, 'ቀጠናዎች & ሪፖርት', 'Cell Groups', 'Qaxana')}</a>
            <a href="#el-fast">🕊️ ${L(lang, 'ጾምና ጸሎት', 'Fasting Guide', 'Soomonna Huucatto')}</a>
            <a href="#el-test">🙌 ${L(lang, 'ምስክርነቶች', 'Testimonies', 'Naqaasha')}</a>
            <a href="/elders/weddings?lang=${lang}">💍 ${L(lang, 'ጋብቻ & ምክር', 'Weddings', 'Adhama')}</a>
            <a href="/elders/converts?lang=${lang}">✝️ ${L(lang, 'አዲስ አማኞች', 'New Converts', 'Haaro Amma\'naano')}</a>
            <a href="/elders/care?lang=${lang}">🤝 ${L(lang, 'ሕመም/ወሊድ/ሐዘን', 'Care & Support', 'Kaa\'lo')}</a>
            <a href="/pastor-qa?lang=${lang}">❓ ${L(lang, 'ጥያቄና መልስ', 'Pastor Q&A', 'Xa\'monna Dawaro')}</a>
            <a href="/library?lang=${lang}">📚 ${L(lang, 'መጻሕፍት', 'Library', 'Maxaaffa')}</a>
          </div>

          <div id="el-req" class="adm-card">
            <h2>🙏 ${L(lang, 'የሽማግሌዎች ዳሽቦርድ — የጸሎትና ጉብኝት ክትትል', 'Elders Council — Pastoral Care & Prayer', 'Cimeeyyete Daashiboorde — Huucatto Harunsa')}</h2>
            <div class="adm-table-wrap"><table class="adm-table">
              <tr><th>${L(lang,'ጠያቂ','Requester','Xa\'minohu')}</th><th>${L(lang,'ጥያቄ','Details','Xa\'mo')}</th><th>${L(lang,'ኃላፊ ሽማግሌ & ማስታወሻ','Assigned Elder & Notes','Cimeessunna Xawishsha')}</th></tr>
              ${requests.map(r => `<tr><td><strong>${esc(r.requester_name)}</strong><br/><small>📞 ${esc(r.phone || '-')}</small><br/><span class="yaye-pill ${r.status === 'Completed' ? 'yaye-pill-green' : 'yaye-pill-gold'}">${esc(r.status)}</span></td><td><strong>${esc(r.request_type)}</strong><br/>${esc(r.details)}</td><td><form method="POST" action="/elders/update/${r.id}?lang=${lang}" style="margin:0;"><input class="adm-input" name="assigned_elder" value="${esc(r.assigned_elder || '')}" placeholder="${L(lang,'ኃላፊ ሽማግሌ','Assigned Elder','Cimeessa')}" style="padding:4px;" /><textarea class="adm-input" name="elder_notes" rows="2" placeholder="${L(lang,'ሚስጥራዊ ማስታወሻ','Private Notes','Maaxamino Xawishsha')}" style="padding:4px;">${esc(r.elder_notes || '')}</textarea><select name="status" style="width:auto;padding:3px;margin:0;"><option value="Open" ${r.status === 'Open' ? 'selected' : ''}>Open</option><option value="In Progress" ${r.status === 'In Progress' ? 'selected' : ''}>In Progress</option><option value="Completed" ${r.status === 'Completed' ? 'selected' : ''}>Completed</option></select> <button class="adm-btn-sm adm-btn-green">${L(lang,'አስቀምጥ','Save','Qixxeessi')}</button></form><form method="POST" action="/elders/delete/${r.id}?lang=${lang}" style="margin-top:4px;" onsubmit="return confirm('Delete request?');"><button class="adm-btn-sm adm-btn-red">🗑️ ${L(lang,'አጥፋ','Delete','Huni')}</button></form></td></tr>`).join('')}
            </table></div>
          </div>

          <div id="el-bap" class="adm-card">
            <h3>💧 ${L(lang, 'የጥምቀትና አዲስ አማኞች ትምህርት (1–8)', 'Baptism & Discipleship Class (1–8)', 'Cuu\'mate Roso (1–8)')}</h3>
            <table class="adm-table"><tr><th>${L(lang,'ተማሪ','Student','Rosaanchu')}</th><th>${L(lang,'ስልክ','Phone','Bilbila')}</th><th>${L(lang,'ሂደት & ሁኔታ','Progress & Status','Gara')}</th></tr>${students.length ? students.map(s => `<tr><td><strong>${esc(s.student_name)}</strong></td><td>${esc(s.phone || '-')}</td><td><form method="POST" action="/baptism-class/progress/${s.id}?back=/elders&lang=${lang}" style="display:flex;gap:6px;flex-wrap:wrap;margin:0;"><input type="number" name="lessons_done" value="${s.lessons_done}" min="0" max="8" style="width:55px;padding:4px;margin:0;" /><select name="status" style="width:auto;padding:4px;margin:0;"><option value="In Class" ${s.status === 'In Class' ? 'selected' : ''}>In Class</option><option value="Ready" ${s.status === 'Ready' ? 'selected' : ''}>Ready</option><option value="Baptized" ${s.status === 'Baptized' ? 'selected' : ''}>Baptized</option></select><button class="adm-btn-sm adm-btn-green">${L(lang,'አስቀምጥ','Save','Qixxeessi')}</button></form></td></tr>`).join('') : `<tr><td colspan="3">-</td></tr>`}</table>
          </div>

          <div id="el-cell" class="adm-grid-2">
            <div class="adm-card">
              <h3>🏘️ ${L(lang, 'የቤት ህብረቶች (ቀጠና)', 'Cell Groups', 'Qaxana')}</h3>
              <form method="POST" action="/cell-groups/add?back=/elders&lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="group_name" placeholder="${L(lang,'ቀጠና ስም *','Group Name *','Qaxana *')}" required />
                <input class="adm-input" name="leader_name" placeholder="${L(lang,'መሪ *','Leader *','Massagaanchu *')}" required />
                <input class="adm-input" name="meeting_day" placeholder="${L(lang,'ቀን','Day','Barra')}" />
                <button class="adm-btn-sm adm-btn-blue" style="height:36px;">+ ${L(lang,'ጨምር','Add','Ledi')}</button>
              </form>
              <table class="adm-table"><tr><th>${L(lang,'ቀጠና','Group','Qaxana')}</th><th>${L(lang,'መሪ','Leader','Massagaanchu')}</th><th></th></tr>${groups.map(g => `<tr><td>${esc(g.group_name)}</td><td>${esc(g.leader_name)}</td><td><form method="POST" action="/cell-groups/delete/${g.id}?back=/elders&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}</table>
            </div>

            <div class="adm-card">
              <h3>📊 ${L(lang, 'የቀጠና ሳምንታዊ ሪፖርቶች', 'Weekly Cell Reports', 'Qaxanate Rippoorte')}</h3>
              <table class="adm-table"><tr><th>${L(lang,'ቀን','Date','Barra')}</th><th>${L(lang,'ቀጠና','Group','Qaxana')}</th><th>${L(lang,'ተሳታፊ','Att.','Afama')}</th><th>ETB</th></tr>${reports.map(r => `<tr><td>${esc(String(r.report_date || '').slice(0, 10))}</td><td>${esc(r.group_name)}</td><td>${r.attendance}</td><td>${money(r.offering)}</td></tr>`).join('')}</table>
            </div>
          </div>

          <div class="adm-grid-2">
            <div id="el-fast" class="adm-card">
              <h3>🕊️ ${L(lang, 'የጾምና ጸሎት መመሪያ አዘምን', 'Edit Weekly Fasting Guide', 'Soomonna Huucatto Haaroonshi')}</h3>
              <form method="POST" action="/fasting-guide/save?back=/elders&lang=${lang}">
                <select class="adm-input" name="day_name">${fasting.map(d => `<option value="${esc(d.day_name)}">${esc(d.day_name)}</option>`).join('')}</select>
                <input class="adm-input" name="theme" placeholder="${L(lang,'ርዕስ *','Theme *','Umo *')}" required />
                <input class="adm-input" name="verse" placeholder="${L(lang,'ጥቅስ *','Bible Verse *','Qaale *')}" required />
                <input class="adm-input" name="prayer_points" placeholder="${L(lang,'የጸሎት ነጥቦች *','Prayer Points *','Huucatto *')}" required />
                <button class="adm-btn-sm adm-btn-purple">🕊️ ${L(lang,'አዘምን','Update','Haaroonshi')}</button>
              </form>
            </div>

            <div id="el-test" class="adm-card">
              <h3>🙌 ${L(lang, 'ምስክርነቶች ማጽደቂያ', 'Approve Testimonies', 'Naqaasha Kaajjisha')}</h3>
              <table class="adm-table"><tr><th>${L(lang,'ምስክርነት','Testimony','Naqaasha')}</th><th>${L(lang,'እርምጃ','Action','Looso')}</th></tr>${testimonies.map(t => `<tr><td><strong>${esc(t.title)}</strong> (${esc(t.author_name)})<br/><small>${esc(t.story)}</small></td><td style="display:flex;gap:4px;">${!t.is_approved ? `<form method="POST" action="/testimonies/approve/${t.id}?back=/elders&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-green">✓</button></form>` : '<span class="yaye-pill yaye-pill-green">✓</span>'}<form method="POST" action="/testimonies/delete/${t.id}?back=/elders&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}</table>
            </div>
          </div>`;
        res.send(renderLayout(req, { title: L(lang, 'ሽማግሌዎች ዳሽቦርድ', 'Elders Dashboard', 'Cimeeyyete Daashiboorde'), body }));
    });

    app.post('/elders/update/:id', requireRole('elders', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        await q('UPDATE elders_requests SET status=$1, assigned_elder=$2, elder_notes=$3 WHERE id=$4', [
            xss(req.body.status || 'Open'), xss(req.body.assigned_elder || ''), xss(req.body.elder_notes || ''), req.params.id
        ]);
        res.redirect(`/elders?saved=1&lang=${lang}`);
    });
    app.post('/elders/delete/:id', requireRole('elders', 'chairperson'), async (req, res) => {
        const lang = getActiveLang(req);
        if (ctx.moveToTrash) await ctx.moveToTrash(req, 'elders_requests', req.params.id);
        await q('DELETE FROM elders_requests WHERE id=$1', [req.params.id]);
        res.redirect(`/elders?saved=1&lang=${lang}`);
    });
};
