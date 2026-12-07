/**
 * server.js — Yaye Local Church Portal (Complete 10-Dashboard + 20 Public + 15 Admin Features)
 * Zero-Crash Production Server for Render + NeonDB (PostgreSQL)
 */
try { require('dotenv').config(); } catch (_) {}

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const { Pool } = require('pg');
const multer = require('multer');
const bcrypt = require('bcryptjs');

let helmet = null;
let compression = null;
try { helmet = require('helmet'); } catch (_) {}
try { compression = require('compression'); } catch (_) {}

const { attachUpgradeRoutes } = require('./upgrade-middleware');

const app = express();
const PORT = process.env.PORT || 3000;
const isProd = process.env.NODE_ENV === 'production';

app.set('trust proxy', 1);

if (compression) app.use(compression());
if (helmet) {
    app.use(helmet({
        contentSecurityPolicy: false,
        crossOriginEmbedderPolicy: false
    }));
}

app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1d' }));

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('localhost')
        ? { rejectUnauthorized: false }
        : false,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 15000
});

pool.on('error', (err) => console.error('[PG Pool Error]', err.message));

const q = async (text, params = []) => (await pool.query(text, params)).rows;
const qOne = async (text, params = []) => (await pool.query(text, params)).rows[0] || null;

// Uses existing NeonDB 'session' table (avoids session_pkey conflict)
app.use(session({
    store: new pgSession({
        pool,
        tableName: 'session',
        createTableIfMissing: false,
        pruneSessionInterval: 60 * 15
    }),
    secret: process.env.SESSION_SECRET || 'YayeChurchPortalSecret2026!',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProd,
        maxAge: 7 * 24 * 60 * 60 * 1000
    }
}));

const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname || '').toLowerCase();
        cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
    }
});

const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

const saveFileToDb = async (file) => {
    if (!file) return null;
    try {
        const data = fs.readFileSync(file.path);
        await q(
            `INSERT INTO stored_files (name, mime, data) VALUES ($1, $2, $3)
             ON CONFLICT (name) DO UPDATE SET mime = EXCLUDED.mime, data = EXCLUDED.data`,
            [file.filename, file.mimetype || 'application/octet-stream', data]
        );
    } catch (_) {}
    return file.filename;
};

