/**
 * id-card-system.js — Student-Union / Executive PVC Quality Digital ID Card Studio
 * Strictly managed & downloaded by the Church Secretary (and Chairperson Super-Admin).
 *
 * 3 Distinct Visual Tiers:
 *   1. 'leader' (7 Church Leaders)  — Imperial Royal Navy & 24K Gold Foil Executive VIP Design
 *   2. 'deacon' (Church Deacons)    — Royal Emerald & Warm Amber-Bronze Service Badge Design
 *   3. 'member' (Church Members)    — Uniform Classic Royal Sapphire & Pure White Institutional Design
 *
 * Features:
 *   - Front & Back Standard Portrait Lanyard-Ready PVC Cards (with punch slot, seal, signature & QR)
 *   - High-Res 3x PNG Download (Front, Back, or Front+Back Combined) + Clean Print/PDF
 *   - Auto Ethiopian Calendar Issue Date & 2-Year Expiry Date
 *   - Photo upload / update directly inside Secretary ID Studio
 *   - Public QR Verification (/verify-member/:code & /verify-id/:code) without exposing ID download
 *   - Full 3-Language Support (Amharic, English, Sidaamu Afoo)
 */
const crypto = require('crypto');
const xss = require('xss');
const { esc, renderLayout } = require('./ui-theme');
const { getActiveLang, L, getEthiopianNow, renderLangSwitcherBar } = require('./trilingual-ethiopian');

