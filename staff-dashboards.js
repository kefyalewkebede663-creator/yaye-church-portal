/**
 * staff-dashboards.js — Complete 6 Leadership Dashboards (#1, #2, #3, #4, #5, #8)
 * Integrates all 15 Admin Features + all 22 Ministry Features directly into each Leader's Dashboard for full management!
 */
const bcrypt = require('bcryptjs');
const xss = require('xss');
const { esc, money, getLang, renderLayout } = require('./ui-theme');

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
      </style>
    `;

    const dashNav = (activeRole, lang, user) => {
        const links = [
            ['chairperson', '👑 1. Chairperson', `/chairperson?lang=${lang}`],
            ['secretary', '📝 2. Secretary', `/secretary?lang=${lang}`],
            ['treasurer', '💰 3. Treasurer', `/treasurer?lang=${lang}`],
            ['auditor', '🔍 4. Auditor', `/auditor?lang=${lang}`],
            ['deacon', '🧺 5. Deacon', `/deacon?lang=${lang}`],
            ['elders', '🙏 8. Elders', `/elders?lang=${lang}`]
        ];
        return `
          ${adminStyles}
          <div class="no-print" style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:14px;align-items:center;background:rgba(11,25,44,0.9);padding:10px 12px;border-radius:14px;border:1px solid rgba(212,175,55,0.45);">
            ${links.map(([r, lbl, href]) => `<a href="${href}" class="yaye-pill ${r === activeRole ? 'yaye-pill-gold' : 'yaye-pill-blue'}" style="text-decoration:none;">${lbl}</a>`).join('')}
            <span style="margin-left:auto;color:#fde68a;font-size:0.78rem;font-weight:700;">👤 ${esc(user ? user.full_name : '')}</span>
            <a href="/logout?lang=${lang}" class="yaye-pill yaye-pill-red" style="text-decoration:none;">🚪 Logout</a>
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

    // ---- Printable Receipt (#6 Admin) ----
    app.get('/finance/receipt/:id', requireRole('treasurer', 'auditor', 'chairperson'), async (req, res) => {
        await ready;
        const rec = await qOne('SELECT * FROM finance_records WHERE id=$1', [req.params.id]);
        if (!rec) return res.status(404).send('Receipt not found');
        const receiptNo = `YAYE-RCP-${String(rec.id).padStart(5, '0')}`;
        const qrData = `Yaye Local Church | ${receiptNo} | ${rec.payer_or_payee || 'Member'} | ${rec.amount} ETB`;
        res.send(`<!DOCTYPE html>
<html lang="am"><head><meta charset="UTF-8" /><title>Receipt ${receiptNo}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;700;800&display=swap" rel="stylesheet">
<style>body{font-family:'Noto Sans Ethiopic',sans-serif;background:#f1f5f9;padding:20px;color:#0f172a;} .rcp{max-width:660px;margin:0 auto;background:#fff;border:3px double #1e3a8a;border-radius:14px;padding:26px;} .row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px dashed #cbd5e1;} .amt{background:#eff6ff;border:2px solid #1e3a8a;border-radius:10px;padding:12px 16px;margin:16px 0;display:flex;justify-content:space-between;font-size:1.15rem;font-weight:800;color:#1e3a8a;} @media print{.no-print{display:none!important;} body{background:#fff;padding:0;}}</style>
</head><body>
  <div class="rcp">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #d4af37;padding-bottom:12px;margin-bottom:16px;">
      <div><strong>የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ</strong><br/><small style="color:#b45309;font-weight:700;">OFFICIAL CHURCH RECEIPT</small></div>
      <div style="text-align:right;"><strong>${esc(receiptNo)}</strong><br/><small>${esc(String(rec.tx_date || '').slice(0, 10))}</small></div>
    </div>
    <div class="row"><span>ከፋይ / ሰጪ:</span><strong>${esc(rec.payer_or_payee || 'የቤተክርስቲያን አባል')}</strong></div>
    <div class="row"><span>ምድብ:</span><strong>${esc(rec.category)}</strong></div>
    <div class="row"><span>ማጣቀሻ (Ref):</span><strong>${esc(rec.reference_no || '-')}</strong></div>
    <div class="row"><span>የመዘገበው:</span><strong>${esc(rec.recorded_by || 'Treasurer')}</strong></div>
    <div class="amt"><span>ጠቅላላ መጠን:</span><span>${money(rec.amount)} ETB</span></div>
    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:20px;">
      <img src="/qr.png?d=${encodeURIComponent(qrData)}" style="width:90px;height:90px;border:1px solid #cbd5e1;padding:3px;" />
      <div style="text-align:center;">_______________________<br/><strong>የገንዘብ ያዥ ፊርማና ማህተም</strong></div>
    </div>
  </div>
  <div class="no-print" style="text-align:center;margin-top:14px;"><button onclick="window.print()" style="background:#15803d;color:#fff;border:none;padding:10px 20px;border-radius:999px;font-weight:700;cursor:pointer;">🖨️ Print / PDF</button> <a href="/treasurer" style="margin-left:12px;">&larr; Treasurer</a></div>
</body></html>`);
    });

    // ---- Full JSON Backup (#4 Admin) ----
    app.get('/chairperson/backup.json', requireRole('chairperson'), async (req, res) => {
        await ready;
        const tables = ['members','finance_records','deacon_offerings','special_gifts','suggestions','elders_requests','announcements','bank_accounts','church_assets','meeting_minutes','monthly_budgets','service_attendance','duty_rosters','sermons','hymns','testimonies','families','cell_groups','cell_reports','sunday_school','baptism_classes','volunteer_signups','church_calendar','fundraising_campaigns','member_pledges','charity_aid','expense_requests','transfer_letters','church_polls'];
        const backup = { exported_at: new Date().toISOString() };
        for (const tbl of tables) {
            try { backup[tbl] = await q(`SELECT * FROM ${tbl} ORDER BY id ASC`); } catch (_) { backup[tbl] = []; }
        }
        await logActivity(req, 'FULL_BACKUP', 'Downloaded complete JSON backup');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="yaye-church-backup-${new Date().toISOString().slice(0, 10)}.json"`);
        res.send(JSON.stringify(backup, null, 2));
    });

    // ---- Executive Monthly Report (#15 Admin) ----
    app.get('/chairperson/monthly-report', requireRole('chairperson', 'auditor', 'secretary'), async (req, res) => {
        await ready;
        const month = /^\d{4}-\d{2}$/.test(String(req.query.month || '')) ? String(req.query.month) : currentMonthStr();
        const totalMembers = (await qOne('SELECT COUNT(*)::int AS c FROM members'))?.c || 0;
        const mInc = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Income' AND TO_CHAR(tx_date,'YYYY-MM')=$1", [month]))?.s || 0);
        const mExp = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Expense' AND TO_CHAR(tx_date,'YYYY-MM')=$1", [month]))?.s || 0);
        const avgAtt = Math.round(Number((await qOne("SELECT COALESCE(AVG(total_count),0) AS a FROM service_attendance WHERE TO_CHAR(service_date,'YYYY-MM')=$1", [month]))?.a || 0));
        const minutes = await q("SELECT * FROM meeting_minutes WHERE TO_CHAR(meeting_date,'YYYY-MM')=$1 ORDER BY id DESC LIMIT 10", [month]);
        const budgets = await getBudgetComparison(month);

        res.send(`<!DOCTYPE html>
<html lang="am"><head><meta charset="UTF-8" /><title>Monthly Report — ${month}</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;700;800&display=swap" rel="stylesheet">
<style>body{font-family:'Noto Sans Ethiopic',sans-serif;background:#f1f5f9;padding:20px;} .rpt{max-width:820px;margin:0 auto;background:#fff;padding:28px;border:2px solid #1e3a8a;border-radius:12px;} .kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:16px 0;} .kpi{border:1px solid #cbd5e1;border-top:4px solid #d4af37;padding:10px;border-radius:8px;text-align:center;} table{width:100%;border-collapse:collapse;margin:10px 0 18px;} th,td{border:1px solid #cbd5e1;padding:8px;text-align:left;} th{background:#eff6ff;} @media print{.no-print{display:none!important;} body{background:#fff;padding:0;}}</style>
</head><body>
  <form method="GET" action="/chairperson/monthly-report" class="no-print" style="max-width:820px;margin:0 auto 12px;display:flex;gap:8px;align-items:center;">
    <input type="month" name="month" value="${esc(month)}" />
    <button type="submit" style="background:#1e3a8a;color:#fff;border:none;padding:8px 14px;border-radius:8px;">አሳይ</button>
    <button type="button" onclick="window.print()" style="background:#15803d;color:#fff;border:none;padding:8px 14px;border-radius:8px;">🖨️ Print / PDF</button>
    <a href="/chairperson" style="margin-left:auto;">&larr; Chairperson</a>
  </form>
  <div class="rpt">
    <h2 style="text-align:center;margin-top:0;">የያዬ አጥቢያ ወርሃዊ የአመራር ሪፖርት (${esc(month)})</h2>
    <div class="kpis">
      <div class="kpi"><strong>${totalMembers}</strong><br/><small>ጠቅላላ አባላት</small></div>
      <div class="kpi"><strong>${money(mInc)}</strong><br/><small>የወሩ ገቢ (ETB)</small></div>
      <div class="kpi"><strong>${money(mExp)}</strong><br/><small>የወሩ ወጪ (ETB)</small></div>
      <div class="kpi"><strong>${avgAtt}</strong><br/><small>አማካይ ተሳታፊ</small></div>
    </div>
    <h3>የበጀት አፈጻጸም</h3>
    <table><tr><th>ምድብ</th><th>በጀት</th><th>ወጪ</th><th>%</th></tr>${budgets.length ? budgets.map(b => `<tr><td>${esc(b.category)}</td><td>${money(b.planned)}</td><td>${money(b.spent)}</td><td>${b.pct}%</td></tr>`).join('') : '<tr><td colspan="4">-</td></tr>'}</table>
    <h3>የኮሚቴ ውሳኔዎች</h3>
    <table><tr><th>ቀን</th><th>ርዕስ & ውሳኔ</th><th>ሁኔታ</th></tr>${minutes.length ? minutes.map(m => `<tr><td>${esc(String(m.meeting_date || '').slice(0, 10))}</td><td><strong>${esc(m.title)}</strong>: ${esc(m.decisions)}</td><td>${esc(m.status)}</td></tr>`).join('') : '<tr><td colspan="3">-</td></tr>'}</table>
  </div>
</body></html>`);
    });

    // =========================================================================
    // DASHBOARD #1: CHAIRPERSON (/chairperson)
    // Integrated: Emergency Alert (#24), Expense Approvals (#20), Polls (#23),
    // Demographics Analytics (#25), Finance Charts, Budgets, Minutes, Assets, Banks, Passwords, Logs
    // =========================================================================
    app.get('/chairperson', requireRole('chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const month = currentMonthStr();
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
        const budgets = await getBudgetComparison(month);
        const { monthlyRows, catRows } = await getFinanceAnalytics();
        const byGender = await q("SELECT COALESCE(NULLIF(gender,''),'Unspecified') AS lbl, COUNT(*)::int AS c FROM members GROUP BY lbl");
        const byMinistry = await q("SELECT COALESCE(NULLIF(ministry,''),'Congregation') AS lbl, COUNT(*)::int AS c FROM members GROUP BY lbl ORDER BY c DESC LIMIT 6");
        const activeAlert = ctx.getActiveAlert ? ctx.getActiveAlert() : { active: false };

        const body = `
          ${dashNav('chairperson', lang, req.session.user)}

          <div class="adm-subnav">
            <a href="#ch-alert">🚨 አስቸኳይ ባነር</a>
            <a href="#ch-expenses">💳 የወጪ ማጽደቂያ</a>
            <a href="#ch-analytics">📊 ስታቲስቲክስ & ግራፍ</a>
            <a href="#ch-polls">🗳️ ድምፅ መስጫ</a>
            <a href="#ch-minutes">📝 ቃለ-ጉባኤ</a>
            <a href="#ch-assets">🏛️ ንብረት</a>
            <a href="#ch-banks">🏦 ባንክ & ፓስወርድ</a>
          </div>

          ${flagged.length ? `
            <div class="adm-alert-red">
              <strong>🚩 የኦዲተር ማስጠንቀቂያ (${flagged.length} ግኝቶች):</strong>
              <ul style="margin:6px 0 0;padding-left:18px;">${flagged.map(f => `<li>#${f.id} (${esc(f.category)} — ${money(f.amount)} ETB): ${esc(f.auditor_note || '')}</li>`).join('')}</ul>
            </div>` : ''}

          <div class="yaye-stats-row">
            <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${mCount}">${mCount}</div><div class="yaye-stat-lbl">አባላት (${fCount} ቤተሰብ)</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(inc - exp)}</div><div class="yaye-stat-lbl">ቀሪ ሂሳብ (ETB)</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${pendingExp.filter(e => e.status === 'Pending').length}</div><div class="yaye-stat-lbl">የወጪ ጥያቄዎች</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${flagged.length}</div><div class="yaye-stat-lbl">የኦዲት ግኝቶች</div></div>
          </div>

          <div id="ch-alert" class="adm-card" style="border-left:5px solid ${activeAlert.active ? '#dc2626' : '#15803d'};">
            <h3>🚨 የአስቸኳይ ጊዜ ማሳወቂያ ባነር (Emergency Alert Banner — በሁሉም ገጾች ላይ የሚታይ)</h3>
            <p style="margin:0 0 10px;font-size:0.86rem;">ሁኔታ: ${activeAlert.active ? `<span class="yaye-pill yaye-pill-red">🚨 በርቷል: ${esc(activeAlert.title)}</span>` : '<span class="yaye-pill yaye-pill-green">ጠፍቷል (OFF)</span>'}</p>
            <form method="POST" action="/emergency-alert/set?back=/chairperson&lang=${lang}" class="adm-form-row">
              <select class="adm-input" name="level">
                <option value="urgent">🚨 ቀይ (አስቸኳይ / መርዶ / ጸሎት)</option>
                <option value="info">📢 ሰማያዊ (የፕሮግራም ለውጥ)</option>
              </select>
              <input class="adm-input" name="title" placeholder="ርዕስ *" required />
              <input class="adm-input" name="message" placeholder="አጭር መልዕክት *" required />
              <button type="submit" class="adm-btn-sm adm-btn-red" style="height:36px;">🚨 አብራ</button>
            </form>
            ${activeAlert.active ? `<form method="POST" action="/emergency-alert/clear?back=/chairperson&lang=${lang}" style="margin-top:8px;"><button type="submit" class="adm-btn-sm adm-btn-green">✓ ባነሩን አጥፋ (Turn Off)</button></form>` : ''}
          </div>

          <div id="ch-expenses" class="adm-card">
            <h3>💳 የአገልግሎት ክፍሎች የወጪ መጠየቂያ እና ማጽደቂያ (Expense Approval Workflow)</h3>
            <div class="adm-table-wrap">
              <table class="adm-table">
                <tr><th>ጠያቂ & ክፍል</th><th>ምክንያት</th><th>መጠን (ETB)</th><th>ሁኔታ</th><th>ውሳኔ</th></tr>
                ${pendingExp.length ? pendingExp.map(e => `
                  <tr>
                    <td><strong>${esc(e.requester_name)}</strong><br/><small>${esc(e.department)}</small></td>
                    <td>${esc(e.purpose)}</td>
                    <td><strong>${money(e.amount)}</strong></td>
                    <td><span class="yaye-pill ${e.status === 'Approved' ? 'yaye-pill-green' : (e.status === 'Rejected' ? 'yaye-pill-red' : 'yaye-pill-gold')}">${esc(e.status)}</span></td>
                    <td>
                      ${e.status === 'Pending' ? `
                        <div style="display:flex;gap:4px;">
                          <form method="POST" action="/expense-requests/decide/${e.id}?act=approve&back=/chairperson&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-green">✓ አጽድቅ</button></form>
                          <form method="POST" action="/expense-requests/decide/${e.id}?act=reject&back=/chairperson&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕ ውድቅ</button></form>
                        </div>` : esc(e.reviewed_by || '')}
                    </td>
                  </tr>`).join('') : '<tr><td colspan="5">የቀረበ የወጪ ጥያቄ የለም።</td></tr>'}
              </table>
            </div>
          </div>

          <div id="ch-analytics" class="adm-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
              <h3 style="margin:0;">📊 የፋይናንስና የአጥቢያው ስታቲስቲክስ (Executive Analytics)</h3>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <a href="/chairperson/monthly-report" class="adm-btn-sm adm-btn-purple">📄 ወርሃዊ PDF ሪፖርት</a>
                <a href="/chairperson/backup.json" class="adm-btn-sm adm-btn-green">💾 JSON ባክአፕ</a>
                <a href="/export/members.csv" class="adm-btn-sm adm-btn-blue">📥 አባላት Excel</a>
                <a href="/export/finance.csv" class="adm-btn-sm adm-btn-blue">📥 ሂሳብ Excel</a>
              </div>
            </div>
            <div class="adm-grid-2">
              <div><h4 style="margin:0 0 6px;">የወራት ገቢና ወጪ</h4><canvas id="chTrend" height="165"></canvas></div>
              <div><h4 style="margin:0 0 6px;">የአባላት ስርጭት በጾታ</h4><canvas id="chGen" height="165"></canvas></div>
              <div><h4 style="margin:0 0 6px;">የአባላት ስርጭት በአገልግሎት ዘርፍ</h4><canvas id="chMin" height="165"></canvas></div>
              <div><h4 style="margin:0 0 6px;">የገቢ ምድቦች ድርሻ</h4><canvas id="chCat" height="165"></canvas></div>
            </div>
            <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
            <script>
              new Chart(document.getElementById('chTrend'), { type:'bar', data:{ labels:${JSON.stringify(monthlyRows.map(r => r.ym))}, datasets:[{label:'ገቢ',data:${JSON.stringify(monthlyRows.map(r => Number(r.inc)))},backgroundColor:'#15803d'},{label:'ወጪ',data:${JSON.stringify(monthlyRows.map(r => Number(r.exp)))},backgroundColor:'#dc2626'}] } });
              new Chart(document.getElementById('chGen'), { type:'doughnut', data:{ labels:${JSON.stringify(byGender.length ? byGender.map(r => r.lbl) : ['No Data'])}, datasets:[{data:${JSON.stringify(byGender.length ? byGender.map(r => r.c) : [1])},backgroundColor:['#1e3a8a','#db2777','#d97706']}] } });
              new Chart(document.getElementById('chMin'), { type:'bar', data:{ labels:${JSON.stringify(byMinistry.length ? byMinistry.map(r => r.lbl) : ['No Data'])}, datasets:[{label:'አባላት',data:${JSON.stringify(byMinistry.length ? byMinistry.map(r => r.c) : [0])},backgroundColor:'#7c3aed'}] } });
              new Chart(document.getElementById('chCat'), { type:'doughnut', data:{ labels:${JSON.stringify(catRows.length ? catRows.map(c => c.category) : ['No Data'])}, datasets:[{data:${JSON.stringify(catRows.length ? catRows.map(c => Number(c.total)) : [1])},backgroundColor:['#059669','#2563eb','#d97706','#e11d48','#7c3aed']}] } });
            </script>
          </div>

          <div id="ch-polls" class="adm-card">
            <h3>🗳️ የምዕመናን ድምፅ መስጫ አስተዳደር (Live Polls — በDashboard #7 ይታያል)</h3>
            <form method="POST" action="/polls/create?back=/chairperson&lang=${lang}">
              <input class="adm-input" name="question" placeholder="የድምፅ መስጫው ጥያቄ *" required />
              <div class="adm-form-row">
                <input class="adm-input" name="opt1" placeholder="ምርጫ 1 *" required />
                <input class="adm-input" name="opt2" placeholder="ምርጫ 2 *" required />
                <input class="adm-input" name="opt3" placeholder="ምርጫ 3 (Optional)" />
                <button type="submit" class="adm-btn-sm adm-btn-purple" style="height:36px;">+ ድምፅ መስጫ ክፈት</button>
              </div>
            </form>
            <div class="adm-table-wrap">
              <table class="adm-table">
                <tr><th>ጥያቄ</th><th>ውጤት</th><th>እርምጃ</th></tr>
                ${polls.map(p => `<tr><td><strong>${esc(p.question)}</strong></td><td>${esc(p.opt1)}: ${p.votes1} | ${esc(p.opt2)}: ${p.votes2} ${p.opt3 ? '| ' + esc(p.opt3) + ': ' + p.votes3 : ''}</td><td><form method="POST" action="/polls/delete/${p.id}?back=/chairperson&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">አጥፋ</button></form></td></tr>`).join('')}
              </table>
            </div>
          </div>

          <div class="adm-grid-2">
            <div id="ch-minutes" class="adm-card">
              <h3>📝 የስብሰባ ቃለ-ጉባኤ (Meeting Minutes)</h3>
              <form method="POST" action="/admin/add-minute?from=chairperson&lang=${lang}">
                <input class="adm-input" name="title" placeholder="የስብሰባው ርዕስ *" required />
                <textarea class="adm-input" name="decisions" rows="2" placeholder="ዋና ውሳኔዎች *" required></textarea>
                <button type="submit" class="adm-btn-sm adm-btn-blue">+ ቃለ-ጉባኤ መዝግብ</button>
              </form>
              <table class="adm-table">
                <tr><th>ርዕስ & ውሳኔ</th><th>ሁኔታ</th></tr>
                ${minutes.map(m => `<tr><td><strong>${esc(m.title)}</strong><br/><small>${esc(m.decisions)}</small></td><td><form method="POST" action="/admin/toggle-minute/${m.id}?from=chairperson&lang=${lang}" style="margin:0;"><button class="adm-btn-sm ${m.status === 'Completed' ? 'adm-btn-green' : 'adm-btn-amber'}">${esc(m.status)}</button></form></td></tr>`).join('')}
              </table>
            </div>

            <div id="ch-assets" class="adm-card">
              <h3>🏛️ የቤተክርስቲያን ንብረት (Assets)</h3>
              <form method="POST" action="/admin/add-asset?from=chairperson&lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="item_name" placeholder="ንብረት *" required />
                <input class="adm-input" type="number" name="quantity" value="1" min="1" />
                <select class="adm-input" name="condition"><option value="Good">Good</option><option value="Needs Repair">Needs Repair</option></select>
                <button type="submit" class="adm-btn-sm adm-btn-green">+ መዝግብ</button>
              </form>
              <table class="adm-table">
                <tr><th>ንብረት</th><th>ብዛት</th><th>ሁኔታ</th></tr>
                ${assets.map(a => `<tr><td>${esc(a.item_name)}</td><td>${a.quantity}</td><td>${esc(a.condition)}</td></tr>`).join('')}
              </table>
            </div>
          </div>

          <div id="ch-banks" class="adm-grid-2">
            <div class="adm-card">
              <h3>🏦 የባንክና ቴሌብር አካውንቶች</h3>
              <form method="POST" action="/chairperson/add-bank?lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="bank_name" placeholder="ባንክ" required />
                <input class="adm-input" name="account_name" placeholder="ስም" required />
                <input class="adm-input" name="account_number" placeholder="ቁጥር" required />
                <button type="submit" class="adm-btn-sm adm-btn-blue">+ ጨምር</button>
              </form>
              <table class="adm-table">
                <tr><th>ባንክ</th><th>ቁጥር</th><th></th></tr>
                ${banks.map(b => `<tr><td>${esc(b.bank_name)}</td><td><code>${esc(b.account_number)}</code></td><td><form method="POST" action="/chairperson/delete-bank/${b.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">አጥፋ</button></form></td></tr>`).join('')}
              </table>
            </div>

            <div class="adm-card">
              <h3>🔐 የመሪዎች ፓስወርድ መቀየሪያ</h3>
              <form method="POST" action="/chairperson/reset-password?lang=${lang}">
                <select class="adm-input" name="target_role">
                  <option value="chairperson">Chairperson</option><option value="secretary">Secretary</option>
                  <option value="treasurer">Treasurer</option><option value="auditor">Auditor</option>
                  <option value="deacon">Deacon</option><option value="elders">Elders</option>
                </select>
                <input class="adm-input" name="new_username" placeholder="አዲስ Username (Optional)" />
                <input class="adm-input" type="password" name="new_password" placeholder="አዲስ ፓስወርድ *" required />
                <button type="submit" class="adm-btn-sm adm-btn-green">ፓስወርድ ቀይር</button>
              </form>
            </div>
          </div>

          <div class="adm-card">
            <h3>📋 የቅርብ ጊዜ እንቅስቃሴዎች (Audit Logs)</h3>
            <div class="adm-table-wrap"><table class="adm-table"><tr><th>መሪ</th><th>ተግባር</th><th>ዝርዝር</th></tr>${logs.map(l => `<tr><td>${esc(l.actor_name)}</td><td><span class="yaye-pill yaye-pill-blue">${esc(l.action)}</span></td><td>${esc(l.details)}</td></tr>`).join('')}</table></div>
          </div>`;
        res.send(renderLayout(req, { title: 'Chairperson Dashboard', body }));
    });

    app.post('/chairperson/add-bank', requireRole('chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO bank_accounts (bank_name, account_name, account_number) VALUES ($1,$2,$3)', [xss(req.body.bank_name || ''), xss(req.body.account_name || ''), xss(req.body.account_number || '')]);
        res.redirect(`/chairperson?saved=1&lang=${lang}`);
    });
    app.post('/chairperson/delete-bank/:id', requireRole('chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('DELETE FROM bank_accounts WHERE id=$1', [req.params.id]);
        res.redirect(`/chairperson?saved=1&lang=${lang}`);
    });
    app.post('/chairperson/reset-password', requireRole('chairperson'), async (req, res) => {
        const lang = getLang(req);
        const role = String(req.body.target_role || ''), pass = String(req.body.new_password || ''), uname = String(req.body.new_username || '').trim();
        if (role && pass.length >= 4) {
            const hash = await bcrypt.hash(pass, 10);
            if (uname) await q('UPDATE staff_users SET password_hash=$1, username=$2, updated_at=NOW() WHERE role=$3', [hash, uname, role]);
            else await q('UPDATE staff_users SET password_hash=$1, updated_at=NOW() WHERE role=$2', [hash, role]);
        }
        res.redirect(`/chairperson?saved=1&lang=${lang}`);
    });
    app.post('/admin/add-minute', requireRole('chairperson', 'secretary'), async (req, res) => {
        const lang = getLang(req);
        const from = req.query.from === 'secretary' ? '/secretary' : '/chairperson';
        await q('INSERT INTO meeting_minutes (committee, title, decisions, action_owner, created_by) VALUES ($1,$2,$3,$4,$5)', [xss(req.body.committee || 'Board'), xss(req.body.title || ''), xss(req.body.decisions || ''), xss(req.body.action_owner || ''), req.session.user.full_name]);
        res.redirect(`${from}?saved=1&lang=${lang}`);
    });
    app.post('/admin/toggle-minute/:id', requireRole('chairperson', 'secretary'), async (req, res) => {
        const lang = getLang(req);
        const from = req.query.from === 'secretary' ? '/secretary' : '/chairperson';
        await q("UPDATE meeting_minutes SET status = CASE WHEN status='Completed' THEN 'Pending' ELSE 'Completed' END WHERE id=$1", [req.params.id]);
        res.redirect(`${from}?saved=1&lang=${lang}`);
    });
    app.post('/admin/add-asset', requireRole('chairperson', 'secretary'), async (req, res) => {
        const lang = getLang(req);
        const from = req.query.from === 'secretary' ? '/secretary' : '/chairperson';
        await q('INSERT INTO church_assets (asset_code, item_name, quantity, condition, assigned_to) VALUES ($1,$2,$3,$4,$5)', [xss(req.body.asset_code || ''), xss(req.body.item_name || ''), parseInt(req.body.quantity, 10) || 1, xss(req.body.condition || 'Good'), xss(req.body.assigned_to || '')]);
        res.redirect(`${from}?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // DASHBOARD #2: SECRETARY (/secretary)
    // Integrated: Members + Families (#6) + Sunday School (#8) + Volunteers (#10) +
    // Transfer Letters (#21) + Calendar (#14) + Photo Gallery (#15) + Sermons (#1) + Hymns (#2) + Roster + Announcements
    // =========================================================================
    app.get('/secretary', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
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
        const rosters = await q('SELECT * FROM duty_rosters ORDER BY id DESC LIMIT 10');
        const suggestions = await q('SELECT * FROM suggestions ORDER BY id DESC LIMIT 15');
        const phoneList = members.map(m => m.phone).filter(Boolean).join(', ');

        const body = `
          ${dashNav('secretary', lang, req.session.user)}
          <div class="adm-subnav">
            <a href="#sec-members">🪪 አባላት</a>
            <a href="#sec-families">👨‍👩‍👧‍👦 ቤተሰቦች</a>
            <a href="#sec-kids">🧒 ሰንበት ት/ቤት</a>
            <a href="#sec-vol">🤝 በጎ ፈቃደኞች</a>
            <a href="#sec-letters">✉️ ሸኚ ደብዳቤዎች</a>
            <a href="#sec-cal">📅 ካላንደር</a>
            <a href="#sec-gallery">🖼️ ፎቶ ጋለሪ</a>
            <a href="#sec-media">🎧 ስብከት & 🎵 መዝሙር</a>
            <a href="#sec-ann">📢 ማስታወቂያ & ተረኛ</a>
          </div>

          <div id="sec-members" class="adm-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
              <h2 style="margin:0;">📝 የጸሐፊ ዳሽቦርድ — የአባላት መዝገብ (${members.length})</h2>
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <a href="/export/members.csv" class="adm-btn-sm adm-btn-green">📥 Excel</a>
                <a href="/certificate" class="adm-btn-sm adm-btn-amber">📜 ሰርተፊኬት</a>
                <button type="button" onclick="navigator.clipboard.writeText(document.getElementById('secPh').value);alert('ስልኮች ኮፒ ተደርገዋል!');" class="adm-btn-sm adm-btn-purple">📋 ስልክ ኮፒ</button>
              </div>
            </div>
            <textarea id="secPh" style="display:none;">${esc(phoneList)}</textarea>
            <form method="GET" action="/secretary" class="adm-form-row">
              <input class="adm-input" name="q" value="${esc(search)}" placeholder="በስም፣ ስልክ ወይም ID ፈልግ..." />
              <button type="submit" class="adm-btn-sm adm-btn-blue" style="height:36px;">🔍 ፈልግ</button>
            </form>
            <div class="adm-table-wrap">
              <table class="adm-table">
                <tr><th>ID</th><th>ስም</th><th>ስልክ</th><th>ሁኔታ & ቀጠና</th><th>ካርድ</th></tr>
                ${members.map(m => `
                  <tr>
                    <td><code>${esc(m.member_code)}</code></td><td><strong>${esc(m.full_name)}</strong></td><td>${esc(m.phone || '-')}</td>
                    <td>
                      <form method="POST" action="/secretary/edit-member/${m.id}?lang=${lang}" style="display:flex;gap:4px;margin:0;">
                        <select name="status" style="padding:3px;width:auto;margin:0;"><option value="Active" ${m.status === 'Active' ? 'selected' : ''}>Active</option><option value="Transferred" ${m.status === 'Transferred' ? 'selected' : ''}>Transferred</option><option value="Inactive" ${m.status === 'Inactive' ? 'selected' : ''}>Inactive</option></select>
                        <input name="cell_group" value="${esc(m.cell_group || '')}" style="width:70px;padding:3px;margin:0;" />
                        <button class="adm-btn-sm adm-btn-green">Save</button>
                      </form>
                    </td>
                    <td><a href="/member-card/${encodeURIComponent(m.member_code)}" class="adm-btn-sm adm-btn-blue">🪪 ID</a></td>
                  </tr>`).join('')}
              </table>
            </div>
          </div>

          <div class="adm-grid-2">
            <div id="sec-families" class="adm-card">
              <h3>👨‍👩‍👧‍👦 የቤተሰብ መዝገብ (${families.length})</h3>
              <form method="POST" action="/families/add?back=/secretary&lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="head_name" placeholder="አባወራ *" required />
                <input class="adm-input" name="phone" placeholder="ስልክ" />
                <input class="adm-input" type="number" name="members_count" value="2" min="1" />
                <button class="adm-btn-sm adm-btn-green" style="height:36px;">+ ጨምር</button>
              </form>
              <div class="adm-table-wrap"><table class="adm-table">
                <tr><th>ኮድ</th><th>አባወራ & ልጆች</th><th>ብዛት</th><th></th></tr>
                ${families.map(f => `<tr><td><code>${esc(f.family_code)}</code></td><td><strong>${esc(f.head_name)}</strong><br/><small>${esc(f.spouse_name || '')} ${esc(f.children_names || '')}</small></td><td>${f.members_count}</td><td><form method="POST" action="/families/delete/${f.id}?back=/secretary&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}
              </table></div>
            </div>

            <div id="sec-kids" class="adm-card">
              <h3>🧒 የሰንበት ት/ቤት ሕፃናት (${kids.length})</h3>
              <form method="POST" action="/sunday-school/add?back=/secretary&lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="child_name" placeholder="የልጁ ስም *" required />
                <input class="adm-input" type="number" name="age" placeholder="ዕድሜ" value="7" />
                <input class="adm-input" name="parent_name" placeholder="ወላጅ *" required />
                <input class="adm-input" name="parent_phone" placeholder="ስልክ" />
                <button class="adm-btn-sm adm-btn-amber" style="height:36px;">+ ጨምር</button>
              </form>
              <div class="adm-table-wrap"><table class="adm-table">
                <tr><th>ልጅ</th><th>ዕድሜ</th><th>ወላጅ & ስልክ</th><th></th></tr>
                ${kids.map(k => `<tr><td><strong>${esc(k.child_name)}</strong></td><td>${k.age || '-'}</td><td>${esc(k.parent_name)} (${esc(k.parent_phone || '-')})</td><td><form method="POST" action="/sunday-school/delete/${k.id}?back=/secretary&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}
              </table></div>
            </div>
          </div>

          <div class="adm-grid-2">
            <div id="sec-vol" class="adm-card">
              <h3>🤝 የበጎ ፈቃድ አገልጋዮች (${volunteers.length})</h3>
              <div class="adm-table-wrap"><table class="adm-table">
                <tr><th>ስም & ስልክ</th><th>ዘርፍ</th><th>ሁኔታ</th><th>እርምጃ</th></tr>
                ${volunteers.map(v => `
                  <tr>
                    <td><strong>${esc(v.full_name)}</strong><br/><small>${esc(v.phone || '')}</small></td><td>${esc(v.ministry)}</td>
                    <td><span class="yaye-pill ${v.status === 'Approved' ? 'yaye-pill-green' : 'yaye-pill-gold'}">${esc(v.status)}</span></td>
                    <td style="display:flex;gap:4px;">
                      ${v.status !== 'Approved' ? `<form method="POST" action="/volunteers/approve/${v.id}?back=/secretary&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-green">✓</button></form>` : ''}
                      <form method="POST" action="/volunteers/delete/${v.id}?back=/secretary&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form>
                    </td>
                  </tr>`).join('')}
              </table></div>
            </div>

            <div id="sec-letters" class="adm-card">
              <h3>✉️ የመዘዋወሪያ / ምስክርነት ደብዳቤዎች (${letters.length})</h3>
              <div class="adm-table-wrap"><table class="adm-table">
                <tr><th>አባል</th><th>መድረሻ</th><th>አትም (QR PDF)</th></tr>
                ${letters.map(l => `<tr><td><strong>${esc(l.member_name)}</strong><br/><small>${esc(l.letter_type)}</small></td><td>${esc(l.destination_church)}</td><td><a href="/transfer-letter/print/${l.id}" class="adm-btn-sm adm-btn-blue">🖨️ አትም</a></td></tr>`).join('')}
              </table></div>
            </div>
          </div>

          <div class="adm-grid-2">
            <div id="sec-cal" class="adm-card">
              <h3>📅 የቤተክርስቲያን ካላንደር (በPublic Hub #10 ይታያል)</h3>
              <form method="POST" action="/calendar/add?back=/secretary&lang=${lang}">
                <div class="adm-form-row">
                  <input class="adm-input" type="date" name="event_date" required />
                  <input class="adm-input" name="ethiopian_date" placeholder="የኢትዮጵያ ቀን" />
                  <input class="adm-input" name="title" placeholder="የበዓል / ጉባኤ ስም *" required />
                </div>
                <input class="adm-input" name="details" placeholder="ዝርዝር..." />
                <button class="adm-btn-sm adm-btn-blue">+ ካላንደር ላይ ጨምር</button>
              </form>
              <table class="adm-table">
                <tr><th>ቀን</th><th>ፕሮግራም</th><th></th></tr>
                ${calendar.map(c => `<tr><td>${esc(c.event_date)}</td><td><strong>${esc(c.title)}</strong></td><td><form method="POST" action="/calendar/delete/${c.id}?back=/secretary&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}
              </table>
            </div>

            <div id="sec-gallery" class="adm-card">
              <h3>🖼️ የፎቶ ጋለሪ አስተዳደር (በPublic Hub #10 ይታያል)</h3>
              <form method="POST" action="/gallery/upload?back=/secretary&lang=${lang}" enctype="multipart/form-data">
                <div class="adm-form-row">
                  <select class="adm-input" name="album"><option value="የአምልኮ ፕሮግራም">የአምልኮ ፕሮግራም</option><option value="የጥምቀት ቀን">የጥምቀት ቀን</option><option value="ጉባኤ">ጉባኤ</option></select>
                  <input class="adm-input" name="caption" placeholder="የፎቶ መግለጫ *" required />
                </div>
                <input class="adm-input" type="file" name="photo" accept="image/*" required />
                <button class="adm-btn-sm adm-btn-purple">⬆️ ፎቶ ጫን</button>
              </form>
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
                ${photos.map(p => `<div style="text-align:center;"><img src="/files/${encodeURIComponent(p.photo_file)}" style="width:68px;height:68px;object-fit:cover;border-radius:8px;display:block;" /><form method="POST" action="/gallery/delete/${p.id}?back=/secretary&lang=${lang}" style="margin-top:4px;"><button class="adm-btn-sm adm-btn-red" style="padding:2px 6px;">✕</button></form></div>`).join('')}
              </div>
            </div>
          </div>

          <div id="sec-media" class="adm-grid-2">
            <div class="adm-card">
              <h3>🎧 ስብከቶችን ጫን (Sermons Library)</h3>
              <form method="POST" action="/sermons/add?back=/secretary&lang=${lang}">
                <div class="adm-form-row">
                  <input class="adm-input" name="title" placeholder="የስብከቱ ርዕስ *" required />
                  <input class="adm-input" name="preacher" placeholder="ሰባኪ *" required />
                </div>
                <input class="adm-input" name="media_url" placeholder="YouTube / Audio ሊንክ (Optional)" />
                <input class="adm-input" name="notes" placeholder="አጭር ማጠቃለያ" />
                <button class="adm-btn-sm adm-btn-blue">+ ስብከት ልቀቅ</button>
              </form>
              <table class="adm-table"><tr><th>ርዕስ</th><th>ሰባኪ</th><th></th></tr>${sermons.map(s => `<tr><td>${esc(s.title)}</td><td>${esc(s.preacher)}</td><td><form method="POST" action="/sermons/delete/${s.id}?back=/secretary&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}</table>
            </div>

            <div class="adm-card">
              <h3>🎵 ዲጂታል መዝሙር ጨምር (Hymn Book)</h3>
              <form method="POST" action="/hymns/add?back=/secretary&lang=${lang}">
                <div class="adm-form-row">
                  <input class="adm-input" name="hymn_no" placeholder="ቁጥር (002)" />
                  <input class="adm-input" name="title" placeholder="ርዕስ *" required />
                  <select class="adm-input" name="language"><option value="አማርኛ">አማርኛ</option><option value="Sidaamu Afoo">Sidaamu Afoo</option></select>
                </div>
                <textarea class="adm-input" name="lyrics" rows="2" placeholder="ሙሉ የመዝሙሩ ግጥም *" required></textarea>
                <button class="adm-btn-sm adm-btn-purple">+ መዝሙር አስቀምጥ</button>
              </form>
              <table class="adm-table"><tr><th>#</th><th>ርዕስ</th><th></th></tr>${hymns.map(h => `<tr><td>${esc(h.hymn_no || h.id)}</td><td>${esc(h.title)}</td><td><form method="POST" action="/hymns/delete/${h.id}?back=/secretary&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}</table>
            </div>
          </div>

          <div id="sec-ann" class="adm-grid-2">
            <div class="adm-card">
              <h3>📢 ማስታወቂያ ልቀቅ (+ Telegram)</h3>
              <form method="POST" action="/secretary/announcement?lang=${lang}">
                <input class="adm-input" name="title" placeholder="ርዕስ *" required />
                <input class="adm-input" name="event_date" placeholder="ቀን" />
                <textarea class="adm-input" name="body" rows="2" placeholder="መልዕክት *" required></textarea>
                <button class="adm-btn-sm adm-btn-blue">📢 ልቀቅ</button>
              </form>
              <table class="adm-table"><tr><th>ርዕስ</th><th></th></tr>${announcements.map(a => `<tr><td>${esc(a.title)}</td><td><form method="POST" action="/secretary/delete-announcement/${a.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}</table>
            </div>

            <div class="adm-card">
              <h3>📅 የሳምንቱ ተረኛ (Weekly Roster) & 💬 አስተያየቶች</h3>
              <form method="POST" action="/secretary/add-roster?lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="service_date" placeholder="ቀን *" required />
                <input class="adm-input" name="worship_leader" placeholder="መድረክ መሪ" />
                <input class="adm-input" name="preacher" placeholder="ሰባኪ" />
                <input class="adm-input" name="choir_group" placeholder="መዘምራን" />
                <button class="adm-btn-sm adm-btn-green">+ ተረኛ</button>
              </form>
              <table class="adm-table"><tr><th>ላኪ & አስተያየት</th><th>ሁኔታ</th></tr>${suggestions.map(s => `<tr><td><strong>${esc(s.sender_name)}</strong>: ${esc(s.message)}</td><td><form method="POST" action="/secretary/reply-suggestion/${s.id}?lang=${lang}" style="margin:0;"><select name="status" style="width:auto;padding:2px;margin:0;"><option value="New" ${s.status === 'New' ? 'selected' : ''}>New</option><option value="Reviewed" ${s.status === 'Reviewed' ? 'selected' : ''}>Reviewed</option><option value="Action Taken" ${s.status === 'Action Taken' ? 'selected' : ''}>Action Taken</option></select><button class="adm-btn-sm adm-btn-blue">OK</button></form></td></tr>`).join('')}</table>
            </div>
          </div>`;
        res.send(renderLayout(req, { title: 'Secretary Dashboard', body }));
    });

    app.post('/secretary/edit-member/:id', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE members SET status=$1, cell_group=$2 WHERE id=$3', [xss(req.body.status || 'Active'), xss(req.body.cell_group || ''), req.params.id]);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });
    app.post('/secretary/announcement', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO announcements (title, category, event_date, body, created_by) VALUES ($1,$2,$3,$4,$5)', [xss(req.body.title || ''), 'ዋና ማስታወቂያ', xss(req.body.event_date || ''), xss(req.body.body || ''), req.session.user.full_name]);
        sendTelegramAlert(`📢 *${xss(req.body.title || '')}*\n${xss(req.body.body || '')}`);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });
    app.post('/secretary/delete-announcement/:id', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('DELETE FROM announcements WHERE id=$1', [req.params.id]);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });
    app.post('/secretary/add-roster', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO duty_rosters (service_date, service_type, worship_leader, preacher, choir_group, sound_tech, ushers, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [
            xss(req.body.service_date || ''), 'እሁድ ዋና አምልኮ', xss(req.body.worship_leader || ''), xss(req.body.preacher || ''), xss(req.body.choir_group || ''), xss(req.body.sound_tech || ''), xss(req.body.ushers || ''), req.session.user.full_name
        ]);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });
    app.post('/secretary/reply-suggestion/:id', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE suggestions SET status=$1, is_read=TRUE WHERE id=$2', [xss(req.body.status || 'Reviewed'), req.params.id]);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // DASHBOARD #3: TREASURER (/treasurer)
    // Integrated: Ledger + Receipts + Budgets + Special Gifts + Fundraising (#16) +
    // Pledges (#17) + Expense Requests (#20) + Charity Fund (#18)
    // =========================================================================
    app.get('/treasurer', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const month = currentMonthStr();
        const records = await q('SELECT * FROM finance_records ORDER BY id DESC LIMIT 60');
        const gifts = await q('SELECT * FROM special_gifts ORDER BY id DESC LIMIT 25');
        const campaigns = await q('SELECT * FROM fundraising_campaigns ORDER BY id DESC');
        const pledges = await q('SELECT * FROM member_pledges ORDER BY id DESC LIMIT 40');
        const expReqs = await q('SELECT * FROM expense_requests ORDER BY id DESC LIMIT 20');
        const charity = await q('SELECT * FROM charity_aid ORDER BY id DESC LIMIT 20');
        const inc = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Income'"))?.s || 0);
        const exp = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Expense'"))?.s || 0);
        const budgets = await getBudgetComparison(month);

        const body = `
          ${dashNav('treasurer', lang, req.session.user)}
          <div class="adm-subnav">
            <a href="#tr-ledger">📒 መዝገብ & ደረሰኝ</a>
            <a href="#tr-budget">🎯 በጀት</a>
            <a href="#tr-fund">🏗️ የልማት ገቢ ባር</a>
            <a href="#tr-pledge">🤝 ቃል ኪዳኖች</a>
            <a href="#tr-expreq">💳 የወጪ ጥያቄዎች</a>
            <a href="#tr-charity">❤️ በጎ አድራጎት</a>
          </div>

          <div class="yaye-stats-row">
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(inc)}</div><div class="yaye-stat-lbl">ጠቅላላ ገቢ (ETB)</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(exp)}</div><div class="yaye-stat-lbl">ጠቅላላ ወጪ (ETB)</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(inc - exp)}</div><div class="yaye-stat-lbl">ቀሪ ሂሳብ (ETB)</div></div>
          </div>

          <div id="tr-ledger" class="adm-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <h2 style="margin:0;">💰 የገንዘብ ያዥ ዳሽቦርድ (Treasury, Fundraising & Pledges)</h2>
              <a href="/export/finance.csv" class="adm-btn-sm adm-btn-green">📥 Excel/CSV</a>
            </div>
            <form method="POST" action="/treasurer/record?lang=${lang}" class="adm-form-row" style="margin-top:12px;">
              <select class="adm-input" name="tx_type"><option value="Income">ገቢ (Income)</option><option value="Expense">ወጪ (Expense)</option></select>
              <input class="adm-input" name="category" placeholder="ምድብ (አስራት / መባ / ደመወዝ) *" required />
              <input class="adm-input" type="number" step="0.01" name="amount" placeholder="መጠን (ETB) *" required />
              <input class="adm-input" name="payer_or_payee" placeholder="ከፋይ / ተቀባይ" />
              <input class="adm-input" name="reference_no" placeholder="ደረሰኝ / Ref" />
              <button type="submit" class="adm-btn-sm adm-btn-green" style="height:36px;">+ መዝግብ</button>
            </form>
          </div>

          <div class="adm-grid-2">
            <div id="tr-fund" class="adm-card">
              <h3>🏗️ የሕንጻና ልማት ገቢ ባር (Fundraising — በDashboard #6 ይታያል)</h3>
              <form method="POST" action="/fundraising/add?back=/treasurer&lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="title" placeholder="የፕሮጀክት ስም *" required />
                <input class="adm-input" type="number" step="0.01" name="target_amount" placeholder="ዒላማ (ETB) *" required />
                <input class="adm-input" type="number" step="0.01" name="raised_amount" placeholder="የተሰበሰበ" value="0" />
                <button class="adm-btn-sm adm-btn-green" style="height:36px;">+ ጀምር</button>
              </form>
              ${campaigns.map(c => {
                const pct = Math.min(100, Math.round((Number(c.raised_amount) / (Number(c.target_amount) || 1)) * 100));
                return `
                  <div style="border:1px solid rgba(148,163,184,0.35);border-radius:10px;padding:10px;margin-top:8px;">
                    <div style="display:flex;justify-content:space-between;"><strong>${esc(c.title)}</strong><span>${pct}% (${money(c.raised_amount)}/${money(c.target_amount)})</span></div>
                    <div class="adm-bar-bg"><div class="adm-bar-fill" style="width:${pct}%;background:#15803d;"></div></div>
                    <form method="POST" action="/fundraising/update/${c.id}?back=/treasurer&lang=${lang}" style="display:flex;gap:6px;margin-top:6px;">
                      <input type="number" step="0.01" name="raised_amount" value="${c.raised_amount}" style="width:110px;padding:4px;margin:0;" />
                      <button class="adm-btn-sm adm-btn-blue">አዘምን</button>
                    </form>
                  </div>`;
              }).join('')}
            </div>

            <div id="tr-budget" class="adm-card">
              <h3>🎯 ወርሃዊ በጀት ዕቅድና ክትትል (${esc(month)})</h3>
              <form method="POST" action="/treasurer/budget?lang=${lang}" class="adm-form-row">
                <input class="adm-input" type="month" name="budget_month" value="${esc(month)}" required />
                <input class="adm-input" name="category" placeholder="የወጪ ምድብ *" required />
                <input class="adm-input" type="number" step="0.01" name="planned_amount" placeholder="በጀት (ETB) *" required />
                <button class="adm-btn-sm adm-btn-blue" style="height:36px;">አስቀምጥ</button>
              </form>
              ${budgets.map(b => `<div style="margin-top:8px;"><div style="display:flex;justify-content:space-between;font-size:0.84rem;"><strong>${esc(b.category)}</strong><span>${money(b.spent)}/${money(b.planned)} (${b.pct}%)</span></div><div class="adm-bar-bg"><div class="adm-bar-fill" style="width:${Math.min(b.pct, 100)}%;background:${b.pct >= 100 ? '#dc2626' : (b.pct >= 80 ? '#d97706' : '#15803d')};"></div></div></div>`).join('')}
            </div>
          </div>

          <div id="tr-pledge" class="adm-card">
            <h3>🤝 የአባላት ቃል ኪዳንና ክፍያ ክትትል (${pledges.length})</h3>
            <div class="adm-table-wrap"><table class="adm-table">
              <tr><th>ስም & ስልክ</th><th>ፕሮጀክት</th><th>ቃል</th><th>የተከፈለ</th><th>ቀሪ</th><th>ክፍያ ጨምር</th></tr>
              ${pledges.map(p => `
                <tr>
                  <td><strong>${esc(p.member_name)}</strong><br/><small>${esc(p.phone || '')}</small></td><td>${esc(p.campaign)}</td>
                  <td>${money(p.pledged_amount)}</td><td style="color:#15803d;font-weight:700;">${money(p.paid_amount)}</td>
                  <td style="color:#dc2626;font-weight:700;">${money(Math.max(0, Number(p.pledged_amount) - Number(p.paid_amount)))}</td>
                  <td><form method="POST" action="/pledges/pay/${p.id}?back=/treasurer&lang=${lang}" style="display:flex;gap:4px;margin:0;"><input type="number" step="0.01" name="add_paid" placeholder="+ETB" style="width:75px;padding:4px;margin:0;" required /><button class="adm-btn-sm adm-btn-green">+ ክፈል</button></form></td>
                </tr>`).join('')}
            </table></div>
          </div>

          <div class="adm-grid-2">
            <div id="tr-expreq" class="adm-card">
              <h3>💳 የወጪ ጥያቄዎች (${expReqs.length})</h3>
              <form method="POST" action="/expense-requests/create?back=/treasurer&lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="department" placeholder="ክፍል *" required />
                <input class="adm-input" name="purpose" placeholder="ምክንያት *" required />
                <input class="adm-input" type="number" step="0.01" name="amount" placeholder="ETB *" required />
                <button class="adm-btn-sm adm-btn-blue" style="height:36px;">+ ጠይቅ</button>
              </form>
              <table class="adm-table">
                <tr><th>ክፍል & ምክንያት</th><th>ETB</th><th>ሁኔታ / ውሳኔ</th></tr>
                ${expReqs.map(e => `<tr><td><strong>${esc(e.department)}</strong>: ${esc(e.purpose)}</td><td>${money(e.amount)}</td><td>${e.status === 'Pending' ? `<form method="POST" action="/expense-requests/decide/${e.id}?act=approve&back=/treasurer&lang=${lang}" style="display:inline;"><button class="adm-btn-sm adm-btn-green">✓</button></form> <form method="POST" action="/expense-requests/decide/${e.id}?act=reject&back=/treasurer&lang=${lang}" style="display:inline;"><button class="adm-btn-sm adm-btn-red">✕</button></form>` : `<span class="yaye-pill yaye-pill-blue">${esc(e.status)}</span>`}</td></tr>`).join('')}
              </table>
            </div>

            <div id="tr-charity" class="adm-card">
              <h3>❤️ የበጎ አድራጎት መርጃ መዝገብ (${charity.length})</h3>
              <form method="POST" action="/charity/add?back=/treasurer&lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="recipient_name" placeholder="ተረጂ *" required />
                <input class="adm-input" name="category" placeholder="ዓይነት (ሕክምና/ምግብ)" required />
                <input class="adm-input" type="number" step="0.01" name="amount" placeholder="ETB" value="0" />
                <button class="adm-btn-sm adm-btn-red" style="height:36px;">+ መዝግብ</button>
              </form>
              <table class="adm-table"><tr><th>ተረጂ</th><th>ዓይነት</th><th>ETB</th></tr>${charity.map(c => `<tr><td>${esc(c.recipient_name)}</td><td>${esc(c.category)}</td><td>${money(c.amount)}</td></tr>`).join('')}</table>
            </div>
          </div>

          <div class="adm-card">
            <h3>🎁 የኦንላይን ልዩ ስጦታዎች & 📒 የገቢና ወጪ መዝገብ</h3>
            <div class="adm-table-wrap"><table class="adm-table">
              <tr><th>ሰጪ</th><th>ዓላማ</th><th>ETB</th><th>ሁኔታ</th><th>እርምጃ</th></tr>
              ${gifts.map(g => `<tr><td>${esc(g.donor_name)}</td><td>${esc(g.purpose)}</td><td><strong>${money(g.amount)}</strong></td><td>${esc(g.status)}</td><td>${g.status !== 'Approved' ? `<form method="POST" action="/treasurer/approve-gift/${g.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-blue">✓ አጽድቅ</button></form>` : '✓'}</td></tr>`).join('')}
            </table></div>
            <div class="adm-table-wrap" style="margin-top:16px;"><table class="adm-table">
              <tr><th>ቀን</th><th>ዓይነት</th><th>ምድብ</th><th>መጠን</th><th>ኦዲት</th><th>ደረሰኝ</th></tr>
              ${records.map(r => `<tr><td>${esc(String(r.tx_date || '').slice(0, 10))}</td><td>${esc(r.tx_type)}</td><td>${esc(r.category)}</td><td><strong>${money(r.amount)}</strong></td><td>${r.flagged_by_auditor ? '🚩 Flagged' : (r.verified_by_auditor ? '✓ Verified' : 'Pending')}</td><td><a href="/finance/receipt/${r.id}" class="adm-btn-sm adm-btn-purple">🧾 Receipt</a></td></tr>`).join('')}
            </table></div>
          </div>`;
        res.send(renderLayout(req, { title: 'Treasurer Dashboard', body }));
    });

    app.post('/treasurer/record', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        const txType = req.body.tx_type === 'Expense' ? 'Expense' : 'Income';
        await q('INSERT INTO finance_records (tx_type, category, amount, payer_or_payee, reference_no, recorded_by) VALUES ($1,$2,$3,$4,$5,$6)', [txType, xss(req.body.category || ''), parseFloat(req.body.amount) || 0, xss(req.body.payer_or_payee || ''), xss(req.body.reference_no || ''), req.session.user.full_name]);
        res.redirect(`/treasurer?saved=1&lang=${lang}`);
    });
    app.post('/treasurer/budget', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q(`INSERT INTO monthly_budgets (budget_month, category, planned_amount, created_by) VALUES ($1,$2,$3,$4) ON CONFLICT (budget_month, category) DO UPDATE SET planned_amount = EXCLUDED.planned_amount`, [xss(req.body.budget_month || currentMonthStr()), xss(req.body.category || ''), parseFloat(req.body.planned_amount) || 0, req.session.user.full_name]);
        res.redirect(`/treasurer?saved=1&lang=${lang}`);
    });
    app.post('/treasurer/approve-gift/:id', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        const gift = await qOne('SELECT * FROM special_gifts WHERE id=$1', [req.params.id]);
        if (gift && gift.status !== 'Approved') {
            await q("UPDATE special_gifts SET status='Approved' WHERE id=$1", [gift.id]);
            await q("INSERT INTO finance_records (tx_type, category, amount, payer_or_payee, reference_no, recorded_by) VALUES ('Income',$1,$2,$3,$4,$5)", [gift.purpose, gift.amount, gift.donor_name, gift.transaction_ref, req.session.user.full_name]);
        }
        res.redirect(`/treasurer?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // DASHBOARD #4: AUDITOR (/auditor)
    // Integrated: Ledger Verify/Flag + Expense Requests Audit (#20) + Pledges/Fundraising Audit (#16, #17) + Charity Audit (#18)
    // =========================================================================
    app.get('/auditor', requireRole('auditor', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const records = await q('SELECT * FROM finance_records ORDER BY id DESC LIMIT 80');
        const offerings = await q('SELECT * FROM deacon_offerings ORDER BY id DESC LIMIT 20');
        const expReqs = await q('SELECT * FROM expense_requests ORDER BY id DESC LIMIT 20');
        const charity = await q('SELECT * FROM charity_aid ORDER BY id DESC LIMIT 20');
        const pledges = await q('SELECT * FROM member_pledges ORDER BY id DESC LIMIT 20');

        const body = `
          ${dashNav('auditor', lang, req.session.user)}
          <div class="adm-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <h2 style="margin:0;">🔍 የውስጥ ኦዲተር ዳሽቦርድ (Full Financial & Ministry Audit)</h2>
              <a href="/chairperson/monthly-report" class="adm-btn-sm adm-btn-purple">📄 ወርሃዊ ሪፖርት</a>
            </div>
            <div class="adm-table-wrap"><table class="adm-table">
              <tr><th>ቀን</th><th>ዓይነት & ምድብ</th><th>መጠን</th><th>ሁኔታ</th><th>እርምጃ</th></tr>
              ${records.map(r => `
                <tr style="${r.flagged_by_auditor ? 'background:#fef2f2;' : ''}">
                  <td>${esc(String(r.tx_date || '').slice(0, 10))}</td><td><strong>${esc(r.tx_type)}</strong> — ${esc(r.category)}</td><td><strong>${money(r.amount)}</strong></td>
                  <td>${r.flagged_by_auditor ? `<span class="yaye-pill yaye-pill-red">🚩 ${esc(r.auditor_note || '')}</span>` : (r.verified_by_auditor ? '<span class="yaye-pill yaye-pill-green">✓ Verified</span>' : '<span class="yaye-pill yaye-pill-gold">Pending</span>')}</td>
                  <td style="display:flex;gap:4px;flex-wrap:wrap;">
                    <form method="POST" action="/auditor/verify/${r.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-green">✓ Verify</button></form>
                    <form method="POST" action="/auditor/flag/${r.id}?lang=${lang}" style="display:flex;gap:4px;margin:0;"><input name="auditor_note" placeholder="ምክንያት..." style="width:100px;padding:3px;margin:0;" required /><button class="adm-btn-sm adm-btn-red">🚩 Flag</button></form>
                  </td>
                </tr>`).join('')}
            </table></div>
          </div>

          <div class="adm-grid-2">
            <div class="adm-card">
              <h3>💳 የጸደቁ የወጪ ጥያቄዎች ኦዲት</h3>
              <table class="adm-table"><tr><th>ክፍል</th><th>መጠን</th><th>ሁኔታ</th><th>አጽዳቂ</th></tr>${expReqs.map(e => `<tr><td>${esc(e.department)}</td><td>${money(e.amount)}</td><td>${esc(e.status)}</td><td>${esc(e.reviewed_by || '-')}</td></tr>`).join('')}</table>
            </div>
            <div class="adm-card">
              <h3>❤️ የበጎ አድራጎት ወጪ ኦዲት</h3>
              <table class="adm-table"><tr><th>ቀን</th><th>ዓይነት</th><th>መጠን</th><th>አጽዳቂ</th></tr>${charity.map(c => `<tr><td>${esc(String(c.aid_date || '').slice(0, 10))}</td><td>${esc(c.category)}</td><td>${money(c.amount)}</td><td>${esc(c.approved_by || '-')}</td></tr>`).join('')}</table>
            </div>
          </div>

          <div class="adm-grid-2">
            <div class="adm-card">
              <h3>🧺 የዲያቆናት መባ ቆጠራ ማመሳከሪያ</h3>
              <table class="adm-table"><tr><th>ቀን</th><th>ፕሮግራም</th><th>ድምር</th><th>ቆጣሪ</th></tr>${offerings.map(o => `<tr><td>${esc(String(o.service_date || '').slice(0, 10))}</td><td>${esc(o.service_type)}</td><td><strong>${money(Number(o.cash_amount) + Number(o.digital_amount))}</strong></td><td>${esc(o.counted_by)}</td></tr>`).join('')}</table>
            </div>
            <div class="adm-card">
              <h3>🤝 የቃል ኪዳን ክፍያ ኦዲት</h3>
              <table class="adm-table"><tr><th>ስም</th><th>ቃል</th><th>የተከፈለ</th></tr>${pledges.map(p => `<tr><td>${esc(p.member_name)}</td><td>${money(p.pledged_amount)}</td><td>${money(p.paid_amount)}</td></tr>`).join('')}</table>
            </div>
          </div>`;
        res.send(renderLayout(req, { title: 'Auditor Dashboard', body }));
    });

    app.post('/auditor/verify/:id', requireRole('auditor', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q("UPDATE finance_records SET verified_by_auditor=TRUE, flagged_by_auditor=FALSE, auditor_note='' WHERE id=$1", [req.params.id]);
        res.redirect(`/auditor?saved=1&lang=${lang}`);
    });
    app.post('/auditor/flag/:id', requireRole('auditor', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE finance_records SET flagged_by_auditor=TRUE, verified_by_auditor=FALSE, auditor_note=$1 WHERE id=$2', [xss(req.body.auditor_note || 'Flagged'), req.params.id]);
        res.redirect(`/auditor?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // DASHBOARD #5: DEACON (/deacon)
    // Integrated: Offering Counter + Attendance Analytics + QR Check-In (#22) + Charity Distribution (#18) + Volunteers (#10)
    // =========================================================================
    app.get('/deacon', requireRole('deacon', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const offerings = await q('SELECT * FROM deacon_offerings ORDER BY id DESC LIMIT 20');
        const attendance = await q('SELECT * FROM service_attendance ORDER BY id DESC LIMIT 12');
        const sessions = await q('SELECT * FROM checkin_sessions ORDER BY id DESC LIMIT 6');
        const checkLogs = await q('SELECT * FROM checkin_logs ORDER BY id DESC LIMIT 20');
        const charity = await q('SELECT * FROM charity_aid ORDER BY id DESC LIMIT 20');
        const host = `${req.protocol}://${req.get('host')}`;
        const attAsc = [...attendance].reverse();

        const body = `
          ${dashNav('deacon', lang, req.session.user)}
          <div class="adm-subnav">
            <a href="#dc-offer">🧺 መባ ቆጠራ</a>
            <a href="#dc-att">👥 ተሳታፊዎች</a>
            <a href="#dc-qr">📲 QR Check-In</a>
            <a href="#dc-charity">❤️ የድሆች መርጃ</a>
          </div>

          <div class="adm-grid-2">
            <div id="dc-offer" class="adm-card">
              <h3>🧺 የሳምንት መባ ቆጠራ</h3>
              <form method="POST" action="/deacon/offering?lang=${lang}">
                <select class="adm-input" name="service_type"><option value="እሁድ ጠዋት ዋና አምልኮ">እሁድ ጠዋት ዋና አምልኮ</option><option value="ረቡዕ ማታ ጸሎት">ረቡዕ ማታ ጸሎት</option><option value="ልዩ ጉባኤ">ልዩ ጉባኤ</option></select>
                <div class="adm-form-row">
                  <input class="adm-input" type="number" step="0.01" name="cash_amount" placeholder="ጥሬ ገንዘብ *" required />
                  <input class="adm-input" type="number" step="0.01" name="digital_amount" placeholder="ባንክ/ቴሌብር" value="0" />
                </div>
                <input class="adm-input" name="counted_by" placeholder="የቆጠሩት ዲያቆናት ስም *" required />
                <button class="adm-btn-sm adm-btn-green">+ መባውን መዝግብ</button>
              </form>
            </div>

            <div id="dc-att" class="adm-card">
              <h3>👥 የተሳታፊዎች ቆጠራ (Attendance)</h3>
              <form method="POST" action="/deacon/attendance?lang=${lang}">
                <select class="adm-input" name="service_type"><option value="እሁድ ጠዋት ዋና አምልኮ">እሁድ ጠዋት ዋና አምልኮ</option><option value="ረቡዕ ማታ ጸሎት">ረቡዕ ማታ ጸሎት</option></select>
                <div class="adm-form-row">
                  <input class="adm-input" type="number" name="adults" placeholder="አዋቂ *" required />
                  <input class="adm-input" type="number" name="youth" placeholder="ወጣት" value="0" />
                  <input class="adm-input" type="number" name="children" placeholder="ሕፃናት" value="0" />
                  <input class="adm-input" type="number" name="new_guests" placeholder="እንግዳ" value="0" />
                </div>
                <button class="adm-btn-sm adm-btn-blue">+ ተሳታፊ መዝግብ</button>
              </form>
            </div>
          </div>

          <div class="adm-card">
            <h3>📈 የተሳታፊዎች ዕድገት ግራፍ</h3>
            <canvas id="dcAttChart" height="110"></canvas>
            <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
            <script>
              new Chart(document.getElementById('dcAttChart'), { type:'line', data:{ labels:${JSON.stringify(attAsc.map(a => String(a.service_date || '').slice(0, 10)))}, datasets:[{label:'ጠቅላላ ተሳታፊ',data:${JSON.stringify(attAsc.map(a => a.total_count))},borderColor:'#1e3a8a',fill:true,backgroundColor:'rgba(30,58,138,0.12)'}] } });
            </script>
          </div>

          <div id="dc-qr" class="adm-card">
            <h3>📲 የአገልጋዮችና መዘምራን QR Check-In አስተዳደር</h3>
            <form method="POST" action="/qr-checkin/create?back=/deacon&lang=${lang}" class="adm-form-row">
              <input class="adm-input" name="title" placeholder="የፕሮግራሙ ስም (ለምሳሌ የቅዳሜ መዘምራን ልምምድ) *" required />
              <input class="adm-input" name="group_name" placeholder="ቡድን (መዘምራን / ዲያቆናት)" />
              <button class="adm-btn-sm adm-btn-purple" style="height:36px;">📲 QR ፍጠር</button>
            </form>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-top:12px;">
              ${sessions.map(s => {
                const url = `${host}/qr-checkin/scan/${encodeURIComponent(s.session_code)}`;
                return `<div style="border:1px solid rgba(148,163,184,0.35);border-radius:12px;padding:10px;text-align:center;">
                  <strong>${esc(s.title)}</strong><br/><small>${esc(s.group_name || '')}</small><br/>
                  <img src="/qr.png?d=${encodeURIComponent(url)}" style="width:105px;height:105px;margin:6px auto;display:block;background:#fff;padding:3px;border-radius:6px;" />
                  <a href="/qr-checkin/scan/${encodeURIComponent(s.session_code)}" class="adm-btn-sm adm-btn-green">Check-In ገጽ</a>
                </div>`;
              }).join('')}
            </div>
            ${checkLogs.length ? `<table class="adm-table"><tr><th>ኮድ</th><th>ስም</th><th>ስልክ</th><th>ዘርፍ</th></tr>${checkLogs.map(l => `<tr><td><code>${esc(l.session_code)}</code></td><td>${esc(l.attendee_name)}</td><td>${esc(l.phone || '-')}</td><td>${esc(l.role_tag || '-')}</td></tr>`).join('')}</table>` : ''}
          </div>

          <div id="dc-charity" class="adm-card">
            <h3>❤️ የበጎ አድራጎትና የድሆች መርጃ ስርጭት (Benevolence Fund)</h3>
            <form method="POST" action="/charity/add?back=/deacon&lang=${lang}" class="adm-form-row">
              <input class="adm-input" name="recipient_name" placeholder="የተረጂው ስም / ቤተሰብ *" required />
              <select class="adm-input" name="category"><option value="የምግብና አልባሳት">የምግብና አልባሳት</option><option value="የሕክምና እርዳታ">የሕክምና እርዳታ</option><option value="የትምህርት ድጋፍ">የትምህርት ድጋፍ</option></select>
              <input class="adm-input" type="number" step="0.01" name="amount" placeholder="ገንዘብ (ETB)" value="0" />
              <input class="adm-input" name="items_given" placeholder="በዓይነት (ዱቄት/ዘይት)" />
              <button class="adm-btn-sm adm-btn-red" style="height:36px;">+ መዝግብ</button>
            </form>
            <table class="adm-table"><tr><th>ቀን</th><th>ተረጂ</th><th>ዓይነት</th><th>ETB</th><th>በዓይነት</th></tr>${charity.map(c => `<tr><td>${esc(String(c.aid_date || '').slice(0, 10))}</td><td><strong>${esc(c.recipient_name)}</strong></td><td>${esc(c.category)}</td><td>${money(c.amount)}</td><td>${esc(c.items_given || '-')}</td></tr>`).join('')}</table>
          </div>`;
        res.send(renderLayout(req, { title: 'Deacon Dashboard', body }));
    });

    app.post('/deacon/offering', requireRole('deacon', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO deacon_offerings (service_type, cash_amount, digital_amount, counted_by) VALUES ($1,$2,$3,$4)', [xss(req.body.service_type || ''), parseFloat(req.body.cash_amount) || 0, parseFloat(req.body.digital_amount) || 0, xss(req.body.counted_by || '')]);
        res.redirect(`/deacon?saved=1&lang=${lang}`);
    });
    app.post('/deacon/attendance', requireRole('deacon', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        const a = parseInt(req.body.adults, 10) || 0, y = parseInt(req.body.youth, 10) || 0, c = parseInt(req.body.children, 10) || 0, g = parseInt(req.body.new_guests, 10) || 0;
        await q('INSERT INTO service_attendance (service_type, adults, youth, children, new_guests, total_count, recorded_by) VALUES ($1,$2,$3,$4,$5,$6,$7)', [xss(req.body.service_type || ''), a, y, c, g, a + y + c + g, req.session.user.full_name]);
        res.redirect(`/deacon?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // DASHBOARD #8 (STAFF): ELDERS (/elders)
    // Integrated: Pastoral Requests + Baptism Class 1–8 (#9) + Cell Groups & Reports (#7) +
    // Weekly Fasting Guide Editor (#5) + Testimonies Approval (#4) + Sermons (#1)
    // =========================================================================
    app.get('/elders', requireRole('elders', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const requests = await q('SELECT * FROM elders_requests ORDER BY id DESC LIMIT 40');
        const students = await q('SELECT * FROM baptism_classes ORDER BY id DESC LIMIT 40');
        const groups = await q('SELECT * FROM cell_groups ORDER BY id ASC');
        const reports = await q('SELECT * FROM cell_reports ORDER BY id DESC LIMIT 15');
        const fasting = await q('SELECT * FROM fasting_guides ORDER BY day_order ASC');
        const testimonies = await q('SELECT * FROM testimonies ORDER BY id DESC LIMIT 20');

        const body = `
          ${dashNav('elders', lang, req.session.user)}
          <div class="adm-subnav">
            <a href="#el-req">🙏 የጸሎት/ጉብኝት ክትትል</a>
            <a href="#el-bap">💧 የጥምቀት ትምህርት (1–8)</a>
            <a href="#el-cell">🏘️ ቀጠናዎች & ሪፖርት</a>
            <a href="#el-fast">🕊️ የጾምና ጸሎት መመሪያ</a>
            <a href="#el-test">🙌 ምስክርነቶች ማጽደቂያ</a>
          </div>

          <div id="el-req" class="adm-card">
            <h2>🙏 የሽማግሌዎች ዳሽቦርድ — የጸሎትና ጉብኝት ክትትል</h2>
            <div class="adm-table-wrap"><table class="adm-table">
              <tr><th>ጠያቂ</th><th>ጥያቄ</th><th>ኃላፊ ሽማግሌ & ሚስጥራዊ ማስታወሻ</th></tr>
              ${requests.map(r => `
                <tr>
                  <td><strong>${esc(r.requester_name)}</strong><br/><small>📞 ${esc(r.phone || '-')}</small><br/><span class="yaye-pill ${r.status === 'Completed' ? 'yaye-pill-green' : 'yaye-pill-gold'}">${esc(r.status)}</span></td>
                  <td><strong>${esc(r.request_type)}</strong><br/>${esc(r.details)}</td>
                  <td>
                    <form method="POST" action="/elders/update/${r.id}?lang=${lang}" style="margin:0;">
                      <input class="adm-input" name="assigned_elder" value="${esc(r.assigned_elder || '')}" placeholder="ኃላፊ ሽማግሌ..." style="padding:4px;" />
                      <textarea class="adm-input" name="elder_notes" rows="2" placeholder="ሚስጥራዊ ማስታወሻ..." style="padding:4px;">${esc(r.elder_notes || '')}</textarea>
                      <select name="status" style="width:auto;padding:3px;margin:0;"><option value="Open" ${r.status === 'Open' ? 'selected' : ''}>Open</option><option value="In Progress" ${r.status === 'In Progress' ? 'selected' : ''}>In Progress</option><option value="Completed" ${r.status === 'Completed' ? 'selected' : ''}>Completed</option></select>
                      <button class="adm-btn-sm adm-btn-green">Save</button>
                    </form>
                  </td>
                </tr>`).join('')}
            </table></div>
          </div>

          <div id="el-bap" class="adm-card">
            <h3>💧 የጥምቀትና አዲስ አማኞች ትምህርት ክትትል (Lessons 1–8)</h3>
            <div class="adm-table-wrap"><table class="adm-table">
              <tr><th>ተማሪ</th><th>ስልክ</th><th>ትምህርት (ከ8) & ሁኔታ አዘምን</th></tr>
              ${students.length ? students.map(s => `
                <tr>
                  <td><strong>${esc(s.student_name)}</strong></td><td>${esc(s.phone || '-')}</td>
                  <td>
                    <form method="POST" action="/baptism-class/progress/${s.id}?back=/elders&lang=${lang}" style="display:flex;gap:6px;flex-wrap:wrap;margin:0;">
                      <input type="number" name="lessons_done" value="${s.lessons_done}" min="0" max="8" style="width:58px;padding:4px;margin:0;" />
                      <select name="status" style="width:auto;padding:4px;margin:0;"><option value="In Class" ${s.status === 'In Class' ? 'selected' : ''}>In Class</option><option value="Ready" ${s.status === 'Ready' ? 'selected' : ''}>Ready</option><option value="Baptized" ${s.status === 'Baptized' ? 'selected' : ''}>Baptized</option></select>
                      <button class="adm-btn-sm adm-btn-green">Save</button>
                    </form>
                  </td>
                </tr>`).join('') : '<tr><td colspan="3">ተማሪ ገና አልተመዘገበም።</td></tr>'}
            </table></div>
          </div>

          <div id="el-cell" class="adm-grid-2">
            <div class="adm-card">
              <h3>🏘️ የቤት ህብረቶች (ቀጠና) አስተዳደር</h3>
              <form method="POST" action="/cell-groups/add?back=/elders&lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="group_name" placeholder="ቀጠና ስም *" required />
                <input class="adm-input" name="leader_name" placeholder="መሪ ስም *" required />
                <input class="adm-input" name="meeting_day" placeholder="ቀን (ሐሙስ 11:00)" />
                <input class="adm-input" name="location" placeholder="ሰፈር" />
                <button class="adm-btn-sm adm-btn-blue" style="height:36px;">+ ጨምር</button>
              </form>
              <table class="adm-table"><tr><th>ቀጠና</th><th>መሪ</th><th></th></tr>${groups.map(g => `<tr><td>${esc(g.group_name)}</td><td>${esc(g.leader_name)}</td><td><form method="POST" action="/cell-groups/delete/${g.id}?back=/elders&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('')}</table>
            </div>

            <div class="adm-card">
              <h3>📊 የቀጠና ሳምንታዊ ሪፖርቶች</h3>
              <table class="adm-table"><tr><th>ቀን</th><th>ቀጠና</th><th>ተሳታፊ</th><th>መባ</th></tr>${reports.map(r => `<tr><td>${esc(String(r.report_date || '').slice(0, 10))}</td><td>${esc(r.group_name)}</td><td>${r.attendance}</td><td>${money(r.offering)}</td></tr>`).join('')}</table>
            </div>
          </div>

          <div class="adm-grid-2">
            <div id="el-fast" class="adm-card">
              <h3>🕊️ የሳምንቱ የጾምና ጸሎት መመሪያ አዘምን</h3>
              <form method="POST" action="/fasting-guide/save?back=/elders&lang=${lang}">
                <select class="adm-input" name="day_name">${fasting.map(d => `<option value="${esc(d.day_name)}">${esc(d.day_name)}</option>`).join('')}</select>
                <input class="adm-input" name="theme" placeholder="የቀኑ የጸሎት ርዕስ *" required />
                <input class="adm-input" name="verse" placeholder="የመጽሐፍ ቅዱስ ጥቅስ *" required />
                <input class="adm-input" name="prayer_points" placeholder="ዝርዝር የጸሎት ነጥቦች *" required />
                <button class="adm-btn-sm adm-btn-purple">🕊️ አዘምን</button>
              </form>
            </div>

            <div id="el-test" class="adm-card">
              <h3>🙌 የምዕመናን ምስክርነቶች ማጽደቂያ (በDashboard #7 ይታያል)</h3>
              <table class="adm-table">
                <tr><th>ምስክርነት</th><th>ሁኔታ & እርምጃ</th></tr>
                ${testimonies.map(t => `
                  <tr>
                    <td><strong>${esc(t.title)}</strong> (${esc(t.author_name)})<br/><small>${esc(t.story)}</small></td>
                    <td style="display:flex;gap:4px;">
                      ${!t.is_approved ? `<form method="POST" action="/testimonies/approve/${t.id}?back=/elders&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-green">✓ አጽድቅ</button></form>` : '<span class="yaye-pill yaye-pill-green">✓</span>'}
                      <form method="POST" action="/testimonies/delete/${t.id}?back=/elders&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form>
                    </td>
                  </tr>`).join('')}
              </table>
            </div>
          </div>`;
        res.send(renderLayout(req, { title: 'Elders Dashboard', body }));
    });

    app.post('/elders/update/:id', requireRole('elders', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE elders_requests SET status=$1, assigned_elder=$2, elder_notes=$3 WHERE id=$4', [
            xss(req.body.status || 'Open'), xss(req.body.assigned_elder || ''), xss(req.body.elder_notes || ''), req.params.id
        ]);
        res.redirect(`/elders?saved=1&lang=${lang}`);
    });
};
