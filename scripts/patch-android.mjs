/* scripts/patch-android.mjs — MainActivity me purana web cache / service worker clear karo */
import { readFile, writeFile, access } from 'node:fs/promises';

const path = 'android/app/src/main/java/com/hisu/app/MainActivity.java';

const JAVA = `package com.hisu.app;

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

try {
  await access(path);
} catch (e) {
  console.log('MainActivity not found at', path);
  process.exit(0);
}

const cur = await readFile(path, 'utf8');
if (cur.includes('deleteRecursive')) {
  console.log('MainActivity already patched');
} else {
  await writeFile(path, JAVA);
  console.log('MainActivity patched — cache clear on start');
}
