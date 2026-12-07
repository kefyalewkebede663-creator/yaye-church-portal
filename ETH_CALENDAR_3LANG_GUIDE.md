# Yaye Local Church Portal — Ethiopian Calendar Auto-Stamp + Full 3-Language (AM / EN / SID) Update

## ምን ተጨመረ?
1. **ገንዘብ ያዥ (`/treasurer`) — በራሱ የኢትዮጵያ ቀንና ሰዓት መመዝገብ:**
   - ገቢ (`Income`) ወይም ወጪ (`Expense`) ሲመዘገብ፣ ልዩ ስጦታ ሲጸድቅ ወይም የወጪ ጥያቄ ሲጸድቅ ሲስተሙ በራሱ የአዲስ አበባን (EAT) **ትክክለኛ የኢትዮጵያ ቀን (E.C.) እና የኢትዮጵያ ሰዓት** ዳታቤዝ ውስጥ (`eth_date`, `eth_time`) ይመዘግባል።
   - በገንዘብ ያዥ መዝገብ፣ በኦዲተር ዳሽቦርድ፣ በኦፊሴላዊ የገቢ/ወጪ ደረሰኝ (`/finance/receipt/:id`) እና በExcel/CSV Export (`/export/finance.csv`) ላይ በግልጽ ይታያል።
2. **ዲያቆናት (`/deacon`) — በራሱ የኢትዮጵያ ቀንና ሰዓት መመዝገብ:**
   - የሳምንት መባ ቆጠራ (`deacon_offerings`) እና የተሳታፊዎች ቆጠራ (`service_attendance`) ሲመዘገብ ሲስተሙ በራሱ **የኢትዮጵያ ቀንና ሰዓት** ይይዛል፤ በዲያቆናት ሠንጠረዥና በኦዲተር ማመሳከሪያ ላይም ይታያል።
3. **በሁሉም 10 ዳሽቦርዶች ላይ በ1 ጠቅታ 3 ቋንቋ መቀየሪያ (`🇪🇹 አማርኛ | 🇬🇧 English | 🌿 Sidaamu Afoo`):**
   - በ6ቱ የመሪዎች ዳሽቦርዶች (`/chairperson`, `/secretary`, `/treasurer`, `/auditor`, `/deacon`, `/elders`) እና በ5ቱ የህዝብ ገጾች + የህትመት ገጾች ላይ የ3 ቋንቋ መቀየሪያ ባር ተገጥሟል።
   - አንድ ጊዜ ቋንቋ ሲመረጥ በCookie ስለሚያዝ በሁሉም ዳሽቦርዶች ላይ ሁሉም ርዕሶች፣ ቁልፎች፣ ሠንጠረዦች፣ ቀኖች እና መልዕክቶች በአንድ ጠቅታ ይቀየራሉ!

## ወደ GitHub መጫን (2 ደረጃዎች)
1. ZIP-ኡን Extract አድርግና **6ቱን JS ፋይሎች** (`trilingual-ethiopian.js`, `server.js`, `upgrade-middleware.js`, `church-22-features.js`, `public-portal.js`, `staff-dashboards.js`) ወደ GitHub ዋና (`root`) ፎልደር ጫንና **Commit changes** በል።
2. Render በ1–2 ደቂቃ ውስጥ **Live** እንዳደረገው በሁሉም ዳሽቦርዶች ላይ 3ቱን ቋንቋዎች እና የኢትዮጵያ ቀንና ሰዓት መሞከር ትችላለህ!
