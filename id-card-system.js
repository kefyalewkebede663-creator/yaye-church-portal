/**
 * id-card-system.js — Landscape PVC Digital ID Card Studio (Ethiopian Tricolor + Student-Union Style)
 * Strictly managed & downloaded by the Church Secretary (and Chairperson Super-Admin).
 *
 * 3 Distinct Horizontal PVC Card Tiers:
 *   1. 'leader' (7 Church Leaders)  — Imperial Deep Navy & 24K Gold Foil VIP Design
 *   2. 'deacon' (Church Deacons)    — Royal Emerald Green & Warm Amber-Bronze Design
 *   3. 'member' (Church Members)    — Classic Royal Blue -> Warm Amber Uniform Design (exact screenshot match)
 */
const crypto = require('crypto');
const xss = require('xss');
const { esc, renderLayout } = require('./ui-theme');
const { getActiveLang, L, getEthiopianNow, renderLangSwitcherBar } = require('./trilingual-ethiopian');

const DEFAULT_AVATAR_SVG = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 190">
    <rect width="160" height="190" fill="#e2e8f0"/>
    <circle cx="80" cy="68" r="32" fill="#94a3b8"/>
    <path d="M22 172 C22 128 48 110 80 110 C112 110 138 128 138 172 Z" fill="#94a3b8"/>
  </svg>`
);

const SEVEN_LEADER_ROLES = [
  ['Chairperson', 'ሊቀመንበር (Chairperson)', 'CHAIRPERSON • ሊቀመንበር'],
  ['Vice Chairperson', 'ምክትል ሊቀመንበር (Vice Chairperson)', 'VICE CHAIRPERSON • ም/ሊቀመንበር'],
  ['Secretary', 'ጸሐፊ (Secretary)', 'SECRETARY • ጸሐፊ'],
  ['Treasurer', 'ገንዘብ ያዥ (Treasurer)', 'TREASURER • ገንዘብ ያዥ'],
  ['Internal Auditor', 'የውስጥ ኦዲተር (Auditor)', 'AUDITOR • ኦዲተር'],
  ['Elders Representative', 'የሽማግሌዎች ተወካይ (Elders Rep.)', 'ELDERS COUNCIL • ሽማግሌ'],
  ['Ministry Head', 'የአገልግሎት ዘርፍ ኃላፊ (Ministry Head)', 'MINISTRY HEAD • የአገልግሎት ኃላፊ']
];

const DEACON_DUTIES = [
  ['Head Deacon', 'ዋና ዲያቆን (Head Deacon)', 'HEAD DEACON • ዋና ዲያቆን'],
  ['Worship & Ushering Deacon', 'የአምልኮና አስተናጋጅ ዲያቆን', 'DEACON • አስተናጋጅ ዲያቆን'],
  ['Offering & Finance Deacon', 'የመባና ቆጠራ ዲያቆን', 'DEACON • የመባ ዲያቆን'],
  ['Charity & Benevolence Deacon', 'የበጎ አድራጎት ዲያቆን', 'DEACON • የበጎ አድራጎት ዲያቆን'],
  ['Church Deacon', 'ዲያቆን (Deacon)', 'DEACON • ዲያቆን']
];

function computeEthDates() {
  const now = getEthiopianNow();
  const expYear = (now.ethYear || 2019) + 2;
  const issuedAm = now.ethDateShort || 'ኅዳር 28/2019 ዓ.ም';
  const expiryAm = issuedAm.replace(String(now.ethYear), String(expYear));
  return { issuedAm, expiryAm };
}

function getIdCardCss() {
  return `
    <style>
      .id-studio-bar {
        display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;
        background:rgba(11,25,44,0.92); color:#fff; padding:12px 16px; border-radius:16px;
        border:1px solid rgba(212,175,55,0.55); margin-bottom:14px;
      }
      .id-action-strip {
        display:flex; justify-content:center; align-items:center; flex-wrap:wrap; gap:8px;
        margin:12px auto 18px; max-width:520px;
      }
      .id-dl-btn {
        border:none; border-radius:999px; padding:9px 16px; font-weight:800; font-size:0.82rem;
        cursor:pointer; color:#fff; display:inline-flex; align-items:center; gap:6px;
        box-shadow:0 8px 18px rgba(0,0,0,0.22); transition:transform 0.18s ease;
        text-decoration:none;
      }
      .id-dl-btn:hover { transform:translateY(-2px); }
      .btn-gold { background:linear-gradient(135deg,#b45309,#f59e0b); color:#0b192c; }
      .btn-emerald { background:linear-gradient(135deg,#047857,#10b981); }
      .btn-royal { background:linear-gradient(135deg,#1d4ed8,#2563eb); }
      .btn-violet { background:linear-gradient(135deg,#6d28d9,#9333ea); }

      /* Stacked Landscape PVC Cards Stage (Matches Screenshot Perfectly & Never Clips on Mobile) */
      .id-stage {
        display:flex; flex-direction:column; align-items:center; gap:22px;
        width:100%; max-width:480px; margin:0 auto 24px; padding:4px; box-sizing:border-box;
      }

      /* Base Horizontal Landscape PVC Card */
      .pvc-land {
        width:100%; max-width:456px; border-radius:18px; overflow:hidden;
        background:#ffffff; color:#0f172a; box-sizing:border-box;
        box-shadow:0 18px 40px rgba(7, 15, 35, 0.36);
        font-family:'Noto Sans Ethiopic','Plus Jakarta Sans',system-ui,sans-serif;
        position:relative;
      }

      /* Ethiopian Flag Tricolor Top Strip (Green | Yellow | Red) */
      .pvc-eth-flag {
        display:flex; width:100%; height:7px;
      }
      .pvc-eth-flag .ef-g { flex:1; background:#15803d; }
      .pvc-eth-flag .ef-y { flex:1; background:#facc15; }
      .pvc-eth-flag .ef-r { flex:1; background:#dc2626; }

      /* ==================== TIER 3: UNIFORM CHURCH MEMBER (Exact Screenshot Match) ==================== */
      .pvc-member {
        border:2.5px solid #f59e0b;
      }
      .pvc-member .pvc-l-head {
        background:linear-gradient(112deg, #1e40af 0%, #2563eb 54%, #b45309 100%);
        color:#ffffff;
      }
      .pvc-member .pvc-badge-pill {
        background:#fef3c7; color:#92400e; border:1px solid #fde68a;
      }
      .pvc-member .pvc-photo-box {
        border:3px solid #f59e0b;
      }
      .pvc-member .pvc-id-line { color:#b45309; }
      .pvc-member .pvc-back-bar { background:linear-gradient(90deg, #1e3a8a, #2563eb); }
      .pvc-member .pvc-qr-card { border:2px solid #1e40af; }
      .pvc-member .pvc-l-foot { background:#0b1730; color:#fde68a; }

      /* ==================== TIER 1: 7 CHURCH LEADERS (Executive Navy & 24K Gold VIP) ==================== */
      .pvc-leader {
        border:3px solid #d4af37;
        background:linear-gradient(180deg, #fffdf6 0%, #ffffff 70%, #fef9e7 100%);
      }
      .pvc-leader .pvc-l-head {
        background:linear-gradient(115deg, #07142b 0%, #172554 48%, #92400e 86%, #d97706 100%);
        color:#ffffff;
      }
      .pvc-leader .pvc-badge-pill {
        background:linear-gradient(135deg, #fde047, #f59e0b); color:#07142b;
        border:1.5px solid #fffbeb; box-shadow:0 3px 10px rgba(250,204,21,0.45);
      }
      .pvc-leader .pvc-photo-box {
        border:3.5px solid #d4af37; box-shadow:0 6px 16px rgba(180,83,9,0.28);
      }
      .pvc-leader .pvc-id-line { color:#92400e; }
      .pvc-leader .pvc-role-chip {
        display:inline-block; background:linear-gradient(90deg,#0b192c,#1e3a8a);
        color:#fef08a; border:1px solid #d4af37; border-radius:6px;
        padding:2px 8px; font-size:0.72rem; font-weight:800; margin:2px 0 4px;
      }
      .pvc-leader .pvc-back-bar { background:linear-gradient(90deg, #07142b, #92400e, #07142b); }
      .pvc-leader .pvc-qr-card { border:2.5px solid #d4af37; }
      .pvc-leader .pvc-l-foot { background:linear-gradient(90deg, #07142b, #172554); color:#fde047; border-top:2px solid #d4af37; }

      /* ==================== TIER 2: CHURCH DEACONS (Royal Emerald & Warm Amber) ==================== */
      .pvc-deacon {
        border:2.5px solid #059669;
        background:linear-gradient(180deg, #f8fffb 0%, #ffffff 70%, #ecfdf5 100%);
      }
      .pvc-deacon .pvc-l-head {
        background:linear-gradient(115deg, #064e3b 0%, #047857 54%, #d97706 100%);
        color:#ffffff;
      }
      .pvc-deacon .pvc-badge-pill {
        background:#fef3c7; color:#065f46; border:1.5px solid #34d399;
      }
      .pvc-deacon .pvc-photo-box {
        border:3px solid #059669; box-shadow:0 6px 14px rgba(5,150,105,0.22);
      }
      .pvc-deacon .pvc-id-line { color:#047857; }
      .pvc-deacon .pvc-role-chip {
        display:inline-block; background:#d1fae5; color:#065f46; border:1px solid #34d399;
        border-radius:6px; padding:2px 8px; font-size:0.72rem; font-weight:800; margin:2px 0 4px;
      }
      .pvc-deacon .pvc-back-bar { background:linear-gradient(90deg, #064e3b, #059669, #d97706); }
      .pvc-deacon .pvc-qr-card { border:2px solid #059669; }
      .pvc-deacon .pvc-l-foot { background:#064e3b; color:#fef08a; border-top:2px solid #f59e0b; }

      /* Header Layout inside Landscape PVC Card */
      .pvc-l-head {
        display:flex; align-items:center; justify-content:space-between; gap:10px;
        padding:12px 14px;
      }
      .pvc-l-logo {
        width:52px !important; height:52px !important; max-width:52px !important; max-height:52px !important;
        border-radius:50%; object-fit:cover; background:#ffffff;
        border:2.5px solid #fef08a; flex-shrink:0; display:block;
      }
      .pvc-l-org {
        flex:1; min-width:0; text-align:left; line-height:1.25;
      }
      .pvc-l-org-am { font-size:0.86rem; font-weight:800; color:#ffffff; }
      .pvc-l-org-en { font-size:0.68rem; font-weight:700; color:#e0e7ff; letter-spacing:0.2px; margin-top:2px; }
      .pvc-badge-pill {
        padding:5px 11px; border-radius:999px; font-size:0.68rem; font-weight:900;
        white-space:nowrap; flex-shrink:0; letter-spacing:0.4px;
      }

      /* Front Body (2-Column Horizontal: Photo Left + Details Right) */
      .pvc-l-body {
        display:flex; align-items:center; gap:14px; padding:14px 16px; text-align:left;
      }
      .pvc-photo-box {
        width:112px; height:136px; border-radius:14px; overflow:hidden; flex-shrink:0;
        background:#f1f5f9;
      }
      .pvc-photo-box img {
        width:100%; height:100%; object-fit:cover; display:block;
      }
      .pvc-info-col {
        flex:1; min-width:0;
      }
      .pvc-lbl-top {
        font-size:0.66rem; font-weight:800; color:#1d4ed8; letter-spacing:0.4px; text-transform:uppercase;
      }
      .pvc-fullname {
        font-size:1.12rem; font-weight:800; color:#0b1730; margin:2px 0 4px; line-height:1.22; word-break:break-word;
      }
      .pvc-id-line {
        font-size:0.84rem; font-weight:800; margin-bottom:4px;
      }
      .pvc-detail-line {
        font-size:0.8rem; color:#1e293b; line-height:1.48; word-break:break-word;
      }
      .pvc-detail-line strong { color:#334155; font-weight:700; }

      /* Back Card Header Bar & 2-Column Body (QR Left + Statements & Signature Right) */
      .pvc-back-bar {
        height:28px; width:100%;
      }
      .pvc-back-grid {
        display:flex; align-items:center; gap:14px; padding:16px 16px 18px; text-align:left;
      }
      .pvc-qr-card {
        width:128px; padding:8px 8px 6px; border-radius:14px; background:#ffffff;
        text-align:center; flex-shrink:0; box-sizing:border-box;
      }
      .pvc-qr-card img {
        width:108px; height:108px; display:block; margin:0 auto;
      }
      .pvc-qr-lbl {
        font-size:0.66rem; font-weight:800; color:#1d4ed8; margin-top:5px; letter-spacing:0.3px;
      }
      .pvc-back-text {
        flex:1; min-width:0; font-size:0.75rem; line-height:1.5; color:#1e293b;
      }
      .pvc-back-text p { margin:0 0 8px; }
      .pvc-back-am { font-size:0.73rem; color:#334155; }
      .pvc-emerg { font-size:0.74rem; font-weight:700; color:#0f172a; margin-bottom:10px; }
      .pvc-sig-title { font-size:0.74rem; font-weight:800; color:#0b1730; margin-bottom:10px; }
      .pvc-sig-line { border-bottom:1.5px solid #334155; width:100%; max-width:190px; height:6px; }

      /* Bottom Dark Footer Bar */
      .pvc-l-foot {
        display:flex; justify-content:space-between; align-items:center; gap:8px;
        padding:8px 14px; font-size:0.72rem; font-weight:800;
      }

      /* Crisp Mobile Scaling for Narrow Phones (320px–420px) so NOTHING ever cuts off */
      @media (max-width: 430px) {
        .pvc-l-head { padding:10px 10px; gap:8px; }
        .pvc-l-logo { width:44px !important; height:44px !important; max-width:44px !important; max-height:44px !important; }
        .pvc-l-org-am { font-size:0.76rem; }
        .pvc-l-org-en { font-size:0.6rem; }
        .pvc-badge-pill { padding:4px 8px; font-size:0.6rem; }
        .pvc-l-body { padding:11px 12px; gap:11px; }
        .pvc-photo-box { width:92px; height:114px; }
        .pvc-fullname { font-size:0.96rem; }
        .pvc-id-line { font-size:0.76rem; }
        .pvc-detail-line { font-size:0.73rem; }
        .pvc-back-grid { padding:12px; gap:11px; }
        .pvc-qr-card { width:106px; padding:6px; }
        .pvc-qr-card img { width:90px; height:90px; }
        .pvc-back-text { font-size:0.69rem; }
        .pvc-l-foot { padding:7px 10px; font-size:0.64rem; }
      }

      @media print {
        @page { size: A4 portrait; margin: 12mm; }
        body { background:#fff !important; padding:0 !important; }
        .no-print, .id-studio-bar, .id-action-strip, .yaye-lang-bar, .yaye-mobile-nav, .yaye-ambient-bg { display:none !important; }
        .pvc-land { box-shadow:none !important; -webkit-print-color-adjust:exact !important; print-color-adjust:exact !important; page-break-inside:avoid; }
      }
    </style>
  `;
}

function renderCardHtml(card, req, lang) {
  const tier = card.tier === 'leader' ? 'leader' : (card.tier === 'deacon' ? 'deacon' : 'member');
  const photoUrl = card.photo_file ? `/files/${encodeURIComponent(card.photo_file)}` : DEFAULT_AVATAR_SVG;
  const host = `${req.protocol}://${req.get('host')}`;
  const verifyUrl = `${host}/verify-member/${encodeURIComponent(card.card_code)}`;
  const qrSrc = `/qr.png?d=${encodeURIComponent(verifyUrl)}`;
  const dates = computeEthDates();
  const issued = card.issued_eth_date || dates.issuedAm;
  const expiry = card.expiry_eth_date || dates.expiryAm;

  const badgePillText = tier === 'leader'
    ? '👑 LEADER ID'
    : (tier === 'deacon' ? '🧺 DEACON ID' : 'MEMBER ID');

  const footRight = tier === 'leader'
    ? 'OFFICIAL EXECUTIVE LEADER ID'
    : (tier === 'deacon' ? 'OFFICIAL CHURCH DEACON ID' : 'OFFICIAL DIGITAL MEMBER ID');

  const backEn = tier === 'leader'
    ? 'This card certifies official Executive Leadership service at Ethiopia Misgana Evangelical Church — Yaye Local Church.'
    : (tier === 'deacon'
      ? 'This card certifies ordained Deacon ministry at Ethiopia Misgana Evangelical Church — Yaye Local Church.'
      : 'This card certifies active fellowship at Ethiopia Misgana Evangelical Church — Yaye Local Church.');

  const backAm = 'ይህ መታወቂያ የያዬ አጥቢያ ምስጋና ቤተክርስቲያን ንብረት ነው። ከተገኘ እባክዎ ለቤተክርስቲያኑ ጽ/ቤት ይመልሱ።';
  const emergencyText = card.emergency_contact || card.phone || 'Yaye Church Office';
  const safeFileSlug = String(card.card_code || 'YAYE-ID').replace(/[^a-zA-Z0-9_-]/g, '_');

  return `
    ${getIdCardCss()}
    <div class="id-studio-bar no-print">
      <div>
        <strong>${tier === 'leader' ? '👑' : (tier === 'deacon' ? '🧺' : '🪪')} ${esc(card.full_name)}</strong>
        <span class="yaye-pill ${tier === 'leader' ? 'yaye-pill-gold' : (tier === 'deacon' ? 'yaye-pill-green' : 'yaye-pill-blue')}" style="margin-left:6px;">${esc(card.card_code)}</span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a href="/secretary/id-cards?lang=${lang}" class="id-dl-btn btn-royal" style="padding:6px 14px;font-size:0.78rem;">&larr; ${L(lang, 'ወደ ID ስቱዲዮ', 'ID Studio', 'ID Istudiyo')}</a>
        <a href="/secretary?lang=${lang}" class="id-dl-btn btn-emerald" style="padding:6px 14px;font-size:0.78rem;">📝 ${L(lang, 'ጸሐፊ ዳሽቦርድ', 'Secretary', 'Borreessaanchu')}</a>
      </div>
    </div>

    <div class="id-action-strip no-print">
      <button type="button" onclick="downloadCardPng('pvc-front','${safeFileSlug}-FRONT.png')" class="id-dl-btn btn-gold">⬇️ ${L(lang, 'ፊት ለፊት (PNG)', 'Front PNG', 'Alba PNG')}</button>
      <button type="button" onclick="downloadCardPng('pvc-back','${safeFileSlug}-BACK.png')" class="id-dl-btn btn-violet">⬇️ ${L(lang, 'ጀርባ (PNG)', 'Back PNG', 'Badheessa PNG')}</button>
      <button type="button" onclick="downloadCardPng('pvc-both-stage','${safeFileSlug}-FULL.png')" class="id-dl-btn btn-emerald">⬇️ ${L(lang, 'ሁለቱንም (PNG)', 'Both PNG', 'Lameekka PNG')}</button>
      <button type="button" onclick="window.print()" class="id-dl-btn btn-royal">🖨️ ${L(lang, 'አትም / PDF', 'Print / PDF', 'Attami / PDF')}</button>
    </div>

    <div id="pvc-both-stage" class="id-stage">
      <!-- ==================== FRONT LANDSCAPE PVC CARD ==================== -->
      <div id="pvc-front" class="pvc-land pvc-${tier}">
        <div class="pvc-eth-flag"><span class="ef-g"></span><span class="ef-y"></span><span class="ef-r"></span></div>

        <div class="pvc-l-head">
          <img src="/logo.png" alt="Logo" class="pvc-l-logo" onerror="this.style.display='none'" />
          <div class="pvc-l-org">
            <div class="pvc-l-org-am">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን</div>
            <div class="pvc-l-org-en">ETHIOPIA MISGANA EVANGELICAL CHURCH — YAYE LOCAL CHURCH</div>
          </div>
          <span class="pvc-badge-pill">${badgePillText}</span>
        </div>

        <div class="pvc-l-body">
          <div class="pvc-photo-box">
            <img src="${photoUrl}" alt="${esc(card.full_name)}" />
          </div>
          <div class="pvc-info-col">
            <div class="pvc-lbl-top">FULL NAME / ሙሉ ስም</div>
            <div class="pvc-fullname">${esc(card.full_name)}</div>
            <div class="pvc-id-line">ID NO: ${esc(card.card_code)}</div>
            ${tier !== 'member' ? `<div class="pvc-role-chip">${esc(card.role_title)}</div>` : ''}
            ${card.ministry ? `<div class="pvc-detail-line"><strong>Ministry:</strong> ${esc(card.ministry)}</div>` : ''}
            ${card.cell_group && card.cell_group !== '-' ? `<div class="pvc-detail-line"><strong>Cell Group:</strong> ${esc(card.cell_group)}</div>` : ''}
            <div class="pvc-detail-line"><strong>Phone:</strong> ${esc(card.phone || '-')}</div>
            <div class="pvc-detail-line" style="font-size:0.72rem;color:#475569;"><strong>Valid:</strong> ${esc(issued)} – ${esc(expiry)}</div>
          </div>
        </div>

        <div class="pvc-l-foot">
          <span>Property of Yaye Local Church</span>
          <span>${footRight}</span>
        </div>
      </div>

      <!-- ==================== BACK LANDSCAPE PVC CARD ==================== -->
      <div id="pvc-back" class="pvc-land pvc-${tier}">
        <div class="pvc-eth-flag"><span class="ef-g"></span><span class="ef-y"></span><span class="ef-r"></span></div>
        <div class="pvc-back-bar"></div>

        <div class="pvc-back-grid">
          <div class="pvc-qr-card">
            <img src="${qrSrc}" alt="QR Code" />
            <div class="pvc-qr-lbl">SCAN TO VERIFY</div>
          </div>
          <div class="pvc-back-text">
            <p>${backEn}</p>
            <p class="pvc-back-am">${backAm}</p>
            <div class="pvc-emerg">Emergency: ${esc(emergencyText)}</div>
            <div class="pvc-sig-title">Chairperson Signature:</div>
            <div class="pvc-sig-line"></div>
          </div>
        </div>

        <div class="pvc-l-foot">
          <span>${esc(card.card_code)}</span>
          <span>Yaye Local Church · Ethiopia</span>
        </div>
      </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"></script>
    <script>
      async function downloadCardPng(elementId, filename) {
        var el = document.getElementById(elementId);
        if (!el) return;
        if (typeof html2canvas === 'undefined') {
          alert('Please tap Print / PDF button.');
          return;
        }
        try {
          if (window.showYayeToast) showYayeToast('⏳ Preparing high-resolution PNG...');
          var canvas = await html2canvas(el, {
            scale: 3,
            useCORS: true,
            allowTaint: false,
            backgroundColor: elementId === 'pvc-both-stage' ? '#ffffff' : null
          });
          var link = document.createElement('a');
          link.download = filename;
          link.href = canvas.toDataURL('image/png', 1.0);
          document.body.appendChild(link);
          link.click();
          link.remove();
          if (window.showYayeToast) showYayeToast('✅ Downloaded: ' + filename);
        } catch (err) {
          console.error(err);
          alert('PNG export blocked on this browser; please tap Print / PDF.');
        }
      }
    </script>
  `;
}

module.exports = function mountIdCardSystem(app, ctx) {
  const { q, qOne, ready, upload, saveFileToDb, logActivity, requireRole } = ctx;

  const idReady = (async () => {
    await ready;
    await q(`CREATE TABLE IF NOT EXISTS official_id_cards (
      id SERIAL PRIMARY KEY,
      card_code TEXT UNIQUE NOT NULL,
      tier TEXT NOT NULL DEFAULT 'member',
      full_name TEXT NOT NULL,
      role_title TEXT NOT NULL,
      phone TEXT,
      emergency_contact TEXT,
      ministry TEXT,
      cell_group TEXT,
      photo_file TEXT,
      issued_eth_date TEXT,
      expiry_eth_date TEXT,
      status TEXT DEFAULT 'Active',
      issued_by TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );`);
    try { await q('ALTER TABLE official_id_cards ADD COLUMN IF NOT EXISTS emergency_contact TEXT'); } catch (_) {}
    try { await q('ALTER TABLE members ADD COLUMN IF NOT EXISTS emergency_contact TEXT'); } catch (_) {}
  })().catch(err => console.error('[ID Card DB Init Error]', err));

  // ===========================================================================
  // 1. SECRETARY DIGITAL ID CARD STUDIO (/secretary/id-cards) — Secretary & Chairperson ONLY
  // ===========================================================================
  app.get('/secretary/id-cards', requireRole('secretary', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await idReady;
    const search = String(req.query.q || '').trim();
    const leaders = await q("SELECT * FROM official_id_cards WHERE tier='leader' ORDER BY id ASC");
    const deacons = await q("SELECT * FROM official_id_cards WHERE tier='deacon' ORDER BY id DESC");
    const members = search
      ? await q('SELECT * FROM members WHERE full_name ILIKE $1 OR phone ILIKE $1 OR member_code ILIKE $1 ORDER BY id DESC LIMIT 120', [`%${search}%`])
      : await q('SELECT * FROM members ORDER BY id DESC LIMIT 120');
    const memberDeacons = members.filter(m => String(m.ministry || '').toLowerCase().includes('deacon') || String(m.ministry || '').includes('ዲያቆን'));
    const dates = computeEthDates();

    const body = `
      ${getIdCardCss()}
      ${renderLangSwitcherBar(req, lang)}

      <div class="id-studio-bar">
        <div>
          <strong style="font-size:1.02rem;">🪪 ${L(lang, 'የጸሐፊ ዲጂታል መታወቂያ ስቱዲዮ (Landscape PVC ID)', 'Secretary Digital ID Studio (Landscape PVC)', 'Borreessaanchu Dijitaale ID Istudiyo')}</strong><br/>
          <small style="color:#fde68a;">${L(lang, 'መታወቂያ ማዘጋጀትና ማውረድ (Download) የሚችለው የቤተክርስቲያኑ ጸሐፊ ብቻ ነው።', 'Only the Church Secretary can issue & download official PVC ID cards.', 'Ofisiyale ID qixxeessanna fushsha dandaannohu Borreessaanchu callaho.')}</small>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="#tab-leaders" class="id-dl-btn btn-gold" style="padding:6px 12px;font-size:0.78rem;">👑 ${L(lang, '7 መሪዎች', '7 Leaders', '7 Massaagaano')} (${leaders.length}/7)</a>
          <a href="#tab-deacons" class="id-dl-btn btn-emerald" style="padding:6px 12px;font-size:0.78rem;">🧺 ${L(lang, 'ዲያቆናት', 'Deacons', 'Diyaaqoona')} (${deacons.length})</a>
          <a href="#tab-members" class="id-dl-btn btn-royal" style="padding:6px 12px;font-size:0.78rem;">🪪 ${L(lang, 'አባላት', 'Members', 'Miilla')} (${members.length})</a>
          <a href="/secretary/id-cards/bulk-print?group=members&lang=${lang}" class="id-dl-btn btn-gold" style="padding:6px 12px;font-size:0.78rem;">🖨️ ${L(lang, 'በA4 ብዙ ID አትም', 'Bulk A4 Sheet', 'A4 ID Attami')}</a>
          <a href="/secretary?lang=${lang}" class="id-dl-btn btn-violet" style="padding:6px 12px;font-size:0.78rem;">&larr; ${L(lang, 'ጸሐፊ ዳሽቦርድ', 'Secretary', 'Borreessaanchu')}</a>
        </div>
      </div>

      <!-- SECTION 1: 7 CHURCH LEADERS (ROYAL NAVY & 24K GOLD LANDSCAPE VIP) -->
      <div id="tab-leaders" class="adm-card" style="border-top:5px solid #d4af37;">
        <h2 style="margin-top:0;color:#92400e;">👑 ${L(lang, '1. የቤተክርስቲያኑ 7 መሪዎች ልዩ VIP መታወቂያ (Navy & 24K Gold)', '1. Church 7 Leaders Executive VIP IDs (Navy & 24K Gold)', '1. Beetete Kiristaane 7 Massaagaano VIP ID')}</h2>
        <form method="POST" action="/secretary/id-cards/create?lang=${lang}" enctype="multipart/form-data">
          <input type="hidden" name="tier" value="leader" />
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;">
            <input name="full_name" placeholder="${L(lang, 'የመሪው ሙሉ ስም *', 'Leader Full Name *', 'Massagaanchu Su\'ma *')}" required />
            <select name="role_preset">
              ${SEVEN_LEADER_ROLES.map(([en, am, badge]) => `<option value="${esc(badge)}">${esc(L(lang, am, en, am))}</option>`).join('')}
              <option value="CUSTOM">${L(lang, 'ሌላ የመሪነት ስም...', 'Other Leadership Title...', 'Wole...')}</option>
            </select>
            <input name="custom_role" placeholder="${L(lang, 'ልዩ ኃላፊነት (Optional)', 'Custom Title (Optional)', 'Baxxino Looso')}" />
            <input name="phone" placeholder="${L(lang, 'ስልክ ቁጥር', 'Phone Number', 'Bilbila')}" />
            <input name="emergency_contact" placeholder="${L(lang, 'የአደጋ ጊዜ ተጠሪ (ስምና ስልክ)', 'Emergency Contact (Name & Phone)', 'Rakkino Yanna Bilbila')}" />
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;align-items:center;">
            <input name="issued_eth_date" value="${esc(dates.issuedAm)}" />
            <input name="expiry_eth_date" value="${esc(dates.expiryAm)}" />
            <div><label style="font-size:0.78rem;font-weight:700;">📷 ${L(lang, 'የመሪው ፎቶ:', 'Leader Photo:', 'Foto:')}</label><input type="file" name="photo" accept="image/*" /></div>
            <button type="submit" class="id-dl-btn btn-gold" style="justify-content:center;border-radius:10px;">👑 ${L(lang, 'የመሪ ID ፍጠር', 'Create Leader ID', 'ID Qixxeessi')}</button>
          </div>
        </form>

        <div class="yaye-scroll-x" style="margin-top:14px;">
          <table class="adm-table">
            <tr><th>#</th><th>${L(lang,'ፎቶ','Photo','Foto')}</th><th>${L(lang,'መለያ & ስም','ID & Name','Su\'ma')}</th><th>${L(lang,'ድርሻ','Role','Looso')}</th><th>${L(lang,'አውርድ','Download','Fushshi')}</th><th></th></tr>
            ${leaders.length ? leaders.map((c, idx) => `
              <tr>
                <td><strong>${idx + 1}</strong></td>
                <td><img src="${c.photo_file ? '/files/' + encodeURIComponent(c.photo_file) : DEFAULT_AVATAR_SVG}" style="width:44px;height:44px;border-radius:10px;object-fit:cover;border:2px solid #d4af37;" /></td>
                <td><code>${esc(c.card_code)}</code><br/><strong>${esc(c.full_name)}</strong><br/><small>${esc(c.phone || '')}</small></td>
                <td><span class="yaye-pill yaye-pill-gold">${esc(c.role_title)}</span></td>
                <td><a href="/official-id/${encodeURIComponent(c.card_code)}?lang=${lang}" class="id-dl-btn btn-gold" style="padding:5px 12px;font-size:0.76rem;">👑 ${L(lang,'ክፈት & Download','Open & Download','Fani & Fushshi')}</a></td>
                <td><form method="POST" action="/secretary/id-cards/delete/${c.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td>
              </tr>`).join('') : `<tr><td colspan="6">${L(lang, '7ቱን የቤተክርስቲያኑ መሪዎች ከላይ ይመዝግቡ።', 'Add your 7 Church Leaders above.', '7 Massaagaano aleenni borreessi.')}</td></tr>`}
          </table>
        </div>
      </div>

      <!-- SECTION 2: DEACONS (ROYAL EMERALD & AMBER LANDSCAPE) -->
      <div id="tab-deacons" class="adm-card" style="border-top:5px solid #059669;">
        <h2 style="margin-top:0;color:#065f46;">🧺 ${L(lang, '2. የዲያቆናት ልዩ መታወቂያ (Royal Emerald & Amber)', '2. Deacons Distinct IDs (Royal Emerald & Amber)', '2. Diyaaqoona Baxxino ID')}</h2>
        <form method="POST" action="/secretary/id-cards/create?lang=${lang}" enctype="multipart/form-data">
          <input type="hidden" name="tier" value="deacon" />
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;">
            <input name="full_name" placeholder="${L(lang, 'የዲያቆኑ ሙሉ ስም *', 'Deacon Full Name *', 'Diyaaqoonu Su\'ma *')}" required />
            <select name="role_preset">
              ${DEACON_DUTIES.map(([en, am, badge]) => `<option value="${esc(badge)}">${esc(L(lang, am, en, am))}</option>`).join('')}
              <option value="CUSTOM">${L(lang, 'ሌላ የዲያቆን ክፍል...', 'Custom Deacon Role...', 'Wole...')}</option>
            </select>
            <input name="custom_role" placeholder="${L(lang, 'ልዩ ክፍል (Optional)', 'Custom Duty', 'Baxxino Looso')}" />
            <input name="phone" placeholder="${L(lang, 'ስልክ ቁጥር', 'Phone Number', 'Bilbila')}" />
            <input name="emergency_contact" placeholder="${L(lang, 'የአደጋ ጊዜ ተጠሪ (ስምና ስልክ)', 'Emergency Contact', 'Rakkino Yanna Bilbila')}" />
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;align-items:center;">
            <input name="issued_eth_date" value="${esc(dates.issuedAm)}" />
            <input name="expiry_eth_date" value="${esc(dates.expiryAm)}" />
            <div><label style="font-size:0.78rem;font-weight:700;">📷 ${L(lang, 'የዲያቆኑ ፎቶ:', 'Deacon Photo:', 'Foto:')}</label><input type="file" name="photo" accept="image/*" /></div>
            <button type="submit" class="id-dl-btn btn-emerald" style="justify-content:center;border-radius:10px;">🧺 ${L(lang, 'የዲያቆን ID ፍጠር', 'Create Deacon ID', 'ID Qixxeessi')}</button>
          </div>
        </form>

        <div class="yaye-scroll-x" style="margin-top:14px;">
          <table class="adm-table">
            <tr><th>${L(lang,'ፎቶ','Photo','Foto')}</th><th>${L(lang,'መለያ & ስም','ID & Name','Su\'ma')}</th><th>${L(lang,'ድርሻ','Duty','Soqqansho')}</th><th>${L(lang,'አውርድ','Download','Fushshi')}</th><th></th></tr>
            ${deacons.map(c => `
              <tr>
                <td><img src="${c.photo_file ? '/files/' + encodeURIComponent(c.photo_file) : DEFAULT_AVATAR_SVG}" style="width:44px;height:44px;border-radius:10px;object-fit:cover;border:2px solid #059669;" /></td>
                <td><code>${esc(c.card_code)}</code><br/><strong>${esc(c.full_name)}</strong></td>
                <td><span class="yaye-pill yaye-pill-green">${esc(c.role_title)}</span></td>
                <td><a href="/official-id/${encodeURIComponent(c.card_code)}?lang=${lang}" class="id-dl-btn btn-emerald" style="padding:5px 12px;font-size:0.76rem;">🧺 ${L(lang,'ክፈት & Download','Open & Download','Fani & Fushshi')}</a></td>
                <td><form method="POST" action="/secretary/id-cards/delete/${c.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td>
              </tr>`).join('')}
            ${memberDeacons.map(m => `
              <tr>
                <td><img src="${m.photo_file ? '/files/' + encodeURIComponent(m.photo_file) : DEFAULT_AVATAR_SVG}" style="width:44px;height:44px;border-radius:10px;object-fit:cover;border:2px solid #059669;" /></td>
                <td><code>${esc(m.member_code)}</code><br/><strong>${esc(m.full_name)}</strong></td>
                <td><span class="yaye-pill yaye-pill-green">DEACON • ዲያቆን</span></td>
                <td><a href="/member-card/${encodeURIComponent(m.member_code)}?tier=deacon&lang=${lang}" class="id-dl-btn btn-emerald" style="padding:5px 12px;font-size:0.76rem;">🧺 ${L(lang,'የዲያቆን ID','Deacon ID','Diyaaqoonu ID')}</a></td>
                <td>-</td>
              </tr>`).join('')}
            ${(!deacons.length && !memberDeacons.length) ? `<tr><td colspan="5">${L(lang, 'ዲያቆናትን ከላይ ይመዝግቡ።', 'Add Church Deacons above.', 'Diyaaqoona aleenni borreessi.')}</td></tr>` : ''}
          </table>
        </div>
      </div>

      <!-- SECTION 3: CHURCH MEMBERS (UNIFORM BLUE->AMBER LANDSCAPE ID) -->
      <div id="tab-members" class="adm-card" style="border-top:5px solid #2563eb;">
        <h2 style="margin-top:0;color:#1e3a8a;">🪪 ${L(lang, '3. የቤተክርስቲያን አባላት ወጥ/ተመሳሳይ መታወቂያ (Uniform Member ID)', '3. Church Members Uniform IDs (Identical Classic Design)', '3. Beetete Kiristaane Miillate Mittu Danu ID')}</h2>
        <form method="GET" action="/secretary/id-cards#tab-members" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <input type="hidden" name="lang" value="${lang}" />
          <input name="q" value="${esc(search)}" placeholder="${L(lang, 'አባል በስም፣ ስልክ ወይም ID ፈልግ...', 'Search member by name, phone or ID...', 'Miila su\'manni hasi...')}" style="flex:1;min-width:180px;margin:0;" />
          <button type="submit" class="id-dl-btn btn-royal" style="border-radius:10px;">🔍 ${L(lang, 'ፈልግ', 'Search', 'Hasi')}</button>
        </form>

        <div class="yaye-scroll-x">
          <table class="adm-table">
            <tr><th>${L(lang,'ፎቶ','Photo','Foto')}</th><th>${L(lang,'መለያ & ስም','ID & Name','ID & Su\'ma')}</th><th>${L(lang,'ዘርፍ & ቀጠና','Ministry & Ketena','Soqqansho')}</th><th>${L(lang,'ፎቶ & የአደጋ ተጠሪ','Photo & Emergency','Foto & Bilbila')}</th><th>${L(lang,'መታወቂያ አውርድ','Download ID','ID Fushshi')}</th></tr>
            ${members.length ? members.map(m => `
              <tr>
                <td><img src="${m.photo_file ? '/files/' + encodeURIComponent(m.photo_file) : DEFAULT_AVATAR_SVG}" style="width:42px;height:42px;border-radius:10px;object-fit:cover;border:2px solid #f59e0b;" /></td>
                <td><code>${esc(m.member_code)}</code><br/><strong>${esc(m.full_name)}</strong><br/><small>${esc(m.phone || '')}</small></td>
                <td>${esc(m.ministry || '-')}<br/><small>${esc(m.cell_group || '')}</small></td>
                <td>
                  <form method="POST" action="/secretary/id-cards/member-photo/${m.id}?lang=${lang}" enctype="multipart/form-data" style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin:0;">
                    <input name="emergency_contact" value="${esc(m.emergency_contact || '')}" placeholder="Emergency Name (09...)" style="width:140px;padding:3px 6px;font-size:0.72rem;margin:0;" />
                    <input type="file" name="photo" accept="image/*" style="width:120px;padding:2px;font-size:0.7rem;margin:0;" />
                    <button type="submit" class="adm-btn-sm adm-btn-blue">💾</button>
                  </form>
                </td>
                <td>
                  <a href="/member-card/${encodeURIComponent(m.member_code)}?lang=${lang}" class="id-dl-btn btn-royal" style="padding:5px 12px;font-size:0.76rem;">🪪 ${L(lang,'ክፈት & Download','Open & Download','Fani & Fushshi')}</a>
                </td>
              </tr>`).join('') : `<tr><td colspan="5">${L(lang, 'የተመዘገበ አባል አልተገኘም።', 'No registered members found.', 'Miilu diafamino.')}</td></tr>`}
          </table>
        </div>
      </div>
    `;
    res.send(renderLayout(req, { title: L(lang, 'የጸሐፊ ID ስቱዲዮ', 'Secretary ID Studio', 'ID Istudiyo'), body }));
  });

  // Create Leader or Deacon Official ID Card (Secretary / Chairperson ONLY)
  app.post('/secretary/id-cards/create', requireRole('secretary', 'chairperson'), upload.single('photo'), async (req, res) => {
    const lang = getActiveLang(req);
    await idReady;
    const tier = req.body.tier === 'leader' ? 'leader' : (req.body.tier === 'deacon' ? 'deacon' : 'member');
    const fullName = xss(String(req.body.full_name || '').trim()).slice(0, 120);
    const preset = String(req.body.role_preset || '').trim();
    const customRole = xss(String(req.body.custom_role || '').trim()).slice(0, 80);
    const roleTitle = (preset === 'CUSTOM' || customRole) ? (customRole || preset) : preset;
    const phone = xss(String(req.body.phone || '').trim()).slice(0, 40);
    const emerg = xss(String(req.body.emergency_contact || '').trim()).slice(0, 100);
    const dates = computeEthDates();
    const issued = xss(String(req.body.issued_eth_date || dates.issuedAm).trim());
    const expiry = xss(String(req.body.expiry_eth_date || dates.expiryAm).trim());
    const photoFile = await saveFileToDb(req.file);

    let prefix = 'YMEC';
    if (tier === 'leader') prefix = 'YMEC-LDR';
    if (tier === 'deacon') prefix = 'YMEC-DCN';
    const cardCode = `${prefix}-${crypto.randomInt(10000, 99999)}`;

    if (fullName) {
      await q(
        `INSERT INTO official_id_cards (card_code, tier, full_name, role_title, phone, emergency_contact, ministry, photo_file, issued_eth_date, expiry_eth_date, issued_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [cardCode, tier, fullName, roleTitle || (tier === 'leader' ? 'CHURCH LEADER' : 'DEACON'), phone, emerg, tier === 'leader' ? 'Executive Leadership' : 'Deacons Council', photoFile, issued, expiry, req.session.user.full_name]
      );
      await logActivity(req, 'ISSUE_OFFICIAL_ID', `${tier.toUpperCase()}: ${fullName} (${cardCode})`);
      return res.redirect(`/official-id/${encodeURIComponent(cardCode)}?saved=1&lang=${lang}`);
    }
    res.redirect(`/secretary/id-cards?lang=${lang}`);
  });

  app.post('/secretary/id-cards/delete/:id', requireRole('secretary', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await idReady;
    await q('DELETE FROM official_id_cards WHERE id=$1', [req.params.id]);
    res.redirect(`/secretary/id-cards?saved=1&lang=${lang}`);
  });

  app.post('/secretary/id-cards/member-photo/:id', requireRole('secretary', 'chairperson'), upload.single('photo'), async (req, res) => {
    const lang = getActiveLang(req);
    await idReady;
    const photoFile = await saveFileToDb(req.file);
    const emerg = xss(String(req.body.emergency_contact || '').trim()).slice(0, 100);
    if (photoFile) {
      await q('UPDATE members SET photo_file=$1, emergency_contact=$2 WHERE id=$3', [photoFile, emerg, req.params.id]);
    } else {
      await q('UPDATE members SET emergency_contact=$1 WHERE id=$2', [emerg, req.params.id]);
    }
    res.redirect(`/secretary/id-cards?saved=1&lang=${lang}#tab-members`);
  });

  // 2. VIEW & DOWNLOAD OFFICIAL LEADER / DEACON ID CARD (Secretary / Chairperson ONLY)
  app.get('/official-id/:code', requireRole('secretary', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await idReady;
    const code = String(req.params.code || '').trim();
    const card = await qOne('SELECT * FROM official_id_cards WHERE card_code=$1', [code]);
    if (!card) return res.redirect(`/secretary/id-cards?lang=${lang}`);
    const body = `${renderLangSwitcherBar(req, lang)}${renderCardHtml(card, req, lang)}`;
    res.send(renderLayout(req, { title: `ID Card — ${card.full_name}`, body }));
  });

  // 3. VIEW & DOWNLOAD UNIFORM MEMBER ID CARD (Secretary / Chairperson ONLY)
  app.get('/member-card/:code', requireRole('secretary', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await idReady;
    const code = String(req.params.code || '').trim();

    const official = await qOne('SELECT * FROM official_id_cards WHERE card_code=$1', [code]);
    if (official) {
      const body = `${renderLangSwitcherBar(req, lang)}${renderCardHtml(official, req, lang)}`;
      return res.send(renderLayout(req, { title: `ID Card — ${official.full_name}`, body }));
    }

    const m = await qOne('SELECT * FROM members WHERE member_code=$1', [code]);
    if (!m) return res.redirect(`/secretary/id-cards?lang=${lang}`);

    const requestedTier = req.query.tier === 'deacon' ? 'deacon' : 'member';
    const dates = computeEthDates();
    const card = {
      card_code: m.member_code,
      tier: requestedTier,
      full_name: m.full_name,
      role_title: requestedTier === 'deacon' ? 'DEACON • ዲያቆን' : (m.ministry || 'ACTIVE MEMBER'),
      ministry: m.ministry || 'Congregation / ምዕመን',
      cell_group: m.cell_group || '-',
      phone: m.phone || '-',
      emergency_contact: m.emergency_contact || m.phone || 'Yaye Church Office',
      photo_file: m.photo_file || '',
      issued_eth_date: dates.issuedAm,
      expiry_eth_date: dates.expiryAm
    };

    const body = `${renderLangSwitcherBar(req, lang)}${renderCardHtml(card, req, lang)}`;
    res.send(renderLayout(req, { title: `Member ID ${card.card_code}`, body }));
  });

  // 4. PUBLIC QR VERIFICATION (/verify-member/:code — Read-only verification, NO download button)
  app.get('/verify-member/:code', async (req, res) => {
    const lang = getActiveLang(req);
    await idReady;
    const code = String(req.params.code || '').trim();
    const official = await qOne('SELECT * FROM official_id_cards WHERE card_code=$1', [code]);
    const member = official ? null : await qOne('SELECT * FROM members WHERE member_code=$1', [code]);
    const rec = official || member;

    let body = '';
    if (rec) {
      const isLeader = official && official.tier === 'leader';
      const isDeacon = official && official.tier === 'deacon';
      const badge = isLeader
        ? `<span class="yaye-pill yaye-pill-gold">👑 ${L(lang, 'የተረጋገጠ የቤተክርስቲያን መሪ', 'Verified Executive Church Leader', 'Buuxamino Massagaanchu')}</span>`
        : (isDeacon
          ? `<span class="yaye-pill yaye-pill-green">🧺 ${L(lang, 'የተረጋገጠ ዲያቆን', 'Verified Church Deacon', 'Buuxamino Diyaaqoona')}</span>`
          : `<span class="yaye-pill yaye-pill-blue">🪪 ${L(lang, 'የተረጋገጠ የቤተክርስቲያን አባል', 'Verified Active Member', 'Buuxamino Miila')}</span>`);
      const photo = rec.photo_file ? `/files/${encodeURIComponent(rec.photo_file)}` : DEFAULT_AVATAR_SVG;
      const roleTxt = official ? official.role_title : (member.ministry || 'Active Member');
      const idCode = official ? official.card_code : member.member_code;

      body = `
        ${renderLangSwitcherBar(req, lang)}
        <div class="card" style="max-width:460px;margin:24px auto;padding:26px;text-align:center;">
          <div style="font-size:42px;margin-bottom:8px;">✅</div>
          <img src="${photo}" alt="${esc(rec.full_name)}" style="width:96px;height:112px;border-radius:14px;object-fit:cover;border:3px solid ${isLeader ? '#d4af37' : (isDeacon ? '#059669' : '#f59e0b')};margin-bottom:10px;" />
          <h2 style="margin:4px 0 8px;color:#0b192c;">${esc(rec.full_name)}</h2>
          <div style="margin-bottom:12px;">${badge}</div>
          <p style="margin:6px 0;"><strong>ID NO:</strong> <code>${esc(idCode)}</code></p>
          <p style="margin:6px 0;"><strong>${L(lang, 'ድርሻ / ዘርፍ', 'Role / Ministry', 'Soqqansho')}:</strong> ${esc(roleTxt)}</p>
          <p style="margin:6px 0;"><strong>${L(lang, 'ሁኔታ', 'Status', 'Gara')}:</strong> <span class="yaye-pill yaye-pill-green">${esc(rec.status || 'Active')}</span></p>
          <div style="margin-top:14px;"><a href="/?lang=${lang}">&larr; ${L(lang, 'ወደ ዋናው ገጽ', 'Home', 'Umi Qoola')}</a></div>
        </div>`;
    } else {
      body = `
        ${renderLangSwitcherBar(req, lang)}
        <div class="card" style="max-width:460px;margin:24px auto;padding:26px;text-align:center;">
          <div style="font-size:48px;">❌</div>
          <h2 style="color:#dc2626;">${L(lang, 'መታወቂያው አልተገኘም', 'ID Card Not Found', 'Tawaqiyu Diafamino')}</h2>
          <p>ID: <strong>${esc(code)}</strong></p>
          <a href="/?lang=${lang}">&larr; ${L(lang, 'ወደ ዋናው ገጽ', 'Home', 'Umi Qoola')}</a>
        </div>`;
    }
    res.send(renderLayout(req, { title: 'Verify ID Card', body }));
  });
};
