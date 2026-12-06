/**
 * server.js — Ethiopia Misgana Evangelical Church (Yaye Local Church)
 * 10-Dashboard Management & Ministry Portal
 * Stack: Node.js + Express + PostgreSQL (NeonDB Compute-Saver)
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const { attachUpgradeRoutes } = require('./upgrade-middleware');
attachUpgradeRoutes(app);
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const multer = require('multer');

const { pool, q, qOne, ready, saveFileToDb, logActivity } = require('./db');
const mountPublicPortal = require('./public-portal');
const mountFinanceModule = require('./finance-module');
const mountAdminSecretary = require('./admin-secretary');

const app = express();
app.set('trust proxy', 1);

// ---- ZERO-DB Health & Ping (mounted BEFORE session so UptimeRobot never wakes NeonDB!) ----
app.get('/ping', (req, res) => res.status(200).type('text/plain').send('ok'));
app.get('/health', (req, res) => res.status(200).json({ ok: true, church: 'Yaye Local Church', uptime: Math.round(process.uptime()) }));

// Static assets (logo.png, favicon.png) BEFORE session middleware
app.use('/public', express.static(path.join(__dirname, 'public'), { maxAge: '7d' }));

app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(express.json({ limit: '2mb' }));

// NeonDB Compute-Saver Session Store: pruneSessionInterval: false prevents background DB wakeups!
const sessionStore = new pgSession({
    pool,
    tableName: 'session',
    createTableIfMissing: false,
    pruneSessionInterval: false
});

let lastPrune = 0;
function lazyPruneSessions() {
    const now = Date.now();
    if (now - lastPrune < 24 * 60 * 60 * 1000) return;
    lastPrune = now;
    pool.query('DELETE FROM "session" WHERE expire < NOW()').catch(() => {});
}

app.use(session({
    store: sessionStore,
    secret: process.env.SESSION_SECRET || 'yaye-misgana-church-portal-secret-2026',
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 7 * 24 * 60 * 60 * 1000
    }
}));

// Persistent uploads directory
const uploadDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
    storage: multer.diskStorage({
        destination: (req, file, cb) => cb(null, uploadDir),
        filename: (req, file, cb) => {
            const ext = path.extname(file.originalname || '').toLowerCase().replace(/[^.a-z0-9]/g, '') || '.jpg';
            cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
        }
    }),
    limits: { fileSize: 8 * 1024 * 1024 }
});

// Role guard middleware (Chairperson has master access to all leadership dashboards!)
function requireRoles(allowedRoles) {
    return (req, res, next) => {
        const staff = req.session && req.session.staff;
        if (!staff) {
            const want = (allowedRoles && allowedRoles[0]) || 'chairperson';
            const lang = (req.query && req.query.lang) || (req.session && req.session.lang) || 'am';
            return res.redirect(`/login?role=${encodeURIComponent(want)}&lang=${encodeURIComponent(lang)}`);
        }
        if (staff.role === 'chairperson' || allowedRoles.includes(staff.role)) return next();
        return res.status(403).send('<h2>403 — Access Denied for your role.</h2><p><a href="/">← Back to Home</a></p>');
    };
}

const ctx = { pool, q, qOne, ready, upload, uploadDir, saveFileToDb, requireRoles, logActivity, lazyPruneSessions };

mountPublicPortal(app, ctx);
mountFinanceModule(app, ctx);
mountAdminSecretary(app, ctx);

app.use((err, req, res, next) => {
    console.error('[server error]', err);
    res.status(500).send('<h3>Something went wrong. Please go back and try again.</h3><p><a href="/">← Home</a></p>');
});

const PORT = process.env.PORT || 3000;
ready.then(() => {
    app.listen(PORT, () => console.log(`[Yaye Church Portal] Running cleanly on port ${PORT}`));
}).catch(err => {
    console.error('[Startup DB error]', err.message);
    app.listen(PORT, () => console.log(`[Yaye Church Portal] Running on port ${PORT} (waiting for DB)`));
});
