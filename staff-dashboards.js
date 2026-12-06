/**
 * staff-dashboards.js — Complete Working Dashboards for all 6 Leadership Roles:
 *  #1 /chairperson (Executive Overview, Password Management, Bank Accounts, Logs, Charts)
 *  #2 /secretary   (Member Directory, Digital ID Cards, Announcements, Suggestions, Excel Export)
 *  #3 /treasurer   (Tithes & Offerings Income/Expense Ledger, Special Gifts Approval, Finance Charts, CSV)
 *  #4 /auditor     (Independent Financial Audit & Verification, Discrepancy Notes)
 *  #5 /deacon      (Sunday & Weekly Offering Count Records, Cash + Digital Tally)
 *  #8 /elders      (Pastoral Care, Prayer Requests Assignment & Follow-Up)
 */
const bcrypt = require('bcryptjs');
const xss = require('xss');
const { esc, money, getLang, renderLayout } = require('./ui-theme');

module.exports = function mountStaffDashboards(app, ctx) {
    const { q, qOne, ready, upload, saveFileToDb, logActivity, requireRole } = ctx;

    const dashNav = (activeRole, lang) => {
        const links = [
            ['chairperson', '👑 Chairperson', `/chairperson?lang=${lang}`],
            ['secretary', '📝 Secretary', `/secretary?lang=${lang}`],
            ['treasurer', '💰 Treasurer', `/treasurer?lang=${lang}`],
            ['auditor', '🔍 Auditor', `/auditor?lang=${lang}`],
            ['deacon', '🧺 Deacon', `/deacon?lang=${lang}`],
            ['elders', '🙏 Elders', `/elders?lang=${lang}`]
        ];
        return `
          <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;align-items:center;">
            ${links.map(([r, lbl, href]) => `
              <a href="${href}" class="yaye-pill ${r === activeRole ? 'yaye-pill-gold' : 'yaye-pill-blue'}" style="text-decoration:none;">${lbl}</a>
            `).join('')}
            <a href="/logout?lang=${lang}" class="yaye-pill yaye-pill-red" style="text-decoration:none;margin-left:auto;">🚪 Logout</a>
          </div>
        `;
    };

    // =========================================================================
    // #1 CHAIRPERSON DASHBOARD (/chairperson)
    // =========================================================================
    app.get('/chairperson', requireRole('chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const mCount = (await qOne('SELECT COUNT(*)::int AS c FROM members'))?.c || 0;
        const inc = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Income'"))?.s || 0);
        const exp = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Expense'"))?.s || 0);
        const giftsPending = (await qOne("SELECT COUNT(*)::int AS c FROM special_gifts WHERE status='Pending'"))?.c || 0;
        const openPrayers = (await qOne("SELECT COUNT(*)::int AS c FROM elders_requests WHERE status='Open'"))?.c || 0;
        const banks = await q('SELECT * FROM bank_accounts ORDER BY id ASC');
        const logs = await q('SELECT * FROM activity_logs ORDER BY id DESC LIMIT 15');

        const body = `
          ${dashNav('chairperson', lang)}
          <div class="yaye-stats-row">
            <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${mCount}">${mCount}</div><div class="yaye-stat-lbl">ጠቅላላ አባላት</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(inc - exp)}</div><div class="yaye-stat-lbl">የተጣራ ቀሪ ሂሳብ (ETB)</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${giftsPending}">${giftsPending}</div><div class="yaye-stat-lbl">ያልጸደቁ ልዩ ስጦታዎች</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val" data-count="${openPrayers}">${openPrayers}</div><div class="yaye-stat-lbl">ክፍት የጸሎት ጥያቄዎች</div></div>
          </div>

          <div class="card">
            <h2 style="margin-top:0;">👑 የቤተክርስቲያን ሊቀመንበር ዳሽቦርድ (Executive Overview)</h2>
            <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
              <a href="/export/members.csv" class="yaye-pill yaye-pill-green" style="text-decoration:none;">📥 የአባላት ዝርዝር (Excel/CSV)</a>
              <a href="/export/finance.csv" class="yaye-pill yaye-pill-blue" style="text-decoration:none;">📥 የሂሳብ መዝገብ (Excel/CSV)</a>
              <a href="/certificate" class="yaye-pill yaye-pill-gold" style="text-decoration:none;">📜 ሰርተፊኬት አዘጋጅ</a>
            </div>
            <canvas id="chairFinanceChart" height="110"></canvas>
            <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
            <script>
              new Chart(document.getElementById('chairFinanceChart'), {
                type: 'bar',
                data: {
                  labels: ['ጠቅላላ ገቢ (Income)', 'ጠቅላላ ወጪ (Expense)', 'ቀሪ ሂሳብ (Net Balance)'],
                  datasets: [{
                    label: 'ETB',
                    data: [${inc}, ${exp}, ${inc - exp}],
                    backgroundColor: ['#15803d', '#dc2626', '#1e3a8a'],
                    borderRadius: 8
                  }]
                }
              });
            </script>
          </div>

          <div class="card">
            <h3 style="margin-top:0;">🏦 የቤተክርስቲያን የባንክና ቴሌብር አካውንቶች</h3>
            <form method="POST" action="/chairperson/add-bank?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;">
              <input name="bank_name" placeholder="ባንክ (ለምሳሌ CBE / Telebirr)" required />
              <input name="account_name" placeholder="የአካውንት ስም (Yaye Local Church)" required />
              <input name="account_number" placeholder="አካውንት ቁጥር" required />
              <button type="submit" class="btn-primary">+ አካውንት ጨምር</button>
            </form>
            <table>
              <tr><th>ባንክ</th><th>ስም</th><th>ቁጥር</th><th>እርምጃ</th></tr>
              ${banks.map(b => `
                <tr>
                  <td>${esc(b.bank_name)}</td>
                  <td>${esc(b.account_name)}</td>
                  <td><code>${esc(b.account_number)}</code></td>
                  <td>
                    <form method="POST" action="/chairperson/delete-bank/${b.id}?lang=${lang}" style="margin:0;">
                      <button type="submit" style="background:#dc2626;color:#fff;border:none;padding:4px 10px;border-radius:6px;cursor:pointer;">አጥፋ</button>
                    </form>
                  </td>
                </tr>`).join('')}
            </table>
          </div>

          <div class="card">
            <h3 style="margin-top:0;">🔐 የመሪዎች ፓስወርድ መቀየሪያ (Reset Staff Password)</h3>
            <form method="POST" action="/chairperson/reset-password?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;">
              <select name="target_role">
                <option value="chairperson">Chairperson (ሊቀመንበር)</option>
                <option value="secretary">Secretary (ጸሐፊ)</option>
                <option value="treasurer">Treasurer (ገንዘብ ያዥ)</option>
                <option value="auditor">Auditor (ኦዲተር)</option>
                <option value="deacon">Deacon (ዲያቆን)</option>
                <option value="elders">Elders (ሽማግሌዎች)</option>
              </select>
              <input name="new_username" placeholder="አዲስ Username (Optional)" />
              <input type="password" name="new_password" placeholder="አዲስ ፓስወርድ *" required />
              <button type="submit" class="btn-success">ፓስወርድ ቀይር</button>
            </form>
          </div>

          <div class="card">
            <h3 style="margin-top:0;">📋 የቅርብ ጊዜ እንቅስቃሴዎች (Activity Audit Logs)</h3>
            <table>
              <tr><th>መሪ</th><th>ተግባር</th><th>ዝርዝር</th></tr>
              ${logs.map(l => `<tr><td>${esc(l.actor_name)}</td><td><span class="yaye-pill yaye-pill-blue">${esc(l.action)}</span></td><td>${esc(l.details)}</td></tr>`).join('')}
            </table>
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
            if (uname) {
                await q('UPDATE staff_users SET password_hash=$1, username=$2, updated_at=NOW() WHERE role=$3', [hash, uname, role]);
            } else {
                await q('UPDATE staff_users SET password_hash=$1, updated_at=NOW() WHERE role=$2', [hash, role]);
            }
            await logActivity(req, 'RESET_PASSWORD', `Updated credentials for ${role}`);
        }
        res.redirect(`/chairperson?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #2 SECRETARY DASHBOARD (/secretary)
    // =========================================================================
    app.get('/secretary', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const members = await q('SELECT * FROM members ORDER BY id DESC LIMIT 100');
        const announcements = await q('SELECT * FROM announcements ORDER BY id DESC LIMIT 20');
        const suggestions = await q('SELECT * FROM suggestions ORDER BY id DESC LIMIT 20');

        const body = `
          ${dashNav('secretary', lang)}
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <h2 style="margin:0;">📝 የቤተክርስቲያን ጸሐፊ ዳሽቦርድ (Secretary Portal)</h2>
              <a href="/export/members.csv" class="yaye-pill yaye-pill-green" style="text-decoration:none;">📥 የአባላት Excel/CSV አውርድ</a>
            </div>
          </div>

          <div class="card">
            <h3 style="margin-top:0;">📢 አዲስ ማስታወቂያ ወይም ፕሮግራም ልቀቅ</h3>
            <form method="POST" action="/secretary/announcement?lang=${lang}">
              <input name="title" placeholder="የማስታወቂያው ርዕስ *" required />
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <select name="category">
                  <option value="ዋና ማስታወቂያ">ዋና ማስታወቂያ</option>
                  <option value="የአምልኮ ፕሮግራም">የአምልኮ ፕሮግራም</option>
                  <option value="ኮንፈረንስ / ጉባኤ">ኮንፈረንስ / ጉባኤ</option>
                  <option value="የወጣቶችና መዘምራን">የወጣቶችና መዘምራን</option>
                </select>
                <input name="event_date" placeholder="ቀን (ለምሳሌ እሁድ ታኅሣሥ 4)" />
              </div>
              <textarea name="body" rows="3" placeholder="የማስታወቂያው ዝርዝር መልዕክት *" required></textarea>
              <button type="submit" class="btn-primary">ማስታወቂያውን ልቀቅ</button>
            </form>
            <table>
              <tr><th>ርዕስ</th><th>ዘርፍ</th><th>ቀን</th><th>እርምጃ</th></tr>
              ${announcements.map(a => `
                <tr>
                  <td>${esc(a.title)}</td>
                  <td>${esc(a.category)}</td>
                  <td>${esc(a.event_date || '-')}</td>
                  <td>
                    <form method="POST" action="/secretary/delete-announcement/${a.id}?lang=${lang}" style="margin:0;">
                      <button type="submit" style="background:#dc2626;color:#fff;border:none;padding:4px 10px;border-radius:6px;cursor:pointer;">አጥፋ</button>
                    </form>
                  </td>
                </tr>`).join('')}
            </table>
          </div>

          <div class="card">
            <h3 style="margin-top:0;">🪪 የተመዘገቡ አባላት ዝርዝር (${members.length})</h3>
            <table>
              <tr><th>መለያ</th><th>ሙሉ ስም</th><th>ስልክ</th><th>አገልግሎት</th><th>ህብረት</th><th>መታወቂያ</th></tr>
              ${members.map(m => `
                <tr>
                  <td><code>${esc(m.member_code)}</code></td>
                  <td><strong>${esc(m.full_name)}</strong></td>
                  <td>${esc(m.phone)}</td>
                  <td>${esc(m.ministry)}</td>
                  <td>${esc(m.cell_group)}</td>
                  <td><a href="/member-card/${encodeURIComponent(m.member_code)}" class="yaye-pill yaye-pill-blue" style="text-decoration:none;">🪪 ID Card</a></td>
                </tr>`).join('')}
            </table>
          </div>

          <div class="card">
            <h3 style="margin-top:0;">💬 የምዕመናን አስተያየቶች (Suggestion Box)</h3>
            <table>
              <tr><th>ላኪ</th><th>ዘርፍ</th><th>መልዕክት</th></tr>
              ${suggestions.map(s => `<tr><td>${esc(s.sender_name)}</td><td>${esc(s.category)}</td><td>${esc(s.message)}</td></tr>`).join('')}
            </table>
          </div>
        `;
        res.send(renderLayout(req, { title: 'Secretary Dashboard', body }));
    });

    app.post('/secretary/announcement', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('INSERT INTO announcements (title, category, event_date, body, created_by) VALUES ($1,$2,$3,$4,$5)', [
            xss(req.body.title || ''), xss(req.body.category || 'General'), xss(req.body.event_date || ''), xss(req.body.body || ''), req.session.user.full_name
        ]);
        await logActivity(req, 'POST_ANNOUNCEMENT', req.body.title);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });

    app.post('/secretary/delete-announcement/:id', requireRole('secretary', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('DELETE FROM announcements WHERE id=$1', [req.params.id]);
        res.redirect(`/secretary?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #3 TREASURER DASHBOARD (/treasurer)
    // =========================================================================
    app.get('/treasurer', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const records = await q('SELECT * FROM finance_records ORDER BY id DESC LIMIT 60');
        const gifts = await q('SELECT * FROM special_gifts ORDER BY id DESC LIMIT 30');
        const inc = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Income'"))?.s || 0);
        const exp = Number((await qOne("SELECT COALESCE(SUM(amount),0) AS s FROM finance_records WHERE tx_type='Expense'"))?.s || 0);

        const body = `
          ${dashNav('treasurer', lang)}
          <div class="yaye-stats-row">
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(inc)}</div><div class="yaye-stat-lbl">ጠቅላላ ገቢ (ETB)</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(exp)}</div><div class="yaye-stat-lbl">ጠቅላላ ወጪ (ETB)</div></div>
            <div class="yaye-stat-card"><div class="yaye-stat-val">${money(inc - exp)}</div><div class="yaye-stat-lbl">ቀሪ ሂሳብ (ETB)</div></div>
          </div>

          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <h2 style="margin:0;">💰 የገንዘብ ያዥ ዳሽቦርድ (Treasury & Ledger)</h2>
              <a href="/export/finance.csv" class="yaye-pill yaye-pill-green" style="text-decoration:none;">📥 የሂሳብ Excel/CSV አውርድ</a>
            </div>
            <form method="POST" action="/treasurer/record?lang=${lang}" style="margin-top:16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;">
              <select name="tx_type">
                <option value="Income">ገቢ (Income)</option>
                <option value="Expense">ወጪ (Expense)</option>
              </select>
              <input name="category" placeholder="ምድብ (አስራት / መባ / ደመወዝ / ወጪ) *" required />
              <input type="number" step="0.01" name="amount" placeholder="መጠን (ETB) *" required />
              <input name="payer_or_payee" placeholder="ከፋይ ወይም ተቀባይ ስም" />
              <input name="reference_no" placeholder="ደረሰኝ / ባንክ Ref" />
              <button type="submit" class="btn-success">+ መዝግብ</button>
            </form>
          </div>

          <div class="card">
            <h3 style="margin-top:0;">🎁 በኦንላይን የተላኩ ልዩ ስጦታዎች (Special Gifts)</h3>
            <table>
              <tr><th>ሰጪ</th><th>ዓላማ</th><th>መጠን</th><th>Ref</th><th>ሁኔታ</th><th>እርምጃ</th></tr>
              ${gifts.map(g => `
                <tr>
                  <td>${esc(g.donor_name)}</td>
                  <td>${esc(g.purpose)}</td>
                  <td><strong>${money(g.amount)}</strong></td>
                  <td>${esc(g.transaction_ref || '-')}</td>
                  <td><span class="yaye-pill ${g.status === 'Approved' ? 'yaye-pill-green' : 'yaye-pill-gold'}">${esc(g.status)}</span></td>
                  <td>
                    ${g.status !== 'Approved' ? `
                      <form method="POST" action="/treasurer/approve-gift/${g.id}?lang=${lang}" style="margin:0;">
                        <button type="submit" class="btn-primary" style="padding:4px 10px;font-size:0.78rem;">✓ አጽድቅና ወደ ገቢ አስገባ</button>
                      </form>` : '✓ ጸድቋል'}
                  </td>
                </tr>`).join('')}
            </table>
          </div>

          <div class="card">
            <h3 style="margin-top:0;">📒 የገቢና ወጪ መዝገብ</h3>
            <table>
              <tr><th>ቀን</th><th>ዓይነት</th><th>ምድብ</th><th>መጠን</th><th>ስም</th><th>ኦዲት</th></tr>
              ${records.map(r => `
                <tr>
                  <td>${esc(String(r.tx_date || '').slice(0, 10))}</td>
                  <td><span class="yaye-pill ${r.tx_type === 'Income' ? 'yaye-pill-green' : 'yaye-pill-red'}">${esc(r.tx_type)}</span></td>
                  <td>${esc(r.category)}</td>
                  <td><strong>${money(r.amount)}</strong></td>
                  <td>${esc(r.payer_or_payee || '-')}</td>
                  <td>${r.verified_by_auditor ? '<span class="yaye-pill yaye-pill-green">✓ Verified</span>' : '<span class="yaye-pill yaye-pill-gold">Pending</span>'}</td>
                </tr>`).join('')}
            </table>
          </div>
        `;
        res.send(renderLayout(req, { title: 'Treasurer Dashboard', body }));
    });

    app.post('/treasurer/record', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        const txType = req.body.tx_type === 'Expense' ? 'Expense' : 'Income';
        const amount = parseFloat(req.body.amount) || 0;
        await q(
            'INSERT INTO finance_records (tx_type, category, amount, payer_or_payee, reference_no, recorded_by) VALUES ($1,$2,$3,$4,$5,$6)',
            [txType, xss(req.body.category || ''), amount, xss(req.body.payer_or_payee || ''), xss(req.body.reference_no || ''), req.session.user.full_name]
        );
        await logActivity(req, 'FINANCE_RECORD', `${txType}: ${amount} ETB`);
        res.redirect(`/treasurer?saved=1&lang=${lang}`);
    });

    app.post('/treasurer/approve-gift/:id', requireRole('treasurer', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        const gift = await qOne('SELECT * FROM special_gifts WHERE id=$1', [req.params.id]);
        if (gift && gift.status !== 'Approved') {
            await q("UPDATE special_gifts SET status='Approved' WHERE id=$1", [gift.id]);
            await q(
                "INSERT INTO finance_records (tx_type, category, amount, payer_or_payee, reference_no, recorded_by) VALUES ('Income',$1,$2,$3,$4,$5)",
                [gift.purpose, gift.amount, gift.donor_name, gift.transaction_ref, req.session.user.full_name]
            );
            await logActivity(req, 'APPROVE_GIFT', `Approved gift #${gift.id} (${gift.amount} ETB)`);
        }
        res.redirect(`/treasurer?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #4 AUDITOR DASHBOARD (/auditor)
    // =========================================================================
    app.get('/auditor', requireRole('auditor', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const records = await q('SELECT * FROM finance_records ORDER BY id DESC LIMIT 80');
        const offerings = await q('SELECT * FROM deacon_offerings ORDER BY id DESC LIMIT 30');

        const body = `
          ${dashNav('auditor', lang)}
          <div class="card">
            <h2 style="margin-top:0;">🔍 የውስጥ ኦዲተር ዳሽቦርድ (Independent Audit & Verification)</h2>
            <p>እያንዳንዱን የገንዘብ እንቅስቃሴ ደረሰኝ አረጋግጠው <strong>Verify</strong> ይበሉ።</p>
            <table>
              <tr><th>ቀን</th><th>ዓይነት</th><th>ምድብ</th><th>መጠን</th><th>Ref</th><th>ሁኔታ</th><th>እርምጃ</th></tr>
              ${records.map(r => `
                <tr>
                  <td>${esc(String(r.tx_date || '').slice(0, 10))}</td>
                  <td>${esc(r.tx_type)}</td>
                  <td>${esc(r.category)}</td>
                  <td><strong>${money(r.amount)}</strong></td>
                  <td>${esc(r.reference_no || '-')}</td>
                  <td>${r.verified_by_auditor ? '<span class="yaye-pill yaye-pill-green">✓ Verified</span>' : '<span class="yaye-pill yaye-pill-gold">Unverified</span>'}</td>
                  <td>
                    ${!r.verified_by_auditor ? `
                      <form method="POST" action="/auditor/verify/${r.id}?lang=${lang}" style="margin:0;">
                        <button type="submit" class="btn-success" style="padding:4px 10px;font-size:0.78rem;">✓ Verify</button>
                      </form>` : '✓ ተረጋግጧል'}
                  </td>
                </tr>`).join('')}
            </table>
          </div>

          <div class="card">
            <h3 style="margin-top:0;">🧺 በዲያቆናት የተቆጠሩ የሳምንት መባዎች (Audit Cross-Check)</h3>
            <table>
              <tr><th>ቀን</th><th>ፕሮግራም</th><th>ጥሬ ገንዘብ (Cash)</th><th>ዲጂታል</th><th>ጠቅላላ</th><th>ቆጣሪዎች</th></tr>
              ${offerings.map(o => `
                <tr>
                  <td>${esc(String(o.service_date || '').slice(0, 10))}</td>
                  <td>${esc(o.service_type)}</td>
                  <td>${money(o.cash_amount)}</td>
                  <td>${money(o.digital_amount)}</td>
                  <td><strong>${money(Number(o.cash_amount) + Number(o.digital_amount))}</strong></td>
                  <td>${esc(o.counted_by)}</td>
                </tr>`).join('')}
            </table>
          </div>
        `;
        res.send(renderLayout(req, { title: 'Auditor Dashboard', body }));
    });

    app.post('/auditor/verify/:id', requireRole('auditor', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE finance_records SET verified_by_auditor=TRUE WHERE id=$1', [req.params.id]);
        await logActivity(req, 'AUDIT_VERIFY', `Verified finance record #${req.params.id}`);
        res.redirect(`/auditor?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #5 DEACON DASHBOARD (/deacon)
    // =========================================================================
    app.get('/deacon', requireRole('deacon', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const offerings = await q('SELECT * FROM deacon_offerings ORDER BY id DESC LIMIT 40');

        const body = `
          ${dashNav('deacon', lang)}
          <div class="card">
            <h2 style="margin-top:0;">🧺 የዲያቆናት ዳሽቦርድ (Sunday & Service Offering Counter)</h2>
            <form method="POST" action="/deacon/offering?lang=${lang}" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px;">
              <select name="service_type">
                <option value="እሁድ ጠዋት ዋና አምልኮ">እሁድ ጠዋት ዋና አምልኮ</option>
                <option value="ረቡዕ ማታ የጸሎት ፕሮግራም">ረቡዕ ማታ የጸሎት ፕሮግራም</option>
                <option value="ልዩ ኮንፈረንስ / ጉባኤ">ልዩ ኮንፈረንስ / ጉባኤ</option>
              </select>
              <input type="number" step="0.01" name="cash_amount" placeholder="ጥሬ ገንዘብ / Cash (ETB) *" required />
              <input type="number" step="0.01" name="digital_amount" placeholder="ባንክ/ቴሌብር (ETB)" value="0" />
              <input name="counted_by" placeholder="የቆጠሩት ዲያቆናት ስም *" required />
              <input name="witnesses" placeholder="ምስክሮች" />
              <button type="submit" class="btn-success">+ መባውን መዝግብ</button>
            </form>
          </div>

          <div class="card">
            <h3 style="margin-top:0;">📊 የተመዘገቡ የመባ ቆጠራዎች</h3>
            <table>
              <tr><th>ቀን</th><th>ፕሮግራም</th><th>ጥሬ ገንዘብ</th><th>ዲጂታል</th><th>ጠቅላላ ድምር</th><th>ቆጣሪዎች</th></tr>
              ${offerings.map(o => `
                <tr>
                  <td>${esc(String(o.service_date || '').slice(0, 10))}</td>
                  <td>${esc(o.service_type)}</td>
                  <td>${money(o.cash_amount)}</td>
                  <td>${money(o.digital_amount)}</td>
                  <td><strong>${money(Number(o.cash_amount) + Number(o.digital_amount))}</strong></td>
                  <td>${esc(o.counted_by)}</td>
                </tr>`).join('')}
            </table>
          </div>
        `;
        res.send(renderLayout(req, { title: 'Deacon Dashboard', body }));
    });

    app.post('/deacon/offering', requireRole('deacon', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        const cash = parseFloat(req.body.cash_amount) || 0;
        const digital = parseFloat(req.body.digital_amount) || 0;
        await q(
            'INSERT INTO deacon_offerings (service_type, cash_amount, digital_amount, counted_by, witnesses) VALUES ($1,$2,$3,$4,$5)',
            [xss(req.body.service_type || ''), cash, digital, xss(req.body.counted_by || ''), xss(req.body.witnesses || '')]
        );
        await logActivity(req, 'DEACON_OFFERING', `Counted offering: ${cash + digital} ETB`);
        res.redirect(`/deacon?saved=1&lang=${lang}`);
    });

    // =========================================================================
    // #8 ELDERS DASHBOARD (/elders)
    // =========================================================================
    app.get('/elders', requireRole('elders', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const requests = await q('SELECT * FROM elders_requests ORDER BY id DESC LIMIT 50');

        const body = `
          ${dashNav('elders', lang)}
          <div class="card">
            <h2 style="margin-top:0;">🙏 የቤተክርስቲያን ሽማግሌዎች ዳሽቦርድ (Pastoral Care & Prayer)</h2>
            <table>
              <tr><th>ጠያቂ</th><th>ስልክ</th><th>ዓይነት</th><th>ዝርዝር</th><th>ሁኔታ</th><th>እርምጃ</th></tr>
              ${requests.map(r => `
                <tr>
                  <td><strong>${esc(r.requester_name)}</strong></td>
                  <td>${esc(r.phone || '-')}</td>
                  <td>${esc(r.request_type)}</td>
                  <td>${esc(r.details)}</td>
                  <td><span class="yaye-pill ${r.status === 'Completed' ? 'yaye-pill-green' : 'yaye-pill-gold'}">${esc(r.status)}</span></td>
                  <td>
                    <form method="POST" action="/elders/update/${r.id}?lang=${lang}" style="display:flex;gap:4px;margin:0;">
                      <select name="status" style="margin:0;padding:4px;">
                        <option value="Open" ${r.status === 'Open' ? 'selected' : ''}>Open</option>
                        <option value="In Progress" ${r.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                        <option value="Completed" ${r.status === 'Completed' ? 'selected' : ''}>Completed</option>
                      </select>
                      <button type="submit" class="btn-primary" style="padding:4px 10px;">Save</button>
                    </form>
                  </td>
                </tr>`).join('')}
            </table>
          </div>
        `;
        res.send(renderLayout(req, { title: 'Elders Dashboard', body }));
    });

    app.post('/elders/update/:id', requireRole('elders', 'chairperson'), async (req, res) => {
        const lang = getLang(req);
        await q('UPDATE elders_requests SET status=$1 WHERE id=$2', [xss(req.body.status || 'Open'), req.params.id]);
        await logActivity(req, 'ELDERS_UPDATE', `Updated request #${req.params.id} to ${req.body.status}`);
        res.redirect(`/elders?saved=1&lang=${lang}`);
    });
};