const DEFAULT_AVATAR_SVG = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
    <rect width="160" height="160" fill="#e2e8f0"/>
    <circle cx="80" cy="60" r="30" fill="#94a3b8"/>
    <path d="M26 146 C26 112 50 96 80 96 C110 96 134 112 134 146 Z" fill="#94a3b8"/>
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
        border:1px solid rgba(212,175,55,0.55); margin-bottom:16px;
      }
      .id-action-strip {
        display:flex; justify-content:center; align-items:center; flex-wrap:wrap; gap:10px;
        margin:16px auto 22px; max-width:780px;
      }
      .id-dl-btn {
        border:none; border-radius:999px; padding:10px 18px; font-weight:800; font-size:0.86rem;
        cursor:pointer; color:#fff; display:inline-flex; align-items:center; gap:6px;
        box-shadow:0 8px 18px rgba(0,0,0,0.22); transition:transform 0.18s ease;
        text-decoration:none;
      }
      .id-dl-btn:hover { transform:translateY(-2px); }
      .btn-gold { background:linear-gradient(135deg,#b45309,#f59e0b); color:#0b192c; }
      .btn-emerald { background:linear-gradient(135deg,#047857,#10b981); }
      .btn-royal { background:linear-gradient(135deg,#1d4ed8,#2563eb); }
      .btn-violet { background:linear-gradient(135deg,#6d28d9,#9333ea); }

      /* Front + Back PVC Stage */
      .id-stage {
        display:flex; justify-content:center; align-items:flex-start; flex-wrap:wrap; gap:26px;
        padding:12px 6px 24px; max-width:780px; margin:0 auto;
      }

      /* Base Portrait PVC ID Card (CR80 Student Union Style: 340 x 536 px) */
      .pvc-card {
        width:340px; height:536px; border-radius:20px; position:relative; overflow:hidden;
        background:#ffffff; color:#0f172a; flex-shrink:0;
        box-shadow:0 22px 48px rgba(7, 15, 35, 0.34);
        display:flex; flex-direction:column; justify-content:space-between;
        font-family:'Noto Sans Ethiopic','Plus Jakarta Sans',sans-serif;
        text-align:center; box-sizing:border-box;
      }
      .pvc-slot {
        width:52px; height:10px; border-radius:999px;
        background:rgba(255,255,255,0.88); border:1.5px solid rgba(15,23,42,0.22);
        margin:10px auto 6px; position:relative; z-index:4;
        box-shadow:inset 0 2px 4px rgba(0,0,0,0.25);
      }

      /* ======================================================================
         TIER 1: 7 CHURCH LEADERS — IMPERIAL NAVY & 24K GOLD FOIL VIP DESIGN
         ====================================================================== */
      .pvc-leader {
        border:2.5px solid #d4af37;
        background:linear-gradient(180deg, #fffdf7 0%, #ffffff 55%, #fef9e7 100%);
      }
      .pvc-leader .pvc-header {
        background:linear-gradient(145deg, #07142b 0%, #132a57 62%, #1e3a8a 100%);
        color:#ffffff; padding:0 14px 36px; position:relative;
        clip-path:polygon(0 0, 100% 0, 100% 82%, 50% 100%, 0 82%);
      }
      .pvc-leader .pvc-header::after {
        content:''; position:absolute; inset:0; opacity:0.12; pointer-events:none;
        background-image:repeating-linear-gradient(45deg, #facc15 0, #facc15 1px, transparent 1px, transparent 14px),
                         repeating-linear-gradient(-45deg, #facc15 0, #facc15 1px, transparent 1px, transparent 14px);
      }
      .pvc-leader .pvc-gold-line {
        height:5px; width:100%;
        background:linear-gradient(90deg, #92400e, #f59e0b, #fef08a, #d97706, #92400e);
        position:absolute; top:0; left:0; z-index:5;
      }
      .pvc-leader .pvc-tier-pill {
        display:inline-block; margin-top:4px; padding:3px 12px; border-radius:999px;
        background:linear-gradient(135deg, #b45309, #fbbf24, #d97706);
        color:#091428; font-size:0.64rem; font-weight:900; letter-spacing:0.8px;
        box-shadow:0 3px 10px rgba(245,158,11,0.45);
      }
      .pvc-leader .pvc-photo-wrap {
        width:118px; height:118px; margin:-44px auto 8px; border-radius:50%; padding:4px;
        background:conic-gradient(from 0deg, #b45309, #fef08a, #d97706, #fde047, #b45309);
        box-shadow:0 10px 24px rgba(10, 22, 48, 0.3); position:relative; z-index:5;
      }
      .pvc-leader .pvc-photo-wrap img {
        width:100%; height:100%; border-radius:50%; object-fit:cover; background:#fff;
        border:2.5px solid #fff; box-sizing:border-box; display:block;
      }
      .pvc-leader .pvc-crown-badge {
        position:absolute; bottom:-2px; right:2px; width:28px; height:28px; border-radius:50%;
        background:linear-gradient(135deg, #0b192c, #1e3a8a); color:#fde047;
        border:2px solid #f59e0b; display:flex; align-items:center; justify-content:center;
        font-size:0.82rem; box-shadow:0 3px 8px rgba(0,0,0,0.3);
      }
      .pvc-leader .pvc-role-banner {
        margin:6px 18px 8px; padding:6px 10px; border-radius:10px;
        background:linear-gradient(90deg, #0b192c 0%, #1e3a8a 50%, #0b192c 100%);
        color:#fef08a; border:1.5px solid #d4af37;
        font-size:0.78rem; font-weight:800; letter-spacing:0.4px;
        box-shadow:0 4px 12px rgba(11, 25, 44, 0.22);
      }
      .pvc-leader .pvc-footer {
        background:linear-gradient(90deg, #07142b, #1e3a8a, #07142b);
        color:#fef08a; padding:7px 14px; font-size:0.68rem; font-weight:700;
        border-top:2.5px solid #d4af37;
        display:flex; justify-content:space-between; align-items:center;
      }

      /* ======================================================================
         TIER 2: CHURCH DEACONS — ROYAL EMERALD & AMBER-BRONZE SERVICE DESIGN
         ====================================================================== */
      .pvc-deacon {
        border:2.5px solid #059669;
        background:linear-gradient(180deg, #f7fffb 0%, #ffffff 60%, #ecfdf5 100%);
      }
      .pvc-deacon .pvc-header {
        background:linear-gradient(135deg, #064e3b 0%, #047857 58%, #0f766e 100%);
        color:#ffffff; padding:0 14px 34px; position:relative;
        clip-path:polygon(0 0, 100% 0, 100% 78%, 0 96%);
      }
      .pvc-deacon .pvc-gold-line {
        height:5px; width:100%;
        background:linear-gradient(90deg, #b45309, #f59e0b, #34d399, #f59e0b);
        position:absolute; top:0; left:0; z-index:5;
      }
      .pvc-deacon .pvc-tier-pill {
        display:inline-block; margin-top:4px; padding:3px 12px; border-radius:6px;
        background:linear-gradient(135deg, #d97706, #fbbf24);
        color:#064e3b; font-size:0.65rem; font-weight:900; letter-spacing:0.8px;
      }
      .pvc-deacon .pvc-photo-wrap {
        width:112px; height:112px; margin:-42px auto 8px; border-radius:22px; padding:4px;
        background:linear-gradient(135deg, #047857, #f59e0b, #0f766e);
        box-shadow:0 10px 22px rgba(6, 78, 59, 0.28); position:relative; z-index:5;
      }
      .pvc-deacon .pvc-photo-wrap img {
        width:100%; height:100%; border-radius:18px; object-fit:cover; background:#fff;
        border:2.5px solid #fff; box-sizing:border-box; display:block;
      }
      .pvc-deacon .pvc-role-banner {
        margin:6px 18px 8px; padding:6px 10px; border-radius:999px;
        background:linear-gradient(90deg, #064e3b, #0f766e);
        color:#fef9c3; border:1.5px solid #f59e0b;
        font-size:0.76rem; font-weight:800;
      }
      .pvc-deacon .pvc-footer {
        background:linear-gradient(90deg, #064e3b, #0f766e);
        color:#fef9c3; padding:7px 14px; font-size:0.68rem; font-weight:700;
        border-top:2.5px solid #f59e0b;
        display:flex; justify-content:space-between; align-items:center;
      }

      /* ======================================================================
         TIER 3: CHURCH MEMBERS — UNIFORM CLASSIC ROYAL SAPPHIRE INSTITUTIONAL
         ====================================================================== */
      .pvc-member {
        border:2px solid #2563eb;
        background:linear-gradient(180deg, #f8fbff 0%, #ffffff 65%, #eff6ff 100%);
      }
      .pvc-member .pvc-header {
        background:linear-gradient(135deg, #1e3a8a 0%, #2563eb 65%, #0284c7 100%);
        color:#ffffff; padding:0 14px 30px; position:relative;
        border-bottom-left-radius:50% 24px; border-bottom-right-radius:50% 24px;
      }
      .pvc-member .pvc-gold-line {
        height:4px; width:100%;
        background:linear-gradient(90deg, #38bdf8, #ffffff, #38bdf8);
        position:absolute; top:0; left:0; z-index:5;
      }
      .pvc-member .pvc-tier-pill {
        display:inline-block; margin-top:4px; padding:3px 12px; border-radius:999px;
        background:rgba(255,255,255,0.22); border:1px solid rgba(255,255,255,0.55);
        color:#ffffff; font-size:0.64rem; font-weight:800; letter-spacing:0.6px;
      }
      .pvc-member .pvc-photo-wrap {
        width:108px; height:108px; margin:-36px auto 8px; border-radius:16px; padding:3.5px;
        background:linear-gradient(135deg, #1e3a8a, #38bdf8);
        box-shadow:0 8px 18px rgba(30, 58, 138, 0.24); position:relative; z-index:5;
      }
      .pvc-member .pvc-photo-wrap img {
        width:100%; height:100%; border-radius:13px; object-fit:cover; background:#fff;
        border:2px solid #fff; box-sizing:border-box; display:block;
      }
      .pvc-member .pvc-role-banner {
        margin:5px 22px 8px; padding:5px 10px; border-radius:8px;
        background:#dbeafe; color:#1e3a8a; border:1px solid #93c5fd;
        font-size:0.76rem; font-weight:800;
      }
      .pvc-member .pvc-footer {
        background:linear-gradient(90deg, #1e3a8a, #2563eb);
        color:#ffffff; padding:7px 14px; font-size:0.68rem; font-weight:700;
        border-top:2px solid #38bdf8;
        display:flex; justify-content:space-between; align-items:center;
      }

      /* Shared Header Branding & Details Grid inside PVC Card */
      .pvc-org-row {
        display:flex; align-items:center; justify-content:center; gap:8px; position:relative; z-index:4;
      }
      .pvc-org-logo {
        width:38px !important; height:38px !important; max-width:38px !important; max-height:38px !important;
        border-radius:50%; object-fit:cover; background:#fff; border:2px solid #fef08a; flex-shrink:0;
      }
      .pvc-org-text { text-align:left; line-height:1.2; }
      .pvc-org-am { font-size:0.74rem; font-weight:800; color:#ffffff; }
      .pvc-org-en { font-size:0.6rem; color:#fde68a; font-weight:700; letter-spacing:0.2px; }

      .pvc-name {
        margin:2px 14px 2px; font-size:1.1rem; font-weight:800; color:#0b192c;
        line-height:1.22; word-break:break-word;
      }
      .pvc-id-code {
        font-size:0.75rem; font-weight:800; color:#475569; letter-spacing:0.6px; margin-bottom:4px;
      }

      .pvc-body-grid {
        display:flex; align-items:center; justify-content:space-between; gap:10px;
        padding:6px 16px 10px; text-align:left;
      }
      .pvc-meta { flex:1; font-size:0.72rem; line-height:1.55; color:#1e293b; }
      .pvc-meta div { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:205px; }
      .pvc-meta strong { color:#475569; font-weight:700; }
      .pvc-qr-mini {
        width:76px; height:76px; padding:3px; background:#fff; border-radius:10px;
        border:1.5px solid #cbd5e1; flex-shrink:0;
      }
      .pvc-qr-mini img { width:100%; height:100%; display:block; }

      /* Back Card Styling */
      .pvc-back-head {
        padding:12px 14px 10px; color:#fff; font-weight:800; font-size:0.78rem; letter-spacing:0.6px;
      }
      .pvc-leader .pvc-back-head { background:linear-gradient(90deg,#07142b,#1e3a8a); border-bottom:3px solid #d4af37; color:#fef08a; }
      .pvc-deacon .pvc-back-head { background:linear-gradient(90deg,#064e3b,#0f766e); border-bottom:3px solid #f59e0b; color:#fef9c3; }
      .pvc-member .pvc-back-head { background:linear-gradient(90deg,#1e3a8a,#2563eb); border-bottom:3px solid #38bdf8; color:#ffffff; }

      .pvc-back-body {
        padding:14px 18px; flex:1; display:flex; flex-direction:column; justify-content:space-between; align-items:center;
      }
      .pvc-back-stmt {
        font-size:0.74rem; line-height:1.55; color:#334155; background:rgba(241,245,249,0.85);
        padding:10px 12px; border-radius:12px; border:1px solid #e2e8f0; text-align:center;
      }
      .pvc-back-qr {
        width:128px; height:128px; padding:6px; background:#fff; border-radius:14px;
        border:2px solid #cbd5e1; box-shadow:0 6px 16px rgba(0,0,0,0.08);
      }
      .pvc-leader .pvc-back-qr { border-color:#d4af37; }
      .pvc-deacon .pvc-back-qr { border-color:#059669; }
      .pvc-member .pvc-back-qr { border-color:#2563eb; }
      .pvc-back-qr img { width:100%; height:100%; display:block; }

      .pvc-sig-row {
        width:100%; display:flex; justify-content:space-between; align-items:flex-end; gap:10px;
        font-size:0.68rem; color:#334155; padding-top:8px; border-top:1px dashed #cbd5e1;
      }
      .pvc-seal-stamp {
        width:56px; height:56px; border-radius:50%; border:2px dashed #b45309;
        display:flex; align-items:center; justify-content:center; flex-direction:column;
        font-size:0.52rem; font-weight:800; color:#b45309; line-height:1.15;
        transform:rotate(-10deg); background:rgba(254,249,195,0.45);
      }
      .pvc-deacon .pvc-seal-stamp { border-color:#047857; color:#047857; background:rgba(209,250,229,0.45); }
      .pvc-member .pvc-seal-stamp { border-color:#1e3a8a; color:#1e3a8a; background:rgba(219,234,254,0.45); }

      @media print {
        @page { size: A4 landscape; margin: 10mm; }
        body { background:#fff !important; padding:0 !important; }
        .no-print, .id-studio-bar, .id-action-strip, .yaye-lang-bar, .yaye-mobile-nav, .yaye-ambient-bg { display:none !important; }
        .id-stage { gap:18px !important; padding:0 !important; flex-wrap:nowrap !important; }
        .pvc-card { box-shadow:none !important; -webkit-print-color-adjust:exact !important; print-color-adjust:exact !important; }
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

  const tierPill = tier === 'leader'
    ? '★ EXECUTIVE LEADERSHIP • የቤተክርስቲያን አመራር ★'
    : (tier === 'deacon'
      ? '✦ OFFICIAL DEACON • የተሾመ ዲያቆን ✦'
      : 'CHURCH MEMBER • የቤተክርስቲያን አባል');

  const roleBanner = card.role_title || (tier === 'leader'
    ? 'CHURCH LEADER • የቤተክርስቲያን መሪ'
    : (tier === 'deacon' ? 'DEACON • ዲያቆን' : (card.ministry || 'ACTIVE MEMBER • ንቁ አባል')));

  const backTitle = tier === 'leader'
    ? '👑 OFFICIAL LEADERSHIP CREDENTIAL'
    : (tier === 'deacon' ? '🧺 OFFICIAL DEACON CREDENTIAL' : '🪪 OFFICIAL MEMBERSHIP ID CARD');

  const backStatementAm = tier === 'leader'
    ? 'ይህ መታወቂያ ካርድ ተሸካሚው የያዬ አጥቢያ ቤተክርስቲያን ኦፊሴላዊ የአመራር አባል መሆናቸውን ያረጋግጣል።'
    : (tier === 'deacon'
      ? 'ይህ መታወቂያ ካርድ ተሸካሚው በያዬ አጥቢያ ቤተክርስቲያን የተሾሙ ዲያቆን መሆናቸውን ያረጋግጣል።'
      : 'ይህ መታወቂያ ካርድ ተሸካሚው የያዬ አጥቢያ ቤተክርስቲያን የተመዘገበ ንቁ አባል መሆናቸውን ያረጋግጣል።');

  const backStatementEn = tier === 'leader'
    ? 'This card certifies that the bearer is an official Executive Leader of Yaye Local Church.'
    : (tier === 'deacon'
      ? 'This card certifies that the bearer is an ordained Deacon serving at Yaye Local Church.'
      : 'This card certifies that the bearer is a registered active member of Yaye Local Church.');

  const safeFileSlug = String(card.card_code || 'YAYE-ID').replace(/[^a-zA-Z0-9_-]/g, '_');

  return `
    ${getIdCardCss()}
    <div class="id-studio-bar no-print">
      <div>
        <strong>${tier === 'leader' ? '👑' : (tier === 'deacon' ? '🧺' : '🪪')} ${esc(card.full_name)}</strong>
        <span class="yaye-pill ${tier === 'leader' ? 'yaye-pill-gold' : (tier === 'deacon' ? 'yaye-pill-green' : 'yaye-pill-blue')}" style="margin-left:6px;">${esc(card.card_code)}</span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a href="/secretary/id-cards?lang=${lang}" class="id-dl-btn btn-royal" style="padding:6px 14px;font-size:0.78rem;">&larr; ${L(lang, 'ወደ ID ስቱዲዮ', 'Back to ID Studio', 'ID Istudiyora')}</a>
        <a href="/secretary?lang=${lang}" class="id-dl-btn btn-emerald" style="padding:6px 14px;font-size:0.78rem;">📝 ${L(lang, 'ጸሐፊ ዳሽቦርድ', 'Secretary', 'Borreessaanchu')}</a>
      </div>
    </div>

    <div class="id-action-strip no-print">
      <button type="button" onclick="downloadCardPng('pvc-front','${safeFileSlug}-FRONT.png')" class="id-dl-btn btn-gold">⬇️ ${L(lang, 'ፊት ለፊት አውርድ (PNG)', 'Download Front PNG', 'Alba PNG Fushshi')}</button>
      <button type="button" onclick="downloadCardPng('pvc-back','${safeFileSlug}-BACK.png')" class="id-dl-btn btn-violet">⬇️ ${L(lang, 'ጀርባውን አውርድ (PNG)', 'Download Back PNG', 'Badheessa PNG Fushshi')}</button>
      <button type="button" onclick="downloadCardPng('pvc-both-stage','${safeFileSlug}-FULL.png')" class="id-dl-btn btn-emerald">⬇️ ${L(lang, 'ሁለቱንም በአንድ (PNG)', 'Download Both PNG', 'Lameekka PNG')}</button>
      <button type="button" onclick="window.print()" class="id-dl-btn btn-royal">🖨️ ${L(lang, 'አትም / Save PDF', 'Print / Save PDF', 'Attami / PDF')}</button>
    </div>

    <div id="pvc-both-stage" class="id-stage">
      <!-- ==================== FRONT PVC CARD ==================== -->
      <div id="pvc-front" class="pvc-card pvc-${tier}">
        <div class="pvc-gold-line"></div>
        <div class="pvc-header">
          <div class="pvc-slot"></div>
          <div class="pvc-org-row">
            <img src="/logo.png" alt="Logo" class="pvc-org-logo" onerror="this.style.display='none'" />
            <div class="pvc-org-text">
              <div class="pvc-org-am">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን</div>
              <div class="pvc-org-en">ETHIOPIA MISGANA EVANGELICAL CHURCH • YAYE LOCAL</div>
            </div>
          </div>
          <div class="pvc-tier-pill">${tierPill}</div>
        </div>

        <div style="flex:1;display:flex;flex-direction:column;justify-content:center;">
          <div class="pvc-photo-wrap">
            <img src="${photoUrl}" alt="${esc(card.full_name)}" />
            ${tier === 'leader' ? '<span class="pvc-crown-badge">👑</span>' : ''}
          </div>
          <div class="pvc-name">${esc(card.full_name)}</div>
          <div class="pvc-id-code">ID: ${esc(card.card_code)}</div>
          <div class="pvc-role-banner">${esc(roleBanner)}</div>

          <div class="pvc-body-grid">
            <div class="pvc-meta">
              ${card.ministry ? `<div><strong>${L(lang,'ዘርፍ','Ministry','Soqqansho')}:</strong> ${esc(card.ministry)}</div>` : ''}
              ${card.cell_group ? `<div><strong>${L(lang,'ቀጠና','Ketena','Qaxana')}:</strong> ${esc(card.cell_group)}</div>` : ''}
              <div><strong>${L(lang,'ስልክ','Phone','Bilbila')}:</strong> ${esc(card.phone || '-')}</div>
              <div><strong>${L(lang,'የተሰጠ','Issued','Uyinoonni')}:</strong> ${esc(issued)}</div>
              <div><strong>${L(lang,'ያበቃል','Valid Thru','Geedanno')}:</strong> ${esc(expiry)}</div>
            </div>
            <div class="pvc-qr-mini">
              <img src="${qrSrc}" alt="QR Verify" />
            </div>
          </div>
        </div>

        <div class="pvc-footer">
          <span>✝ YAYE LOCAL CHURCH</span>
          <span>VERIFIED ID</span>
        </div>
      </div>

      <!-- ==================== BACK PVC CARD ==================== -->
      <div id="pvc-back" class="pvc-card pvc-${tier}">
        <div class="pvc-gold-line"></div>
        <div class="pvc-back-head">
          <div class="pvc-slot" style="margin-top:0;margin-bottom:8px;"></div>
          <div>${backTitle}</div>
        </div>

        <div class="pvc-back-body">
          <div class="pvc-back-stmt">
            <div style="font-weight:700;color:#0f172a;margin-bottom:4px;">${backStatementAm}</div>
            <div style="font-size:0.68rem;color:#475569;">${backStatementEn}</div>
          </div>

          <div>
            <div class="pvc-back-qr">
              <img src="${qrSrc}" alt="QR Code Back" />
            </div>
            <div style="font-size:0.66rem;font-weight:700;color:#475569;margin-top:6px;">
              ${L(lang, 'ትክክለኛነቱን ለማረጋገጥ QR ኮዱን ስካን ያድርጉ', 'Scan QR to Verify Official Status', 'Buuxate QR Koode Iskaani Assi')}
            </div>
          </div>

          <div class="pvc-sig-row">
            <div style="text-align:left;">
              <div style="font-weight:800;color:#0f172a;margin-bottom:14px;">__________________</div>
              <strong>${L(lang, 'የአጥቢያው ጸሐፊ ፊርማ', 'Church Secretary', 'Borreessaanchu')}</strong><br/>
              <span style="font-size:0.62rem;color:#64748b;">Issued: ${esc(issued)}</span>
            </div>
            <div class="pvc-seal-stamp">
              <span>YAYE</span>
              <span>CHURCH</span>
              <span>OFFICIAL</span>
            </div>
          </div>
        </div>

        <div class="pvc-footer">
          <span>${L(lang, 'ከጠፋ ለያዬ አጥቢያ ጽ/ቤት ይመልሱ', 'If found, return to Yaye Church Office', 'Ba\'iro Yaye Axxibiyara Qolli')}</span>
          <span>${esc(card.card_code)}</span>
        </div>
      </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js"></script>
    <script>
      async function downloadCardPng(elementId, filename) {
        var el = document.getElementById(elementId);
        if (!el) return;
        if (typeof html2canvas === 'undefined') {
          alert('Please use Print / Save PDF button (offline mode).');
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
          if (window.showYayeToast) showYayeToast('✅ ID Card downloaded: ' + filename);
        } catch (err) {
          console.error(err);
          alert('PNG export blocked on this browser; please tap Print / Save PDF.');
        }
      }
    </script>
  `;
}

module.exports = function mountIdCardSystem(app, ctx) {
  const { q, qOne, ready, upload, saveFileToDb, logActivity, requireRole } = ctx;

  // Ensure official_id_cards table exists defensively
  const idReady = (async () => {
    await ready;
    await q(`CREATE TABLE IF NOT EXISTS official_id_cards (
      id SERIAL PRIMARY KEY,
      card_code TEXT UNIQUE NOT NULL,
      tier TEXT NOT NULL DEFAULT 'member',
      full_name TEXT NOT NULL,
      role_title TEXT NOT NULL,
      phone TEXT,
      ministry TEXT,
      cell_group TEXT,
      photo_file TEXT,
      issued_eth_date TEXT,
      expiry_eth_date TEXT,
      status TEXT DEFAULT 'Active',
      issued_by TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );`);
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
          <strong style="font-size:1.05rem;">🪪 ${L(lang, 'የጸሐፊ ዲጂታል መታወቂያ ካርድ ስቱዲዮ (Student-Union PVC Style)', 'Secretary Digital ID Card Studio (Executive PVC)', 'Borreessaanchu Dijitaale ID Istudiyo')}</strong><br/>
          <small style="color:#fde68a;">${L(lang, 'መታወቂያ ማዘጋጀትና ማውረድ (Download) የሚችለው የቤተክርስቲያኑ ጸሐፊ ብቻ ነው።', 'Only the Church Secretary can issue & download official PVC ID cards.', 'Ofisiyale ID qixxeessanna fushsha dandaannohu Borreessaanchu callaho.')}</small>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="#tab-leaders" class="id-dl-btn btn-gold" style="padding:6px 12px;font-size:0.78rem;">👑 ${L(lang, '7 መሪዎች', '7 Leaders', '7 Massaagaano')} (${leaders.length}/7)</a>
          <a href="#tab-deacons" class="id-dl-btn btn-emerald" style="padding:6px 12px;font-size:0.78rem;">🧺 ${L(lang, 'ዲያቆናት', 'Deacons', 'Diyaaqoona')} (${deacons.length})</a>
          <a href="#tab-members" class="id-dl-btn btn-royal" style="padding:6px 12px;font-size:0.78rem;">🪪 ${L(lang, 'አባላት', 'Members', 'Miilla')} (${members.length})</a>
          <a href="/secretary?lang=${lang}" class="id-dl-btn btn-violet" style="padding:6px 12px;font-size:0.78rem;">&larr; ${L(lang, 'ጸሐፊ ዳሽቦርድ', 'Secretary', 'Borreessaanchu')}</a>
        </div>
      </div>

      <!-- ==================== SECTION 1: 7 CHURCH LEADERS (VIP GOLD DESIGN) ==================== -->
      <div id="tab-leaders" class="adm-card" style="border-top:5px solid #d4af37;">
        <h2 style="margin-top:0;color:#92400e;">👑 ${L(lang, '1. የቤተክርስቲያኑ 7 መሪዎች ልዩ VIP መታወቂያ (Royal Navy & 24K Gold Design)', '1. Church 7 Leaders Executive VIP IDs (Royal Navy & 24K Gold)', '1. Beetete Kiristaane 7 Massaagaano Baxxino VIP ID')}</h2>
        <p style="font-size:0.86rem;margin-top:0;">${L(lang,
          'ለ7ቱ የቤተክርስቲያኑ መሪዎች የተለየ እጅግ ማራኪ ወርቃማ Executive ዲዛይን — ፎቶ ጭነው ሲመዘግቡ ወዲያውኑ ፊትና ጀርባውን በPNG ወይም PDF ማውረድ ይችላሉ።',
          'Distinct Imperial Navy & 24K Gold Executive PVC ID design exclusively for the 7 Church Leaders. Upload photo & download Front+Back PNG/PDF.',
          '7 Beetete Kiristaane massaagaanora baxxino culqamu VIP ID dizaayine.'
        )}</p>

        <form method="POST" action="/secretary/id-cards/create?lang=${lang}" enctype="multipart/form-data">
          <input type="hidden" name="tier" value="leader" />
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;">
            <input name="full_name" placeholder="${L(lang, 'የመሪው ሙሉ ስም *', 'Leader Full Name *', 'Massagaanchu Wo\'ma Su\'ma *')}" required />
            <select name="role_preset">
              ${SEVEN_LEADER_ROLES.map(([en, am, badge]) => `<option value="${esc(badge)}">${esc(L(lang, am, en, am))}</option>`).join('')}
              <option value="CUSTOM">${L(lang, 'ሌላ የመሪነት ስም (ከጎን ይጻፉ)', 'Other Leadership Title...', 'Wole Su\'ma...')}</option>
            </select>
            <input name="custom_role" placeholder="${L(lang, 'ልዩ የኃላፊነት ስም (Optional)', 'Custom Title (Optional)', 'Baxxino Looso')}" />
            <input name="phone" placeholder="${L(lang, 'ስልክ ቁጥር', 'Phone Number', 'Bilbila')}" />
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;align-items:center;">
            <input name="issued_eth_date" value="${esc(dates.issuedAm)}" placeholder="Issued (E.C.)" />
            <input name="expiry_eth_date" value="${esc(dates.expiryAm)}" placeholder="Valid Until (E.C.)" />
            <div><label style="font-size:0.78rem;font-weight:700;">📷 ${L(lang, 'የመሪው ፎቶ:', 'Leader Photo:', 'Foto:')}</label><input type="file" name="photo" accept="image/*" /></div>
            <button type="submit" class="id-dl-btn btn-gold" style="justify-content:center;border-radius:10px;">👑 ${L(lang, 'የመሪ ID ፍጠር', 'Create Leader ID', 'Massagaanchu ID Qixxeessi')}</button>
          </div>
        </form>

        <div style="overflow-x:auto;margin-top:14px;">
          <table class="adm-table">
            <tr><th>#</th><th>${L(lang,'ፎቶ','Photo','Foto')}</th><th>${L(lang,'መለያ & ስም','ID & Name','Su\'ma')}</th><th>${L(lang,'የኃላፊነት ድርሻ','Leadership Role','Looso')}</th><th>${L(lang,'አውርድ (Download)','Download ID','ID Fushshi')}</th><th></th></tr>
            ${leaders.length ? leaders.map((c, idx) => `
              <tr>
                <td><strong>${idx + 1}</strong></td>
                <td><img src="${c.photo_file ? '/files/' + encodeURIComponent(c.photo_file) : DEFAULT_AVATAR_SVG}" style="width:44px;height:44px;border-radius:50%;object-fit:cover;border:2px solid #d4af37;" /></td>
                <td><code>${esc(c.card_code)}</code><br/><strong>${esc(c.full_name)}</strong><br/><small>${esc(c.phone || '')}</small></td>
                <td><span class="yaye-pill yaye-pill-gold">${esc(c.role_title)}</span></td>
                <td><a href="/official-id/${encodeURIComponent(c.card_code)}?lang=${lang}" class="id-dl-btn btn-gold" style="padding:5px 12px;font-size:0.76rem;">👑 ${L(lang,'ክፈት & Download','Open & Download','Fani & Fushshi')}</a></td>
                <td><form method="POST" action="/secretary/id-cards/delete/${c.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td>
              </tr>`).join('') : `<tr><td colspan="6">${L(lang, 'እስካሁን የተመዘገበ የመሪ ID የለም — ከላይ 7ቱን መሪዎች ይመዝግቡ።', 'No Leader IDs created yet. Add your 7 Church Leaders above.', 'Xa geeshsha massaagaanote ID diborreessamino.')}</td></tr>`}
          </table>
        </div>
      </div>

      <!-- ==================== SECTION 2: DEACONS (DISTINCT EMERALD-AMBER DESIGN) ==================== -->
      <div id="tab-deacons" class="adm-card" style="border-top:5px solid #059669;">
        <h2 style="margin-top:0;color:#065f46;">🧺 ${L(lang, '2. የዲያቆናት ልዩ መታወቂያ (Royal Emerald & Amber-Bronze Design)', '2. Deacons Distinct IDs (Royal Emerald & Amber-Bronze)', '2. Diyaaqoona Baxxino ID')}</h2>
        <p style="font-size:0.86rem;margin-top:0;">${L(lang,
          'ለዲያቆናት ብቻ የተዘጋጀ የተለየ Emerald & Amber ቅርጽ እና ዲዛይን — ከ7ቱ መሪዎችም ሆነ ከተራ አባላት በግልጽ ይለያል።',
          'Dedicated Emerald & Amber-Bronze chevron PVC ID badge exclusively for Church Deacons.',
          'Diyaaqoona callaho qixxaawino baxxino ID dizaayine.'
        )}</p>

        <form method="POST" action="/secretary/id-cards/create?lang=${lang}" enctype="multipart/form-data">
          <input type="hidden" name="tier" value="deacon" />
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;">
            <input name="full_name" placeholder="${L(lang, 'የዲያቆኑ ሙሉ ስም *', 'Deacon Full Name *', 'Diyaaqoonu Wo\'ma Su\'ma *')}" required />
            <select name="role_preset">
              ${DEACON_DUTIES.map(([en, am, badge]) => `<option value="${esc(badge)}">${esc(L(lang, am, en, am))}</option>`).join('')}
              <option value="CUSTOM">${L(lang, 'ሌላ የዲያቆን ክፍል...', 'Custom Deacon Role...', 'Wole...')}</option>
            </select>
            <input name="custom_role" placeholder="${L(lang, 'ልዩ የአገልግሎት ክፍል (Optional)', 'Custom Duty (Optional)', 'Baxxino Looso')}" />
            <input name="phone" placeholder="${L(lang, 'ስልክ ቁጥር', 'Phone Number', 'Bilbila')}" />
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;align-items:center;">
            <input name="issued_eth_date" value="${esc(dates.issuedAm)}" />
            <input name="expiry_eth_date" value="${esc(dates.expiryAm)}" />
            <div><label style="font-size:0.78rem;font-weight:700;">📷 ${L(lang, 'የዲያቆኑ ፎቶ:', 'Deacon Photo:', 'Foto:')}</label><input type="file" name="photo" accept="image/*" /></div>
            <button type="submit" class="id-dl-btn btn-emerald" style="justify-content:center;border-radius:10px;">🧺 ${L(lang, 'የዲያቆን ID ፍጠር', 'Create Deacon ID', 'Diyaaqoonu ID Qixxeessi')}</button>
          </div>
        </form>

        <div style="overflow-x:auto;margin-top:14px;">
          <table class="adm-table">
            <tr><th>${L(lang,'ፎቶ','Photo','Foto')}</th><th>${L(lang,'መለያ & ስም','ID & Name','Su\'ma')}</th><th>${L(lang,'የዲያቆን ድርሻ','Deacon Duty','Soqqansho')}</th><th>${L(lang,'አውርድ (Download)','Download ID','ID Fushshi')}</th><th></th></tr>
            ${deacons.map(c => `
              <tr>
                <td><img src="${c.photo_file ? '/files/' + encodeURIComponent(c.photo_file) : DEFAULT_AVATAR_SVG}" style="width:44px;height:44px;border-radius:12px;object-fit:cover;border:2px solid #059669;" /></td>
                <td><code>${esc(c.card_code)}</code><br/><strong>${esc(c.full_name)}</strong></td>
                <td><span class="yaye-pill yaye-pill-green">${esc(c.role_title)}</span></td>
                <td><a href="/official-id/${encodeURIComponent(c.card_code)}?lang=${lang}" class="id-dl-btn btn-emerald" style="padding:5px 12px;font-size:0.76rem;">🧺 ${L(lang,'ክፈት & Download','Open & Download','Fani & Fushshi')}</a></td>
                <td><form method="POST" action="/secretary/id-cards/delete/${c.id}?lang=${lang}" style="margin:0;"><button class="adm-btn-sm adm-btn-red">✕</button></form></td>
              </tr>`).join('')}
            ${memberDeacons.map(m => `
              <tr>
                <td><img src="${m.photo_file ? '/files/' + encodeURIComponent(m.photo_file) : DEFAULT_AVATAR_SVG}" style="width:44px;height:44px;border-radius:12px;object-fit:cover;border:2px solid #059669;" /></td>
                <td><code>${esc(m.member_code)}</code><br/><strong>${esc(m.full_name)}</strong> <small>(From Registry)</small></td>
                <td><span class="yaye-pill yaye-pill-green">DEACON • ዲያቆን</span></td>
                <td><a href="/member-card/${encodeURIComponent(m.member_code)}?tier=deacon&lang=${lang}" class="id-dl-btn btn-emerald" style="padding:5px 12px;font-size:0.76rem;">🧺 ${L(lang,'የዲያቆን ID አውርድ','Deacon ID','Diyaaqoonu ID')}</a></td>
                <td>-</td>
              </tr>`).join('')}
            ${(!deacons.length && !memberDeacons.length) ? `<tr><td colspan="5">${L(lang, 'ዲያቆናትን ከላይ ይመዝግቡ።', 'Add Church Deacons above to issue their distinct ID cards.', 'Diyaaqoona aleenni borreessi.')}</td></tr>` : ''}
          </table>
        </div>
      </div>

      <!-- ==================== SECTION 3: CHURCH MEMBERS (UNIFORM ROYAL BLUE DESIGN) ==================== -->
      <div id="tab-members" class="adm-card" style="border-top:5px solid #2563eb;">
        <h2 style="margin-top:0;color:#1e3a8a;">🪪 ${L(lang, '3. የቤተክርስቲያን አባላት ወጥ/ተመሳሳይ መታወቂያ (Uniform Classic Royal Blue)', '3. Church Members Uniform IDs (Identical Classic Royal Blue)', '3. Beetete Kiristaane Miillate Mittu Danu ID')}</h2>
        <p style="font-size:0.86rem;margin-top:0;">${L(lang,
          'ለሁሉም የቤተክርስቲያን አባላት ተመሳሳይ ወጥ የሆነ ውብ ዲዛይን — ፎቶ ከሌላቸው እዚህ ጋር መጫንና ID ካርዳቸውን በPNG/PDF አውርደው መስጠት ይችላሉ።',
          '100% uniform institutional ID card design for every registered church member. Upload missing photos and download official PNG/PDF IDs.',
          'Baala Beetete Kiristaane miillara mittu danu baxxino ID.'
        )}</p>

        <form method="GET" action="/secretary/id-cards#tab-members" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
          <input type="hidden" name="lang" value="${lang}" />
          <input name="q" value="${esc(search)}" placeholder="${L(lang, 'አባል በስም፣ ስልክ ወይም ID ፈልግ...', 'Search member by name, phone or ID...', 'Miila su\'manni hasi...')}" style="flex:1;margin:0;" />
          <button type="submit" class="id-dl-btn btn-royal" style="border-radius:10px;">🔍 ${L(lang, 'ፈልግ', 'Search', 'Hasi')}</button>
        </form>

        <div style="overflow-x:auto;">
          <table class="adm-table">
            <tr><th>${L(lang,'ፎቶ','Photo','Foto')}</th><th>${L(lang,'መለያ & ስም','ID & Full Name','ID & Su\'ma')}</th><th>${L(lang,'ዘርፍ & ቀጠና','Ministry & Ketena','Soqqansho')}</th><th>${L(lang,'ፎቶ ጫን/ቀይር','Update Photo','Foto Fe\'i')}</th><th>${L(lang,'መታወቂያ አውርድ','Download ID','ID Fushshi')}</th></tr>
            ${members.length ? members.map(m => `
              <tr>
                <td><img src="${m.photo_file ? '/files/' + encodeURIComponent(m.photo_file) : DEFAULT_AVATAR_SVG}" style="width:42px;height:42px;border-radius:10px;object-fit:cover;border:2px solid #2563eb;" /></td>
                <td><code>${esc(m.member_code)}</code><br/><strong>${esc(m.full_name)}</strong><br/><small>${esc(m.phone || '')}</small></td>
                <td>${esc(m.ministry || '-')}<br/><small>${esc(m.cell_group || '')}</small></td>
                <td>
                  <form method="POST" action="/secretary/id-cards/member-photo/${m.id}?lang=${lang}" enctype="multipart/form-data" style="display:flex;gap:4px;align-items:center;margin:0;">
                    <input type="file" name="photo" accept="image/*" required style="width:130px;padding:3px;font-size:0.72rem;margin:0;" />
                    <button type="submit" class="adm-btn-sm adm-btn-blue">⬆️</button>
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
    const dates = computeEthDates();
    const issued = xss(String(req.body.issued_eth_date || dates.issuedAm).trim());
    const expiry = xss(String(req.body.expiry_eth_date || dates.expiryAm).trim());
    const photoFile = await saveFileToDb(req.file);

    let prefix = 'YAYE-MBR';
    if (tier === 'leader') prefix = 'YAYE-LDR';
    if (tier === 'deacon') prefix = 'YAYE-DCN';
    const cardCode = `${prefix}-${new Date().getFullYear()}-${crypto.randomInt(100, 999)}`;

    if (fullName) {
      await q(
        `INSERT INTO official_id_cards (card_code, tier, full_name, role_title, phone, ministry, photo_file, issued_eth_date, expiry_eth_date, issued_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [cardCode, tier, fullName, roleTitle || (tier === 'leader' ? 'CHURCH LEADER' : 'DEACON'), phone, tier === 'leader' ? 'Executive Leadership' : 'Deacons Council', photoFile, issued, expiry, req.session.user.full_name]
      );
      await logActivity(req, 'ISSUE_OFFICIAL_ID', `${tier.toUpperCase()}: ${fullName} (${cardCode})`);
      return res.redirect(`/official-id/${encodeURIComponent(cardCode)}?saved=1&lang=${lang}`);
    }
    res.redirect(`/secretary/id-cards?lang=${lang}`);
  });

  // Delete Official Leader/Deacon Card
  app.post('/secretary/id-cards/delete/:id', requireRole('secretary', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await idReady;
    await q('DELETE FROM official_id_cards WHERE id=$1', [req.params.id]);
    res.redirect(`/secretary/id-cards?saved=1&lang=${lang}`);
  });

  // Upload/Update Photo for an Existing Church Member
  app.post('/secretary/id-cards/member-photo/:id', requireRole('secretary', 'chairperson'), upload.single('photo'), async (req, res) => {
    const lang = getActiveLang(req);
    await idReady;
    const photoFile = await saveFileToDb(req.file);
    if (photoFile) {
      await q('UPDATE members SET photo_file=$1 WHERE id=$2', [photoFile, req.params.id]);
      await logActivity(req, 'UPDATE_MEMBER_PHOTO', `Member #${req.params.id}`);
    }
    res.redirect(`/secretary/id-cards?saved=1&lang=${lang}#tab-members`);
  });

  // ===========================================================================
  // 2. VIEW & DOWNLOAD OFFICIAL LEADER / DEACON ID CARD (/official-id/:code) — Secretary ONLY
  // ===========================================================================
  app.get('/official-id/:code', requireRole('secretary', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await idReady;
    const code = String(req.params.code || '').trim();
    const card = await qOne('SELECT * FROM official_id_cards WHERE card_code=$1', [code]);
    if (!card) return res.redirect(`/secretary/id-cards?lang=${lang}`);
    const body = `${renderLangSwitcherBar(req, lang)}${renderCardHtml(card, req, lang)}`;
    res.send(renderLayout(req, { title: `ID Card — ${card.full_name}`, body }));
  });

  // ===========================================================================
  // 3. VIEW & DOWNLOAD UNIFORM MEMBER ID CARD (/member-card/:code) — Secretary ONLY!
  // ===========================================================================
  app.get('/member-card/:code', requireRole('secretary', 'chairperson'), async (req, res) => {
    const lang = getActiveLang(req);
    await idReady;
    const code = String(req.params.code || '').trim();

    // First check official_id_cards (in case a leader/deacon code was opened here)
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
      role_title: requestedTier === 'deacon' ? 'DEACON • ዲያቆን' : (m.ministry || 'ACTIVE MEMBER • ንቁ አባል'),
      ministry: m.ministry || 'Congregation / ምዕመን',
      cell_group: m.cell_group || '-',
      phone: m.phone || '-',
      photo_file: m.photo_file || '',
      issued_eth_date: dates.issuedAm,
      expiry_eth_date: dates.expiryAm
    };

    const body = `${renderLangSwitcherBar(req, lang)}${renderCardHtml(card, req, lang)}`;
    res.send(renderLayout(req, { title: `Member ID — ${card.full_name}`, body }));
  });

  // ===========================================================================
  // 4. PUBLIC QR VERIFICATION (/verify-member/:code) — Verifies Leaders, Deacons & Members
  //    (PUBLIC read-only status check — NO download button exposed to public!)
  // ===========================================================================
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
          <img src="${photo}" alt="${esc(rec.full_name)}" style="width:96px;height:96px;border-radius:50%;object-fit:cover;border:3px solid ${isLeader ? '#d4af37' : (isDeacon ? '#059669' : '#2563eb')};margin-bottom:10px;" />
          <h2 style="margin:4px 0 8px;color:#0b192c;">${esc(rec.full_name)}</h2>
          <div style="margin-bottom:12px;">${badge}</div>
          <p style="margin:6px 0;"><strong>ID:</strong> <code>${esc(idCode)}</code></p>
          <p style="margin:6px 0;"><strong>${L(lang, 'ድርሻ / ዘርፍ', 'Role / Ministry', 'Soqqansho')}:</strong> ${esc(roleTxt)}</p>
          <p style="margin:6px 0;"><strong>${L(lang, 'ሁኔታ', 'Status', 'Gara')}:</strong> <span class="yaye-pill yaye-pill-green">${esc(rec.status || 'Active')}</span></p>
          <div style="margin-top:16px;font-size:0.8rem;color:#64748b;">
            ${L(lang, 'የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ ኦፊሴላዊ ማረጋገጫ', 'Official Verification — Yaye Local Church', 'Yaye Axxibiya Ofisiyale Buuxo')}
          </div>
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
