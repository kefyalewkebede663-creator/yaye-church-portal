/**
 * db.js — PostgreSQL (NeonDB Compute-Saver) + Schema + Persistent File Storage
 * Ethiopia Misgana Evangelical Church — Yaye Local Church Portal
 */
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('localhost')
        ? { rejectUnauthorized: false }
        : false,
    max: 5,
    idleTimeoutMillis: 15000,
    connectionTimeoutMillis: 10000,
    allowExitOnIdle: true
});

const q = (sql, params) => pool.query(sql, params || []).then(r => r.rows);
const qOne = (sql, params) => pool.query(sql, params || []).then(r => r.rows[0] || null);

const DEFAULT_STAFF = [
    { role: 'chairperson', username: process.env.CHAIR_USER || 'chairperson', pass: process.env.CHAIR_PASS || 'YayeChair@2026', full_name: 'የቤተክርስቲያኑ ሰብሳቢ (Chairperson)' },
    { role: 'secretary',   username: 'secretary',   pass: 'YayeSec@2026',    full_name: 'የቤተክርስቲያኑ ጸሐፊ (Secretary)' },
    { role: 'treasurer',   username: 'treasurer',   pass: 'YayeTreas@2026',  full_name: 'የቤተክርስቲያኑ ገንዘብ ያዥ (Treasurer)' },
    { role: 'auditor',     username: 'auditor',     pass: 'YayeAudit@2026',  full_name: 'የቤተክርስቲያኑ ኦዲተር (Auditor)' },
    { role: 'deacon',      username: 'deacon',      pass: 'YayeDeacon@2026', full_name: 'ዲያቆን — መባ መሰብሰቢያ (Deacon)' },
    { role: 'elders',      username: 'elders',      pass: 'YayeElders@2026', full_name: 'የቤተክርስቲያኑ ሽማግሌዎች (Elders Council)' }
];

