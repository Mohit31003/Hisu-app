/* scripts/patch-android.mjs — MainActivity me purana web cache / service worker clear karo */
import { readFile, writeFile, readdir } from 'node:fs/promises';
import path from 'node:path';

async function findMainActivity(dir) {
  const out = [];
  async function walk(d) {
    let items = [];
    try { items = await readdir(d, { withFileTypes: true }); } catch { return; }
    for (const it of items) {
      const p = path.join(d, it.name);
      if (it.isDirectory()) await walk(p);
      else if (it.name === 'MainActivity.java') out.push(p);
    }
  }
  await walk(dir);
  return out[0] || null;
}

const file = await findMainActivity('android/app/src/main/java');
if (!file) {
  console.log('MainActivity not found');
  process.exit(0);
}

const cur = await readFile(file, 'utf8');
if (cur.includes('deleteRecursive')) {
  console.log('MainActivity already patched:', file);
  process.exit(0);
}

const m = cur.match(/^\s*package\s+([\w.]+)\s*;/m);
const pkg = m ? m[1] : 'com.fixbitstudio.hisu';

const JAVA = `package ${pkg};

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import java.io.File;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        try {
            File sw = new File(getApplicationContext().getDataDir(), "app_Service Worker");
            deleteRecursive(sw);
            File cache = getApplicationContext().getCacheDir();
            deleteRecursive(new File(cache, "WebView"));
        } catch (Exception e) { }
    }

    private void deleteRecursive(File f) {
        try {
            if (f == null || !f.exists()) return;
            if (f.isDirectory()) {
                File[] kids = f.listFiles();
                if (kids != null) for (File k : kids) deleteRecursive(k);
            }
            f.delete();
        } catch (Exception e) { }
    }
}
`;

await writeFile(file, JAVA);
console.log('MainActivity patched:', file, '| package', pkg);
