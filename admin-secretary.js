/**
 * admin-secretary.js — Leadership, Pastoral & Records Dashboards
 *  #1 Chairperson / Super Admin Master Dashboard (/chairperson) — Full Oversight of ALL 9 Dashboards + Staff Password Manager + JSON Backup
 *  #2 Secretary Dashboard (/secretary) — Minutes, Members Registry + CSV, Digital Member ID, 4 Printable Certificates, Announcements/Sermons, Assets
 *  #8 Elders Confidential Dashboard (/elders) — Prayer, Counseling, Reconciliation & Visit Management
 */
const bcrypt = require('bcryptjs');
const xss = require('xss');
const { t, addisNowIso, formatEthiopianDate } = require('./i18n');
const { esc, money, getLang, renderLayout } = require('./ui-theme');

module.exports = function mountAdminSecretary(app, ctx) {
    const { pool, q, qOne, ready, upload, saveFileToDb, requireRoles, logActivity } = ctx;

    // =========================================================================
    // #1 CHAIRPERSON / SUPER ADMIN MASTER OVERSIGHT DASHBOARD
    // =========================================================================
    app.get('/chairperson', requireRoles(['chairperson']), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const [
            members, cash, offs, gifts, auditReps, suggs, elderReqs, minutes, assets, accounts, staff, logs, sums
        ] = await Promise.all([
            q('SELECT * FROM members ORDER BY id DESC LIMIT 120'),
            q('SELECT * FROM cashbook ORDER BY id DESC LIMIT 60'),
            q('SELECT * FROM offerings ORDER BY id DESC LIMIT 40'),
            q('SELECT * FROM special_gifts ORDER BY id DESC LIMIT 40'),
            q('SELECT * FROM audit_reports ORDER BY id DESC LIMIT 20'),
            q('SELECT * FROM suggestions ORDER BY id DESC LIMIT 50'),
            q('SELECT * FROM elder_requests ORDER BY id DESC LIMIT 50'),
            q('SELECT * FROM meeting_minutes ORDER BY id DESC LIMIT 30'),
            q('SELECT * FROM church_assets ORDER BY id DESC LIMIT 60'),
            q('SELECT * FROM payment_accounts ORDER BY id ASC'),
            q('SELECT id, username, role, full_name, phone, is_active, created_at FROM staff_users ORDER BY id ASC'),
            q('SELECT * FROM activity_log ORDER BY id DESC LIMIT 60'),
            qOne(`SELECT
                COALESCE(SUM(CASE WHEN entry_type='income' THEN amount ELSE 0 END),0) AS inc,
                COALESCE(SUM(CASE WHEN entry_type='expense' THEN amount ELSE 0 END),0) AS exp
                FROM cashbook`)
        ]);

        const approvedMem = members.filter(m => m.status === 'approved').length;
        const pendingMem = members.filter(m => m.status === 'pending').length;
        const inc = Number(sums.inc || 0), exp = Number(sums.exp || 0), bal = inc - exp;
        const maxBar = Math.max(1, inc, exp);
        const incPct = Math.round((inc / maxBar) * 100), expPct = Math.round((exp / maxBar) * 100);

        const body = `
          <div class="kpi-grid">
            <div class="kpi k-blue"><div class="lbl">Members / አባላት</div><div class="val">${approvedMem}</div><div class="sub">${pendingMem} pending approval</div></div>
            <div class="kpi k-green"><div class="lbl">Net Balance / ቀሪ ሂሳብ</div><div class="val">${money(bal)} ETB</div><div class="sub">In: ${money(inc)} · Out: ${money(exp)}</div></div>
            <div class="kpi k-gold"><div class="lbl">Gifts &amp; Offerings</div><div class="val">${gifts.length + offs.length}</div><div class="sub">${auditReps.length} Audit Reports</div></div>
            <div class="kpi k-purple"><div class="lbl">Elders &amp; Suggestions</div><div class="val">${elderReqs.length} / ${suggs.length}</div><div class="sub">Pastoral care &amp; feedback</div></div>
          </div>

          <div class="card">
            <div class="section-head">
              <h2>👑 ${esc(t(lang, 'd1Title'))} — Master Control</h2>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <a class="btn sm" href="/secretary?lang=${lang}">📝 Secretary</a>
                <a class="btn sm green" href="/treasurer?lang=${lang}">💰 Treasurer</a>
                <a class="btn sm purple" href="/auditor?lang=${lang}">🔍 Auditor</a>
                <a class="btn sm gold" href="/deacon?lang=${lang}">🧺 Deacon</a>
                <a class="btn sm red" href="/elders?lang=${lang}">🙏 Elders</a>
                <a class="btn sm gray" href="/chairperson/backup.json">💾 Backup JSON</a>
              </div>
            </div>

            <div class="tabs no-print">
              <button class="tab-btn on" data-tbtn="ch" onclick="openTab('ch','chOver',this)">📊 Overview</button>
              <button class="tab-btn" data-tbtn="ch" onclick="openTab('ch','chMem',this)">🪪 Members (${pendingMem} Pending)</button>
              <button class="tab-btn" data-tbtn="ch" onclick="openTab('ch','chFin',this)">💰 Finance &amp; Audit</button>
              <button class="tab-btn" data-tbtn="ch" onclick="openTab('ch','chSugg',this)">💬 Suggestions (${suggs.length})</button>
              <button class="tab-btn" data-tbtn="ch" onclick="openTab('ch','chEld',this)">🙏 Elders Care (${elderReqs.length})</button>
              <button class="tab-btn" data-tbtn="ch" onclick="openTab('ch','chMin',this)">📋 Minutes &amp; Assets</button>
              <button class="tab-btn" data-tbtn="ch" onclick="openTab('ch','chBanks',this)">🏦 Bank Accounts</button>
              <button class="tab-btn" data-tbtn="ch" onclick="openTab('ch','chStaff',this)">🔐 Staff &amp; Passwords</button>
              <button class="tab-btn" data-tbtn="ch" onclick="openTab('ch','chLogs',this)">📜 Activity Log</button>
            </div>

            <!-- OVERVIEW TAB -->
            <div id="chOver" class="tab-pane on" data-tgrp="ch">
              <div class="grid2">
                <div style="padding:14px;border-radius:16px;border:1.5px solid #cbd5e1">
                  <h3 style="font-size:15px">📈 Income vs. Expense Visual</h3>
                  <div style="margin:10px 0">
                    <div style="font-size:12.5px;font-weight:800;color:#059669">⬆️ Income: ${money(inc)} ETB</div>
                    <div style="height:18px;border-radius:999px;background:#e2e8f0;overflow:hidden;margin-top:4px"><div style="height:100%;width:${incPct}%;background:linear-gradient(90deg,#059669,#34d399)"></div></div>
                  </div>
                  <div style="margin:10px 0">
                    <div style="font-size:12.5px;font-weight:800;color:#dc2626">⬇️ Expense: ${money(exp)} ETB</div>
                    <div style="height:18px;border-radius:999px;background:#e2e8f0;overflow:hidden;margin-top:4px"><div style="height:100%;width:${expPct}%;background:linear-gradient(90deg,#dc2626,#f87171)"></div></div>
                  </div>
                  <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
                    <a class="btn sm green" href="/export/finance.csv">📥 Finance CSV</a>
                    <a class="btn sm" href="/export/members.csv">📥 Members CSV</a>
                  </div>
                </div>
                <div style="padding:14px;border-radius:16px;border:1.5px solid #cbd5e1">
                  <h3 style="font-size:15px">🔍 Latest Auditor Reports</h3>
                  ${auditReps.slice(0, 3).map(r => `<div style="padding:8px 10px;border-radius:10px;background:rgba(124,58,237,.08);margin-bottom:6px;font-size:13px">
                    <b>${esc(r.period_label)}</b> <span class="badge ${r.status_level === 'clean' ? 'b-ok' : 'b-bad'}">${esc(r.status_level)}</span><br>
                    <span>${esc(r.findings.slice(0, 120))}</span>
                  </div>`).join('') || '<p style="font-size:13px;color:var(--text2)">No audit reports submitted yet.</p>'}
                </div>
              </div>
            </div>

            <!-- MEMBERS TAB -->
            <div id="chMem" class="tab-pane" data-tgrp="ch">
              <div class="tw"><table>
                <thead><tr><th>Photo</th><th>ID &amp; Name</th><th>Ministry &amp; Cell</th><th>Phone</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  ${members.map(m => `<tr>
                    <td><img class="thumb" src="${m.photo_file ? '/files/' + esc(m.photo_file) : '/public/logo.png'}"></td>
                    <td><b>${esc(m.full_name)}</b><br><small>${esc(m.member_code)}</small></td>
                    <td>${esc(m.ministry)}<br><small>${esc(m.cell_group || '-')}</small></td>
                    <td>${esc(m.phone)}</td>
                    <td><span class="badge ${m.status === 'approved' ? 'b-ok' : (m.status === 'rejected' ? 'b-bad' : 'b-warn')}">${esc(m.status)}</span></td>
                    <td style="white-space:nowrap">
                      ${m.status !== 'approved' ? `<form method="POST" action="/members/status/${m.id}?lang=${lang}" style="display:inline"><button class="btn sm green" name="status" value="approved">✅ Approve</button></form>` : ''}
                      <a class="btn sm gold" href="/member-id/${m.id}" target="_blank">🪪 Digital ID</a>
                      <a class="btn sm purple" href="/certificate/baptism/${m.id}" target="_blank">📜 Cert</a>
                    </td>
                  </tr>`).join('') || '<tr><td colspan="6">No members yet.</td></tr>'}
                </tbody>
              </table></div>
            </div>

            <!-- FINANCE & AUDIT OVERSIGHT TAB -->
            <div id="chFin" class="tab-pane" data-tgrp="ch">
              <h3 style="font-size:15px">📒 Recent Cashbook Entries</h3>
              <div class="tw" style="margin-bottom:14px"><table>
                <thead><tr><th>Date</th><th>Type</th><th>Category</th><th>Description</th><th>Amount (ETB)</th><th>Audit</th></tr></thead>
                <tbody>${cash.slice(0, 25).map(c => `<tr><td>${esc(c.entry_date)}</td><td><span class="badge ${c.entry_type === 'income' ? 'b-ok' : 'b-bad'}">${esc(c.entry_type)}</span></td><td>${esc(c.category)}</td><td>${esc(c.description)}</td><td><b>${money(c.amount)}</b></td><td><span class="badge ${c.audit_status === 'verified' ? 'b-ok' : (c.audit_status === 'flagged' ? 'b-bad' : 'b-warn')}">${esc(c.audit_status)}</span></td></tr>`).join('') || '<tr><td colspan="6">No entries.</td></tr>'}</tbody>
              </table></div>
              <h3 style="font-size:15px">🎁 Recent Special Gifts</h3>
              <div class="tw"><table>
                <thead><tr><th>Ref</th><th>Giver</th><th>Purpose</th><th>Amount (ETB)</th><th>Method</th><th>Status</th></tr></thead>
                <tbody>${gifts.slice(0, 20).map(g => `<tr><td><b>${esc(g.ref_code)}</b></td><td>${esc(g.giver_name)}</td><td>${esc(g.purpose)}</td><td><b>${money(g.amount)}</b></td><td>${esc(g.payment_method)}</td><td><span class="badge ${g.status === 'verified' ? 'b-ok' : 'b-warn'}">${esc(g.status)}</span></td></tr>`).join('') || '<tr><td colspan="6">No gifts.</td></tr>'}</tbody>
              </table></div>
            </div>

            <!-- SUGGESTIONS INBOX -->
            <div id="chSugg" class="tab-pane" data-tgrp="ch">
              ${suggs.map(s => `<div style="padding:12px;border-radius:14px;border:1.5px solid #cbd5e1;margin-bottom:10px">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
                  <b>💬 ${esc(s.sender_name)} ${s.phone ? '(' + esc(s.phone) + ')' : ''} — <span style="color:var(--accent)">${esc(s.category)}</span></b>
                  <span class="badge ${s.status === 'resolved' ? 'b-ok' : 'b-warn'}">${esc(s.status)}</span>
                </div>
                <p style="margin:8px 0;white-space:pre-wrap">${esc(s.message)}</p>
                <form method="POST" action="/suggestions/reply/${s.id}?lang=${lang}" style="display:flex;gap:6px;flex-wrap:wrap">
                  <input type="text" name="leader_reply" value="${esc(s.leader_reply || '')}" placeholder="Write leadership note / resolution..." style="flex:1;min-width:180px">
                  <button class="btn sm green" type="submit">✅ Mark Resolved</button>
                </form>
              </div>`).join('') || '<p>No suggestions received yet.</p>'}
            </div>

            <!-- ELDERS REQUESTS OVERSIGHT -->
            <div id="chEld" class="tab-pane" data-tgrp="ch">
              <div class="tw"><table>
                <thead><tr><th>Ref</th><th>Requester</th><th>Type</th><th>Preferred Date</th><th>Assigned Elder</th><th>Status</th></tr></thead>
                <tbody>${elderReqs.map(e => `<tr><td><b>${esc(e.ref_code)}</b></td><td><b>${esc(e.requester_name)}</b><br><small>${esc(e.phone)}</small></td><td>${esc(e.request_type)}</td><td>${esc(e.preferred_date || '-')}</td><td>${esc(e.assigned_elder || 'Unassigned')}</td><td><span class="badge ${e.status === 'completed' ? 'b-ok' : 'b-purp'}">${esc(e.status)}</span></td></tr>`).join('') || '<tr><td colspan="6">No elder requests yet.</td></tr>'}</tbody>
              </table></div>
            </div>

            <!-- MINUTES & ASSETS -->
            <div id="chMin" class="tab-pane" data-tgrp="ch">
              <h3 style="font-size:15px">📋 Meeting Minutes (${minutes.length})</h3>
              ${minutes.slice(0, 10).map(m => `<div style="padding:12px;border-radius:12px;border:1.5px solid #cbd5e1;margin-bottom:8px">
                <b>${esc(m.title)}</b> <span class="badge b-info">${esc(m.meeting_date)}</span>
                <p style="margin:6px 0;white-space:pre-wrap;font-size:13.5px">${esc(m.decisions)}</p>
              </div>`).join('') || '<p>No minutes recorded yet.</p>'}
              <h3 style="font-size:15px;margin-top:14px">📦 Church Assets (${assets.length})</h3>
              <div class="tw"><table>
                <thead><tr><th>Item</th><th>Category</th><th>Qty</th><th>Condition</th><th>Location</th><th>Value (ETB)</th></tr></thead>
                <tbody>${assets.map(a => `<tr><td><b>${esc(a.item_name)}</b></td><td>${esc(a.category)}</td><td>${a.quantity}</td><td>${esc(a.condition)}</td><td>${esc(a.location)}</td><td>${money(a.estimated_value)}</td></tr>`).join('') || '<tr><td colspan="6">No assets.</td></tr>'}</tbody>
              </table></div>
            </div>

            <!-- BANK ACCOUNTS -->
            <div id="chBanks" class="tab-pane" data-tgrp="ch">
              <form method="POST" action="/finance/add-account?lang=${lang}" style="margin-bottom:14px">
                <div class="grid2">
                  <div><label class="f">Bank / Platform *</label><input type="text" name="bank_name" required placeholder="CBE / Telebirr / Abyssinia"></div>
                  <div><label class="f">Account Name *</label><input type="text" name="account_name" required placeholder="Ethiopia Misgana Church Yaye"></div>
                  <div><label class="f">Account Number *</label><input type="text" name="account_number" required></div>
                  <div><label class="f">Note</label><input type="text" name="note"></div>
                </div>
                <button type="submit" class="btn gold" style="margin-top:10px">🏦 Add Payment Account</button>
              </form>
              <div class="tw"><table>
                <thead><tr><th>Bank</th><th>Holder</th><th>Number</th><th>Note</th><th>Delete</th></tr></thead>
                <tbody>${accounts.map(a => `<tr><td><b>${esc(a.bank_name)}</b></td><td>${esc(a.account_name)}</td><td><b>${esc(a.account_number)}</b></td><td>${esc(a.note || '-')}</td><td><form method="POST" action="/finance/delete-account/${a.id}?lang=${lang}"><button class="btn sm red">🗑️</button></form></td></tr>`).join('') || '<tr><td colspan="5">No accounts yet.</td></tr>'}</tbody>
              </table></div>
            </div>

            <!-- STAFF ACCOUNTS & PASSWORDS -->
            <div id="chStaff" class="tab-pane" data-tgrp="ch">
              <form method="POST" action="/chairperson/staff-create?lang=${lang}" style="background:rgba(30,58,138,.06);padding:14px;border-radius:16px;margin-bottom:14px;border:1.5px solid #93c5fd">
                <h3 style="font-size:15px">➕ Create New Leadership Account</h3>
                <div class="grid3">
                  <div><label class="f">Role *</label><select name="role"><option value="chairperson">Chairperson</option><option value="secretary">Secretary</option><option value="treasurer">Treasurer</option><option value="auditor">Auditor</option><option value="deacon">Deacon</option><option value="elders">Elders</option></select></div>
                  <div><label class="f">Full Name *</label><input type="text" name="full_name" required placeholder="e.g. Pastor Abebe"></div>
                  <div><label class="f">Username *</label><input type="text" name="username" required placeholder="e.g. pastor_abebe"></div>
                  <div><label class="f">Password *</label><input type="password" name="password" required minlength="6" placeholder="Min 6 chars"></div>
                  <div><label class="f">Phone</label><input type="tel" name="phone"></div>
                </div>
                <button type="submit" class="btn green" style="margin-top:10px">🔐 Create Staff Account</button>
              </form>
              <div class="tw"><table>
                <thead><tr><th>Username</th><th>Full Name</th><th>Role</th><th>Status</th><th>Reset Password</th></tr></thead>
                <tbody>
                  ${staff.map(s => `<tr>
                    <td><b>${esc(s.username)}</b></td>
                    <td>${esc(s.full_name)}</td>
                    <td><span class="badge b-info">${esc(s.role)}</span></td>
                    <td><span class="badge ${s.is_active ? 'b-ok' : 'b-bad'}">${s.is_active ? 'Active' : 'Disabled'}</span></td>
                    <td>
                      <form method="POST" action="/chairperson/staff-reset/${s.id}?lang=${lang}" style="display:flex;gap:5px;align-items:center">
                        <input type="password" name="new_password" required minlength="6" placeholder="New password" style="width:140px;padding:5px 8px;font-size:12px">
                        <button class="btn sm gold" type="submit">🔑 Reset</button>
                      </form>
                    </td>
                  </tr>`).join('')}
                </tbody>
              </table></div>
            </div>

            <!-- ACTIVITY LOG -->
            <div id="chLogs" class="tab-pane" data-tgrp="ch">
              <div class="tw"><table>
                <thead><tr><th>Time</th><th>Role</th><th>Actor</th><th>Action</th><th>Details</th></tr></thead>
                <tbody>${logs.map(l => `<tr><td><small>${String(l.created_at || '').slice(0, 19).replace('T', ' ')}</small></td><td><span class="badge b-info">${esc(l.actor_role)}</span></td><td>${esc(l.actor_name)}</td><td><b>${esc(l.action)}</b></td><td><small>${esc(l.details)}</small></td></tr>`).join('')}</tbody>
              </table></div>
            </div>
          </div>`;

        res.send(renderLayout(req, { title: t(lang, 'd1Title'), body, msg: req.query.msg || '' }));
    });

    app.post('/chairperson/staff-create', requireRoles(['chairperson']), async (req, res) => {
        const lang = getLang(req);
        const b = req.body || {};
        const username = String(b.username || '').trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
        const pass = String(b.password || '');
        if (username && pass.length >= 6) {
            await ready;
            const hash = bcrypt.hashSync(pass, 10);
            try {
                await pool.query(
                    `INSERT INTO staff_users (username, password_hash, role, full_name, phone) VALUES ($1,$2,$3,$4,$5)`,
                    [username, hash, String(b.role || 'deacon'), xss(String(b.full_name || username).slice(0, 80)), xss(String(b.phone || '').slice(0, 30))]
                );
                logActivity('chairperson', req.session.staff.full_name, 'STAFF_CREATE', `${username} (${b.role})`, req);
            } catch (_) {}
        }
        res.redirect(`/chairperson?lang=${lang}&msg=${encodeURIComponent('Staff account created!')}`);
    });

    app.post('/chairperson/staff-reset/:id', requireRoles(['chairperson']), async (req, res) => {
        const lang = getLang(req);
        const pw = String((req.body && req.body.new_password) || '');
        if (pw.length >= 6) {
            await ready;
            await pool.query('UPDATE staff_users SET password_hash=$1 WHERE id=$2', [bcrypt.hashSync(pw, 10), parseInt(req.params.id, 10) || 0]);
            logActivity('chairperson', req.session.staff.full_name, 'STAFF_PW_RESET', `Staff ID #${req.params.id}`, req);
        }
        res.redirect(`/chairperson?lang=${lang}&msg=${encodeURIComponent('Password reset successfully!')}`);
    });

    app.get('/chairperson/backup.json', requireRoles(['chairperson']), async (req, res) => {
        await ready;
        const [members, cashbook, offerings, special_gifts, payment_accounts, audit_reports, suggestions, elder_requests, meeting_minutes, announcements, church_assets, benevolence_aid] = await Promise.all([
            q('SELECT * FROM members ORDER BY id'),
            q('SELECT * FROM cashbook ORDER BY id'),
            q('SELECT * FROM offerings ORDER BY id'),
            q('SELECT * FROM special_gifts ORDER BY id'),
            q('SELECT * FROM payment_accounts ORDER BY id'),
            q('SELECT * FROM audit_reports ORDER BY id'),
            q('SELECT * FROM suggestions ORDER BY id'),
            q('SELECT * FROM elder_requests ORDER BY id'),
            q('SELECT * FROM meeting_minutes ORDER BY id'),
            q('SELECT * FROM announcements ORDER BY id'),
            q('SELECT * FROM church_assets ORDER BY id'),
            q('SELECT * FROM benevolence_aid ORDER BY id')
        ]);
        const payload = { church: 'Ethiopia Misgana Evangelical Church - Yaye Local Church', exported_at: new Date().toISOString(), members, cashbook, offerings, special_gifts, payment_accounts, audit_reports, suggestions, elder_requests, meeting_minutes, announcements, church_assets, benevolence_aid };
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="Yaye-Church-Backup-${addisNowIso()}.json"`);
        res.send(JSON.stringify(payload, null, 2));
    });

    // =========================================================================
    // #2 SECRETARY DASHBOARD (Secretary & Chairperson)
    // =========================================================================
    app.get('/secretary', requireRoles(['secretary', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const [members, minutes, anns, assets] = await Promise.all([
            q('SELECT * FROM members ORDER BY id DESC LIMIT 150'),
            q('SELECT * FROM meeting_minutes ORDER BY id DESC LIMIT 40'),
            q('SELECT * FROM announcements ORDER BY id DESC LIMIT 40'),
            q('SELECT * FROM church_assets ORDER BY id DESC LIMIT 80')
        ]);
        const pend = members.filter(m => m.status === 'pending').length;

        const body = `
          <div class="kpi-grid">
            <div class="kpi k-blue"><div class="lbl">Total Members</div><div class="val">${members.length}</div><div class="sub">${pend} awaiting approval</div></div>
            <div class="kpi k-gold"><div class="lbl">Meeting Minutes</div><div class="val">${minutes.length}</div><div class="sub">Official council records</div></div>
            <div class="kpi k-green"><div class="lbl">Public Posts</div><div class="val">${anns.length}</div><div class="sub">News, Schedules, Sermons</div></div>
            <div class="kpi k-purple"><div class="lbl">Assets Register</div><div class="val">${assets.length}</div><div class="sub">Church inventory</div></div>
          </div>

          <div class="card">
            <div class="section-head">
              <h2>📝 ${esc(t(lang, 'd2Title'))}</h2>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <a class="btn sm green" href="/export/members.csv">📥 Export Members CSV</a>
                <a class="btn sm gold" href="/membership-form?lang=${lang}">➕ Add Member</a>
              </div>
            </div>

            <div class="tabs no-print">
              <button class="tab-btn on" data-tbtn="sc" onclick="openTab('sc','scMem',this)">🪪 Members &amp; IDs / Certs (${members.length})</button>
              <button class="tab-btn" data-tbtn="sc" onclick="openTab('sc','scMin',this)">📋 Meeting Minutes (${minutes.length})</button>
              <button class="tab-btn" data-tbtn="sc" onclick="openTab('sc','scAnn',this)">📢 Publish to Public Hub (${anns.length})</button>
              <button class="tab-btn" data-tbtn="sc" onclick="openTab('sc','scAsset',this)">📦 Church Assets (${assets.length})</button>
            </div>

            <!-- MEMBERS + DIGITAL ID + 4 CERTIFICATES -->
            <div id="scMem" class="tab-pane on" data-tgrp="sc">
              <div class="tw"><table>
                <thead><tr><th>Photo</th><th>Name &amp; Code</th><th>Ministry / Cell</th><th>Phone &amp; Baptism</th><th>Status</th><th>ID &amp; Certificates</th></tr></thead>
                <tbody>
                  ${members.map(m => `<tr>
                    <td><img class="thumb" src="${m.photo_file ? '/files/' + esc(m.photo_file) : '/public/logo.png'}"></td>
                    <td><b>${esc(m.full_name)}</b><br><small>${esc(m.member_code)}</small></td>
                    <td>${esc(m.ministry)}<br><small>${esc(m.cell_group || '-')}</small></td>
                    <td>${esc(m.phone)}<br><small>Baptism: ${esc(m.baptism_year || '-')}</small></td>
                    <td>
                      <span class="badge ${m.status === 'approved' ? 'b-ok' : (m.status === 'rejected' ? 'b-bad' : 'b-warn')}">${esc(m.status)}</span>
                      ${m.status !== 'approved' ? `<form method="POST" action="/members/status/${m.id}?lang=${lang}" style="margin-top:4px"><button class="btn sm green" name="status" value="approved">✅ Approve</button></form>` : ''}
                    </td>
                    <td style="white-space:nowrap">
                      <a class="btn sm gold" href="/member-id/${m.id}" target="_blank">🪪 ID Card</a>
                      <a class="btn sm" href="/certificate/baptism/${m.id}" target="_blank">💧 Baptism</a>
                      <a class="btn sm purple" href="/certificate/marriage/${m.id}" target="_blank">💍 Marriage</a>
                      <a class="btn sm green" href="/certificate/dedication/${m.id}" target="_blank">👶 Child</a>
                      <a class="btn sm gray" href="/certificate/transfer/${m.id}" target="_blank">✉️ Transfer</a>
                    </td>
                  </tr>`).join('') || '<tr><td colspan="6">No members registered yet.</td></tr>'}
                </tbody>
              </table></div>
            </div>

            <!-- MEETING MINUTES -->
            <div id="scMin" class="tab-pane" data-tgrp="sc">
              <form method="POST" action="/secretary/minutes?lang=${lang}" class="no-print" style="background:rgba(30,58,138,.05);padding:14px;border-radius:16px;margin-bottom:14px;border:1.5px solid #93c5fd">
                <h3 style="font-size:15px">➕ Record New Meeting Minutes / ቃለ-ጉባኤ መዝግብ</h3>
                <div class="grid2">
                  <div><label class="f">Meeting Date *</label><input type="date" name="meeting_date" required value="${addisNowIso()}"></div>
                  <div><label class="f">Meeting Title / ርዕስ *</label><input type="text" name="title" required placeholder="e.g. Monthly Elders & Deacons Council"></div>
                </div>
                <label class="f">Attendees / ተሳታፊዎች</label><input type="text" name="attendees" placeholder="Names of attendees">
                <label class="f">Agenda / አጀንዳ</label><textarea name="agenda" rows="2"></textarea>
                <label class="f">Decisions &amp; Resolutions / ውሳኔዎች *</label><textarea name="decisions" rows="4" required></textarea>
                <button type="submit" class="btn" style="margin-top:10px">💾 Save Minutes</button>
              </form>
              ${minutes.map(m => `<div style="padding:14px;border-radius:14px;border:1.5px solid #cbd5e1;margin-bottom:10px">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap"><b>📋 ${esc(m.title)}</b><span class="badge b-info">${esc(m.meeting_date)}</span></div>
                ${m.attendees ? `<div style="font-size:12.5px;color:var(--text2);margin-top:4px"><b>Attendees:</b> ${esc(m.attendees)}</div>` : ''}
                ${m.agenda ? `<div style="font-size:13px;margin-top:6px"><b>Agenda:</b> ${esc(m.agenda)}</div>` : ''}
                <div style="white-space:pre-wrap;margin-top:6px;font-size:14px">${esc(m.decisions)}</div>
                <small style="color:var(--text2)">Recorded by: ${esc(m.recorded_by)}</small>
              </div>`).join('') || '<p>No minutes recorded yet.</p>'}
            </div>

            <!-- PUBLIC ANNOUNCEMENTS / SCHEDULE / SERMONS -->
            <div id="scAnn" class="tab-pane" data-tgrp="sc">
              <form method="POST" action="/secretary/announcement?lang=${lang}" enctype="multipart/form-data" class="no-print" style="background:rgba(16,185,129,.07);padding:14px;border-radius:16px;margin-bottom:14px;border:1.5px solid #6ee7b7">
                <h3 style="font-size:15px">📢 Publish to #10 Public Hub (Announcements / Schedule / Sermons)</h3>
                <div class="grid3">
                  <div><label class="f">Title *</label><input type="text" name="title" required></div>
                  <div><label class="f">Category</label><select name="category"><option value="Announcement">📢 Announcement</option><option value="Schedule">📅 Weekly Schedule</option><option value="Sermon">📖 Sermon / Teaching</option><option value="Event">🎉 Special Event</option></select></div>
                  <div><label class="f">Event Date / Time</label><input type="text" name="event_date" placeholder="e.g. Sunday 8:30 AM"></div>
                </div>
                <div class="grid2">
                  <div><label class="f">YouTube / Audio Link (Optional)</label><input type="url" name="media_url" placeholder="https://youtube.com/watch?v=..."></div>
                  <div><label class="f">Photo / Poster (Optional)</label><input type="file" name="photo" accept="image/*"></div>
                </div>
                <label class="f">Content / ጽሑፍ *</label><textarea name="body" rows="4" required></textarea>
                <label style="display:flex;align-items:center;gap:8px;margin-top:8px;font-weight:700"><input type="checkbox" name="is_pinned" value="1" style="width:18px;height:18px"> 📌 Pin to Top</label>
                <button type="submit" class="btn green" style="margin-top:10px">📢 Publish Now</button>
              </form>
              <div class="tw"><table>
                <thead><tr><th>Title</th><th>Category</th><th>Date</th><th>Action</th></tr></thead>
                <tbody>${anns.map(a => `<tr><td><b>${esc(a.title)}</b></td><td><span class="badge b-info">${esc(a.category)}</span></td><td>${esc(a.event_date || '-')}</td><td><form method="POST" action="/secretary/announcement/delete/${a.id}?lang=${lang}"><button class="btn sm red">🗑️</button></form></td></tr>`).join('')}</tbody>
              </table></div>
            </div>

            <!-- ASSETS -->
            <div id="scAsset" class="tab-pane" data-tgrp="sc">
              <form method="POST" action="/assets/add?lang=${lang}" class="no-print" style="margin-bottom:14px">
                <div class="grid3">
                  <div><label class="f">Item Name *</label><input type="text" name="item_name" required></div>
                  <div><label class="f">Category</label><select name="category"><option>Sound &amp; Music</option><option>Furniture</option><option>Electronics</option><option>Building</option><option>Other</option></select></div>
                  <div><label class="f">Quantity</label><input type="number" min="1" name="quantity" value="1"></div>
                  <div><label class="f">Condition</label><select name="condition"><option>Excellent</option><option>Good</option><option>Needs Repair</option><option>Damaged</option></select></div>
                  <div><label class="f">Location</label><input type="text" name="location" value="Main Hall"></div>
                  <div><label class="f">Est. Value (ETB)</label><input type="number" step="0.01" min="0" name="estimated_value" value="0"></div>
                </div>
                <button type="submit" class="btn purple" style="margin-top:10px">📦 Save Asset</button>
              </form>
              <div class="tw"><table>
                <thead><tr><th>Item</th><th>Category</th><th>Qty</th><th>Condition</th><th>Location</th><th>Value (ETB)</th></tr></thead>
                <tbody>${assets.map(a => `<tr><td><b>${esc(a.item_name)}</b></td><td>${esc(a.category)}</td><td>${a.quantity}</td><td>${esc(a.condition)}</td><td>${esc(a.location)}</td><td>${money(a.estimated_value)}</td></tr>`).join('') || '<tr><td colspan="6">No assets recorded.</td></tr>'}</tbody>
              </table></div>
            </div>
          </div>`;

        res.send(renderLayout(req, { title: t(lang, 'd2Title'), body, msg: req.query.msg || '' }));
    });

    // ---- Approve / Reject Member ----
    app.post('/members/status/:id', requireRoles(['secretary', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        const st = req.body && req.body.status === 'rejected' ? 'rejected' : 'approved';
        const back = req.get('Referer') && req.get('Referer').includes('/chairperson') ? `/chairperson?lang=${lang}` : `/secretary?lang=${lang}`;
        await ready;
        await pool.query(`UPDATE members SET status=$1, approved_at=NOW() WHERE id=$2`, [st, parseInt(req.params.id, 10) || 0]);
        logActivity(req.session.staff.role, req.session.staff.full_name, 'MEMBER_' + st.toUpperCase(), `Member #${req.params.id}`, req);
        res.redirect(`${back}&msg=${encodeURIComponent('Member status updated to ' + st + '!')}`);
    });

    app.post('/secretary/minutes', requireRoles(['secretary', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        const b = req.body || {};
        await ready;
        if (b.title && b.decisions) {
            await pool.query(
                `INSERT INTO meeting_minutes (meeting_date, title, attendees, agenda, decisions, recorded_by) VALUES ($1,$2,$3,$4,$5,$6)`,
                [xss(String(b.meeting_date || addisNowIso())), xss(String(b.title).slice(0, 140)),
                 xss(String(b.attendees || '').slice(0, 400)), xss(String(b.agenda || '').slice(0, 1000)),
                 xss(String(b.decisions).slice(0, 4000)), req.session.staff.full_name]
            );
            logActivity(req.session.staff.role, req.session.staff.full_name, 'MINUTES_ADD', b.title, req);
        }
        res.redirect(`/secretary?lang=${lang}&msg=${encodeURIComponent('Meeting minutes saved!')}`);
    });

    app.post('/secretary/announcement', requireRoles(['secretary', 'chairperson']), upload.single('photo'), async (req, res) => {
        const lang = getLang(req);
        const b = req.body || {};
        await ready;
        if (b.title && b.body) {
            const pf = req.file ? await saveFileToDb(req.file) : '';
            await pool.query(
                `INSERT INTO announcements (title, body, category, event_date, media_url, photo_file, posted_by, is_pinned) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
                [xss(String(b.title).slice(0, 160)), xss(String(b.body).slice(0, 4000)),
                 xss(String(b.category || 'Announcement').slice(0, 40)), xss(String(b.event_date || '').slice(0, 60)),
                 xss(String(b.media_url || '').slice(0, 300)), pf, req.session.staff.full_name, !!b.is_pinned]
            );
            logActivity(req.session.staff.role, req.session.staff.full_name, 'ANNOUNCEMENT_POST', b.title, req);
        }
        res.redirect(`/secretary?lang=${lang}&msg=${encodeURIComponent('Published to Public Hub!')}`);
    });

    app.post('/secretary/announcement/delete/:id', requireRoles(['secretary', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        await ready;
        await pool.query('DELETE FROM announcements WHERE id=$1', [parseInt(req.params.id, 10) || 0]);
        res.redirect(`/secretary?lang=${lang}&msg=${encodeURIComponent('Post deleted.')}`);
    });

    app.post('/assets/add', requireRoles(['secretary', 'deacon', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        const b = req.body || {};
        const ref = req.get('Referer') || '/secretary';
        const back = ref.includes('/deacon') ? `/deacon?lang=${lang}` : `/secretary?lang=${lang}`;
        await ready;
        if (b.item_name) {
            await pool.query(
                `INSERT INTO church_assets (item_name, category, quantity, condition, location, estimated_value, custodian) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
                [xss(String(b.item_name).slice(0, 100)), xss(String(b.category || 'Equipment').slice(0, 60)),
                 parseInt(b.quantity, 10) || 1, xss(String(b.condition || 'Good').slice(0, 40)),
                 xss(String(b.location || 'Main Hall').slice(0, 80)), parseFloat(b.estimated_value) || 0, req.session.staff.full_name]
            );
        }
        res.redirect(`${back}&msg=${encodeURIComponent('Church asset saved!')}`);
    });

    app.get('/export/members.csv', requireRoles(['secretary', 'chairperson']), async (req, res) => {
        await ready;
        const rows = await q('SELECT member_code, full_name, gender, age, phone, address, marital_status, baptism_year, ministry, cell_group, emergency_name, emergency_phone, status FROM members ORDER BY id DESC');
        const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
        const lines = ['Member_Code,Full_Name,Gender,Age,Phone,Address,Marital_Status,Baptism_Year,Ministry,Cell_Group,Emergency_Name,Emergency_Phone,Status'];
        rows.forEach(r => lines.push([r.member_code, r.full_name, r.gender, r.age, r.phone, r.address, r.marital_status, r.baptism_year, r.ministry, r.cell_group, r.emergency_name, r.emergency_phone, r.status].map(cell).join(',')));
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="Yaye-Church-Members.csv"');
        res.send('\uFEFF' + lines.join('\r\n'));
    });

    // ---- DIGITAL MEMBER ID CARD (Front + Back with QR Code — Print/PDF at CR80 Size) ----
    app.get('/member-id/:id', requireRoles(['secretary', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const m = await qOne('SELECT * FROM members WHERE id=$1', [parseInt(req.params.id, 10) || 0]);
        if (!m) return res.status(404).send('Member not found');
        const base = `${req.protocol}://${req.get('host')}`;
        const verifyUrl = `${base}/verify-member/${encodeURIComponent(m.member_code)}`;
        const body = `
          <div style="max-width:560px;margin:16px auto">
            <div class="no-print" style="display:flex;justify-content:space-between;margin-bottom:12px">
              <button class="btn gold" onclick="window.print()">🖨️ Print / Save PDF (Front + Back)</button>
              <a class="btn gray" href="/secretary?lang=${lang}">← Back</a>
            </div>
            <!-- FRONT -->
            <div style="border-radius:18px;overflow:hidden;border:3px solid #f59e0b;background:linear-gradient(135deg,#eff6ff,#fefce8);color:#0f172a;box-shadow:0 14px 28px rgba(0,0,0,.3);margin-bottom:16px">
              <div style="height:8px;background:linear-gradient(90deg,#078930 33%,#fcdd09 33% 66%,#da121a 66%)"></div>
              <div style="background:linear-gradient(135deg,#1e3a8a,#1d4ed8,#b45309);color:#fff;padding:12px 16px;display:flex;align-items:center;gap:12px">
                <img src="/public/logo.png" style="width:54px;height:54px;border-radius:50%;background:#fff;padding:2px;border:2px solid #facc15">
                <div style="flex:1">
                  <div style="font-weight:900;font-size:14.5px">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን</div>
                  <div style="font-weight:800;font-size:12px;color:#fef08a">ETHIOPIA MISGANA EVANGELICAL CHURCH — YAYE LOCAL CHURCH</div>
                </div>
                <div class="badge b-warn">MEMBER ID</div>
              </div>
              <div style="padding:16px;display:flex;gap:14px;align-items:center">
                <img src="${m.photo_file ? '/files/' + esc(m.photo_file) : '/public/logo.png'}" style="width:110px;height:136px;object-fit:cover;border-radius:14px;border:3px solid #d97706;background:#fff">
                <div style="flex:1;font-size:13.5px;line-height:1.65">
                  <div style="font-size:11px;font-weight:800;color:#1d4ed8">FULL NAME / ሙሉ ስም</div>
                  <div style="font-size:18px;font-weight:900;color:#0f172a;margin-bottom:6px">${esc(m.full_name)}</div>
                  <div><b>ID NO:</b> <span style="color:#b45309;font-weight:900">${esc(m.member_code)}</span></div>
                  <div><b>Ministry:</b> ${esc(m.ministry)}</div>
                  <div><b>Cell Group:</b> ${esc(m.cell_group || '-')}</div>
                  <div><b>Phone:</b> ${esc(m.phone || '-')}</div>
                </div>
              </div>
              <div style="background:#0f172a;color:#fef08a;padding:8px 16px;font-size:11.5px;font-weight:800;display:flex;justify-content:space-between">
                <span>Property of Yaye Local Church</span><span>OFFICIAL DIGITAL MEMBER ID</span>
              </div>
            </div>
            <!-- BACK -->
            <div style="border-radius:18px;overflow:hidden;border:3px solid #1e3a8a;background:linear-gradient(135deg,#f8fafc,#eff6ff);color:#0f172a;box-shadow:0 14px 28px rgba(0,0,0,.3)">
              <div style="height:8px;background:linear-gradient(90deg,#078930 33%,#fcdd09 33% 66%,#da121a 66%)"></div>
              <div style="height:34px;background:#1e3a8a;margin-top:12px"></div>
              <div style="padding:16px;display:flex;gap:16px;align-items:center">
                <div style="text-align:center;background:#fff;padding:8px;border-radius:12px;border:2px solid #1e3a8a">
                  <img src="/qr.png?d=${encodeURIComponent(verifyUrl)}" style="width:110px;height:110px;display:block">
                  <small style="font-weight:800;color:#1e3a8a;font-size:10px">SCAN TO VERIFY</small>
                </div>
                <div style="flex:1;font-size:12.5px;line-height:1.55">
                  <p style="margin:0 0 6px">This card certifies active fellowship at <b>Ethiopia Misgana Evangelical Church — Yaye Local Church</b>.</p>
                  <p style="margin:0 0 8px">ይህ መታወቂያ የያዬ አጥቢያ ምስጋና ቤተክርስቲያን ንብረት ነው። ከተገኘ እባክዎ ለቤተክርስቲያኑ ጽ/ቤት ይመልሱ።</p>
                  <div style="font-size:11.5px"><b>Emergency:</b> ${esc(m.emergency_name || '-')} (${esc(m.emergency_phone || '-')})</div>
                  <div style="margin-top:16px;font-weight:800">Chairperson Signature: ___________________</div>
                </div>
              </div>
              <div style="background:#0f172a;color:#e2e8f0;padding:8px 16px;font-size:11px;font-weight:700;display:flex;justify-content:space-between">
                <span>${esc(m.member_code)}</span><span>Yaye Local Church · Ethiopia</span>
              </div>
            </div>
          </div>`;
        res.send(renderLayout(req, { title: 'Member ID ' + m.member_code, body }));
    });

    // ---- 4 PRINTABLE OFFICIAL CERTIFICATES (Baptism, Marriage, Child Dedication, Transfer Letter) ----
    app.get('/certificate/:type/:id', requireRoles(['secretary', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const m = await qOne('SELECT * FROM members WHERE id=$1', [parseInt(req.params.id, 10) || 0]);
        if (!m) return res.status(404).send('Member not found');
        const map = {
            baptism: { titleAm: 'የውኃ ጥምቀት የምስክር ወረቀት', titleEn: 'CERTIFICATE OF WATER BAPTISM', verse: '«እንግዲህ ሂዱና አሕዛብን ሁሉ በአብ በወልድና በመንፈስ ቅዱስ ስም እያጠመቃችኋቸው ደቀ መዛሙርት አድርጓቸው።» — ማቴዎስ 28:19', desc: `This certifies that <b>${esc(m.full_name)}</b> publicly confessed Jesus Christ as Lord and Savior and was baptized in water in accordance with the Gospel at Ethiopia Misgana Evangelical Church — Yaye Local Church.` },
            marriage: { titleAm: 'የቅዱስ ጋብቻ ቡራኬ ምስክር ወረቀት', titleEn: 'CERTIFICATE OF HOLY MATRIMONY', verse: '«እግዚአብሔር ያጣመረውን እንግዲህ ሰው አይለየው።» — ማርቆስ 10:9', desc: `This certifies that <b>${esc(m.full_name)}</b> entered into the covenant of Holy Matrimony with Christian blessing before God and the congregation of Ethiopia Misgana Evangelical Church — Yaye Local Church.` },
            dedication: { titleAm: 'የሕፃን ማቅረቢያ ምስክር ወረቀት', titleEn: 'CERTIFICATE OF CHILD DEDICATION', verse: '«ሕፃናትን ተዉአቸው፥ ወደ እኔም ይመጡ ዘንድ አትከልክሉአቸው።» — ማቴዎስ 19:14', desc: `This certifies that the child of <b>${esc(m.full_name)}</b> was lovingly dedicated to Almighty God before the congregation of Ethiopia Misgana Evangelical Church — Yaye Local Church.` },
            transfer: { titleAm: 'የአባልነት ሽኝትና ድጋፍ ደብዳቤ', titleEn: 'OFFICIAL MEMBER TRANSFER & RECOMMENDATION LETTER', verse: '«በጌታ እንደሚገባ ለቅዱሳን በፍቅር ተቀበሉአት።» — ሮሜ 16:2', desc: `We hereby confirm that <b>${esc(m.full_name)}</b> (Member ID: <b>${esc(m.member_code)}</b>, Ministry: <b>${esc(m.ministry)}</b>) has been a faithful member in good standing at Ethiopia Misgana Evangelical Church — Yaye Local Church, and we warmly commend them to your Christian fellowship.` }
        };
        const cfg = map[req.params.type] || map.baptism;
        const body = `
          <div class="card" style="max-width:780px;margin:20px auto;padding:34px;border:8px double #b45309;background:#fffef8;color:#0f172a;text-align:center">
            <img src="/public/logo.png" style="width:96px;height:96px;border-radius:50%;border:3px solid #f59e0b;margin-bottom:8px">
            <div style="font-size:19px;font-weight:900;color:#1e3a8a">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ</div>
            <div style="font-size:13px;font-weight:800;color:#b45309;letter-spacing:1.5px">ETHIOPIA MISGANA EVANGELICAL CHURCH — YAYE LOCAL CHURCH</div>
            <hr style="border:0;height:3px;background:linear-gradient(90deg,#1e3a8a,#f59e0b,#dc2626);margin:16px 0">
            <h1 style="margin:6px 0;color:#991b1b;font-size:26px">${cfg.titleAm}</h1>
            <h2 style="margin:0 0 16px;color:#1e3a8a;-webkit-text-fill-color:#1e3a8a;background:none;font-size:19px;letter-spacing:1px">${cfg.titleEn}</h2>
            <p style="font-style:italic;color:#475569;font-size:13.5px;margin:0 auto 18px;max-width:600px">${cfg.verse}</p>
            <p style="font-size:15.5px;line-height:1.8;max-width:640px;margin:0 auto 22px">${cfg.desc}</p>
            <div style="font-size:13.5px;font-weight:800;color:#1e3a8a;margin-bottom:36px">Issued Date: ${esc(formatEthiopianDate('am'))} (${addisNowIso()} G.C.) · Ref: ${esc(m.member_code)}</div>
            <div style="display:flex;justify-content:space-around;flex-wrap:wrap;gap:20px;font-weight:800;font-size:13.5px;margin-top:30px">
              <div>_________________________<br>Church Chairperson / ሰብሳቢ</div>
              <div>_________________________<br>Church Secretary / ጸሐፊ</div>
            </div>
            <div class="no-print" style="margin-top:24px">
              <button class="btn gold" onclick="window.print()">🖨️ Print / Save PDF Certificate</button>
              <a class="btn gray" href="/secretary?lang=${lang}">← Back</a>
            </div>
          </div>`;
        res.send(renderLayout(req, { title: cfg.titleEn, body }));
    });

    // =========================================================================
    // #8 ELDERS CONFIDENTIAL DASHBOARD (Elders & Chairperson)
    // =========================================================================
    app.get('/elders', requireRoles(['elders', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const [reqs, suggs] = await Promise.all([
            q('SELECT * FROM elder_requests ORDER BY id DESC LIMIT 100'),
            q('SELECT * FROM suggestions ORDER BY id DESC LIMIT 40')
        ]);
        const newCnt = reqs.filter(r => r.status === 'new').length;
        const doneCnt = reqs.filter(r => r.status === 'completed').length;

        const body = `
          <div class="kpi-grid">
            <div class="kpi k-purple"><div class="lbl">Total Requests</div><div class="val">${reqs.length}</div><div class="sub">Confidential pastoral care</div></div>
            <div class="kpi k-red"><div class="lbl">New / Pending</div><div class="val">${newCnt}</div><div class="sub">Needs elder assignment</div></div>
            <div class="kpi k-green"><div class="lbl">Completed / Visited</div><div class="val">${doneCnt}</div><div class="sub">Follow-ups closed</div></div>
            <div class="kpi k-blue"><div class="lbl">Church Suggestions</div><div class="val">${suggs.length}</div><div class="sub">Member feedback</div></div>
          </div>

          <div class="card">
            <div class="section-head">
              <h2>🙏 ${esc(t(lang, 'd8Title'))} — Confidential Elders Council</h2>
              <a class="btn sm gold" href="/elders-request?lang=${lang}">➕ Public Request Form</a>
            </div>
            <div class="tabs no-print">
              <button class="tab-btn on" data-tbtn="el" onclick="openTab('el','elReqs',this)">🙏 Pastoral Care Requests (${reqs.length})</button>
              <button class="tab-btn" data-tbtn="el" onclick="openTab('el','elSugg',this)">💬 Suggestions Inbox (${suggs.length})</button>
            </div>

            <div id="elReqs" class="tab-pane on" data-tgrp="el">
              ${reqs.map(r => `<div style="padding:14px;border-radius:16px;border:1.5px solid #cbd5e1;border-left:6px solid ${r.status === 'completed' ? '#059669' : (r.status === 'in_progress' ? '#2563eb' : '#9333ea')};margin-bottom:12px">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
                  <b>${esc(r.ref_code)} · ${esc(r.requester_name)} (${esc(r.phone)})</b>
                  <span class="badge ${r.status === 'completed' ? 'b-ok' : (r.status === 'in_progress' ? 'b-info' : 'b-purp')}">${esc(r.status.toUpperCase())}</span>
                </div>
                <div style="font-size:13px;color:var(--accent);font-weight:800;margin:4px 0">${esc(r.request_type)} · Preferred: ${esc(r.preferred_date || 'Any')} · Address: ${esc(r.address || '-')}</div>
                <p style="margin:6px 0 10px;white-space:pre-wrap">${esc(r.details)}</p>
                <form method="POST" action="/elders/update/${r.id}?lang=${lang}" class="grid3" style="align-items:end">
                  <div><label class="f">Assigned Elder / የተመደበ ሽማግሌ</label><input type="text" name="assigned_elder" value="${esc(r.assigned_elder || '')}" placeholder="Elder name"></div>
                  <div><label class="f">Status</label><select name="status"><option value="new"${r.status === 'new' ? ' selected' : ''}>New</option><option value="in_progress"${r.status === 'in_progress' ? ' selected' : ''}>In Progress / Scheduled</option><option value="completed"${r.status === 'completed' ? ' selected' : ''}>Completed / Visited</option></select></div>
                  <div><label class="f">Pastoral Follow-up Note</label><input type="text" name="pastoral_notes" value="${esc(r.pastoral_notes || '')}" placeholder="Prayer / visit outcome"></div>
                  <div style="grid-column:1/-1"><button type="submit" class="btn sm purple">💾 Update Case</button></div>
                </form>
              </div>`).join('') || '<p>No pastoral requests yet.</p>'}
            </div>

            <div id="elSugg" class="tab-pane" data-tgrp="el">
              ${suggs.map(s => `<div style="padding:12px;border-radius:14px;border:1.5px solid #cbd5e1;margin-bottom:10px">
                <b>💬 ${esc(s.sender_name)}</b> <span class="badge b-info">${esc(s.category)}</span>
                <p style="margin:6px 0;white-space:pre-wrap">${esc(s.message)}</p>
                ${s.leader_reply ? `<small style="color:#059669;font-weight:800">Reply: ${esc(s.leader_reply)}</small>` : ''}
              </div>`).join('') || '<p>No suggestions yet.</p>'}
            </div>
          </div>`;

        res.send(renderLayout(req, { title: t(lang, 'd8Title'), body, msg: req.query.msg || '' }));
    });

    app.post('/elders/update/:id', requireRoles(['elders', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        const b = req.body || {};
        await ready;
        const st = ['new', 'in_progress', 'completed'].includes(b.status) ? b.status : 'in_progress';
        await pool.query(
            `UPDATE elder_requests SET assigned_elder=$1, status=$2, pastoral_notes=$3 WHERE id=$4`,
            [xss(String(b.assigned_elder || '').slice(0, 80)), st, xss(String(b.pastoral_notes || '').slice(0, 500)), parseInt(req.params.id, 10) || 0]
        );
        logActivity(req.session.staff.role, req.session.staff.full_name, 'ELDER_CASE_UPDATE', `Case #${req.params.id} -> ${st}`, req);
        res.redirect(`/elders?lang=${lang}&msg=${encodeURIComponent('Pastoral request updated!')}`);
    });

    app.post('/suggestions/reply/:id', requireRoles(['chairperson', 'elders']), async (req, res) => {
        const lang = getLang(req);
        await ready;
        await pool.query(`UPDATE suggestions SET status='resolved', leader_reply=$1 WHERE id=$2`,
            [xss(String((req.body && req.body.leader_reply) || '').slice(0, 500)), parseInt(req.params.id, 10) || 0]);
        res.redirect(`/chairperson?lang=${lang}&msg=${encodeURIComponent('Suggestion marked resolved!')}`);
    });
};
