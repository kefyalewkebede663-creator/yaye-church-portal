/**
 * i18n.js — Trilingual Localization (Amharic, English, Sidaamu Afoo) + Ethiopian Calendar Utility
 * Ethiopia Misgana Evangelical Church — Yaye Local Church
 */

const LANGS = ['am', 'en', 'sid'];
const normLang = (l) => LANGS.includes(String(l || '').toLowerCase()) ? String(l).toLowerCase() : 'am';

// Accurate Ethiopian Calendar conversion from Gregorian Date (EAT UTC+3)
const EC_MONTHS = {
    am: ['መስከረም','ጥቅምት','ኅዳር','ታኅሣሥ','ጥር','የካቲት','መጋቢት','ሚያዝያ','ግንቦት','ሰኔ','ሐምሌ','ነሐሴ','ጳጉሜ'],
    en: ['Meskerem','Tikimt','Hidar','Tahsas','Tir','Yekatit','Megabit','Miazia','Ginbot','Sene','Hamle','Nehase','Pagume'],
    sid: ['Meskerem','Tikimt','Hidar','Tahsas','Tir','Yekatit','Megabit','Miazia','Ginbot','Sene','Hamle','Nehase','Pagume']
};
const EC_DAYS = {
    am: ['እሑድ','ሰኞ','ማክሰኞ','ረቡዕ','ሐሙስ','ዓርብ','ቅዳሜ'],
    en: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],
    sid: ['Sambata','Sanyo','Maksanyo','Roobe','Hamuse','Arbe','Qidaame']
};

function toEthiopianDate(dateObj) {
    const d = dateObj ? new Date(dateObj.getTime() + 3 * 3600 * 1000) : new Date(Date.now() + 3 * 3600 * 1000);
    const gy = d.getUTCFullYear(), gm = d.getUTCMonth() + 1, gd = d.getUTCDate();
    // Julian Day Number (Gregorian)
    const a = Math.floor((14 - gm) / 12);
    const y = gy + 4800 - a;
    const m = gm + 12 * a - 3;
    const jdn = gd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
    // Ethiopian Epoch JDN = 1723856
    const r = (jdn - 1723856) % 1461;
    const n = (r % 365) + 365 * Math.floor(r / 1460);
    const ey = 4 * Math.floor((jdn - 1723856) / 1461) + Math.floor(r / 365) - Math.floor(r / 1460);
    const em = Math.floor(n / 30) + 1;
    const ed = (n % 30) + 1;
    const dow = d.getUTCDay();
    return { year: ey, month: em, day: ed, dow, gy, gm, gd };
}

function formatEthiopianDate(lang, dateObj) {
    const l = normLang(lang);
    const e = toEthiopianDate(dateObj);
    const mName = (EC_MONTHS[l] || EC_MONTHS.en)[Math.max(0, Math.min(12, e.month - 1))];
    const dName = (EC_DAYS[l] || EC_DAYS.en)[e.dow];
    const era = l === 'am' ? 'ዓ.ም' : 'E.C.';
    return `${dName}፣ ${mName} ${e.day}፣ ${e.year} ${era}`;
}