const ready = (async () => {
    await pool.query(`CREATE TABLE IF NOT EXISTS "session" (
        "sid" varchar NOT NULL COLLATE "default",
        "sess" json NOT NULL,
        "expire" timestamp(6) NOT NULL,
        CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS stored_files (
        name TEXT PRIMARY KEY,
        mime TEXT,
        size INTEGER,
        data BYTEA NOT NULL,
        created_at TIMESTAMPTZ DEFAULT NOW()
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS staff_users (
        id SERIAL PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL,
        full_name TEXT NOT NULL,
        phone TEXT DEFAULT '',
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMPTZ DEFAULT NOW()
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS members (
        id SERIAL PRIMARY KEY,
        member_code TEXT UNIQUE,
        full_name TEXT NOT NULL,
        gender TEXT DEFAULT 'Male',
        age INTEGER,
        phone TEXT DEFAULT '',
        address TEXT DEFAULT '',
        marital_status TEXT DEFAULT 'Single',
        baptism_year TEXT DEFAULT '',
        ministry TEXT DEFAULT 'General Member',
        cell_group TEXT DEFAULT '',
        emergency_name TEXT DEFAULT '',
        emergency_phone TEXT DEFAULT '',
        photo_file TEXT DEFAULT '',
        status TEXT DEFAULT 'pending',
        notes TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW(),
        approved_at TIMESTAMPTZ
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS offerings (
        id SERIAL PRIMARY KEY,
        service_date TEXT NOT NULL,
        service_type TEXT NOT NULL,
        offering_amount NUMERIC(12,2) DEFAULT 0,
        tithe_amount NUMERIC(12,2) DEFAULT 0,
        thanksgiving_amount NUMERIC(12,2) DEFAULT 0,
        building_amount NUMERIC(12,2) DEFAULT 0,
        total_amount NUMERIC(12,2) DEFAULT 0,
        counted_by TEXT NOT NULL,
        witness_deacon TEXT NOT NULL,
        attendance_total INTEGER DEFAULT 0,
        handover_status TEXT DEFAULT 'pending_treasurer',
        treasurer_verified_by TEXT DEFAULT '',
        treasurer_verified_at TIMESTAMPTZ,
        audit_status TEXT DEFAULT 'pending',
        audit_note TEXT DEFAULT '',
        notes TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW()
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS cashbook (
        id SERIAL PRIMARY KEY,
        entry_date TEXT NOT NULL,
        entry_type TEXT NOT NULL,
        category TEXT NOT NULL,
        description TEXT NOT NULL,
        amount NUMERIC(12,2) NOT NULL,
        receipt_no TEXT DEFAULT '',
        source_ref TEXT DEFAULT '',
        recorded_by TEXT DEFAULT '',
        chair_approved BOOLEAN DEFAULT FALSE,
        audit_status TEXT DEFAULT 'pending',
        audit_note TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW()
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS special_gifts (
        id SERIAL PRIMARY KEY,
        ref_code TEXT UNIQUE NOT NULL,
        giver_name TEXT NOT NULL,
        is_anonymous BOOLEAN DEFAULT FALSE,
        phone TEXT DEFAULT '',
        location TEXT DEFAULT '',
        purpose TEXT NOT NULL,
        amount NUMERIC(12,2) NOT NULL,
        payment_method TEXT DEFAULT 'CBE',
        txn_id TEXT DEFAULT '',
        slip_file TEXT DEFAULT '',
        message TEXT DEFAULT '',
        status TEXT DEFAULT 'pending',
        verified_by TEXT DEFAULT '',
        audit_status TEXT DEFAULT 'pending',
        audit_note TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW()
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS payment_accounts (
        id SERIAL PRIMARY KEY,
        bank_name TEXT NOT NULL,
        account_name TEXT NOT NULL,
        account_number TEXT NOT NULL,
        note TEXT DEFAULT '',
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMPTZ DEFAULT NOW()
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS audit_reports (
        id SERIAL PRIMARY KEY,
        period_label TEXT NOT NULL,
        total_income_checked NUMERIC(12,2) DEFAULT 0,
        total_expense_checked NUMERIC(12,2) DEFAULT 0,
        findings TEXT NOT NULL,
        recommendation TEXT DEFAULT '',
        status_level TEXT DEFAULT 'clean',
        auditor_name TEXT NOT NULL,
        chair_seen BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMPTZ DEFAULT NOW()
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS suggestions (
        id SERIAL PRIMARY KEY,
        sender_name TEXT DEFAULT 'Anonymous',
        is_anonymous BOOLEAN DEFAULT FALSE,
        phone TEXT DEFAULT '',
        category TEXT DEFAULT 'General',
        message TEXT NOT NULL,
        status TEXT DEFAULT 'new',
        leader_reply TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW()
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS elder_requests (
        id SERIAL PRIMARY KEY,
        ref_code TEXT UNIQUE NOT NULL,
        requester_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        address TEXT DEFAULT '',
        request_type TEXT NOT NULL,
        preferred_date TEXT DEFAULT '',
        details TEXT NOT NULL,
        assigned_elder TEXT DEFAULT '',
        status TEXT DEFAULT 'new',
        pastoral_notes TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW()
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS meeting_minutes (
        id SERIAL PRIMARY KEY,
        meeting_date TEXT NOT NULL,
        title TEXT NOT NULL,
        attendees TEXT DEFAULT '',
        agenda TEXT DEFAULT '',
        decisions TEXT NOT NULL,
        recorded_by TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW()
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS announcements (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        category TEXT DEFAULT 'Announcement',
        event_date TEXT DEFAULT '',
        media_url TEXT DEFAULT '',
        photo_file TEXT DEFAULT '',
        posted_by TEXT DEFAULT '',
        is_pinned BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMPTZ DEFAULT NOW()
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS church_assets (
        id SERIAL PRIMARY KEY,
        asset_code TEXT DEFAULT '',
        item_name TEXT NOT NULL,
        category TEXT DEFAULT 'Equipment',
        quantity INTEGER DEFAULT 1,
        condition TEXT DEFAULT 'Good',
        location TEXT DEFAULT 'Main Hall',
        estimated_value NUMERIC(12,2) DEFAULT 0,
        custodian TEXT DEFAULT '',
        notes TEXT DEFAULT '',
        updated_at TIMESTAMPTZ DEFAULT NOW()
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS benevolence_aid (
        id SERIAL PRIMARY KEY,
        aid_date TEXT NOT NULL,
        recipient_name TEXT NOT NULL,
        aid_type TEXT DEFAULT 'Financial / Food',
        amount NUMERIC(12,2) DEFAULT 0,
        recorded_by TEXT DEFAULT '',
        notes TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW()
    )`);

    await pool.query(`CREATE TABLE IF NOT EXISTS activity_log (
        id SERIAL PRIMARY KEY,
        actor_role TEXT DEFAULT '',
        actor_name TEXT DEFAULT '',
        action TEXT NOT NULL,
        details TEXT DEFAULT '',
        ip TEXT DEFAULT '',
        created_at TIMESTAMPTZ DEFAULT NOW()
    )`);

    // Seed 6 default leadership accounts if empty
    const sc = await qOne('SELECT COUNT(*)::int AS c FROM staff_users');
    if (!sc || sc.c === 0) {
        for (const s of DEFAULT_STAFF) {
            const hash = bcrypt.hashSync(s.pass, 10);
            await pool.query(
                `INSERT INTO staff_users (username, password_hash, role, full_name) VALUES ($1,$2,$3,$4) ON CONFLICT (username) DO NOTHING`,
                [s.username, hash, s.role, s.full_name]
            );
        }
        console.log('[Yaye Church] Default 6 staff accounts created.');
    }

    // Seed initial welcome announcement & schedule if empty
    const ac = await qOne('SELECT COUNT(*)::int AS c FROM announcements');
    if (!ac || ac.c === 0) {
        await pool.query(
            `INSERT INTO announcements (title, body, category, event_date, posted_by, is_pinned) VALUES
            ($1,$2,'Schedule','Every Sunday 8:30 AM','Church Office',TRUE),
            ($3,$4,'Announcement','Weekly','Church Office',FALSE),
            ($5,$6,'Sermon','Latest','Pastoral Team',FALSE)`,
            [
                'የሰንበት ጠዋት የአምልኮ ፕሮግራም / Sunday Worship Service',
                'ዘወትር እሑድ ከጠዋቱ 2:30 (8:30 AM) ጀምሮ በያዬ አጥቢያ ዋና አዳራሽ የምስጋና፣ የጸሎትና የእግዚአብሔር ቃል አገልግሎት ይካሄዳል።\n\nEvery Sunday starting at 8:30 AM at Yaye Local Church Main Hall.\n\nSambata baala soodo 2:30 kayise Yaye Axxibiya qara addaraashera magansi\'ratenna qaalu owaante no.',
                'የረቡዕ የጸሎትና የመጽሐፍ ቅዱስ ጥናት / Midweek Prayer & Bible Study',
                'ዘወትር ረቡዕ ከቀኑ 11:00 (5:00 PM) እና ዓርብ የጾምና ጸሎት ፕሮግራም። ሁሉም አባላትና ቤተሰቦች እንዲገኙ በፍቅር ተጋብዘዋል።',
                'በጸጋው መቆም — ኤፌሶን 2:8 / Standing in Grace',
                '«ጸጋው በእምነት አድኖአችኋልና፤ ይህም የእግዚአብሔር ስጦታ ነው እንጂ ከእናንተ አይደለም።» — በየዕለቱ በጸሎትና በቃሉ በመጽናት ለዓለም ብርሃን እንሁን።'
            ]
        );
    }
})().catch(err => console.error('[DB init error]', err));

async function saveFileToDb(fileObj) {
    if (!fileObj || !fileObj.path) return '';
    try {
        const buf = fs.readFileSync(fileObj.path);
        if (buf.length <= 8 * 1024 * 1024) {
            await pool.query(
                `INSERT INTO stored_files (name, mime, size, data) VALUES ($1,$2,$3,$4)
                 ON CONFLICT (name) DO UPDATE SET mime=EXCLUDED.mime, size=EXCLUDED.size, data=EXCLUDED.data`,
                [fileObj.filename, fileObj.mimetype || 'application/octet-stream', buf.length, buf]
            );
        }
    } catch (e) { console.error('[file mirror]', e.message); }
    return fileObj.filename;
}

function logActivity(role, name, action, details, req) {
    const ip = req ? (req.ip || (req.socket && req.socket.remoteAddress) || '') : '';
    pool.query(
        `INSERT INTO activity_log (actor_role, actor_name, action, details, ip) VALUES ($1,$2,$3,$4,$5)`,
        [String(role || ''), String(name || ''), String(action || ''), String(details || '').slice(0, 300), String(ip).slice(0, 60)]
    ).catch(() => {});
}

module.exports = { pool, q, qOne, ready, saveFileToDb, logActivity, DEFAULT_STAFF };
