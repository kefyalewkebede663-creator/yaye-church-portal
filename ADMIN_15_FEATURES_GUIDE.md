# Yaye Local Church Portal — 15 Admin Features Installation Guide

ይህ ZIP ፋይል 15ቱንም ዘመናዊ የአመራር (Admin Portal) ባህሪያት በ2 ፋይሎች (`server.js` እና `staff-dashboards.js`) አሟልቶ ይዟል።

## የተካተቱት 15 ባህሪያት
1. **የአባላት ፍለጋ፣ ማጣሪያ እና ማስተካከያ** (`/secretary`)
2. **የቤተክርስቲያን ንብረት መዝገብ (Assets Tracker)** (`/chairperson` እና `/secretary`)
3. **የአመራር ስብሰባ ቃለ-ጉባኤ ማህደር (Meeting Minutes)** (`/chairperson`)
4. **ሙሉ የዳታቤዝ ባክአፕ (One-Click JSON Backup)** (`/chairperson/backup.json`)
5. **የወርሃዊ በጀት ዕቅድና ክትትል (80%/100% ማስጠንቀቂያ)** (`/treasurer` እና `/chairperson`)
6. **ኦፊሴላዊ የገቢ ደረሰኝ ማተሚያ ከQR ጋር** (`/finance/receipt/:id`)
7. **የኦዲተር ቀይ ባንዲራና ማስታወሻ (Red-Flag Audit)** (`/auditor` -> `/chairperson`)
8. **የወራት ገቢና ወጪ Trend እና Pie ግራፎች** (`/chairperson`, `/treasurer`, `/auditor`)
9. **የእሁድ ተሳታፊዎች ቆጠራ እና የዕድገት ግራፍ** (`/deacon`)
10. **የሳምንቱ የአገልጋዮች ተረኛ ሰንጠረዥ** (`/secretary` -> `/weekly-roster`)
11. **የሽማግሌዎች ምደባ እና ሚስጥራዊ የክትትል ማስታወሻ** (`/elders`)
12. **የአዲስ አባላት ክትትል (Last 30 Days Follow-Up)** (`/secretary` እና `/elders`)
13. **የቴሌግራም ማስታወቂያ ስርጭት እና በአንድ ጠቅታ ስልክ ቁጥር ኮፒ** (`/secretary`)
14. **የአስተያየት ሳጥን ምላሽና ውሳኔ** (`/secretary`)
15. **የሊቀመንበር አንድ-ገጽ ወርሃዊ Print/PDF ሪፖርት** (`/chairperson/monthly-report`)

## ወደ GitHub መጫን (2 ቀላል ደረጃዎች)
1. ZIP-ኡን Extract አድርግና **`server.js`** እና **`staff-dashboards.js`** ን በGitHub ዋና (`root`) ፎልደር ላይ ተክተህ **Commit changes** በል።
2. Render በ1–2 ደቂቃ ውስጥ አድሶ **Live** ያደርገዋል፤ አዳዲሶቹ የNeonDB ሠንጠረዦች ራሳቸው በአውቶማቲክ ይፈጠራሉ።