function addisNowIso() {
    return new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

const DICT = {
    am: {
        churchName: 'የኢትዮጵያ ምስጋና ወንጌላዊት ቤተክርስቲያን',
        branchName: 'ያዬ አጥቢያ ቤተክርስቲያን',
        motto: '«ወደ ዓለም ሁሉ ሂዱ ወንጌልንም ለፍጥረት ሁሉ ስበኩ» — ማርቆስ 16:15',
        portalSub: 'ባለ 10 ዳሽቦርድ ዘመናዊ የቤተክርስቲያን አስተዳደርና አገልግሎት ፖርታል',
        home: '🏠 ዋና ገጽ',
        login: '🔐 መግቢያ',
        logout: '🚪 ውጣ',
        staffLoginTitle: 'የቤተክርስቲያን አመራር መግቢያ',
        username: 'የተጠቃሚ ስም (Username)',
        password: 'የይለፍ ቃል (Password)',
        role: 'የሥራ ድርሻ (Role)',
        signInBtn: '🔐 ወደ ዳሽቦርድ ግባ',
        invalidLogin: 'የተጠቃሚ ስም ወይም የይለፍ ቃል ትክክል አይደለም።',
        staffBadge: '🔐 በLogin የሚከፈት',
        openBadge: '🔓 ለሁሉም ቀጥታ ክፍት',
        openPlusLogin: '🔓 ቀጥታ + 🔐 ሽማግሌ Login',
        enterPortal: 'ክፈት →',
        backHome: '← ወደ ዋናው ገጽ',
        save: '💾 አስቀምጥ',
        submit: '📤 ላክ / መዝግብ',
        printPdf: '🖨️ ፕሪንት / PDF',
        exportCsv: '📥 Excel (CSV)',
        approve: '✅ አጽድቅ',
        reject: '❌ ውድቅ አድርግ',
        delete: '🗑️ አጥፋ',
        status: 'ሁኔታ',
        date: 'ቀን',
        amount: 'መጠን (ብር)',
        notes: 'ማብራሪያ / ማስታወሻ',
        phone: 'ስልክ ቁጥር',
        fullName: 'ሙሉ ስም',
        // 10 Dashboards
        d1Title: '1. የቤተክርስቲያኑ ሰብሳቢ',
        d1Desc: 'ሁሉንም 9 ዳሽቦርዶች በአንድ ላይ መቆጣጠሪያ፣ አመራር Account/Password፣ አባላት፣ ፋይናንስ፣ ኦዲት እና Backup።',
        d2Title: '2. ጸሐፊ (Secretary)',
        d2Desc: 'ቃለ-ጉባኤ፣ የአባላት መዝገብ፣ Digital ID Card፣ የጥምቀት/ጋብቻ/ሽኝት ሰርተፊኬቶች፣ ማስታወቂያና ንብረት።',
        d3Title: '3. ገንዘብ ያዥ (Treasurer)',
        d3Desc: 'የገቢና ወጪ መዝገብ (Cashbook)፣ የዲያቆናት መባ ርክክብ፣ የልዩ ስጦታ ማጽደቂያ፣ ባንክ አካውንት እና ደረሰኝ።',
        d4Title: '4. ኦዲተር (Auditor)',
        d4Desc: 'ሁሉንም ገቢ፣ ወጪ፣ መባ፣ ልዩ ስጦታና ንብረት በግልጽ መመርመር፣ ልዩነት ማወቂያ እና የኦዲት ሪፖርት።',
        d5Title: '5. ዲያቆን — መባ መሰብሰቢያ',
        d5Desc: 'የሰንበትና ልዩ መባ/አሥራት ቆጠራ (ከ2ኛ ዲያቆን ምስክር ጋር)፣ ለገንዘብ ያዥ ማስረከቢያ፣ Attendance እና ርኅራኄ።',
        d6Title: '6. ልዩ ስጦታ መስጫ',
        d6Desc: 'ለሕንፃ፣ ለወንጌል፣ ለመዘምራንና ለእርዳታ በባንክ/Telebirr የሚሰጥ ልዩ ስጦታ መላኪያ (ያለ Login)።',
        d7Title: '7. አስተያየት መስጫ',
        d7Desc: 'በስም ወይም በሚስጥር (Anonymous) የማሻሻያ ሐሳብ፣ ጥያቄ ወይም ምስጋና ቀጥታ ለሰብሳቢውና ለሽማግሌዎች መላኪያ።',
        d8Title: '8. የሽማግሌዎች መጠየቂያ / መፈለጊያ',
        d8Desc: 'የጸሎት፣ የቤተሰብ ምክር፣ የእርቅ፣ የቤት/ሆስፒታል ጉብኝት እና የጥምቀት/ጋብቻ ቀጠሮ መጠየቂያ + የሽማግሌዎች ዳሽቦርድ።',
        d9Title: '9. የአባልነት መሙያ ፎርም',
        d9Desc: 'አዲስና ነባር አባላት ሙሉ መረጃቸውን ከፎቶ ጋር የሚሞሉበት (ሲጸድቅ QR Digital ID ይሰጣል)።',
        d10Title: '10. ሁሉም ሰው የሚያነበው ዳሽቦርድ',
        d10Desc: 'የቤተክርስቲያን ማስታወቂያዎች፣ ሳምንታዊ ፕሮግራም፣ የዕለቱ ጥቅስ፣ ስብከቶች፣ አገልግሎቶችና የባንክ መረጃ።',
        ministries: ['መዘምራን (Choir)', 'ወጣቶች (Youth)', 'ሴቶች (Women)', 'ሰንበት ት/ቤት (Sunday School)', 'ወንጌል ሥርጭት (Evangelism)', 'ጸሎትና ምልጃ (Prayer)', 'ዲያቆናት (Deacons)', 'አጠቃላይ ምዕመን (General Member)'],
        verses: [
            '«እግዚአብሔር እረኛዬ ነው፥ የሚያሳጣኝም የለም።» — መዝሙር 23:1',
            '«በእግዚአብሔር ታመን፥ መልካምንም አድርግ።» — መዝሙር 37:3',
            '«ኃይልን በሚሰጠኝ በክርስቶስ ሁሉን እችላለሁ።» — ፊልጵስዩስ 4:13',
            '«እግዚአብሔርን ስለማይነገር ስጦታው እናመሰግነዋለን።» — 2 ቆሮንቶስ 9:15'
        ]
    },
    en: {
        churchName: 'Ethiopia Misgana Evangelical Church',
        branchName: 'Yaye Local Church',
        motto: '"Go into all the world and preach the gospel to all creation." — Mark 16:15',
        portalSub: '10-Dashboard Digital Church Management & Ministry Portal',
        home: '🏠 Home',
        login: '🔐 Staff Login',
        logout: '🚪 Logout',
        staffLoginTitle: 'Church Leadership & Staff Login',
        username: 'Username',
        password: 'Password',
        role: 'Leadership Role',
        signInBtn: '🔐 Sign In to Dashboard',
        invalidLogin: 'Invalid username or password. Please try again.',
        staffBadge: '🔐 Password Protected',
        openBadge: '🔓 Direct Open (No Login)',
        openPlusLogin: '🔓 Open Request + 🔐 Elders Login',
        enterPortal: 'Open →',
        backHome: '← Back to Home',
        save: '💾 Save',
        submit: '📤 Submit',
        printPdf: '🖨️ Print / PDF',
        exportCsv: '📥 Export Excel (CSV)',
        approve: '✅ Approve',
        reject: '❌ Reject',
        delete: '🗑️ Delete',
        status: 'Status',
        date: 'Date',
        amount: 'Amount (ETB)',
        notes: 'Notes / Details',
        phone: 'Phone Number',
        fullName: 'Full Name',
        d1Title: '1. Church Chairperson (Super Admin)',
        d1Desc: 'Master oversight of all 9 dashboards, staff accounts & passwords, member approvals, finance, audit & backup.',
        d2Title: '2. Church Secretary',
        d2Desc: 'Meeting minutes, member registry, QR Digital Member IDs, Baptism/Marriage/Transfer certificates, announcements & assets.',
        d3Title: '3. Church Treasurer',
        d3Desc: 'Daily income & expense cashbook, verify deacon offering handovers, approve special gifts, bank accounts & receipts.',
        d4Title: '4. Church Auditor',
        d4Desc: 'Transparent audit of cashbook, offerings, special gifts & assets, discrepancy checks & formal audit reports.',
        d5Title: '5. Deacon — Offering Collection',
        d5Desc: 'Sunday & special offering/tithe counting (with 2nd witness), Treasurer handover slips, attendance & compassion aid.',
        d6Title: '6. Special Gifts & Giving',
        d6Desc: 'Direct giving portal for building, evangelism, choir & charity with live church Bank/Telebirr details (No Login).',
        d7Title: '7. Suggestion Box',
        d7Desc: 'Send ideas, feedback, concerns, or thanksgiving directly (named or anonymous) to Chairperson & Elders.',
        d8Title: '8. Elders & Pastoral Care',
        d8Desc: 'Direct prayer, family counseling, reconciliation & home/hospital visit requests + Confidential Elders Dashboard.',
        d9Title: '9. Membership Registration Form',
        d9Desc: 'Direct online membership registration with photo, ministry & cell group (auto QR Digital Member ID on approval).',
        d10Title: '10. Public Church Reading Hub',
        d10Desc: 'Open to everyone: church announcements, weekly worship schedule, daily verse, sermons, ministries & bank info.',
        ministries: ['Choir / Worship', 'Youth Ministry', 'Women Ministry', 'Sunday School', 'Evangelism & Missions', 'Prayer & Intercession', 'Deacons Ministry', 'General Member'],
        verses: [
            '"The LORD is my shepherd; I shall not want." — Psalm 23:1',
            '"Trust in the LORD and do good." — Psalm 37:3',
            '"I can do all things through Christ who strengthens me." — Philippians 4:13',
            '"Thanks be to God for His indescribable gift!" — 2 Corinthians 9:15'
        ]
    },
    sid: {
        churchName: 'Itophiyu Misgana Wongelawite Beetekiristiyane',
        branchName: 'Yaye Axxibiya Beetekiristiyane',
        motto: '«Alame baalara hadhe kalaqama baalaho dancha duduwo sabbakke!» — Marqoosi 16:15',
        portalSub: '10 Daashboorde Afi\'rino Beetekiristiyanete Gashshootinna Owaante Poortaale',
        home: '🏠 Umi Qoola',
        login: '🔐 Eate (Login)',
        logout: '🚪 Fuli',
        staffLoginTitle: 'Beetekiristiyanete Massagaano Eate Qoola',
        username: 'Horonsi\'raanchu Su\'ma (Username)',
        password: 'Mishiitete Qaale (Password)',
        role: 'Loosu Qeecha (Role)',
        signInBtn: '🔐 Daashboordete E\'i',
        invalidLogin: 'Su\'mu woy mishiitete qaali garire di\'ikkino.',
        staffBadge: '🔐 Password-inni Fanamanno',
        openBadge: '🔓 Baalaho Faanote (No Login)',
        openPlusLogin: '🔓 Faanote + 🔐 Geerru Login',
        enterPortal: 'Fani →',
        backHome: '← Umi Qoolira Higi',
        save: '💾 Suuqi',
        submit: '📤 Soyi / Borreessi',
        printPdf: '🖨️ Print / PDF',
        exportCsv: '📥 Excel (CSV)',
        approve: '✅ Fajji',
        reject: '❌ Giwi',
        delete: '🗑️ Huni',
        status: 'Gara',
        date: 'Barra',
        amount: 'Bikka (Birra)',
        notes: 'Xawishsha',
        phone: 'Silkete Kiiro',
        fullName: 'Wo\'ma Su\'ma',
        d1Title: '1. Beetekiristiyanete Songaaficho (Chairperson)',
        d1Desc: '9-nke daashboorde baala mitteenni la\'anno, massagaanote Account/Password, miilla, woxenna oodite gashshoote.',
        d2Title: '2. Borreessaanchu (Secretary)',
        d2Desc: 'Gambooshshu qaale-gubae, miillate borro, Digital ID Card, Cuuamatenna Adhamate waraqata, egensiishshanna jiro.',
        d3Title: '3. Woxu Amadaanchu (Treasurer)',
        d3Desc: 'Eannonninna fulanno woxi borro (Cashbook), diyaaqonootu meba adha, baxxino elto fajja, baankete akawuntenna darasanya.',
        d4Title: '4. Ooditercho (Auditor)',
        d4Desc: 'Woxu eannonninna fulanno, meba, baxxino eltonna jiro baala qullaawimmatenni buuxanna ooditete ripoorte qixxeessa.',
        d5Title: '5. Diyaaqone — Meba Gamba Assate',
        d5Desc: 'Sambatunninna baxxino pirogiraame meba/asiraate kiira (2kki diyaaqone naqaashshi ledo), rikkibbinna ma\'late kiira.',
        d6Title: '6. Baxxino Elto Uyte (Special Gifts)',
        d6Desc: 'Minu ijaarsa, wongelu looso, faarsaanotenna kaa\'lote baankete/Telebirr widoonni baxxino elto soyate (Login nookkiha).',
        d7Title: '7. Hedo Uyte (Suggestion Box)',
        d7Desc: 'Su\'makki kulate woy maaxatenni (Anonymous) woyyeessate hedo, xa\'mo woy galata songaafichohonna geerruho soyate.',
        d8Title: '8. Beetekiristiyanete Geerri Xa\'mo',
        d8Desc: 'Huucatto, maate amaale, araara, minunni/hospitaalete towaatto xa\'mate + Geerru mishiitete Daashboorde.',
        d9Title: '9. Miillimmate Borreessama Foorme',
        d9Desc: 'Haarunna akkala miilla wo\'ma mashalaqqensa su\'mu, suuretto, owaantenninna gaamote ledo borreessidhanno qoola.',
        d10Title: '10. Baalu Manni Nabbawanno Daashboorde',
        d10Desc: 'Baalaho faanote: beetekiristiyanete egensiishsha, lamalate pirogiraame, barru qummeeshsha, sabbakatenna baankete mashalaqqe.',
        ministries: ['Faarsaano (Choir)', 'Wedella (Youth)', 'Meento (Women)', 'Sambatu Rosi Mine (Sunday School)', 'Wongelu Halashsha (Evangelism)', 'Huucatto (Prayer)', 'Diyaaqonoota (Deacons)', 'Miila (General Member)'],
        verses: [
            '«Kaaliiqi allaalaanchoho; aanaho mitto coye dihoolamanno.» — Faarso 23:1',
            '«Kaaliiqira addaxxi, danchareno assi.» — Faarso 37:3',
            '«Wolqa aannoehunni Kiristoosinni baalankare dandeemmo.» — Filiphisiyusi 4:13',
            '«Kula dandiinannikki eltosi daafira Magano galanteemmo!» — 2 Qorontoosi 9:15'
        ]
    }
};

function t(lang, key) {
    const l = normLang(lang);
    return (DICT[l] && DICT[l][key]) || DICT.en[key] || key;
}

function getVerseOfTheDay(lang) {
    const l = normLang(lang);
    const list = (DICT[l] && DICT[l].verses) || DICT.en.verses;
    const dayIdx = Math.floor((Date.now() + 3 * 3600 * 1000) / 86400000) % list.length;
    return list[dayIdx];
}

module.exports = { LANGS, normLang, DICT, t, toEthiopianDate, formatEthiopianDate, addisNowIso, getVerseOfTheDay };
