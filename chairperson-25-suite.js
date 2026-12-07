/**
 * chairperson-25-suite.js — 25 Executive Chairperson Features for Yaye Local Church Portal
 * 100% Trilingual (Amharic / English / Sidaamu Afoo) + Ethiopian Calendar (E.C.) + Zero-Crash NeonDB
 *
 * Includes ALL 25 Features:
 *   #1  /chairperson/vision                 — Vision, Mission & Year Theme Manager (+ Auto Home Banner)
 *   #2  /chairperson/board-votes            — Board Executive Digital Voting (All 6 Leaders Vote, 1-Click Archive to Minutes)
 *   #3  /chairperson/terms                  — Leadership Term & Handover Countdown Tracker
 *   #4  /chairperson/kpi                    — Department Monthly KPI Scorecard (+ Chart.js)
 *   #5  /chairperson/signature-seal         — Chairperson Digital Signature & Official Seal Manager
 *   #6  /chairperson/permissions            — Role Permissions Matrix (ON/OFF Switches)
 *   #7  /chairperson/staff-locks            — Staff Account Lock / Suspend Control (Live Login Enforcement)
 *   #8  /chairperson/feature-flags          — Portal Modules Feature Flags (ON/OFF Live Enforcement)
 *   #9  /chairperson/maintenance            — Maintenance Mode Switch (Live Public Shield)
 *   #10 /chairperson/leaves                 — Staff Leave & Ministry Travel Approval
 *   #11 /chairperson/finance-controls       — Dual-Sign Expense Threshold (Live Treasurer Enforcement)
 *   #12 /chairperson/projects               — Capital Projects & Building Phase Tracker
 *   #13 /chairperson/finance-controls       — Monthly Financial Period Lock (Live Treasurer Lock)
 *   #14 /chairperson/cashflow               — 3-Month Cash-Flow Forecast & Low-Balance Alert (+ Chart.js)
 *   #15 /chairperson/partners               — External Donors & Partner Churches Registry
 *   #16 /chairperson/memos                  — Executive Internal Memos + Staff Read Receipts
 *   #17 /chairperson/guests                 — Guest Preachers & Visiting Ministers Schedule
 *   #18 /chairperson/synod                  — Synod & Head-Office Quarterly Liaison Tracker
 *   #19 /chairperson/reconciliation         — Confidential Reconciliation & Discipline Log (Chair + Elders)
 *   #20 /chairperson/crisis                 — Crisis & Rapid Response Incident Tracker
 *   #21 /chairperson/system-health          — Live System Health, NeonDB Latency & Storage Monitor
 *   #22 /chairperson/trash                  — Trash Bin / Soft-Delete 1-Click Recovery
 *   #23 /chairperson/growth                 — Member Growth, Transfer & Retention Analytics (+ Chart.js)
 *   #24 /chairperson/notebook               — Chairperson Private Notebook & Appointments (Chair Only)
 *   #25 /chairperson/quarterly-presentation — Quarterly Congregation Projector & Print Presentation
 *   Hub: /chairperson/executive             — Categorized Command Center for all 25 Executive Tools
 */
const crypto = require('crypto');
const xss = require('xss');
const { esc, money, renderLayout } = require('./ui-theme');
const { getActiveLang, L, getEthiopianNow, renderLangSwitcherBar } = require('./trilingual-ethiopian');

