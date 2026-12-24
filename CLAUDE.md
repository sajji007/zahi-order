# Zahi Order aur Zahi Key Maker

Zahi Tech (0301-8820444). Zahi Order: pinjra, welding, furniture jaise order par cheez banane walon ka offline Android app.
Zahi Key Maker: malik (Zahi Tech) ka app jo license keys banata hai. User developer nahi; jawab Roman Urdu mein.

- `shared/` dono apps ka code (crypto, storage, UI). `app/www`, `keymaker/www` har app. Koi framework ya bundler nahi.
- `build.mjs` Capacitor ka Android project banata hai (`out/`, commit nahi hota). `native/WaShare.java` receipt ko WhatsApp chat mein kholta hai.
- `npm test` poora safar browser mein chalata hai. Har push par GitHub Actions test + APK, release tag `test`.
- Nayi category: `app/www/js/data.js`.
- Products: laagat order mein copy hoti hai (`item.costs`), taake product badalne se purane order na badlein. `order.costs` us order ka extra kharcha hai.

- Darzi (`CATS.darzi.naap`): naap `person.naap[]` mein, order par us ki copy `item.naap` (purana order na badle, "dobara order" naya naap leta hai). Naap ke khanay `sets` mein, grahak ke apne `db.saved.naap`.
- Sunar (`CATS.sunar.sona`): `sona.js` mein sara wazan ratti mein (tola 96, 11.664 gram). `item.g` se `regold()` khud `item.rate` aur sone ki laagat (`au:1`) banata hai, haath se na likhein. Purana sona `order.pays` mein `gold` ke sath, galle mein nahi ginta. Sone ka khata `db.gl` (+ diya, - mila), har karat alag. Rate `db.gold`; purane order apna rate rakhte hain, `order.lock === 'deliver'` par delivery ke din ka lagta hai.
- Stock (tayyar maal `product.ready`, warning `product.low`) alag hissa hai: jo na rakhe use home par kuch nazar na aaye, order booking waise hi. Khareedi hui cheez ki laagat `costs:[{buy:1,name:'Khareed'}]` ausat rate par. `sell` screen ek counter order banati hai.
- Purane customer ka naap `autoNaap()` khud lagata hai.
- `drawParchi` (karigar) aur `drawCatalog` par laagat kabhi nahi; parchi par rate aur customer ka number bhi nahi.
- Nayi category Key Maker ke `KAAM` mein bhi jorein, warna us ki license request khulti nahi.

- Karigar `people` mein kind `w` hai; mazdoori laagat mein shamil hai, kharchay mein dobara nahi. Maal "Ban raha" par kam hota hai (`order.used`), "Tayyar" par karigar ka khata. Tayyar maal `product.ready`, `order.ready`. Peechhe jane par sab wapas hota hai.
- Galla `flow()` se nikalta hai, alag se save nahi hota. PIN laga ho to `SECRET` screens band.

- Urdu likhai `app/www/js/lang.js`: Roman lafz ba lafz Urdu. Naya lafz screen par aaye to wahan jorein. Grahak ka likha naam `U()` mein lapetein taake na badle.

- Har len den ki line dabane se edit/delete. Delete `db.trash` mein 30 din rehta hai (`bin`, `untrash`), tabdeeli `db.log` mein (`jot`). Order wala customer mitaya nahi jata, `gone` ho jata hai. Permanent customer: `fixed`.
- TEST keystore aur app id kabhi na badlein, user ko update purani app ke upar chahiye.

## Pakke usool
- License: ECDSA P-256. Private key sirf Key Maker ke andar banti hai. Repo, chat ya log mein KABHI nahi.
- TEST build: id `.test`, khuli keystore, Key Maker ka Public Code app mein haath se jurta hai.
- PROD build: GitHub `prod` release mein bina signature ki APK aur `apksigner.jar` rakhta hai. Dastakhat chat session mein hote hain: keystore `zahi-order-signing.jks` (alias `zahi`, SHA-1 `0C:AC:C1:E6:84:76:BD:2F:55:98:6B:C7:01:4D:C5:7A:44:0C:AA:7F`) user ke paas mehfooz hai, naye session mein us se file mangein. Repo mein kabhi nahi. Zahi Order prod `config.json` ke `publicKey` ke baghair nahi banti. Login ka button hamesha hai; fail ho to Gmail likhne ka khana aata hai. `googleReady` tab true karein jab Google Cloud ka `pk.zahi.order` client chal jaye, phir login cancel karne par yeh khana nahi aata. Test: `node tests/prod.mjs`. App id aur keystore kabhi na badlein, warna update aur Device Code toot jayenge.
- Update se purana data kabhi na toote: `db` mein sirf naye khane jorein.
- Laagat aur munafa receipt par kabhi na aayein. Munafa mein sirf deliver hue order; advance aur delivery kiraya shamil nahi.
- Category pehle order ke baad lock; license ke baad naam aur Gmail bhi lock.

## Web page
- `site/` = https://orderbook.zahi.pk (home) aur `/privacy`. Cloudflare Pages project `zahi-orderbook`, direct upload (git se juda nahi): `site/` badle to us ki files ka zip Cloudflare mein "Create deployment" se dobara dalein. App ke data ka tareeqa badle to `site/privacy.html` bhi badlein.
- DNS record `orderbook` "DNS only" rahe; "Proxied" par user ke internet mein page nahi khulta. zahi.pk ke baqi records na chherein.

## Baqi
- Google Cloud project `zahi-order` (sajji007@gmail.com): Drive API, prod Android client, Branding aur Publish (In production) ho chuke. Jab user bataye ke Gmail login chal gaya to `googleReady: true` kar ke nayi APK dein.
- Prod key aur build ban chuki. Play Store version (Google Play Billing) baad mein.