async function initDb() {
    // Core tables
    await q(`CREATE TABLE IF NOT EXISTS stored_files (name TEXT PRIMARY KEY, mime TEXT, data BYTEA, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS staff_users (id SERIAL PRIMARY KEY, role TEXT UNIQUE NOT NULL, username TEXT NOT NULL, full_name TEXT NOT NULL, password_hash TEXT NOT NULL, updated_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS activity_logs (id SERIAL PRIMARY KEY, actor_role TEXT, actor_name TEXT, action TEXT, details TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS members (id SERIAL PRIMARY KEY, member_code TEXT UNIQUE NOT NULL, full_name TEXT NOT NULL, gender TEXT, phone TEXT, address TEXT, ministry TEXT, cell_group TEXT, baptism_date TEXT, photo_file TEXT, status TEXT DEFAULT 'Active', created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS finance_records (id SERIAL PRIMARY KEY, tx_type TEXT NOT NULL, category TEXT NOT NULL, amount NUMERIC(12,2) NOT NULL DEFAULT 0, payer_or_payee TEXT, reference_no TEXT, notes TEXT, recorded_by TEXT, verified_by_auditor BOOLEAN DEFAULT FALSE, flagged_by_auditor BOOLEAN DEFAULT FALSE, auditor_note TEXT, tx_date DATE DEFAULT CURRENT_DATE, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS deacon_offerings (id SERIAL PRIMARY KEY, service_date DATE DEFAULT CURRENT_DATE, service_type TEXT, cash_amount NUMERIC(12,2) DEFAULT 0, digital_amount NUMERIC(12,2) DEFAULT 0, counted_by TEXT, witnesses TEXT, notes TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS special_gifts (id SERIAL PRIMARY KEY, donor_name TEXT, phone TEXT, purpose TEXT, amount NUMERIC(12,2) DEFAULT 0, payment_method TEXT, transaction_ref TEXT, receipt_file TEXT, status TEXT DEFAULT 'Pending', created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS suggestions (id SERIAL PRIMARY KEY, sender_name TEXT, category TEXT, message TEXT NOT NULL, reply TEXT, status TEXT DEFAULT 'New', is_read BOOLEAN DEFAULT FALSE, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS elders_requests (id SERIAL PRIMARY KEY, requester_name TEXT NOT NULL, phone TEXT, request_type TEXT, details TEXT NOT NULL, assigned_elder TEXT, status TEXT DEFAULT 'Open', elder_notes TEXT, prayed_count INT DEFAULT 1, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS announcements (id SERIAL PRIMARY KEY, title TEXT NOT NULL, body TEXT NOT NULL, category TEXT DEFAULT 'General', event_date TEXT, attachment_file TEXT, created_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW());`);
    await q(`CREATE TABLE IF NOT EXISTS bank_accounts (id SERIAL PRIMARY KEY, bank_name TEXT NOT NULL, account_name TEXT NOT NULL, account_number TEXT NOT NULL, is_active BOOLEAN DEFAULT TRUE);`);

    // 15 Admin Feature tables
    await q(`CREATE TABLE IF NOT EXISTS church_assets (
        id SERIAL PRIMARY KEY,
        asset_code TEXT,
        item_name TEXT NOT NULL,
        category TEXT DEFAULT 'General',
        quantity INT DEFAULT 1,
        condition TEXT DEFAULT 'Good',
        assigned_to TEXT,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );`);

    await q(`CREATE TABLE IF NOT EXISTS meeting_minutes (
        id SERIAL PRIMARY KEY,
        meeting_date DATE DEFAULT CURRENT_DATE,
        committee TEXT DEFAULT 'Church Board',
        title TEXT NOT NULL,
        decisions TEXT NOT NULL,
        action_owner TEXT,
        status TEXT DEFAULT 'Pending',
        created_by TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );`);

    await q(`CREATE TABLE IF NOT EXISTS monthly_budgets (
        id SERIAL PRIMARY KEY,
        budget_month TEXT NOT NULL,
        category TEXT NOT NULL,
        planned_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
        created_by TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        UNIQUE(budget_month, category)
    );`);

    await q(`CREATE TABLE IF NOT EXISTS service_attendance (
        id SERIAL PRIMARY KEY,
        service_date DATE DEFAULT CURRENT_DATE,
        service_type TEXT NOT NULL,
        adults INT DEFAULT 0,
        youth INT DEFAULT 0,
        children INT DEFAULT 0,
        new_guests INT DEFAULT 0,
        total_count INT DEFAULT 0,
        recorded_by TEXT,
        notes TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );`);

    await q(`CREATE TABLE IF NOT EXISTS duty_rosters (
        id SERIAL PRIMARY KEY,
        service_date TEXT NOT NULL,
        service_type TEXT DEFAULT 'Sunday Main Service',
        worship_leader TEXT,
        preacher TEXT,
        choir_group TEXT,
        sound_tech TEXT,
        ushers TEXT,
        created_by TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
    );`);

    // Safe column migrations for existing databases
    const migrations = [
        "ALTER TABLE finance_records ADD COLUMN IF NOT EXISTS flagged_by_auditor BOOLEAN DEFAULT FALSE",
        "ALTER TABLE finance_records ADD COLUMN IF NOT EXISTS auditor_note TEXT",
        "ALTER TABLE finance_records ADD COLUMN IF NOT EXISTS tx_date DATE DEFAULT CURRENT_DATE",
        "ALTER TABLE finance_records ADD COLUMN IF NOT EXISTS verified_by_auditor BOOLEAN DEFAULT FALSE",
        "ALTER TABLE suggestions ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'New'",
        "ALTER TABLE suggestions ADD COLUMN IF NOT EXISTS reply TEXT",
        "ALTER TABLE suggestions ADD COLUMN IF NOT EXISTS is_read BOOLEAN DEFAULT FALSE",
        "ALTER TABLE elders_requests ADD COLUMN IF NOT EXISTS prayed_count INT DEFAULT 1",
        "ALTER TABLE elders_requests ADD COLUMN IF NOT EXISTS assigned_elder TEXT",
        "ALTER TABLE elders_requests ADD COLUMN IF NOT EXISTS elder_notes TEXT",
        "ALTER TABLE members ADD COLUMN IF NOT EXISTS birth_date TEXT",
        "ALTER TABLE members ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Active'",
        "ALTER TABLE members ADD COLUMN IF NOT EXISTS cell_group TEXT"
    ];
    for (const sql of migrations) {
        try { await q(sql); } catch (_) {}
    }

    const defaults = [
        ['chairperson', 'chairperson', 'Yaye Church Chairperson', 'YayeChair2026!'],
        ['secretary', 'secretary', 'Yaye Church Secretary', 'YayeSec2026!'],
        ['treasurer', 'treasurer', 'Yaye Church Treasurer', 'YayeTreas2026!'],
        ['auditor', 'auditor', 'Yaye Church Auditor', 'YayeAudit2026!'],
        ['deacon', 'deacon', 'Yaye Head Deacon', 'YayeDeacon2026!'],
        ['elders', 'elders', 'Yaye Elders Council', 'YayeElders2026!']
    ];

    for (const [role, username, fullName, plainPass] of defaults) {
        const exists = await qOne('SELECT id FROM staff_users WHERE role = $1', [role]);
        if (!exists) {
            const hash = await bcrypt.hash(plainPass, 10);
            await q('INSERT INTO staff_users (role, username, full_name, password_hash) VALUES ($1, $2, $3, $4)', [role, username, fullName, hash]);
        }
    }
}

