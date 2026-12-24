// node build.mjs            -> dono apps ka Android project (out/<app>/android)
// node build.mjs test       -> sirf web hissa, browser mein test ke liye
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = import.meta.dirname, webOnly = process.argv[2] === 'test';
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'config.json'), 'utf8'));
const TEST = process.env.CHANNEL !== 'prod', build = process.env.BUILD_NUMBER || '1';
const VERSION = `${cfg.version}.${build}`;
// PROD: yahan APK bina signature ke banti hai. Pakki signing key repo ya GitHub par nahi, dastakhat baad mein alag hote hain.
const KEY = process.env.PUBLIC_KEY || cfg.publicKey, SIGN = !!process.env.ZAHI_KEYSTORE;
const edit = (f, ...subs) => {
  let s = fs.readFileSync(f, 'utf8');
  for (const [a, b] of subs) { if (!s.includes(a)) throw new Error(`${f}: "${a}" nahi mila`); s = s.replace(a, b); }
  fs.writeFileSync(f, s);
};

for (const [dir, a] of Object.entries(cfg.apps)) {
  if (!TEST && dir === 'app' && !KEY) { console.log('Zahi Order (PROD) chhor di: config.json mein publicKey nahi'); fs.rmSync(path.join(root, 'out', dir), { recursive: true, force: true }); continue; }
  const out = path.join(root, 'out', dir), www = path.join(out, 'www');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.join(www, 'fonts'), { recursive: true });
  fs.cpSync(path.join(root, dir, 'www'), www, { recursive: true });
  for (const f of ['core.js', 'ui.css']) fs.copyFileSync(path.join(root, 'shared', f), path.join(www, f));
  const nm = path.join(root, 'node_modules');
  fs.copyFileSync(path.join(nm, '@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2'), path.join(www, 'fonts/outfit.woff2'));
  fs.copyFileSync(path.join(nm, '@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2'), path.join(www, 'fonts/barlow-condensed.woff2'));
  fs.copyFileSync(path.join(nm, '@fontsource-variable/noto-naskh-arabic/files/noto-naskh-arabic-arabic-wght-normal.woff2'), path.join(www, 'fonts/naskh.woff2'));
  fs.writeFileSync(path.join(www, 'config.js'), `window.CONFIG = ${JSON.stringify({ VERSION, TEST, PUBLIC_KEY: TEST ? '' : KEY, GOOGLE: !!cfg.googleReady })};\n`);
  fs.writeFileSync(path.join(www, 'index.html'), `<!doctype html>
<html lang="ur-Latn">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="${a.color}">
<title>${a.name}</title>
<link rel="stylesheet" href="ui.css">
</head>
<body>
<div id="app"></div>
<script src="config.js"></script>
<script src="core.js"></script>
${a.scripts.map((s) => `<script src="js/${s}.js"></script>`).join('\n')}
</body>
</html>
`);
  if (webOnly) continue;

  const id = a.id + (TEST ? '.test' : ''), label = a.name + (TEST ? ' Test' : '');
  fs.writeFileSync(path.join(out, 'capacitor.config.json'), JSON.stringify({ appId: id, appName: label, webDir: 'www', backgroundColor: a.color }));
  fs.copyFileSync(path.join(root, 'package.json'), path.join(out, 'package.json'));
  fs.symlinkSync(nm, path.join(out, 'node_modules'));
  execFileSync('node', [path.join(nm, '@capacitor/cli/bin/capacitor'), 'add', 'android'], { cwd: out, stdio: 'inherit' });

  const and = path.join(out, 'android'), main = path.join(and, 'app/src/main'), res = path.join(main, 'res'), java = path.join(main, 'java', ...id.split('.'));
  const own = dir === 'app' ? ['WaShare', 'GDrive'] : ['WaShare'];
  for (const c of own) fs.writeFileSync(path.join(java, c + '.java'), fs.readFileSync(path.join(root, `native/${c}.java`), 'utf8').replace('__PKG__', id));
  edit(path.join(java, 'MainActivity.java'), ['super.onCreate(', own.map((c) => `registerPlugin(${c}.class);\n        `).join('') + 'super.onCreate(']);
  if (dir === 'app') edit(path.join(and, 'app/build.gradle'), ['dependencies {', 'dependencies {\n    implementation "com.google.android.gms:play-services-auth:21.6.0"']);
  fs.writeFileSync(path.join(res, 'xml/backup_old.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<full-backup-content>\n    <include domain="file" path="auto.json" />\n</full-backup-content>\n');
  fs.writeFileSync(path.join(res, 'xml/backup_new.xml'), '<?xml version="1.0" encoding="utf-8"?>\n<data-extraction-rules>\n    <cloud-backup><include domain="file" path="auto.json" /></cloud-backup>\n    <device-transfer><include domain="file" path="auto.json" /></device-transfer>\n</data-extraction-rules>\n');
  const mic = dir === 'app' ? '    <uses-permission android:name="android.permission.RECORD_AUDIO" />\n    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />\n    <uses-feature android:name="android.hardware.microphone" android:required="false" />\n' : '';
  edit(path.join(main, 'AndroidManifest.xml'),
    ['android:allowBackup="true"', 'android:allowBackup="true"\n        android:fullBackupContent="@xml/backup_old"\n        android:dataExtractionRules="@xml/backup_new"'],
    ['</manifest>', `${mic}    <queries>\n        <package android:name="com.whatsapp" />\n        <package android:name="com.whatsapp.w4b" />\n    </queries>\n</manifest>`]);
  // icon aur khulne ki screen
  for (const d of fs.readdirSync(res)) {
    if (/^mipmap-.*dpi$/.test(d)) fs.rmSync(path.join(res, d), { recursive: true });
    if (/^drawable/.test(d)) for (const f of fs.readdirSync(path.join(res, d))) if (f === 'splash.png') fs.rmSync(path.join(res, d, f));
  }
  fs.mkdirSync(path.join(res, 'mipmap-xxxhdpi'), { recursive: true });
  for (const f of ['ic_launcher', 'ic_launcher_round']) fs.copyFileSync(path.join(root, `native/icons/${dir}.png`), path.join(res, `mipmap-xxxhdpi/${f}.png`));
  fs.copyFileSync(path.join(root, `native/icons/${dir}-fg.png`), path.join(res, 'mipmap-xxxhdpi/ic_launcher_foreground.png'));
  fs.writeFileSync(path.join(res, 'values/ic_launcher_background.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${a.color}</color>\n</resources>\n`);
  fs.writeFileSync(path.join(res, 'drawable/splash.xml'), `<?xml version="1.0" encoding="utf-8"?>\n<shape xmlns:android="http://schemas.android.com/apk/res/android"><solid android:color="${a.color}" /></shape>\n`);
  edit(path.join(and, 'app/build.gradle'),
    ['versionCode 1', `versionCode ${build}`], ['versionName "1.0"', `versionName "${VERSION}"`],
    ['minifyEnabled true', 'minifyEnabled false'],
    ...(SIGN ? [['    buildTypes {', '    signingConfigs {\n        zahi {\n            storeFile file(System.getenv("ZAHI_KEYSTORE"))\n            storePassword System.getenv("ZAHI_KEYSTORE_PASS")\n            keyAlias System.getenv("ZAHI_KEY_ALIAS")\n            keyPassword System.getenv("ZAHI_KEYSTORE_PASS")\n        }\n    }\n    buildTypes {'],
      ['minifyEnabled false', 'minifyEnabled false\n            signingConfig signingConfigs.zahi']] : []));
}
console.log('Tayyar:', VERSION, TEST ? '(TEST)' : '(PROD)');
