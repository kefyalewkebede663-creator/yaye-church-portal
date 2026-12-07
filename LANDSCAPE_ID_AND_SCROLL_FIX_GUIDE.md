# Yaye Local Church Portal — Landscape PVC ID Card + Mobile Left/Right Scroll Fix

## የተስተካከሉት 2 ዋና ነገሮች
1. **ልክ እንደላክከው Screenshot (Landscape PVC ID Card — ፊት እና ጀርባ):**
   - ከላይ የኢትዮጵያ ሰንደቅ ዓላማ ባለ3 ቀለም መስመር (አረንጓዴ • ቢጫ • ቀይ)።
   - **ፊት ለፊት:** ሎጎ በግራ፣ የቤተክርስቲያን ስም በአማርኛና እንግሊዝኛ በመሃል፣ የID ባጅ በቀኝ፤ ከታች በግራ ፎቶ በቀኝ ሙሉ ስም፣ ID ቁጥር፣ ዘርፍ፣ ቀጠና እና ስልክ።
   - **ጀርባ:** በግራ ትልቅ የ`SCAN TO VERIFY` QR ኮድ፣ በቀኝ የእንግሊዝኛና አማርኛ ማረጋገጫ፣ `Emergency:` ተጠሪ እና `Chairperson Signature:`።
   - **3 የተለያዩ ደረጃዎች:**
     - **👑 7 መሪዎች:** Royal Navy + 24K Gold Foil VIP ዲዛይን (`👑 LEADER ID`)
     - **🧺 ዲያቆናት:** Royal Emerald + Warm Amber ዲዛይን (`🧺 DEACON ID`)
     - **🪪 አባላት:** ልክ እንደ Screenshot-ኡ Royal Blue -> Warm Amber ወጥ/ተመሳሳይ ዲዛይን (`MEMBER ID`)
   - መታወቂያ መፍጠርና **Download (Front PNG / Back PNG / Both PNG / PDF)** ማድረግ የሚችለው **ጸሐፊው (Secretary)** ብቻ ነው።

2. **በስልክ ወደ ግራ/ቀኝ ሲጎተት መቆረጥና አለመጎተት (Horizontal Scroll Fix):**
   - ካርዶችን ይቆርጥ የነበረው `overflow: hidden` ተነስቶ በሁሉም 10 ዳሽቦርዶች ላይ ሁሉም ሠንጠረዦች (`table`) እና የዳሽቦርድ ሜኑዎች በስልክ ወደ ግራና ቀኝ በለስላሳ ሁኔታ (`-webkit-overflow-scrolling: touch`) እንዲጎተቱ ተስተካክሏል።

## ወደ GitHub መጫን (2 ፋይሎች ብቻ!)
ZIP-ኡን Extract አድርግና **`id-card-system.js`** እና **`upgrade-middleware.js`** ን ወደ GitHub ዋና (`root`) ፎልደር ጫንና **Commit changes** በል።