const ready = initDb().catch((err) => console.error('[DB Init Error]', err));

const logActivity = async (req, action, details = '') => {
    try {
        const u = req.session && req.session.user;
        await q('INSERT INTO activity_logs (actor_role, actor_name, action, details) VALUES ($1, $2, $3, $4)',
            [u ? u.role : 'public', u ? u.full_name : 'Guest', action, String(details).slice(0, 500)]);
    } catch (_) {}
};

const lazyPruneSessions = () => {};

const requireRole = (...roles) => (req, res, next) => {
    const u = req.session && req.session.user;
    if (!u || (roles.length && !roles.includes(u.role))) {
        const target = roles[0] || '';
        return res.redirect(`/login?role=${encodeURIComponent(target)}`);
    }
    next();
};

const ctx = { pool, q, qOne, ready, upload, uploadDir, saveFileToDb, logActivity, lazyPruneSessions, requireRole };

// Mount 20 public upgrade routes, public portal, and 15-feature staff dashboards
attachUpgradeRoutes(app, ctx);
require('./public-portal')(app, ctx);
require('./staff-dashboards')(app, ctx);

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('[Express Error]', err);
    if (res.headersSent) return next(err);
    res.status(500).send(`
        <div style="font-family:sans-serif;padding:24px;max-width:560px;margin:40px auto;border:1px solid #fecaca;background:#fef2f2;border-radius:12px;">
            <h2 style="color:#991b1b;margin-top:0;">Something went wrong. Please go back and try again.</h2>
            <p style="color:#4b5563;">${err.message ? String(err.message).replace(/</g, '&lt;') : 'Unexpected server error'}</p>
            <a href="/" style="display:inline-block;margin-top:12px;color:#1e3a8a;font-weight:bold;">&larr; Home</a>
        </div>
    `);
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Yaye Local Church Portal running on port ${PORT}`);
});
