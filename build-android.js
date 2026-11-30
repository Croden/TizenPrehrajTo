// Build aplikace pro Android TV → prehrajto-android.apk v kořeni repa.
// Spouští se přes `npm run build:android` (nejdřív se udělá běžný build).
//
// Aplikace (android/) je WebView s prehrajto.cz; do assets/loader.js jde
// stejný zavaděč jako na LG (webos/loader.js) s přibaleným
// dist/userScript.js – release přes CDN tedy aktualizuje i Android.
//
// Potřebuje: JDK 17+, Android SDK (ANDROID_HOME, výchozí ~/Android/Sdk)
// a podpisový klíč android/keystore.properties (jen lokálně, mimo git).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
const APP = path.join(ROOT, 'android');
const OUT_NAME = 'prehrajto-android.apk';

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const mod = fs.readFileSync(path.join(ROOT, 'dist', 'userScript.js'), 'utf8');

const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || path.join(os.homedir(), 'Android', 'Sdk');
if (!fs.existsSync(path.join(sdk, 'platforms'))) {
  console.error('Android SDK nenalezeno (' + sdk + ') – nastav ANDROID_HOME');
  process.exit(1);
}
if (!fs.existsSync(path.join(APP, 'keystore.properties'))) {
  console.error('Chybí android/keystore.properties (podpisový klíč) – bez něj nejde APK podepsat');
  process.exit(1);
}

const loader = fs.readFileSync(path.join(ROOT, 'webos', 'loader.js'), 'utf8')
  .replace("/*__VERSION__*/ '0.0.0'", () => JSON.stringify(pkg.version))
  .replace('/*__MOD__*/', () => mod);
try {
  new Function(loader);
} catch (e) {
  console.error('Syntaktická chyba v zavaděči: ' + e.message);
  process.exit(1);
}
const assets = path.join(APP, 'app', 'src', 'main', 'assets');
fs.mkdirSync(assets, { recursive: true });
fs.writeFileSync(path.join(assets, 'loader.js'), loader);

// 1.21.3 → 12103 (každá část verze max. 99)
const v = pkg.version.split('.').map((n) => parseInt(n, 10) || 0);
const versionCode = v[0] * 10000 + v[1] * 100 + v[2];

execFileSync(path.join(APP, 'gradlew'), [
  '--quiet', '--console=plain', 'assembleRelease',
  '-PptVersionName=' + pkg.version,
  '-PptVersionCode=' + versionCode,
], { cwd: APP, stdio: 'inherit', env: Object.assign({}, process.env, { ANDROID_HOME: sdk }) });

const built = path.join(APP, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
if (!fs.existsSync(built)) {
  console.error('Gradle nevyrobil podepsané APK');
  process.exit(1);
}
fs.copyFileSync(built, path.join(ROOT, OUT_NAME));
console.log(OUT_NAME + ' vygenerován (v' + pkg.version + ', ' + fs.statSync(path.join(ROOT, OUT_NAME)).size + ' B)');
