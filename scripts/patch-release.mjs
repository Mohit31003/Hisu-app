/* scripts/patch-release.mjs — Play Store ke liye version, SDK aur signing config */
import { readFile, writeFile, access } from 'node:fs/promises';

const VERSION_NAME = process.env.HISU_VERSION_NAME || '1.0.0';
const VERSION_CODE = process.env.HISU_VERSION_CODE || '1';

async function exists(p) { try { await access(p); return true; } catch { return false; } }

/* ---------- variables.gradle: targetSdk 35 ---------- */
if (await exists('android/variables.gradle')) {
  let v = await readFile('android/variables.gradle', 'utf8');
  v = v.replace(/targetSdkVersion\s*=\s*\d+/, 'targetSdkVersion = 35');
  v = v.replace(/compileSdkVersion\s*=\s*\d+/, 'compileSdkVersion = 35');
  await writeFile('android/variables.gradle', v);
  console.log('variables.gradle -> targetSdk 35');
}

/* ---------- app/build.gradle: version + signing ---------- */
const gradlePath = 'android/app/build.gradle';
if (!(await exists(gradlePath))) {
  console.log('app/build.gradle not found');
  process.exit(0);
}

let g = await readFile(gradlePath, 'utf8');

g = g.replace(/versionCode\s+\d+/, 'versionCode ' + VERSION_CODE);
g = g.replace(/versionName\s+"[^"]*"/, 'versionName "' + VERSION_NAME + '"');

if (!g.includes('hisuRelease')) {
  const signing = `
    signingConfigs {
        hisuRelease {
            storeFile file(System.getenv("HISU_KEYSTORE_PATH") ?: "hisu-release.keystore")
            storePassword System.getenv("HISU_KEYSTORE_PASSWORD") ?: ""
            keyAlias System.getenv("HISU_KEY_ALIAS") ?: ""
            keyPassword System.getenv("HISU_KEY_PASSWORD") ?: ""
        }
    }
`;
  g = g.replace(/android\s*\{/, 'android {' + signing);

  if (g.includes('buildTypes')) {
    g = g.replace(/(buildTypes\s*\{[\s\S]*?release\s*\{)/, '$1\n            signingConfig signingConfigs.hisuRelease');
  }
}

await writeFile(gradlePath, g);
console.log('build.gradle -> version ' + VERSION_NAME + ' (' + VERSION_CODE + ') + signing config');
