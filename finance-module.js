/**
 * finance-module.js — Financial & Deacon Service Dashboards
 *  #3 Treasurer Dashboard (/treasurer) — Cashbook, Verify Deacon Handovers, Approve Special Gifts, Bank Accounts, Receipts, CSV/PDF
 *  #4 Auditor Dashboard (/auditor) — Full Read-Only Audit Transparency, Discrepancy Check, Verify/Flag Stamp, Formal Audit Reports
 *  #5 Deacon Dashboard (/deacon) — Sunday/Special Offerings (with 2nd witness), Handover to Treasurer, Attendance, Benevolence, Assets
 */
const xss = require('xss');
const { t, addisNowIso, formatEthiopianDate } = require('./i18n');
const { esc, money, getLang, renderLayout } = require('./ui-theme');

module.exports = function mountFinanceModule(app, ctx) {
    const { pool, q, qOne, ready, requireRoles, logActivity } = ctx;

    // =========================================================================
    // #3 TREASURER DASHBOARD (Treasurer & Chairperson)
    // =========================================================================
    app.get('/treasurer', requireRoles(['treasurer', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const [cash, pendingOff, pendingGifts, allGifts, accounts, sums] = await Promise.all([
            q('SELECT * FROM cashbook ORDER BY id DESC LIMIT 120'),
            q("SELECT * FROM offerings WHERE handover_status='pending_treasurer' ORDER BY id DESC"),
            q("SELECT * FROM special_gifts WHERE status='pending' ORDER BY id DESC"),
            q('SELECT * FROM special_gifts ORDER BY id DESC LIMIT 60'),
            q('SELECT * FROM payment_accounts ORDER BY id ASC'),
            qOne(`SELECT
                COALESCE(SUM(CASE WHEN entry_type='income' THEN amount ELSE 0 END),0) AS inc,
                COALESCE(SUM(CASE WHEN entry_type='expense' THEN amount ELSE 0 END),0) AS exp
                FROM cashbook`)
        ]);
        const inc = Number(sums.inc || 0), exp = Number(sums.exp || 0), bal = inc - exp;

        const body = `
          <div class="kpi-grid">
            <div class="kpi k-green"><div class="lbl">Total Income / ጠቅላላ ገቢ</div><div class="val">${money(inc)} ETB</div><div class="sub">All verified income</div></div>
            <div class="kpi k-red"><div class="lbl">Total Expense / ጠቅላላ ወጪ</div><div class="val">${money(exp)} ETB</div><div class="sub">Recorded outflows</div></div>
            <div class="kpi k-blue"><div class="lbl">Net Balance / ቀሪ ሂሳብ</div><div class="val">${money(bal)} ETB</div><div class="sub">Cash + Bank balance</div></div>
            <div class="kpi k-gold"><div class="lbl">Pending Handovers &amp; Gifts</div><div class="val">${pendingOff.length + pendingGifts.length}</div><div class="sub">${pendingOff.length} Deacon · ${pendingGifts.length} Special Gifts</div></div>
          </div>

          <div class="card">
            <div class="section-head">
              <h2>💰 ${esc(t(lang, 'd3Title'))}</h2>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <a class="btn sm green" href="/export/finance.csv">📥 Export Cashbook Excel (CSV)</a>
                <button type="button" class="btn sm gold" onclick="window.print()">🖨️ Print Financial Report</button>
              </div>
            </div>

            <div class="tabs no-print">
              <button class="tab-btn on" data-tbtn="tr" onclick="openTab('tr','trCash',this)">📒 Cashbook (${cash.length})</button>
              <button class="tab-btn" data-tbtn="tr" onclick="openTab('tr','trHandover',this)">🧺 Deacon Handovers (${pendingOff.length})</button>
              <button class="tab-btn" data-tbtn="tr" onclick="openTab('tr','trGifts',this)">🎁 Special Gifts (${pendingGifts.length} Pending)</button>
              <button class="tab-btn" data-tbtn="tr" onclick="openTab('tr','trBanks',this)">🏦 Church Bank / Telebirr (${accounts.length})</button>
            </div>

            <div id="trCash" class="tab-pane on" data-tgrp="tr">
              <form method="POST" action="/treasurer/cashbook?lang=${lang}" class="no-print" style="background:rgba(30,58,138,.05);padding:14px;border-radius:16px;margin-bottom:14px;border:1.5px solid #cbd5e1">
                <h3 style="font-size:15px;margin-bottom:8px">➕ Record Income or Expense / ገቢ ወይም ወጪ መዝግብ</h3>
                <div class="grid3">
                  <div><label class="f">Date</label><input type="date" name="entry_date" required value="${addisNowIso()}"></div>
                  <div>
                    <label class="f">Type / ዓይነት</label>
                    <select name="entry_type"><option value="income">⬆️ Income (ገቢ)</option><option value="expense">⬇️ Expense (ወጪ)</option></select>
                  </div>
                  <div>
                    <label class="f">Category / ምድብ</label>
                    <select name="category">
                      <option value="Sunday Offering / የሰንበት መባ">Sunday Offering / የሰንበት መባ</option>
                      <option value="Tithe / አሥራት">Tithe / አሥራት</option>
                      <option value="Special Gift / ልዩ ስጦታ">Special Gift / ልዩ ስጦታ</option>
                      <option value="Building Fund / ሕንፃ">Building Fund / ሕንፃ</option>
                      <option value="Staff Salary / የአገልጋዮች ደመወዝ">Staff Salary / የአገልጋዮች ደመወዝ</option>
                      <option value="Utilities & Rent / መብራት ውኃ ኪራይ">Utilities &amp; Rent / መብራት ውኃ</option>
                      <option value="Evangelism & Missions / ወንጌል ሥርጭት">Evangelism &amp; Missions / ወንጌል</option>
                      <option value="Charity / ርኅራኄ እርዳታ">Charity / ርኅራኄ እርዳታ</option>
                      <option value="Maintenance & Equipment / ጥገናና ዕቃ">Maintenance &amp; Equipment / ጥገና</option>
                      <option value="Other / ሌላ">Other / ሌላ</option>
                    </select>
                  </div>
                  <div><label class="f">Amount (ETB) *</label><input type="number" step="0.01" min="0.01" name="amount" required></div>
                  <div><label class="f">Receipt / Voucher No.</label><input type="text" name="receipt_no" placeholder="e.g. RCP-001"></div>
                  <div><label class="f">Description / መግለጫ *</label><input type="text" name="description" required placeholder="ዝርዝር ምክንያት"></div>
                </div>
                <button type="submit" class="btn green" style="margin-top:10px">💾 Save Cashbook Entry</button>
              </form>

              <div class="tw"><table>
                <thead><tr><th>Date</th><th>Type</th><th>Category</th><th>Description</th><th>Amount (ETB)</th><th>Ref/Receipt</th><th>Audit</th><th class="no-print">Receipt</th></tr></thead>
                <tbody>
                  ${cash.map(c => `<tr>
                    <td>${esc(c.entry_date)}</td>
                    <td><span class="badge ${c.entry_type === 'income' ? 'b-ok' : 'b-bad'}">${c.entry_type === 'income' ? '⬆️ IN' : '⬇️ OUT'}</span></td>
                    <td>${esc(c.category)}</td>
                    <td>${esc(c.description)}</td>
                    <td><b>${money(c.amount)}</b></td>
                    <td><small>${esc(c.receipt_no || c.source_ref || '-')}</small></td>
                    <td><span class="badge ${c.audit_status === 'verified' ? 'b-ok' : (c.audit_status === 'flagged' ? 'b-bad' : 'b-warn')}">${esc(c.audit_status)}</span></td>
                    <td class="no-print"><a class="btn sm gold" href="/receipt/cashbook/${c.id}" target="_blank">🧾 Receipt</a></td>
                  </tr>`).join('') || '<tr><td colspan="8">No cashbook entries yet.</td></tr>'}
                </tbody>
              </table></div>
            </div>

            <div id="trHandover" class="tab-pane" data-tgrp="tr">
              <p style="color:var(--text2);font-weight:700">ዲያቆናት የቆጠሩትን መባ እዚህ ሲያረጋግጡ በራሱ ወደ Cashbook ገቢ ይመዘገባል።</p>
              <div class="tw"><table>
                <thead><tr><th>Date</th><th>Service</th><th>Breakdown (Off/Tithe/Thanks/Bldg)</th><th>Total (ETB)</th><th>Counted / Witness</th><th>Action</th></tr></thead>
                <tbody>
                  ${pendingOff.map(o => `<tr>
                    <td>${esc(o.service_date)}</td>
                    <td><b>${esc(o.service_type)}</b></td>
                    <td><small>${money(o.offering_amount)} / ${money(o.tithe_amount)} / ${money(o.thanksgiving_amount)} / ${money(o.building_amount)}</small></td>
                    <td><b style="color:#059669">${money(o.total_amount)}</b></td>
                    <td>${esc(o.counted_by)}<br><small>Witness: ${esc(o.witness_deacon)}</small></td>
                    <td>
                      <form method="POST" action="/treasurer/accept-offering/${o.id}?lang=${lang}" style="margin:0">
                        <button type="submit" class="btn sm green">✅ Receive &amp; Post to Cashbook</button>
                      </form>
                    </td>
                  </tr>`).join('') || '<tr><td colspan="6">✅ All deacon offering handovers have been received!</td></tr>'}
                </tbody>
              </table></div>
            </div>

            <div id="trGifts" class="tab-pane" data-tgrp="tr">
              <div class="tw"><table>
                <thead><tr><th>Ref</th><th>Giver</th><th>Purpose</th><th>Amount (ETB)</th><th>Method / Txn</th><th>Slip</th><th>Status / Action</th></tr></thead>
                <tbody>
                  ${allGifts.map(g => `<tr>
                    <td><b>${esc(g.ref_code)}</b></td>
                    <td>${esc(g.giver_name)}<br><small>${esc(g.phone || '')} ${esc(g.location || '')}</small></td>
                    <td>${esc(g.purpose)}</td>
                    <td><b>${money(g.amount)}</b></td>
                    <td>${esc(g.payment_method)}<br><small>${esc(g.txn_id || '-')}</small></td>
                    <td>${g.slip_file ? `<a class="btn sm" href="/files/${esc(g.slip_file)}" target="_blank">📄 Slip</a>` : '-'}</td>
                    <td>
                      ${g.status === 'pending'
                        ? `<form method="POST" action="/treasurer/verify-gift/${g.id}?lang=${lang}" style="display:inline"><button class="btn sm green" type="submit">✅ Verify &amp; Post</button></form>`
                        : `<span class="badge b-ok">✅ Verified</span> <a class="btn sm gold" href="/receipt/gift/${g.id}" target="_blank">🧾 Receipt</a>`}
                    </td>
                  </tr>`).join('') || '<tr><td colspan="7">No special gifts submitted yet.</td></tr>'}
                </tbody>
              </table></div>
            </div>

            <div id="trBanks" class="tab-pane" data-tgrp="tr">
              <form method="POST" action="/finance/add-account?lang=${lang}" style="background:rgba(217,119,6,.08);padding:14px;border-radius:16px;margin-bottom:14px;border:1.5px solid #f59e0b">
                <h3 style="font-size:15px">🏦 Add Church Bank / Telebirr Account (Shows Live on #6 Special Gifts &amp; #10 Public Hub)</h3>
                <div class="grid2">
                  <div><label class="f">Bank / Platform Name *</label><input type="text" name="bank_name" required placeholder="e.g. CBE / Telebirr / Abyssinia Bank"></div>
                  <div><label class="f">Account Holder Name *</label><input type="text" name="account_name" required placeholder="e.g. Ethiopia Misgana Church Yaye"></div>
                  <div><label class="f">Account Number / Phone *</label><input type="text" name="account_number" required placeholder="e.g. 1000XXXXXXXXX"></div>
                  <div><label class="f">Note / Purpose (Optional)</label><input type="text" name="note" placeholder="e.g. Main Offering & Building Account"></div>
                </div>
                <button type="submit" class="btn gold" style="margin-top:10px">💾 Add Payment Account</button>
              </form>
              <div class="tw"><table>
                <thead><tr><th>Bank</th><th>Account Name</th><th>Number</th><th>Note</th><th>Status</th><th>Action</th></tr></thead>
                <tbody>
                  ${accounts.map(a => `<tr>
                    <td><b>${esc(a.bank_name)}</b></td>
                    <td>${esc(a.account_name)}</td>
                    <td><b>${esc(a.account_number)}</b></td>
                    <td>${esc(a.note || '-')}</td>
                    <td><span class="badge ${a.is_active ? 'b-ok' : 'b-bad'}">${a.is_active ? 'Active' : 'Hidden'}</span></td>
                    <td>
                      <form method="POST" action="/finance/delete-account/${a.id}?lang=${lang}" style="margin:0" onsubmit="return confirm('Remove this account?')">
                        <button class="btn sm red" type="submit">🗑️</button>
                      </form>
                    </td>
                  </tr>`).join('') || '<tr><td colspan="6">No accounts added yet.</td></tr>'}
                </tbody>
              </table></div>
            </div>
          </div>`;

        res.send(renderLayout(req, { title: t(lang, 'd3Title'), body, msg: req.query.msg || '' }));
    });

    app.post('/treasurer/cashbook', requireRoles(['treasurer', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        const b = req.body || {};
        const amt = Math.max(0, parseFloat(b.amount) || 0);
        if (!amt) return res.redirect(`/treasurer?lang=${lang}`);
        await ready;
        await pool.query(
            `INSERT INTO cashbook (entry_date, entry_type, category, description, amount, receipt_no, recorded_by) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
            [xss(String(b.entry_date || addisNowIso())), b.entry_type === 'expense' ? 'expense' : 'income',
             xss(String(b.category || 'Other').slice(0, 80)), xss(String(b.description || '').slice(0, 300)),
             amt, xss(String(b.receipt_no || '').slice(0, 40)), req.session.staff.full_name]
        );
        logActivity(req.session.staff.role, req.session.staff.full_name, 'CASHBOOK_ADD', `${b.entry_type} ${amt} ETB`, req);
        res.redirect(`/treasurer?lang=${lang}&msg=${encodeURIComponent('Cashbook entry saved!')}`);
    });

    app.post('/treasurer/accept-offering/:id', requireRoles(['treasurer', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const off = await qOne('SELECT * FROM offerings WHERE id=$1', [parseInt(req.params.id, 10) || 0]);
        if (off && off.handover_status === 'pending_treasurer') {
            await pool.query(`UPDATE offerings SET handover_status='received', treasurer_verified_by=$1, treasurer_verified_at=NOW() WHERE id=$2`, [req.session.staff.full_name, off.id]);
            await pool.query(
                `INSERT INTO cashbook (entry_date, entry_type, category, description, amount, source_ref, recorded_by)
                 VALUES ($1,'income','Deacon Offering Handover',$2,$3,$4,$5)`,
                [off.service_date, `${off.service_type} (Counted: ${off.counted_by}, Witness: ${off.witness_deacon})`, off.total_amount, `OFF-${off.id}`, req.session.staff.full_name]
            );
            logActivity(req.session.staff.role, req.session.staff.full_name, 'ACCEPT_OFFERING', `OFF-${off.id} | ${off.total_amount} ETB`, req);
        }
        res.redirect(`/treasurer?lang=${lang}&msg=${encodeURIComponent('Deacon offering received and posted to Cashbook!')}`);
    });

    app.post('/treasurer/verify-gift/:id', requireRoles(['treasurer', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const g = await qOne('SELECT * FROM special_gifts WHERE id=$1', [parseInt(req.params.id, 10) || 0]);
        if (g && g.status === 'pending') {
            await pool.query(`UPDATE special_gifts SET status='verified', verified_by=$1 WHERE id=$2`, [req.session.staff.full_name, g.id]);
            await pool.query(
                `INSERT INTO cashbook (entry_date, entry_type, category, description, amount, receipt_no, source_ref, recorded_by)
                 VALUES ($1,'income','Special Gift',$2,$3,$4,$5,$6)`,
                [addisNowIso(), `${g.purpose} — ${g.giver_name} (${g.payment_method})`, g.amount, g.txn_id || g.ref_code, g.ref_code, req.session.staff.full_name]
            );
            logActivity(req.session.staff.role, req.session.staff.full_name, 'VERIFY_SPECIAL_GIFT', `${g.ref_code} | ${g.amount} ETB`, req);
        }
        res.redirect(`/treasurer?lang=${lang}&msg=${encodeURIComponent('Special gift verified and posted to Cashbook!')}`);
    });

    app.post('/finance/add-account', requireRoles(['treasurer', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        const b = req.body || {};
        const back = req.get('Referer') && req.get('Referer').includes('/chairperson') ? `/chairperson?lang=${lang}` : `/treasurer?lang=${lang}`;
        await ready;
        if (b.bank_name && b.account_number) {
            await pool.query(
                `INSERT INTO payment_accounts (bank_name, account_name, account_number, note) VALUES ($1,$2,$3,$4)`,
                [xss(String(b.bank_name).slice(0, 80)), xss(String(b.account_name || 'Yaye Church').slice(0, 100)),
                 xss(String(b.account_number).slice(0, 60)), xss(String(b.note || '').slice(0, 160))]
            );
            logActivity(req.session.staff.role, req.session.staff.full_name, 'ADD_BANK_ACCOUNT', `${b.bank_name} ${b.account_number}`, req);
        }
        res.redirect(`${back}&msg=${encodeURIComponent('Bank / Telebirr account added!')}`);
    });

    app.post('/finance/delete-account/:id', requireRoles(['treasurer', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        const back = req.get('Referer') && req.get('Referer').includes('/chairperson') ? `/chairperson?lang=${lang}` : `/treasurer?lang=${lang}`;
        await ready;
        await pool.query('DELETE FROM payment_accounts WHERE id=$1', [parseInt(req.params.id, 10) || 0]);
        res.redirect(`${back}&msg=${encodeURIComponent('Payment account removed.')}`);
    });

    // ---- Printable Official Receipt (Cashbook or Special Gift) ----
    app.get('/receipt/:type/:id', requireRoles(['treasurer', 'chairperson', 'auditor', 'deacon']), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const id = parseInt(req.params.id, 10) || 0;
        let rec = null;
        if (req.params.type === 'gift') {
            const g = await qOne('SELECT * FROM special_gifts WHERE id=$1', [id]);
            if (g) rec = { no: g.ref_code, date: String(g.created_at || '').slice(0, 10), from: g.giver_name, purpose: g.purpose, amount: g.amount, method: g.payment_method, txn: g.txn_id, by: g.verified_by || 'Treasurer' };
        } else {
            const c = await qOne('SELECT * FROM cashbook WHERE id=$1', [id]);
            if (c) rec = { no: c.receipt_no || ('CB-' + c.id), date: c.entry_date, from: c.description, purpose: `${c.entry_type.toUpperCase()} — ${c.category}`, amount: c.amount, method: c.source_ref || 'Cash/Bank', txn: c.receipt_no || '-', by: c.recorded_by };
        }
        if (!rec) return res.status(404).send('Receipt not found');
        const body = `
          <div class="card" style="max-width:680px;margin:20px auto;border:4px double #b45309;background:#fff;color:#0f172a">
            <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #1e3a8a;padding-bottom:12px;margin-bottom:14px">
              <img src="/public/logo.png" style="width:74px;height:74px;border-radius:50%;border:2px solid #f59e0b">
              <div style="text-align:center;flex:1">
                <h2 style="margin:0;color:#1e3a8a;-webkit-text-fill-color:#1e3a8a;background:none;font-size:19px">የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ</h2>
                <div style="font-weight:800;color:#b45309;font-size:14px">ETHIOPIA MISGANA EVANGELICAL CHURCH — YAYE LOCAL CHURCH</div>
                <div class="badge b-info" style="margin-top:6px">OFFICIAL FINANCIAL RECEIPT / ኦፊሴላዊ የገንዘብ ደረሰኝ</div>
              </div>
            </div>
            <div class="grid2" style="font-size:14px;line-height:1.8">
              <div><b>Receipt No:</b> ${esc(rec.no)}</div>
              <div><b>Date:</b> ${esc(rec.date)} (${esc(formatEthiopianDate('am'))})</div>
              <div><b>Name / Details:</b> ${esc(rec.from)}</div>
              <div><b>Purpose / Category:</b> ${esc(rec.purpose)}</div>
              <div><b>Payment Method:</b> ${esc(rec.method)}</div>
              <div><b>Reference / Txn:</b> ${esc(rec.txn || '-')}</div>
            </div>
            <div style="margin:16px 0;padding:14px;border-radius:14px;background:#ecfdf5;border:2px solid #10b981;text-align:center">
              <div style="font-size:12px;font-weight:800;color:#065f46">AMOUNT RECEIVED / የተቀበለው መጠን</div>
              <div style="font-size:28px;font-weight:900;color:#047857">${money(rec.amount)} ETB</div>
            </div>
            <div style="display:flex;justify-content:space-between;margin-top:34px;font-size:13px;font-weight:800">
              <div>Prepared By: ${esc(rec.by)}<br>Signature: ___________________</div>
              <div>Approved / Stamp:<br>___________________________</div>
            </div>
            <div class="no-print" style="margin-top:18px;text-align:center">
              <button class="btn gold" onclick="window.print()">🖨️ Print / Save PDF</button>
              <a class="btn gray" href="/treasurer?lang=${lang}">← Back</a>
            </div>
          </div>`;
        res.send(renderLayout(req, { title: 'Official Receipt ' + rec.no, body }));
    });

    // ---- Export Cashbook CSV ----
    app.get('/export/finance.csv', requireRoles(['treasurer', 'auditor', 'chairperson']), async (req, res) => {
        await ready;
        const rows = await q('SELECT id, entry_date, entry_type, category, description, amount, receipt_no, source_ref, recorded_by, audit_status, audit_note FROM cashbook ORDER BY id DESC');
        const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
        const lines = ['ID,Date,Type,Category,Description,Amount_ETB,Receipt_No,Source_Ref,Recorded_By,Audit_Status,Audit_Note'];
        rows.forEach(r => lines.push([r.id, r.entry_date, r.entry_type, r.category, r.description, r.amount, r.receipt_no, r.source_ref, r.recorded_by, r.audit_status, r.audit_note].map(cell).join(',')));
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="Yaye-Church-Cashbook.csv"');
        res.send('\uFEFF' + lines.join('\r\n'));
    });

    // =========================================================================
    // #5 DEACON OFFERING & SERVICE DASHBOARD (Deacon & Chairperson)
    // =========================================================================
    app.get('/deacon', requireRoles(['deacon', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const [offs, aids, assets] = await Promise.all([
            q('SELECT * FROM offerings ORDER BY id DESC LIMIT 60'),
            q('SELECT * FROM benevolence_aid ORDER BY id DESC LIMIT 40'),
            q('SELECT * FROM church_assets ORDER BY id DESC LIMIT 50')
        ]);
        const totalOff = offs.reduce((s, o) => s + Number(o.total_amount || 0), 0);
        const pendingCnt = offs.filter(o => o.handover_status === 'pending_treasurer').length;

        const body = `
          <div class="kpi-grid">
            <div class="kpi k-gold"><div class="lbl">Offerings Recorded</div><div class="val">${offs.length}</div><div class="sub">${money(totalOff)} ETB total</div></div>
            <div class="kpi k-blue"><div class="lbl">Awaiting Treasurer Receipt</div><div class="val">${pendingCnt}</div><div class="sub">Handover slips pending</div></div>
            <div class="kpi k-green"><div class="lbl">Compassion / Aid Records</div><div class="val">${aids.length}</div><div class="sub">Benevolence ministry</div></div>
            <div class="kpi k-purple"><div class="lbl">Church Assets</div><div class="val">${assets.length}</div><div class="sub">Sound &amp; facility items</div></div>
          </div>

          <div class="card">
            <div class="section-head">
              <h2>🧺 ${esc(t(lang, 'd5Title'))}</h2>
              <button type="button" class="btn sm gold" onclick="window.print()">🖨️ Print Handover Log</button>
            </div>
            <div class="tabs no-print">
              <button class="tab-btn on" data-tbtn="dc" onclick="openTab('dc','dcOff',this)">🧺 Offering Collection</button>
              <button class="tab-btn" data-tbtn="dc" onclick="openTab('dc','dcAid',this)">❤️ Benevolence / Aid</button>
              <button class="tab-btn" data-tbtn="dc" onclick="openTab('dc','dcAsset',this)">📦 Church Assets</button>
            </div>

            <div id="dcOff" class="tab-pane on" data-tgrp="dc">
              <form method="POST" action="/deacon/offering?lang=${lang}" class="no-print" style="background:rgba(217,119,6,.08);padding:14px;border-radius:16px;margin-bottom:14px;border:1.5px solid #f59e0b">
                <h3 style="font-size:15px">➕ Count &amp; Record Offering / መባና አሥራት መዝግብ (Two-Deacon Witness Rule)</h3>
                <div class="grid3">
                  <div><label class="f">Service Date *</label><input type="date" name="service_date" required value="${addisNowIso()}"></div>
                  <div>
                    <label class="f">Service Type *</label>
                    <select name="service_type">
                      <option value="Sunday Main Service / የሰንበት ዋና ጉባኤ">Sunday Main Service / የሰንበት ዋና ጉባኤ</option>
                      <option value="Wednesday Prayer / የረቡዕ ጸሎት">Wednesday Prayer / የረቡዕ ጸሎት</option>
                      <option value="Conference / ኮንፈረንስ">Conference / ኮንፈረንስ</option>
                      <option value="Youth / Choir Program">Youth / Choir Program</option>
                    </select>
                  </div>
                  <div><label class="f">Attendance Count / ተሳታፊ ብዛት</label><input type="number" min="0" name="attendance_total" value="0"></div>
                  <div><label class="f">General Offering / መባ (ETB)</label><input type="number" step="0.01" min="0" name="offering_amount" value="0"></div>
                  <div><label class="f">Tithe / አሥራት (ETB)</label><input type="number" step="0.01" min="0" name="tithe_amount" value="0"></div>
                  <div><label class="f">Thanksgiving / ምስጋና (ETB)</label><input type="number" step="0.01" min="0" name="thanksgiving_amount" value="0"></div>
                  <div><label class="f">Building / ሕንፃ (ETB)</label><input type="number" step="0.01" min="0" name="building_amount" value="0"></div>
                  <div><label class="f">2nd Witness Deacon Name *</label><input type="text" name="witness_deacon" required placeholder="የ2ኛ ዲያቆን ምስክር ስም"></div>
                  <div><label class="f">Notes</label><input type="text" name="notes" placeholder="ማስታወሻ"></div>
                </div>
                <button type="submit" class="btn gold" style="margin-top:10px">💾 Record &amp; Send Handover to Treasurer</button>
              </form>

              <div class="tw"><table>
                <thead><tr><th>Date</th><th>Service</th><th>Attendance</th><th>Offering / Tithe / Thanks / Bldg</th><th>Total (ETB)</th><th>Witness</th><th>Handover Status</th></tr></thead>
                <tbody>
                  ${offs.map(o => `<tr>
                    <td>${esc(o.service_date)}</td>
                    <td><b>${esc(o.service_type)}</b></td>
                    <td>${o.attendance_total || 0}</td>
                    <td><small>${money(o.offering_amount)} / ${money(o.tithe_amount)} / ${money(o.thanksgiving_amount)} / ${money(o.building_amount)}</small></td>
                    <td><b>${money(o.total_amount)}</b></td>
                    <td>${esc(o.witness_deacon)}</td>
                    <td><span class="badge ${o.handover_status === 'received' ? 'b-ok' : 'b-warn'}">${o.handover_status === 'received' ? '✅ Received by Treasurer' : '⏳ Pending Treasurer'}</span></td>
                  </tr>`).join('') || '<tr><td colspan="7">No offering records yet.</td></tr>'}
                </tbody>
              </table></div>
            </div>

            <div id="dcAid" class="tab-pane" data-tgrp="dc">
              <form method="POST" action="/deacon/aid?lang=${lang}" class="no-print" style="margin-bottom:14px">
                <div class="grid2">
                  <div><label class="f">Date</label><input type="date" name="aid_date" required value="${addisNowIso()}"></div>
                  <div><label class="f">Recipient Name / ተቀባይ ስም *</label><input type="text" name="recipient_name" required></div>
                  <div><label class="f">Aid Type / የእርዳታ ዓይነት</label><input type="text" name="aid_type" placeholder="e.g. Food / Medical / Rent"></div>
                  <div><label class="f">Amount / Value (ETB)</label><input type="number" step="0.01" min="0" name="amount" value="0"></div>
                </div>
                <label class="f">Notes</label><input type="text" name="notes">
                <button type="submit" class="btn green" style="margin-top:10px">❤️ Save Compassion Aid</button>
              </form>
              <div class="tw"><table>
                <thead><tr><th>Date</th><th>Recipient</th><th>Type</th><th>Amount (ETB)</th><th>Notes</th></tr></thead>
                <tbody>${aids.map(a => `<tr><td>${esc(a.aid_date)}</td><td><b>${esc(a.recipient_name)}</b></td><td>${esc(a.aid_type)}</td><td>${money(a.amount)}</td><td>${esc(a.notes)}</td></tr>`).join('') || '<tr><td colspan="5">No aid records yet.</td></tr>'}</tbody>
              </table></div>
            </div>

            <div id="dcAsset" class="tab-pane" data-tgrp="dc">
              <form method="POST" action="/assets/add?lang=${lang}" class="no-print" style="margin-bottom:14px">
                <div class="grid3">
                  <div><label class="f">Item Name / የንብረት ስም *</label><input type="text" name="item_name" required placeholder="e.g. Sound Mixer / Speaker"></div>
                  <div><label class="f">Category</label><select name="category"><option>Sound &amp; Music</option><option>Furniture</option><option>Electronics</option><option>Building</option><option>Other</option></select></div>
                  <div><label class="f">Quantity</label><input type="number" min="1" name="quantity" value="1"></div>
                  <div><label class="f">Condition</label><select name="condition"><option>Excellent</option><option>Good</option><option>Needs Repair</option><option>Damaged</option></select></div>
                  <div><label class="f">Location</label><input type="text" name="location" value="Main Hall"></div>
                  <div><label class="f">Est. Value (ETB)</label><input type="number" step="0.01" min="0" name="estimated_value" value="0"></div>
                </div>
                <button type="submit" class="btn purple" style="margin-top:10px">📦 Add Church Asset</button>
              </form>
              <div class="tw"><table>
                <thead><tr><th>Item</th><th>Category</th><th>Qty</th><th>Condition</th><th>Location</th><th>Value (ETB)</th></tr></thead>
                <tbody>${assets.map(a => `<tr><td><b>${esc(a.item_name)}</b></td><td>${esc(a.category)}</td><td>${a.quantity}</td><td><span class="badge b-info">${esc(a.condition)}</span></td><td>${esc(a.location)}</td><td>${money(a.estimated_value)}</td></tr>`).join('') || '<tr><td colspan="6">No assets recorded yet.</td></tr>'}</tbody>
              </table></div>
            </div>
          </div>`;

        res.send(renderLayout(req, { title: t(lang, 'd5Title'), body, msg: req.query.msg || '' }));
    });

    app.post('/deacon/offering', requireRoles(['deacon', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        const b = req.body || {};
        const o1 = Math.max(0, parseFloat(b.offering_amount) || 0);
        const o2 = Math.max(0, parseFloat(b.tithe_amount) || 0);
        const o3 = Math.max(0, parseFloat(b.thanksgiving_amount) || 0);
        const o4 = Math.max(0, parseFloat(b.building_amount) || 0);
        const tot = o1 + o2 + o3 + o4;
        await ready;
        await pool.query(
            `INSERT INTO offerings (service_date, service_type, offering_amount, tithe_amount, thanksgiving_amount, building_amount, total_amount, counted_by, witness_deacon, attendance_total, notes)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
            [xss(String(b.service_date || addisNowIso())), xss(String(b.service_type || 'Sunday Service').slice(0, 80)),
             o1, o2, o3, o4, tot, req.session.staff.full_name, xss(String(b.witness_deacon || '').slice(0, 80)),
             parseInt(b.attendance_total, 10) || 0, xss(String(b.notes || '').slice(0, 300))]
        );
        logActivity(req.session.staff.role, req.session.staff.full_name, 'DEACON_OFFERING', `${tot} ETB`, req);
        res.redirect(`/deacon?lang=${lang}&msg=${encodeURIComponent('Offering recorded and handover sent to Treasurer!')}`);
    });

    app.post('/deacon/aid', requireRoles(['deacon', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        const b = req.body || {};
        await ready;
        if (b.recipient_name) {
            await pool.query(
                `INSERT INTO benevolence_aid (aid_date, recipient_name, aid_type, amount, recorded_by, notes) VALUES ($1,$2,$3,$4,$5,$6)`,
                [xss(String(b.aid_date || addisNowIso())), xss(String(b.recipient_name).slice(0, 80)),
                 xss(String(b.aid_type || 'Aid').slice(0, 60)), Math.max(0, parseFloat(b.amount) || 0),
                 req.session.staff.full_name, xss(String(b.notes || '').slice(0, 300))]
            );
        }
        res.redirect(`/deacon?lang=${lang}&msg=${encodeURIComponent('Benevolence aid record saved!')}`);
    });

    // =========================================================================
    // #4 AUDITOR DASHBOARD (Auditor & Chairperson — Transparent Read-Only + Audit Stamp & Reports)
    // =========================================================================
    app.get('/auditor', requireRoles(['auditor', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        await ready;
        const [cash, offs, gifts, assets, reports, sums] = await Promise.all([
            q('SELECT * FROM cashbook ORDER BY id DESC LIMIT 120'),
            q('SELECT * FROM offerings ORDER BY id DESC LIMIT 60'),
            q('SELECT * FROM special_gifts ORDER BY id DESC LIMIT 60'),
            q('SELECT * FROM church_assets ORDER BY id DESC LIMIT 80'),
            q('SELECT * FROM audit_reports ORDER BY id DESC LIMIT 30'),
            qOne(`SELECT
                COALESCE(SUM(CASE WHEN entry_type='income' THEN amount ELSE 0 END),0) AS inc,
                COALESCE(SUM(CASE WHEN entry_type='expense' THEN amount ELSE 0 END),0) AS exp
                FROM cashbook`)
        ]);
        const unhandedOff = offs.filter(o => o.handover_status !== 'received');
        const flaggedCnt = cash.filter(c => c.audit_status === 'flagged').length + offs.filter(o => o.audit_status === 'flagged').length;

        const body = `
          <div class="kpi-grid">
            <div class="kpi k-blue"><div class="lbl">Cashbook Income</div><div class="val">${money(sums.inc)} ETB</div><div class="sub">${cash.length} entries</div></div>
            <div class="kpi k-red"><div class="lbl">Cashbook Expense</div><div class="val">${money(sums.exp)} ETB</div><div class="sub">Net: ${money(Number(sums.inc) - Number(sums.exp))} ETB</div></div>
            <div class="kpi k-gold"><div class="lbl">Pending Handovers</div><div class="val">${unhandedOff.length}</div><div class="sub">Deacon → Treasurer gap check</div></div>
            <div class="kpi k-purple"><div class="lbl">Flagged Items</div><div class="val">${flaggedCnt}</div><div class="sub">${reports.length} Formal Audit Reports</div></div>
          </div>

          <div class="card">
            <div class="section-head">
              <h2>🔍 ${esc(t(lang, 'd4Title'))}</h2>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <a class="btn sm green" href="/export/finance.csv">📥 Export Audit CSV</a>
                <button type="button" class="btn sm gold" onclick="window.print()">🖨️ Print Audit Report</button>
              </div>
            </div>

            <div class="tabs no-print">
              <button class="tab-btn on" data-tbtn="au" onclick="openTab('au','auCash',this)">📒 Audit Cashbook</button>
              <button class="tab-btn" data-tbtn="au" onclick="openTab('au','auOff',this)">🧺 Audit Offerings</button>
              <button class="tab-btn" data-tbtn="au" onclick="openTab('au','auGifts',this)">🎁 Audit Special Gifts</button>
              <button class="tab-btn" data-tbtn="au" onclick="openTab('au','auAssets',this)">📦 Audit Assets</button>
              <button class="tab-btn" data-tbtn="au" onclick="openTab('au','auRep',this)">📑 Formal Audit Reports (${reports.length})</button>
            </div>

            <div id="auCash" class="tab-pane on" data-tgrp="au">
              <div class="tw"><table>
                <thead><tr><th>Date</th><th>Type</th><th>Category &amp; Description</th><th>Amount (ETB)</th><th>By</th><th>Audit Status</th><th class="no-print">Verify / Flag</th></tr></thead>
                <tbody>
                  ${cash.map(c => `<tr>
                    <td>${esc(c.entry_date)}</td>
                    <td><span class="badge ${c.entry_type === 'income' ? 'b-ok' : 'b-bad'}">${esc(c.entry_type)}</span></td>
                    <td><b>${esc(c.category)}</b><br><small>${esc(c.description)}</small></td>
                    <td><b>${money(c.amount)}</b></td>
                    <td><small>${esc(c.recorded_by)}</small></td>
                    <td><span class="badge ${c.audit_status === 'verified' ? 'b-ok' : (c.audit_status === 'flagged' ? 'b-bad' : 'b-warn')}">${esc(c.audit_status)}</span>${c.audit_note ? `<br><small>${esc(c.audit_note)}</small>` : ''}</td>
                    <td class="no-print">
                      <form method="POST" action="/auditor/mark?lang=${lang}" style="display:flex;gap:4px;align-items:center">
                        <input type="hidden" name="table" value="cashbook"><input type="hidden" name="id" value="${c.id}">
                        <input type="text" name="note" placeholder="Audit note..." style="width:110px;padding:4px 8px;font-size:12px">
                        <button class="btn sm green" name="status" value="verified" title="Verified OK">✅</button>
                        <button class="btn sm red" name="status" value="flagged" title="Flag Discrepancy">🚩</button>
                      </form>
                    </td>
                  </tr>`).join('') || '<tr><td colspan="7">No entries yet.</td></tr>'}
                </tbody>
              </table></div>
            </div>

            <div id="auOff" class="tab-pane" data-tgrp="au">
              <div class="tw"><table>
                <thead><tr><th>Date</th><th>Service</th><th>Total (ETB)</th><th>Deacons</th><th>Treasurer Handover</th><th>Audit</th><th class="no-print">Mark</th></tr></thead>
                <tbody>
                  ${offs.map(o => `<tr>
                    <td>${esc(o.service_date)}</td>
                    <td>${esc(o.service_type)}</td>
                    <td><b>${money(o.total_amount)}</b></td>
                    <td><small>${esc(o.counted_by)} + ${esc(o.witness_deacon)}</small></td>
                    <td><span class="badge ${o.handover_status === 'received' ? 'b-ok' : 'b-bad'}">${esc(o.handover_status)}</span></td>
                    <td><span class="badge ${o.audit_status === 'verified' ? 'b-ok' : (o.audit_status === 'flagged' ? 'b-bad' : 'b-warn')}">${esc(o.audit_status)}</span></td>
                    <td class="no-print">
                      <form method="POST" action="/auditor/mark?lang=${lang}" style="display:flex;gap:4px">
                        <input type="hidden" name="table" value="offerings"><input type="hidden" name="id" value="${o.id}">
                        <input type="text" name="note" placeholder="Note" style="width:90px;padding:4px 6px;font-size:12px">
                        <button class="btn sm green" name="status" value="verified">✅</button>
                        <button class="btn sm red" name="status" value="flagged">🚩</button>
                      </form>
                    </td>
                  </tr>`).join('') || '<tr><td colspan="7">No offerings yet.</td></tr>'}
                </tbody>
              </table></div>
            </div>

            <div id="auGifts" class="tab-pane" data-tgrp="au">
              <div class="tw"><table>
                <thead><tr><th>Ref</th><th>Giver</th><th>Purpose</th><th>Amount (ETB)</th><th>Treasurer</th><th>Audit</th><th class="no-print">Mark</th></tr></thead>
                <tbody>
                  ${gifts.map(g => `<tr>
                    <td><b>${esc(g.ref_code)}</b></td>
                    <td>${esc(g.giver_name)}</td>
                    <td>${esc(g.purpose)}</td>
                    <td><b>${money(g.amount)}</b></td>
                    <td><span class="badge ${g.status === 'verified' ? 'b-ok' : 'b-warn'}">${esc(g.status)}</span></td>
                    <td><span class="badge ${g.audit_status === 'verified' ? 'b-ok' : (g.audit_status === 'flagged' ? 'b-bad' : 'b-warn')}">${esc(g.audit_status)}</span></td>
                    <td class="no-print">
                      <form method="POST" action="/auditor/mark?lang=${lang}" style="display:flex;gap:4px">
                        <input type="hidden" name="table" value="special_gifts"><input type="hidden" name="id" value="${g.id}">
                        <input type="text" name="note" placeholder="Note" style="width:90px;padding:4px 6px;font-size:12px">
                        <button class="btn sm green" name="status" value="verified">✅</button>
                        <button class="btn sm red" name="status" value="flagged">🚩</button>
                      </form>
                    </td>
                  </tr>`).join('') || '<tr><td colspan="7">No special gifts yet.</td></tr>'}
                </tbody>
              </table></div>
            </div>

            <div id="auAssets" class="tab-pane" data-tgrp="au">
              <div class="tw"><table>
                <thead><tr><th>Item</th><th>Category</th><th>Qty</th><th>Condition</th><th>Location</th><th>Est. Value (ETB)</th></tr></thead>
                <tbody>${assets.map(a => `<tr><td><b>${esc(a.item_name)}</b></td><td>${esc(a.category)}</td><td>${a.quantity}</td><td>${esc(a.condition)}</td><td>${esc(a.location)}</td><td>${money(a.estimated_value)}</td></tr>`).join('') || '<tr><td colspan="6">No assets recorded.</td></tr>'}</tbody>
              </table></div>
            </div>

            <div id="auRep" class="tab-pane" data-tgrp="au">
              <form method="POST" action="/auditor/report?lang=${lang}" class="no-print" style="background:rgba(124,58,237,.07);padding:14px;border-radius:16px;margin-bottom:14px;border:1.5px solid #a78bfa">
                <h3 style="font-size:15px">📝 Submit Formal Audit Report to Chairperson</h3>
                <div class="grid3">
                  <div><label class="f">Audit Period *</label><input type="text" name="period_label" required placeholder="e.g. Hidar 2019 E.C. / Q1"></div>
                  <div><label class="f">Income Checked (ETB)</label><input type="number" step="0.01" name="total_income_checked" value="${Number(sums.inc || 0)}"></div>
                  <div><label class="f">Expense Checked (ETB)</label><input type="number" step="0.01" name="total_expense_checked" value="${Number(sums.exp || 0)}"></div>
                </div>
                <label class="f">Audit Conclusion Level</label>
                <select name="status_level"><option value="clean">✅ Clean / Balanced (ትክክል ነው)</option><option value="attention">⚠️ Minor Notes (ትኩረት የሚሻ)</option><option value="alert">🚩 Discrepancy Alert (ልዩነት ተገኝቷል)</option></select>
                <label class="f">Findings / የኦዲት ግኝት *</label><textarea name="findings" rows="3" required></textarea>
                <label class="f">Recommendation / ምክረ-ሐሳብ</label><textarea name="recommendation" rows="2"></textarea>
                <button type="submit" class="btn purple" style="margin-top:10px">📤 Submit Audit Report</button>
              </form>
              ${reports.map(r => `<div style="padding:14px;border-radius:14px;border:1.5px solid #cbd5e1;border-left:6px solid ${r.status_level === 'clean' ? '#059669' : (r.status_level === 'alert' ? '#dc2626' : '#f59e0b')};margin-bottom:10px">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap"><b>📑 ${esc(r.period_label)}</b><span class="badge ${r.status_level === 'clean' ? 'b-ok' : (r.status_level === 'alert' ? 'b-bad' : 'b-warn')}">${esc(r.status_level.toUpperCase())}</span></div>
                <div style="font-size:13px;margin:6px 0"><b>Income Checked:</b> ${money(r.total_income_checked)} ETB · <b>Expense Checked:</b> ${money(r.total_expense_checked)} ETB</div>
                <p style="margin:6px 0;white-space:pre-wrap">${esc(r.findings)}</p>
                ${r.recommendation ? `<p style="margin:4px 0;color:var(--accent)"><b>Recommendation:</b> ${esc(r.recommendation)}</p>` : ''}
                <small style="color:var(--text2)">Auditor: ${esc(r.auditor_name)} · ${String(r.created_at || '').slice(0, 16)}</small>
              </div>`).join('') || '<p>No audit reports filed yet.</p>'}
            </div>
          </div>`;

        res.send(renderLayout(req, { title: t(lang, 'd4Title'), body, msg: req.query.msg || '' }));
    });

    app.post('/auditor/mark', requireRoles(['auditor', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        const b = req.body || {};
        const allowed = { cashbook: 'cashbook', offerings: 'offerings', special_gifts: 'special_gifts' };
        const tbl = allowed[b.table];
        const st = b.status === 'flagged' ? 'flagged' : 'verified';
        if (tbl) {
            await ready;
            await pool.query(`UPDATE ${tbl} SET audit_status=$1, audit_note=$2 WHERE id=$3`,
                [st, xss(String(b.note || '').slice(0, 200)), parseInt(b.id, 10) || 0]);
            logActivity(req.session.staff.role, req.session.staff.full_name, 'AUDIT_MARK', `${tbl}#${b.id} -> ${st}`, req);
        }
        res.redirect(`/auditor?lang=${lang}&msg=${encodeURIComponent('Audit status updated!')}`);
    });

    app.post('/auditor/report', requireRoles(['auditor', 'chairperson']), async (req, res) => {
        const lang = getLang(req);
        const b = req.body || {};
        await ready;
        if (b.period_label && b.findings) {
            await pool.query(
                `INSERT INTO audit_reports (period_label, total_income_checked, total_expense_checked, findings, recommendation, status_level, auditor_name)
                 VALUES ($1,$2,$3,$4,$5,$6,$7)`,
                [xss(String(b.period_label).slice(0, 80)), parseFloat(b.total_income_checked) || 0, parseFloat(b.total_expense_checked) || 0,
                 xss(String(b.findings).slice(0, 2000)), xss(String(b.recommendation || '').slice(0, 1000)),
                 ['clean','attention','alert'].includes(b.status_level) ? b.status_level : 'clean', req.session.staff.full_name]
            );
            logActivity(req.session.staff.role, req.session.staff.full_name, 'AUDIT_REPORT', b.period_label, req);
        }
        res.redirect(`/auditor?lang=${lang}&msg=${encodeURIComponent('Formal audit report submitted to Chairperson!')}`);
    });
};
