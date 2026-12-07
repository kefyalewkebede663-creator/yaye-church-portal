/**
 * staff-dashboards.js — Complete 15-Feature Admin & Leadership Suite
 * Covers all 6 Leadership Dashboards:
 *  #1 /chairperson — Overview, Charts, Flagged Audit Alerts, Budgets, Minutes, Assets, Bank Accounts, Password Reset, JSON Backup, Executive PDF Report
 *  #2 /secretary   — Live Member Search/Filter/Edit, Digital ID Cards, Assets, Meeting Minutes, Weekly Duty Roster, Telegram Broadcast, Phone Copier, Suggestion Reply, Milestones
 *  #3 /treasurer   — Income/Expense Ledger, Monthly Budgets vs Actual (80%/100% Warnings), Special Gifts Approval, Printable Receipts, Trend & Pie Charts, CSV Export
 *  #4 /auditor     — Independent Verification, Red-Flag Discrepancy Notes, Finance Charts, Deacon Offering Cross-Check
 *  #5 /deacon      — Offering Counter (Cash + Digital), Attendance Analytics (Adults/Youth/Children/New Guests) + Growth Chart
 *  #8 /elders      — Pastoral Care & Prayer Assignment, Private Follow-Up Notes, Status Workflow, New Member Follow-Up List
 * Plus: /finance/receipt/:id, /chairperson/monthly-report, /chairperson/backup.json, /weekly-roster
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
        .adm-form-row { display:grid; grid-template-columns:repeat(auto-fit, minmax(160px, 1fr)); gap:8px; align-items:end; }
        .adm-card { background:rgba(255,255,255,0.96); color:#0f172a; border:1px solid rgba(212,175,55,0.38); border-radius:16px; padding:18px; margin-bottom:18px; box-shadow:0 10px 24px rgba(0,0,0,0.14); }
        html.yaye-dark .adm-card { background:rgba(15,23,42,0.94); color:#f8fafc; }
        .adm-card h2, .adm-card h3 { margin-top:0; }
        .adm-alert-red { background:#fef2f2; color:#991b1b; border:1px solid #fca5a5; border-left:5px solid #dc2626; padding:12px 14px; border-radius:12px; margin-bottom:14px; }
        .adm-bar-bg { background:#e2e8f0; border-radius:999px; height:10px; overflow:hidden; margin-top:6px; }
        .adm-bar-fill { height:100%; border-radius:999px; transition:width 0.4s ease; }
        .adm-table-wrap { width:100%; overflow-x:auto; }
        .adm-table { width:100%; border-collapse:collapse; font-size:0.86rem; margin-top:10px; }
        .adm-table th, .adm-table td { padding:9px 10px; border-bottom:1px solid rgba(148,163,184,0.28); text-align:left; vertical-align:top; }
        .adm-table th { background:rgba(30,58,138,0.1); font-weight:800; white-space:nowrap; }
        .adm-btn-sm { padding:5px 10px; border-radius:8px; border:none; font-weight:700; font-size:0.76rem; cursor:pointer; color:#fff; text-decoration:none; display:inline-block; }
        .adm-btn-blue { background:#1e3a8a; }
        .adm-btn-green { background:#15803d; }
        .adm-btn-red { background:#dc2626; }
        .adm-btn-amber { background:#d97706; }
        .adm-btn-purple { background:#7c3aed; }
        .adm-input { width:100%; padding:8px 10px; border-radius:8px; border:1px solid #cbd5e1; font-size:0.88rem; margin-bottom:6px; box-sizing:border-box; }
      </style>
    `;

    const dashNav = (activeRole, lang, user) => {
        const links = [
            ['chairperson', '👑 Chairperson', `/chairperson?lang=${lang}`],
            ['secretary', '📝 Secretary', `/secretary?lang=${lang}`],
            ['treasurer', '💰 Treasurer', `/treasurer?lang=${lang}`],
            ['auditor', '🔍 Auditor', `/auditor?lang=${lang}`],
            ['deacon', '🧺 Deacon', `/deacon?lang=${lang}`],
            ['elders', '🙏 Elders', `/elders?lang=${lang}`]
        ];
        return `
          ${adminStyles}
          <div class="no-print" style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:14px;align-items:center;background:rgba(11,25,44,0.85);padding:10px 12px;border-radius:14px;border:1px solid rgba(212,175,55,0.45);">
            ${links.map(([r, lbl, href]) => `
              <a href="${href}" class="yaye-pill ${r === activeRole ? 'yaye-pill-gold' : 'yaye-pill-blue'}" style="text-decoration:none;">${lbl}</a>
            `).join('')}
            <a href="/weekly-roster" class="yaye-pill yaye-pill-green" style="text-decoration:none;">📅 Roster</a>
            <span style="margin-left:auto;color:#fde68a;font-size:0.78rem;font-weight:700;">👤 ${esc(user ? user.full_name : '')}</span>
            <a href="/logout?lang=${lang}" class="yaye-pill yaye-pill-red" style="text-decoration:none;">🚪 Logout</a>
          </div>
        `;
    };

    // Helper: fetch monthly finance trend & category breakdown for Chart.js (Feature #8)
    async function getFinanceAnalytics() {
        const monthlyRows = await q(`
            SELECT TO_CHAR(tx_date, 'YYYY-MM') AS ym,
                   COALESCE(SUM(CASE WHEN tx_type='Income' THEN amount ELSE 0 END), 0) AS inc,
                   COALESCE(SUM(CASE WHEN tx_type='Expense' THEN amount ELSE 0 END), 0) AS exp
            FROM finance_records
            GROUP BY ym
            ORDER BY ym DESC
            LIMIT 6
        `);
        monthlyRows.reverse();

        const catRows = await q(`
            SELECT category, COALESCE(SUM(amount), 0) AS total
            FROM finance_records
            WHERE tx_type='Income'
            GROUP BY category
            ORDER BY total DESC
            LIMIT 6
        `);
        return { monthlyRows, catRows };
    }

    // Helper: compute monthly budget vs actual (Feature #5)
    async function getBudgetComparison(month) {
        const budgets = await q('SELECT * FROM monthly_budgets WHERE budget_month=$1 ORDER BY category ASC', [month]);
        const actuals = await q(`
            SELECT LOWER(TRIM(category)) AS cat_key, COALESCE(SUM(amount), 0) AS spent
            FROM finance_records
            WHERE tx_type='Expense' AND TO_CHAR(tx_date, 'YYYY-MM') = $1
            GROUP BY cat_key
        `, [month]);
        const spentMap = {};
        for (const a of actuals) spentMap[a.cat_key] = Number(a.spent || 0);

        return budgets.map(b => {
            const spent = spentMap[String(b.category || '').trim().toLowerCase()] || 0;
            const planned = Number(b.planned_amount || 0);
            const pct = planned > 0 ? Math.round((spent / planned) * 100) : 0;
            return { ...b, planned, spent, pct };
        });
    }

    // =========================================================================
    // FEATURE #6: OFFICIAL PRINTABLE DONATION RECEIPT (/finance/receipt/:id)
    // =========================================================================
    app.get('/finance/receipt/:id', requireRole('treasurer', 'auditor', 'chairperson'), async (req, res) => {
        await ready;
        const rec = await qOne('SELECT * FROM finance_records WHERE id=$1', [req.params.id]);
        if (!rec) return res.status(404).send('Receipt not found');
        const receiptNo = `YAYE-RCP-${String(rec.id).padStart(5, '0')}`;
        const qrData = `Yaye Local Church | ${receiptNo} | ${rec.payer_or_payee || 'Member'} | ${rec.amount} ETB | ${String(rec.tx_date || '').slice(0, 10)}`;

        res.send(`<!DOCTYPE html>
<html lang="am">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Receipt ${receiptNo}</title>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;700;800&display=swap" rel="stylesheet">
  <style>
    body { font-family:'Noto Sans Ethiopic',sans-serif; background:#f1f5f9; padding:20px; color:#0f172a; }
    .rcp { max-width:660px; margin:0 auto; background:#fff; border:3px double #1e3a8a; border-radius:14px; padding:26px; box-shadow:0 12px 30px rgba(0,0,0,0.12); }
    .rcp-head { display:flex; align-items:center; justify-content:space-between; border-bottom:2px solid #d4af37; padding-bottom:14px; margin-bottom:18px; gap:12px; }
    .rcp-row { display:flex; justify-content:space-between; padding:8px 0; border-bottom:1px dashed #cbd5e1; font-size:0.95rem; }
    .rcp-amt { background:#eff6ff; border:2px solid #1e3a8a; border-radius:10px; padding:12px 16px; margin:16px 0; display:flex; justify-content:space-between; font-size:1.15rem; font-weight:800; color:#1e3a8a; }
    @media print { .no-print { display:none !important; } body { background:#fff; padding:0; } .rcp { box-shadow:none; } }
  </style>
</head>
<body>
  <div class="rcp">
    <div class="rcp-head">
      <div style="display:flex;align-items:center;gap:12px;">
        <img src="/logo.png" alt="Logo" style="width:60px;height:60px;border-radius:50%;border:2px solid #d4af37;object-fit:cover;" onerror="this.style.display='none'" />
        <div>
          <div style="font-weight:800;font-size:1.05rem;color:#0b192c;">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ</div>
          <div style="font-size:0.8rem;color:#b45309;font-weight:700;">OFFICIAL CHURCH CASH / DONATION RECEIPT • ኦፊሴላዊ የገቢ ደረሰኝ</div>
        </div>
      </div>
      <div style="text-align:right;">
        <div style="font-weight:800;color:#1e3a8a;">${esc(receiptNo)}</div>
        <div style="font-size:0.8rem;color:#475569;">ቀን: ${esc(String(rec.tx_date || '').slice(0, 10))}</div>
      </div>
    </div>

    <div class="rcp-row"><span>ከፋይ / ሰጪ (Received From):</span><strong>${esc(rec.payer_or_payee || 'የቤተክርስቲያን አባል')}</strong></div>
    <div class="rcp-row"><span>የገቢ ምድብ (Category):</span><strong>${esc(rec.category)}</strong></div>
    <div class="rcp-row"><span>የባንክ/ደረሰኝ ማጣቀሻ (Reference):</span><strong>${esc(rec.reference_no || '-')}</strong></div>
    <div class="rcp-row"><span>የመዘገበው (Recorded By):</span><strong>${esc(rec.recorded_by || 'Treasurer')}</strong></div>
    <div class="rcp-row"><span>የኦዲት ሁኔታ (Audit Status):</span><strong>${rec.verified_by_auditor ? '✓ Verified by Auditor' : 'Recorded'}</strong></div>

    <div class="rcp-amt">
      <span>ጠቅላላ የተከፈለ መጠን (Amount Paid):</span>
      <span>${money(rec.amount)} ETB</span>
    </div>

    <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:22px;flex-wrap:wrap;gap:14px;">
      <div>
        <img src="/qr.png?d=${encodeURIComponent(qrData)}" alt="QR" style="width:90px;height:90px;border:1px solid #cbd5e1;padding:3px;border-radius:8px;" />
        <div style="font-size:0.72rem;color:#475569;">QR Verified Official Receipt</div>
      </div>
      <div style="text-align:center;">
        _________________________<br/>
        <strong>የገንዘብ ያዥ ፊርማና ማህተም</strong>
      </div>
    </div>
  </div>
  <div class="no-print" style="text-align:center;margin-top:16px;">
    <button onclick="window.print()" style="background:#15803d;color:#fff;border:none;padding:10px 22px;border-radius:999px;font-weight:800;cursor:pointer;">🖨️ ደረሰኙን አትም (Print / Save PDF)</button>
    <div style="margin-top:10px;"><a href="/treasurer">&larr; ወደ ገንዘብ ያዥ ዳሽቦርድ ተመለስ</a></div>
  </div>
</body>
</html>`);
    });

    // =========================================================================
    // FEATURE #4: ONE-CLICK FULL JSON DATABASE BACKUP (/chairperson/backup.json)
    // =========================================================================
    app.get('/chairperson/backup.json', requireRole('chairperson'), async (req, res) => {
        await ready;
        const backup = {
            exported_at: new Date().toISOString(),
            church: 'Ethiopia Misgana Evangelical Church - Yaye Local Church',
            members: await q('SELECT * FROM members ORDER BY id ASC'),
            finance_records: await q('SELECT * FROM finance_records ORDER BY id ASC'),
            deacon_offerings: await q('SELECT * FROM deacon_offerings ORDER BY id ASC'),
            special_gifts: await q('SELECT * FROM special_gifts ORDER BY id ASC'),
            suggestions: await q('SELECT * FROM suggestions ORDER BY id ASC'),
            elders_requests: await q('SELECT * FROM elders_requests ORDER BY id ASC'),
            announcements: await q('SELECT * FROM announcements ORDER BY id ASC'),
            bank_accounts: await q('SELECT * FROM bank_accounts ORDER BY id ASC'),
            church_assets: await q('SELECT * FROM church_assets ORDER BY id ASC'),
            meeting_minutes: await q('SELECT * FROM meeting_minutes ORDER BY id ASC'),
            monthly_budgets: await q('SELECT * FROM monthly_budgets ORDER BY id ASC'),
            service_attendance: await q('SELECT * FROM service_attendance ORDER BY id ASC'),
            duty_rosters: await q('SELECT * FROM duty_rosters ORDER BY id ASC'),
            activity_logs: await q('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 200')
        };
        await logActivity(req, 'FULL_BACKUP', 'Downloaded complete JSON database backup');
        const fname = `yaye-church-backup-${new Date().toISOString().slice(0, 10)}.json`;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${fname}"`);
        res.send(JSON.stringify(backup, null, 2));
    });

    // =========================================================================
    // FEATURE #15: EXECUTIVE MONTHLY PRINT/PDF REPORT (/chairperson/monthly-report)
    // =========================================================================
    app.get('/chairperson/monthly-report', requireRole('chairperson', 'auditor', 'secretary'), async (req, res) => {
        await ready;
        const month = /^\d{4}-\d{2}$/.test(String(req.query.month || '')) ? String(req.query.month) : currentMonthStr();

        const totalMembers = (await qOne('SELECT COUNT(*)::int AS c FROM members'))?.c || 0;
        const newMembers = (await qOne("SELECT COUNT(*)::int AS c FROM members WHERE TO_CHAR(created_at,'YYYY-MM')=$1", [month]))?.c || 0;
        const mInc = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Income' AND TO_CHAR(tx_date,'YYYY-MM')=$1", [month]))?.s || 0);
        const mExp = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Expense' AND TO_CHAR(tx_date,'YYYY-MM')=$1", [month]))?.s || 0);
        const mOffer = Number((await qOne("SELECT COALESCE(SUM(cash_amount + digital_amount),0) AS s FROM deacon_offerings WHERE TO_CHAR(service_date,'YYYY-MM')=$1", [month]))?.s || 0);
        const avgAtt = Math.round(Number((await qOne("SELECT COALESCE(AVG(total_count),0) AS a FROM service_attendance WHERE TO_CHAR(service_date,'YYYY-MM')=$1", [month]))?.a || 0));
        const flagged = await q("SELECT * FROM finance_records WHERE flagged_by_auditor=TRUE ORDER BY id DESC LIMIT 10");
        const minutes = await q("SELECT * FROM meeting_minutes WHERE TO_CHAR(meeting_date,'YYYY-MM')=$1 ORDER BY id DESC LIMIT 10", [month]);
        const budgets = await getBudgetComparison(month);

        res.send(`<!DOCTYPE html>
<html lang="am">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Executive Monthly Report — ${month}</title>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;700;800&display=swap" rel="stylesheet">
  <style>
    body { font-family:'Noto Sans Ethiopic',sans-serif; background:#f1f5f9; padding:20px; color:#0f172a; }
    .rpt { max-width:840px; margin:0 auto; background:#fff; padding:28px; border-radius:14px; border:2px solid #1e3a8a; box-shadow:0 12px 30px rgba(0,0,0,0.1); }
    .kpi-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:12px; margin:18px 0; }
    .kpi { border:1px solid #cbd5e1; border-top:4px solid #d4af37; border-radius:10px; padding:12px; text-align:center; }
    .kpi b { font-size:1.3rem; color:#1e3a8a; display:block; }
    table { width:100%; border-collapse:collapse; font-size:0.88rem; margin:10px 0 18px; }
    th, td { border:1px solid #cbd5e1; padding:8px; text-align:left; }
    th { background:#eff6ff; }
    @media print { .no-print { display:none !important; } body { background:#fff; padding:0; } .rpt { border:none; box-shadow:none; } }
  </style>
</head>
<body>
  <form method="GET" action="/chairperson/monthly-report" class="no-print" style="max-width:840px;margin:0 auto 14px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
    <label style="font-weight:700;">ወር ይምረጡ:</label>
    <input type="month" name="month" value="${esc(month)}" style="padding:8px;border-radius:8px;border:1px solid #cbd5e1;" />
    <button type="submit" style="background:#1e3a8a;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:700;">ሪፖርት አሳይ</button>
    <button type="button" onclick="window.print()" style="background:#15803d;color:#fff;border:none;padding:8px 16px;border-radius:8px;font-weight:700;">🖨️ Print / Save PDF</button>
    <a href="/chairperson" style="margin-left:auto;font-weight:700;color:#1e3a8a;">&larr; ዳሽቦርድ</a>
  </form>

  <div class="rpt">
    <div style="text-align:center;border-bottom:2px solid #d4af37;padding-bottom:12px;">
      <img src="/logo.png" alt="Logo" style="width:62px;height:62px;border-radius:50%;border:2px solid #d4af37;" onerror="this.style.display='none'" />
      <h2 style="margin:6px 0 2px;color:#0b192c;">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ</h2>
      <div style="color:#b45309;font-weight:700;">ወርሃዊ የአመራር ማጠቃለያ ሪፖርት (Executive Monthly Report) — ${esc(month)}</div>
    </div>

    <div class="kpi-grid">
      <div class="kpi"><b>${totalMembers}</b><span>ጠቅላላ አባላት (+${newMembers} አዲስ)</span></div>
      <div class="kpi"><b>${money(mInc)}</b><span>የወሩ ገቢ (ETB)</span></div>
      <div class="kpi"><b>${money(mExp)}</b><span>የወሩ ወጪ (ETB)</span></div>
      <div class="kpi"><b>${money(mInc - mExp)}</b><span>የወሩ ቀሪ (ETB)</span></div>
      <div class="kpi"><b>${money(mOffer)}</b><span>የዲያቆናት መባ (ETB)</span></div>
      <div class="kpi"><b>${avgAtt}</b><span>አማካይ የእሁድ ተሳታፊ</span></div>
    </div>

    <h3>1. የወርሃዊ በጀት አፈጻጸም (Budget vs Actual)</h3>
    <table>
      <tr><th>ምድብ</th><th>የተያዘ በጀት</th><th>የወጣ ወጪ</th><th>አፈጻጸም (%)</th></tr>
      ${budgets.length ? budgets.map(b => `<tr><td>${esc(b.category)}</td><td>${money(b.planned)}</td><td>${money(b.spent)}</td><td><strong>${b.pct}%</strong></td></tr>`).join('') : '<tr><td colspan="4">ለዚህ ወር የተመዘገበ በጀት የለም።</td></tr>'}
    </table>

    <h3>2. የኦዲተር ትኩረት የሚሹ ግኝቶች (Flagged Audit Items)</h3>
    <table>
      <tr><th>ቀን</th><th>ምድብ</th><th>መጠን</th><th>የኦዲተር ማስታወሻ</th></tr>
      ${flagged.length ? flagged.map(f => `<tr><td>${esc(String(f.tx_date || '').slice(0, 10))}</td><td>${esc(f.category)}</td><td>${money(f.amount)}</td><td style="color:#b91c1c;">${esc(f.auditor_note || 'Review required')}</td></tr>`).join('') : '<tr><td colspan="4">ምንም ቀይ ባንዲራ የተደረገበት የሂሳብ ግኝት የለም።</td></tr>'}
    </table>

    <h3>3. የወሩ ዋና የኮሚቴ ውሳኔዎች (Meeting Minutes)</h3>
    <table>
      <tr><th>ቀን</th><th>ኮሚቴ</th><th>ርዕስ እና ውሳኔ</th><th>ሁኔታ</th></tr>
      ${minutes.length ? minutes.map(m => `<tr><td>${esc(String(m.meeting_date || '').slice(0, 10))}</td><td>${esc(m.committee)}</td><td><strong>${esc(m.title)}</strong>: ${esc(m.decisions)}</td><td>${esc(m.status)}</td></tr>`).join('') : '<tr><td colspan="4">ለዚህ ወር የተመዘገበ ቃለ-ጉባኤ የለም።</td></tr>'}
    </table>

    <div style="display:flex;justify-content:space-around;margin-top:34px;text-align:center;">
      <div>_______________________<br/><strong>ሊቀመንበር</strong></div>
      <div>_______________________<br/><strong>ጸሐፊ</strong></div>
      <div>_______________________<br/><strong>ገንዘብ ያዥ</strong></div>
    </div>
  </div>
</body>
</html>`);
    });

    // =========================================================================
    // FEATURE #10 (PUBLIC VIEW): WEEKLY DUTY & SERVICE ROSTER (/weekly-roster)
    // =========================================================================
    app.get('/weekly-roster', async (req, res) => {
        const lang = getLang(req);
        await ready;
        const rosters = await q('SELECT * FROM duty_rosters ORDER BY id DESC LIMIT 12');
        const body = `
          ${adminStyles}
          <div class="adm-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <h2 style="margin:0;">📅 የሳምንቱ የአገልጋዮች ተረኛ ሰንጠረዥ (Weekly Duty Roster)</h2>
              <a href="/?lang=${lang}" class="yaye-pill yaye-pill-blue" style="text-decoration:none;">&larr; ዋና ገጽ</a>
            </div>
            <div class="adm-table-wrap">
              <table class="adm-table">
                <tr><th>ቀን</th><th>ፕሮግራም</th><th>መድረክ መሪ</th><th>ሰባኪ</th><th>መዘምራን</th><th>ድምፅ</th><th>ዲያቆናት/አስተናጋጅ</th></tr>
                ${rosters.length ? rosters.map(r => `
                  <tr>
                    <td><strong>${esc(r.service_date)}</strong></td>
                    <td>${esc(r.service_type)}</td>
                    <td>${esc(r.worship_leader || '-')}</td>
                    <td>${esc(r.preacher || '-')}</td>
                    <td>${esc(r.choir_group || '-')}</td>
                    <td>${esc(r.sound_tech || '-')}</td>
                    <td>${esc(r.ushers || '-')}</td>
                  </tr>`).join('') : '<tr><td colspan="7">እስካሁን የተመዘገበ የተረኛ ሰንጠረዥ የለም።</td></tr>'}
              </table>
            </div>
          </div>
        `;
        res.send(renderLayout(req, { title: 'Weekly Duty Roster', body }));
    });

    // =========================================================================
    // #1 CHAIRPERSON DASHBOARD (/chairperson)
    // =========================================================================
    app.get('/chairperson', requireRole('chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const month = currentMonthStr();
        const mCount = (await qOne('SELECT COUNT(*)::int AS c FROM members'))?.c || 0;
        const inc = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Income'"))?.s || 0);
        const exp = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Expense'"))?.s || 0);
        const giftsPending = (await qOne("SELECT COUNT(*)::int AS c FROM special_gifts WHERE status='Pending'"))?.c || 0;
        const openPrayers = (await qOne("SELECT COUNT(*)::int AS c FROM elders_requests WHERE status='Open'"))?.c || 0;
        const flagged = await q('SELECT * FROM finance_records WHERE flagged_by_auditor=TRUE ORDER BY id DESC LIMIT 10');
        const banks = await q('SELECT * FROM bank_accounts ORDER BY id ASC');
        const logs = await q('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 15');
        const minutes = await q('SELECT * FROM meeting_minutes ORDER BY id DESC LIMIT 10');
        const assets = await q('SELECT * FROM church_assets ORDER BY id DESC LIMIT 15');
        const budgets = await getBudgetComparison(month);
        const { monthlyRows, catRows } = await getFinanceAnalytics();

        const flaggedBanner = flagged.length ? `
          <div class="adm-alert-red">
            <strong>🚩 የኦዲተር ማስጠንቀቂያ (${flagged.length} ግኝቶች):</strong>
            <ul style="margin:6px 0 0;padding-left:18px;">
              ${flagged.map(f => `<li><strong>#${f.id}</strong> (${esc(f.category)} — ${money(f.amount)} ETB): ${esc(f.auditor_note || 'ማጣራት ያስፈልጋል')}</li>`).join('')}
            </ul>
          </div>
        ` : '';

        const body = `
          ${dashNav('chairperson', lang, req.session.user)}
          ${flaggedBanner}

          <div class="yaye-stats-row">
            <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${mCount}">${mCount}</div><div class="yaye-stat-lbl">ጠቅላላ አባላት</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(inc - exp)}</div><div class="yaye-stat-lbl">ቀሪ ሂሳብ (ETB)</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${giftsPending}">${giftsPending}</div><div class="yaye-stat-lbl">ያልጸደቁ ስጦታዎች</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${openPrayers}">${openPrayers}</div><div class="yaye-stat-lbl">ክፍት የጸሎት ጥያቄ</div></div>
          </div>

          <div class="adm-card">
            <h2>👑 የቤተክርስቲያን ሊቀመንበር ዳሽቦርድ (Executive Command Center)</h2>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">
              <a href="/chairperson/monthly-report" class="adm-btn-sm adm-btn-purple">📄 ወርሃዊ PDF ሪፖርት</a>
              <a href="/chairperson/backup.json" class="adm-btn-sm adm-btn-green">💾 ሙሉ ባክአፕ (JSON Backup)</a>
              <a href="/export/members.csv" class="adm-btn-sm adm-btn-blue">📥 የአባላት Excel</a>
              <a href="/export/finance.csv" class="adm-btn-sm adm-btn-blue">📥 የሂሳብ Excel</a>
              <a href="/certificate" class="adm-btn-sm adm-btn-amber">📜 ሰርተፊኬት አዘጋጅ</a>
            </div>

            <div class="adm-grid-2">
              <div>
                <h4 style="margin:0 0 6px;">📊 የየወሩ የገቢና ወጪ ንጽጽር (Monthly Trend)</h4>
                <canvas id="chairTrendChart" height="170"></canvas>
              </div>
              <div>
                <h4 style="margin:0 0 6px;">🥧 የገቢ ምድቦች ድርሻ (Income Categories)</h4>
                <canvas id="chairPieChart" height="170"></canvas>
              </div>
            </div>
            <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
            <script>
              new Chart(document.getElementById('chairTrendChart'), {
                type: 'bar',
                data: {
                  labels: ${JSON.stringify(monthlyRows.map(r => r.ym))},
                  datasets: [
                    { label: 'ገቢ (Income)', data: ${JSON.stringify(monthlyRows.map(r => Number(r.inc)))}, backgroundColor: '#15803d', borderRadius: 6 },
                    { label: 'ወጪ (Expense)', data: ${JSON.stringify(monthlyRows.map(r => Number(r.exp)))}, backgroundColor: '#dc2626', borderRadius: 6 }
                  ]
                }
              });
              new Chart(document.getElementById('chairPieChart'), {
                type: 'doughnut',
                data: {
                  labels: ${JSON.stringify(catRows.length ? catRows.map(c => c.category) : ['No Data'])},
                  datasets: [{ data: ${JSON.stringify(catRows.length ? catRows.map(c => Number(c.total)) : [1])}, backgroundColor: ['#1e3a8a','#15803d','#d97706','#7c3aed','#e11d48','#0284c7'] }]
                }
              });
            </script>
          </div>

          <div class="adm-card">
            <h3>🎯 የዚህ ወር (${esc(month)}) የበጀት አፈጻጸም (Budget vs Actual)</h3>
            ${budgets.length ? budgets.map(b => {
                const color = b.pct >= 100 ? '#dc2626' : (b.pct >= 80 ? '#d97706' : '#15803d');
                const pill = b.pct >= 100 ? 'yaye-pill-red' : (b.pct >= 80 ? 'yaye-pill-gold' : 'yaye-pill-green');
                return `
                  <div style="margin-bottom:12px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.88rem;">
                      <strong>${esc(b.category)}</strong>
                      <span>${money(b.spent)} / ${money(b.planned)} ETB <span class="yaye-pill ${pill}">${b.pct}%</span></span>
                    </div>
                    <div class="adm-bar-bg"><div class="adm-bar-fill" style="width:${Math.min(b.pct, 100)}%;background:${color};"></div></div>
                  </div>`;
            }).join('') : '<p style="font-size:0.88rem;">ገንዘብ ያዡ ወይም እርስዎ በጀት ሲመድቡ የወጪ ቁጥጥር እዚህ ይታያል።</p>'}
          </div>

          <div class="adm-grid-2">
            <div class="adm-card">
              <h3>📝 የአመራር ስብሰባ ቃለ-ጉባኤ (Meeting Minutes)</h3>
              <form method="POST" action="/admin/add-minute?from=chairperson&lang=${lang}">
                <input class="adm-input" name="title" placeholder="የስብሰባው ርዕስ *" required />
                <div class="adm-form-row">
                  <input class="adm-input" name="committee" placeholder="ኮሚቴ (ለምሳሌ ዋና ቦርድ)" value="የአጥቢያ ቦርድ" />
                  <input class="adm-input" name="action_owner" placeholder="ፈጻሚ አካል" />
                </div>
                <textarea class="adm-input" name="decisions" rows="2" placeholder="ዋና ውሳኔዎች *" required></textarea>
                <button type="submit" class="adm-btn-sm adm-btn-blue">+ ቃለ-ጉባኤ መዝግብ</button>
              </form>
              <div class="adm-table-wrap">
                <table class="adm-table">
                  <tr><th>ቀን</th><th>ርዕስና ውሳኔ</th><th>ሁኔታ</th></tr>
                  ${minutes.map(m => `
                    <tr>
                      <td>${esc(String(m.meeting_date || '').slice(0, 10))}</td>
                      <td><strong>${esc(m.title)}</strong><br/><small>${esc(m.decisions)}</small></td>
                      <td>
                        <form method="POST" action="/admin/toggle-minute/${m.id}?from=chairperson&lang=${lang}" style="margin:0;">
                          <button type="submit" class="adm-btn-sm ${m.status === 'Completed' ? 'adm-btn-green' : 'adm-btn-amber'}">${esc(m.status)}</button>
                        </form>
                      </td>
                    </tr>`).join('')}
                </table>
              </div>
            </div>

            <div class="adm-card">
              <h3>🏛️ የቤተክርስቲያን ንብረት መዝገብ (Assets)</h3>
              <form method="POST" action="/admin/add-asset?from=chairperson&lang=${lang}">
                <div class="adm-form-row">
                  <input class="adm-input" name="item_name" placeholder="የንብረቱ ስም (ለምሳሌ ድምፅ ማጉያ) *" required />
                  <input class="adm-input" name="asset_code" placeholder="ኮድ (YAYE-EQ-01)" />
                </div>
                <div class="adm-form-row">
                  <input class="adm-input" type="number" name="quantity" value="1" min="1" placeholder="ብዛት" />
                  <select class="adm-input" name="condition">
                    <option value="Good">ጥሩ ሁኔታ (Good)</option>
                    <option value="Needs Repair">ጥገና ይፈልጋል (Needs Repair)</option>
                    <option value="Damaged">የተበላሸ (Damaged)</option>
                  </select>
                  <input class="adm-input" name="assigned_to" placeholder="ተረካቢ ክፍል/ሰው" />
                </div>
                <button type="submit" class="adm-btn-sm adm-btn-green">+ ንብረት መዝግብ</button>
              </form>
              <div class="adm-table-wrap">
                <table class="adm-table">
                  <tr><th>ንብረት</th><th>ብዛት</th><th>ሁኔታ</th><th>ተረካቢ</th></tr>
                  ${assets.map(a => `
                    <tr>
                      <td><strong>${esc(a.item_name)}</strong> <small>${esc(a.asset_code || '')}</small></td>
                      <td>${a.quantity}</td>
                      <td><span class="yaye-pill ${a.condition === 'Good' ? 'yaye-pill-green' : 'yaye-pill-red'}">${esc(a.condition)}</span></td>
                      <td>${esc(a.assigned_to || '-')}</td>
                    </tr>`).join('')}
                </table>
              </div>
            </div>
          </div>

          <div class="adm-grid-2">
            <div class="adm-card">
              <h3>🏦 የባንክና ቴሌብር አካውንቶች</h3>
              <form method="POST" action="/chairperson/add-bank?lang=${lang}" class="adm-form-row">
                <input class="adm-input" name="bank_name" placeholder="ባንክ (CBE / Telebirr)" required />
                <input class="adm-input" name="account_name" placeholder="የአካውንት ስም" required />
                <input class="adm-input" name="account_number" placeholder="ቁጥር" required />
                <button type="submit" class="adm-btn-sm adm-btn-blue">+ ጨምር</button>
              </form>
              <div class="adm-table-wrap">
                <table class="adm-table">
                  <tr><th>ባንክ</th><th>ስም</th><th>ቁጥር</th><th></th></tr>
                  ${banks.map(b => `
                    <tr>
                      <td>${esc(b.bank_name)}</td><td>${esc(b.account_name)}</td><td><code>${esc(b.account_number)}</code></td>
                      <td><form method="POST" action="/chairperson/delete-bank/${b.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">አጥፋ</button></form></td>
                    </tr>`).join('')}
                </table>
              </div>
            </div>

            <div class="adm-card">
              <h3>🔐 የመሪዎች ፓስወርድ መቀየሪያ</h3>
              <form method="POST" action="/chairperson/reset-password?lang=${lang}">
                <select class="adm-input" name="target_role">
                  <option value="chairperson">Chairperson (ሊቀመንበር)</option>
                  <option value="secretary">Secretary (ጸሐፊ)</option>
                  <option value="treasurer">Treasurer (ገንዘብ ያዥ)</option>
                  <option value="auditor">Auditor (ኦዲተር)</option>
                  <option value="deacon">Deacon (ዲያቆን)</option>
                  <option value="elders">Elders (ሽማግሌዎች)</option>
                </select>
                <input class="adm-input" name="new_username" placeholder="አዲስ Username (Optional)" />
                <input class="adm-input" type="password" name="new_password" placeholder="አዲስ ፓስወርድ *" required />
                <button type="submit" class="adm-btn-sm adm-btn-green">ፓስወርድ ቀይር</button>
              </form>
            </div>
          </div>

          <div class="adm-card">
            <h3>📋 የቅርብ ጊዜ እንቅስቃሴዎች (Activity Audit Logs)</h3>
            <div class="adm-table-wrap">
              <table class="adm-table">
                <tr><th>መሪ</th><th>ተግባር</th><th>ዝርዝር</th></tr>
                ${logs.map(l => `<tr><td>${esc(l.actor_name)}</td><td><span class="yaye-pill yaye-pill-blue">${esc(l.action)}</span></td><td>${esc(l.details)}</td></tr>`).join('')}
              </table>
            </div>
          </div>
        `;
        res.send(renderLayout(req, { title: 'Chairperson Dashboard', body }));
    });

    app.post('/chairperson/add-bank', requireRole('chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO bank_accounts (bank_name, account_name, account_number) VALUES ($1,$2,$3)', [
            xss(req.body.bank_name || ''), xss(req.body.account_name || ''), xss(req.body.account_number || '')
        ]);
        await logActivity(req, 'ADD_BANK', req.body.bank_name);
        res.redirect(`/chairperson?saved=1&lang=${lang}`);
    });

    app.post('/chairperson/delete-bank/:id', requireRole('chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('DELETE FROM bank_accounts WHERE id=$1', [req.params.id]);
        res.redirect(`/chairperson?saved=1&lang=${lang}`);
    });

    app.post('/chairperson/reset-password', requireRole('chairperson'), async (req, res) => {
        const lang = getLang(req);
        const role = String(req.body.target_role || '');
        const pass = String(req.body.new_password || '');
        const uname = String(req.body.new_username || '').trim();
        if (role && pass.length >= 4) {
            const hash = await bcrypt.hash(pass, 10);
            if (uname) await q('UPDATE staff_users SET password_hash=$1, username=$2, updated_at=NOW() WHERE role=$3', [hash, uname, role]);
            else await q('UPDATE staff_users SET password_hash=$1, updated_at=NOW() WHERE role=$2', [hash, role]);
            await logActivity(req, 'RESET_PASSWORD', `Updated credentials for ${role}`);
        }
        res.redirect(`/chairperson?saved=1&lang=${lang}`);
    });

    // Shared Admin Routes: Meeting Minutes & Assets (Features #2 & #3)
    app.post('/admin/add-minute', requireRole('chairperson', 'secretary'), async (req, res) => {
        const lang = getLang(req);
        const from = req.query.from === 'secretary' ? '/secretary' : '/chairperson';
        await q('INSERT INTO meeting_minutes (committee, title, decisions, action_owner, created_by) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.committee || 'Church Board'), xss(req.body.title || ''), xss(req.body.decisions || ''), xss(req.body.action_owner || ''), req.session.user.full_name
        ]);
        await logActivity(req, 'ADD_MINUTE', req.body.title);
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
        await q('INSERT INTO church_assets (asset_code, item_name, quantity, condition, assigned_to) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.asset_code || ''), xss(req.body.item_name || ''), parseInt(req.body.quantity, 10) || 1, xss(req.body.condition || 'Good'), xss(req.body.assigned_to || '')
        ]);
        await logActivity(req, 'ADD_ASSET', req.body.item_name);
        res.redirect(`${from}?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #2 SECRETARY DASHBOARD (/secretary) — Features #1, #2, #3, #10, #12, #13, #14
    // =========================================================================
    app.get('/secretary', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const search = String(req.query.q || '').trim();
        const ministryFilter = String(req.query.ministry || '').trim();
        const statusFilter = String(req.query.status || '').trim();

        const conds = [];
        const params = [];
        if (search) {
            params.push(`%${search}%`);
            conds.push(`(full_name ILIKE $${params.length} OR phone ILIKE $${params.length} OR member_code ILIKE $${params.length} OR cell_group ILIKE $${params.length})`);
        }
        if (ministryFilter) {
            params.push(`%${ministryFilter}%`);
            conds.push(`ministry ILIKE $${params.length}`);
        }
        if (statusFilter) {
            params.push(statusFilter);
            conds.push(`status = $${params.length}`);
        }
        const whereSql = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
        const members = await q(`SELECT * FROM members ${whereSql} ORDER BY id DESC LIMIT 150`, params);
        const recentMembers = await q("SELECT * FROM members WHERE created_at >= NOW() - INTERVAL '30 days' ORDER BY id DESC LIMIT 10");
        const announcements = await q('SELECT * FROM announcements ORDER BY id DESC LIMIT 15');
        const suggestions = await q('SELECT * FROM suggestions ORDER BY id DESC LIMIT 20');
        const rosters = await q('SELECT * FROM duty_rosters ORDER BY id DESC LIMIT 10');
        const assets = await q('SELECT * FROM church_assets ORDER BY id DESC LIMIT 15');

        const phoneListText = members.map(m => m.phone).filter(Boolean).join(', ');

        const body = `
          ${dashNav('secretary', lang, req.session.user)}

          <div class="adm-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <h2 style="margin:0;">📝 የቤተክርስቲያን ጸሐፊ ዳሽቦርድ (Secretary Suite)</h2>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <a href="/export/members.csv" class="adm-btn-sm adm-btn-green">📥 Excel/CSV አውርድ</a>
                <a href="/certificate" class="adm-btn-sm adm-btn-amber">📜 ሰርተፊኬት</a>
                <button type="button" onclick="copyPhones()" class="adm-btn-sm adm-btn-purple">📋 ስልክ ቁጥሮች ኮፒ (${members.filter(m => m.phone).length})</button>
              </div>
            </div>
            <textarea id="secPhoneBox" style="display:none;">${esc(phoneListText)}</textarea>
            <script>
              function copyPhones() {
                var txt = document.getElementById('secPhoneBox').value;
                if (!txt) return alert('ምንም ስልክ ቁጥር አልተገኘም');
                navigator.clipboard.writeText(txt).then(function() {
                  if (window.showYayeToast) showYayeToast('📋 ' + txt.split(',').length + ' ስልክ ቁጥሮች ኮፒ ተደርገዋል!');
                  else alert('Copied!');
                });
              }
            </script>
          </div>

          <div class="adm-card">
            <h3>🔍 የአባላት ፍለጋ፣ ማጣሪያ እና ማስተካከያ (${members.length} ተገኝተዋል)</h3>
            <form method="GET" action="/secretary" class="adm-form-row">
              <input class="adm-input" name="q" value="${esc(search)}" placeholder="በስም፣ ስልክ፣ ቀጠና ወይም ID ፈልግ..." />
              <select class="adm-input" name="ministry">
                <option value="">ሁሉም የአገልግሎት ዘርፎች</option>
                <option value="Choir" ${ministryFilter === 'Choir' ? 'selected' : ''}>Choir / መዘምራን</option>
                <option value="Youth" ${ministryFilter === 'Youth' ? 'selected' : ''}>Youth / ወጣቶች</option>
                <option value="Sunday School" ${ministryFilter === 'Sunday School' ? 'selected' : ''}>Sunday School / ሰንበት ት/ቤት</option>
                <option value="Prayer" ${ministryFilter === 'Prayer' ? 'selected' : ''}>Prayer Team / ጸሎት</option>
                <option value="Deacons" ${ministryFilter === 'Deacons' ? 'selected' : ''}>Deacons / ዲያቆናት</option>
              </select>
              <select class="adm-input" name="status">
                <option value="">ሁሉም ሁኔታ (Status)</option>
                <option value="Active" ${statusFilter === 'Active' ? 'selected' : ''}>Active (ንቁ)</option>
                <option value="Transferred" ${statusFilter === 'Transferred' ? 'selected' : ''}>Transferred (የተዛወረ)</option>
                <option value="Inactive" ${statusFilter === 'Inactive' ? 'selected' : ''}>Inactive</option>
              </select>
              <button type="submit" class="adm-btn-sm adm-btn-blue" style="height:36px;">🔍 ፈልግ</button>
            </form>

            <div class="adm-table-wrap">
              <table class="adm-table">
                <tr><th>ID</th><th>ሙሉ ስም</th><th>ስልክ</th><th>አገልግሎት & ህብረት</th><th>ሁኔታ ቀይር (Edit)</th><th>መታወቂያ</th></tr>
                ${members.map(m => `
                  <tr>
                    <td><code>${esc(m.member_code)}</code></td>
                    <td><strong>${esc(m.full_name)}</strong></td>
                    <td>${esc(m.phone || '-')}</td>
                    <td>${esc(m.ministry || '-')}<br/><small>${esc(m.cell_group || '-')}</small></td>
                    <td>
                      <form method="POST" action="/secretary/edit-member/${m.id}?lang=${lang}" style="display:flex;gap:4px;margin:0;flex-wrap:wrap;">
                        <select name="status" style="padding:4px;border-radius:6px;font-size:0.78rem;width:auto;margin:0;">
                          <option value="Active" ${m.status === 'Active' ? 'selected' : ''}>Active</option>
                          <option value="Transferred" ${m.status === 'Transferred' ? 'selected' : ''}>Transferred</option>
                          <option value="Inactive" ${m.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
                        </select>
                        <input name="cell_group" value="${esc(m.cell_group || '')}" placeholder="ቀጠና" style="padding:4px;border-radius:6px;font-size:0.78rem;width:72px;margin:0;" />
                        <button type="submit" class="adm-btn-sm adm-btn-green">Save</button>
                      </form>
                    </td>
                    <td><a href="/member-card/${encodeURIComponent(m.member_code)}" class="adm-btn-sm adm-btn-blue">🪪 ID</a></td>
                  </tr>`).join('')}
              </table>
            </div>
          </div>

          <div class="adm-grid-2">
            <div class="adm-card">
              <h3>📢 ማስታወቂያ ልቀቅ (+ Telegram Broadcast)</h3>
              <form method="POST" action="/secretary/announcement?lang=${lang}">
                <input class="adm-input" name="title" placeholder="የማስታወቂያው ርዕስ *" required />
                <div class="adm-form-row">
                  <select class="adm-input" name="category">
                    <option value="ዋና ማስታወቂያ">ዋና ማስታወቂያ</option>
                    <option value="የአምልኮ ፕሮግራም">የአምልኮ ፕሮግራም</option>
                    <option value="ኮንፈረንስ / ጉባኤ">ኮንፈረንስ / ጉባኤ</option>
                    <option value="የወጣቶችና መዘምራን">የወጣቶችና መዘምራን</option>
                  </select>
                  <input class="adm-input" name="event_date" placeholder="ቀን (ለምሳሌ እሁድ)" />
                </div>
                <textarea class="adm-input" name="body" rows="3" placeholder="ዝርዝር መልዕክት *" required></textarea>
                <label style="display:flex;align-items:center;gap:6px;font-size:0.84rem;margin-bottom:10px;">
                  <input type="checkbox" name="send_telegram" value="1" checked style="width:auto;margin:0;" /> ✈️ ወደ ቴሌግራምም በቀጥታ ላክ
                </label>
                <button type="submit" class="adm-btn-sm adm-btn-blue">📢 ማስታወቂያውን ልቀቅ</button>
              </form>
              <div class="adm-table-wrap">
                <table class="adm-table">
                  <tr><th>ርዕስ</th><th>ቀን</th><th></th></tr>
                  ${announcements.map(a => `
                    <tr>
                      <td>${esc(a.title)}</td><td>${esc(a.event_date || '-')}</td>
                      <td><form method="POST" action="/secretary/delete-announcement/${a.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">አጥፋ</button></form></td>
                    </tr>`).join('')}
                </table>
              </div>
            </div>

            <div class="adm-card">
              <h3>📅 የሳምንቱ የአገልጋዮች ተረኛ ሰንጠረዥ (Weekly Duty Roster)</h3>
              <form method="POST" action="/secretary/add-roster?lang=${lang}">
                <div class="adm-form-row">
                  <input class="adm-input" name="service_date" placeholder="ቀን (ለምሳሌ እሁድ ታኅሣሥ 4) *" required />
                  <input class="adm-input" name="service_type" value="እሁድ ዋና አምልኮ" />
                </div>
                <div class="adm-form-row">
                  <input class="adm-input" name="worship_leader" placeholder="መድረክ መሪ" />
                  <input class="adm-input" name="preacher" placeholder="ሰባኪ" />
                </div>
                <div class="adm-form-row">
                  <input class="adm-input" name="choir_group" placeholder="መዘምራን" />
                  <input class="adm-input" name="sound_tech" placeholder="የድምፅ ባለሙያ" />
                  <input class="adm-input" name="ushers" placeholder="ዲያቆናት / አስተናጋጅ" />
                </div>
                <button type="submit" class="adm-btn-sm adm-btn-green">+ ተረኛ መዝግብ</button>
              </form>
              <div class="adm-table-wrap">
                <table class="adm-table">
                  <tr><th>ቀን</th><th>መድረክ መሪ / ሰባኪ</th><th>መዘምራን</th></tr>
                  ${rosters.map(r => `<tr><td>${esc(r.service_date)}</td><td>${esc(r.worship_leader || '-')} / ${esc(r.preacher || '-')}</td><td>${esc(r.choir_group || '-')}</td></tr>`).join('')}
                </table>
              </div>
            </div>
          </div>

          <div class="adm-grid-2">
            <div class="adm-card">
              <h3>🌟 በቅርቡ የተመዘገቡ አዲስ አባላት (New Members — Last 30 Days)</h3>
              ${recentMembers.length ? `<ul style="padding-left:18px;font-size:0.88rem;">${recentMembers.map(m => `<li><strong>${esc(m.full_name)}</strong> (${esc(m.phone || '-')}) — ${esc(m.ministry || '')}</li>`).join('')}</ul>` : '<p>ባለፉት 30 ቀናት አዲስ የተመዘገበ የለም።</p>'}
            </div>

            <div class="adm-card">
              <h3>💬 የአስተያየት ሳጥን ምላሽና ውሳኔ (Suggestion Review)</h3>
              <div class="adm-table-wrap">
                <table class="adm-table">
                  <tr><th>ላኪ & ሀሳብ</th><th>ሁኔታ & ምላሽ</th></tr>
                  ${suggestions.map(s => `
                    <tr>
                      <td><strong>${esc(s.sender_name)}</strong> (${esc(s.category)})<br/>${esc(s.message)}</td>
                      <td>
                        <form method="POST" action="/secretary/reply-suggestion/${s.id}?lang=${lang}" style="margin:0;">
                          <select name="status" class="adm-input" style="padding:4px;font-size:0.78rem;">
                            <option value="New" ${s.status === 'New' ? 'selected' : ''}>New</option>
                            <option value="Reviewed" ${s.status === 'Reviewed' ? 'selected' : ''}>Reviewed</option>
                            <option value="Action Taken" ${s.status === 'Action Taken' ? 'selected' : ''}>Action Taken</option>
                          </select>
                          <input name="reply" class="adm-input" value="${esc(s.reply || '')}" placeholder="ውሳኔ / ምላሽ..." style="padding:4px;font-size:0.78rem;" />
                          <button type="submit" class="adm-btn-sm adm-btn-blue">Save</button>
                        </form>
                      </td>
                    </tr>`).join('')}
                </table>
              </div>
            </div>
          </div>

          <div class="adm-card">
            <h3>🏛️ የቤተክርስቲያን ንብረት መዝገብ (${assets.length})</h3>
            <form method="POST" action="/admin/add-asset?from=secretary&lang=${lang}" class="adm-form-row">
              <input class="adm-input" name="item_name" placeholder="የንብረት ስም *" required />
              <input class="adm-input" name="asset_code" placeholder="ኮድ" />
              <input class="adm-input" type="number" name="quantity" value="1" min="1" />
              <select class="adm-input" name="condition"><option value="Good">Good</option><option value="Needs Repair">Needs Repair</option></select>
              <input class="adm-input" name="assigned_to" placeholder="ተረካቢ" />
              <button type="submit" class="adm-btn-sm adm-btn-green">+ ጨምር</button>
            </form>
          </div>
        `;
        res.send(renderLayout(req, { title: 'Secretary Dashboard', body }));
    });

    app.post('/secretary/edit-member/:id', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE members SET status=$1, cell_group=$2 WHERE id=$3', [
            xss(req.body.status || 'Active'), xss(req.body.cell_group || ''), req.params.id
        ]);
        await logActivity(req, 'EDIT_MEMBER', `Updated member #${req.params.id}`);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });

    app.post('/secretary/announcement', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        const title = xss(req.body.title || '');
        const cat = xss(req.body.category || 'General');
        const evDate = xss(req.body.event_date || '');
        const bodyTxt = xss(req.body.body || '');
        await q('INSERT INTO announcements (title, category, event_date, body, created_by) VALUES ($1,$2,$3,$4,$5)', [
            title, cat, evDate, bodyTxt, req.session.user.full_name
        ]);
        if (req.body.send_telegram) {
            sendTelegramAlert(`📢 *${title}*\n${evDate ? `📅 ቀን: ${evDate}\n` : ''}${bodyTxt}`);
        }
        await logActivity(req, 'POST_ANNOUNCEMENT', title);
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
            xss(req.body.service_date || ''), xss(req.body.service_type || ''), xss(req.body.worship_leader || ''),
            xss(req.body.preacher || ''), xss(req.body.choir_group || ''), xss(req.body.sound_tech || ''),
            xss(req.body.ushers || ''), req.session.user.full_name
        ]);
        await logActivity(req, 'ADD_ROSTER', req.body.service_date);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });

    app.post('/secretary/reply-suggestion/:id', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE suggestions SET status=$1, reply=$2, is_read=TRUE WHERE id=$3', [
            xss(req.body.status || 'Reviewed'), xss(req.body.reply || ''), req.params.id
        ]);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #3 TREASURER DASHBOARD (/treasurer) — Features #5, #6, #8
    // =========================================================================
    app.get('/treasurer', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const month = currentMonthStr();
        const records = await q('SELECT * FROM finance_records ORDER BY id DESC LIMIT 60');
        const gifts = await q('SELECT * FROM special_gifts ORDER BY id DESC LIMIT 30');
        const inc = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Income'"))?.s || 0);
        const exp = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Expense'"))?.s || 0);
        const budgets = await getBudgetComparison(month);
        const { monthlyRows, catRows } = await getFinanceAnalytics();

        const body = `
          ${dashNav('treasurer', lang, req.session.user)}

          <div class="yaye-stats-row">
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(inc)}</div><div class="yaye-stat-lbl">ጠቅላላ ገቢ (ETB)</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(exp)}</div><div class="yaye-stat-lbl">ጠቅላላ ወጪ (ETB)</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(inc - exp)}</div><div class="yaye-stat-lbl">ቀሪ ሂሳብ (ETB)</div></div>
          </div>

          <div class="adm-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <h2 style="margin:0;">💰 የገንዘብ ያዥ ዳሽቦርድ (Treasury, Budgets & Receipts)</h2>
              <a href="/export/finance.csv" class="adm-btn-sm adm-btn-green">📥 Excel/CSV አውርድ</a>
            </div>
            <form method="POST" action="/treasurer/record?lang=${lang}" class="adm-form-row" style="margin-top:14px;">
              <select class="adm-input" name="tx_type">
                <option value="Income">ገቢ (Income)</option>
                <option value="Expense">ወጪ (Expense)</option>
              </select>
              <input class="adm-input" name="category" placeholder="ምድብ (አስራት / መባ / ደመወዝ / ወጪ) *" required />
              <input class="adm-input" type="number" step="0.01" name="amount" placeholder="መጠን (ETB) *" required />
              <input class="adm-input" name="payer_or_payee" placeholder="ከፋይ ወይም ተቀባይ ስም" />
              <input class="adm-input" name="reference_no" placeholder="ደረሰኝ / ባንክ Ref" />
              <button type="submit" class="adm-btn-sm adm-btn-green" style="height:36px;">+ መዝግብ</button>
            </form>
          </div>

          <div class="adm-grid-2">
            <div class="adm-card">
              <h3>🎯 ወርሃዊ በጀት ዕቅድና ክትትል (${esc(month)})</h3>
              <form method="POST" action="/treasurer/budget?lang=${lang}" class="adm-form-row">
                <input class="adm-input" type="month" name="budget_month" value="${esc(month)}" required />
                <input class="adm-input" name="category" placeholder="የወጪ ምድብ (ለምሳሌ ደመወዝ)" required />
                <input class="adm-input" type="number" step="0.01" name="planned_amount" placeholder="የተያዘ በጀት (ETB)" required />
                <button type="submit" class="adm-btn-sm adm-btn-blue" style="height:36px;">በጀት አስቀምጥ</button>
              </form>
              <div style="margin-top:12px;">
                ${budgets.length ? budgets.map(b => {
                  const color = b.pct >= 100 ? '#dc2626' : (b.pct >= 80 ? '#d97706' : '#15803d');
                  const pill = b.pct >= 100 ? 'yaye-pill-red' : (b.pct >= 80 ? 'yaye-pill-gold' : 'yaye-pill-green');
                  return `
                    <div style="margin-bottom:10px;">
                      <div style="display:flex;justify-content:space-between;font-size:0.86rem;">
                        <strong>${esc(b.category)}</strong>
                        <span>${money(b.spent)} / ${money(b.planned)} ETB <span class="yaye-pill ${pill}">${b.pct}%</span></span>
                      </div>
                      <div class="adm-bar-bg"><div class="adm-bar-fill" style="width:${Math.min(b.pct, 100)}%;background:${color};"></div></div>
                    </div>`;
                }).join('') : '<small>ለዚህ ወር የተቀመጠ በጀት የለም።</small>'}
              </div>
            </div>

            <div class="adm-card">
              <h3>📈 የገቢና ወጪ ግራፍ</h3>
              <canvas id="treasChart" height="175"></canvas>
              <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
              <script>
                new Chart(document.getElementById('treasChart'), {
                  type: 'bar',
                  data: {
                    labels: ${JSON.stringify(monthlyRows.map(r => r.ym))},
                    datasets: [
                      { label: 'ገቢ', data: ${JSON.stringify(monthlyRows.map(r => Number(r.inc)))}, backgroundColor: '#15803d', borderRadius: 5 },
                      { label: 'ወጪ', data: ${JSON.stringify(monthlyRows.map(r => Number(r.exp)))}, backgroundColor: '#dc2626', borderRadius: 5 }
                    ]
                  }
                });
              </script>
            </div>
          </div>

          <div class="adm-card">
            <h3>🎁 በኦንላይን የተላኩ ልዩ ስጦታዎች (Special Gifts)</h3>
            <div class="adm-table-wrap">
              <table class="adm-table">
                <tr><th>ሰጪ</th><th>ዓላማ</th><th>መጠን</th><th>Ref</th><th>ሁኔታ</th><th>እርምጃ</th></tr>
                ${gifts.map(g => `
                  <tr>
                    <td>${esc(g.donor_name)}</td><td>${esc(g.purpose)}</td><td><strong>${money(g.amount)}</strong></td>
                    <td>${esc(g.transaction_ref || '-')}</td>
                    <td><span class="yaye-pill ${g.status === 'Approved' ? 'yaye-pill-green' : 'yaye-pill-gold'}">${esc(g.status)}</span></td>
                    <td>
                      ${g.status !== 'Approved' ? `
                        <form method="POST" action="/treasurer/approve-gift/${g.id}?lang=${lang}" style="margin:0;">
                          <button type="submit" class="adm-btn-sm adm-btn-blue">✓ አጽድቅ</button>
                        </form>` : '✓ ጸድቋል'}
                    </td>
                  </tr>`).join('')}
              </table>
            </div>
          </div>

          <div class="adm-card">
            <h3>📒 የገቢና ወጪ መዝገብ (+ ኦፊሴላዊ ደረሰኝ)</h3>
            <div class="adm-table-wrap">
              <table class="adm-table">
                <tr><th>ቀን</th><th>ዓይነት</th><th>ምድብ</th><th>መጠን</th><th>ስም</th><th>ኦዲት</th><th>ደረሰኝ</th></tr>
                ${records.map(r => `
                  <tr style="${r.flagged_by_auditor ? 'background:#fef2f2;' : ''}">
                    <td>${esc(String(r.tx_date || '').slice(0, 10))}</td>
                    <td><span class="yaye-pill ${r.tx_type === 'Income' ? 'yaye-pill-green' : 'yaye-pill-red'}">${esc(r.tx_type)}</span></td>
                    <td>${esc(r.category)}</td>
                    <td><strong>${money(r.amount)}</strong></td>
                    <td>${esc(r.payer_or_payee || '-')}</td>
                    <td>${r.flagged_by_auditor ? `<span class="yaye-pill yaye-pill-red">🚩 ${esc(r.auditor_note || 'Flagged')}</span>` : (r.verified_by_auditor ? '<span class="yaye-pill yaye-pill-green">✓ Verified</span>' : '<span class="yaye-pill yaye-pill-gold">Pending</span>')}</td>
                    <td><a href="/finance/receipt/${r.id}" class="adm-btn-sm adm-btn-purple">🧾 Receipt</a></td>
                  </tr>`).join('')}
              </table>
            </div>
          </div>
        `;
        res.send(renderLayout(req, { title: 'Treasurer Dashboard', body }));
    });

    app.post('/treasurer/record', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        const txType = req.body.tx_type === 'Expense' ? 'Expense' : 'Income';
        const amount = parseFloat(req.body.amount) || 0;
        await q('INSERT INTO finance_records (tx_type, category, amount, payer_or_payee, reference_no, recorded_by) VALUES ($1,$2,$3,$4,$5,$6)', [
            txType, xss(req.body.category || ''), amount, xss(req.body.payer_or_payee || ''), xss(req.body.reference_no || ''), req.session.user.full_name
        ]);
        await logActivity(req, 'FINANCE_RECORD', `${txType}: ${amount} ETB`);
        res.redirect(`/treasurer?saved=1&lang=${lang}`);
    });

    app.post('/treasurer/budget', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        const bm = xss(req.body.budget_month || currentMonthStr());
        const cat = xss(req.body.category || '').trim();
        const amt = parseFloat(req.body.planned_amount) || 0;
        if (cat && amt > 0) {
            await q(`INSERT INTO monthly_budgets (budget_month, category, planned_amount, created_by)
                     VALUES ($1,$2,$3,$4)
                     ON CONFLICT (budget_month, category) DO UPDATE SET planned_amount = EXCLUDED.planned_amount`, [
                bm, cat, amt, req.session.user.full_name
            ]);
            await logActivity(req, 'SET_BUDGET', `${bm} ${cat}: ${amt} ETB`);
        }
        res.redirect(`/treasurer?saved=1&lang=${lang}`);
    });

    app.post('/treasurer/approve-gift/:id', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        const gift = await qOne('SELECT * FROM special_gifts WHERE id=$1', [req.params.id]);
        if (gift && gift.status !== 'Approved') {
            await q("UPDATE special_gifts SET status='Approved' WHERE id=$1", [gift.id]);
            await q("INSERT INTO finance_records (tx_type, category, amount, payer_or_payee, reference_no, recorded_by) VALUES ('Income',$1,$2,$3,$4,$5)", [
                gift.purpose, gift.amount, gift.donor_name, gift.transaction_ref, req.session.user.full_name
            ]);
            await logActivity(req, 'APPROVE_GIFT', `Approved gift #${gift.id} (${gift.amount} ETB)`);
        }
        res.redirect(`/treasurer?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #4 AUDITOR DASHBOARD (/auditor) — Features #7 & #8
    // =========================================================================
    app.get('/auditor', requireRole('auditor', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const records = await q('SELECT * FROM finance_records ORDER BY id DESC LIMIT 80');
        const offerings = await q('SELECT * FROM deacon_offerings ORDER BY id DESC LIMIT 30');
        const { monthlyRows } = await getFinanceAnalytics();

        const body = `
          ${dashNav('auditor', lang, req.session.user)}

          <div class="adm-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <h2 style="margin:0;">🔍 የውስጥ ኦዲተር ዳሽቦርድ (Verification & Red-Flag Audit)</h2>
              <a href="/chairperson/monthly-report" class="adm-btn-sm adm-btn-purple">📄 ወርሃዊ ሪፖርት</a>
            </div>
            <p style="font-size:0.88rem;">ትክክለኛ ደረሰኝ ያለውን <strong>✓ Verify</strong> ይበሉ፤ ጉድለት ወይም ልዩነት ካዩ <strong>🚩 Flag</strong> በማለት ማስታወሻ ይጻፉ (ቀጥታ ለሊቀመንበሩ በቀይ ይታያል)።</p>
            <div class="adm-table-wrap">
              <table class="adm-table">
                <tr><th>ቀን</th><th>ዓይነት & ምድብ</th><th>መጠን</th><th>Ref / ደረሰኝ</th><th>ሁኔታ</th><th>የኦዲተር እርምጃ</th></tr>
                ${records.map(r => `
                  <tr style="${r.flagged_by_auditor ? 'background:#fef2f2;' : ''}">
                    <td>${esc(String(r.tx_date || '').slice(0, 10))}</td>
                    <td><strong>${esc(r.tx_type)}</strong><br/><small>${esc(r.category)}</small></td>
                    <td><strong>${money(r.amount)}</strong></td>
                    <td>${esc(r.reference_no || '-')}<br/><a href="/finance/receipt/${r.id}" style="font-size:0.76rem;">🧾 Receipt</a></td>
                    <td>
                      ${r.flagged_by_auditor
                        ? `<span class="yaye-pill yaye-pill-red">🚩 Flagged</span><br/><small style="color:#b91c1c;">${esc(r.auditor_note || '')}</small>`
                        : (r.verified_by_auditor ? '<span class="yaye-pill yaye-pill-green">✓ Verified</span>' : '<span class="yaye-pill yaye-pill-gold">Pending</span>')}
                    </td>
                    <td>
                      <div style="display:flex;gap:4px;flex-wrap:wrap;">
                        <form method="POST" action="/auditor/verify/${r.id}?lang=${lang}" style="margin:0;">
                          <button type="submit" class="adm-btn-sm adm-btn-green">✓ Verify</button>
                        </form>
                        <form method="POST" action="/auditor/flag/${r.id}?lang=${lang}" style="display:flex;gap:4px;margin:0;">
                          <input name="auditor_note" placeholder="የግኝት ምክንያት..." value="${esc(r.auditor_note || '')}" style="padding:4px;border-radius:6px;border:1px solid #fca5a5;font-size:0.76rem;width:110px;margin:0;" required />
                          <button type="submit" class="adm-btn-sm adm-btn-red">🚩 Flag</button>
                        </form>
                      </div>
                    </td>
                  </tr>`).join('')}
              </table>
            </div>
          </div>

          <div class="adm-grid-2">
            <div class="adm-card">
              <h3>📊 የወራት ገቢና ወጪ ንጽጽር</h3>
              <canvas id="auditChart" height="165"></canvas>
              <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
              <script>
                new Chart(document.getElementById('auditChart'), {
                  type: 'line',
                  data: {
                    labels: ${JSON.stringify(monthlyRows.map(r => r.ym))},
                    datasets: [
                      { label: 'ገቢ', data: ${JSON.stringify(monthlyRows.map(r => Number(r.inc)))}, borderColor: '#15803d', tension: 0.3 },
                      { label: 'ወጪ', data: ${JSON.stringify(monthlyRows.map(r => Number(r.exp)))}, borderColor: '#dc2626', tension: 0.3 }
                    ]
                  }
                });
              </script>
            </div>

            <div class="adm-card">
              <h3>🧺 የዲያቆናት የመባ ቆጠራ ማመሳከሪያ</h3>
              <div class="adm-table-wrap">
                <table class="adm-table">
                  <tr><th>ቀን</th><th>ፕሮግራም</th><th>ጠቅላላ (ETB)</th><th>ቆጣሪዎች</th></tr>
                  ${offerings.map(o => `<tr><td>${esc(String(o.service_date || '').slice(0, 10))}</td><td>${esc(o.service_type)}</td><td><strong>${money(Number(o.cash_amount) + Number(o.digital_amount))}</strong></td><td>${esc(o.counted_by)}</td></tr>`).join('')}
                </table>
              </div>
            </div>
          </div>
        `;
        res.send(renderLayout(req, { title: 'Auditor Dashboard', body }));
    });

    app.post('/auditor/verify/:id', requireRole('auditor', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q("UPDATE finance_records SET verified_by_auditor=TRUE, flagged_by_auditor=FALSE, auditor_note='' WHERE id=$1", [req.params.id]);
        await logActivity(req, 'AUDIT_VERIFY', `Verified finance record #${req.params.id}`);
        res.redirect(`/auditor?saved=1&lang=${lang}`);
    });

    app.post('/auditor/flag/:id', requireRole('auditor', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        const note = xss(req.body.auditor_note || 'Discrepancy flagged');
        await q('UPDATE finance_records SET flagged_by_auditor=TRUE, verified_by_auditor=FALSE, auditor_note=$1 WHERE id=$2', [note, req.params.id]);
        await logActivity(req, 'AUDIT_FLAG', `Flagged record #${req.params.id}: ${note}`);
        res.redirect(`/auditor?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #5 DEACON DASHBOARD (/deacon) — Feature #9 (Attendance Analytics + Offerings)
    // =========================================================================
    app.get('/deacon', requireRole('deacon', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const offerings = await q('SELECT * FROM deacon_offerings ORDER BY id DESC LIMIT 30');
        const attendance = await q('SELECT * FROM service_attendance ORDER BY id DESC LIMIT 12');
        const attAsc = [...attendance].reverse();

        const body = `
          ${dashNav('deacon', lang, req.session.user)}

          <div class="adm-grid-2">
            <div class="adm-card">
              <h3>🧺 የሳምንት መባ ቆጠራ መመዝገቢያ (Offering Counter)</h3>
              <form method="POST" action="/deacon/offering?lang=${lang}">
                <select class="adm-input" name="service_type">
                  <option value="እሁድ ጠዋት ዋና አምልኮ">እሁድ ጠዋት ዋና አምልኮ</option>
                  <option value="ረቡዕ ማታ የጸሎት ፕሮግራም">ረቡዕ ማታ የጸሎት ፕሮግራም</option>
                  <option value="ልዩ ኮንፈረንስ / ጉባኤ">ልዩ ኮንፈረንስ / ጉባኤ</option>
                </select>
                <div class="adm-form-row">
                  <input class="adm-input" type="number" step="0.01" name="cash_amount" placeholder="ጥሬ ገንዘብ (Cash) *" required />
                  <input class="adm-input" type="number" step="0.01" name="digital_amount" placeholder="ባንክ/ቴሌብር" value="0" />
                </div>
                <div class="adm-form-row">
                  <input class="adm-input" name="counted_by" placeholder="የቆጠሩት ዲያቆናት ስም *" required />
                  <input class="adm-input" name="witnesses" placeholder="ምስክሮች" />
                </div>
                <button type="submit" class="adm-btn-sm adm-btn-green">+ መባውን መዝግብ</button>
              </form>
            </div>

            <div class="adm-card">
              <h3>👥 የተሳታፊዎች ቆጠራ (Attendance Analytics)</h3>
              <form method="POST" action="/deacon/attendance?lang=${lang}">
                <select class="adm-input" name="service_type">
                  <option value="እሁድ ጠዋት ዋና አምልኮ">እሁድ ጠዋት ዋና አምልኮ</option>
                  <option value="ረቡዕ ማታ የጸሎት ፕሮግራም">ረቡዕ ማታ የጸሎት ፕሮግራም</option>
                  <option value="ቅዳሜ የወጣቶች ህብረት">ቅዳሜ የወጣቶች ህብረት</option>
                </select>
                <div class="adm-form-row">
                  <input class="adm-input" type="number" name="adults" min="0" placeholder="አዋቂዎች *" required />
                  <input class="adm-input" type="number" name="youth" min="0" placeholder="ወጣቶች" value="0" />
                  <input class="adm-input" type="number" name="children" min="0" placeholder="ሕፃናት" value="0" />
                  <input class="adm-input" type="number" name="new_guests" min="0" placeholder="አዲስ እንግዶች" value="0" />
                </div>
                <button type="submit" class="adm-btn-sm adm-btn-blue">+ ተሳታፊዎችን መዝግብ</button>
              </form>
            </div>
          </div>

          <div class="adm-card">
            <h3>📈 የቤተክርስቲያን ተሳታፊዎች ዕድገት ግራፍ (Attendance Growth)</h3>
            <canvas id="attChart" height="120"></canvas>
            <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
            <script>
              new Chart(document.getElementById('attChart'), {
                type: 'line',
                data: {
                  labels: ${JSON.stringify(attAsc.map(a => String(a.service_date || '').slice(0, 10)))},
                  datasets: [
                    { label: 'ጠቅላላ ተሳታፊ', data: ${JSON.stringify(attAsc.map(a => a.total_count))}, borderColor: '#1e3a8a', backgroundColor: 'rgba(30,58,138,0.15)', fill: true, tension: 0.3 },
                    { label: 'አዲስ እንግዶች', data: ${JSON.stringify(attAsc.map(a => a.new_guests))}, borderColor: '#d97706', tension: 0.3 }
                  ]
                }
              });
            </script>
          </div>

          <div class="adm-grid-2">
            <div class="adm-card">
              <h3>📊 የመባ ቆጠራ ዝርዝር</h3>
              <div class="adm-table-wrap">
                <table class="adm-table">
                  <tr><th>ቀን</th><th>ፕሮግራም</th><th>ጥሬ</th><th>ዲጂታል</th><th>ድምር</th></tr>
                  ${offerings.map(o => `<tr><td>${esc(String(o.service_date || '').slice(0, 10))}</td><td>${esc(o.service_type)}</td><td>${money(o.cash_amount)}</td><td>${money(o.digital_amount)}</td><td><strong>${money(Number(o.cash_amount) + Number(o.digital_amount))}</strong></td></tr>`).join('')}
                </table>
              </div>
            </div>

            <div class="adm-card">
              <h3>👥 የተሳታፊዎች ቆጠራ ዝርዝር</h3>
              <div class="adm-table-wrap">
                <table class="adm-table">
                  <tr><th>ቀን</th><th>አዋቂ</th><th>ወጣት</th><th>ሕፃናት</th><th>እንግዳ</th><th>ጠቅላላ</th></tr>
                  ${attendance.map(a => `<tr><td>${esc(String(a.service_date || '').slice(0, 10))}</td><td>${a.adults}</td><td>${a.youth}</td><td>${a.children}</td><td><span class="yaye-pill yaye-pill-gold">${a.new_guests}</span></td><td><strong>${a.total_count}</strong></td></tr>`).join('')}
                </table>
              </div>
            </div>
          </div>
        `;
        res.send(renderLayout(req, { title: 'Deacon Dashboard', body }));
    });

    app.post('/deacon/offering', requireRole('deacon', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        const cash = parseFloat(req.body.cash_amount) || 0;
        const digital = parseFloat(req.body.digital_amount) || 0;
        await q('INSERT INTO deacon_offerings (service_type, cash_amount, digital_amount, counted_by, witnesses) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.service_type || ''), cash, digital, xss(req.body.counted_by || ''), xss(req.body.witnesses || '')
        ]);
        await logActivity(req, 'DEACON_OFFERING', `Counted offering: ${cash + digital} ETB`);
        res.redirect(`/deacon?saved=1&lang=${lang}`);
    });

    app.post('/deacon/attendance', requireRole('deacon', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        const adults = parseInt(req.body.adults, 10) || 0;
        const youth = parseInt(req.body.youth, 10) || 0;
        const children = parseInt(req.body.children, 10) || 0;
        const guests = parseInt(req.body.new_guests, 10) || 0;
        const total = adults + youth + children + guests;
        await q('INSERT INTO service_attendance (service_type, adults, youth, children, new_guests, total_count, recorded_by) VALUES ($1,$2,$3,$4,$5,$6,$7)', [
            xss(req.body.service_type || ''), adults, youth, children, guests, total, req.session.user.full_name
        ]);
        await logActivity(req, 'SERVICE_ATTENDANCE', `Recorded ${total} attendees (${guests} new guests)`);
        res.redirect(`/deacon?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #8 ELDERS DASHBOARD (/elders) — Features #11 & #12
    // =========================================================================
    app.get('/elders', requireRole('elders', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const requests = await q('SELECT * FROM elders_requests ORDER BY id DESC LIMIT 50');
        const newMembers = await q("SELECT * FROM members WHERE created_at >= NOW() - INTERVAL '30 days' ORDER BY id DESC LIMIT 12");

        const body = `
          ${dashNav('elders', lang, req.session.user)}

          <div class="adm-card">
            <h2>🙏 የሽማግሌዎች ዳሽቦርድ (Pastoral Care, Elder Assignment & Private Notes)</h2>
            <div class="adm-table-wrap">
              <table class="adm-table">
                <tr><th>ጠያቂ & ስልክ</th><th>ዓይነት & ዝርዝር</th><th>ኃላፊ ሽማግሌ & ሚስጥራዊ ማስታወሻ (Follow-Up)</th></tr>
                ${requests.map(r => `
                  <tr>
                    <td><strong>${esc(r.requester_name)}</strong><br/><small>📞 ${esc(r.phone || '-')}</small><br/><span class="yaye-pill ${r.status === 'Completed' ? 'yaye-pill-green' : 'yaye-pill-gold'}">${esc(r.status)}</span></td>
                    <td><strong>${esc(r.request_type)}</strong><br/>${esc(r.details)}</td>
                    <td>
                      <form method="POST" action="/elders/update/${r.id}?lang=${lang}" style="margin:0;">
                        <input class="adm-input" name="assigned_elder" value="${esc(r.assigned_elder || '')}" placeholder="ኃላፊ ሽማግሌ ስም..." style="padding:5px;font-size:0.8rem;" />
                        <textarea class="adm-input" name="elder_notes" rows="2" placeholder="የጉብኝት / ክትትል ሚስጥራዊ ማስታወሻ..." style="padding:5px;font-size:0.8rem;">${esc(r.elder_notes || '')}</textarea>
                        <div style="display:flex;gap:6px;align-items:center;">
                          <select name="status" class="adm-input" style="padding:4px;font-size:0.8rem;margin:0;width:auto;">
                            <option value="Open" ${r.status === 'Open' ? 'selected' : ''}>Open</option>
                            <option value="In Progress" ${r.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                            <option value="Completed" ${r.status === 'Completed' ? 'selected' : ''}>Completed</option>
                          </select>
                          <button type="submit" class="adm-btn-sm adm-btn-green">Save Update</button>
                        </div>
                      </form>
                    </td>
                  </tr>`).join('')}
              </table>
            </div>
          </div>

          <div class="adm-card">
            <h3>🌱 የአዲስ አባላት መንፈሳዊ ክትትል (New Members Follow-Up — Last 30 Days)</h3>
            <div class="adm-table-wrap">
              <table class="adm-table">
                <tr><th>ስም</th><th>ስልክ</th><th>ሰፈር</th><th>አገልግሎት</th><th>ህብረት</th></tr>
                ${newMembers.length ? newMembers.map(m => `<tr><td><strong>${esc(m.full_name)}</strong></td><td>${esc(m.phone || '-')}</td><td>${esc(m.address || '-')}</td><td>${esc(m.ministry || '-')}</td><td>${esc(m.cell_group || '-')}</td></tr>`).join('') : '<tr><td colspan="5">ባለፉት 30 ቀናት አዲስ የተመዘገበ የለም።</td></tr>'}
              </table>
            </div>
          </div>
        `;
        res.send(renderLayout(req, { title: 'Elders Dashboard', body }));
    });

    app.post('/elders/update/:id', requireRole('elders', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE elders_requests SET status=$1, assigned_elder=$2, elder_notes=$3 WHERE id=$4', [
            xss(req.body.status || 'Open'), xss(req.body.assigned_elder || ''), xss(req.body.elder_notes || ''), req.params.id
        ]);
        await logActivity(req, 'ELDERS_UPDATE', `Updated request #${req.params.id} (${req.body.status})`);
        res.redirect(`/elders?saved=1&lang=${lang}`);
    });
};
