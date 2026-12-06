# ✝️ Ethiopia Misgana Evangelical Church — Yaye Local Church Portal
### የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን — ያዬ አጥቢያ ባለ 10 ዳሽቦርድ ድረ-ገጽ

## 10 Dashboards Included
| # | Dashboard | URL | Access |
|---|---|---|---|
| 1 | 👑 Church Chairperson (Super Admin) | `/chairperson` | 🔐 Login (Sees ALL 9 Dashboards) |
| 2 | 📝 Church Secretary | `/secretary` | 🔐 Login |
| 3 | 💰 Church Treasurer | `/treasurer` | 🔐 Login |
| 4 | 🔍 Church Auditor | `/auditor` | 🔐 Login |
| 5 | 🧺 Deacon — Offering Collection | `/deacon` | 🔐 Login |
| 6 | 🎁 Special Gifts & Giving | `/special-gifts` | 🔓 Direct Open |
| 7 | 💬 Suggestion Box | `/suggestions` | 🔓 Direct Open |
| 8 | 🙏 Elders & Pastoral Care | `/elders-request` & `/elders` | 🔓 Open Form + 🔐 Elders Login |
| 9 | 🪪 Membership Registration Form | `/membership-form` | 🔓 Direct Open |
| 10 | 📢 Public Church Reading Hub | `/public-hub` | 🔓 Open to Everyone |

## Default Leadership Login Credentials (Change Immediately in Chairperson Dashboard!)
| Role | Username | Default Password |
|---|---|---|
| 👑 Chairperson | `chairperson` | `YayeChair@2026` |
| 📝 Secretary | `secretary` | `YayeSec@2026` |
| 💰 Treasurer | `treasurer` | `YayeTreas@2026` |
| 🔍 Auditor | `auditor` | `YayeAudit@2026` |
| 🧺 Deacon | `deacon` | `YayeDeacon@2026` |
| 🙏 Elders Council | `elders` | `YayeElders@2026` |

## Fast Deployment Guide (GitHub + NeonDB + Render Free Tier)
1. **Create a new GitHub repository** (e.g., `yaye-church-portal`) and upload all files from this ZIP.
2. **Create a free Neon PostgreSQL database** at [neon.tech](https://neon.tech) and copy the `DATABASE_URL`.
3. **Create a Web Service on Render** ([render.com](https://render.com)):
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment Variables:**
     - `DATABASE_URL` = *(your Neon PostgreSQL connection string)*
     - `SESSION_SECRET` = *(any long random text)*
     - `NODE_ENV` = `production`
4. *(Optional UptimeRobot)* Monitor `https://your-site.onrender.com/ping` — `/ping` never touches NeonDB so your free database compute hours are conserved all month!
