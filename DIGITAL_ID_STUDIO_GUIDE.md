# Yaye Local Church Portal — Student-Union Style 3-Tier Digital ID Card System

## ዋና ዋና ባህሪያት
1. **መታወቂያ ማዘጋጀትና Download ማድረግ የሚችለው ጸሐፊው (Secretary) ብቻ ነው:**
   - `/secretary` ዳሽቦርድ ውስጥ **`👑 ID ስቱዲዮ (7 መሪ • ዲያቆን • አባል)`** (`/secretary/id-cards`) ቁልፍ ተጨምሯል።
   - አባላት ሲመዘገቡ ID ቁጥራቸው ይሰጣቸዋል፤ ኦፊሴላዊውን የመታወቂያ ካርድ ግን ጸሐፊው አውርዶ (PNG / PDF) ይሰጣቸዋል።
   - ማንኛውም ሰው በካርዱ ላይ ያለውን QR ኮድ ሲስካን `/verify-member/:code` ላይ የመሪው/ዲያቆኑ/አባሉ ትክክለኛነት ብቻ ይረጋገጣል።

2. **3 የተለያዩ እጅግ ማራኪ Student-Union PVC ዲዛይኖች (ፊት እና ጀርባ — Front & Back):**
   - **👑 የቤተክርስቲያኑ 7 መሪዎች (`leader`):** Imperial Royal Navy & 24K Gold Foil VIP ዲዛይን፣ ክብ የወርቅ ፎቶ ፍሬም ከዘውድ ባጅ ጋር፣ ባለወርቅ የኃላፊነት ሪባን፣ የኢትዮጵያ ቀን መስጫና ማብቂያ፣ QR ኮድ እና የጸሐፊ ፊርማ/ማህተም።
   - **🧺 ዲያቆናት (`deacon`):** Royal Emerald & Warm Amber-Bronze ልዩ የአገልግሎት ዲዛይን፣ ባለማዕዘን Chevron ራስጌ፣ Rounded-Square ፎቶ ፍሬም፣ የተለየ `DEACON • ዲያቆን` ሪባን እና ፊት/ጀርባ QR።
   - **🪪 የቤተክርስቲያን አባላት (`member`):** ለሁሉም አባላት 100% ወጥ/ተመሳሳይ (Uniform) Classic Royal Sapphire Blue & White ዲዛይን።

3. **በ1 ጠቅታ ከፍተኛ ጥራት Download (3x High-Res PNG & Print/PDF):**
   - `⬇️ ፊት ለፊት አውርድ (PNG)`
   - `⬇️ ጀርባውን አውርድ (PNG)`
   - `⬇️ ሁለቱንም በአንድ (PNG)`
   - `🖨️ አትም / Save PDF`

## ወደ GitHub መጫን (5 ፋይሎች)
ZIP-ኡን Extract አድርግና **5ቱን JS ፋይሎች** (`id-card-system.js`, `server.js`, `staff-dashboards.js`, `public-portal.js`, `upgrade-middleware.js`) ወደ GitHub ዋና (`root`) ፎልደር ጫንና **Commit changes** በል።