module.exports = function mountChairperson25Suite(app, ctx) {
  const { q, qOne, ready, upload, saveFileToDb, logActivity, requireRole } = ctx;

  // In-memory live caches for ultra-fast middleware checks
  let sysSettings = {
    maintenance_mode: false,
    maintenance_message: 'ፖርታሉ ለአጭር ጊዜ በመታደስ ላይ ነው — እባክዎ ከጥቂት ደቂቃዎች በኋላ ይመለሱ። / Portal is undergoing scheduled maintenance.',
    expense_threshold: 5000,
    low_balance_alert: 10000
  };
  let visionCache = {
    year_ec: '2019 ዓ.ም',
    theme_am: 'የመታደስና የፍሬ ዓመት',
    theme_en: 'Year of Renewal & Fruitfulness',
    theme_sid: 'Haaro\'matenna Guma Laalate Diro',
    vision_am: 'በቃሉ የጸናች፣ በፍቅር የምታገለግልና ወንጌልን ለትውልድ የምታደርስ አጥቢያ ቤተክርስቲያን።',
    mission_am: 'ወንጌልን መስበክ፣ ደቀመዛሙርትን ማፍራት እና ማህበረሰቡን በፍቅር ማገልገል።',
    verse_ref: 'ኢሳይያስ 43:19',
    show_banner: false
  };
  let sealCache = { signature_file: '', seal_file: '', chair_name: 'Yaye Church Chairperson', apply_to_docs: true };
  let flagsCache = {};
  let lockedMonthsCache = new Set();

  async function refreshChairCaches() {
    try {
      const st = await qOne('SELECT * FROM portal_system_settings ORDER BY id DESC LIMIT 1');
      if (st) {
        sysSettings = {
          maintenance_mode: Boolean(st.maintenance_mode),
          maintenance_message: st.maintenance_message || sysSettings.maintenance_message,
          expense_threshold: Number(st.expense_threshold) || 0,
          low_balance_alert: Number(st.low_balance_alert) || 0
        };
      }
      const vs = await qOne('SELECT * FROM church_vision_theme ORDER BY id DESC LIMIT 1');
      if (vs) {
        visionCache = {
          year_ec: vs.year_ec || visionCache.year_ec,
          theme_am: vs.theme_am || visionCache.theme_am,
          theme_en: vs.theme_en || visionCache.theme_en,
          theme_sid: vs.theme_sid || visionCache.theme_sid,
          vision_am: vs.vision_am || visionCache.vision_am,
          mission_am: vs.mission_am || visionCache.mission_am,
          verse_ref: vs.verse_ref || visionCache.verse_ref,
          show_banner: Boolean(vs.show_banner)
        };
      }
      const sl = await qOne('SELECT * FROM chairperson_seal_settings ORDER BY id DESC LIMIT 1');
      if (sl) {
        sealCache = {
          signature_file: sl.signature_file || '',
          seal_file: sl.seal_file || '',
          chair_name: sl.chair_name || 'Yaye Church Chairperson',
          apply_to_docs: Boolean(sl.apply_to_docs)
        };
      }
      const fls = await q('SELECT flag_key, is_enabled FROM portal_feature_flags');
      const nextFlags = {};
      for (const f of fls) nextFlags[f.flag_key] = Boolean(f.is_enabled);
      flagsCache = nextFlags;

      const lms = await q('SELECT ym FROM locked_finance_months');
      lockedMonthsCache = new Set(lms.map(r => r.ym));
    } catch (_) {}
  }

  // Initialize all tables for the 25 Chairperson Executive Features
  const chReady = (async () => {
    await ready;
    try { await q('ALTER TABLE staff_users ADD COLUMN IF NOT EXISTS is_locked BOOLEAN DEFAULT FALSE'); } catch (_) {}

    await q(`CREATE TABLE IF NOT EXISTS church_vision_theme (id SERIAL PRIMARY KEY, year_ec TEXT, theme_am TEXT, theme_en TEXT, theme_sid TEXT, vision_am TEXT, mission_am TEXT, verse_ref TEXT, show_banner BOOLEAN DEFAULT FALSE, updated_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS board_votes (id SERIAL PRIMARY KEY, title TEXT NOT NULL, description TEXT, yes_count INT DEFAULT 0, no_count INT DEFAULT 0, abstain_count INT DEFAULT 0, voters_log TEXT DEFAULT '', status TEXT DEFAULT 'Open', archived_to_minutes BOOLEAN DEFAULT FALSE, eth_date TEXT, created_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS leadership_terms (id SERIAL PRIMARY KEY, leader_name TEXT NOT NULL, role_title TEXT NOT NULL, start_date DATE, end_date DATE, eth_term TEXT, handover_status TEXT DEFAULT 'Active', notes TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS department_kpis (id SERIAL PRIMARY KEY, eval_month TEXT NOT NULL, department TEXT NOT NULL, score_pct INT DEFAULT 80, strengths TEXT, improvements TEXT, evaluated_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS chairperson_seal_settings (id SERIAL PRIMARY KEY, signature_file TEXT, seal_file TEXT, chair_name TEXT, apply_to_docs BOOLEAN DEFAULT TRUE, updated_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS role_permissions (role TEXT PRIMARY KEY, can_view_reports BOOLEAN DEFAULT TRUE, can_edit_records BOOLEAN DEFAULT TRUE, can_delete_records BOOLEAN DEFAULT FALSE, can_export_csv BOOLEAN DEFAULT TRUE, can_broadcast BOOLEAN DEFAULT FALSE, updated_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS portal_feature_flags (flag_key TEXT PRIMARY KEY, label_am TEXT, label_en TEXT, is_enabled BOOLEAN DEFAULT TRUE, updated_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS portal_system_settings (id SERIAL PRIMARY KEY, maintenance_mode BOOLEAN DEFAULT FALSE, maintenance_message TEXT, expense_threshold NUMERIC(12,2) DEFAULT 5000, low_balance_alert NUMERIC(12,2) DEFAULT 10000, updated_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS staff_leaves (id SERIAL PRIMARY KEY, staff_name TEXT NOT NULL, role TEXT, leave_type TEXT DEFAULT 'Annual Leave', start_date TEXT, end_date TEXT, days_count INT DEFAULT 1, reason TEXT, status TEXT DEFAULT 'Pending', reviewed_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS capital_projects (id SERIAL PRIMARY KEY, project_name TEXT NOT NULL, phase TEXT DEFAULT 'Phase 1', contractor TEXT, budget_amount NUMERIC(14,2) DEFAULT 0, paid_amount NUMERIC(14,2) DEFAULT 0, completion_pct INT DEFAULT 0, status TEXT DEFAULT 'Active', notes TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS locked_finance_months (id SERIAL PRIMARY KEY, ym TEXT UNIQUE NOT NULL, locked_by TEXT, locked_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS partner_donors (id SERIAL PRIMARY KEY, partner_name TEXT NOT NULL, partner_type TEXT DEFAULT 'Diaspora Member', country_city TEXT, contact_info TEXT, total_support NUMERIC(14,2) DEFAULT 0, thank_you_sent BOOLEAN DEFAULT FALSE, notes TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS executive_memos (id SERIAL PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, priority TEXT DEFAULT 'Normal', seen_by TEXT DEFAULT '', created_by TEXT, eth_date TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS guest_preachers (id SERIAL PRIMARY KEY, preacher_name TEXT NOT NULL, home_church TEXT, phone TEXT, visit_date TEXT, sermon_topic TEXT, hospitality TEXT, honorarium NUMERIC(12,2) DEFAULT 0, status TEXT DEFAULT 'Scheduled', created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS synod_reports (id SERIAL PRIMARY KEY, quarter TEXT NOT NULL, report_type TEXT DEFAULT 'Quarterly Report', tithe_remittance NUMERIC(12,2) DEFAULT 0, reference_no TEXT, submitted_date TEXT, status TEXT DEFAULT 'Prepared', notes TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS reconciliation_cases (id SERIAL PRIMARY KEY, case_code TEXT UNIQUE NOT NULL, parties_code TEXT NOT NULL, category TEXT DEFAULT 'Mediation', assigned_elders TEXT, summary TEXT, resolution TEXT, status TEXT DEFAULT 'Open', eth_date TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS crisis_incidents (id SERIAL PRIMARY KEY, title TEXT NOT NULL, severity TEXT DEFAULT 'High', response_team TEXT, action_plan TEXT, status TEXT DEFAULT 'Active', eth_date TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS trash_bin (id SERIAL PRIMARY KEY, source_table TEXT NOT NULL, record_label TEXT NOT NULL, payload_json TEXT NOT NULL, deleted_by TEXT, eth_date TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS chairperson_notebook (id SERIAL PRIMARY KEY, title TEXT NOT NULL, entry_type TEXT DEFAULT 'Note', due_date TEXT, content TEXT, is_done BOOLEAN DEFAULT FALSE, eth_date TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);

    // Seed Role Permissions Matrix if empty
    const rpCount = await qOne('SELECT COUNT(*)::int AS c FROM role_permissions');
    if (!rpCount || rpCount.c === 0) {
      const roleSeeds = [
        ['secretary', true, true, true, true, true],
        ['treasurer', true, true, false, true, false],
        ['auditor', true, false, false, true, false],
        ['deacon', false, true, false, false, false],
        ['elders', true, true, false, false, true]
      ];
      for (const [r, v, e, d, x, b] of roleSeeds) {
        await q('INSERT INTO role_permissions (role, can_view_reports, can_edit_records, can_delete_records, can_export_csv, can_broadcast) VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (role) DO NOTHING', [r, v, e, d, x, b]);
      }
    }

    // Seed Feature Flags if empty
    const ffCount = await qOne('SELECT COUNT(*)::int AS c FROM portal_feature_flags');
    if (!ffCount || ffCount.c === 0) {
      const flagSeeds = [
        ['membership_form', 'የአባልነት ምዝገባ (#9)', 'Membership Registration (#9)'],
        ['special_gifts', 'ልዩ ስጦታ እና ቃል ኪዳን (#6)', 'Special Gifts & Pledges (#6)'],
        ['suggestions', 'የአስተያየት ሳጥን (#7)', 'Suggestion Box (#7)'],
        ['prayer_wall', 'የጸሎት ግድግዳ', 'Interactive Prayer Wall'],
        ['pastor_qa', 'የመጽሐፍ ቅዱስ ጥያቄና መልስ', 'Ask the Pastor Q&A'],
        ['my_portal', 'የአባላት የግል ገጽ (My Portal)', 'Member Self-Service Portal']
      ];
      for (const [k, am, en] of flagSeeds) {
        await q('INSERT INTO portal_feature_flags (flag_key, label_am, label_en, is_enabled) VALUES ($1,$2,$3,TRUE) ON CONFLICT (flag_key) DO NOTHING', [k, am, en]);
      }
    }

    await refreshChairCaches();
  })().catch(err => console.error('[Chairperson-25 Init Error]', err));

  // Export live helpers onto ctx for server-wide integration
  ctx.getChairSettings = () => ({ sysSettings, visionCache, sealCache, flagsCache, lockedMonthsCache });
  ctx.isFinanceMonthLocked = (ym) => lockedMonthsCache.has(String(ym || '').slice(0, 7));
  ctx.getExpenseThreshold = () => Number(sysSettings.expense_threshold) || 0;

  // Feature #22 Helper: Soft-Delete into Trash Bin before permanent DELETE
  ctx.moveToTrash = async (req, sourceTable, rowId, labelHint = '') => {
    try {
      await chReady;
      const allowed = ['members', 'finance_records', 'announcements', 'elders_requests', 'deacon_offerings'];
      if (!allowed.includes(sourceTable)) return false;
      const row = await qOne(`SELECT * FROM ${sourceTable} WHERE id=$1`, [rowId]);
      if (!row) return false;
      const eth = getEthiopianNow();
      const label = labelHint || row.full_name || row.title || row.category || row.requester_name || `${sourceTable} #${rowId}`;
      const actor = (req && req.session && req.session.user) ? req.session.user.full_name : 'Staff';
      await q('INSERT INTO trash_bin (source_table, record_label, payload_json, deleted_by, eth_date) VALUES ($1,$2,$3,$4,$5)', [
        sourceTable, String(label).slice(0, 180), JSON.stringify(row), actor, eth.ethDateShort
      ]);
      return true;
    } catch (_) { return false; }
  };

  // Global Middleware:
  //  1) Maintenance Mode (#9) — shields public pages while letting Chairperson & /login & /health pass
  //  2) Feature Flags (#8) — cleanly pauses disabled public modules
  //  3) Vision Year Theme Banner (#1) — auto-injects Year Theme strip on Home (/) when enabled
  app.use((req, res, next) => {
    const p = req.path || '/';
    const user = req.session && req.session.user;
    const isChair = user && user.role === 'chairperson';

    // Always allow static/health/login/logout
    if (p.startsWith('/health') || p.startsWith('/login') || p.startsWith('/logout') ||
        p.startsWith('/files/') || p.startsWith('/qr.png') || p.startsWith('/logo') ||
        p.startsWith('/premium-') || p.startsWith('/manifest') || p.startsWith('/sw.js')) {
      return next();
    }

    // Feature #9: Maintenance Mode enforcement
    if (sysSettings.maintenance_mode && !isChair) {
      const lang = getActiveLang(req);
      return res.status(503).send(`<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /><title>Maintenance — Yaye Church</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;700;800&display=swap" rel="stylesheet">
<style>body{font-family:'Noto Sans Ethiopic',sans-serif;min-height:100vh;margin:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#0d2149,#1d4ed8,#0f766e);color:#fff;padding:20px;text-align:center;} .box{max-width:520px;background:rgba(11,25,44,0.88);border:2px solid #d4af37;border-radius:24px;padding:34px 26px;box-shadow:0 24px 50px rgba(0,0,0,0.4);}</style>
</head><body>
  <div class="box">
    <img src="/logo.png" style="width:74px;height:74px;border-radius:50%;border:2.5px solid #d4af37;background:#fff;margin-bottom:12px;" onerror="this.style.display='none'" />
    <h1 style="margin:0 0 10px;color:#fef08a;">🛠️ ${L(lang, 'ፖርታሉ በመታደስ ላይ ነው', 'Portal Under Maintenance', 'Poortaale Haaroomsamanni No')}</h1>
    <p style="line-height:1.7;color:#e2e8f0;">${esc(sysSettings.maintenance_message)}</p>
    <div style="margin-top:20px;"><a href="/login?role=chairperson" style="background:#d4af37;color:#0b192c;padding:9px 18px;border-radius:999px;text-decoration:none;font-weight:800;font-size:0.86rem;">👑 ${L(lang, 'የሊቀመንበር መግቢያ', 'Chairperson Login', 'Umo E\'o')}</a></div>
  </div>
</body></html>`);
    }

    // Feature #8: Public Feature Flag enforcement (Chairperson can always preview)
    if (!isChair && req.method === 'GET') {
      const flagMap = [
        ['/membership-form', 'membership_form'],
        ['/special-gifts', 'special_gifts'],
        ['/suggestions', 'suggestions'],
        ['/prayer-wall', 'prayer_wall'],
        ['/pastor-qa', 'pastor_qa'],
        ['/my-portal', 'my_portal']
      ];
      for (const [prefix, key] of flagMap) {
        if (p.startsWith(prefix) && flagsCache[key] === false) {
          const lang = getActiveLang(req);
          return res.send(renderLayout(req, {
            title: 'Temporarily Paused',
            body: `${renderLangSwitcherBar(req, lang)}<div class="p-card" style="max-width:520px;margin:28px auto;text-align:center;"><div style="font-size:44px;">⏸️</div><h2>${L(lang, 'ይህ አገልግሎት ለጊዜው በሊቀመንበሩ ታግዷል', 'This service is temporarily paused by leadership', 'Kuni soqqansho yannate gede cufamino')}</h2><a href="/?lang=${lang}" class="btn-primary" style="text-decoration:none;display:inline-block;margin-top:10px;">&larr; ${L(lang, 'ወደ ዋናው ገጽ', 'Home', 'Umi Qoola')}</a></div>`
          }));
        }
      }
    }

    // Feature #1: Auto-inject Year Vision Theme Banner on Home (/) when enabled
    if (p === '/' && visionCache.show_banner) {
      const origSend = res.send.bind(res);
      res.send = function (body) {
        if (typeof body === 'string' && body.includes('<body')) {
          const lang = getActiveLang(req);
          const themeTxt = L(lang, visionCache.theme_am, visionCache.theme_en, visionCache.theme_sid);
          const strip = `
            <div class="no-print" style="background:linear-gradient(90deg,#131c4e,#7c4a03,#131c4e);color:#fef08a;padding:8px 16px;text-align:center;font-weight:800;font-size:0.86rem;border-bottom:2px solid #d4af37;">
              ✨ ${esc(visionCache.year_ec)} — «${esc(themeTxt)}» (${esc(visionCache.verse_ref)})
            </div>`;
          body = body.replace(/(<body[^>]*>)/i, `$1${strip}`);
        }
        return origSend(body);
      };
    }
    next();
  });

  // Shared Chairperson Executive Header Bar
  const chBar = (req, title, lang, backHref = '/chairperson/executive') => `
    ${renderLangSwitcherBar(req, lang)}
    <div class="no-print" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;background:linear-gradient(90deg,#131c4e,#2b2d8a,#7c4a03);color:#fff;padding:11px 16px;border-radius:16px;border:1.5px solid #f59e0b;margin-bottom:16px;box-shadow:0 10px 24px rgba(0,0,0,0.24);">
      <strong style="font-size:1rem;">${title}</strong>
      <div style="display:flex;gap:7px;flex-wrap:wrap;">
        <a href="${backHref}?lang=${lang}" class="yaye-pill yaye-pill-gold" style="text-decoration:none;">👑 ${L(lang, '25 Executive ማዕከል', '25 Executive Suite', '25 Executive')}</a>
        <a href="/chairperson?lang=${lang}" class="yaye-pill yaye-pill-blue" style="text-decoration:none;">&larr; ${L(lang, 'ሊቀመንበር ዳሽቦርድ', 'Chairperson Home', 'Umo Daashiboorde')}</a>
      </div>
    </div>`;

  // ===========================================================================
  // EXECUTIVE COMMAND HUB (/chairperson/executive) — Categorized Directory of all 25 Features
  // ===========================================================================
  app.get('/chairperson/executive', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const openVotes = (await qOne("SELECT COUNT(*)::int AS c FROM board_votes WHERE status='Open'"))?.c || 0;
    const pendingLeaves = (await qOne("SELECT COUNT(*)::int AS c FROM staff_leaves WHERE status='Pending'"))?.c || 0;
    const trashCount = (await qOne('SELECT COUNT(*)::int AS c FROM trash_bin'))?.c || 0;
    const lockedStaff = (await qOne('SELECT COUNT(*)::int AS c FROM staff_users WHERE is_locked=TRUE'))?.c || 0;

    const groups = [
      {
        head: '🏛️ ' + L(lang, '1. ስትራቴጂክ አመራር እና የቦርድ ውሳኔዎች (1–5)', '1. Strategic Leadership & Board Decisions (1–5)', '1. Massaagote nna Boordete Gumulo (1–5)'),
        grad: 'linear-gradient(135deg,#131c4e,#312e81)',
        items: [
          ['✨', L(lang, '1. የዓመቱ መሪ ቃል & ራዕይ', '1. Vision & Year Theme', '1. Diru Qaale & Ra\'ye'), '/chairperson/vision'],
          ['🗳️', L(lang, `2. የቦርድ ዲጂታል ድምፅ (${openVotes})`, `2. Board Voting (${openVotes})`, `2. Boordete Huuro (${openVotes})`), '/chairperson/board-votes'],
          ['⏳', L(lang, '3. የመሪዎች ዘመን ቆጣሪ', '3. Leadership Terms', '3. Loosu Yanna'), '/chairperson/terms'],
          ['🏅', L(lang, '4. የክፍሎች KPI ምዘና', '4. Dept KPI Scorecard', '4. Kiflete KPI'), '/chairperson/kpi'],
          ['✒️', L(lang, '5. ዲጂታል ፊርማ & ማህተም', '5. Digital Signature & Seal', '5. Furmaata & Maahatame'), '/chairperson/signature-seal']
        ]
      },
      {
        head: '🛡️ ' + L(lang, '2. የሲስተም ቁጥጥር፣ ፈቃድ እና ደህንነት (6–10)', '2. System Control, Permissions & Security (6–10)', '2. Gashshootenno Agarooshshe (6–10)'),
        grad: 'linear-gradient(135deg,#0c4a6e,#1d4ed8)',
        items: [
          ['🎛️', L(lang, '6. የመሪዎች ሥልጣን ቁጥጥር', '6. Role Permissions Matrix', '6. Loosu Qeecha'), '/chairperson/permissions'],
          ['🔒', L(lang, `7. የመሪ መለያ ማገጃ (${lockedStaff})`, `7. Staff Lock/Suspend (${lockedStaff})`, `7. Akawunte Cufa (${lockedStaff})`), '/chairperson/staff-locks'],
          ['🔘', L(lang, '8. የፖርታል ሞጁል ON/OFF', '8. Feature Flags ON/OFF', '8. Mojuule ON/OFF'), '/chairperson/feature-flags'],
          ['🛠️', L(lang, `9. የጥገና ሁነታ (${sysSettings.maintenance_mode ? 'ON' : 'OFF'})`, `9. Maintenance Mode (${sysSettings.maintenance_mode ? 'ON' : 'OFF'})`, '9. Haaroomsa'), '/chairperson/maintenance'],
          ['✈️', L(lang, `10. የዕረፍትና ጉዞ ፈቃድ (${pendingLeaves})`, `10. Leave & Travel (${pendingLeaves})`, `10. Fashsho (${pendingLeaves})`), '/chairperson/leaves']
        ]
      },
      {
        head: '💰 ' + L(lang, '3. ከፍተኛ የፋይናንስ ቁጥጥር እና ፕሮጀክቶች (11–15)', '3. Executive Finance & Capital Projects (11–15)', '3. Woxu Gashshootenno Proojekte (11–15)'),
        grad: 'linear-gradient(135deg,#064e3b,#b45309)',
        items: [
          ['🔐', L(lang, '11 & 13. የወጪ ገደብ & ወር መዝጊያ', '11 & 13. Dual-Sign & Period Lock', '11 & 13. Woxu Gade & Cufa'), '/chairperson/finance-controls'],
          ['🏗️', L(lang, '12. የሕንጻና ዋና ፕሮጀክቶች', '12. Capital Projects Tracker', '12. Jajju Proojekte'), '/chairperson/projects'],
          ['📈', L(lang, '14. የገንዘብ ፍሰት ትንበያ', '14. Cash-Flow Forecast', '14. Woxu Tilibo'), '/chairperson/cashflow'],
          ['🌍', L(lang, '15. የውጭ ለጋሾች & አጋሮች', '15. External Donors & Partners', '15. Kaa\'laano'), '/chairperson/partners']
        ]
      },
      {
        head: '📋 ' + L(lang, '4. የውስጥ መመሪያዎች፣ ዲሲፕሊን እና ግንኙነት (16–20)', '4. Memos, Guests, Synod & Crisis Care (16–20)', '4. Biddishsha, Wosinna & Siinoodose (16–20)'),
        grad: 'linear-gradient(135deg,#4c1d95,#9333ea)',
        items: [
          ['📨', L(lang, '16. የሊቀመንበር መመሪያ (Read Receipt)', '16. Executive Memos', '16. Biddishsha Sokka'), '/chairperson/memos'],
          ['🎙️', L(lang, '17. የእንግዳ ሰባኪዎች መዝገብ', '17. Guest Preachers', '17. Wosina Lallawaano'), '/chairperson/guests'],
          ['⛪', L(lang, '18. የዋና ቤ/ክ (ሲኖዶስ) ሪፖርት', '18. Synod & Head-Office', '18. Siinoodose Rippoorte'), '/chairperson/synod'],
          ['🕊️', L(lang, '19. ሚስጥራዊ እርቅ & ዲሲፕሊን', '19. Reconciliation Log', '19. Araara Borro'), '/chairperson/reconciliation'],
          ['🚨', L(lang, '20. አስቸኳይ ችግር ምላሽ', '20. Crisis Response Tracker', '20. Rakkino Hajo'), '/chairperson/crisis']
        ]
      },
      {
        head: '📊 ' + L(lang, '5. የሲስተም ጤንነት፣ መልሶ ማግኛ እና የጉባኤ ማቅረቢያ (21–25)', '5. Health, Recovery, Growth & Assembly Deck (21–25)', '5. Fayyimma, Qolla & Gubae (21–25)'),
        grad: 'linear-gradient(135deg,#7c2d12,#d97706)',
        items: [
          ['🖥️', L(lang, '21. የሲስተም ጤንነት & Storage', '21. System Health Monitor', '21. Sisteme Fayyimma'), '/chairperson/system-health'],
          ['🗑️', L(lang, `22. የተሰረዙ መመለሻ (${trashCount})`, `22. Trash Bin Recovery (${trashCount})`, `22. Baino Qolla (${trashCount})`), '/chairperson/trash'],
          ['📈', L(lang, '23. የአባላት ዕድገት & መቀነስ', '23. Growth & Retention', '23. Lophote Istaatistikse'), '/chairperson/growth'],
          ['📓', L(lang, '24. የሊቀመንበር ሚስጥራዊ ደብተር', '24. Private Notebook', '24. Umi Borro'), '/chairperson/notebook'],
          ['📽️', L(lang, '25. የሩብ ዓመት ጉባኤ ማቅረቢያ', '25. Quarterly Presentation', '25. Gubae Leellishsha'), '/chairperson/quarterly-presentation']
        ]
      }
    ];

    const body = `
      ${chBar(req, '👑 ' + L(lang, 'የሊቀመንበር 25 Executive የአመራር መገልገያዎች', 'Chairperson 25 Executive Command Suite', 'Umo 25 Executive Daashiboorde'), lang, '/chairperson')}
      ${groups.map(g => `
        <div class="adm-card">
          <h3 style="margin-top:0;">${g.head}</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;">
            ${g.items.map(([ic, lbl, href]) => `
              <a href="${href}?lang=${lang}" style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px 16px;min-height:72px;border-radius:20px 8px 20px 8px;background:${g.grad};color:#fff;text-decoration:none;font-weight:800;font-size:0.98rem;line-height:1.35;border:1.5px solid rgba(254,240,138,0.58);box-shadow:0 12px 24px rgba(0,0,0,0.22);box-sizing:border-box;">
                <span style="display:flex;align-items:center;gap:12px;"><span style="display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:14px;background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.3);font-size:1.5rem;flex-shrink:0;">${ic}</span><span>${esc(lbl)}</span></span>
                <span style="font-size:1.05rem;color:#fef08a;font-weight:900;">→</span>
              </a>`).join('')}
          </div>
        </div>`).join('')}`;
    res.send(renderLayout(req, { title: 'Chairperson 25 Executive Suite', body }));
  });

  // ===========================================================================
  // #1 VISION, MISSION & YEAR THEME MANAGER (/chairperson/vision)
  // ===========================================================================
  app.get('/chairperson/vision', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const v = visionCache;
    const body = `
      ${chBar(req, '✨ 1. ' + L(lang, 'የዓመቱ መሪ ቃል እና የራዕይ መቆጣጠሪያ', 'Vision, Mission & Year Theme Manager', 'Diru Qaale nna Ra\'ye'), lang)}
      <div class="adm-card">
        <form method="POST" action="/chairperson/vision/save?lang=${lang}">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;">
            <div><label><strong>${L(lang,'ዓመተ ምሕረት','Year (E.C.)','Diro')}</strong></label><input name="year_ec" value="${esc(v.year_ec)}" required /></div>
            <div><label><strong>${L(lang,'የጥቅስ ማጣቀሻ','Scripture Ref','Qaale')}</strong></label><input name="verse_ref" value="${esc(v.verse_ref)}" /></div>
          </div>
          <label><strong>✨ Year Theme (አማርኛ)</strong></label><input name="theme_am" value="${esc(v.theme_am)}" required />
          <label><strong>✨ Year Theme (English)</strong></label><input name="theme_en" value="${esc(v.theme_en)}" required />
          <label><strong>✨ Year Theme (Sidaamu Afoo)</strong></label><input name="theme_sid" value="${esc(v.theme_sid)}" />
          <label><strong>🔭 ${L(lang,'የአጥቢያው ራዕይ (Vision)','Church Vision','Ra\'ye')}</strong></label><textarea name="vision_am" rows="2">${esc(v.vision_am)}</textarea>
          <label><strong>🎯 ${L(lang,'የአጥቢያው ተልዕኮ (Mission)','Church Mission','Looso Mixo')}</strong></label><textarea name="mission_am" rows="2">${esc(v.mission_am)}</textarea>
          <label style="display:flex;align-items:center;gap:8px;font-weight:700;margin:8px 0 14px;">
            <input type="checkbox" name="show_banner" value="1" ${v.show_banner ? 'checked' : ''} style="width:auto;margin:0;" />
            📢 ${L(lang, 'በዋናው ገጽ አናት ላይ የዓመቱን መሪ ቃል ሪባን አሳይ', 'Show Year Theme Gold Banner on Home Page', 'Umi Qooli Aana Leellishi')}
          </label>
          <button type="submit" class="btn-success">💾 ${L(lang, 'አስቀምጥ', 'Save Vision & Theme', 'Maareessi')}</button>
        </form>
      </div>`;
    res.send(renderLayout(req, { title: 'Vision & Year Theme', body }));
  });

  app.post('/chairperson/vision/save', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const vals = [
      xss(req.body.year_ec || ''), xss(req.body.theme_am || ''), xss(req.body.theme_en || ''), xss(req.body.theme_sid || ''),
      xss(req.body.vision_am || ''), xss(req.body.mission_am || ''), xss(req.body.verse_ref || ''), Boolean(req.body.show_banner)
    ];
    const ex = await qOne('SELECT id FROM church_vision_theme ORDER BY id DESC LIMIT 1');
    if (ex) await q('UPDATE church_vision_theme SET year_ec=$1, theme_am=$2, theme_en=$3, theme_sid=$4, vision_am=$5, mission_am=$6, verse_ref=$7, show_banner=$8, updated_at=NOW() WHERE id=$9', [...vals, ex.id]);
    else await q('INSERT INTO church_vision_theme (year_ec, theme_am, theme_en, theme_sid, vision_am, mission_am, verse_ref, show_banner) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', vals);
    await refreshChairCaches();
    await logActivity(req, 'UPDATE_VISION', req.body.theme_am);
    res.redirect(`/chairperson/vision?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #2 BOARD EXECUTIVE DIGITAL VOTING (/chairperson/board-votes — ALL 6 ROLES VOTE)
  // ===========================================================================
  app.get('/chairperson/board-votes', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const motions = await q('SELECT * FROM board_votes ORDER BY id DESC LIMIT 30');
    const isChair = req.session.user.role === 'chairperson';
    const roleTag = req.session.user.role;

    const body = `
      ${chBar(req, '🗳️ 2. ' + L(lang, 'የአመራር ቦርድ ዲጂታል ድምፅ መስጫ (Board Voting)', 'Board Executive Digital Voting', 'Boordete Dijitaale Huuro'), lang, isChair ? '/chairperson/executive' : '/' + roleTag)}
      ${isChair ? `
        <div class="adm-card">
          <h3 style="margin-top:0;">+ ${L(lang, 'አዲስ የቦርድ ውሳኔ ሀሳብ (Motion) ክፈት', 'Open New Board Motion', 'Haaro Boordete Hedo Fani')}</h3>
          <form method="POST" action="/chairperson/board-votes/create?lang=${lang}">
            <input name="title" placeholder="${L(lang,'የውሳኔው ርዕስ (ለምሳሌ የድምፅ መሳሪያ ግዥ ማጽደቅ) *','Motion Title *','Hedo Umo *')}" required />
            <textarea name="description" rows="2" placeholder="${L(lang,'ዝርዝር ማብራሪያ...','Motion Details...','Tirto...')}"></textarea>
            <button type="submit" class="btn-primary">🗳️ ${L(lang,'ለድምፅ ክፈት','Open for Board Vote','Huuroho Fani')}</button>
          </form>
        </div>` : ''}

      ${motions.length ? motions.map(m => {
        const voters = String(m.voters_log || '').split(',').filter(Boolean);
        const alreadyVoted = voters.some(v => v.startsWith(roleTag + ':'));
        const tot = Math.max(1, (m.yes_count || 0) + (m.no_count || 0) + (m.abstain_count || 0));
        const yesPct = Math.round(((m.yes_count || 0) / tot) * 100);
        return `
          <div class="adm-card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
              <h3 style="margin:0;">🗳️ ${esc(m.title)}</h3>
              <span class="yaye-pill ${m.status === 'Open' ? 'yaye-pill-green' : 'yaye-pill-blue'}">${esc(m.status)} • ${esc(m.eth_date || '')}</span>
            </div>
            <p style="font-size:0.88rem;margin:6px 0 10px;">${esc(m.description || '')}</p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:0.86rem;font-weight:800;margin-bottom:8px;">
              <span style="color:#15803d;">✓ ${L(lang,'ደጋፊ','Support','Irkisa')}: ${m.yes_count} (${yesPct}%)</span>
              <span style="color:#dc2626;">✕ ${L(lang,'ተቃዋሚ','Oppose','Giwa')}: ${m.no_count}</span>
              <span style="color:#64748b;">⚪ ${L(lang,'ድምፀ ተዓቅቦ','Abstain','Sammi')}: ${m.abstain_count}</span>
            </div>
            <div style="font-size:0.78rem;color:#475569;margin-bottom:10px;">${L(lang,'ድምፅ የሰጡ','Voted','Huuro Uyino')}: ${esc(m.voters_log || '-')}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${(m.status === 'Open' && !alreadyVoted) ? `
                <form method="POST" action="/chairperson/board-votes/cast/${m.id}?vote=yes&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-green">✓ ${L(lang,'እደግፋለሁ','Support','Irkiseemmo')}</button></form>
                <form method="POST" action="/chairperson/board-votes/cast/${m.id}?vote=no&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕ ${L(lang,'እቃወማለሁ','Oppose','Giweemmo')}</button></form>
                <form method="POST" action="/chairperson/board-votes/cast/${m.id}?vote=abstain&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-amber">⚪ ${L(lang,'ተዓቅቦ','Abstain','Sammi')}</button></form>
              ` : (alreadyVoted ? `<span class="yaye-pill yaye-pill-blue">✓ ${L(lang,'ድምፅ ሰጥተዋል','You Voted','Huuro Uyitto')}</span>` : '')}
              ${(isChair && m.status === 'Open') ? `<form method="POST" action="/chairperson/board-votes/close/${m.id}?lang=${lang}" style="margin:0;margin-left:auto;"><button class="adm-btn-sm adm-btn-purple">📝 ${L(lang,'ዝጋና ወደ ቃለ-ጉባኤ አስገባ','Close & Archive to Minutes','Cufi & Qale-Gubaera Eessi')}</button></form>` : ''}
            </div>
          </div>`;
      }).join('') : `<div class="adm-card">${L(lang, 'እስካሁን የተከፈተ የቦርድ ድምፅ መስጫ የለም።', 'No board motions opened yet.', 'Boordete huuro dino.')}</div>`}`;
    res.send(renderLayout(req, { title: 'Board Executive Voting', body }));
  });

  app.post('/chairperson/board-votes/create', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    const eth = getEthiopianNow();
    await q('INSERT INTO board_votes (title, description, eth_date, created_by) VALUES ($1,$2,$3,$4)', [
      xss(req.body.title || ''), xss(req.body.description || ''), eth.ethDateShort, req.session.user.full_name
    ]);
    res.redirect(`/chairperson/board-votes?saved=1&lang=${lang}`);
  });

  app.post('/chairperson/board-votes/cast/:id', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    const m = await qOne('SELECT * FROM board_votes WHERE id=$1', [req.params.id]);
    const role = req.session.user.role;
    const v = req.query.vote;
    if (m && m.status === 'Open' && !String(m.voters_log || '').includes(role + ':')) {
      const col = v === 'yes' ? 'yes_count' : (v === 'no' ? 'no_count' : 'abstain_count');
      const newLog = (m.voters_log ? m.voters_log + ', ' : '') + `${role}:${v}`;
      await q(`UPDATE board_votes SET ${col} = ${col} + 1, voters_log = $1 WHERE id = $2`, [newLog, m.id]);
    }
    res.redirect(`/chairperson/board-votes?saved=1&lang=${lang}`);
  });

  app.post('/chairperson/board-votes/close/:id', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    const m = await qOne('SELECT * FROM board_votes WHERE id=$1', [req.params.id]);
    if (m && m.status === 'Open') {
      const outcome = (m.yes_count || 0) > (m.no_count || 0) ? 'PASSED' : 'NOT PASSED';
      await q("UPDATE board_votes SET status='Closed', archived_to_minutes=TRUE WHERE id=$1", [m.id]);
      await q('INSERT INTO meeting_minutes (committee, title, decisions, action_owner, status, created_by) VALUES ($1,$2,$3,$4,$5,$6)', [
        'Executive Board Vote', m.title, `Board Vote ${outcome} (Yes: ${m.yes_count}, No: ${m.no_count}, Abstain: ${m.abstain_count}). Voters: ${m.voters_log}`, 'Church Board', 'Completed', req.session.user.full_name
      ]);
      await logActivity(req, 'BOARD_VOTE_CLOSED', `${m.title} -> ${outcome}`);
    }
    res.redirect(`/chairperson/board-votes?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #3 LEADERSHIP TERM & HANDOVER TRACKER (/chairperson/terms)
  // ===========================================================================
  app.get('/chairperson/terms', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const terms = await q('SELECT * FROM leadership_terms ORDER BY end_date ASC, id DESC');
    const nowMs = Date.now();
    const body = `
      ${chBar(req, '⏳ 3. ' + L(lang, 'የመሪዎች የሥልጣን ዘመን እና ምርጫ ቆጣሪ', 'Leadership Term & Handover Tracker', 'Massaagaanote Loosu Yanna'), lang)}
      <div class="adm-card">
        <form method="POST" action="/chairperson/terms/add?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
          <input name="leader_name" placeholder="${L(lang,'የመሪው ሙሉ ስም *','Leader Full Name *','Massagaanchu Su\'ma *')}" required />
          <input name="role_title" placeholder="${L(lang,'ኃላፊነት (ለምሳሌ ሊቀመንበር) *','Position *','Looso *')}" required />
          <input type="date" name="start_date" required />
          <input type="date" name="end_date" required />
          <input name="eth_term" placeholder="${L(lang,'በኢትዮጵያ ዓ.ም (2018–2020)','Eth. Term (2018–2020)','Itiyophiyu Diro')}" />
          <button type="submit" class="btn-primary">+ ${L(lang,'ዘመን መዝግብ','Add Term','Borreessi')}</button>
        </form>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'መሪ & ድርሻ','Leader & Role','Massagaanchu')}</th><th>${L(lang,'የሥልጣን ዘመን','Term Dates','Yanna')}</th><th>${L(lang,'የቀረው ቀን','Countdown','Gate Barra')}</th><th></th></tr>
        ${terms.length ? terms.map(t => {
          const daysLeft = t.end_date ? Math.ceil((new Date(t.end_date).getTime() - nowMs) / 86400000) : 0;
          const pill = daysLeft <= 0 ? 'yaye-pill-red' : (daysLeft <= 90 ? 'yaye-pill-gold' : 'yaye-pill-green');
          const lbl = daysLeft <= 0 ? L(lang, 'ዘመኑ አብቅቷል!', 'Term Ended!', 'Jeefamino!') : `${daysLeft} ${L(lang, 'ቀናት ቀሩ', 'days left', 'barra gate')}`;
          return `<tr><td><strong>${esc(t.leader_name)}</strong><br/><small>${esc(t.role_title)}</small></td><td>${esc(String(t.start_date || '').slice(0, 10))} → ${esc(String(t.end_date || '').slice(0, 10))}<br/><small>${esc(t.eth_term || '')}</small></td><td><span class="yaye-pill ${pill}">${lbl}</span></td><td><form method="POST" action="/chairperson/terms/delete/${t.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`;
        }).join('') : `<tr><td colspan="4">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Leadership Terms', body }));
  });
  app.post('/chairperson/terms/add', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('INSERT INTO leadership_terms (leader_name, role_title, start_date, end_date, eth_term) VALUES ($1,$2,$3,$4,$5)', [
      xss(req.body.leader_name || ''), xss(req.body.role_title || ''), req.body.start_date || null, req.body.end_date || null, xss(req.body.eth_term || '')
    ]);
    res.redirect(`/chairperson/terms?saved=1&lang=${lang}`);
  });
  app.post('/chairperson/terms/delete/:id', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('DELETE FROM leadership_terms WHERE id=$1', [req.params.id]);
    res.redirect(`/chairperson/terms?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #4 DEPARTMENT MONTHLY KPI SCORECARD (/chairperson/kpi)
  // ===========================================================================
  app.get('/chairperson/kpi', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const rows = await q('SELECT * FROM department_kpis ORDER BY id DESC LIMIT 40');
    const latestMap = {};
    for (const r of [...rows].reverse()) latestMap[r.department] = r.score_pct;
    const curM = new Date().toISOString().slice(0, 7);

    const body = `
      ${chBar(req, '🏅 4. ' + L(lang, 'የአገልግሎት ክፍሎች ወርሃዊ አፈጻጸም ምዘና (Department KPI)', 'Department Monthly KPI Scorecard', 'Kiflete Aganu KPI'), lang)}
      <div class="adm-card">
        <form method="POST" action="/chairperson/kpi/add?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
          <input type="month" name="eval_month" value="${curM}" required />
          <select name="department">
            <option value="Secretary / ጸሐፊ">Secretary / ጸሐፊ</option>
            <option value="Treasurer / ገንዘብ ያዥ">Treasurer / ገንዘብ ያዥ</option>
            <option value="Auditor / ኦዲተር">Auditor / ኦዲተር</option>
            <option value="Deacons / ዲያቆናት">Deacons / ዲያቆናት</option>
            <option value="Elders / ሽማግሌዎች">Elders / ሽማግሌዎች</option>
            <option value="Choir / መዘምራን">Choir / መዘምራን</option>
            <option value="Sunday School / ሰንበት ት/ቤት">Sunday School / ሰንበት ት/ቤት</option>
          </select>
          <input type="number" name="score_pct" min="0" max="100" value="85" placeholder="Score (0–100) *" required />
          <input name="strengths" placeholder="${L(lang,'ጠንካራ ጎን','Strengths','Jajjabina')}" />
          <input name="improvements" placeholder="${L(lang,'መሻሻል ያለበት','To Improve','Woyyaawanno')}" />
          <button type="submit" class="btn-success">+ ${L(lang,'ውጤት መዝግብ','Save KPI','Borreessi')}</button>
        </form>
      </div>
      <div class="adm-card">
        <h3 style="margin-top:0;">📊 ${L(lang, 'የክፍሎች ንጽጽር ግራፍ', 'Department Performance Chart', 'Kiflete Giraafe')}</h3>
        <div style="position:relative;max-width:440px;height:200px;margin:0 auto;"><canvas id="kpiChart"></canvas></div>
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
        <script>
          new Chart(document.getElementById('kpiChart'), {
            type: 'bar',
            data: {
              labels: ${JSON.stringify(Object.keys(latestMap).length ? Object.keys(latestMap) : ['No Evaluations'])},
              datasets: [{ label: 'KPI Score (%)', data: ${JSON.stringify(Object.keys(latestMap).length ? Object.values(latestMap) : [0])}, backgroundColor: '#1e3a8a', borderRadius: 6 }]
            },
            options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, max: 100 } } }
          });
        </script>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ወር','Month','Agana')}</th><th>${L(lang,'ክፍል','Department','Kifle')}</th><th>${L(lang,'ውጤት (%)','Score','Guma')}</th><th>${L(lang,'ጠንካራ & መሻሻል ያለበት','Notes','Xawishsha')}</th></tr>
        ${rows.length ? rows.map(r => `<tr><td>${esc(r.eval_month)}</td><td><strong>${esc(r.department)}</strong></td><td><span class="yaye-pill ${r.score_pct >= 80 ? 'yaye-pill-green' : (r.score_pct >= 60 ? 'yaye-pill-gold' : 'yaye-pill-red')}">${r.score_pct}%</span></td><td>✅ ${esc(r.strengths || '-')}<br/>🔧 ${esc(r.improvements || '-')}</td></tr>`).join('') : `<tr><td colspan="4">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Department KPIs', body }));
  });
  app.post('/chairperson/kpi/add', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('INSERT INTO department_kpis (eval_month, department, score_pct, strengths, improvements, evaluated_by) VALUES ($1,$2,$3,$4,$5,$6)', [
      xss(req.body.eval_month || ''), xss(req.body.department || ''), Math.min(100, Math.max(0, parseInt(req.body.score_pct, 10) || 0)),
      xss(req.body.strengths || ''), xss(req.body.improvements || ''), req.session.user.full_name
    ]);
    res.redirect(`/chairperson/kpi?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #5 DIGITAL SIGNATURE & OFFICIAL SEAL MANAGER (/chairperson/signature-seal)
  // ===========================================================================
  app.get('/chairperson/signature-seal', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const s = sealCache;
    const body = `
      ${chBar(req, '✒️ 5. ' + L(lang, 'የሊቀመንበር ዲጂታል ፊርማና ኦፊሴላዊ ማህተም', 'Digital Signature & Official Church Seal', 'Furmaata nna Maahatame'), lang)}
      <div class="adm-card">
        <form method="POST" action="/chairperson/signature-seal/save?lang=${lang}" enctype="multipart/form-data">
          <label><strong>${L(lang,'የሊቀመንበር ሙሉ ስም (ለህትመት)','Chairperson Printed Name','Umo Su\'ma')}</strong></label>
          <input name="chair_name" value="${esc(s.chair_name)}" required />
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;">
            <div>
              <label><strong>✒️ ${L(lang,'የዲጂታል ፊርማ ምስል (PNG)','Digital Signature Image (PNG)','Furmaata Foto')}</strong></label>
              <input type="file" name="signature" accept="image/*" />
              ${s.signature_file ? `<img src="/files/${encodeURIComponent(s.signature_file)}" style="max-height:70px;border:1px solid #cbd5e1;padding:4px;border-radius:8px;background:#fff;" />` : ''}
            </div>
            <div>
              <label><strong>🏛️ ${L(lang,'የቤተክርስቲያኑ ማህተም ምስል (PNG)','Official Church Seal (PNG)','Maahatame Foto')}</strong></label>
              <input type="file" name="seal" accept="image/*" />
              ${s.seal_file ? `<img src="/files/${encodeURIComponent(s.seal_file)}" style="max-height:70px;border:1px solid #cbd5e1;padding:4px;border-radius:8px;background:#fff;" />` : ''}
            </div>
          </div>
          <label style="display:flex;align-items:center;gap:8px;font-weight:700;margin:10px 0 14px;">
            <input type="checkbox" name="apply_to_docs" value="1" ${s.apply_to_docs ? 'checked' : ''} style="width:auto;margin:0;" />
            ✓ ${L(lang, 'በኦፊሴላዊ ሪፖርቶችና የጉባኤ ሰነዶች ላይ በራሱ እንዲታተም ፍቀድ', 'Auto-apply signature & seal on official reports & presentations', 'Ofisiyale sanadootera horonsi\'ri')}
          </label>
          <button type="submit" class="btn-success">💾 ${L(lang,'ፊርማና ማህተም አስቀምጥ','Save Signature & Seal','Maareessi')}</button>
        </form>
      </div>`;
    res.send(renderLayout(req, { title: 'Digital Signature & Seal', body }));
  });

  app.post('/chairperson/signature-seal/save', requireRole('chairperson'), upload.fields([{ name: 'signature', maxCount: 1 }, { name: 'seal', maxCount: 1 }]), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const sigFile = (req.files && req.files.signature && req.files.signature[0]) ? await saveFileToDb(req.files.signature[0]) : sealCache.signature_file;
    const sealFile = (req.files && req.files.seal && req.files.seal[0]) ? await saveFileToDb(req.files.seal[0]) : sealCache.seal_file;
    const chairName = xss(req.body.chair_name || 'Yaye Church Chairperson');
    const apply = Boolean(req.body.apply_to_docs);
    const ex = await qOne('SELECT id FROM chairperson_seal_settings ORDER BY id DESC LIMIT 1');
    if (ex) await q('UPDATE chairperson_seal_settings SET signature_file=$1, seal_file=$2, chair_name=$3, apply_to_docs=$4, updated_at=NOW() WHERE id=$5', [sigFile, sealFile, chairName, apply, ex.id]);
    else await q('INSERT INTO chairperson_seal_settings (signature_file, seal_file, chair_name, apply_to_docs) VALUES ($1,$2,$3,$4)', [sigFile, sealFile, chairName, apply]);
    await refreshChairCaches();
    res.redirect(`/chairperson/signature-seal?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #6 ROLE PERMISSIONS MATRIX (/chairperson/permissions)
  // ===========================================================================
  app.get('/chairperson/permissions', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const perms = await q('SELECT * FROM role_permissions ORDER BY role ASC');
    const body = `
      ${chBar(req, '🎛️ 6. ' + L(lang, 'የመሪዎች ዝርዝር የሥልጣን መቆጣጠሪያ (Role Permissions Matrix)', 'Role Permissions Matrix', 'Massaagaanote Loosu Qeecha'), lang)}
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'መሪ (Role)','Role','Looso')}</th><th>${L(lang,'ሪፖርት ማየት','View Reports','Rippoorte')}</th><th>${L(lang,'ማስተካከል','Edit','Soorri')}</th><th>${L(lang,'ማጥፋት','Delete','Huni')}</th><th>${L(lang,'Excel Export','Export CSV','CSV')}</th><th>${L(lang,'Telegram ስርጭት','Broadcast','Telegram')}</th><th></th></tr>
        ${perms.map(p => `
          <tr>
            <td><strong>${esc(p.role.toUpperCase())}</strong></td>
            <td colspan="6">
              <form method="POST" action="/chairperson/permissions/save/${esc(p.role)}?lang=${lang}" style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin:0;">
                <label style="display:flex;align-items:center;gap:4px;"><input type="checkbox" name="can_view_reports" value="1" ${p.can_view_reports ? 'checked' : ''} style="width:auto;margin:0;" /> Reports</label>
                <label style="display:flex;align-items:center;gap:4px;"><input type="checkbox" name="can_edit_records" value="1" ${p.can_edit_records ? 'checked' : ''} style="width:auto;margin:0;" /> Edit</label>
                <label style="display:flex;align-items:center;gap:4px;"><input type="checkbox" name="can_delete_records" value="1" ${p.can_delete_records ? 'checked' : ''} style="width:auto;margin:0;" /> Delete</label>
                <label style="display:flex;align-items:center;gap:4px;"><input type="checkbox" name="can_export_csv" value="1" ${p.can_export_csv ? 'checked' : ''} style="width:auto;margin:0;" /> CSV</label>
                <label style="display:flex;align-items:center;gap:4px;"><input type="checkbox" name="can_broadcast" value="1" ${p.can_broadcast ? 'checked' : ''} style="width:auto;margin:0;" /> Broadcast</label>
                <button class="adm-btn-sm adm-btn-green">💾 Save</button>
              </form>
            </td>
          </tr>`).join('')}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Role Permissions', body }));
  });

  app.post('/chairperson/permissions/save/:role', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('UPDATE role_permissions SET can_view_reports=$1, can_edit_records=$2, can_delete_records=$3, can_export_csv=$4, can_broadcast=$5, updated_at=NOW() WHERE role=$6', [
      Boolean(req.body.can_view_reports), Boolean(req.body.can_edit_records), Boolean(req.body.can_delete_records), Boolean(req.body.can_export_csv), Boolean(req.body.can_broadcast), xss(req.params.role || '')
    ]);
    await logActivity(req, 'UPDATE_PERMISSIONS', `Role ${req.params.role}`);
    res.redirect(`/chairperson/permissions?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #7 STAFF ACCOUNT LOCK / SUSPEND (/chairperson/staff-locks)
  // ===========================================================================
  app.get('/chairperson/staff-locks', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const users = await q('SELECT id, role, username, full_name, COALESCE(is_locked, FALSE) AS is_locked FROM staff_users ORDER BY id ASC');
    const body = `
      ${chBar(req, '🔒 7. ' + L(lang, 'የመሪ መለያ ጊዜያዊ ማገጃ (Staff Account Lock)', 'Staff Account Lock / Suspend Control', 'Massaagaanote Akawunte Cufa'), lang)}
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ድርሻ','Role','Looso')}</th><th>Username</th><th>${L(lang,'ሙሉ ስም','Full Name','Su\'ma')}</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th><th>${L(lang,'እርምጃ','Action','Looso')}</th></tr>
        ${users.map(u => `
          <tr>
            <td><strong>${esc(u.role.toUpperCase())}</strong></td><td><code>${esc(u.username)}</code></td><td>${esc(u.full_name)}</td>
            <td>${u.is_locked ? '<span class="yaye-pill yaye-pill-red">🔒 Locked</span>' : '<span class="yaye-pill yaye-pill-green">🔓 Active</span>'}</td>
            <td>
              ${u.role !== 'chairperson' ? `<form method="POST" action="/chairperson/staff-locks/toggle/${u.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm ${u.is_locked ? 'adm-btn-green' : 'adm-btn-red'}">${u.is_locked ? '🔓 Unlock' : '🔒 Lock Account'}</button></form>` : '<small>Super Admin</small>'}
            </td>
          </tr>`).join('')}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Staff Account Locks', body }));
  });

  app.post('/chairperson/staff-locks/toggle/:id', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q("UPDATE staff_users SET is_locked = NOT COALESCE(is_locked, FALSE) WHERE id=$1 AND role <> 'chairperson'", [req.params.id]);
    await logActivity(req, 'TOGGLE_STAFF_LOCK', `Toggled lock on staff #${req.params.id}`);
    res.redirect(`/chairperson/staff-locks?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #8 PORTAL FEATURE FLAGS ON/OFF (/chairperson/feature-flags)
  // ===========================================================================
  app.get('/chairperson/feature-flags', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const flags = await q('SELECT * FROM portal_feature_flags ORDER BY flag_key ASC');
    const body = `
      ${chBar(req, '🔘 8. ' + L(lang, 'የፖርታል ሞጁሎች ማብሪያ / ማጥፊያ (Feature Flags ON/OFF)', 'Portal Feature Flags ON/OFF', 'Poortaale Mojuule ON/OFF'), lang)}
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'አገልግሎት','Portal Module','Soqqansho')}</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th><th>${L(lang,'ቀይር','Toggle','Soorri')}</th></tr>
        ${flags.map(f => `
          <tr>
            <td><strong>${esc(L(lang, f.label_am, f.label_en, f.label_am))}</strong><br/><small><code>${esc(f.flag_key)}</code></small></td>
            <td>${f.is_enabled ? '<span class="yaye-pill yaye-pill-green">🟢 ON (Open)</span>' : '<span class="yaye-pill yaye-pill-red">⏸️ OFF (Paused)</span>'}</td>
            <td><form method="POST" action="/chairperson/feature-flags/toggle/${encodeURIComponent(f.flag_key)}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm ${f.is_enabled ? 'adm-btn-red' : 'adm-btn-green'}">${f.is_enabled ? '⏸️ Turn OFF' : '▶️ Turn ON'}</button></form></td>
          </tr>`).join('')}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Feature Flags', body }));
  });

  app.post('/chairperson/feature-flags/toggle/:key', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('UPDATE portal_feature_flags SET is_enabled = NOT is_enabled, updated_at=NOW() WHERE flag_key=$1', [xss(req.params.key || '')]);
    await refreshChairCaches();
    res.redirect(`/chairperson/feature-flags?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #9 MAINTENANCE MODE SWITCH (/chairperson/maintenance)
  // ===========================================================================
  app.get('/chairperson/maintenance', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const s = sysSettings;
    const body = `
      ${chBar(req, '🛠️ 9. ' + L(lang, 'የጥገና ሁነታ (Maintenance Mode Switch)', 'Maintenance Mode Switch', 'Poortaale Haaroomsa'), lang)}
      <div class="adm-card" style="border-left:5px solid ${s.maintenance_mode ? '#dc2626' : '#15803d'};">
        <h3 style="margin-top:0;">${L(lang,'አሁን ያለው ሁኔታ','Current Status','Gara')}: ${s.maintenance_mode ? '<span class="yaye-pill yaye-pill-red">🛠️ ON — Public Locked</span>' : '<span class="yaye-pill yaye-pill-green">🟢 OFF — Live for Everyone</span>'}</h3>
        <form method="POST" action="/chairperson/maintenance/save?lang=${lang}">
          <label><strong>${L(lang,'ለምዕመናን የሚታይ መልዕክት','Public Maintenance Message','Egensiisa Sokka')}</strong></label>
          <textarea name="maintenance_message" rows="3">${esc(s.maintenance_message)}</textarea>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="submit" name="mode" value="on" class="btn-primary" style="background:#dc2626 !important;">🛠️ ${L(lang,'የጥገና ሁነታን አብራ (Turn ON)','Enable Maintenance Mode','ON Assi')}</button>
            <button type="submit" name="mode" value="off" class="btn-success">🟢 ${L(lang,'ፖርታሉን ክፈት (Turn OFF)','Disable & Go Live','OFF Assi')}</button>
          </div>
        </form>
      </div>`;
    res.send(renderLayout(req, { title: 'Maintenance Mode', body }));
  });

  app.post('/chairperson/maintenance/save', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const isOn = req.body.mode === 'on';
    const msg = xss(req.body.maintenance_message || sysSettings.maintenance_message);
    const ex = await qOne('SELECT id FROM portal_system_settings ORDER BY id DESC LIMIT 1');
    if (ex) await q('UPDATE portal_system_settings SET maintenance_mode=$1, maintenance_message=$2, updated_at=NOW() WHERE id=$3', [isOn, msg, ex.id]);
    else await q('INSERT INTO portal_system_settings (maintenance_mode, maintenance_message) VALUES ($1,$2)', [isOn, msg]);
    await refreshChairCaches();
    await logActivity(req, 'MAINTENANCE_MODE', isOn ? 'ENABLED' : 'DISABLED');
    res.redirect(`/chairperson/maintenance?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #10 STAFF LEAVE & MINISTRY TRAVEL APPROVAL (/chairperson/leaves — ALL STAFF SUBMIT, CHAIR APPROVES)
  // ===========================================================================
  app.get('/chairperson/leaves', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const rows = await q('SELECT * FROM staff_leaves ORDER BY id DESC LIMIT 50');
    const isChair = req.session.user.role === 'chairperson';
    const body = `
      ${chBar(req, '✈️ 10. ' + L(lang, 'የቋሚ አገልጋዮች የዕረፍትና ጉዞ ፈቃድ (Leave & Travel)', 'Staff Leave & Ministry Travel Approval', 'Soqqamaanote Fashsho'), lang, isChair ? '/chairperson/executive' : '/' + req.session.user.role)}
      <div class="adm-card">
        <h3 style="margin-top:0;">+ ${L(lang,'የዕረፍት ወይም የአገልግሎት ጉዞ ፈቃድ ጠይቅ','Request Leave or Ministry Travel','Fashsho Xa\'mi')}</h3>
        <form method="POST" action="/chairperson/leaves/add?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
          <input name="staff_name" value="${esc(req.session.user.full_name)}" placeholder="${L(lang,'ስም *','Staff Name *','Su\'ma *')}" required />
          <select name="leave_type">
            <option value="Annual Leave / ዓመታዊ ዕረፍት">${L(lang,'ዓመታዊ ዕረፍት','Annual Leave','Diru Fashsho')}</option>
            <option value="Ministry Travel / የአገልግሎት ጉዞ">${L(lang,'የአገልግሎት ጉዞ','Ministry Travel','Soqqanshote Doogo')}</option>
            <option value="Sick Leave / የሕመም ፈቃድ">${L(lang,'የሕመም ፈቃድ','Sick Leave','Xissote Fashsho')}</option>
            <option value="Emergency / አስቸኳይ ፈቃድ">${L(lang,'አስቸኳይ ፈቃድ','Emergency Leave','Rakkino Fashsho')}</option>
          </select>
          <input type="date" name="start_date" required />
          <input type="date" name="end_date" required />
          <input type="number" name="days_count" value="2" min="1" placeholder="Days" />
          <input name="reason" placeholder="${L(lang,'ምክንያት *','Reason *','Korkaata *')}" required />
          <button type="submit" class="btn-primary">📤 ${L(lang,'ፈቃድ ጠይቅ','Submit','Soyi')}</button>
        </form>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'አገልጋይ','Staff','Soqqamaanchu')}</th><th>${L(lang,'ዓይነት & ቀናት','Type & Dates','Gosa & Barra')}</th><th>${L(lang,'ምክንያት','Reason','Korkaata')}</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th>${isChair ? '<th></th>' : ''}</tr>
        ${rows.length ? rows.map(r => `
          <tr>
            <td><strong>${esc(r.staff_name)}</strong><br/><small>${esc(r.role || '')}</small></td>
            <td>${esc(r.leave_type)}<br/><small>${esc(r.start_date)} → ${esc(r.end_date)} (${r.days_count}d)</small></td>
            <td>${esc(r.reason || '-')}</td>
            <td><span class="yaye-pill ${r.status === 'Approved' ? 'yaye-pill-green' : (r.status === 'Rejected' ? 'yaye-pill-red' : 'yaye-pill-gold')}">${esc(r.status)}</span></td>
            ${isChair ? `<td style="display:flex;gap:4px;">${r.status === 'Pending' ? `<form method="POST" action="/chairperson/leaves/decide/${r.id}?act=Approved&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-green">✓</button></form><form method="POST" action="/chairperson/leaves/decide/${r.id}?act=Rejected&lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form>` : esc(r.reviewed_by || '')}</td>` : ''}
          </tr>`).join('') : `<tr><td colspan="5">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Leave & Travel', body }));
  });
  app.post('/chairperson/leaves/add', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('INSERT INTO staff_leaves (staff_name, role, leave_type, start_date, end_date, days_count, reason) VALUES ($1,$2,$3,$4,$5,$6,$7)', [
      xss(req.body.staff_name || req.session.user.full_name), req.session.user.role, xss(req.body.leave_type || 'Leave'),
      xss(req.body.start_date || ''), xss(req.body.end_date || ''), parseInt(req.body.days_count, 10) || 1, xss(req.body.reason || '')
    ]);
    res.redirect(`/chairperson/leaves?saved=1&lang=${lang}`);
  });
  app.post('/chairperson/leaves/decide/:id', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    const st = req.query.act === 'Approved' ? 'Approved' : 'Rejected';
    await q('UPDATE staff_leaves SET status=$1, reviewed_by=$2 WHERE id=$3', [st, req.session.user.full_name, req.params.id]);
    res.redirect(`/chairperson/leaves?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #11 & #13 DUAL-SIGN EXPENSE THRESHOLD + MONTHLY FINANCIAL PERIOD LOCK (/chairperson/finance-controls)
  // ===========================================================================
  app.get('/chairperson/finance-controls', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const locked = await q('SELECT * FROM locked_finance_months ORDER BY ym DESC');
    const curM = new Date().toISOString().slice(0, 7);
    const body = `
      ${chBar(req, '🔐 11 & 13. ' + L(lang, 'የከፍተኛ ወጪ ገደብ (Dual-Sign) እና የሂሳብ ወር መዝጊያ (Period Lock)', 'Dual-Sign Expense Threshold & Monthly Period Lock', 'Woxu Gade nna Aganu Cufa'), lang)}
      <div class="adm-grid-2">
        <div class="adm-card">
          <h3 style="margin-top:0;">💳 11. ${L(lang, 'የከፍተኛ ወጪ ገደብ (Dual-Sign Expense Threshold)', 'Dual-Sign Expense Threshold (ETB)', 'Jajjabba Fulo Gade')}</h3>
          <p style="font-size:0.86rem;">${L(lang, 'ገንዘብ ያዡ ከዚህ መጠን በላይ ወጪ ሲያስገባ በቀጥታ ከመውጣቱ በፊት ለሊቀመንበሩ ማጽደቂያ (Pending Approval) ይተላለፋል።', 'Any Treasurer expense above this ETB amount automatically requires Chairperson approval before posting.', 'Woxu amadaanchu konne gade aleenni fulo eessiro umi kaajjisha hasiissanno.')}</p>
          <form method="POST" action="/chairperson/finance-controls/threshold?lang=${lang}">
            <label><strong>${L(lang,'የወጪ ገደብ (ETB — 0 ከሆነ ገደብ የለም)','Dual-Sign Threshold (ETB)','Fulo Gade (ETB)')}</strong></label>
            <input type="number" step="100" name="expense_threshold" value="${sysSettings.expense_threshold}" required />
            <label><strong>${L(lang,'የዝቅተኛ ቀሪ ሂሳብ ማስጠንቀቂያ ገደብ (ETB)','Low-Balance Alert Threshold (ETB)','Ajino Woxu Gade (ETB)')}</strong></label>
            <input type="number" step="100" name="low_balance_alert" value="${sysSettings.low_balance_alert}" required />
            <button type="submit" class="btn-success">💾 ${L(lang,'ገደቦችን አስቀምጥ','Save Thresholds','Maareessi')}</button>
          </form>
        </div>

        <div class="adm-card">
          <h3 style="margin-top:0;">🔒 13. ${L(lang, 'የሂሳብ ወር መዝጊያ ቁልፍ (Monthly Financial Period Lock)', 'Lock Audited Financial Month', 'Aganu Woxe Cufi')}</h3>
          <p style="font-size:0.86rem;">${L(lang, 'የተቆለፈ ወር ሂሳብ በማንም ሊቀየር ወይም ሊሰረዝ አይችልም።', 'Records in a locked month cannot be edited or deleted by non-chairperson roles.', 'Cufamino agani woxu borro soorrama didandiitanno.')}</p>
          <form method="POST" action="/chairperson/finance-controls/lock-month?lang=${lang}" style="display:flex;gap:8px;flex-wrap:wrap;">
            <input type="month" name="ym" value="${curM}" required style="flex:1;margin:0;" />
            <button type="submit" class="btn-primary" style="background:#dc2626 !important;">🔒 ${L(lang,'ወሩን ቆልፍ','Lock Month','Agana Cufi')}</button>
          </form>
          <table class="adm-table" style="margin-top:12px;">
            <tr><th>${L(lang,'የተቆለፈ ወር','Locked Month','Cufamino Agana')}</th><th>${L(lang,'የቆለፈው','Locked By','Cufinohu')}</th><th></th></tr>
            ${locked.length ? locked.map(l => `<tr><td><strong>🔒 ${esc(l.ym)}</strong></td><td>${esc(l.locked_by || '-')}</td><td><form method="POST" action="/chairperson/finance-controls/unlock-month/${l.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-green">🔓 Unlock</button></form></td></tr>`).join('') : `<tr><td colspan="3">${L(lang,'የተቆለፈ ወር የለም።','No locked months.','Cufamino agani dino.')}</td></tr>`}
          </table>
        </div>
      </div>`;
    res.send(renderLayout(req, { title: 'Finance Controls', body }));
  });

  app.post('/chairperson/finance-controls/threshold', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const thr = Math.max(0, parseFloat(req.body.expense_threshold) || 0);
    const low = Math.max(0, parseFloat(req.body.low_balance_alert) || 0);
    const ex = await qOne('SELECT id FROM portal_system_settings ORDER BY id DESC LIMIT 1');
    if (ex) await q('UPDATE portal_system_settings SET expense_threshold=$1, low_balance_alert=$2, updated_at=NOW() WHERE id=$3', [thr, low, ex.id]);
    else await q('INSERT INTO portal_system_settings (expense_threshold, low_balance_alert) VALUES ($1,$2)', [thr, low]);
    await refreshChairCaches();
    await logActivity(req, 'FINANCE_THRESHOLD', `Threshold=${thr}, LowAlert=${low}`);
    res.redirect(`/chairperson/finance-controls?saved=1&lang=${lang}`);
  });

  app.post('/chairperson/finance-controls/lock-month', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    const ym = xss(String(req.body.ym || '').slice(0, 7));
    if (/^\d{4}-\d{2}$/.test(ym)) {
      await q('INSERT INTO locked_finance_months (ym, locked_by) VALUES ($1,$2) ON CONFLICT (ym) DO NOTHING', [ym, req.session.user.full_name]);
      await refreshChairCaches();
      await logActivity(req, 'LOCK_FINANCE_MONTH', ym);
    }
    res.redirect(`/chairperson/finance-controls?saved=1&lang=${lang}`);
  });

  app.post('/chairperson/finance-controls/unlock-month/:id', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('DELETE FROM locked_finance_months WHERE id=$1', [req.params.id]);
    await refreshChairCaches();
    res.redirect(`/chairperson/finance-controls?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #12 CAPITAL PROJECTS TRACKER (/chairperson/projects)
  // ===========================================================================
  app.get('/chairperson/projects', requireRole('chairperson', 'treasurer', 'auditor'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const projs = await q('SELECT * FROM capital_projects ORDER BY id DESC LIMIT 40');
    const isChair = req.session.user.role === 'chairperson';
    const body = `
      ${chBar(req, '🏗️ 12. ' + L(lang, 'የሕንጻ ግንባታና ዋና ፕሮጀክቶች ክትትል (Capital Projects)', 'Capital Projects & Building Phase Tracker', 'Jajju Proojektoota Harunsa'), lang, isChair ? '/chairperson/executive' : '/' + req.session.user.role)}
      ${isChair ? `
        <div class="adm-card">
          <form method="POST" action="/chairperson/projects/add?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
            <input name="project_name" placeholder="${L(lang,'የፕሮጀክቱ ስም (ለምሳሌ ዋና አዳራሽ ግንባታ) *','Project Name *','Proojekte Su\'ma *')}" required />
            <select name="phase"><option value="Phase 1">Phase 1</option><option value="Phase 2">Phase 2</option><option value="Phase 3">Phase 3</option><option value="Finishing">Finishing</option></select>
            <input name="contractor" placeholder="${L(lang,'ኮንትራክተር / አቅራቢ','Contractor / Vendor','Kontiraaktera')}" />
            <input type="number" step="0.01" name="budget_amount" placeholder="${L(lang,'ጠቅላላ በጀት (ETB) *','Budget (ETB) *','Bajete *')}" required />
            <input type="number" step="0.01" name="paid_amount" value="0" placeholder="${L(lang,'የተከፈለ (ETB)','Paid (ETB)','Baatino')}" />
            <input type="number" name="completion_pct" value="10" min="0" max="100" placeholder="% Complete" />
            <button type="submit" class="btn-success">+ ${L(lang,'ፕሮጀክት መዝግብ','Add Project','Ledi')}</button>
          </form>
        </div>` : ''}
      ${projs.length ? projs.map(p => {
        const rem = Math.max(0, Number(p.budget_amount) - Number(p.paid_amount));
        return `
          <div class="adm-card">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
              <h3 style="margin:0;">🏗️ ${esc(p.project_name)} <span class="yaye-pill yaye-pill-blue">${esc(p.phase)}</span></h3>
              <span class="yaye-pill yaye-pill-green">${p.completion_pct || 0}% ${L(lang,'ተጠናቋል','Complete','Jeefamino')}</span>
            </div>
            <div style="font-size:0.86rem;margin:6px 0;">👷 ${esc(p.contractor || '-')} • <strong>${L(lang,'በጀት','Budget','Bajete')}:</strong> ${money(p.budget_amount)} | <strong>${L(lang,'የተከፈለ','Paid','Baatino')}:</strong> ${money(p.paid_amount)} | <strong style="color:#dc2626;">${L(lang,'ቀሪ','Remaining','Gate')}:</strong> ${money(rem)} ETB</div>
            <div class="adm-bar-bg"><div class="adm-bar-fill" style="width:${Math.min(100, p.completion_pct || 0)}%;background:#15803d;"></div></div>
            ${isChair ? `
              <form method="POST" action="/chairperson/projects/update/${p.id}?lang=${lang}" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;align-items:center;">
                <select name="phase" style="width:auto;padding:4px;margin:0;"><option value="Phase 1" ${p.phase === 'Phase 1' ? 'selected' : ''}>Phase 1</option><option value="Phase 2" ${p.phase === 'Phase 2' ? 'selected' : ''}>Phase 2</option><option value="Phase 3" ${p.phase === 'Phase 3' ? 'selected' : ''}>Phase 3</option><option value="Completed" ${p.phase === 'Completed' ? 'selected' : ''}>Completed</option></select>
                <input type="number" step="0.01" name="paid_amount" value="${p.paid_amount}" style="width:110px;padding:4px;margin:0;" />
                <input type="number" name="completion_pct" value="${p.completion_pct || 0}" min="0" max="100" style="width:65px;padding:4px;margin:0;" />%
                <button class="adm-btn-sm adm-btn-green">💾 Update</button>
              </form>` : ''}
          </div>`;
      }).join('') : `<div class="adm-card">${L(lang,'የተመዘገበ ዋና ፕሮጀክት የለም።','No capital projects yet.','Proojekte dino.')}</div>`}`;
    res.send(renderLayout(req, { title: 'Capital Projects', body }));
  });
  app.post('/chairperson/projects/add', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('INSERT INTO capital_projects (project_name, phase, contractor, budget_amount, paid_amount, completion_pct) VALUES ($1,$2,$3,$4,$5,$6)', [
      xss(req.body.project_name || ''), xss(req.body.phase || 'Phase 1'), xss(req.body.contractor || ''),
      parseFloat(req.body.budget_amount) || 0, parseFloat(req.body.paid_amount) || 0, Math.min(100, parseInt(req.body.completion_pct, 10) || 0)
    ]);
    res.redirect(`/chairperson/projects?saved=1&lang=${lang}`);
  });
  app.post('/chairperson/projects/update/:id', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('UPDATE capital_projects SET phase=$1, paid_amount=$2, completion_pct=$3 WHERE id=$4', [
      xss(req.body.phase || 'Phase 1'), parseFloat(req.body.paid_amount) || 0, Math.min(100, parseInt(req.body.completion_pct, 10) || 0), req.params.id
    ]);
    res.redirect(`/chairperson/projects?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #14 CASH-FLOW FORECAST & LOW-BALANCE ALERT (/chairperson/cashflow)
  // ===========================================================================
  app.get('/chairperson/cashflow', requireRole('chairperson', 'treasurer', 'auditor'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const totInc = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Income'"))?.s || 0);
    const totExp = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Expense'"))?.s || 0);
    const curBal = totInc - totExp;
    const m3 = await q(`
      SELECT TO_CHAR(tx_date, 'YYYY-MM') AS ym,
             COALESCE(SUM(CASE WHEN tx_type='Income' THEN amount ELSE 0 END), 0) AS inc,
             COALESCE(SUM(CASE WHEN tx_type='Expense' THEN amount ELSE 0 END), 0) AS exp
      FROM finance_records GROUP BY ym ORDER BY ym DESC LIMIT 3
    `);
    const denom = Math.max(1, m3.length);
    const avgInc = m3.reduce((s, r) => s + Number(r.inc), 0) / denom;
    const avgExp = m3.reduce((s, r) => s + Number(r.exp), 0) / denom;
    const avgNet = avgInc - avgExp;
    const proj1 = curBal + avgNet;
    const proj2 = curBal + avgNet * 2;
    const proj3 = curBal + avgNet * 3;
    const isLow = curBal < (sysSettings.low_balance_alert || 0);

    const body = `
      ${chBar(req, '📈 14. ' + L(lang, 'የገንዘብ ፍሰት ትንበያ እና ዝቅተኛ ቀሪ ሂሳብ ማስጠንቀቂያ (Cash-Flow Forecast)', '3-Month Cash-Flow Forecast & Low-Balance Alert', '3 Aganu Woxu Tilibo'), lang)}
      ${isLow ? `<div class="adm-alert-red">🚨 <strong>${L(lang,'የዝቅተኛ ቀሪ ሂሳብ ማስጠንቀቂያ!','LOW BALANCE WARNING!','AJINO WOXU QORQORRO!')}</strong> ${L(lang,'አሁን ያለው ቀሪ ሂሳብ','Current balance','Xa noo woxe')} (${money(curBal)} ETB) ${L(lang,'ከተቀመጠው ገደብ በታች ነው','is below your safety threshold','gado aaniidi')} (${money(sysSettings.low_balance_alert)} ETB).</div>` : ''}
      <div class="yaye-stats-row">
        <div class="yaye-stat-card"><div class="yaye-stat-val">${money(curBal)}</div><div class="yaye-stat-lbl">${L(lang,'አሁን ያለው ቀሪ','Current Balance','Xa Gate')}</div></div>
        <div class="yaye-stat-card"><div class="yaye-stat-val">${money(avgInc)}</div><div class="yaye-stat-lbl">${L(lang,'አማካይ ወርሃዊ ገቢ','Avg Monthly Inc','Mereerimu Eo')}</div></div>
        <div class="yaye-stat-card"><div class="yaye-stat-val">${money(avgExp)}</div><div class="yaye-stat-lbl">${L(lang,'አማካይ ወርሃዊ ወጪ','Avg Monthly Exp','Mereerimu Fulo')}</div></div>
        <div class="yaye-stat-card"><div class="yaye-stat-val">${money(proj3)}</div><div class="yaye-stat-lbl">${L(lang,'ከ3 ወር በኋላ ትንበያ','3-Month Forecast','3 Agani Gede')}</div></div>
      </div>
      <div class="adm-card">
        <h3 style="margin-top:0;">📈 ${L(lang, 'የሚቀጥሉት 3 ወራት የቀሪ ሂሳብ ትንበያ ግራፍ', '3-Month Projected Cash Balance Chart', '3 Agani Woxu Tilibo Giraafe')}</h3>
        <div style="position:relative;max-width:440px;height:200px;margin:0 auto;"><canvas id="cfChart"></canvas></div>
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
        <script>
          new Chart(document.getElementById('cfChart'), {
            type: 'line',
            options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
            data: {
              labels: ['Now', '+1 Month', '+2 Months', '+3 Months'],
              datasets: [{ label: 'Projected Balance (ETB)', data: [${curBal.toFixed(2)}, ${proj1.toFixed(2)}, ${proj2.toFixed(2)}, ${proj3.toFixed(2)}], borderColor: '#059669', backgroundColor: 'rgba(5,150,105,0.16)', fill: true, tension: 0.3 }]
            }
          });
        </script>
      </div>`;
    res.send(renderLayout(req, { title: 'Cash-Flow Forecast', body }));
  });

  // ===========================================================================
  // #15 EXTERNAL DONORS & PARTNER CHURCHES (/chairperson/partners)
  // ===========================================================================
  app.get('/chairperson/partners', requireRole('chairperson', 'treasurer'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const rows = await q('SELECT * FROM partner_donors ORDER BY id DESC LIMIT 50');
    const body = `
      ${chBar(req, '🌍 15. ' + L(lang, 'የውጭ ለጋሾችና አጋር ቤተክርስቲያናት መዝገብ (Partners & Diaspora)', 'External Donors & Partner Churches', 'Kaa\'laano nna Jaalla Beetete Kiristaane'), lang)}
      <div class="adm-card">
        <form method="POST" action="/chairperson/partners/add?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
          <input name="partner_name" placeholder="${L(lang,'የለጋሹ / ቤተክርስቲያን ስም *','Partner / Donor Name *','Kaa\'laanchu Su\'ma *')}" required />
          <select name="partner_type"><option value="Diaspora Member">Diaspora / ዲያስፖራ</option><option value="Partner Church">Partner Church / አጋር ቤ/ክ</option><option value="Mission Organization">Mission Org / ሚሲዮን</option></select>
          <input name="country_city" placeholder="${L(lang,'ሀገር / ከተማ','Country / City','Gobba / Quchuma')}" />
          <input name="contact_info" placeholder="${L(lang,'ስልክ / ኢሜይል','Phone / Email','Bilbila / Imeele')}" />
          <input type="number" step="0.01" name="total_support" value="0" placeholder="Support (ETB)" />
          <button type="submit" class="btn-primary">+ ${L(lang,'መዝግብ','Add Partner','Ledi')}</button>
        </form>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'አጋር & ሀገር','Partner & Location','Kaa\'laanchu')}</th><th>${L(lang,'መገናኛ','Contact','Bilbila')}</th><th>${L(lang,'ድጋፍ (ETB)','Support','Kaa\'lo')}</th><th>${L(lang,'የምስጋና ደብዳቤ','Thank-You','Galata')}</th></tr>
        ${rows.length ? rows.map(p => `<tr><td><strong>${esc(p.partner_name)}</strong><br/><small>${esc(p.partner_type)} • ${esc(p.country_city || '-')}</small></td><td>${esc(p.contact_info || '-')}</td><td><strong>${money(p.total_support)}</strong></td><td>${p.thank_you_sent ? '<span class="yaye-pill yaye-pill-green">✓ Sent</span>' : `<form method="POST" action="/chairperson/partners/thanks/${p.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-amber">✉️ Mark Sent</button></form>`}</td></tr>`).join('') : `<tr><td colspan="4">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Partner Donors', body }));
  });
  app.post('/chairperson/partners/add', requireRole('chairperson', 'treasurer'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('INSERT INTO partner_donors (partner_name, partner_type, country_city, contact_info, total_support) VALUES ($1,$2,$3,$4,$5)', [
      xss(req.body.partner_name || ''), xss(req.body.partner_type || ''), xss(req.body.country_city || ''), xss(req.body.contact_info || ''), parseFloat(req.body.total_support) || 0
    ]);
    res.redirect(`/chairperson/partners?saved=1&lang=${lang}`);
  });
  app.post('/chairperson/partners/thanks/:id', requireRole('chairperson', 'treasurer'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('UPDATE partner_donors SET thank_you_sent=TRUE WHERE id=$1', [req.params.id]);
    res.redirect(`/chairperson/partners?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #16 EXECUTIVE INTERNAL MEMOS + READ RECEIPTS (/chairperson/memos — ALL 6 ROLES)
  // ===========================================================================
  app.get('/chairperson/memos', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const memos = await q('SELECT * FROM executive_memos ORDER BY id DESC LIMIT 30');
    const isChair = req.session.user.role === 'chairperson';
    const myRole = req.session.user.role;
    const body = `
      ${chBar(req, '📨 16. ' + L(lang, 'የሊቀመንበር የውስጥ መመሪያዎች (Executive Memos + Read Receipts)', 'Executive Internal Memos & Read Receipts', 'Umo Biddishsha Sokka'), lang, isChair ? '/chairperson/executive' : '/' + myRole)}
      ${isChair ? `
        <div class="adm-card">
          <form method="POST" action="/chairperson/memos/add?lang=${lang}">
            <div style="display:grid;grid-template-columns:2fr 1fr;gap:8px;">
              <input name="title" placeholder="${L(lang,'የመመሪያው ርዕስ *','Memo Subject *','Biddishshu Umo *')}" required />
              <select name="priority"><option value="Normal">Normal</option><option value="Urgent">🚨 Urgent / አስቸኳይ</option></select>
            </div>
            <textarea name="body" rows="3" placeholder="${L(lang,'ለ5ቱ የአመራር ክፍሎች የሚተላለፍ የሥራ መመሪያ *','Internal directive for church leadership *','Biddishshu sokka *')}" required></textarea>
            <button type="submit" class="btn-primary">📨 ${L(lang,'መመሪያ ላክ','Send Executive Memo','Biddishsha Soyi')}</button>
          </form>
        </div>` : ''}
      ${memos.length ? memos.map(m => {
        const seenArr = String(m.seen_by || '').split(',').map(s => s.trim()).filter(Boolean);
        const iSaw = seenArr.includes(myRole);
        return `
          <div class="adm-card" style="border-left:5px solid ${m.priority === 'Urgent' ? '#dc2626' : '#1e3a8a'};">
            <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
              <h3 style="margin:0;">📨 ${esc(m.title)}</h3>
              <span class="yaye-pill ${m.priority === 'Urgent' ? 'yaye-pill-red' : 'yaye-pill-blue'}">${esc(m.priority)} • ${esc(m.eth_date || '')}</span>
            </div>
            <p style="line-height:1.65;margin:8px 0 12px;">${esc(m.body)}</p>
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-size:0.82rem;">
              <span style="color:#15803d;font-weight:700;">👁️ ${L(lang,'ያነበቡት','Seen by','Nabbabino')}: ${esc(seenArr.join(', ') || '-')}</span>
              ${!iSaw ? `<form method="POST" action="/chairperson/memos/seen/${m.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-green">✓ ${L(lang,'አንብቤያለሁ (Mark Read)','Mark as Read','Nabbaboommo')}</button></form>` : `<span class="yaye-pill yaye-pill-green">✓ Read</span>`}
            </div>
          </div>`;
      }).join('') : `<div class="adm-card">${L(lang,'የተላከ የውስጥ መመሪያ የለም።','No internal memos yet.','Biddishshu sokka dino.')}</div>`}`;
    res.send(renderLayout(req, { title: 'Executive Memos', body }));
  });
  app.post('/chairperson/memos/add', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    const eth = getEthiopianNow();
    await q('INSERT INTO executive_memos (title, body, priority, seen_by, created_by, eth_date) VALUES ($1,$2,$3,$4,$5,$6)', [
      xss(req.body.title || ''), xss(req.body.body || ''), xss(req.body.priority || 'Normal'), 'chairperson', req.session.user.full_name, eth.ethDateShort
    ]);
    res.redirect(`/chairperson/memos?saved=1&lang=${lang}`);
  });
  app.post('/chairperson/memos/seen/:id', requireRole('chairperson', 'secretary', 'treasurer', 'auditor', 'deacon', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    const m = await qOne('SELECT seen_by FROM executive_memos WHERE id=$1', [req.params.id]);
    const role = req.session.user.role;
    if (m) {
      const arr = String(m.seen_by || '').split(',').map(s => s.trim()).filter(Boolean);
      if (!arr.includes(role)) {
        arr.push(role);
        await q('UPDATE executive_memos SET seen_by=$1 WHERE id=$2', [arr.join(', '), req.params.id]);
      }
    }
    res.redirect(`/chairperson/memos?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #17 GUEST PREACHERS & VISITING MINISTERS (/chairperson/guests)
  // ===========================================================================
  app.get('/chairperson/guests', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const rows = await q('SELECT * FROM guest_preachers ORDER BY id DESC LIMIT 40');
    const body = `
      ${chBar(req, '🎙️ 17. ' + L(lang, 'የእንግዳ ሰባኪዎች መጋበዣ መዝገብ (Guest Preachers)', 'Guest Preachers & Visiting Ministers', 'Wosina Lallawaano Borro'), lang)}
      <div class="adm-card">
        <form method="POST" action="/chairperson/guests/add?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
          <input name="preacher_name" placeholder="${L(lang,'የእንግዳ ሰባኪው ስም *','Guest Preacher Name *','Lallawaanchu Su\'ma *')}" required />
          <input name="home_church" placeholder="${L(lang,'የመጡበት ቤተክርስቲያን','Home Church','Daggino Beetete Kiristaane')}" />
          <input name="phone" placeholder="${L(lang,'ስልክ','Phone','Bilbila')}" />
          <input name="visit_date" placeholder="${L(lang,'የአገልግሎት ቀን','Visit Date','Barra')}" />
          <input name="sermon_topic" placeholder="${L(lang,'የትምህርት ርዕስ','Topic / Theme','Lallawu Umo')}" />
          <input name="hospitality" placeholder="${L(lang,'ማረፊያ / አስተናጋጅ','Hospitality Host','Wosinsha')}" />
          <input type="number" step="0.01" name="honorarium" value="0" placeholder="Honorarium (ETB)" />
          <button type="submit" class="btn-primary">+ ${L(lang,'መዝግብ','Schedule Guest','Borreessi')}</button>
        </form>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ቀን','Date','Barra')}</th><th>${L(lang,'ሰባኪ & አጥቢያ','Preacher & Church','Lallawaanchu')}</th><th>${L(lang,'ርዕስ & ማረፊያ','Topic & Host','Umo & Wosinsha')}</th><th>${L(lang,'አበል','Honorarium','Abela')}</th><th></th></tr>
        ${rows.length ? rows.map(g => `<tr><td><strong>${esc(g.visit_date || '-')}</strong></td><td><strong>${esc(g.preacher_name)}</strong><br/><small>${esc(g.home_church || '')} • ${esc(g.phone || '')}</small></td><td>${esc(g.sermon_topic || '-')}<br/><small>🏨 ${esc(g.hospitality || '-')}</small></td><td>${money(g.honorarium)} ETB</td><td><form method="POST" action="/chairperson/guests/delete/${g.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('') : `<tr><td colspan="5">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Guest Preachers', body }));
  });
  app.post('/chairperson/guests/add', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('INSERT INTO guest_preachers (preacher_name, home_church, phone, visit_date, sermon_topic, hospitality, honorarium) VALUES ($1,$2,$3,$4,$5,$6,$7)', [
      xss(req.body.preacher_name || ''), xss(req.body.home_church || ''), xss(req.body.phone || ''), xss(req.body.visit_date || ''),
      xss(req.body.sermon_topic || ''), xss(req.body.hospitality || ''), parseFloat(req.body.honorarium) || 0
    ]);
    res.redirect(`/chairperson/guests?saved=1&lang=${lang}`);
  });
  app.post('/chairperson/guests/delete/:id', requireRole('chairperson', 'secretary'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('DELETE FROM guest_preachers WHERE id=$1', [req.params.id]);
    res.redirect(`/chairperson/guests?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #18 SYNOD & HEAD-OFFICE LIAISON (/chairperson/synod)
  // ===========================================================================
  app.get('/chairperson/synod', requireRole('chairperson', 'secretary', 'treasurer'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const rows = await q('SELECT * FROM synod_reports ORDER BY id DESC LIMIT 40');
    const body = `
      ${chBar(req, '⛪ 18. ' + L(lang, 'የዋና ቤተክርስቲያን / ሲኖዶስ ሪፖርት መዝገብ (Synod Liaison)', 'Synod & Head-Office Quarterly Liaison', 'Siinoodose Rippoorte Borro'), lang)}
      <div class="adm-card">
        <form method="POST" action="/chairperson/synod/add?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
          <input name="quarter" placeholder="${L(lang,'ሩብ ዓመት (ለምሳሌ Q1 2019 ዓ.ም) *','Quarter (e.g., Q1 2019 E.C.) *','3 Agana *')}" required />
          <select name="report_type"><option value="Quarterly Report">Quarterly Report / ሩብ ዓመት ሪፖርት</option><option value="Tithe Remittance">Head-Office Remittance / የዋና ጽ/ቤት መዋጮ</option><option value="Annual Census">Annual Statistics / ዓመታዊ ቆጠራ</option></select>
          <input type="number" step="0.01" name="tithe_remittance" value="0" placeholder="Remittance (ETB)" />
          <input name="reference_no" placeholder="${L(lang,'የባንክ / ደብዳቤ ቁጥር','Bank / Letter Ref','Ref')}" />
          <select name="status"><option value="Prepared">Prepared</option><option value="Submitted">Submitted / ተልኳል</option><option value="Acknowledged">Acknowledged / ተረጋግጧል</option></select>
          <button type="submit" class="btn-success">+ ${L(lang,'መዝግብ','Save Record','Borreessi')}</button>
        </form>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ሩብ ዓመት','Quarter','Yanna')}</th><th>${L(lang,'ዓይነት','Type','Gosa')}</th><th>${L(lang,'መዋጮ (ETB)','Remittance','Woxe')}</th><th>Ref</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th></tr>
        ${rows.length ? rows.map(s => `<tr><td><strong>${esc(s.quarter)}</strong></td><td>${esc(s.report_type)}</td><td>${money(s.tithe_remittance)} ETB</td><td><code>${esc(s.reference_no || '-')}</code></td><td><span class="yaye-pill ${s.status === 'Acknowledged' ? 'yaye-pill-green' : 'yaye-pill-blue'}">${esc(s.status)}</span></td></tr>`).join('') : `<tr><td colspan="5">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Synod Liaison', body }));
  });
  app.post('/chairperson/synod/add', requireRole('chairperson', 'secretary', 'treasurer'), async (req, res) => {
    const lang = getActiveLang(req);
    const eth = getEthiopianNow();
    await q('INSERT INTO synod_reports (quarter, report_type, tithe_remittance, reference_no, submitted_date, status) VALUES ($1,$2,$3,$4,$5,$6)', [
      xss(req.body.quarter || ''), xss(req.body.report_type || ''), parseFloat(req.body.tithe_remittance) || 0, xss(req.body.reference_no || ''), eth.ethDateShort, xss(req.body.status || 'Prepared')
    ]);
    res.redirect(`/chairperson/synod?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #19 CONFIDENTIAL RECONCILIATION & DISCIPLINE LOG (/chairperson/reconciliation — CHAIR + ELDERS ONLY)
  // ===========================================================================
  app.get('/chairperson/reconciliation', requireRole('chairperson', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const rows = await q('SELECT * FROM reconciliation_cases ORDER BY id DESC LIMIT 40');
    const body = `
      ${chBar(req, '🕊️ 19. ' + L(lang, 'ሚስጥራዊ የእርቅና ዲሲፕሊን ማህደር (Confidential — Chair & Elders Only)', 'Confidential Reconciliation & Discipline Log', 'Maaxamino Araara Borro'), lang, req.session.user.role === 'chairperson' ? '/chairperson/executive' : '/elders')}
      <div class="adm-card" style="border-left:5px solid #7c3aed;">
        <p style="margin:0 0 10px;font-size:0.84rem;color:#581c87;font-weight:700;">🔒 ${L(lang,'ይህ ገጽ ለሊቀመንበሩ እና ለሽማግሌዎች ብቻ የሚታይ ሚስጥራዊ ማህደር ነው።','Strictly confidential: visible only to Chairperson and Elders Council.','Kuni qooli umohonna cimeeyyete calla leellanno.')}</p>
        <form method="POST" action="/chairperson/reconciliation/add?lang=${lang}">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
            <input name="parties_code" placeholder="${L(lang,'የባለጉዳዮች ኮድ / ስም *','Parties / Case Ref *','Hajo Koode *')}" required />
            <select name="category"><option value="Family Mediation">Family Mediation / የቤተሰብ እርቅ</option><option value="Member Reconciliation">Member Reconciliation / የአባላት እርቅ</option><option value="Church Discipline">Church Discipline / የቤተክርስቲያን ሥርዓት</option></select>
            <input name="assigned_elders" placeholder="${L(lang,'የተመደቡ ሽማግሌዎች','Assigned Elders','Cimeeyye')}" />
          </div>
          <textarea name="summary" rows="2" placeholder="${L(lang,'ሚስጥራዊ ማጠቃለያ...','Confidential summary...','Maaxamino tirto...')}" required></textarea>
          <button type="submit" class="btn-primary">🕊️ ${L(lang,'ጉዳይ መዝግብ','Log Case','Borreessi')}</button>
        </form>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ኮድ & ቀን','Code & Date','Koode')}</th><th>${L(lang,'ጉዳይ & ሽማግሌዎች','Case & Elders','Hajo')}</th><th>${L(lang,'ውሳኔ & ሁኔታ','Resolution & Status','Gumulo')}</th></tr>
        ${rows.length ? rows.map(c => `
          <tr>
            <td><code>${esc(c.case_code)}</code><br/><small>${esc(c.eth_date || '')}</small></td>
            <td><strong>${esc(c.parties_code)}</strong> (${esc(c.category)})<br/><small>👥 ${esc(c.assigned_elders || '-')}</small><br/>${esc(c.summary || '')}</td>
            <td>
              <form method="POST" action="/chairperson/reconciliation/update/${c.id}?lang=${lang}" style="margin:0;">
                <input name="resolution" value="${esc(c.resolution || '')}" placeholder="${L(lang,'ውሳኔ...','Resolution...','Gumulo...')}" style="padding:4px;margin-bottom:4px;" />
                <div style="display:flex;gap:4px;">
                  <select name="status" style="width:auto;padding:3px;margin:0;"><option value="Open" ${c.status === 'Open' ? 'selected' : ''}>Open</option><option value="In Mediation" ${c.status === 'In Mediation' ? 'selected' : ''}>In Mediation</option><option value="Reconciled" ${c.status === 'Reconciled' ? 'selected' : ''}>Reconciled</option></select>
                  <button class="adm-btn-sm adm-btn-green">Save</button>
                </div>
              </form>
            </td>
          </tr>`).join('') : `<tr><td colspan="3">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Confidential Reconciliation', body }));
  });
  app.post('/chairperson/reconciliation/add', requireRole('chairperson', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    const eth = getEthiopianNow();
    const code = 'REC-' + crypto.randomInt(1000, 9999);
    await q('INSERT INTO reconciliation_cases (case_code, parties_code, category, assigned_elders, summary, eth_date) VALUES ($1,$2,$3,$4,$5,$6)', [
      code, xss(req.body.parties_code || ''), xss(req.body.category || ''), xss(req.body.assigned_elders || ''), xss(req.body.summary || ''), eth.ethDateShort
    ]);
    res.redirect(`/chairperson/reconciliation?saved=1&lang=${lang}`);
  });
  app.post('/chairperson/reconciliation/update/:id', requireRole('chairperson', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('UPDATE reconciliation_cases SET resolution=$1, status=$2 WHERE id=$3', [xss(req.body.resolution || ''), xss(req.body.status || 'Open'), req.params.id]);
    res.redirect(`/chairperson/reconciliation?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #20 CRISIS & RAPID RESPONSE TRACKER (/chairperson/crisis)
  // ===========================================================================
  app.get('/chairperson/crisis', requireRole('chairperson', 'elders', 'deacon', 'secretary'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const rows = await q('SELECT * FROM crisis_incidents ORDER BY id DESC LIMIT 30');
    const body = `
      ${chBar(req, '🚨 20. ' + L(lang, 'የአስቸኳይ ችግር ምላሽ ማስተባበሪያ (Crisis Response Tracker)', 'Crisis & Rapid Response Tracker', 'Rakkino Hajo Qinaawisha'), lang)}
      <div class="adm-card">
        <form method="POST" action="/chairperson/crisis/add?lang=${lang}">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
            <input name="title" placeholder="${L(lang,'የተከሰተው ችግር ርዕስ *','Incident Title *','Rakkote Umo *')}" required />
            <select name="severity"><option value="Critical">🔴 Critical / እጅግ አስቸኳይ</option><option value="High">🟠 High / ከፍተኛ</option><option value="Medium">🟡 Medium / መካከለኛ</option></select>
            <input name="response_team" placeholder="${L(lang,'የአስቸኳይ ኮሚቴ አባላት','Response Team','Kaa\'lanno Gaamo')}" />
          </div>
          <textarea name="action_plan" rows="2" placeholder="${L(lang,'የመፍትሔ እርምጃ ዕቅድ *','Rapid Response Action Plan *','Tarkaanfe Mixo *')}" required></textarea>
          <button type="submit" class="btn-primary" style="background:#dc2626 !important;">🚨 ${L(lang,'አስቸኳይ ምላሽ ጀምር','Log Crisis Response','Hanafi')}</button>
        </form>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ቀን & ደረጃ','Date & Severity','Barra')}</th><th>${L(lang,'ጉዳይ & ኮሚቴ','Incident & Team','Hajo')}</th><th>${L(lang,'ሁኔታ','Status','Gara')}</th></tr>
        ${rows.length ? rows.map(c => `<tr><td>${esc(c.eth_date || '')}<br/><span class="yaye-pill ${c.severity === 'Critical' ? 'yaye-pill-red' : 'yaye-pill-gold'}">${esc(c.severity)}</span></td><td><strong>${esc(c.title)}</strong><br/><small>👥 ${esc(c.response_team || '-')}</small><br/>${esc(c.action_plan || '')}</td><td><form method="POST" action="/chairperson/crisis/status/${c.id}?lang=${lang}" style="display:flex;gap:4px;margin:0;"><select name="status" style="width:auto;padding:3px;margin:0;"><option value="Active" ${c.status === 'Active' ? 'selected' : ''}>Active</option><option value="Contained" ${c.status === 'Contained' ? 'selected' : ''}>Contained</option><option value="Resolved" ${c.status === 'Resolved' ? 'selected' : ''}>Resolved</option></select><button class="adm-btn-sm adm-btn-green">OK</button></form></td></tr>`).join('') : `<tr><td colspan="3">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Crisis Response', body }));
  });
  app.post('/chairperson/crisis/add', requireRole('chairperson', 'elders', 'deacon', 'secretary'), async (req, res) => {
    const lang = getActiveLang(req);
    const eth = getEthiopianNow();
    await q('INSERT INTO crisis_incidents (title, severity, response_team, action_plan, eth_date) VALUES ($1,$2,$3,$4,$5)', [
      xss(req.body.title || ''), xss(req.body.severity || 'High'), xss(req.body.response_team || ''), xss(req.body.action_plan || ''), eth.ethDateShort
    ]);
    res.redirect(`/chairperson/crisis?saved=1&lang=${lang}`);
  });
  app.post('/chairperson/crisis/status/:id', requireRole('chairperson', 'elders', 'deacon', 'secretary'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('UPDATE crisis_incidents SET status=$1 WHERE id=$2', [xss(req.body.status || 'Resolved'), req.params.id]);
    res.redirect(`/chairperson/crisis?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #21 SYSTEM HEALTH & STORAGE MONITOR (/chairperson/system-health)
  // ===========================================================================
  app.get('/chairperson/system-health', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const t0 = Date.now();
    await qOne('SELECT 1 AS ok');
    const dbMs = Date.now() - t0;

    const filesStat = await qOne('SELECT COUNT(*)::int AS cnt, COALESCE(SUM(OCTET_LENGTH(data)), 0)::bigint AS bytes FROM stored_files') || { cnt: 0, bytes: 0 };
    const mbFiles = (Number(filesStat.bytes || 0) / (1024 * 1024)).toFixed(2);
    const memMb = (process.memoryUsage().rss / (1024 * 1024)).toFixed(1);
    const upMins = Math.floor(process.uptime() / 60);
    const upHrs = Math.floor(upMins / 60);

    const tableNames = ['members', 'families', 'finance_records', 'deacon_offerings', 'special_gifts', 'elders_requests', 'announcements', 'official_id_cards', 'church_documents', 'staff_payroll', 'activity_logs', 'trash_bin'];
    const counts = [];
    for (const tn of tableNames) {
      try {
        const r = await qOne(`SELECT COUNT(*)::int AS c FROM ${tn}`);
        counts.push([tn, r ? r.c : 0]);
      } catch (_) { counts.push([tn, 0]); }
    }

    const body = `
      ${chBar(req, '🖥️ 21. ' + L(lang, 'የሲስተም ጤንነትና የዳታቤዝ ማሳያ (System Health & Storage)', 'Live System Health & NeonDB Monitor', 'Sisteme Fayyimma nna Daatabeeze'), lang)}
      <div class="yaye-stats-row">
        <div class="yaye-stat-card"><div class="yaye-stat-val">${dbMs} ms</div><div class="yaye-stat-lbl">NeonDB Latency</div></div>
        <div class="yaye-stat-card"><div class="yaye-stat-val">${filesStat.cnt} (${mbFiles} MB)</div><div class="yaye-stat-lbl">Stored Files</div></div>
        <div class="yaye-stat-card"><div class="yaye-stat-val">${memMb} MB</div><div class="yaye-stat-lbl">Server RAM</div></div>
        <div class="yaye-stat-card"><div class="yaye-stat-val">${upHrs}h ${upMins % 60}m</div><div class="yaye-stat-lbl">Server Uptime (${process.version})</div></div>
      </div>
      <div class="adm-card">
        <h3 style="margin-top:0;">🗄️ ${L(lang, 'የዳታቤዝ ሠንጠረዦች ብዛት (Live NeonDB Table Counts)', 'Live PostgreSQL Table Statistics', 'Daatabeeze Kiiro')}</h3>
        <div class="yaye-scroll-x"><table class="adm-table">
          <tr><th>Table Name</th><th>Total Records</th><th>Health</th></tr>
          ${counts.map(([tn, c]) => `<tr><td><code>${esc(tn)}</code></td><td><strong>${c}</strong></td><td><span class="yaye-pill yaye-pill-green">🟢 Online</span></td></tr>`).join('')}
        </table></div>
      </div>`;
    res.send(renderLayout(req, { title: 'System Health', body }));
  });

  // ===========================================================================
  // #22 TRASH BIN / SOFT-DELETE 1-CLICK RECOVERY (/chairperson/trash)
  // ===========================================================================
  app.get('/chairperson/trash', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const rows = await q('SELECT * FROM trash_bin ORDER BY id DESC LIMIT 60');
    const body = `
      ${chBar(req, '🗑️ 22. ' + L(lang, 'የተሰረዙ መረጃዎች መመለሻ (Trash Bin & Soft-Delete Recovery)', 'Trash Bin — 1-Click Soft-Delete Recovery', 'Baino Mashalaqqe Qolla'), lang)}
      <div class="adm-card">
        <p style="margin:0 0 10px;font-size:0.86rem;">♻️ ${L(lang, 'አባላት፣ የሂሳብ መዝገቦች፣ ማስታወቂያዎች፣ የመባ ቆጠራዎች ወይም የጸሎት ጥያቄዎች ሲሰረዙ እዚህ ይቀመጣሉ — በ1 ጠቅታ መመለስ (Restore) ይችላሉ።', 'Deleted members, finance records, offerings, announcements & elder requests land here for safe 1-click restoration.', 'Hunnino borro baala kowiicho maareessantanno; 1 kiliikinni qolla dandaatto.')}</p>
        <div class="yaye-scroll-x"><table class="adm-table">
          <tr><th>${L(lang,'ቀን','Deleted Date','Barra')}</th><th>${L(lang,'ሠንጠረዥ','Source','Darga')}</th><th>${L(lang,'የተሰረዘው መረጃ','Record Label','Mashalaqqe')}</th><th>${L(lang,'የሰረዘው','Deleted By','Huninohu')}</th><th>${L(lang,'እርምጃ','Restore / Purge','Qolli')}</th></tr>
          ${rows.length ? rows.map(t => `
            <tr>
              <td>${esc(t.eth_date || String(t.created_at || '').slice(0, 10))}</td>
              <td><code>${esc(t.source_table)}</code></td>
              <td><strong>${esc(t.record_label)}</strong></td>
              <td>${esc(t.deleted_by || '-')}</td>
              <td style="display:flex;gap:5px;flex-wrap:wrap;">
                <form method="POST" action="/chairperson/trash/restore/${t.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-green">♻️ ${L(lang,'መልስ','Restore','Qolli')}</button></form>
                <form method="POST" action="/chairperson/trash/purge/${t.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form>
              </td>
            </tr>`).join('') : `<tr><td colspan="5">${L(lang,'የተሰረዘ መረጃ የለም (Trash Bin ባዶ ነው)።','Trash bin is empty.','Trash bin mullicho.')}</td></tr>`}
        </table></div>
      </div>`;
    res.send(renderLayout(req, { title: 'Trash Bin Recovery', body }));
  });

  app.post('/chairperson/trash/restore/:id', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const item = await qOne('SELECT * FROM trash_bin WHERE id=$1', [req.params.id]);
    if (item) {
      try {
        const d = JSON.parse(item.payload_json || '{}');
        if (item.source_table === 'members') {
          await q('INSERT INTO members (member_code, full_name, gender, phone, address, ministry, cell_group, photo_file, status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (member_code) DO NOTHING', [
            d.member_code || ('REST-' + crypto.randomInt(1000, 9999)), d.full_name || 'Member', d.gender || '', d.phone || '', d.address || '', d.ministry || '', d.cell_group || '', d.photo_file || '', d.status || 'Active'
          ]);
        } else if (item.source_table === 'finance_records') {
          await q('INSERT INTO finance_records (tx_type, category, amount, payer_or_payee, reference_no, recorded_by, eth_date, eth_time) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [
            d.tx_type || 'Income', d.category || 'Restored', Number(d.amount) || 0, d.payer_or_payee || '', d.reference_no || '', d.recorded_by || 'Restored', d.eth_date || '', d.eth_time || ''
          ]);
        } else if (item.source_table === 'announcements') {
          await q('INSERT INTO announcements (title, body, category, event_date, created_by) VALUES ($1,$2,$3,$4,$5)', [
            d.title || 'Announcement', d.body || '', d.category || 'General', d.event_date || '', d.created_by || 'Restored'
          ]);
        } else if (item.source_table === 'elders_requests') {
          await q('INSERT INTO elders_requests (requester_name, phone, request_type, details, assigned_elder, status, elder_notes) VALUES ($1,$2,$3,$4,$5,$6,$7)', [
            d.requester_name || 'Member', d.phone || '', d.request_type || 'Prayer', d.details || '', d.assigned_elder || '', d.status || 'Open', d.elder_notes || ''
          ]);
        } else if (item.source_table === 'deacon_offerings') {
          await q('INSERT INTO deacon_offerings (service_type, cash_amount, digital_amount, counted_by, eth_date, eth_time) VALUES ($1,$2,$3,$4,$5,$6)', [
            d.service_type || 'Sunday', Number(d.cash_amount) || 0, Number(d.digital_amount) || 0, d.counted_by || '', d.eth_date || '', d.eth_time || ''
          ]);
        }
        await q('DELETE FROM trash_bin WHERE id=$1', [item.id]);
        await logActivity(req, 'RESTORE_TRASH', `Restored ${item.source_table}: ${item.record_label}`);
      } catch (err) { console.error('[Trash Restore Error]', err.message); }
    }
    res.redirect(`/chairperson/trash?saved=1&lang=${lang}`);
  });

  app.post('/chairperson/trash/purge/:id', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('DELETE FROM trash_bin WHERE id=$1', [req.params.id]);
    res.redirect(`/chairperson/trash?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #23 MEMBER GROWTH & RETENTION ANALYTICS (/chairperson/growth)
  // ===========================================================================
  app.get('/chairperson/growth', requireRole('chairperson', 'secretary', 'elders'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const byStatus = await q("SELECT COALESCE(NULLIF(status,''),'Active') AS st, COUNT(*)::int AS c FROM members GROUP BY st");
    const byMonth = await q("SELECT TO_CHAR(created_at, 'YYYY-MM') AS ym, COUNT(*)::int AS c FROM members GROUP BY ym ORDER BY ym DESC LIMIT 6");
    byMonth.reverse();
    const total = byStatus.reduce((s, r) => s + r.c, 0);
    const active = (byStatus.find(r => r.st === 'Active') || { c: 0 }).c;
    const transferred = (byStatus.find(r => r.st === 'Transferred') || { c: 0 }).c;
    const retentionPct = total > 0 ? Math.round((active / total) * 100) : 100;

    const body = `
      ${chBar(req, '📈 23. ' + L(lang, 'የአባላት ዕድገትና መቀነስ ንጽጽር (Growth & Retention Analytics)', 'Member Growth & Retention Analytics', 'Miillate Lopho nna Istaatistikse'), lang)}
      <div class="yaye-stats-row">
        <div class="yaye-stat-card"><div class="yaye-stat-val">${total}</div><div class="yaye-stat-lbl">${L(lang,'ጠቅላላ','Total','Xaphooma')}</div></div>
        <div class="yaye-stat-card"><div class="yaye-stat-val">${active}</div><div class="yaye-stat-lbl">${L(lang,'ንቁ አባላት','Active','Jajjabba')}</div></div>
        <div class="yaye-stat-card"><div class="yaye-stat-val">${transferred}</div><div class="yaye-stat-lbl">${L(lang,'የተዘዋወሩ','Transferred','Soorrishamino')}</div></div>
        <div class="yaye-stat-card"><div class="yaye-stat-val">${retentionPct}%</div><div class="yaye-stat-lbl">${L(lang,'የቆይታ መጠን','Retention Rate','Keeshsho %')}</div></div>
      </div>
      <div class="adm-grid-2">
        <div class="adm-card" style="text-align:center;"><h3>📈 ${L(lang,'በየወሩ አዲስ የተመዘገቡ አባላት','Monthly New Member Growth','Aganu Haaro Miilla')}</h3><div style="position:relative;max-width:320px;height:195px;margin:0 auto;"><canvas id="grMonth"></canvas></div></div>
        <div class="adm-card" style="text-align:center;"><h3>🥧 ${L(lang,'የአባላት ሁኔታ ስርጭት','Active vs Transferred vs Inactive','Miillate Gara')}</h3><div style="position:relative;max-width:220px;height:195px;margin:0 auto;"><canvas id="grStat"></canvas></div></div>
      </div>
      <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
      <script>
        new Chart(document.getElementById('grMonth'), { type:'bar', options:{ responsive:true, maintainAspectRatio:false, plugins:{ legend:{ position:'bottom' } }, scales:{ y:{ beginAtZero:true } } }, data:{ labels:${JSON.stringify(byMonth.length ? byMonth.map(r => r.ym) : ['Now'])}, datasets:[{label:'New Members',data:${JSON.stringify(byMonth.length ? byMonth.map(r => r.c) : [0])},backgroundColor:'#15803d',borderRadius:6}] } });
        new Chart(document.getElementById('grStat'), { type:'doughnut', options:{ responsive:true, maintainAspectRatio:false, cutout:'56%', plugins:{ legend:{ position:'bottom', labels:{ boxWidth:11, font:{ size:11 } } } } }, data:{ labels:${JSON.stringify(byStatus.length ? byStatus.map(r => r.st) : ['Active'])}, datasets:[{data:${JSON.stringify(byStatus.length ? byStatus.map(r => r.c) : [1])},backgroundColor:['#15803d','#d97706','#dc2626','#1e3a8a']}] } });
      </script>`;
    res.send(renderLayout(req, { title: 'Growth & Retention', body }));
  });

  // ===========================================================================
  // #24 CHAIRPERSON PRIVATE NOTEBOOK & APPOINTMENTS (/chairperson/notebook — CHAIR ONLY!)
  // ===========================================================================
  app.get('/chairperson/notebook', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const notes = await q('SELECT * FROM chairperson_notebook ORDER BY is_done ASC, id DESC LIMIT 60');
    const body = `
      ${chBar(req, '📓 24. ' + L(lang, 'የሊቀመንበር ሚስጥራዊ ማስታወሻና ቀጠሮ ደብተር (Private Notebook)', 'Chairperson Private Notebook & Appointments', 'Umo Maaxamino Borro'), lang)}
      <div class="adm-card">
        <form method="POST" action="/chairperson/notebook/add?lang=${lang}">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
            <input name="title" placeholder="${L(lang,'ርዕስ / ቀጠሮ *','Title / Appointment *','Umo *')}" required />
            <select name="entry_type"><option value="Appointment">📅 Appointment / ቀጠሮ</option><option value="Private Note">🔒 Private Note / ሚስጥራዊ ማስታወሻ</option><option value="Visit Plan">🏠 Visit Plan / የጉብኝት ዕቅድ</option></select>
            <input type="date" name="due_date" />
          </div>
          <textarea name="content" rows="2" placeholder="${L(lang,'ዝርዝር ማስታወሻ...','Private details...','Tirto...')}"></textarea>
          <button type="submit" class="btn-primary">+ ${L(lang,'አስቀምጥ','Save Note','Maareessi')}</button>
        </form>
      </div>
      <div class="adm-card"><div class="yaye-scroll-x"><table class="adm-table">
        <tr><th>${L(lang,'ዓይነት & ቀን','Type & Due','Gosa & Barra')}</th><th>${L(lang,'ማስታወሻ','Note','Borro')}</th><th>${L(lang,'ሁኔታ','Done','Gara')}</th></tr>
        ${notes.length ? notes.map(n => `<tr style="${n.is_done ? 'opacity:0.65;' : ''}"><td><span class="yaye-pill yaye-pill-blue">${esc(n.entry_type)}</span><br/><small>${esc(n.due_date || n.eth_date || '')}</small></td><td><strong>${esc(n.title)}</strong><br/>${esc(n.content || '')}</td><td style="display:flex;gap:4px;"><form method="POST" action="/chairperson/notebook/toggle/${n.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm ${n.is_done ? 'adm-btn-green' : 'adm-btn-amber'}">${n.is_done ? '✅ Done' : '⏳ Pending'}</button></form><form method="POST" action="/chairperson/notebook/delete/${n.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td></tr>`).join('') : `<tr><td colspan="3">-</td></tr>`}
      </table></div></div>`;
    res.send(renderLayout(req, { title: 'Private Notebook', body }));
  });
  app.post('/chairperson/notebook/add', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    const eth = getEthiopianNow();
    await q('INSERT INTO chairperson_notebook (title, entry_type, due_date, content, eth_date) VALUES ($1,$2,$3,$4,$5)', [
      xss(req.body.title || ''), xss(req.body.entry_type || 'Note'), xss(req.body.due_date || ''), xss(req.body.content || ''), eth.ethDateShort
    ]);
    res.redirect(`/chairperson/notebook?saved=1&lang=${lang}`);
  });
  app.post('/chairperson/notebook/toggle/:id', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('UPDATE chairperson_notebook SET is_done = NOT is_done WHERE id=$1', [req.params.id]);
    res.redirect(`/chairperson/notebook?saved=1&lang=${lang}`);
  });
  app.post('/chairperson/notebook/delete/:id', requireRole('chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await q('DELETE FROM chairperson_notebook WHERE id=$1', [req.params.id]);
    res.redirect(`/chairperson/notebook?saved=1&lang=${lang}`);
  });

  // ===========================================================================
  // #25 QUARTERLY CONGREGATION PRESENTATION VIEW (/chairperson/quarterly-presentation)
  // ===========================================================================
  app.get('/chairperson/quarterly-presentation', requireRole('chairperson', 'secretary', 'treasurer', 'auditor'), async (req, res) => {
    const lang = getActiveLang(req);
    await chReady;
    const eth = getEthiopianNow();
    const totalMembers = (await qOne('SELECT COUNT(*)::int AS c FROM members'))?.c || 0;
    const totalFamilies = (await qOne('SELECT COUNT(*)::int AS c FROM families'))?.c || 0;
    const totalKids = (await qOne('SELECT COUNT(*)::int AS c FROM sunday_school'))?.c || 0;
    const qInc = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Income' AND tx_date >= CURRENT_DATE - INTERVAL '90 days'"))?.s || 0);
    const qExp = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Expense' AND tx_date >= CURRENT_DATE - INTERVAL '90 days'"))?.s || 0);
    const netAll = Number((await qOne("SELECT COALESCE(SUM(CASE WHEN tx_type='Income' THEN amount ELSE -amount END),0) AS s FROM finance_records"))?.s || 0);
    const avgAtt = Math.round(Number((await qOne("SELECT COALESCE(AVG(total_count),0) AS a FROM service_attendance WHERE service_date >= CURRENT_DATE - INTERVAL '90 days'"))?.a || 0));
    const projects = await q('SELECT * FROM capital_projects ORDER BY id DESC LIMIT 4');
    const plans = await q("SELECT * FROM annual_plans ORDER BY progress DESC, id DESC LIMIT 5");
    const themeTxt = L(lang, visionCache.theme_am, visionCache.theme_en, visionCache.theme_sid);

    res.send(`<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /><title>Quarterly General Assembly Presentation</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;700;800&display=swap" rel="stylesheet">
<style>
  body{font-family:'Noto Sans Ethiopic',sans-serif;margin:0;background:linear-gradient(135deg,#0d1b3e,#1e3a8a,#064e3b);color:#fff;padding:24px;}
  .slide{max-width:1040px;margin:0 auto 24px;background:rgba(255,255,255,0.97);color:#0f172a;border-radius:24px;padding:34px;border:3px solid #d4af37;box-shadow:0 24px 54px rgba(0,0,0,0.38);}
  .kgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:14px;margin:20px 0;}
  .kbox{background:linear-gradient(145deg,#eff6ff,#fffbeb);border:1.5px solid #d4af37;border-radius:16px;padding:18px 12px;text-align:center;}
  .kval{font-size:2rem;font-weight:900;color:#1e3a8a;line-height:1.15;}
  .klbl{font-size:0.86rem;font-weight:700;color:#475569;margin-top:6px;}
  @media print{.no-print{display:none!important;} body{background:#fff;padding:0;} .slide{box-shadow:none;page-break-after:always;}}
</style>
</head><body>
  <div class="no-print" style="max-width:1040px;margin:0 auto 14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
    <div>${renderLangSwitcherBar(req, lang)}</div>
    <div style="display:flex;gap:8px;">
      <button onclick="window.print()" style="background:#15803d;color:#fff;border:none;padding:10px 20px;border-radius:999px;font-weight:800;cursor:pointer;">🖨️ Print / Save PDF</button>
      <a href="/chairperson/executive?lang=${lang}" style="background:#d4af37;color:#0b192c;padding:10px 18px;border-radius:999px;text-decoration:none;font-weight:800;">&larr; Executive Hub</a>
    </div>
  </div>

  <!-- SLIDE 1: EXECUTIVE SUMMARY -->
  <div class="slide">
    <div style="text-align:center;border-bottom:3px double #d4af37;padding-bottom:16px;">
      <img src="/logo.png" style="width:74px;height:74px;border-radius:50%;border:3px solid #d4af37;" onerror="this.style.display='none'" />
      <h1 style="margin:8px 0 4px;color:#0b192c;font-size:1.75rem;">${L(lang, 'የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ', 'Ethiopia Misgana Evangelical Church — Yaye Local Church', 'Yaye Axxibiya Beetete Kiristaane')}</h1>
      <div style="font-size:1.12rem;color:#b45309;font-weight:800;">📽️ ${L(lang, 'የሩብ ዓመት የጠቅላላ ጉባኤ ማቅረቢያ ሪፖርት', 'Quarterly General Assembly Executive Presentation', '3 Aganu Xaphooma Gubae Rippoorte')}</div>
      <div style="margin-top:6px;font-weight:700;color:#1e3a8a;">✨ ${esc(visionCache.year_ec)} — «${esc(themeTxt)}» • 📅 ${esc(L(lang, eth.dateAm, eth.dateEn, eth.dateSid))}</div>
    </div>

    <div class="kgrid">
      <div class="kbox"><div class="kval">${totalMembers}</div><div class="klbl">${L(lang,'ጠቅላላ አባላት','Total Members','Xaphooma Miilla')}</div></div>
      <div class="kbox"><div class="kval">${totalFamilies}</div><div class="klbl">${L(lang,'ቤተሰቦች','Households','Maate')}</div></div>
      <div class="kbox"><div class="kval">${totalKids}</div><div class="klbl">${L(lang,'ሰንበት ት/ቤት','Sunday School','Sambatu Roso')}</div></div>
      <div class="kbox"><div class="kval">${avgAtt}</div><div class="klbl">${L(lang,'አማካይ የእሁድ ተሳታፊ','Avg Attendance','Mereerimu Afama')}</div></div>
    </div>

    <div class="kgrid">
      <div class="kbox"><div class="kval" style="color:#15803d;">${money(qInc)}</div><div class="klbl">${L(lang,'የ90 ቀን ገቢ (ETB)','90-Day Income (ETB)','90 Barri Eo')}</div></div>
      <div class="kbox"><div class="kval" style="color:#dc2626;">${money(qExp)}</div><div class="klbl">${L(lang,'የ90 ቀን ወጪ (ETB)','90-Day Expense (ETB)','90 Barri Fulo')}</div></div>
      <div class="kbox"><div class="kval" style="color:#1e3a8a;">${money(netAll)}</div><div class="klbl">${L(lang,'ጠቅላላ ቀሪ ሂሳብ (ETB)','Total Church Balance','Xaphooma Gate Woxe')}</div></div>
    </div>
  </div>

  <!-- SLIDE 2: CAPITAL PROJECTS, PLANS & OFFICIAL SEAL -->
  <div class="slide">
    <h2 style="margin-top:0;color:#1e3a8a;">🏗️ ${L(lang,'ዋና የልማት ፕሮጀክቶች እና የዓመቱ ዕቅድ አፈጻጸም','Capital Projects & Annual Plan Progress','Jajju Proojektoota nna Diru Mixo')}</h2>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:18px;">
      <div>
        <h3>🏗️ ${L(lang,'የሕንጻና ዋና ፕሮጀክቶች','Capital Projects','Proojektoota')}</h3>
        ${projects.length ? projects.map(p => `<div style="margin-bottom:12px;"><strong>${esc(p.project_name)}</strong> (${esc(p.phase)}) — <strong>${p.completion_pct}%</strong><div style="background:#e2e8f0;height:12px;border-radius:999px;overflow:hidden;margin-top:4px;"><div style="width:${Math.min(100, p.completion_pct)}%;height:100%;background:#15803d;"></div></div><small>${money(p.paid_amount)} / ${money(p.budget_amount)} ETB</small></div>`).join('') : '<p>-</p>'}
      </div>
      <div>
        <h3>🎯 ${L(lang,'ዋና የዓመቱ ዕቅዶች','Strategic Annual Plans','Diru Mixo')}</h3>
        ${plans.length ? plans.map(pl => `<div style="margin-bottom:12px;"><strong>${esc(pl.title)}</strong> — <strong>${pl.progress}%</strong> (${esc(pl.status)})<div style="background:#e2e8f0;height:12px;border-radius:999px;overflow:hidden;margin-top:4px;"><div style="width:${Math.min(100, pl.progress)}%;height:100%;background:#1d4ed8;"></div></div></div>`).join('') : '<p>-</p>'}
      </div>
    </div>

    <div style="display:flex;justify-content:space-around;align-items:flex-end;margin-top:34px;padding-top:18px;border-top:2px dashed #cbd5e1;flex-wrap:wrap;gap:20px;text-align:center;">
      <div>
        ${(sealCache.apply_to_docs && sealCache.signature_file) ? `<img src="/files/${encodeURIComponent(sealCache.signature_file)}" style="max-height:56px;display:block;margin:0 auto 4px;" />` : '<div style="height:40px;"></div>'}
        _______________________<br/><strong>${esc(sealCache.chair_name)}</strong><br/><small>${L(lang,'የአጥቢያው ሊቀመንበር','Church Chairperson','Axxibiyu Umo')}</small>
      </div>
      ${(sealCache.apply_to_docs && sealCache.seal_file) ? `<img src="/files/${encodeURIComponent(sealCache.seal_file)}" style="max-height:78px;" />` : ''}
      <div>
        <div style="height:40px;"></div>
        _______________________<br/><strong>${L(lang,'የአጥቢያው ጸሐፊ','Church Secretary','Axxibiyu Borreessaanchu')}</strong>
      </div>
    </div>
  </div>
</body></html>`);
  });
};
