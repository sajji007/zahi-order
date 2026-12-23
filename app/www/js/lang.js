/* Roman Urdu ki screen ko Urdu likhai mein badalta hai. Zaban wohi hai, sirf rasm-ul-khat badalta hai, is liye lafz ba lafz kaafi hai.
   Naya Roman lafz screen par aaye to yahan jorein (tests/run.mjs batata hai kaunsa reh gaya).
   Grahak ka apna likha naam U+2060 ke darmiyan aata hai aur nahi badalta. */
(function () {
  const W = {}, add = (t) => t.trim().split(/\s*\n\s*|\s*;\s*/).forEach((x) => { const i = x.indexOf('='); if (i > 0) x.slice(0, i).split(',').forEach((k) => { W[k.trim()] = x.slice(i + 1).trim(); }); });
  add(`
aage=آگے;aaj=آج;aakhri=آخری;aane=آنے;aap=آپ;aata=آتا;aati=آتی;aaye=آئے;aayi=آئی;aayengi=آئیں گی;aa=آ;abhi=ابھی;account=اکاؤنٹ;ache=اچھے;acha=اچھا;adad=عدد;add=شامل;advance=ایڈوانس;agar=اگر;agla=اگلا;agli=اگلی;agle=اگلے
aik,ek=ایک;almari=الماری;aluminium=ایلومینیم;anday=انڈے;angle=اینگل;apna=اپنا;apne=اپنے;apni=اپنی;app=ایپ;april=اپریل;asal=اصل;asar=اثر;august=اگست;aur=اور;awaaz=آواز;aya=آیا;baar=بار;baat=بات;back=واپس;backup=بیک اپ
badal=بدل;badalna=بدلنا;badalne=بدلنے;badle=بدلے;badlein=بدلیں;badlenge=بدلیں گے;bahar=باہر;baithne=بیٹھنے;ban=بن;bana=بنا;banana=بنانا;banane=بنانے;banaya=بنایا;banaye=بنائے;banayein=بنائیں;band=بند;banega=بنے گا;bani=بنی;bank=بینک;banti=بنتی
baqaya=بقایا;baqi=باقی;barabar=برابر;bartan=برتن;battair=بٹیر;bech=بیچ;bechne=بیچنے;bed=بیڈ;bejha=بھیجا;bhej=بھیج;bheja=بھیجا;bhejein=بھیجیں;bhi=بھی;bhool=بھول;bijli=بجلی;bik=بک;bikne=بکنے;bilkul=بالکل;bina=بغیر;book=بک;booked=بک شدہ
cancel=منسوخ;cash=نقد;cat=بلی;chai=چائے;chahiye=چاہیے;chal=چل;chala=چلا;chalayein=چلائیں;chalein=چلیں;chalta=چلتا;chalti=چلتی;charpai=چارپائی;chaurai=چوڑائی;cheez=چیز;cheezein=چیزیں;cheezon=چیزوں;chhoti=چھوٹی;chhota=چھوٹا;chhor=چھوڑ;chhupayein=چھپائیں
chooza=چوزہ;chuka=چکا;chuki=چکی;chun=چن;chunein=چنیں;clear=صاف;cm=سینٹی میٹر;code=کوڈ;coating=کوٹنگ;copy=کاپی;counter=کاؤنٹر;customer=گاہک;dabayein=دبائیں;dabba=ڈبہ;dafa=دفعہ;dali=ڈالی;daalein=ڈالیں;dana=دانہ;daraz=دراز;darwaza=دروازہ
de=دے;december=دسمبر;deco=ڈیکو;dein=دیں;dekhein=دیکھیں;delete=ڈیلیٹ;deliver=ڈیلیور;delivery=ڈیلیوری;demo=ڈیمو;dena=دینا;deni=دینی;deodar=دیودار;design=ڈیزائن;device=ڈیوائس;dhoondein=ڈھونڈیں;di=دی;dikhane=دکھانے;dikhayein=دکھائیں;dikhegi=دکھے گی;dikhenge=دکھیں گے
dilaye=دلائے;din=دن;dining=ڈائننگ;discount=ڈسکاؤنٹ;diya=دیا;do=دو;dobara=دوبارہ;dog=کتا;dono=دونوں;doosra=دوسرا;doosre=دوسرے;drive=ڈرائیو;dukaan=دکان;dukandar=دکاندار;durust=درست;extra=اضافی;farq=فرق;february=فروری;file=فائل;finish=فنش;fitting=فٹنگ;foam=فوم;folding=فولڈنگ
frame=فریم;ft=فٹ;furniture=فرنیچر;galla=گلہ;galvanized=گیلوانائزڈ;gandagi=گندگی;gate=گیٹ;gauge=گیج;gaya=گیا;gayi=گئی;gaye=گئے;ghalat=غلط;ghar=گھر;ghari=گھڑی;gin=گن;ginay=گنے;ginti=گنتی;gol=گول;grill=گرل;haan=ہاں;haath=ہاتھ;hai=ہے;hain=ہیں;halat=حالت;hamesha=ہمیشہ;handle=ہینڈل;har=ہر
hat=ہٹ;hata=ہٹا;hatayein=ہٹائیں;hi=ہی;hindse=ہندسے;hisaab=حساب;ho=ہو;hoga=ہوگا;home=ہوم;hona=ہونا;honi=ہونی;hone=ہونے;hota=ہوتا;hote=ہوتے;hoti=ہوتی;hua=ہوا;hue=ہوئے;hui=ہوئی;ijazat=اجازت;in=ان;inch=انچ;internet=انٹرنیٹ;is=اس;isay=اسے;isi=اسی;istemal=استعمال
ja=جا;jaali=جالی;jaise=جیسے;jama=جمع;jane=جانے;january=جنوری;jata=جاتا;jate=جاتے;jaye=جائے;jayein=جائیں;jayenge=جائیں گے;jayengi=جائیں گی;jeb=جیب;jis=جس;jo=جو;jorein=جوڑیں;july=جولائی;june=جون;jur=جڑ;jura=جڑا;ka=کا;kaafi=کافی;kaam=کام;kab=کب;kabootar=کبوتر;kahan=کہاں;kaise=کیسے;kal=کل;kam=کم;kapra=کپڑا;kar=کر
karein=کریں;karigar=کاریگر;karne=کرنے;karobar=کاروبار;kaunsa=کون سا;ke=کے;key=کی (Key);kg=کلو;khali=خالی;khana=خانہ;khanay=خانے;kharab=خراب;kharcha=خرچہ;kharchay=خرچے;khareeda=خریدا;khareedna=خریدنا;khargosh=خرگوش;khata=کھاتہ;khatam=ختم;khatay=کھاتے;khirki=کھڑکی;kholein=کھولیں;khud=خود;khudkar=خودکار;khula=کھلا;khuli=کھلی;khulenge=کھلیں گے
ki=کی;kikar=کیکر;kiraya=کرایہ;kis=کس;kisi=کسی;kitna=کتنا;kitne=کتنے;kitni=کتنی;ko=کو;koi=کوئی;koshish=کوشش;kuch=کچھ;kul=کل;kunda=کنڈا;kursi=کرسی;kya=کیا;laagat=لاگت;lacquer=لیکر;lag=لگ;laga=لگا;lagayein=لگائیں;lagi=لگی;lakri=لکڑی;lambai=لمبائی;lasani=لاثانی;late=لیٹ;layein=لائیں;le=لے;lein=لیں;len=لین;den=دین;lena=لینا;license=لائسنس;licensed=لائسنس یافتہ;lifetime=لائف ٹائم
likh=لکھ;likha=لکھا;likhein=لکھیں;likhi=لکھی;list=لسٹ;liya=لیا;liye=لیے;lock=لاک;login=لاگ ان;logo=لوگو;loha=لوہا;maal=مال;maan=مان;maangwate,mangwate=منگواتے;madad=مدد;mahana=ماہانہ;mahina=مہینہ;mahine=مہینے;maker=میکر;malik=مالک;manzilein=منزلیں;march=مارچ;maujooda=موجودہ;mauqa=موقع;may=مئی;mazdoori=مزدوری;mazeed=مزید;mehfooz=محفوظ;mein=میں;menu=مینو;mere=میرے
message=میسج;mic=مائیک;mila=ملا;milayein=ملائیں;milegi=ملے گی;mili=ملی;milte=ملتے;miqdaar=مقدار;mobile=موبائل;muddat=مدت;muft=مفت;mukammal=مکمل;munafa=منافع;murghi=مرغی;naam=نام;naap=ناپ;nahi=نہیں;naya=نیا;naye=نئے;nayi=نئی;nazar=نظر;ne=نے;net=خالص;nikala=نکالا;nikalein=نکالیں;nikali=نکالی;nikle=نکلے;nikli=نکلی;nishaan=نشان;no=نمبر;note=نوٹ;november=نومبر;number=نمبر;nuqsan=نقصان;october=اکتوبر;off=بند
oonchai=اونچائی;order=آرڈر;orders=آرڈر;pahiye=پہیے;paint=پینٹ;pani=پانی;par=پر;parega=پڑے گا;partal=پرتل;paste=پیسٹ;pata=پتہ;patti=پٹی;pehchaan=پہچان;pehla=پہلا;pehle=پہلے;pehli=پہلی;peshgi=پیشگی;petrol=پیٹرول;phir=پھر;pichla=پچھلا;pinjra=پنجرہ;pinjray=پنجرے;pipe=پائپ;plywood=پلائی;pohanche=پہنچے;polish=پالش;poochhe=پوچھے;poora=پورا;poore=پورے;poori=پوری;portion=پورشن;powder=پاؤڈر;product=پروڈکٹ;products=پروڈکٹس;profit=منافع;public=پبلک;purana=پرانا;purane=پرانے;purani=پرانی
qabzay=قبضے;qadam=قدم;qareeb=قریب;qeemat=قیمت;quotation=کوٹیشن;rabta=رابطہ;raha=رہا;rahe=رہے;rahegi=رہے گی;rahi=رہی;railing=ریلنگ;rakha=رکھا;rakhe=رکھے;rakhein=رکھیں;rakhi=رکھی;rakhna=رکھنا;rakhte=رکھتے;rang=رنگ;raqam=رقم;rate=ریٹ;receipt=رسید;red=ریڈ;oxide=آکسائیڈ;reh=رہ;register=رجسٹر;registration=رجسٹریشن;reminder=یاد دہانی;report=رپورٹ;riayat=رعایت;rod=راڈ;rokein=روکیں;roman=رومن;ruka=رکا;saal=سال
sab=سب;safaid=سفید;sabz=سبز;sahi=صحیح;saka=سکا;sakte=سکتے;sale=سیل;saman=سامان;samajh=سمجھ;sariya=سریا;sath=ساتھ;save=محفوظ;se=سے;seedha=سیدھا;seerhi=سیڑھی;september=ستمبر;settings=سیٹنگز;setup=سیٹ اپ;shakal=شکل;shamil=شامل;shed=شیڈ;sheesha=شیشہ;sheesham=شیشم;sheet=شیٹ;showcase=شوکیس;shuru=شروع;side=سائیڈ;sirf=صرف;size=سائز;sofa=صوفہ;stand=اسٹینڈ;stock=اسٹاک;storage=اسٹوریج;supplier=سپلائر;taake=تاکہ;taala=تالا;taalay=تالے;taar=تار;table=ٹیبل;tadaad=تعداد;tafseel=تفصیل;tak=تک;taraf=طرف;tareekh=تاریخ
tasveer=تصویر;tasveerein=تصویریں;tayyar=تیار;test=ٹیسٹ;thi=تھی;to=تو;toot=ٹوٹ;tota=طوطا;total=ٹوٹل;tray=ٹرے;udhaar=ادھار;un=ان;upar=اوپر;urdu=اردو;us=اس;usi=اسی;wala=والا;wale=والے;wali=والی;walon=والوں;wapas=واپس;wapsi=واپسی;warning=وارننگ;wasooli=وصولی;wazan=وزن;welding=ویلڈنگ;wohi=وہی;ya=یا;yaad=یاد;dehani=دہانی;yahan=یہاں;yeh=یہ;zaban=زبان;zaroor=ضرور;zaroori=ضروری;zyada=زیادہ;ga=گا;gi=گی;ge=گے;neeche=نیچے;baad=بعد;bhar=بھر;bhejne=بھیجنے;bot=بہت;custom=کسٹم;kaghaz=کاغذ;jaise=جیسے;loha=لوہا;pay=ادائیگی;damage=ٹوٹ پھوٹ;mdf=ایم ڈی ایف;excel=ایکسل;menu=مینو;chalta=چلتا;aap=آپ;hoti=ہوتی;jagah=جگہ;tarah=طرح;bari=بڑی;bara=بڑا;safai=صفائی;khargosh=خرگوش;len=لین;ganda=گندا;sakta=سکتا;sakti=سکتی;maah=ماہ;hafta=ہفتہ;az=از;galle=گلے;hogi=ہوگی;itni=اتنی;na=نہ;qism=قسم;barhe=بڑھے;permanent=مستقل;badal=بدل;badla=بدلا;badli=بدلی;tabdeeli=تبدیلی;record=ریکارڈ;khareedari=خریداری;itne=اتنے;tareekhein=تاریخیں;la=لا;laya=لایا;mehfooz=محفوظ;rahenge=رہیں گے;nikal=نکل;tha=تھا;khul=کھل;gharelu=گھریلو
`);
  const KEEP = /Zahi (?:Order|Tech|Key Maker)|Key Maker|Google(?: Drive)?|WhatsApp(?: Business)?|JazzCash|Easypaisa|Gmail|SMS|PDF|PIN|[^\s\u2060]+@[^\s\u2060]+|ZO-[A-Z0-9-]+|03xx-x+|\u2060[^\u2060]*\u2060/g;
  const seen = new Set();
  let on = false;
  const word = (w) => { const k = w.toLowerCase(); if (Object.prototype.hasOwnProperty.call(W, k)) return W[k]; if (w.length > 1 && w !== 'Rs') { if (!seen.has(k)) { seen.add(k); if (window.__miss) window.__miss(w); } } return w; };
  const tr = (t) => {
    if (!/[A-Za-z]/.test(t)) return t.includes('\u2060') ? t : t;
    let hit = false, out = '', last = 0;
    const part = (s) => s.replace(/[A-Za-z]+/g, (w) => { const u = word(w); if (u !== w) hit = true; return u; });
    for (const m of t.matchAll(KEEP)) { out += part(t.slice(last, m.index)) + '\u0001' + m[0] + '\u0002'; last = m.index + m[0].length; }
    out += part(t.slice(last));
    if (!hit) return t;
    return out.split(/(\u0001[^\u0002]*\u0002)/).map((s) => (s[0] === '\u0001' ? '\u2068' + s.slice(1, -1) + '\u2069' : s.replace(/,(?!\d)/g, '،').replace(/\?/g, '؟').replace(/\d+(?:-\d+)+/g, '\u2066$&\u2069'))).join('');
  };
  const SKIP = /^(SCRIPT|STYLE|OPTION|TEXTAREA)$/;
  const walk = (n) => {
    if (n.nodeType === 3) { if (n.parentNode && SKIP.test(n.parentNode.nodeName)) return; const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; return; }
    if (n.nodeType !== 1 || SKIP.test(n.nodeName) && n.nodeName !== 'TEXTAREA') return;
    for (const a of ['placeholder', 'aria-label']) { const v = n.getAttribute(a); if (v) { const u = tr(v); if (u !== v) n.setAttribute(a, u); } }
    n.childNodes.forEach(walk);
  };
  const ob = new MutationObserver((l) => l.forEach((m) => (m.type === 'characterData' ? walk(m.target) : m.addedNodes.forEach(walk))));
  window.Lang = { tr, set(v) { on = v; ob.disconnect(); document.documentElement.dir = on ? 'rtl' : 'ltr'; document.documentElement.lang = on ? 'ur' : 'ur-Latn'; if (on) { ob.observe(document.body, { childList: true, subtree: true, characterData: true }); walk(document.body); } } };
})();
